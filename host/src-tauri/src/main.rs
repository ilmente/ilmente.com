//! Thrust Issues' host: one switch that opens a room on this computer, and the link to share
//! (docs/adr/0019-multiplayer.md).

// No console window next to the app's on Windows, except while developing.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod room;
mod tunnel;

use std::process::Child;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager, RunEvent, State};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tokio::net::TcpListener;
use tokio::sync::{mpsc, watch};
use tokio::time::{sleep, timeout};

/**
 * Where the link sends players: the site the game is on. Set when the app is built, by the
 * THRUST_ISSUES_SITE variable (the release build sets https://ilmente.com:
 * .github/workflows/host.yml). Without it, the dev server on this computer, so a change to the
 * game can be tried before it is live.
 */
const SITE: &str = match option_env!("THRUST_ISSUES_SITE") {
	Some(site) => site,
	None => "http://localhost:5173",
};

/** What the window shows once the room is open: its name, and the link that carries it. */
#[derive(Debug, Clone, Default, PartialEq, serde::Serialize)]
struct Invite {
	/** The tunnel's words. Typed into the game's Multiplayer screen, they are enough to join. */
	room: String,
	link: String,
}

fn invite(site: &str, room: &str) -> Invite {
	let site = site.trim().trim_end_matches('/');
	Invite {
		room: room.into(),
		link: format!("{site}/programs/thrust-issues?room={room}"),
	}
}
/** How long cloudflared may take to get an address and connect to Cloudflare. */
const CONNECT_WAIT: Duration = Duration::from_secs(30);
/**
 * How long the address may take to appear in Cloudflare's DNS. Usually seconds; past this, a
 * fresh tunnel is asked for instead.
 */
const DNS_WAIT: Duration = Duration::from_secs(40);
/** How many tunnels to try before giving up. */
const TRIES: u32 = 3;

/** An open room: what stops it, the tunnel program, and what keeps the computer awake. */
struct Open {
	stop: watch::Sender<bool>,
	tunnel: Option<Child>,
	/** A sleeping laptop ends the room. */
	_awake: Option<keepawake::KeepAwake>,
}

impl Open {
	fn end_tunnel(&mut self) {
		if let Some(mut child) = self.tunnel.take() {
			let _ = child.kill();
			let _ = child.wait();
		}
	}
}

#[derive(Default)]
struct Host {
	open: Mutex<Option<Open>>,
	invite: Mutex<Invite>,
	/** Goes up whenever a room opens or closes, so an old tunnel's news is ignored. */
	turn: AtomicU64,
}

impl Host {
	/** Closes the room, if one is open: everyone is let go and the tunnel ends. */
	fn close(&self) {
		self.turn.fetch_add(1, Ordering::SeqCst);
		let open = self.open.lock().ok().and_then(|mut open| open.take());
		if let Some(mut open) = open {
			let _ = open.stop.send(true);
			open.end_tunnel();
		}
	}

	fn is_turn(&self, turn: u64) -> bool {
		self.turn.load(Ordering::SeqCst) == turn
	}
}

/** Tells the window what the switch is doing while it waits. */
fn progress(app: &AppHandle, line: &str) {
	let _ = app.emit("progress", line);
}

/**
 * Starts cloudflared and waits for its address and its connection to Cloudflare. Gives back the
 * room's words, and the rest of the log.
 */
async fn connect(
	host: &Host,
	port: u16,
	turn: u64,
) -> Result<Option<(String, mpsc::UnboundedReceiver<String>)>, String> {
	let (child, mut log) = tunnel::open(port)?;
	// Kept by the open room, or ended here if the room was switched off meanwhile.
	let unwanted = match host.open.lock() {
		Ok(mut open) if host.is_turn(turn) => match open.as_mut() {
			Some(open) => {
				open.end_tunnel();
				open.tunnel = Some(child);
				None
			}
			None => Some(child),
		},
		_ => Some(child),
	};
	if let Some(mut child) = unwanted {
		let _ = child.kill();
		let _ = child.wait();
		return Ok(None);
	}
	let waited = timeout(CONNECT_WAIT, async {
		let mut words = None;
		while let Some(line) = log.recv().await {
			if words.is_none() {
				words = tunnel::words(&line);
			}
			if tunnel::connected(&line) && words.is_some() {
				return words;
			}
		}
		None
	})
	.await;
	Ok(waited.ok().flatten().map(|words| (words, log)))
}

