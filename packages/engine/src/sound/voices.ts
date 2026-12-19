// Instruments for a score written to picture: what things sound like when they touch, move through air or light up. Physical
// models, not samples, so every one follows its cause exactly: a material is the spacing and the damping of its ring (Klatzky,
// Pai & Krotkov 2000), air is speed over size (the Strouhal relation), light is how many overtones a chord shows (bright sounds
// go with bright things: Spence 2011). Sources: docs/research/sound.md.
import type { Heard, Matter, Rub } from '@mgs/spec';
import { filter, hit as swell, midi, noise, saw, shape, silence, SR, type Stereo } from './dsp.ts';

type Rnd = () => number;
type Of<K extends Heard['kind']> = Extract<Heard, { kind: K }>;

/** Reads a curve sampled `rate` times a second. */
export const reader = (v: number[], rate: number) => (t: number) => {
	const p = Math.max(0, Math.min(v.length - 1, t * rate));
	const i = Math.min(v.length - 2, Math.floor(p));
	return v.length < 2 ? (v[0] ?? 0) : v[i] + (v[i + 1] - v[i]) * (p - i);
};

// ---------------------------------------------------------------- touch
interface Ring { /** where its partials sit, against the lowest */ at: number[]; level: number[]; /** damping that grows with pitch, and damping that doesn't: together they are how the ear knows the material */ loss: number; floor: number; /** how hard its surface is: the sharper the contact, the brighter */ hard: number; /** partials in pairs that beat, as in anything round that isn't perfect */ split: number }
/** Things that have no ring of their own to speak of: a slap, a squash, a drop. */
type Dull = 'paper' | 'clay' | 'bubble';
const RINGS: Record<Exclude<Matter, Dull>, Ring> = {
	glass: { at: [1, 2.32, 4.25, 6.63, 9.38, 12.2], level: [1, 0.5, 0.34, 0.2, 0.12, 0.07], loss: 0.0007, floor: 1.0, hard: 1, split: 0.0005 },
	steel: { at: [1, 2.756, 5.404, 8.933, 13.34, 18.64], level: [1, 0.62, 0.42, 0.26, 0.15, 0.08], loss: 0.00026, floor: 0.6, hard: 1.15, split: 0.0003 },
	wood: { at: [1, 3.93, 9.24, 15.6], level: [1, 0.34, 0.14, 0.06], loss: 0.012, floor: 8, hard: 0.5, split: 0 },
	stone: { at: [1, 1.74, 2.61, 3.9, 5.2, 7.1], level: [1, 0.7, 0.55, 0.4, 0.28, 0.18], loss: 0.016, floor: 15, hard: 0.9, split: 0 },
	plastic: { at: [1, 2.1, 3.4, 5.1, 7.7], level: [1, 0.6, 0.4, 0.25, 0.15], loss: 0.034, floor: 30, hard: 0.75, split: 0 },
	// A finger plucks a short nylon string, a little off its end: warm, quick to die.
	string: { at: Array.from({ length: 12 }, (_, i) => (i + 1) * Math.sqrt(1 + 0.00025 * (i + 1) ** 2)), level: Array.from({ length: 12 }, (_, i) => Math.abs(Math.sin((i + 1) * Math.PI * 0.23)) / (i + 1) ** 1.15), loss: 0.0042, floor: 3.4, hard: 0.42, split: 0 },
	// The comb of a music box: a steel tooth held at one end, whose next partials lie far above it and are gone at once.
	tine: { at: [1, 6.27, 17.55], level: [1, 0.3, 0.1], loss: 0.0011, floor: 2.1, hard: 0.75, split: 0.0002 },
	// A hand drum: a skin's own spacing, gone at once.
	skin: { at: [1, 1.593, 2.135, 2.295, 2.653, 2.917, 3.5], level: [1, 0.55, 0.42, 0.3, 0.25, 0.2, 0.12], loss: 0.017, floor: 9, hard: 0.3, split: 0 },
	// A felt hammer on a string: partials a little wider than whole numbers, a soft start, a long end.
	felt: { at: Array.from({ length: 14 }, (_, i) => (i + 1) * Math.sqrt(1 + 0.0004 * (i + 1) ** 2)), level: Array.from({ length: 14 }, (_, i) => (i + 1) ** -1.25 * (i % 7 === 6 ? 0.3 : 1)), loss: 0.0007, floor: 0.8, hard: 0.16, split: 0.0002 },
};

