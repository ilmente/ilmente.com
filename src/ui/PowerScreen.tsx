import { type CSSProperties, useCallback, useEffect, useState } from 'react';
import { copy } from '../content/copy';
import { type Power, power } from '../os/power';
import { BlueScreen } from './BlueScreen';
import { Button } from './Button';
import { DosBoot } from './DosBoot';
import { Icon } from './Icon';

/** How long each part lasts, in ms (owner feedback: "a bit slower"). */
const MS = { hint: 1300, fade: 1200, restart: 1600, updates: 3400, joke: 2000 } as const;

interface Phase {
	title: string;
	hints: readonly string[];
	ms: number;
	/** Count fake updates up to this number while the phase runs. */
	updates?: number;
	/** Fade to black at the end of Shut Down. */
	fade?: boolean;
}

const perHint = (hints: readonly string[]) => hints.length * MS.hint;

const shutDown: Phase[] = [
	{ ...copy.power.shutDown, ms: perHint(copy.power.shutDown.hints) },
	{
		title: copy.power.shutDown.title,
		hints: copy.power.shutDown.hints.slice(-1),
		ms: MS.fade,
		fade: true,
	},
];

const restart: Phase[] = [
	{ ...copy.power.restart, ms: MS.restart },
	{ ...copy.power.updates, ms: MS.updates, updates: copy.power.updates.total },
	{ ...copy.power.joke, ms: MS.joke },
];

/** Everything that covers the whole screen: driven by the power state, never by windows. */
export function PowerScreen({ state }: { state: Power }) {
	switch (state.mode) {
		case 'on':
			return null;
		case 'crashed':
			return <BlueScreen code={state.code} culprit={state.culprit} />;
		case 'shutting-down':
			return <Sequence key="shut-down" phases={shutDown} onDone={power.off} />;
		case 'restarting':
			return <Restart />;
		case 'booting':
			return <DosBoot onDone={power.on} />;
		case 'off':
			return <OffScreen />;
	}
}

/** Restart: the updates joke, then the DOS boot, then the desktop. */
function Restart() {
	const [booting, setBooting] = useState(false);
	const boot = useCallback(() => setBooting(true), []);
	return booting ? <DosBoot onDone={power.on} /> : <Sequence phases={restart} onDone={boot} />;
}

/** Steps through the phases, then calls `onDone`. */
function Sequence({ phases, onDone }: { phases: Phase[]; onDone: () => void }) {
	const [index, setIndex] = useState(0);
	const phase = phases[index];

	useEffect(() => {
		if (!phase) return onDone();
		const timer = setTimeout(() => setIndex(index + 1), phase.ms);
		return () => clearTimeout(timer);
	}, [index, phase, onDone]);

	const shown = phase ?? phases[phases.length - 1];
	if (!shown) return null;
	return (
		<div className="power-screen" role="status">
			<div className="power-screen__logo">
				<Icon id="finestre" size={128} />
			</div>
			<p className="power-screen__text">{shown.title}</p>
			{shown.updates ? (
				<Updates key={index} total={shown.updates} ms={shown.ms} />
			) : (
				<Progress key={index} ms={shown.fade ? undefined : shown.ms} />
			)}
			<Hints key={`hints-${index}`} hints={shown.hints} every={MS.hint} />
			{shown.fade && <div className="power-screen__fade" style={msStyle(shown.ms)} />}
		</div>
	);
}

const msStyle = (ms: number) => ({ '--sequence-ms': `${ms}ms` }) as CSSProperties;

/** A bar that fills in blocks: over `ms`, or full when no time is given. */
function Progress({ ms, value }: { ms?: number | undefined; value?: number }) {
	const style =
		value !== undefined
			? { width: `${Math.round(value * 16) * (100 / 16)}%`, animation: 'none' }
			: ms === undefined
				? { width: '100%', animation: 'none' }
				: msStyle(ms);
	return (
		<div className="power-screen__progress" aria-hidden="true">
			<div className="power-screen__bar" style={style} />
		</div>
	);
}

/** Fake updates: counts up, slowly at first, then suspiciously fast. */
function Updates({ total, ms }: { total: number; ms: number }) {
	const [count, setCount] = useState(1);
	useEffect(() => {
		const start = performance.now();
		const timer = setInterval(() => {
			const t = Math.min(1, (performance.now() - start) / ms);
			setCount(Math.max(1, Math.round(total * t ** 2)));
		}, 50);
		return () => clearInterval(timer);
	}, [total, ms]);
	return (
		<>
			<Progress value={count / total} />
			<p className="power-screen__count">{copy.power.updates.progress(count, total)}</p>
		</>
	);
}

/** One hint at a time, changing every `every` ms. */
function Hints({ hints, every }: { hints: readonly string[]; every: number }) {
	const [index, setIndex] = useState(0);
	useEffect(() => {
		if (hints.length < 2) return;
		const timer = setInterval(() => setIndex((i) => Math.min(i + 1, hints.length - 1)), every);
		return () => clearInterval(timer);
	}, [hints, every]);
	return <p className="power-screen__hint">{hints[index]}</p>;
}

/** Off: a black screen, a power button, and a very small note. */
function OffScreen() {
	return (
		<div className="power-screen power-screen--off">
			<Button
				variant="flat"
				className="power-screen__button"
				aria-label={copy.power.turnOn}
				onClick={power.boot}
				autoFocus
			>
				<Icon id="power" size={64} />
			</Button>
			<p className="power-screen__small">{copy.power.powerBackUp}</p>
		</div>
	);
}
