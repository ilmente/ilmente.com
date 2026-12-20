// Super Ale's sound effects: which ones a step of the game makes, and how each one goes.
// See docs/adr/0018-game-super-ale.md ("Sound effects")
import { beep, hiss, note, run, soon } from '../chip';
import { beaten, isBoss } from './actors';
import { MOVE } from './hero';
import type { Level } from './level';
import type { Play } from './play';

export type Sound =
	| 'jump'
	| 'point'
	/** A sticky note ticked. */
	| 'done'
	| 'stomp'
	/** A size lost: Principal to Senior, Senior to Junior. */
	| 'hurt'
	/** Dead, whatever of. */
	| 'fall'
	/** A moka pot. */
	| 'promote'
	| 'up'
	| 'saved'
	/** A stomp that cost story points: iOS, and what it sells separately. */
	| 'fee'
	| 'pipe'
	/** A broken block going from under him. */
	| 'crumble'
	| 'shot'
	| 'bossHit'
	| 'bossBeaten'
	/** A flag sent up its pole, and a level won without a button. */
	| 'flag'
	| 'button';

/** Something thrown further off than this, in pixels, is out of the picture: not heard. */
const EARSHOT = 180;

const stompsOn = (play: Play) =>
	play.actors.reduce((sum, actor) => sum + (isBoss(actor) ? actor.stomps : 0), 0);

const bossesDown = (play: Play) =>
	play.actors.filter((actor) => isBoss(actor) && beaten(actor)).length;

/**
 * What one step of the game sounded like: `before` and `after` are the two sides of an `advance`.
 * The game itself knows nothing of sound; this reads it off what changed.
 */
export function heard(before: Play, after: Play, level: Level): Sound[] {
	if (before === after || before.state !== 'playing') return [];
	// Dying is the only thing heard of the step that killed him.
	if (after.state === 'fell') return ['fall'];
	const sounds = new Set<Sound>();

	// Only the step he leaves the ground has him going up at exactly a jump's speed.
	if (after.hero.vy === -MOVE.jump && before.hero.vy !== -MOVE.jump) sounds.add('jump');
	if (after.taken.size > before.taken.size) sounds.add('point');
	if (after.done.size > before.done.size) sounds.add('done');
	if (after.connections > before.connections) sounds.add('up');
	if (after.mokas.size > before.mokas.size) sounds.add('promote');
	if ((before.hero.tall && !after.hero.tall) || (before.hero.principal && !after.hero.principal))
		sounds.add('hurt');

	// His place is saved by someone he walks up to, or by coming out of a pipeline.
	if (after.saved !== before.saved)
		sounds.add(level.people.some((person) => person === after.saved) ? 'saved' : 'pipe');

	for (const index of after.shaken.keys())
		if (!before.shaken.has(index)) {
			sounds.add('crumble');
			break;
		}

	const thrown = after.shots.some(
		(shot) =>
			shot.age === 0 &&
			shot.kind !== 'kicked' &&
			shot.kind !== 'ember' &&
			Math.abs(shot.x - after.hero.x) < EARSHOT,
	);
	if (thrown) sounds.add('shot');

	// A boss going down drowns out the stomp that did it; a stomp it felt, the plain one.
	if (bossesDown(after) > bossesDown(before)) sounds.add('bossBeaten');
	else if (stompsOn(after) > stompsOn(before)) sounds.add('bossHit');
	else if (after.remark !== before.remark && after.remark?.what === 'fee') sounds.add('fee');
	else if (
		(after.remark !== before.remark && after.remark?.what === 'stomp') ||
		// Debugging, whatever he touches is gone without a stomp.
		after.fallen.some((gone) => gone.age === 0)
	)
		sounds.add('stomp');

	if (after.raised.size > before.raised.size) sounds.add('flag');
	if (before.stopped === null && after.stopped !== null) sounds.add('button');
	// A level with no button ends with its boss: the same few notes as a flag.
	if (after.state === 'won' && !level.button) sounds.add('flag');

	return [...sounds];
}

const bump = (at: number) =>
	beep(at, { wave: 'triangle', from: 170, to: 90, time: 0.06, volume: 0.4, hold: true });

/** Notes written out, as `B5/0.06 E6/0.22`: each a name and how many seconds it lasts. */
const tune = (written: string) =>
	written.split(' ').map((one) => {
		const [name = '', time] = one.split('/');
		return [note(name), Number(time)] as const;
	});