/** Two things touch; this one rings at `hz`. Peak level follows the force. */
/** What there is to strike and to rub with, by name: what a scene may ask for. */
export const STRUCK: string[] = [...Object.keys(RINGS), 'paper', 'clay', 'bubble'];
export const rubbed = (): string[] => Object.keys(TEETH);
export function strike(hz: number, o: { of: Matter; size: number; force: number; ring: number }, rnd: Rnd): Stereo {
	if (o.of === 'paper' || o.of === 'clay' || o.of === 'bubble') return dull(hz, { ...o, of: o.of }, rnd);
	const m = RINGS[o.of];
	const force = Math.max(0.02, Math.min(1, o.force));
	const bright = m.hard * (600 + 9500 * force ** 1.25) * (1 - 0.45 * o.size);
	const contact = Math.min(0.012, 0.35 / bright) + (o.of === 'felt' ? 0.004 : 0);
	const modes = m.at.map((r, i) => ({ f: hz * r * (1 + (i ? (rnd() - 0.5) * 0.006 : 0)), a: m.level[i] / (1 + ((hz * r) / bright) ** 2) ** 0.8, slow: (m.floor + Math.PI * hz * r * m.loss) / o.ring })).filter((v) => v.f < 19000);
	const len = Math.min(10, Math.max(0.05, 7.5 / Math.min(...modes.map((v) => v.slow))));
	const x = silence(len);
	for (const [k, v] of modes.entries()) for (const half of m.split ? [-1, 1] : [0]) {
		const f = v.f + half * (0.12 + v.f * m.split * (0.6 + rnd() * 0.8));
		const w = (2 * Math.PI * f) / SR;
		const r = Math.exp(-v.slow / SR);
		const [c, s] = [Math.cos(w) * r, Math.sin(w) * r];
		const lean = k ? (rnd() - 0.5) * 0.7 : 0; // each partial leaves the thing in its own direction
		const turn = k ? (rnd() - 0.5) * 1.1 : 0;
		const a = half > 0 ? v.a * 0.3 : v.a; // the second of a pair is weaker: the ring sways, it doesn't stop
		// The innermost loop of the whole score: plain variables, because swapping through arrays here costs minutes.
		let ar = a;
		let ai = 0;
		let br = a * Math.cos(turn);
		let bi = a * Math.sin(turn);
		const n = Math.min(x.l.length, Math.ceil((7.5 / v.slow) * SR));
		const { l, r: right } = x;
		const gl = 1 + lean;
		const gr = 1 - lean;
		for (let i = 0; i < n; i++) {
			l[i] += ai * gl;
			right[i] += bi * gr;
			const ka = ar * c - ai * s;
			ai = ar * s + ai * c;
			ar = ka;
			const kb = br * c - bi * s;
			bi = br * s + bi * c;
			br = kb;
		}
	}
	// The touch itself, before anything rings.
	const tap = shape(filter(noise(0.03, rnd), 'low', Math.min(14000, bright * 1.6)), (t) => Math.exp(-t / (0.0016 + contact * 1.5)));
	const body = Math.max(...modes.map((v) => v.a)) * (o.of === 'felt' ? 0.12 : 0.5);
	for (let i = 0; i < x.l.length; i++) {
		const start = Math.min(1, i / SR / contact);
		const g = start * start * (3 - 2 * start);
		const n = i < tap.length ? tap[i] * body : 0;
		x.l[i] = x.l[i] * g + n;
		x.r[i] = x.r[i] * g + n;
	}
	let peak = 1e-9;
	for (let i = 0; i < x.l.length; i++) peak = Math.max(peak, Math.abs(x.l[i]), Math.abs(x.r[i]));
	const g = (0.42 * (0.12 + 0.88 * force ** 1.4)) / peak;
	for (let i = 0; i < x.l.length; i++) { x.l[i] *= g; x.r[i] *= g; }
	return x;
}

