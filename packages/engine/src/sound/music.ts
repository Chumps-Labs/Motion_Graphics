// Our own music, written for one video: its tempo, its length and its shots. Quiet under the hook, full when the product
// appears, thinner under a number, and one last chord that rings out under the logo.
import type { Matter, Timeline, TShot, Video } from '@mgs/spec';
import { directionFor, shotAt, type Character } from './design.ts';
import { strike } from './voices.ts';
import { join } from 'node:path';
import { add, filter, filterStereo, hit, midi, noise, peakOf, pingPong, random, readWav, reverb, saw, shape, silence, SR, type Stereo } from './dsp.ts';

/** Recorded drum hits (CC0, see assets/drums/manifest.json). They sound far more like music than drums made from noise. */
const DRUMS = Object.fromEntries(['kick', 'snare', 'hat', 'open-hat', 'shaker'].map((n) => [n, readWav(join(import.meta.dirname, '../../assets/drums', `${n}.wav`))]));
/** The same hit, a little different each time it's played, like a drummer's. */
const varied = (x: Stereo, rnd: () => number, by = 0.03): Stereo => {
	const r = 1 + (rnd() - 0.5) * by;
	const read = (c: Float32Array) => Float32Array.from({ length: Math.floor(c.length / r) }, (_, i) => { const p = i * r; const k = Math.floor(p); return c[k] + ((c[k + 1] ?? 0) - c[k]) * (p - k); });
	return { l: read(x.l), r: read(x.r) };
};

type Mood = Video['music']['mood'];
/** Chords as [bass note, ...voicing], in semitones above the key's root. One chord per bar. */
const SONGS: Record<Mood, number[][][]> = {
	bright: [
		[[0, 12, 16, 19, 26], [-5, 11, 14, 19, 26], [-3, 12, 16, 21, 28], [-7, 12, 17, 21, 24]], // I add9, V, vi, IV
		[[-7, 12, 16, 17, 21], [-5, 11, 14, 19, 23], [-3, 12, 16, 19, 23], [0, 12, 14, 16, 19]], // IV maj7, V, vi7, I add9
	],
	calm: [
		[[-7, 12, 16, 21, 28], [-3, 12, 16, 19, 26], [0, 11, 14, 16, 19], [-5, 12, 14, 19, 24]],
		[[0, 11, 16, 19, 26], [-3, 12, 16, 19, 23], [-7, 12, 16, 19, 21], [-5, 12, 14, 17, 21]],
	],
	driving: [
		[[-3, 12, 16, 21, 24], [-7, 12, 17, 21, 24], [0, 12, 16, 19, 24], [-5, 11, 14, 19, 23]], // vi, IV, I, V
		[[-3, 12, 16, 19, 23], [0, 12, 16, 19, 26], [-5, 11, 14, 19, 26], [-7, 12, 16, 21, 24]],
	],
};
const KEYS = [50, 48, 53, 45, 52, 47]; // D, C, F, A, E, B (MIDI, around the third octave)

/** How full the arrangement is under each kind of shot. */
const ENERGY: Record<TShot['type'], number> = { custom: 3, code: 2, statement: 1, ui: 3, 'ui-layers': 4, metric: 2, clip: 3, device: 3, prop: 2, 'end-card': 0 };

export interface Score { key: number; /** the root sounding at time t, MIDI */ rootAt: (t: number) => number; /** the whole chord, MIDI, bass first; a recorded track only knows its key */ chordAt?: (t: number) => number[]; music: Stereo }

