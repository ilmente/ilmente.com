//! The room: a relay that knows nothing about the game (docs/adr/0019-multiplayer.md).
//!
//! It lets players in (up to twelve), keeps their names and colours, picks the captain, runs rounds
//! (the captain starts one for everyone in the room; whoever arrives during it waits for the next),
//! and passes every other message on to everyone else, marked with who sent it. Every message is
//! shown by example in ../../messages.json, which the game's tests read too.

use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::{mpsc, watch};
use tokio::time::{interval, timeout};
use tokio_tungstenite::tungstenite::protocol::WebSocketConfig;
use tokio_tungstenite::tungstenite::Message;

/** Goes up whenever a message changes shape: a game and a room on different versions don't talk. */
pub const VERSION: u32 = 1;
pub const MAX_PLAYERS: usize = 12;
pub const NAME_MAX: usize = 10;
/** The longest message, in bytes. A ship's position is a few dozen. */
pub const MAX_BYTES: usize = 1024;
/** The most messages a player may send in a second; more closes their connection. */
pub const PER_SECOND: u32 = 60;
/** How long a new connection has to say hello. */
const HELLO_WAIT: Duration = Duration::from_secs(10);
/** Cloudflare closes a WebSocket that stays quiet for 100 s: a ping keeps a quiet lobby open. */
const PING_EVERY: Duration = Duration::from_secs(30);
/**
 * Other players' messages waiting for a slow player; past that, they are dropped rather than
 * piling up. The room's own (who came, who left, rounds) are few, and never dropped.
 */
