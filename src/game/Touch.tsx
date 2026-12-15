// Both games on a phone (docs/adr/0009, layout A; docs/adr/0018): turned sideways, the game leaves
// its window and fills the screen, with a gamepad on both sides; held upright, it asks to be turned.
import type { PointerEvent, ReactNode, Ref } from 'react';
import { createPortal } from 'react-dom';
import { copy } from '../content/copy';
import { Glyph } from '../ui/Icon';
import { type PixelRows, Pixels } from '../ui/pixels';

/** What a button does. The same four buttons change job with the screen they are on. */
export type Action = 'up' | 'down' | 'left' | 'right' | 'push' | 'fire' | 'fly' | 'back';

/** A phone held upright, an arrow, and the same phone on its side. */
const TURN: PixelRows = [
	'........................',
	'........................',
	'.kkkkkkkk...............',
	'.kggggggk...............',
	'.kgnnnngk...yyyy........',
	'.kgnnnngk.......y.......',
	'.kgnnnngk........y......',
	'.kgnnnngk.........y.....',
	'.kgnnnngk.........y.....',
	'.kgnnnngk.......yyyyy...',
	'.kgnnnngk........yyy....',
	'.kgnnnngk.........y.....',
	'.kggggggk...............',
	'.kkkkkkkk...............',
	'........................',
	'..........kkkkkkkkkkkkk.',
	'..........kgggggggggggk.',
	'..........kgnnnnnnnnngk.',
	'..........kgnnnnnnnnngk.',
	'..........kgnnnnnnnnngk.',
	'..........kgnnnnnnnnngk.',
	'..........kgggggggggggk.',
	'..........kkkkkkkkkkkkk.',
	'........................',
];

/** A phone held upright: please turn it. `words`: each game says it its own way. */
export function TurnSideways({ words }: { words: { title: string; line: string } }) {
	return (
		<div className="game__rotate">
			<Pixels rows={TURN} size={96} />
			<h3 className="game__title">{words.title}</h3>
			<p className="game__subtitle">{words.line}</p>
		</div>
	);
}

function Key({
	action,
	label,
	children,
	big = false,
	hot = false,
	onPress,
}: {
	action: Action;
	label: string;
	children: ReactNode;
	big?: boolean;
	hot?: boolean;
	onPress: (action: Action, down: boolean) => void;
}) {
	// Held, not clicked: down when the finger lands, up when it lifts or slides off the screen.
	const down = (event: PointerEvent<HTMLButtonElement>) => {
		event.preventDefault();
		onPress(action, true);
		// Keep following this finger even if it slides off the button; some browsers refuse.
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {}
	};
	const up = () => onPress(action, false);
	return (
		<button
			type="button"
			className={['game-touch__key', big && 'is-big', hot && 'is-hot'].filter(Boolean).join(' ')}
			aria-label={label}
			onPointerDown={down}
			onPointerUp={up}
			onPointerCancel={up}
			onLostPointerCapture={up}
			onContextMenu={(event) => event.preventDefault()}
		>
			{children}
		</button>
	);
}

/**
 * The whole screen: turning on the left thumb, push and fire on the right, the picture in the
 * middle. In the cave list and on the results, the same buttons choose, fly and go back.
 */
export function Gamepad({
	flying,
	onPress,
	onExit,
	screen,
	buttons: b = copy.game.buttons,
	steer = false,
	children,
}: {
	/** The buttons' names. With no `fire`, there is no fire button. */
	buttons?: Record<Exclude<Action, 'push' | 'fire'> | 'push' | 'exit', string> & { fire?: string };
	flying: boolean;
	/** Left and right on the left thumb even when not flying: for walking about a map. */
	steer?: boolean;
	onPress: (action: Action, down: boolean) => void;
	onExit: () => void;
	screen: Ref<HTMLDivElement>;
	children: ReactNode;
}) {
	return createPortal(
		<div className="game-touch">
			<div className="game-touch__pad">
				<div className="game-touch__row">
					{flying || steer ? (
						<>
							<Key action="left" label={b.left} big onPress={onPress}>
								<Glyph id="back" />
							</Key>
							<Key action="right" label={b.right} big onPress={onPress}>
								<Glyph id="submenu" />
							</Key>
						</>
					) : (
						<>
							<Key action="up" label={b.up} big onPress={onPress}>
								<Glyph id="up" />
							</Key>
							<Key action="down" label={b.down} big onPress={onPress}>
								<Glyph id="down" />
							</Key>
						</>
					)}
				</div>
			</div>
			<div ref={screen} className="game-touch__screen">
				{children}
			</div>
			<div className="game-touch__pad">
				<button type="button" className="game-touch__exit" onClick={onExit}>
					{b.exit}
				</button>
				{flying ? (
					<>
						{b.fire && (
							<Key action="fire" label={b.fire} onPress={onPress}>
								{b.fire}
							</Key>
						)}
						<Key action="push" label={b.push} big hot onPress={onPress}>
							{b.push}
						</Key>
					</>
				) : (
					<>
						<Key action="back" label={b.back} onPress={onPress}>
							{b.back}
						</Key>
						<Key action="fly" label={b.fly} big hot onPress={onPress}>
							{b.fly}
						</Key>
					</>
				)}
			</div>
		</div>,
		document.body,
	);
}