// Alternate between rhythm and space. A press is the percussion, a needle plucks a string,
// and delicate product details leave fewer notes competing for the same register.
const players: Record<Character, { voice: Matter; steps: number[]; strum: number; kit: number; synth: number; lead: number }> = {
	interface:  { voice: 'felt',   steps: [0, 6, 10],        strum: 0.014, kit: 0.78, synth: 0.18, lead: 0.28 },
	mechanical: { voice: 'steel',  steps: [0, 3, 8, 11],     strum: 0.003, kit: 0.96, synth: 0.29, lead: 0.18 },
	liquid:     { voice: 'glass',  steps: [0, 3, 6, 10, 14], strum: 0.024, kit: 1,    synth: 0.56, lead: 0.48 },
	ink:        { voice: 'string', steps: [0, 6, 11],        strum: 0.018, kit: 0.48, synth: 0.06, lead: 0.12 },
	thread:     { voice: 'string', steps: [0, 4, 7, 12],     strum: 0.034, kit: 0.37, synth: 0.03, lead: 0.09 },
	craft:      { voice: 'tine',   steps: [0, 7, 10],        strum: 0.026, kit: 0.47, synth: 0.09, lead: 0.2 },
	print:      { voice: 'wood',   steps: [0, 4, 6, 12],     strum: 0.005, kit: 0.75, synth: 0.19, lead: 0.13 },
};