/** A card slapped on a table, a lump of clay set down, a drop: short, with next to no ring. */
function dull(hz: number, o: { of: Dull; size: number; force: number; ring: number }, rnd: Rnd): Stereo {
	const force = Math.max(0.05, Math.min(1, o.force));
	const x = silence(o.of === 'paper' ? 0.34 : 0.5);
	const n = x.l.length;
	if (o.of === 'paper') for (const c of [x.l, x.r]) {
		const body = shape(filter(noise(0.34, rnd), 'band', 700 + 2600 * (1 - o.size), 0.8), swell(0.0006, 0.008 + 0.03 * o.size * o.ring));
		const edge = shape(filter(noise(0.34, rnd), 'high', 3800), swell(0.0004, 0.005));
		const air = shape(filter(noise(0.34, rnd), 'low', 240 + 500 * (1 - o.size)), swell(0.002, 0.03 + 0.03 * o.size)); // the air pushed out from under it
		for (let i = 0; i < n; i++) c[i] = body[i] + edge[i] * 0.5 * force + air[i] * 1.6 * o.size;
		for (let k = 0; k < 5; k++) { const at = Math.round((0.012 + rnd() * 0.07) * SR); for (let i = 0; i < 90; i++) c[at + i] += (rnd() - 0.5) * 0.5 * Math.exp(-i / 18) * (1 - k * 0.15); }
	}
	if (o.of === 'clay') {
		let ph = 0;
		const f = Math.min(240, Math.max(60, hz / 2));
		const wet = [filter(noise(0.5, rnd), 'band', (t) => 260 + 900 * t / 0.12, 1.4), filter(noise(0.5, rnd), 'low', 420)];
		for (let i = 0; i < n; i++) { const t = i / SR; ph += (f * (1 + 0.5 * Math.exp(-t / 0.02))) / SR; const v = Math.sin(2 * Math.PI * ph) * Math.min(1, t / 0.004) * Math.exp(-t / (0.05 + 0.05 * o.size)) + wet[1][i] * 0.9 * Math.exp(-t / 0.022) + wet[0][i] * 0.5 * Math.max(0, Math.sin(Math.min(1, t / 0.13) * Math.PI)) * force; x.l[i] = v; x.r[i] = v; }
	}
	if (o.of === 'bubble') {
		let ph = 0;
		for (let i = 0; i < n; i++) { const t = i / SR; ph += (hz * (1 + 0.6 * (1 - Math.exp(-t / 0.03)))) / SR; const v = (Math.sin(2 * Math.PI * ph) + 0.15 * Math.sin(4 * Math.PI * ph)) * Math.min(1, t / 0.005) * Math.exp(-t / (0.045 * o.ring + 0.02)); x.l[i] = v; x.r[i] = v; }
	}
	let peak = 1e-9;
	for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(x.l[i]), Math.abs(x.r[i]));
	const g = (0.42 * (0.12 + 0.88 * force ** 1.4)) / peak;
	for (let i = 0; i < n; i++) { const end = Math.min(1, (n - i) / 400); x.l[i] *= g * end; x.r[i] *= g * end; }
	return x;
}