const BACKLOG: usize = 512;
/** Signs a name may have besides letters, digits and spaces: all in the game's pixel font. */
const NAME_SIGNS: &str = ".-_!?'";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "t", rename_all = "lowercase")]
pub enum FromPlayer {
	/** The first message: which version the game speaks, and the name typed. */
	Hello { v: u32, name: String },
	/** Anything for everyone else. The room doesn't look inside. */
	Say { d: Value },
	/** The captain starts a round for everyone in the room; `d` is what to fly, the game's business. */
	Start { d: Value },
	/** The captain ends the round. */
	End,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Player {
	pub id: u32,
	pub name: String,
	/// A hue, 0 to 359, made from the name: which colour their ship's body has. Never close to
	/// anyone else's in the room, and theirs for as long as they stay.
	pub colour: u16,
	/// 0 or 1: which of two brightnesses the colour has. Hues close on the wheel differ in it.
	pub shade: u8,
}

/**
 * A round being flown: its number (each round's is new), who was in the room when it started,
 * and what the captain said to fly.
 */
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Round {
	pub id: u32,
	pub players: Vec<u32>,
	pub d: Value,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Why {
	Full,
	Version,
	Name,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "t", rename_all = "lowercase")]
pub enum ToPlayer {
	/// You're in: who you are, who the captain is, everyone here, you included, in arrival order,
	/// and the round being flown, if there is one (you wait for the next).
	Welcome {
		v: u32,
		you: u32,
		captain: u32,
		players: Vec<Player>,
		round: Option<Round>,
	},
	Joined {
		player: Player,
	},
	/** Someone left, and who the captain is now (the same one, unless the captain left). */
	Left {
		id: u32,
		captain: u32,
	},
	Said {
		from: u32,
		d: Value,
	},
	/** A round has started, for everyone in the room. */
	Started {
		round: Round,
	},
	/** The round is over: everyone is back in the lobby. */
	Ended,
	/** Not let in; `v` is the room's version. The connection closes after it. */
	Refused {
		why: Why,
		v: u32,
	},
}

impl ToPlayer {
	fn text(&self) -> String {
		serde_json::to_string(self).unwrap_or_default()
	}
}

/**
 * How far apart two ships' hues are kept, in degrees: in the same shade, and in the other one.
 * The widest pair that still fits is used, so while there is room the hues alone keep ships
 * apart, and the shades only help once it fills up. The last always fits a full room: eleven
 * taken block at most 11 × (24 + 8) × 2 = 704° of the two wheels' 720°.
 */
const HUES_APART: [(u16, u16); 5] = [(60, 60), (40, 40), (30, 20), (24, 12), (24, 8)];

/** A name's number (FNV-1a): the same name, the same number, in any room. */
fn hash_of(name: &str) -> u32 {
	name.bytes().fold(2_166_136_261_u32, |hash, byte| {
		(hash ^ u32::from(byte)).wrapping_mul(16_777_619)
	})
}

/** The hue and the shade a name starts from. */
fn colour_of(name: &str) -> (u16, u8) {
	let hash = hash_of(name);
	((hash % 360) as u16, ((hash >> 9) & 1) as u8)
}

/** Degrees between two hues, the short way round. */
fn apart(a: u16, b: u16) -> u16 {
	let d = a.abs_diff(b) % 360;
	d.min(360 - d)
}

/**
 * A name's colour, moved round the wheel just far enough to stand apart from the colours
 * `taken`: first in its own shade, then in the other one.
 */
fn free_colour(name: &str, taken: &[(u16, u8)]) -> (u16, u8) {
	let (wanted, shade) = colour_of(name);
	let free = |hue: u16, shade: u8, same: u16, other: u16| {
		taken
			.iter()
			.all(|&(h, s)| apart(hue, h) >= if s == shade { same } else { other })
	};
	HUES_APART
		.iter()
		.find_map(|&(same, other)| {
			[shade, 1 - shade].into_iter().find_map(|shade| {
				(0..360)
					.map(|turn| (wanted + turn) % 360)
					.find(|&hue| free(hue, shade, same, other))
					.map(|hue| (hue, shade))
			})
		})
		.unwrap_or((wanted, shade))
}

/**
 * A name as the game shows it: trimmed, in capitals, 1 to NAME_MAX characters, only letters,
 * digits, spaces and NAME_SIGNS. Anything else isn't a name.
 */
pub fn clean_name(raw: &str) -> Option<String> {
	let name = raw.trim().to_uppercase();
	let length = name.chars().count();
	let allowed = |c: char| {
		c.is_ascii_uppercase() || c.is_ascii_digit() || c == ' ' || NAME_SIGNS.contains(c)
	};
	(1..=NAME_MAX)
		.contains(&length)
		.then_some(())
		.filter(|_| name.chars().all(allowed))
		.map(|_| name)
}

/** Where a player's messages go: the room's own, and what the other players say. */
struct Mail {
	room: mpsc::UnboundedSender<String>,
	said: mpsc::Sender<String>,
}

struct Seat {
	player: Player,
	mail: Mail,
}

#[derive(Default)]
struct Seats {
	next: u32,
	rounds: u32,
	/** In arrival order: the first is the captain. */
	all: Vec<Seat>,
	round: Option<Round>,
}

impl Seats {
	fn captain(&self) -> Option<u32> {
		self.all.first().map(|s| s.player.id)
	}

	fn tell(&self, message: &ToPlayer) {
		let text = message.text();
		for seat in &self.all {
			let _ = seat.mail.room.send(text.clone());
		}
	}
}

#[derive(Default)]
pub struct Room {
	seats: Mutex<Seats>,
}

impl Room {
	pub fn count(&self) -> usize {
		self.seats.lock().map(|s| s.all.len()).unwrap_or(0)
	}

