// Fetches Cloudflare's tunnel program, `cloudflared`, into src-tauri/binaries, where Tauri picks
// it up and puts it inside the app (docs/adr/0019-multiplayer.md). Pinned to one release and
// checked against its SHA-256, so the app always carries exactly the file we expect.
//
//   node cloudflared.ts          this computer's platform
//   node cloudflared.ts <triple> another one, for a build (e.g. x86_64-apple-darwin)
//   node cloudflared.ts universal-apple-darwin   both Macs' in one file, for the download
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
	chmodSync,
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '2026.12.0';

/** Each platform Tauri builds for (its Rust target triple), and Cloudflare's file for it. */
const FILES: Record<string, { name: string; sha256: string }> = {
	'aarch64-apple-darwin': {
		name: 'cloudflared-darwin-arm64.tgz',
		sha256: '898c3fbb9660b56c1badc03e9cb978e9c503c206dc9ce611126da681de726d60',
	},
	'x86_64-apple-darwin': {
		name: 'cloudflared-darwin-amd64.tgz',
		sha256: '09d1bf18ac1659e14d008e4111be2e312b0227173ace39f96219c8e1fa3bf5a7',
	},
	'x86_64-pc-windows-msvc': {
		name: 'cloudflared-windows-amd64.exe',
		sha256: 'd0e5ea55d46d0d28e5b55029f5a960b08751594634eb75e43652aeeb0082bcba',
	},
};

const here = (): string => {
	const arch = process.arch === 'arm64' ? 'aarch64' : 'x86_64';
	if (process.platform === 'darwin') return `${arch}-apple-darwin`;
	if (process.platform === 'win32') return 'x86_64-pc-windows-msvc';
	throw new Error(
		`No cloudflared for ${process.platform} ${process.arch} yet: Windows and Mac only.`,
	);
};

const folder = join(dirname(fileURLToPath(import.meta.url)), 'src-tauri', 'binaries');
const targetOf = (triple: string) =>
	join(folder, `cloudflared-${triple}${triple.includes('windows') ? '.exe' : ''}`);

/** Puts Cloudflare's file for `triple` in place, unless this version is there already. */
async function fetchFor(triple: string): Promise<string> {
	const file = FILES[triple];
	if (!file)
		throw new Error(`No cloudflared for ${triple}. Known: ${Object.keys(FILES).join(', ')}`);
	const target = targetOf(triple);
	// The version sits next to it, so a new pin fetches again.
	const stamp = `${target}.version`;
	if (existsSync(target) && existsSync(stamp) && readFileSync(stamp, 'utf8') === VERSION) {
		console.log(`cloudflared ${VERSION} for ${triple} is already here.`);
		return target;
	}
	const url = `https://github.com/cloudflare/cloudflared/releases/download/${VERSION}/${file.name}`;
	console.log(`Fetching ${url}`);
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${url}: ${response.status} ${response.statusText}`);
	const bytes = Buffer.from(await response.arrayBuffer());
	const sha256 = createHash('sha256').update(bytes).digest('hex');
	if (sha256 !== file.sha256)
		throw new Error(`${file.name}: SHA-256 is ${sha256}, expected ${file.sha256}`);
	mkdirSync(folder, { recursive: true });
	if (file.name.endsWith('.tgz')) {
		// The Mac files are archives holding one program. `tar` comes with macOS and Windows 10+.
		const scratch = mkdtempSync(join(tmpdir(), 'cloudflared-'));
		const archive = join(scratch, file.name);
		writeFileSync(archive, bytes);
		execFileSync('tar', ['-xzf', archive, '-C', scratch]);
		// Copied, not moved: the scratch folder may be on another disk.
		copyFileSync(join(scratch, 'cloudflared'), target);
		rmSync(scratch, { recursive: true, force: true });
	} else writeFileSync(target, bytes);
	chmodSync(target, 0o755);
	writeFileSync(stamp, VERSION);
	console.log(`cloudflared ${VERSION} for ${triple} is in ${target}`);
	return target;
}

const triple = process.argv[2] ?? here();
if (triple === 'universal-apple-darwin') {
	// One app for every Mac: both programs joined into one file with `lipo`, which comes with Xcode.
	const parts = [await fetchFor('aarch64-apple-darwin'), await fetchFor('x86_64-apple-darwin')];
	const target = targetOf(triple);
	execFileSync('lipo', ['-create', ...parts, '-output', target]);
	chmodSync(target, 0o755);
	console.log(`cloudflared ${VERSION} for every Mac is in ${target}`);
} else await fetchFor(triple);