// ---------------------------------------------------------------- friction
interface Tooth { /** where its hiss sits when slow and when fast, Hz */ low: number; high: number; q: number; /** how rough: 0 smooth, 1 all grains */ rough: number; /** grains a second at walking pace */ grains: number; squeak?: number; level: number }
const TEETH: Record<Rub, Tooth> = {
	pencil: { low: 1700, high: 4200, q: 0.9, rough: 0.75, grains: 1500, level: 1 },
	marker: { low: 900, high: 1900, q: 1.1, rough: 0.35, grains: 700, squeak: 1750, level: 0.9 },
	chalk: { low: 2200, high: 3600, q: 1.2, rough: 0.95, grains: 420, level: 1.1 },
	brush: { low: 420, high: 1300, q: 0.7, rough: 0.25, grains: 260, level: 0.8 },
	paper: { low: 900, high: 3000, q: 0.6, rough: 0.5, grains: 300, level: 1 },
	cloth: { low: 260, high: 900, q: 0.6, rough: 0.3, grains: 160, level: 0.9 },
};
/** Something dragged over something: the tooth of the surface catches as often as the hand is fast. */
export function rub(o: { of: Rub; speed: number[]; rate: number }, rnd: Rnd): Stereo {
	const m = TEETH[o.of];
	const sec = o.speed.length / o.rate;
	const v = reader(o.speed, o.rate);
	const pace = (t: number) => Math.min(1.4, v(t) / 1.1);
	const hiss = (w: number) => filter(filter(noise(sec, rnd), 'band', (t) => (m.low + (m.high - m.low) * Math.min(1, pace(t))) * w, m.q), 'high', 180);
	const [a, b] = [hiss(1), hiss(1.06)];
	const x = silence(sec);
	let [tick, grain, want, loud, ph] = [0, 0.5, 0.5, 0, 0];
	for (let i = 0; i < a.length && i < x.l.length; i++) {
		const t = i / SR;
		if (i % 64 === 0) loud = pace(t) ** 0.8;
		tick += (m.grains * (0.25 + pace(t))) / SR;
		if (tick >= 1) { tick -= 1; want = rnd() ** 2.2 * 2.4; }
		grain += (want - grain) * 0.09;
		const g = loud * (1 - m.rough + m.rough * grain) * Math.min(1, t / 0.008, (sec - t) / 0.02) * 0.17 * m.level; // a scratch is far quieter than a note
		let s = 0;
		if (m.squeak && loud > 0.55) { ph += (m.squeak * (1 + 0.16 * (loud - 0.55) + 0.004 * grain)) / SR; s = Math.sin(2 * Math.PI * ph) * 0.05 * (loud - 0.55) ** 1.5; }
		x.l[i] = a[i] * g + s;
		x.r[i] = (a[i] * 0.6 + b[i] * 0.5) * g + s;
	}
	return x;
}

// ---------------------------------------------------------------- air
/** Something passes through air: pitch is its speed over its size, loudness grows steeply with its speed. A slow start sounds slow. */
export function air(o: Pick<Of<'air'>, 'speed' | 'rate' | 'size'>, rnd: Rnd): Stereo {
	const sec = o.speed.length / o.rate;
	const v = reader(o.speed, o.rate);
	const thick = 0.35 + 1.7 * o.size;
	const pitch = (t: number) => Math.min(9000, 170 + (760 * v(t)) / thick);
	const loud = (t: number) => Math.min(1.15, ((v(t) * (0.6 + 1.6 * o.size)) / 2.6) ** 1.5); // a big thing moves more air, however slowly
	// The flow breaks up: a fast, uneven flutter, deeper at speed.
	const flutter = filter(noise(sec, rnd), 'low', 38, 0.7);
	const layer = (hz: (t: number) => number, q: number) => filter(filter(noise(sec, rnd), 'band', hz, q), 'band', hz, q * 1.2);
	const make = () => {
		const a = layer(pitch, 0.8);
		const edge = layer((t) => pitch(t) * 2.3, 2.4);
		const low = o.size > 0.45 ? filter(noise(sec, rnd), 'low', (t) => Math.max(60, pitch(t) * 0.3), 0.7) : undefined;
		for (let i = 0; i < a.length; i++) a[i] = a[i] + edge[i] * 0.35 + (low ? low[i] * 0.5 * (o.size - 0.45) : 0);
		return a;
	};
	const [mid, left, right] = [make(), make(), make()];
	const x = silence(sec);
	let g = 0;
	for (let i = 0; i < mid.length && i < x.l.length; i++) {
		const t = i / SR;
		if (i % 32 === 0) g = loud(t);
		const ends = Math.min(1, t / 0.012, (sec - t) / 0.02);
		const a = g * ends * (1 + Math.max(-0.7, Math.min(0.7, flutter[i] * 9))) * 0.62;
		x.l[i] = (mid[i] * 0.75 + left[i] * 0.6) * a;
		x.r[i] = (mid[i] * 0.75 + right[i] * 0.6) * a;
	}
	return x;
}