/** `given` plays the arrangement in a harmony that is not its own: the key (MIDI, around the third octave) and the chord at a time, as [bass, ...voicing] above it. */
export function compose(tl: Timeline, opt: Video['music'], given?: { key: number; at: (t: number) => number[] }): Score {
	const total = tl.frames / tl.fps;
	const beat = 60 / tl.bpm;
	const bar = beat * 4;
	const six = beat / 4;
	const band = new Map(tl.shots.map(s => {
		const direction = directionFor(tl, opt, s);
		return [s, direction && players[direction.character]];
	}));
	const bandAt = (t: number) => band.get(shotAt(tl, t));
	const rnd = random(opt.seed * 7919 + 13);
	const key = given?.key ?? KEYS[Math.floor(rnd() * KEYS.length)];
	const song = SONGS[opt.mood][Math.floor(rnd() * 2)];
	const card = tl.shots.findLast((s) => s.type === 'end-card');
	const finals = tl.shots.flatMap((s) => (s.type === 'custom' && s.music.final !== undefined ? [s.start + s.music.final] : []));
	const end = finals.at(-1) ?? (card ? card.start + card.logoAt : total); // the last chord lands with the logo
	// The progression can be shifted so that its home chord lands on a scene's big moment.
	const homeBar = song.findIndex((c) => c[0] === 0);
	const homes = tl.shots.flatMap((s) => (s.type === 'custom' && s.music.home !== undefined ? [Math.round((s.start + s.music.home) / bar)] : []));
	const songBar = (n: number) => { const h = homes.find((x) => x >= n) ?? homes.at(-1) ?? homeBar; return (((n - h + homeBar) % song.length) + song.length) % song.length; };
	const chordAt = (t: number) => given ? given.at(t) : (t >= end - 1e-6 ? SONGS[opt.mood][0].find((c) => c[0] === 0)! : song[songBar(Math.floor(t / bar + 1e-6))]);
	const levelAt = (t: number) => {
		const i = Math.max(0, tl.shots.findLastIndex((s) => t >= s.start - 1e-6));
		const shot = tl.shots[i];
		const { type } = shot;
		if (shot.type === 'custom') return shot.music.energy?.findLast(([at]) => t >= shot.start + at - 1e-6)?.[1] ?? ENERGY.custom;
		return type === 'statement' && i > 0 ? 2 : ENERGY[type]; // the opening line is the quietest; a second one starts the build
	};
	const lift = { bright: 1, calm: 0.7, driving: 1.2 }[opt.mood];

	const n = total + 0.5;
	const [drums, bass, stabs, pad, bells] = Array.from({ length: 5 }, () => silence(n));

	// ---- drums
	const kick = DRUMS.kick;
	const clap = clapSound(rnd);
	const snare = DRUMS.snare;
	const hats = Array.from({ length: 4 }, () => varied(DRUMS.hat, rnd, 0.06));
	const open = DRUMS['open-hat'];
	const shaker = DRUMS.shaker;
	const kicks: number[] = [];
	const steps = Math.floor(end / six + 1e-6);
	for (let k = 0; k < steps; k++) {
		const t = k * six;
		const lv = levelAt(t);
		const kit = bandAt(t)?.kit ?? 1;
		if (opt.design !== false && lv <= 0) continue;
		const s = k % 16;
		const nextUp = levelAt(t + beat * 1.01) > lv; // leave a gap just before the music opens up
		if (lv >= 3 ? s % 4 === 0 && !(nextUp && s === 12) : lv === 2 ? s === 0 || s === 10 : s === 0 && t > 0.1) {
			add(drums, kick, t, (lv >= 3 ? 0.6 : 0.42) * Math.sqrt(kit));
			kicks.push(t);
		}
		if (lv >= 3 && (s === 4 || s === 12)) { add(drums, snare, t, 0.55 * kit); add(drums, clap, t, 0.3 * kit); }
		if (lv >= 2) add(drums, hats[k % 4], t + (s % 2 ? six * 0.1 : 0), [0.4, 0.17, 0.32, 0.22][s % 4] * (0.85 + rnd() * 0.3) * lift * kit, s % 4 === 2 ? 0.25 : -0.2);
		if (lv >= 3 && s % 4 === 2) add(drums, open, t, 0.26 * lift * kit, 0.3);
		if (lv >= 4) add(drums, shaker, t - 0.03, (s % 4 === 2 ? 0.3 : 0.15) * kit, -0.45);
	}

	// ---- bass: a syncopated line on the root, with an octave jump
	const line = opt.mood === 'calm' ? [[0, 6, 0], [10, 5, 0]] : [[0, 3, 0], [3, 2, 0], [6, 3, 0], [10, 2, 12], [12, 3, 0]];
	for (let b = 0; b * bar < end - 1e-6; b++) {
		for (const [s, len, oct] of line) {
			const t = b * bar + s * six;
			if (t >= end - 1e-6 || levelAt(t) < 2) continue;
			add(bass, bassNote(midi(key - 12 + chordAt(t)[0] + oct), len * six * 0.92), t, levelAt(t) >= 3 ? 0.27 : 0.2);
		}
	}

	// ---- chords: short stabs that open up with the energy, over a soft pad
	const rhythm = opt.mood === 'calm' ? [0, 8] : opt.mood === 'driving' ? [0, 3, 6, 8, 11, 14] : [0, 3, 6, 10, 14];
	for (let b = 0; b * bar < end - 1e-6; b++) {
		const t0 = b * bar;
		const chord = chordAt(t0);
		for (let s = 0; s < 16; s++) {
			const t = t0 + s * six;
			if (t >= end - 1e-6) continue;
			const lv = levelAt(t);
			const player = bandAt(t);
			if (!player && !rhythm.includes(s)) continue;
			if (player) {
				if (lv <= 0 || !(opt.mood === 'calm' ? [0, 8] : player.steps).includes(s)) continue;
				if (lv === 1 && s !== 0 && s !== player.steps.at(-1)) continue;
				const notes = chordAt(t).slice(1);
				const phrase = random(opt.seed + b * 83 + s * 11);
				const down = s === 0;
				const roll = down ? notes : [notes[(b + s) % notes.length], notes[(b + s + 2) % notes.length]];
				roll.forEach((note, j) => {
					const x = strike(midi(key + note), { of: player.voice, force: down ? 0.62 : 0.46, size: 0.46, ring: player.voice === 'wood' ? 2.7 : player.voice === 'string' ? 1.4 : down ? 0.56 : 0.32 }, phrase);
					add(stabs, x, t + j * player.strum, player.voice === 'wood' ? 0.9 : 0.44, (j % 2 ? 1 : -1) * 0.23);
				});
				if (!down && lv < 3) continue;
			}
			const open = lv >= 4 ? 6000 : lv === 3 ? 4600 : lv === 2 ? 2600 : 1900 + 2200 * Math.min(1, t / (2 * bar));
			add(stabs, stab((player ? chordAt(t) : chord).slice(1).map((c) => midi(key + c)), s === 0 ? 0.42 : 0.24, open, rnd), t, (s === 0 ? 1.05 : 0.85) * (lv >= 2 ? 1 : 1.15) * (player?.synth ?? 1));
		}
		add(pad, padChord(chord.slice(1).map((c) => midi(key + c)), Math.min(bar, end - t0), rnd), t0, 0.42);
	}

	// ---- bells: a small melody from chord tones, only when the product is on screen
	const order = [2, 3, 1, 3, 2, 0, 3, 1].map((v) => (v + Math.floor(rnd() * 2)) % 4);
	for (let k = 0; k * six * 2 < end - 1e-6; k++) {
		const t = k * six * 2;
		const lv = levelAt(t);
		if (lv < 3 || (k % 8 === 5 && rnd() < 0.5)) continue;
		const chord = chordAt(t);
		add(bells, bell(midi(key + 12 + chord[1 + order[k % 8]]), 0.5), t, (lv >= 4 ? 0.3 : 0.2) * (bandAt(t)?.lead ?? 1), k % 2 ? 0.55 : -0.55);
	}

	// ---- ending: one wide chord, a low note, and bells climbing to the top
	if (end < total) {
		const home = chordAt(end);
		const rest = total - end;
		add(stabs, stab(home.slice(1).map((c) => midi(key + c)), Math.min(2.4, rest * 0.6), 7000, rnd), end, 1.3 * (bandAt(end)?.synth ?? 1));
		add(pad, padChord(home.slice(1).map((c) => midi(key + c)), rest, rnd, 0.02), end, 0.55);
		add(bass, bassNote(midi(key - 12), Math.min(1.8, rest * 0.6)), end, 0.3);
		add(drums, kick, end, 0.6);
		home.slice(1).forEach((c, i) => {
			const player = bandAt(end);
			const f = midi(key + 12 + c);
			const note = player ? strike(f, { of: player.voice, size: 0.36, ring: 1.3, force: 0.8 }, rnd) : bell(f, 1.2);
			add(bells, note, end + i * six * 2, (0.34 - i * 0.03) * (player ? 1.45 : 1), i % 2 ? 0.6 : -0.6);
		});
	}

	// ---- mix: everything but the drums ducks on each kick, which gives the track its pulse
	const out = silence(n);
	const duck = new Float32Array(out.l.length).fill(1);
	for (const k of kicks) {
		const o = Math.round(k * SR);
		for (let i = 0; i < 0.26 * SR && o + i < duck.length; i++) duck[o + i] = Math.min(duck[o + i], 0.42 + 0.58 * Math.min(1, i / (0.22 * SR)) ** 1.4);
	}
	const ducked = (x: Stereo, depth: number) => { for (let i = 0; i < x.l.length; i++) { const g = 1 - (1 - duck[i]) * depth; x.l[i] *= g; x.r[i] *= g; } return x; };
	ducked(bass, 0.9);
	ducked(stabs, 0.6);
	ducked(pad, 1);
	const wet = silence(n);
	add(wet, stabs, 0, 0.4);
	add(wet, bells, 0, 0.8);
	add(wet, pad, 0, 0.3);
	add(wet, filterStereo(drums, 'high', 900), 0, 0.12);
	const echo = silence(n);
	add(echo, bells, 0, 0.6);
	add(echo, stabs, 0, 0.22);
	add(out, drums, 0, 1);
	add(out, bass, 0, 1);
	add(out, filterStereo(stabs, 'high', 180), 0, 1);
	add(out, filterStereo(pad, 'high', 160), 0, 1);
	add(out, bells, 0, 1);
	add(out, filterStereo(pingPong(echo, beat * 0.75, 0.45), 'high', 350), 0, 0.6);
	add(out, filterStereo(reverb(wet, 1.9), 'high', 240), 0, 0.55);
	// Silences a scene asked for. Everything stops at once, echoes too, and comes back at once.
	for (const s of tl.shots) for (const [from, to] of (s.type === 'custom' && s.music.hush) || []) {
		const [a, b] = [(s.start + from) * SR, (s.start + to) * SR];
		const ramp = 0.012 * SR;
		for (let i = Math.max(0, Math.floor(a - ramp)); i < Math.min(out.l.length, b + ramp / 4); i++) {
			const g = Math.min(1, Math.max(0, (a - i) / ramp, (i - b) / (ramp / 4)));
			out.l[i] *= g;
			out.r[i] *= g;
		}
	}
	// Gentle saturation glues the parts together.
	const drive = 1.5 / Math.max(1e-9, peakOf(out));
	const fade = Math.min(1.2, (total - end) * 0.5 || 0.3);
	for (let i = 0; i < out.l.length; i++) {
		const g = Math.min(1, Math.max(0, (total - i / SR) / fade));
		out.l[i] = Math.tanh(out.l[i] * drive) * g * 0.7;
		out.r[i] = Math.tanh(out.r[i] * drive) * g * 0.7;
	}
	return { key, rootAt: (t) => key + chordAt(t)[0], chordAt: (t) => chordAt(t).map((c) => key - 12 + c), music: out };
}

