//! The Cloudflare quick tunnel: `cloudflared`, carried inside the app, run next to it
//! (docs/adr/0019-multiplayer.md). No Cloudflare account: it prints a random address on
//! trycloudflare.com, four words long, and that address is the room.

use std::io::{BufRead, BufReader};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use tokio::sync::mpsc;

/** Where Tauri puts the program it carries: next to the app's own. */
fn program() -> Result<PathBuf, String> {
	let me = std::env::current_exe().map_err(|e| e.to_string())?;
	let name = if cfg!(windows) {
		"cloudflared.exe"
	} else {
		"cloudflared"
	};
	Ok(me.with_file_name(name))
}

/**
 * Starts the tunnel to a port on this computer. Its log comes back line by line; the channel
 * closes when the program ends.
 */
pub fn open(port: u16) -> Result<(Child, mpsc::UnboundedReceiver<String>), String> {
	let mut command = Command::new(program()?);
	command
		.args([
			"tunnel",
			"--no-autoupdate",
			"--url",
			&format!("http://127.0.0.1:{port}"),
		])
		.stdin(Stdio::null())
		.stdout(Stdio::null())
		.stderr(Stdio::piped());
	#[cfg(windows)]
	{
		use std::os::windows::process::CommandExt;
		// No black console window next to the app's.
		const CREATE_NO_WINDOW: u32 = 0x0800_0000;
		command.creation_flags(CREATE_NO_WINDOW);
	}
	let mut child = command
		.spawn()
		.map_err(|e| format!("The tunnel program didn't start: {e}"))?;
	let log = child.stderr.take().ok_or("The tunnel program has no log")?;
	let (tx, rx) = mpsc::unbounded_channel();
	std::thread::spawn(move || {
		for line in BufReader::new(log).lines().map_while(Result::ok) {
			if tx.send(line).is_err() {
				break;
			}
		}
	});
	Ok((child, rx))
}

/** The room's four words, from the log line that shows the tunnel's address. */
pub fn words(line: &str) -> Option<String> {
	let start = line.find("https://")? + "https://".len();
	let rest = &line[start..];
	let end = rest.find(".trycloudflare.com")?;
	let words = &rest[..end];
	// Always a few words joined by hyphens: that also skips Cloudflare's own `api.` address in errors.
	let fine = words.contains('-')
		&& words
			.chars()
			.all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-');
	fine.then(|| words.to_string())
}

/**
 * Whether Cloudflare's public DNS (1.1.1.1, asked over HTTPS) has the address yet. Never the
 * computer's own DNS: a "no such name" from a first, early lookup can be remembered for half an
 * hour (cloudflare/cloudflared#1838 has addresses that never appear at all).
 */
pub fn published(host: &str) -> bool {
	let url = format!("https://1.1.1.1/dns-query?name={host}&type=A");
	let Ok(mut response) = ureq::get(&url)
		.header("accept", "application/dns-json")
		.call()
	else {
		return false;
	};
	let Ok(text) = response.body_mut().read_to_string() else {
		return false;
	};
	let Ok(answer) = serde_json::from_str::<serde_json::Value>(&text) else {
		return false;
	};
	answer["Status"] == 0 && answer["Answer"].as_array().is_some_and(|a| !a.is_empty())
}

/** The log line that says the tunnel is connected to Cloudflare. */
pub fn connected(line: &str) -> bool {
	line.contains("Registered tunnel connection")
}

#[cfg(test)]
mod tests {
	use super::*;

	#[test]
	fn reads_the_words_from_the_log() {
		let line = "2026-12-16T10:00:00Z INF |  https://cedar-ocean-violet-lamp.trycloudflare.com                 |";
		assert_eq!(words(line), Some("cedar-ocean-violet-lamp".into()));
		assert_eq!(
			words("INF Requesting new quick Tunnel on trycloudflare.com..."),
			None
		);
		assert_eq!(
			words("failed: Post \"https://api.trycloudflare.com/tunnel\""),
			None
		);
		assert_eq!(words("https://evil.example.com/.trycloudflare.com"), None);
	}
}