// ---------------------------------------------------------------- light
/** Light on a chord: each note shows more of its overtones the brighter it gets, and they shimmer, each at its own pace. */
export function glow(o: Pick<Of<'glow'>, 'level' | 'rate'>, hz: number[], rnd: Rnd): Stereo {
	const sec = o.level.length / o.rate;
	const level = reader(o.level, o.rate);
	const x = silence(sec);
	const N = x.l.length;
	const step = 96;
	const curve = Float32Array.from({ length: Math.ceil(N / step) + 2 }, (_, i) => Math.max(0, level((i * step) / SR)));
	for (const [v, f0] of hz.entries()) for (let n = 1; n <= 22 && f0 * n < 11000; n++) {
		const slow = [0.06 + 0.4 * rnd(), rnd() * 6.28, 0.06 + 0.4 * rnd(), rnd() * 6.28];
		for (const side of [0, 1]) {
			const f = f0 * n * (1 + (side ? 1 : -1) * (0.0004 + 0.0007 * rnd()));
			const w = (2 * Math.PI * f) / SR;
			const [c, s] = [Math.cos(w), Math.sin(w)];
			const ph = rnd() * 6.28;
			let re = Math.cos(ph);
			let im = Math.sin(ph);
			const out = side ? x.r : x.l;
			let a = 0;
			for (let k = 0, i = 0; i < N; k++) {
				const L = curve[k + 1];
				const sway = 1 + 0.45 * Math.sin(slow[side * 2] * 6.28 * ((k * step) / SR) + slow[side * 2 + 1]);
				const want = L <= 0 ? 0 : (L ** 1.25 * n ** -(3.3 - 2.1 * Math.min(1, L)) * sway * (v ? 0.85 : 1)) / hz.length ** 0.6;
				const d = (want - a) / step;
				for (let j = 0; j < step && i < N; j++, i++) {
					a += d;
					out[i] += im * a;
					const k2 = re * c - im * s;
					im = re * s + im * c;
					re = k2;
				}
				if (k % 64 === 63) { const m = 1 / Math.hypot(re, im); re *= m; im *= m; }
			}
		}
	}
	for (let i = 0; i < N; i++) { x.l[i] *= 0.2; x.r[i] *= 0.2; }
	return x;
}

/** One note that bends with the picture, from a pure tone to one full of overtones. */
export function tone(o: Pick<Of<'tone'>, 'level' | 'pitch' | 'edge' | 'rate'>, key: number): Float32Array {
	const sec = o.level.length / o.rate;
	const [level, pitch, edge] = [reader(o.level, o.rate), reader(o.pitch, o.rate), reader(o.edge, o.rate)];
	const x = new Float32Array(Math.ceil(sec * SR));
	const most = 14;
	let ph = 0;
	const amps = new Float64Array(most + 1);
	let [f, L] = [0, 0];
	for (let i = 0; i < x.length; i++) {
		const t = i / SR;
		if (i % 48 === 0) {
			f = midi(key + pitch(t));
			L = Math.max(0, level(t));
			const e = Math.max(0, Math.min(1, edge(t)));
			for (let n = 1; n <= most; n++) amps[n] = n * f > 15000 ? 0 : n === 1 ? 1 : e ** 1.2 * n ** -(2.6 - 1.5 * e);
		}
		ph += f / SR;
		if (ph > 1) ph -= 1;
		let v = 0;
		for (let n = 1; n <= most; n++) if (amps[n] > 1e-4) v += amps[n] * Math.sin(2 * Math.PI * n * ph);
		x[i] = v * L * 0.16 * Math.min(1, t / 0.02, (sec - t) / 0.03);
	}
	return x;
}