// ---------------------------------------------------------------- instruments
function clapSound(rnd: () => number): Stereo {
	const make = () => shape(filter(filter(noise(0.26, rnd), 'band', 1750, 0.8), 'high', 700), (t) => [0, 0.011, 0.021].reduce((v, d) => Math.max(v, t >= d ? Math.exp(-(t - d) / 0.006) : 0), t > 0.021 ? 0.75 * Math.exp(-(t - 0.021) / 0.062) : 0));
	return { l: make(), r: make() };
}

function bassNote(hz: number, len: number): Float32Array {
	const x = new Float32Array((len + 0.06) * SR);
	let ph = 0;
	const dt = hz / SR;
	for (let i = 0; i < x.length; i++) {
		ph = (ph + dt) % 1;
		const t = i / SR;
		x[i] = (0.75 * Math.sin(2 * Math.PI * ph) + 0.4 * saw(ph, dt)) * Math.min(1, t / 0.004) * (t < len ? 1 : Math.exp(-(t - len) / 0.014));
	}
	return filter(x, 'low', (t) => 190 + 900 * Math.exp(-t / 0.09), 0.9);
}

/** Five slightly detuned saws per note, spread wide. */
function voices(freqs: number[], seconds: number, rnd: () => number, spread: number): Stereo {
	const out = silence(seconds);
	const detune = [-1, 0.5, 0, -0.45, 1];
	for (const f of freqs) {
		for (const [v, d] of detune.entries()) {
			const dt = (f * 2 ** ((d * spread) / 1200)) / SR;
			let ph = rnd();
			const pan = (v - 2) / 2;
			const [gl, gr] = [Math.cos(((pan + 1) * Math.PI) / 4), Math.sin(((pan + 1) * Math.PI) / 4)];
			for (let i = 0; i < out.l.length; i++) {
				ph += dt;
				if (ph >= 1) ph -= 1;
				const s = saw(ph, dt) / (freqs.length * 2.2);
				out.l[i] += s * gl;
				out.r[i] += s * gr;
			}
		}
	}
	return out;
}
function stab(freqs: number[], decay: number, open: number, rnd: () => number): Stereo {
	const x = voices(freqs, decay * 4 + 0.05, rnd, 13);
	const env = hit(0.004, decay);
	const y = filterStereo(x, 'low', (t) => 280 + open * Math.exp(-t / (decay * 0.7)), 1.0);
	shape(y.l, env);
	shape(y.r, env);
	return y;
}
function padChord(freqs: number[], len: number, rnd: () => number, attack = 0.25): Stereo {
	const x = filterStereo(voices(freqs, len + 0.5, rnd, 18), 'low', 1100, 0.6);
	const env = (t: number) => Math.min(1, t / attack) * (t < len ? 1 : Math.max(0, 1 - (t - len) / 0.5));
	shape(x.l, env);
	shape(x.r, env);
	return x;
}
/** A glassy FM bell. */
export function bell(hz: number, decay: number): Float32Array {
	return Float32Array.from({ length: Math.ceil(decay * 5 * SR) }, (_, i) => {
		const t = i / SR;
		const mod = 1.6 * Math.exp(-t / (decay * 0.35)) * Math.sin(2 * Math.PI * hz * 3.01 * t);
		return (Math.sin(2 * Math.PI * hz * t + mod) + 0.3 * Math.sin(4 * Math.PI * hz * t)) * Math.min(1, t / 0.002) * Math.exp(-t / decay) * 0.7;
	});
}
