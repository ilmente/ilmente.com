import { describe, expect, it } from 'vitest';
import messages from '../../../host/messages.json';
import {
	apply,
	type FromPlayer,
	finalName,
	NOBODY,
	PROTOCOL,
	readMessage,
	roomAddress,
	roomOf,
	typedName,
	typedRoom,
} from './net';

describe('the messages, as the room sends them (host/messages.json)', () => {
	it('speaks the same version as the room', () => {
		expect(messages.version).toBe(PROTOCOL);
	});

	it('reads every message the room sends, exactly', () => {
		for (const example of messages.toPlayer)
			expect(readMessage(JSON.stringify(example))).toEqual(example);
	});

	it('sends messages the room knows', () => {
		const sent: FromPlayer[] = [
			{ t: 'hello', v: PROTOCOL, name: 'ALE' },
			{ t: 'say', d: { kind: 'ship', x: 120.5, y: 64, a: 3, f: true, c: false, p: false } },
			{ t: 'say', d: null },
			{
				t: 'start',
				d: { arena: { type: 'battlefield', theme: 'theDeep', edges: 'open', seed: 1234 } },
			},
			{ t: 'end' },
		];
		expect(sent).toEqual(messages.fromPlayer);
	});

	it('ignores anything else', () => {
		for (const text of [
			'',
			'nope',
			'[]',
			'{"t":"shout"}',
			'{"t":"joined","player":{"id":0,"name":"A","colour":0,"shade":0}}',
			'{"t":"joined","player":{"id":1,"name":"ELEVEN CHAR","colour":0,"shade":0}}',
			'{"t":"joined","player":{"id":1,"name":"A","colour":360,"shade":0}}',
			'{"t":"joined","player":{"id":1,"name":"A","colour":1.5,"shade":0}}',
			'{"t":"joined","player":{"id":1,"name":"A","colour":10,"shade":2}}',
			'{"t":"joined","player":{"id":1,"name":"A","colour":10}}',
			'{"t":"refused","why":"bored","v":1}',
			'{"t":"started","round":{"id":1,"players":[0],"d":null}}',
			'{"t":"started","round":{"id":1,"players":[1]}}',
			'{"t":"started","round":{"players":[1],"d":null}}',
		])
			expect(readMessage(text)).toBeNull();
	});
});

describe('names', () => {
	it('are typed with the signs the font has, ten at most, case left alone', () => {
		expect(typedName('ale')).toBe('ale');
		expect(typedName('  top gun!')).toBe('top gun!');
		expect(typedName('<b>élan</b>')).toBe('blanb');
		expect(typedName('abcdefghijklm')).toBe('abcdefghij');
	});

	it('join in capitals, and need something in them', () => {
		expect(finalName('   ')).toBeNull();
		expect(finalName('Ace ')).toBe('ACE');
	});
});

describe('the room in the address', () => {
	it('is a quick tunnel on trycloudflare.com, and nowhere else', () => {
		expect(roomAddress('cedar-ocean-violet-lamp', 'ilmente.com')).toBe(
			'wss://cedar-ocean-violet-lamp.trycloudflare.com/',
		);
		for (const room of ['evil.com', 'a.b-c', 'word', 'UPPER-CASE', 'x-y/../z', 'example.com:443'])
			expect(roomAddress(room, 'ilmente.com')).toBeNull();
		expect(roomAddress(null, 'ilmente.com')).toBeNull();
	});

	it('can be typed as it is said: capitals and spaces are fine', () => {
		expect(typedRoom('Cedar ocean <violet> lamp!')).toBe('Cedar ocean violet lamp');
		expect(roomOf('  Cedar  ocean violet LAMP ')).toBe('cedar-ocean-violet-lamp');
		expect(roomOf('cedar-ocean-violet-lamp')).toBe('cedar-ocean-violet-lamp');
		expect(roomAddress(roomOf('Cedar ocean violet lamp'), 'ilmente.com')).toBe(
			'wss://cedar-ocean-violet-lamp.trycloudflare.com/',
		);
		expect(roomAddress(roomOf('cedar'), 'ilmente.com')).toBeNull();
		expect(roomAddress(roomOf(''), 'ilmente.com')).toBeNull();
	});

	it('can be on this computer, only while the site is too', () => {
		expect(roomAddress('localhost:8787', 'localhost')).toBe('ws://localhost:8787/');
		expect(roomAddress('localhost:8787', 'ilmente.com')).toBeNull();
	});
});

describe('who is in the room', () => {
	const ale = { id: 1, name: 'ALE', colour: 212, shade: 0 };
	const bob = { id: 2, name: 'BOB', colour: 48, shade: 1 };

	it('follows arrivals, departures and the captain', () => {
		let state = apply(NOBODY, {
			t: 'welcome',
			v: 1,
			you: 2,
			captain: 1,
			players: [ale, bob],
			round: null,
		});
		expect(state).toEqual({ status: 'in', you: 2, captain: 1, players: [ale, bob], round: null });
		const cat = { id: 3, name: 'CAT', colour: 130, shade: 0 };
		state = apply(state, { t: 'joined', player: cat });
		state = apply(state, { t: 'left', id: 1, captain: 2 });
		expect(state).toEqual({ status: 'in', you: 2, captain: 2, players: [bob, cat], round: null });
	});

	it('follows rounds starting and ending', () => {
		const round = {
			id: 1,
			players: [1, 2],
			d: { arena: { type: 'dogfight', theme: 'geode', seed: 9 } },
		};
		let state = apply(NOBODY, {
			t: 'welcome',
			v: 1,
			you: 2,
			captain: 1,
			players: [ale, bob],
			round,
		});
		expect(state.round).toEqual(round);
		state = apply(state, { t: 'ended' });
		expect(state.round).toBeNull();
		state = apply(state, { t: 'started', round });
		expect(state.round).toEqual(round);
	});

	it('says why it was turned away', () => {
		expect(apply(NOBODY, { t: 'refused', why: 'full', v: 1 }).status).toBe('full');
		expect(apply(NOBODY, { t: 'refused', why: 'version', v: PROTOCOL - 1 }).status).toBe('version');
		expect(apply(NOBODY, { t: 'refused', why: 'version', v: PROTOCOL + 1 }).status).toBe('newer');
	});
});