// ---------------------------------------------------------------- weight
/** The low note under a big moment: it falls onto the chord's root and rings. Harmonics keep it audible on a phone. */
export function boom(hz: number, weight: number): Float32Array {
	const decay = 0.35 + 0.75 * weight;
	const x = new Float32Array(Math.ceil((decay * 5 + 0.1) * SR));
	let ph = 0;
	for (let i = 0; i < x.length; i++) {
		const t = i / SR;
		ph += (hz * (1 + 1.5 * Math.exp(-t / 0.028) + 0.12 * Math.exp(-t / 0.22))) / SR;
		const s = Math.sin(2 * Math.PI * ph);
		x[i] = (Math.tanh(1.9 * s) * 0.72 + 0.2 * Math.sin(4 * Math.PI * ph) * Math.exp(-t / 0.3)) * Math.min(1, t / 0.003, (decay * 5 + 0.1 - t) / 0.4) * Math.exp(-t / decay);
	}
	return x;
}

/** The three stages of a big moment: what gathers before it (it ends where the breath begins), what lands, and its low end. */
export function hit(o: { weight: number; build: number; of: Matter }, chord: number[], rnd: Rnd): { before: Stereo; x: Stereo; low: Float32Array } {
	const w = Math.max(0.1, Math.min(1, o.weight));
	const root = chord[0];
	const sub = root - 12 * Math.ceil((root - 33) / 12 - 1e-9) + (root - 12 * Math.ceil((root - 33) / 12 - 1e-9) < 26 ? 12 : 0);
	const low = boom(midi(sub), w);
	const len = 3 + 4 * w;
	const x = silence(len);
	const put = (s: Stereo, at: number, g: number) => { const k = Math.round(at * SR); for (let i = 0; i < s.l.length && i + k < x.l.length; i++) { x.l[i + k] += s.l[i] * g; x.r[i + k] += s.r[i] * g; } };
	// the crack: where the ear finds the moment
	const crack = shape(filter(noise(0.09, rnd), 'high', 1500), (t) => Math.exp(-t / (0.004 + 0.007 * w)));
	put({ l: crack, r: crack }, 0, 0.3 * w);
	// the body: a blow in the chest
	const thud = new Float32Array(0.5 * SR);
	let ph = 0;
	for (let i = 0; i < thud.length; i++) { const t = i / SR; ph += (midi(sub + 12) * (1 + 1.1 * Math.exp(-t / 0.02))) / SR; thud[i] = Math.sin(2 * Math.PI * ph) * Math.min(1, t / 0.002) * Math.exp(-t / 0.11); }
	put({ l: thud, r: thud }, 0, 0.5 * w);
	// the material: a big piece of it, struck, on the root and the fifth
	for (const [i, n] of [root + 12, root + 19, root + 24].entries()) put(strike(midi(n), { of: o.of, size: 0.8, force: 0.35 + 0.5 * w, ring: 1.1 }, rnd), i * 0.004, (0.75 - i * 0.2) * w);
	// and a sheet of it, far less in tune
	for (let k = 0; k < 9; k++) {
		const f = midi(root + 24) * (1.4 + k * 0.83 + rnd() * 0.5);
		const [d, pan, p0] = [0.5 / (1 + k * 0.35), rnd() - 0.5, rnd() * 6.28];
		for (let i = 0; i < 1.6 * SR && i < x.l.length; i++) { const t = i / SR; const v = Math.sin(2 * Math.PI * f * t + p0) * Math.exp(-t / d) * Math.min(1, t / 0.001) * 0.035 * w; x.l[i] += v * (1 - pan); x.r[i] += v * (1 + pan); }
	}
	// Nothing gathers before a hit that comes out of nowhere.
	if (o.build < 0.02) return { before: silence(0.01), x, low };
	// What gathers: the same material and chord, heard backwards, with the air drawn in.
	const n = Math.max(1, Math.round(o.build * SR));
	const ringing = silence(o.build + 0.01);
	for (const c of chord.slice(0, 4)) {
		const s = strike(midi(c + 12), { of: o.of, size: 0.6, force: 0.55, ring: Math.max(1.2, o.build * 1.4) }, rnd);
		for (let i = 0; i < s.l.length && i < n; i++) { ringing.l[n - 1 - i] += s.l[i]; ringing.r[n - 1 - i] += s.r[i]; }
	}
	const rush = [filter(noise(o.build + 0.01, rnd), 'band', (t) => 260 + 4200 * (t / o.build) ** 2.2, 0.9), filter(noise(o.build + 0.01, rnd), 'band', (t) => 260 + 4200 * (t / o.build) ** 2.2, 0.9)];
	for (let i = 0; i < ringing.l.length; i++) {
		const p = Math.min(1, i / n);
		const e = p ** 2.4 * Math.min(1, (n - i) / (0.006 * SR));
		ringing.l[i] = (ringing.l[i] * 0.8 + rush[0][i] * 0.5 * p) * Math.max(0, e) * w;
		ringing.r[i] = (ringing.r[i] * 0.8 + rush[1][i] * 0.5 * p) * Math.max(0, e) * w;
	}
	return { before: ringing, x, low };
}