	/** Takes a seat: the name with a digit added if someone has it already, and its colour. */
	fn join(&self, name: &str, mail: Mail) -> Result<(Player, ToPlayer), Why> {
		let name = clean_name(name).ok_or(Why::Name)?;
		let mut seats = self.seats.lock().map_err(|_| Why::Full)?;
		if seats.all.len() >= MAX_PLAYERS {
			return Err(Why::Full);
		}
		let taken = |n: &str| seats.all.iter().any(|s| s.player.name == n);
		let name = if !taken(&name) {
			name
		} else {
			(2..=9)
				.map(|k| {
					let base: String = name.chars().take(NAME_MAX - 1).collect();
					format!("{}{k}", base.trim_end())
				})
				.find(|n| !taken(n))
				.ok_or(Why::Name)?
		};
		let taken: Vec<(u16, u8)> = seats
			.all
			.iter()
			.map(|s| (s.player.colour, s.player.shade))
			.collect();
		let (colour, shade) = free_colour(&name, &taken);
		seats.next += 1;
		let player = Player {
			id: seats.next,
			name,
			colour,
			shade,
		};
		seats.tell(&ToPlayer::Joined {
			player: player.clone(),
		});
		seats.all.push(Seat {
			player: player.clone(),
			mail,
		});
		let welcome = ToPlayer::Welcome {
			v: VERSION,
			you: player.id,
			captain: seats.all[0].player.id,
			players: seats.all.iter().map(|s| s.player.clone()).collect(),
			round: seats.round.clone(),
		};
		Ok((player, welcome))
	}

	fn leave(&self, id: u32) {
		let Ok(mut seats) = self.seats.lock() else {
			return;
		};
		seats.all.retain(|s| s.player.id != id);
		if let Some(captain) = seats.captain() {
			seats.tell(&ToPlayer::Left { id, captain });
		}
		// A round nobody is flying any more is over, even if others are waiting for the next.
		if let Some(round) = seats.round.as_mut() {
			round.players.retain(|p| *p != id);
			if round.players.is_empty() {
				seats.round = None;
				seats.tell(&ToPlayer::Ended);
			}
		}
	}

	/** Only the captain starts a round, and only when none is being flown; otherwise nothing. */
	fn start(&self, from: u32, d: Value) {
		let Ok(mut seats) = self.seats.lock() else {
			return;
		};
		if seats.captain() != Some(from) || seats.round.is_some() {
			return;
		}
		seats.rounds += 1;
		let round = Round {
			id: seats.rounds,
			players: seats.all.iter().map(|s| s.player.id).collect(),
			d,
		};
		seats.round = Some(round.clone());
		seats.tell(&ToPlayer::Started { round });
	}

	/** Only the captain ends the round. */
	fn end(&self, from: u32) {
		let Ok(mut seats) = self.seats.lock() else {
			return;
		};
		if seats.captain() != Some(from) || seats.round.is_none() {
			return;
		}
		seats.round = None;
		seats.tell(&ToPlayer::Ended);
	}

