import { type ReactNode, useEffect, useRef, useState } from 'react';
import { copy } from '../content/copy';
import { DOS_BOOT_PAUSE, type DosLine, dosBoot } from '../content/dosBoot';

const hexByte = () =>
	Math.floor(Math.random() * 256)
		.toString(16)
		.toUpperCase()
		.padStart(2, '0');

/** One line of plausible-looking memory dump. It means nothing. */
const hexLine = () => {
	const address = `${hexByte()}${hexByte()}:${hexByte()}${hexByte()}`;
	const bytes = Array.from({ length: 16 }, hexByte);
	const ascii = bytes
		.map((byte) => {
			const code = Number.parseInt(byte, 16);
			return code > 32 && code < 127 ? String.fromCharCode(code) : '.';
		})
		.join('');
	return `${address}  ${bytes.join(' ')}  ${ascii}`;
};

/** The memory test: counts up in 1024K steps, like the real thing. */
function MemoryTest({ to }: { to: number }) {
	const [kb, setKb] = useState(0);
	useEffect(() => {
		const timer = setInterval(() => {
			setKb((value) => {
				if (value >= to) clearInterval(timer);
				return Math.min(to, value + 1024);
			});
		}, 12);
		return () => clearInterval(timer);
	}, [to]);
	return (
		<>
			Memory Test : {String(kb).padStart(6, ' ')}K {kb >= to ? 'OK' : ''}
		</>
	);
}

const render = (line: DosLine): ReactNode[] => {
	if ('memory' in line) return [<MemoryTest key="memory" to={line.memory} />];
	if ('hex' in line) return Array.from({ length: line.hex }, hexLine);
	return [line.bright ? <b key="bright">{line.text}</b> : line.text];
};

/**
 * The boot screen: DOS text scrolling by, too fast to read (docs/adr/0014).
 * Any key or click skips it.
 */
export function DosBoot({ onDone }: { onDone: () => void }) {
	const [lines, setLines] = useState<ReactNode[]>([]);
	const screen = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const timers: ReturnType<typeof setTimeout>[] = [];
		let at = 0;
		for (const line of dosBoot) {
			at += line.delay;
			timers.push(setTimeout(() => setLines((all) => [...all, ...render(line)]), at));
		}
		timers.push(setTimeout(onDone, at + DOS_BOOT_PAUSE));
		// Skip on the next key or click (not the one that started the boot).
		const skip = setTimeout(() => {
			addEventListener('keydown', onDone, { once: true });
			addEventListener('pointerdown', onDone, { once: true });
		}, 300);
		return () => {
			for (const timer of timers) clearTimeout(timer);
			clearTimeout(skip);
			removeEventListener('keydown', onDone);
			removeEventListener('pointerdown', onDone);
		};
	}, [onDone]);

	// Keep the newest line in view, like a real terminal scrolling up.
	useEffect(() => {
		const el = screen.current;
		if (el && lines.length) el.scrollTop = el.scrollHeight;
	}, [lines]);

	return (
		<div ref={screen} className="dos" role="status" aria-label={copy.power.booting}>
			{lines.map((line, index) => (
				<div key={index} className="dos__line">
					{line}
				</div>
			))}
			<span className="dos__cursor" aria-hidden="true">
				_
			</span>
		</div>
	);
}