// ---------------------------------------------------------------- the bed
/** Low strings, as a quiet section plays them: many players, none quite together, each with a vibrato of their own. `level` 0..1 opens them. */
export function strings(chord: number[], sec: number, level: (t: number) => number, rnd: Rnd): Stereo {
	const x = silence(sec);
	const N = x.l.length;
	for (const [k, note] of chord.entries()) for (let p = 0; p < 5; p++) {
		const pan = ((p - 2) / 2) * 0.8 * (k % 2 ? -1 : 1);
		const [gl, gr] = [Math.cos(((pan + 1) * Math.PI) / 4), Math.sin(((pan + 1) * Math.PI) / 4)];
		const [cents, rate, depth, off, drift] = [(rnd() - 0.5) * 17, 4.4 + rnd() * 1.5, 3 + rnd() * 4, rnd() * 6.28, rnd() * 6.28];
		let [ph, dt] = [rnd(), 0];
		for (let i = 0; i < N; i++) {
			if (i % 64 === 0) { const t = i / SR; dt = midi(note + (cents + depth * Math.min(1, t / 1.5) * Math.sin(6.28 * rate * t + off) + 5 * Math.sin(0.5 * t + drift)) / 100) / SR; }
			ph += dt;
			if (ph >= 1) ph -= 1;
			const s = saw(ph, dt);
			x.l[i] += s * gl;
			x.r[i] += s * gr;
		}
	}
	const open = (t: number) => 260 + 1900 * Math.max(0, level(t)) ** 1.4;
	const side = (c: Float32Array) => {
		const y = filter(filter(c, 'low', open, 0.6), 'low', (t) => open(t) * 1.5, 0.6);
		const box = [filter(c, 'band', 290, 3), filter(y, 'band', 520, 2.5)]; // the instruments' wood
		for (let i = 0; i < N; i++) { if (i % 64 === 0) lv = Math.max(0, level(i / SR)); y[i] = (y[i] + box[0][i] * 0.1 * lv + box[1][i] * 0.35) * lv; }
		return y;
	};
	let lv = 0;
	const out: Stereo = { l: side(x.l), r: side(x.r) };
	const g = 0.11 / Math.sqrt(chord.length);
	for (let i = 0; i < N; i++) { out.l[i] *= g; out.r[i] *= g; }
	return out;
}