	fn relay(&self, from: u32, d: Value) {
		let Ok(seats) = self.seats.lock() else { return };
		let said = ToPlayer::Said { from, d }.text();
		for seat in seats.all.iter().filter(|s| s.player.id != from) {
			let _ = seat.mail.said.try_send(said.clone());
		}
	}
}

/** What the room tells the window: how many are in it now. */
pub type OnCount = Arc<dyn Fn(usize) + Send + Sync>;

/**
 * Lets players in until `stop` turns true, then closes every connection. The listener should be
 * on 127.0.0.1: the tunnel is the only way in from outside.
 */
pub async fn serve(
	listener: TcpListener,
	room: Arc<Room>,
	mut stop: watch::Receiver<bool>,
	on_count: OnCount,
) {
	loop {
		tokio::select! {
			_ = stop.changed() => break,
			accepted = listener.accept() => {
				if let Ok((stream, _)) = accepted {
					tokio::spawn(play(stream, room.clone(), stop.clone(), on_count.clone()));
				}
			}
		}
	}
}

/** One player's connection, from hello to goodbye. */
async fn play(
	stream: TcpStream,
	room: Arc<Room>,
	mut stop: watch::Receiver<bool>,
	on_count: OnCount,
) {
	let config = WebSocketConfig::default()
		.max_message_size(Some(MAX_BYTES))
		.max_frame_size(Some(MAX_BYTES));
	let handshake = tokio_tungstenite::accept_async_with_config(stream, Some(config));
	let Ok(Ok(ws)) = timeout(HELLO_WAIT, handshake).await else {
		return;
	};
	let (mut sink, mut source) = ws.split();

	let hello = match timeout(HELLO_WAIT, source.next()).await {
		Ok(Some(Ok(Message::Text(text)))) => serde_json::from_str::<FromPlayer>(&text).ok(),
		_ => None,
	};
	let Some(FromPlayer::Hello { v, name }) = hello else {
		let _ = sink.close().await;
		return;
	};
	let (room_tx, mut room_rx) = mpsc::unbounded_channel::<String>();
	let (said_tx, mut said_rx) = mpsc::channel::<String>(BACKLOG);
	let mail = Mail {
		room: room_tx,
		said: said_tx,
	};
	let joined = if v == VERSION {
		room.join(&name, mail)
	} else {
		Err(Why::Version)
	};
	let (me, welcome) = match joined {
		Ok(seat) => seat,
		Err(why) => {
			let _ = sink
				.send(Message::text(ToPlayer::Refused { why, v: VERSION }.text()))
				.await;
			let _ = sink.close().await;
			return;
		}
	};
	on_count(room.count());

	if sink.send(Message::text(welcome.text())).await.is_ok() {
		let mut ping = interval(PING_EVERY);
		ping.tick().await;
		let mut second = Instant::now();
		let mut sent = 0;
		loop {
			tokio::select! {
				_ = stop.changed() => break,
				_ = ping.tick() => {
					if sink.send(Message::Ping(Default::default())).await.is_err() { break; }
				}
				out = room_rx.recv() => match out {
					Some(text) => if sink.send(Message::text(text)).await.is_err() { break; },
					None => break,
				},
				out = said_rx.recv() => match out {
					Some(text) => if sink.send(Message::text(text)).await.is_err() { break; },
					None => break,
				},
				incoming = source.next() => match incoming {
					Some(Ok(Message::Text(text))) => {
						if second.elapsed() >= Duration::from_secs(1) {
							second = Instant::now();
							sent = 0;
						}
						sent += 1;
						if sent > PER_SECOND { break; }
						match serde_json::from_str::<FromPlayer>(&text) {
							Ok(FromPlayer::Say { d }) => room.relay(me.id, d),
							Ok(FromPlayer::Start { d }) => room.start(me.id, d),
							Ok(FromPlayer::End) => room.end(me.id),
							_ => break,
						}
					}
					// Pings are answered by the WebSocket library itself.
					Some(Ok(Message::Ping(_) | Message::Pong(_))) => {}
					_ => break,
				},
			}
		}
	}
	room.leave(me.id);
	on_count(room.count());
	let _ = sink.close().await;
}

#[cfg(test)]
mod tests {
	use super::*;
	use tokio_tungstenite::{connect_async, MaybeTlsStream, WebSocketStream};

	type Client = WebSocketStream<MaybeTlsStream<TcpStream>>;

	const MESSAGES: &str = include_str!("../../messages.json");

	async fn open_room() -> (String, watch::Sender<bool>) {
		let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
		let address = format!("ws://{}", listener.local_addr().unwrap());
		let (stop, stopped) = watch::channel(false);
		tokio::spawn(serve(
			listener,
			Arc::new(Room::default()),
			stopped,
			Arc::new(|_| {}),
		));
		(address, stop)
	}

	async fn send(client: &mut Client, message: &FromPlayer) {
		client
			.send(Message::text(serde_json::to_string(message).unwrap()))
			.await
			.unwrap();
	}

