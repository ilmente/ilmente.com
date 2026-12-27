// The Tape Deck's insides: one song at a time, streamed through a ten-band equaliser. No React here;
// the window (TapeDeck.tsx) reads the state and turns the knobs. See docs/adr/0021-tape-deck.md
import type { Song } from '../build/songs';
import { roll } from '../content/vary';

/** The equaliser's bands, in hertz: the ten every player of the time had. */
export const BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000] as const;
/** How far a band goes up or down, in decibels. */
export const GAIN = 12;

/** Ready-made settings, one gain per band. The first is what it starts with: the song as recorded. */
export const PRESETS = [
	{ id: 'flat', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
	{ id: 'rock', gains: [7, 4, -4, -6, -2, 3, 7, 8, 8, 8] },
	{ id: 'bass', gains: [9, 8, 6, 3, 0, -3, -5, -6, -6, -6] },
	{ id: 'vocal', gains: [-4, -2, 2, 5, 6, 5, 3, 0, -2, -3] },
] as const;
export type Preset = (typeof PRESETS)[number]['id'] | 'custom';

export interface PlayerState {
	/** Which song is in, by its place in the list. */
	index: number;
	status: 'stopped' | 'playing' | 'paused';
	/** Seconds into the song. */
	time: number;
	/** 0 to 100. */
	volume: number;
	/** -100 (left) to 100 (right). */
	balance: number;
	equaliser: boolean;
	/** Before the bands, in decibels. */
	preamp: number;
	gains: readonly number[];
	preset: Preset;
	shuffle: boolean;
	repeat: boolean;
}

/** The part of the state that is a knob, turned by hand. */
export type Knobs = Pick<
	PlayerState,
	'volume' | 'balance' | 'equaliser' | 'preamp' | 'shuffle' | 'repeat'
>;

/** What makes the sound, built at the first Play: a browser lets sound start only from a press. */
interface Machine {
	audio: HTMLAudioElement;
	ctx: AudioContext;
	preamp: GainNode;
	bands: BiquadFilterNode[];
	analyser: AnalyserNode;
	balance: StereoPannerNode;
	volume: GainNode;
}

export type Player = ReturnType<typeof createPlayer>;

export function createPlayer(songs: readonly Song[]) {
	let state: PlayerState = {
		index: 0,
		status: 'stopped',
		time: 0,
		volume: 70,
		balance: 0,
		equaliser: true,
		preamp: 0,
		gains: PRESETS[0].gains,
		preset: PRESETS[0].id,
		shuffle: false,
		repeat: true,
	};
	let machine: Machine | null = null;
	/** The songs shuffle has yet to play: every one gets its turn before any comes back. */
	let unheard: number[] = [];
	const listeners = new Set<() => void>();

	const set = (patch: Partial<PlayerState>) => {
		state = { ...state, ...patch };
		if (machine) tune(machine, state);
		for (const listener of listeners) listener();
	};

	function build(): Machine {
		const ctx = new AudioContext();
		const audio = new Audio();
		const made: Machine = {
			audio,
			ctx,
			preamp: ctx.createGain(),
			bands: BANDS.map((hertz, index) => {
				const band = ctx.createBiquadFilter();
				// The two ends take everything beyond them too.
				band.type = index === 0 ? 'lowshelf' : index === BANDS.length - 1 ? 'highshelf' : 'peaking';
				band.frequency.value = hertz;
				band.Q.value = 1.1;
				return band;
			}),
			analyser: ctx.createAnalyser(),
			balance: ctx.createStereoPanner(),
			volume: ctx.createGain(),
		};
		// The bars show the song after the equaliser, before the volume: turned down, they still dance.
		const chain = [made.preamp, ...made.bands, made.analyser, made.balance, made.volume];
		let last: AudioNode = ctx.createMediaElementSource(audio);
		for (const node of chain) last = last.connect(node);
		last.connect(ctx.destination);

		const mine = () => machine?.audio === audio;
		audio.addEventListener('timeupdate', () => {
			if (mine() && state.status !== 'stopped') set({ time: audio.currentTime });
		});
		audio.addEventListener('ended', () => {
			if (mine()) ended();
		});
		tune(made, state);
		return made;
	}

	/** Puts a song in, from its start. */
	function choose(index: number) {
		if (songs.length === 0) return;
		unheard = unheard.filter((each) => each !== index);
		set({ index, time: 0 });
		if (state.status === 'playing') play();
		else if (machine) {
			machine.audio.removeAttribute('src');
			machine.audio.load();
			if (state.status === 'paused') set({ status: 'stopped' });
		}
	}

	function play(index = state.index) {
		const song = songs[index];
		if (!song) return;
		unheard = unheard.filter((each) => each !== index);
		machine ??= build();
		const { audio, ctx } = machine;
		void ctx.resume();
		const src = new URL(song.src, location.href).href;
		if (audio.src !== src) {
			audio.src = src;
			// Moved along before it was ever played: start from there.
			if (index === state.index && state.time > 0) audio.currentTime = state.time;
		}
		set({ index, status: 'playing', time: index === state.index ? state.time : 0 });
		audio.play().catch((error: DOMException) => {
			// Another song was put in before this one could start: that one is playing now.
			if (error.name === 'AbortError' || machine?.audio !== audio) return;
			// No press yet (a link straight to a song), or no such file: it waits, ready to play.
			set({ status: 'stopped' });
		});
	}

	function stop() {
		if (machine) {
			machine.audio.pause();
			machine.audio.currentTime = 0;
		}
		set({ status: 'stopped', time: 0 });
	}

	const others = () => [...songs.keys()].filter((index) => index !== state.index);

	/** The next song in the list, or one shuffle has yet to play. */
	function following(): number {
		if (!state.shuffle || songs.length < 2) return (state.index + 1) % songs.length;
		if (unheard.length === 0) unheard = others();
		return unheard[roll(unheard.length)] ?? 0;
	}

	/** A song ran out: on to the next, unless that was the last and nothing repeats. */
	function ended() {
		const last = state.shuffle ? unheard.length === 0 : state.index === songs.length - 1;
		if (last && !state.repeat) return stop();
		if (songs.length === 1 && machine) machine.audio.currentTime = 0;
		choose(following());
	}

	return {
		getState: () => state,
		subscribe(listener: () => void) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		play,
		/** Pause, or carry on if it already is. */
		pause() {
			if (state.status === 'paused') return play();
			if (state.status !== 'playing') return;
			machine?.audio.pause();
			set({ status: 'paused' });
		},
		stop,
		next: () => choose(following()),
		previous: () => choose((state.index + songs.length - 1) % songs.length),
		seek(time: number) {
			if (machine?.audio.src) machine.audio.currentTime = time;
			set({ time });
		},
		turn(knobs: Partial<Knobs>) {
			// A fresh shuffle: the song playing now has had its turn.
			if (knobs.shuffle) unheard = others();
			set(knobs);
		},
		setBand(index: number, gain: number) {
			set({ gains: state.gains.map((old, i) => (i === index ? gain : old)), preset: 'custom' });
		},
		/** The next ready-made setting; from one made by hand, back to the first. */
		nextPreset() {
			const at = PRESETS.findIndex(({ id }) => id === state.preset);
			const { id, gains } = PRESETS[(at + 1) % PRESETS.length] ?? PRESETS[0];
			set({ preset: id, gains });
		},
		/** How loud each pitch is right now, 0 to 255, low to high. */
		listen(into: Uint8Array<ArrayBuffer>) {
			machine?.analyser.getByteFrequencyData(into);
		},
		/** The window closed: silence, and nothing left behind. */
		close() {
			if (!machine) return;
			const { audio, ctx } = machine;
			machine = null;
			audio.pause();
			audio.removeAttribute('src');
			audio.load();
			void ctx.close();
			set({ status: 'stopped', time: 0 });
		},
	};
}

const loudness = (decibels: number) => 10 ** (decibels / 20);

function tune(machine: Machine, state: PlayerState) {
	const { equaliser, preamp, gains, balance, volume } = state;
	machine.preamp.gain.value = equaliser ? loudness(preamp) : 1;
	machine.bands.forEach((band, index) => {
		band.gain.value = equaliser ? (gains[index] ?? 0) : 0;
	});
	machine.balance.pan.value = balance / 100;
	// Ears hear loudness as a curve: halfway along should sound about half as loud.
	machine.volume.gain.value = (volume / 100) ** 2;
}
