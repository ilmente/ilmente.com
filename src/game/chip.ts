// The games' sound: what an 8-bit chip could do, made in the browser as it is needed. No files.
// See docs/adr/0018-game-super-ale.md ("Sound effects")
import { isOff, KEYS, load, save } from '../os/storage';

/** A triangle, or a pulse by how much of each cycle it is high: thin, bright, hollow. */
export type Wave = 'triangle' | 0.125 | 0.25 | 0.5;

interface Chip {
	ctx: AudioContext;
	out: GainNode;
	noise: AudioBuffer;
	pulses: Map<number, PeriodicWave>;
}

/** How loud everything is, of what the machine can do. */
const VOLUME = 0.5;

let chip: Chip | null = null;
let muted: boolean | null = null;

/** Whether the visitor has switched the sound off. The machine remembers. */
export const isMuted = (): boolean => {
	muted ??= load(KEYS.sound, isOff) === 'off';
	return muted;
};

export function setMuted(value: boolean) {
	muted = value;
	save(KEYS.sound, value ? 'off' : undefined);
}

/**
 * To be called from a key or a tap: a browser lets sound start only from one. It builds the chip
 * the first time, and wakes it if the browser has put it to sleep.
 */
export function wake() {
	if (typeof AudioContext === 'undefined') return;
	if (!chip) {
		const ctx = new AudioContext();
		const out = ctx.createGain();
		out.gain.value = VOLUME;
		out.connect(ctx.destination);
		// Two seconds of noise as a chip makes it: all the way up or all the way down.
		const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
		const data = noise.getChannelData(0);
		for (let i = 0; i < data.length; i++) data[i] = Math.random() < 0.5 ? -1 : 1;
		chip = { ctx, out, noise, pulses: new Map() };
	}
	if (chip.ctx.state === 'suspended') void chip.ctx.resume();
}

/** When a sound asked for now starts, on the chip's clock; `null` while there is none to be heard. */
export function soon(): number | null {
	if (chip?.ctx.state !== 'running' || isMuted()) return null;
	return chip.ctx.currentTime + 0.01;
}

function shape(osc: OscillatorNode, wave: Wave, { ctx, pulses }: Chip) {
	if (wave === 'triangle') {
		osc.type = 'triangle';
		return;
	}
	let pulse = pulses.get(wave);
	if (!pulse) {
		const size = 64;
		const real = new Float32Array(size);
		for (let n = 1; n < size; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * wave);
		pulse = ctx.createPeriodicWave(real, new Float32Array(size));
		pulses.set(wave, pulse);
	}
	osc.setPeriodicWave(pulse);
}

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** A note's pitch in Hz, by its name: `A4` is 440, `C#5` a little over an octave above middle C. */
export const note = (name: string): number => {
	const sharp = name[1] === '#';
	const octave = Number(name.slice(sharp ? 2 : 1));
	const key = 12 * (octave + 1) + (STEPS[name[0] ?? ''] ?? 0) + (sharp ? 1 : 0);
	return 440 * 2 ** ((key - 69) / 12);
};

export interface Beep {
	wave?: Wave;
	/** Hz. With `to`, the pitch slides there over the note. */
	from: number;
	to?: number;
	/** Seconds. */
	time: number;
	volume?: number;
	/** Full volume to the end; otherwise it dies away. */
	hold?: boolean;
}

/** One note, starting at `at`. Returns when it ends. */
export function beep(at: number, { wave = 0.5, from, to, time, volume = 0.2, hold }: Beep): number {
	if (!chip) return at + time;
	const osc = chip.ctx.createOscillator();
	const gain = chip.ctx.createGain();
	shape(osc, wave, chip);
	osc.frequency.setValueAtTime(from, at);
	if (to) osc.frequency.exponentialRampToValueAtTime(to, at + time);
	gain.gain.setValueAtTime(volume, at);
	if (!hold) gain.gain.linearRampToValueAtTime(volume * 0.25, at + time);
	gain.gain.setValueAtTime(0, at + time);
	osc.connect(gain).connect(chip.out);
	osc.start(at);
	osc.stop(at + time + 0.02);
	return at + time;
}