	/** The next message from the room, or None once it has closed the connection. */
	async fn next(client: &mut Client) -> Option<ToPlayer> {
		loop {
			match timeout(Duration::from_secs(2), client.next())
				.await
				.expect("the room went quiet")
			{
				Some(Ok(Message::Text(text))) => return Some(serde_json::from_str(&text).unwrap()),
				Some(Ok(Message::Ping(_) | Message::Pong(_))) => continue,
				_ => return None,
			}
		}
	}

	async fn arrive(address: &str, name: &str) -> (Client, Option<ToPlayer>) {
		let (mut client, _) = connect_async(address).await.unwrap();
		send(
			&mut client,
			&FromPlayer::Hello {
				v: VERSION,
				name: name.into(),
			},
		)
		.await;
		let first = next(&mut client).await;
		(client, first)
	}

	fn welcome(message: Option<ToPlayer>) -> (u32, u32, Vec<Player>) {
		match message {
			Some(ToPlayer::Welcome {
				you,
				captain,
				players,
				..
			}) => (you, captain, players),
			other => panic!("expected a welcome, got {other:?}"),
		}
	}

	fn round_in(message: Option<ToPlayer>) -> Option<Round> {
		match message {
			Some(ToPlayer::Welcome { round, .. }) => round,
			other => panic!("expected a welcome, got {other:?}"),
		}
	}

	#[test]
	fn every_example_reads_and_writes_back_the_same() {
		let all: Value = serde_json::from_str(MESSAGES).unwrap();
		assert_eq!(all["version"], VERSION);
		for example in all["fromPlayer"].as_array().unwrap() {
			let message: FromPlayer = serde_json::from_value(example.clone()).unwrap();
			assert_eq!(&serde_json::to_value(&message).unwrap(), example);
		}
		for example in all["toPlayer"].as_array().unwrap() {
			let message: ToPlayer = serde_json::from_value(example.clone()).unwrap();
			assert_eq!(&serde_json::to_value(&message).unwrap(), example);
		}
	}

	#[test]
	fn names_are_cleaned_or_refused() {
		assert_eq!(clean_name("  ale "), Some("ALE".into()));
		assert_eq!(clean_name("top gun!"), Some("TOP GUN!".into()));
		assert_eq!(clean_name("abcdefghij"), Some("ABCDEFGHIJ".into()));
		assert_eq!(clean_name("abcdefghijk"), None);
		assert_eq!(clean_name("   "), None);
		assert_eq!(clean_name("<b>"), None);
		assert_eq!(clean_name("élan"), None);
	}

	#[tokio::test]
	async fn players_meet_and_hear_each_other() {
		let (address, _stop) = open_room().await;
		let (mut ale, first) = arrive(&address, "ale").await;
		let (ale_id, captain, players) = welcome(first);
		assert_eq!(captain, ale_id);
		assert_eq!(
			players,
			vec![Player {
				id: ale_id,
				name: "ALE".into(),
				colour: colour_of("ALE").0,
				shade: colour_of("ALE").1
			}]
		);

		let (mut bob, first) = arrive(&address, "bob").await;
		let (bob_id, captain, players) = welcome(first);
		assert_eq!(captain, ale_id);
		assert_eq!(players.len(), 2);
		let bob_seat = players[1].clone();
		assert_eq!(bob_seat.name, "BOB");
		assert_eq!(
			next(&mut ale).await,
			Some(ToPlayer::Joined {
				player: Player {
					id: bob_id,
					..bob_seat
				}
			})
		);

		let d = serde_json::json!({ "x": 1, "y": 2 });
		send(&mut bob, &FromPlayer::Say { d: d.clone() }).await;
		assert_eq!(
			next(&mut ale).await,
			Some(ToPlayer::Said { from: bob_id, d })
		);
	}