/** Waits until Cloudflare's DNS has the room's address: a link that doesn't work yet is worse. */
async fn published(words: &str) -> bool {
	let host = format!("{words}.trycloudflare.com");
	let started = Instant::now();
	while started.elapsed() < DNS_WAIT {
		let name = host.clone();
		if tauri::async_runtime::spawn_blocking(move || tunnel::published(&name))
			.await
			.unwrap_or(false)
		{
			return true;
		}
		sleep(Duration::from_secs(2)).await;
	}
	false
}

/** The switch, turned on: opens the room and the tunnel, and answers with its name and link. */
#[tauri::command]
async fn start(app: AppHandle, host: State<'_, Host>) -> Result<Invite, String> {
	host.close();
	let turn = host.turn.load(Ordering::SeqCst);
	let listener = TcpListener::bind("127.0.0.1:0")
		.await
		.map_err(|e| e.to_string())?;
	let port = listener.local_addr().map_err(|e| e.to_string())?.port();
	let (stop, stopped) = watch::channel(false);
	let counter = app.clone();
	let on_count: room::OnCount = Arc::new(move |count| {
		let _ = counter.emit("count", count);
	});
	tauri::async_runtime::spawn(room::serve(
		listener,
		Arc::new(room::Room::default()),
		stopped,
		on_count,
	));
	let awake = keepawake::Builder::default()
		.display(false)
		.idle(true)
		.sleep(true)
		.reason("A Thrust Issues room is open")
		.app_name("Thrust Issues Host")
		.app_reverse_domain("com.ilmente.thrust-issues-host")
		.create()
		.ok();
	if let Ok(mut open) = host.open.lock() {
		*open = Some(Open {
			stop,
			tunnel: None,
			_awake: awake,
		});
	}

	for attempt in 1..=TRIES {
		if !host.is_turn(turn) {
			return Err("Switched off.".into());
		}
		progress(
			&app,
			if attempt == 1 {
				"Asking Cloudflare for a tunnel..."
			} else {
				"Cloudflare is slow tonight. Asking for another tunnel..."
			},
		);
		let connected = match connect(&host, port, turn).await {
			Ok(connected) => connected,
			Err(e) => {
				host.close();
				return Err(e);
			}
		};
		let Some((words, mut log)) = connected else {
			continue;
		};
		progress(&app, "Tunnel up. Waiting for its address to go live...");
		if !published(&words).await {
			continue;
		}
		if !host.is_turn(turn) {
			return Err("Switched off.".into());
		}
		let invite = invite(SITE, &words);
		if let Ok(mut kept) = host.invite.lock() {
			kept.clone_from(&invite);
		}
		// If the tunnel program ends on its own while the room is open, the room closes too.
		let watcher = app.clone();
		tauri::async_runtime::spawn(async move {
			while log.recv().await.is_some() {}
			let host = watcher.state::<Host>();
			if host.is_turn(turn) {
				host.close();
				let _ = watcher.emit(
					"stopped",
					"The tunnel closed. Is this computer still online?",
				);
			}
		});
		return Ok(invite);
	}
	host.close();
	Err("Cloudflare didn't hand out a working tunnel. Try again in a few minutes.".into())
}

/** The switch, turned off. */
#[tauri::command]
fn stop(host: State<'_, Host>) {
	host.close();
}

/** Puts the room's name (`what` is "room") or its link on the clipboard. */
#[tauri::command]
fn copy(app: AppHandle, host: State<'_, Host>, what: String) -> Result<(), String> {
	let invite = host.invite.lock().map(|i| i.clone()).unwrap_or_default();
	let text = if what == "room" {
		invite.room
	} else {
		invite.link
	};
	app.clipboard().write_text(text).map_err(|e| e.to_string())
}

fn main() {
	tauri::Builder::default()
		.plugin(tauri_plugin_clipboard_manager::init())
		.manage(Host::default())
		.invoke_handler(tauri::generate_handler![start, stop, copy])
		.build(tauri::generate_context!())
		.expect("Thrust Issues Host couldn't start")
		.run(|app, event| {
			// Closing the window ends the room, tunnel included.
			if let RunEvent::Exit = event {
				app.state::<Host>().close();
			}
		});
}

#[cfg(test)]
mod tests {
	use super::*;

	#[test]
	fn the_link_is_the_site_the_game_and_the_room() {
		let words = "cedar-ocean-violet-lamp";
		assert_eq!(
			invite("https://ilmente.com", words),
			Invite {
				room: words.into(),
				link: "https://ilmente.com/programs/thrust-issues?room=cedar-ocean-violet-lamp"
					.into(),
			}
		);
		// However the variable was typed.
		assert_eq!(
			invite(" http://localhost:5173/ ", words).link,
			"http://localhost:5173/programs/thrust-issues?room=cedar-ocean-violet-lamp"
		);
	}
}