/** Notes one after another, each a pitch and its seconds. Returns when the last ends. */
export function run(
	at: number,
	wave: Wave,
	notes: readonly (readonly [number, number])[],
	volume = 0.2,
): number {
	let end = at;
	for (const [from, time] of notes) end = beep(end, { wave, from, time, volume });
	return end;
}

export interface Hiss {
	/** How coarse it is: 1 is a hiss, 0.05 a rumble. With `to`, it slides there. */
	from?: number;
	to?: number;
	time: number;
	volume?: number;
	/** Growing from nothing; otherwise it dies away. */
	swell?: boolean;
}

/** Noise, starting at `at`. Returns when it ends. */
export function hiss(at: number, { from = 1, to = from, time, volume = 0.2, swell }: Hiss): number {
	if (!chip) return at + time;
	const source = chip.ctx.createBufferSource();
	const gain = chip.ctx.createGain();
	source.buffer = chip.noise;
	source.loop = true;
	source.playbackRate.setValueAtTime(from, at);
	source.playbackRate.exponentialRampToValueAtTime(to, at + time);
	gain.gain.setValueAtTime(swell ? 0.001 : volume, at);
	gain.gain.linearRampToValueAtTime(swell ? volume : 0.001, at + time);
	gain.gain.setValueAtTime(0, at + time);
	source.connect(gain).connect(chip.out);
	source.start(at, Math.random());
	source.stop(at + time + 0.02);
	return at + time;
}

export interface Whoosh {
	/** Hz: everything above it is taken out of the noise. With `to`, it slides there. */
	from: number;
	to?: number;
	time: number;
	volume?: number;
	/** Seconds it takes to come, and to go. */
	attack?: number;
	release?: number;
}

/**
 * Noise with its top taken off, starting at `at`: soft, as no chip of the time could make it. It
 * comes and goes gently, so it never clicks. Returns when it ends.
 */
export function whoosh(
	at: number,
	{ from, to = from, time, volume = 0.5, attack = 0.05, release = 0.1 }: Whoosh,
): number {
	if (!chip) return at + time;
	const source = chip.ctx.createBufferSource();
	const filter = chip.ctx.createBiquadFilter();
	const gain = chip.ctx.createGain();
	source.buffer = chip.noise;
	source.loop = true;
	filter.type = 'lowpass';
	filter.Q.value = 0.7;
	filter.frequency.setValueAtTime(from, at);
	filter.frequency.exponentialRampToValueAtTime(to, at + time);
	gain.gain.setValueAtTime(0, at);
	gain.gain.linearRampToValueAtTime(volume, at + attack);
	gain.gain.setValueAtTime(volume, Math.max(at + attack, at + time - release));
	gain.gain.linearRampToValueAtTime(0, at + time);
	source.connect(filter).connect(gain).connect(chip.out);
	source.start(at, Math.random());
	source.stop(at + time + 0.02);
	return at + time;
}

/** A soft noise that stays on, for as long as it is kept: an engine. */
export interface Drone {
	/** How loud, and the Hz above which the noise is taken out. Both slide there in a moment. */
	set(volume: number, cutoff: number): void;
	stop(): void;
}

/** A drone, silent until it is set; `null` before the first key or tap, while there is no chip. */
export function drone(): Drone | null {
	if (!chip) return null;
	const { ctx, out, noise } = chip;
	const source = ctx.createBufferSource();
	const filter = ctx.createBiquadFilter();
	const gain = ctx.createGain();
	source.buffer = noise;
	source.loop = true;
	filter.type = 'lowpass';
	filter.Q.value = 0.7;
	gain.gain.value = 0;
	source.connect(filter).connect(gain).connect(out);
	source.start(0, Math.random());
	return {
		set(volume, cutoff) {
			gain.gain.setTargetAtTime(isMuted() ? 0 : volume, ctx.currentTime, 0.04);
			filter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.04);
		},
		stop() {
			source.stop();
			gain.disconnect();
		},
	};
}