	#[tokio::test]
	async fn the_same_name_gets_a_digit() {
		let (address, _stop) = open_room().await;
		let (_a, first) = arrive(&address, "ace").await;
		assert_eq!(welcome(first).2[0].name, "ACE");
		let (_b, first) = arrive(&address, "Ace").await;
		assert_eq!(welcome(first).2[1].name, "ACE2");
		let (_c, first) = arrive(&address, "abcdefghij").await;
		let (_d, first2) = arrive(&address, "abcdefghij").await;
		assert_eq!(welcome(first).2[2].name, "ABCDEFGHIJ");
		assert_eq!(welcome(first2).2[3].name, "ABCDEFGHI2");
	}

	#[tokio::test]
	async fn the_thirteenth_hears_the_room_is_full() {
		let (address, _stop) = open_room().await;
		let mut inside = Vec::new();
		for i in 0..MAX_PLAYERS {
			let (client, first) = arrive(&address, &format!("p{i}")).await;
			welcome(first);
			inside.push(client);
		}
		let (mut ninth, first) = arrive(&address, "late").await;
		assert_eq!(
			first,
			Some(ToPlayer::Refused {
				why: Why::Full,
				v: VERSION
			})
		);
		assert_eq!(next(&mut ninth).await, None);
	}

	#[tokio::test]
	async fn another_version_or_a_bad_name_is_refused() {
		let (address, _stop) = open_room().await;
		let (mut old, _) = connect_async(&address).await.unwrap();
		send(
			&mut old,
			&FromPlayer::Hello {
				v: VERSION + 1,
				name: "ale".into(),
			},
		)
		.await;
		assert_eq!(
			next(&mut old).await,
			Some(ToPlayer::Refused {
				why: Why::Version,
				v: VERSION
			})
		);
		let (_, first) = arrive(&address, "<script>").await;
		assert_eq!(
			first,
			Some(ToPlayer::Refused {
				why: Why::Name,
				v: VERSION
			})
		);
	}

	#[tokio::test]
	async fn when_the_captain_leaves_the_next_takes_over() {
		let (address, _stop) = open_room().await;
		let (ale, first) = arrive(&address, "ale").await;
		let (ale_id, _, _) = welcome(first);
		let (mut bob, first) = arrive(&address, "bob").await;
		let (bob_id, _, _) = welcome(first);
		drop(ale);
		assert_eq!(
			next(&mut bob).await,
			Some(ToPlayer::Left {
				id: ale_id,
				captain: bob_id
			})
		);
		// Ale comes back: the same name, so the same colour as before.
		let (_, first) = arrive(&address, "ale").await;
		assert_eq!(welcome(first).2[1].colour, colour_of("ALE").0);
	}

	#[test]
	fn a_colour_comes_from_the_name_and_stands_apart_from_the_others() {
		assert_eq!(colour_of("ALE"), colour_of("ALE"));
		assert_eq!(free_colour("ALE", &[]), colour_of("ALE"));
		assert_eq!(apart(350, 10), 20);
		// A full room, whatever the names: no two colours alike.
		for seed in 0..200 {
			let mut taken: Vec<(u16, u8)> = Vec::new();
			for seat in 0..MAX_PLAYERS {
				let (hue, shade) = free_colour(&format!("P{seed}X{seat}"), &taken);
				assert!(hue < 360 && shade < 2);
				for &(h, s) in &taken {
					let gap = if s == shade { 24 } else { 8 };
					assert!(apart(hue, h) >= gap, "{taken:?} + {hue}/{shade}");
				}
				taken.push((hue, shade));
			}
		}
		// With room to spare, far apart in hue alone, whatever the shades.
		let (hue, shade) = colour_of("ALE");
		for other in [shade, 1 - shade] {
			let near = ((hue + 5) % 360, other);
			assert!(apart(free_colour("ALE", &[near]).0, near.0) >= 60);
		}
		let mut taken: Vec<(u16, u8)> = Vec::new();
		for seat in 0..4 {
			let colour = free_colour(&format!("FOUR{seat}"), &taken);
			assert!(taken.iter().all(|&(h, _)| apart(colour.0, h) >= 60));
			taken.push(colour);
		}
	}