/** How each one goes, starting at `at` on the chip's clock. */
const EFFECTS: Record<Sound, (at: number) => void> = {
	jump: (at) => beep(at, { wave: 'triangle', from: 480, to: 920, time: 0.08, volume: 0.3 }),
	point: (at) => run(at, 0.5, tune('B5/0.06 E6/0.22'), 0.16),
	done: (at) => run(bump(at), 0.125, tune('G6/0.05 C7/0.2'), 0.16),
	stomp: (at) => run(at, 'triangle', tune('E4/0.035 E5/0.07'), 0.4),
	hurt: (at) => run(at, 0.125, tune('A4/0.06 F4/0.06 C#4/0.06 A3/0.14'), 0.2),
	fall: (at) => beep(at, { wave: 0.25, from: 720, to: 70, time: 0.75, volume: 0.18 }),
	promote: (at) => run(at, 0.25, tune('C5/0.06 E5/0.06 G5/0.06 C6/0.06 E6/0.06 G6/0.06'), 0.16),
	up: (at) => run(at, 0.5, tune('G5/0.07 C6/0.07 E6/0.07 C6/0.07 G6/0.28'), 0.16),
	// Two voices climbing together, over a bass.
	saved: (at) => {
		run(at, 0.25, tune('A5/0.11 C6/0.11 F6/0.11 A6/0.5'), 0.12);
		run(at, 0.5, tune('F5/0.11 A5/0.11 C6/0.11 F6/0.5'), 0.09);
		run(at, 'triangle', tune('F3/0.33 F4/0.5'), 0.35);
	},
	fee: (at) => run(at, 0.5, tune('E6/0.06 B5/0.06 F#5/0.2'), 0.16),
	pipe: (at) => run(at, 'triangle', tune('G5/0.07 F5/0.07 E5/0.07 D5/0.07 C5/0.07 C4/0.2'), 0.35),
	// It creaks for as long as the block holds (`BROKEN.hold`), then drops, and lands.
	crumble: (at) => {
		run(at, 'triangle', tune('G2/0.065 A#2/0.065 G2/0.065 A#2/0.065 G2/0.065 A#2/0.065'), 0.4);
		const end = beep(at + 0.4, {
			wave: 'triangle',
			from: 300,
			to: 45,
			time: 0.32,
			volume: 0.4,
			hold: true,
		});
		hiss(end, { from: 0.12, to: 0.04, time: 0.12, volume: 0.25 });
	},
	shot: (at) =>
		beep(at, { wave: 0.125, from: 2200, to: 500, time: 0.07, volume: 0.08, hold: true }),
	// Two notes that clash, and a thud under them.
	bossHit: (at) => {
		beep(at, { wave: 0.125, from: note('A3'), time: 0.2, volume: 0.14 });
		beep(at, { wave: 0.125, from: note('D#4'), time: 0.2, volume: 0.14 });
		beep(at, { wave: 'triangle', from: 110, to: 45, time: 0.2, volume: 0.45 });
	},
	// Bells climbing to a long chord, with an echo behind them.
	bossBeaten: (at) => {
		const climb = tune('C5/0.08 E5/0.08 G5/0.08 C6/0.08 E6/0.08 G6/0.08');
		const end = run(at, 'triangle', climb, 0.35);
		run(at + 0.1, 0.125, climb, 0.04);
		run(end, 'triangle', tune('C7/0.9'), 0.35);
		run(end, 0.25, tune('E6/0.9'), 0.1);
		run(end, 0.5, tune('G5/0.9'), 0.08);
	},
	flag: (at) => {
		run(at, 0.25, tune('C5/0.1 E5/0.1 G5/0.1 C6/0.2 G5/0.1 C6/0.45'), 0.16);
		run(at, 'triangle', tune('C3/0.3 G3/0.3 C3/0.45'), 0.35);
	},
	// As long as the release takes to go off (`RULES.shutdown`): a rumble up, then all of it at once.
	button: (at) => {
		beep(at, { wave: 'triangle', from: 55, to: 220, time: 1.2, volume: 0.4, hold: true });
		hiss(at, { from: 0.05, to: 0.8, time: 1.2, volume: 0.18, swell: true });
		const up = at + 1.25;
		run(
			up,
			0.25,
			tune('C4/0.07 G4/0.07 C5/0.07 E5/0.07 G5/0.07 C6/0.07 E6/0.07 G6/0.07 C7/0.7'),
			0.16,
		);
		run(up, 0.5, tune('C5/0.56 E6/0.7'), 0.09);
		run(up, 'triangle', tune('C3/0.56 C2/0.7'), 0.4);
	},
};

/** Plays them, now. Nothing happens while the sound is off, or before the first key or tap. */
export function sound(sounds: readonly Sound[]) {
	if (sounds.length === 0) return;
	const at = soon();
	if (at === null) return;
	for (const one of sounds) EFFECTS[one](at);
}
