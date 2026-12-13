import { type ReactNode, useEffect, useRef, useState } from 'react';
import { copy } from '../content/copy';
import { DOS_SHUTDOWN_PAUSE, type DosLine, dosShutdown } from '../content/dosShutdown';
import { roll } from '../content/vary';

const hexByte = () => roll(256).toString(16).toUpperCase().padStart(2, '0');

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

const render = (line: DosLine): ReactNode[] => {
	if ('hex' in line) return Array.from({ length: line.hex }, hexLine);
	return [line.bright ? <b key="bright">{line.text}</b> : line.text];
};

/**
 * Shut Down: DOS text scrolling by, too fast to read, then the picture collapses to a line and a
 * dot, like an old monitor switching off (docs/adr/0014). Any key or click skips to the end.
 */
export function DosShutdown({ onDone }: { onDone: () => void }) {
	const [lines, setLines] = useState<ReactNode[]>([]);
	const [off, setOff] = useState(false);
	const screen = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const timers: ReturnType<typeof setTimeout>[] = [];
		const switchOff = () => setOff(true);
		let at = 0;
		for (const line of dosShutdown) {
			at += line.delay;
			timers.push(setTimeout(() => setLines((all) => [...all, ...render(line)]), at));
		}
		timers.push(setTimeout(switchOff, at + DOS_SHUTDOWN_PAUSE));
		// Skip on the next key or click (not the one that started it).
		const skip = setTimeout(() => {
			addEventListener('keydown', switchOff, { once: true });
			addEventListener('pointerdown', switchOff, { once: true });
		}, 300);
		return () => {
			for (const timer of timers) clearTimeout(timer);
			clearTimeout(skip);
			removeEventListener('keydown', switchOff);
			removeEventListener('pointerdown', switchOff);
		};
	}, []);

	// Keep the newest line in view, like a real terminal scrolling up.
	useEffect(() => {
		const el = screen.current;
		if (el && lines.length) el.scrollTop = el.scrollHeight;
	}, [lines]);

	return (
		<div
			ref={screen}
			className={`dos${off ? ' is-switching-off' : ''}`}
			role="status"
			aria-label={copy.power.shuttingDown}
			onAnimationEnd={(event) => {
				if (event.animationName === 'crt-off') onDone();
			}}
		>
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
