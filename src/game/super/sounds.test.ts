import { describe, expect, it } from 'vitest';
import { type Shot, spawn } from './actors';
import { idle } from './hero';
import type { Level } from './level';
import { advance, type Play, startPlay } from './play';
import { levels } from './rooms';
import { heard } from './sounds';

const first = levels[0]?.level as Level;
const withButton = levels.find((entry) => entry.level.button)?.level as Level;
const withoutButton = levels.find((entry) => !entry.level.button)?.level as Level;

/** A go at the first level with the CTO's words already read: the game is running. */
const fresh = (level: Level = first): Play => ({ ...startPlay(level), talk: null });

const shot = (kind: Shot['kind'], x: number, age = 0): Shot => ({
	kind,
	x,
	y: 0,
	vx: 0,
	vy: 0,
	age,
});

describe('what a step of Super Ale sounds like', () => {
	it('is silent when nothing happens, and while a dialogue holds the game', () => {
		const play = fresh();
		expect(heard(play, advance(play, idle(), first), first)).toEqual([]);
		const talking = startPlay(first);
		expect(talking.talk).not.toBeNull();
		expect(heard(talking, advance(talking, { ...idle(), jump: true }, first), first)).toEqual([]);
	});

	it('jumps once, on the step he leaves the ground', () => {
		const standing = advance(fresh(), idle(), first);
		const up = advance(standing, { ...idle(), jump: true }, first);
		expect(heard(standing, up, first)).toEqual(['jump']);
		const higher = advance(up, { ...idle(), jump: true }, first);
		expect(heard(up, higher, first)).toEqual([]);
	});

	it('hears what he picks up', () => {
		const play = fresh();
		expect(heard(play, { ...play, taken: new Set([0]) }, first)).toEqual(['point']);
		expect(heard(play, { ...play, done: new Set([7]) }, first)).toEqual(['done']);
		expect(heard(play, { ...play, mokas: new Set([0]) }, first)).toEqual(['promote']);
		expect(heard(play, { ...play, connections: play.connections + 1000 }, first)).toEqual(['up']);
	});

	it('hears a size lost, and nothing but the fall when he dies', () => {
		const senior = { ...fresh(), hero: { ...fresh().hero, tall: true } };
		const junior = { ...senior, hero: { ...senior.hero, tall: false } };
		expect(heard(senior, junior, first)).toEqual(['hurt']);
		const principal = { ...senior, hero: { ...senior.hero, principal: true } };
		expect(heard(principal, senior, first)).toEqual(['hurt']);
		const dead: Play = { ...junior, state: 'fell', taken: new Set([0]) };
		expect(heard(senior, dead, first)).toEqual(['fall']);
		// Dead already: the steps that only count the seconds are silent.
		expect(heard(dead, { ...dead, gone: 1 }, first)).toEqual([]);
	});

	it('tells someone saving his place from a pipeline', () => {
		const play = fresh();
		const someone = first.people[0];
		expect(someone).toBeDefined();
		expect(heard(play, { ...play, saved: someone ?? play.saved }, first)).toEqual(['saved']);
		expect(heard(play, { ...play, saved: { x: 64, y: 64 } }, first)).toEqual(['pipe']);
	});

	it('hears a broken block start to go, once', () => {
		const play = fresh();
		const shaking = { ...play, shaken: new Map([[12, 1]]) };
		expect(heard(play, shaking, first)).toEqual(['crumble']);
		expect(heard(shaking, { ...shaking, time: 2 }, first)).toEqual([]);
	});

	it('hears something thrown nearby, as it is thrown', () => {
		const play = fresh();
		const near = play.hero.x + 40;
		expect(heard(play, { ...play, shots: [shot('bug', near)] }, first)).toEqual(['shot']);
		// Not one already in the air, one out of the picture, a container kicked back, or the fire.
		expect(heard(play, { ...play, shots: [shot('bug', near, 0.5)] }, first)).toEqual([]);
		expect(heard(play, { ...play, shots: [shot('bug', near + 400)] }, first)).toEqual([]);
		expect(heard(play, { ...play, shots: [shot('kicked', near)] }, first)).toEqual([]);
		expect(heard(play, { ...play, shots: [shot('ember', near)] }, first)).toEqual([]);
	});

	it('tells a stomp from a purchase, and from a boss', () => {
		const play = fresh();
		const stomped = { ...play, remark: { what: 'stomp' as const, count: 1 } };
		expect(heard(play, stomped, first)).toEqual(['stomp']);
		// The same remark still on screen a step later is not a second stomp.
		expect(heard(stomped, { ...stomped, time: 1 }, first)).toEqual([]);
		expect(heard(play, { ...play, remark: { what: 'fee', count: 1 } }, first)).toEqual(['fee']);
		// Debugging, what he touches is gone with no remark at all.
		const node = spawn({ kind: 'node', x: 0, y: 0 });
		expect(heard(play, { ...play, fallen: [{ actor: node, age: 0 }] }, first)).toEqual(['stomp']);

		const boss = spawn({ kind: 'ai', x: 0, y: 0 });
		const fight = { ...play, actors: [boss] };
		const felt = { ...stomped, actors: [{ ...boss, stomps: 1 }] };
		expect(heard(fight, felt, first)).toEqual(['bossHit']);
		const beaten = { ...stomped, actors: [{ ...boss, stomps: 3, mode: 'down' as const }] };
		expect(heard(fight, beaten, first)).toEqual(['bossBeaten']);
	});

	it('hears a flag go up, the button, and a level won without one', () => {
		const play = fresh();
		expect(heard(play, { ...play, raised: new Map([[0, 1]]) }, first)).toEqual(['flag']);
		const there = fresh(withButton);
		expect(heard(there, { ...there, stopped: 0 }, withButton)).toEqual(['button']);
		// The button's own sound is the end of that level: winning it adds nothing.
		const off = { ...there, stopped: 2.8 };
		expect(heard(off, { ...off, state: 'won' }, withButton)).toEqual([]);
		const done = fresh(withoutButton);
		expect(heard(done, { ...done, state: 'won' }, withoutButton)).toEqual(['flag']);
	});

	it("hears Internet Explorer's window come up, and debugging start and stop", () => {
		const play = fresh();
		const crashed: Play = { ...play, crash: { age: 0, nth: 0 } };
		expect(heard(play, crashed, first)).toEqual(['crash']);
		expect(heard(crashed, { ...crashed, crash: { age: 1, nth: 0 } }, first)).toEqual([]);
		const debugging: Play = { ...play, debug: { x: 0, y: 0, age: 0, left: 5, length: 5 } };
		expect(heard(play, debugging, first)).toEqual(['debugOn']);
		expect(heard(debugging, { ...debugging, debug: null }, first)).toEqual(['debugOff']);
		// Dying while debugging: only the fall.
		expect(heard(debugging, { ...debugging, debug: null, state: 'fell' }, first)).toEqual(['fall']);
	});
});
