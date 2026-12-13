import { type CSSProperties, useCallback, useEffect, useState } from 'react';
import { copy, OS } from '../content/copy';
import { type Power, power } from '../os/power';
import { BlueScreen } from './BlueScreen';
import { Button } from './Button';
import { DosShutdown } from './DosShutdown';
import { Icon } from './Icon';
import { bootLogo } from './icons';
import { Pixels } from './pixels';

/** How long each part lasts, in ms. Every screen fades in and out, in steps, through black. */
export const POWER_MS = { fade: 450, startup: 2800 } as const;

type Step = 'dos' | 'startup';

interface Plan {
	steps: Step[];
	end: () => void;
	/** Ends on the desktop: the black lifts at the end, instead of staying. */
	lift: boolean;
}

/** What each power mode plays, and where it ends. */
const plans: Record<'shutting-down' | 'restarting' | 'booting', Plan> = {
	'shutting-down': { steps: ['dos'], end: power.off, lift: false },
	restarting: { steps: ['dos', 'startup'], end: power.on, lift: true },
	booting: { steps: ['startup'], end: power.on, lift: true },
};

const fadeStyle = { '--fade-ms': `${POWER_MS.fade}ms` } as CSSProperties;

/** Everything that covers the whole screen: driven by the power state, never by windows. */
export function PowerScreen({ state }: { state: Power }) {
	// Where we came from: only a screen that starts over the desktop fades the desktop out.
	const [mode, setMode] = useState(state.mode);
	const [from, setFrom] = useState(state.mode);
	if (mode !== state.mode) {
		setFrom(mode);
		setMode(state.mode);
	}

	switch (state.mode) {
		case 'on':
			return null;
		case 'crashed':
			return <BlueScreen code={state.code} culprit={state.culprit} />;
		case 'off':
			return <OffScreen />;
		default:
			return <Sequence key={state.mode} {...plans[state.mode]} fadeIn={from === 'on'} />;
	}
}

/**
 * Plays the steps one after another, each fading in from black and out to black. At the very end
 * the black lifts too, when the desktop is waiting behind it.
 */
function Sequence({ steps, end, lift, fadeIn }: Plan & { fadeIn: boolean }) {
	const [index, setIndex] = useState(0);
	const [leaving, setLeaving] = useState(false);
	const step = steps[index];
	const last = index === steps.length - 1;

	const next = useCallback(() => setLeaving(true), []);

	useEffect(() => {
		if (!leaving) return;
		const timer = setTimeout(() => {
			if (last) return end();
			setLeaving(false);
			setIndex((i) => i + 1);
		}, POWER_MS.fade);
		return () => clearTimeout(timer);
	}, [leaving, last, end]);

	const classes = ['power', fadeIn && 'is-fading-in', leaving && last && lift && 'is-lifting'];
	return (
		<div className={classes.filter(Boolean).join(' ')} style={fadeStyle}>
			<div key={index} className={`power__step${leaving ? ' is-leaving' : ''}`}>
				{step === 'dos' && <DosShutdown onDone={next} />}
				{step === 'startup' && <Startup onDone={next} />}
			</div>
		</div>
	);
}

/** Start-up: the logo, big; the name, small; a progress bar and a line or two under it. */
function Startup({ onDone }: { onDone: () => void }) {
	const [hint, setHint] = useState(0);
	useEffect(() => {
		const hints = copy.power.startup.length;
		const every = POWER_MS.startup / hints;
		const timer = setInterval(() => setHint((i) => Math.min(i + 1, hints - 1)), every);
		const done = setTimeout(onDone, POWER_MS.startup);
		return () => {
			clearInterval(timer);
			clearTimeout(done);
		};
	}, [onDone]);

	return (
		<div
			className="startup"
			role="status"
			aria-label={copy.power.booting}
			style={{ '--sequence-ms': `${POWER_MS.startup}ms` } as CSSProperties}
		>
			<div className="startup__logo">
				<Pixels rows={bootLogo} size={256} />
			</div>
			<p className="startup__name">
				{OS.name} <b>{OS.version}</b>
			</p>
			<div className="startup__progress" aria-hidden="true">
				<div className="startup__bar" />
			</div>
			<p className="startup__hint">{copy.power.startup[hint]}</p>
		</div>
	);
}

/** Off: a black screen, a power button, and a very small note. */
function OffScreen() {
	return (
		<div className="power power--off" style={fadeStyle}>
			<div className="power__step off">
				<Button
					variant="flat"
					className="off__button"
					aria-label={copy.power.turnOn}
					onClick={power.boot}
					autoFocus
				>
					<Icon id="power" size="large" />
				</Button>
				<p className="off__note">{copy.power.powerBackUp}</p>
			</div>
		</div>
	);
}