	#[tokio::test]
	async fn too_many_messages_or_a_stranger_one_closes_the_connection() {
		let (address, _stop) = open_room().await;
		let (mut chatty, _) = arrive(&address, "chatty").await;
		for _ in 0..=PER_SECOND {
			let _ = chatty.send(Message::text(r#"{"t":"say","d":0}"#)).await;
		}
		assert_eq!(next(&mut chatty).await, None);

		let (mut odd, _) = arrive(&address, "odd").await;
		odd.send(Message::text(r#"{"t":"shout"}"#)).await.unwrap();
		assert_eq!(next(&mut odd).await, None);

		let (mut big, _) = arrive(&address, "big").await;
		let _ = big
			.send(Message::text(format!(
				r#"{{"t":"say","d":"{}"}}"#,
				"x".repeat(MAX_BYTES)
			)))
			.await;
		assert_eq!(next(&mut big).await, None);
	}

	#[tokio::test]
	async fn the_captain_starts_a_round_and_whoever_comes_later_waits() {
		let (address, _stop) = open_room().await;
		let (mut ale, first) = arrive(&address, "ale").await;
		let (ale_id, _, _) = welcome(first);
		let (mut bob, first) = arrive(&address, "bob").await;
		let (bob_id, _, _) = welcome(first);
		next(&mut ale).await; // Bob joined.

		// Bob isn't the captain: his start does nothing, and the next thing Ale hears is her own.
		let cave = serde_json::json!({ "cave": "first" });
		send(&mut bob, &FromPlayer::Start { d: cave.clone() }).await;
		send(&mut ale, &FromPlayer::Start { d: cave.clone() }).await;
		let round = Round {
			id: 1,
			players: vec![ale_id, bob_id],
			d: cave.clone(),
		};
		let started = Some(ToPlayer::Started {
			round: round.clone(),
		});
		assert_eq!(next(&mut ale).await, started);
		assert_eq!(next(&mut bob).await, started);

		// Cat arrives during it: told about the round, and not in it.
		let (mut cat, first) = arrive(&address, "cat").await;
		assert_eq!(round_in(first), Some(round));
		next(&mut ale).await; // Cat joined.
		send(&mut ale, &FromPlayer::End).await;
		assert_eq!(next(&mut ale).await, Some(ToPlayer::Ended));
		assert_eq!(next(&mut cat).await, Some(ToPlayer::Ended));

		// The next round is everyone's, Cat too.
		send(&mut ale, &FromPlayer::Start { d: cave.clone() }).await;
		match next(&mut cat).await {
			Some(ToPlayer::Started { round }) => {
				assert_eq!(round.id, 2);
				assert_eq!(round.players.len(), 3);
			}
			other => panic!("expected a start, got {other:?}"),
		}
	}

	#[tokio::test]
	async fn a_round_ends_when_everyone_flying_it_has_gone() {
		let (address, _stop) = open_room().await;
		let (mut ale, first) = arrive(&address, "ale").await;
		let (ale_id, _, _) = welcome(first);
		send(&mut ale, &FromPlayer::Start { d: Value::Null }).await;
		// Ale starts a round alone; Bob arrives and waits; Ale, the only one flying it, leaves.
		next(&mut ale).await;
		let (mut bob, first) = arrive(&address, "bob").await;
		let (bob_id, _, _) = welcome(first);
		drop(ale);
		assert_eq!(
			next(&mut bob).await,
			Some(ToPlayer::Left {
				id: ale_id,
				captain: bob_id
			})
		);
		assert_eq!(next(&mut bob).await, Some(ToPlayer::Ended));
	}

	#[tokio::test]
	async fn stopping_closes_everyone() {
		let (address, stop) = open_room().await;
		let (mut ale, _) = arrive(&address, "ale").await;
		stop.send(true).unwrap();
		assert_eq!(next(&mut ale).await, None);
	}
}
