// A score written to picture: no loop and no beat of its own. What moves, shines and touches on screen plays it, tuned to a
// harmony that turns where the story turns, over low strings that only fill the room. Films that work this way (Nothing, Linear,
// Raycast, the MacBook Neo film) have no steady pulse, a wide range from quiet to loud, few low hits and a breath before the big
// ones: docs/research/sound.md has the measurements this follows.
import type { Cue, Heard, SoundPalette, Timeline, Video } from '@mgs/spec';
import { add, filter, filterStereo, hit as swell, midi, random, silence, SR, type Stereo } from './dsp.ts';
import { balance, convolve, room } from './space.ts';
import { air, glow, hit, reader, rub, strike, strings, tone } from './voices.ts';

const NOTES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** The middle of the nine films scored to picture: how loud each octave is against the whole mix, in dB (31.5 Hz to 16 kHz). */
const TONE_OF_FILMS = [-17.6, -7.3, -7.1, -6.2, -9.9, -12.6, -17.8, -22.0, -23.8, -29.8];
/** Chords as semitones above the key, bass first. Home is open and at rest; each other one leans somewhere; the last leans home. */
const PLAN = {
	minor: { open: [0, 7, 12, 19], home: [0, 7, 12, 14, 15, 19], away: [[-4, 3, 8, 12, 15, 19], [3, 10, 14, 15, 19], [-2, 5, 10, 14, 17], [5, 8, 12, 15, 19]], lean: [-5, 2, 7, 12, 14] },
	major: { open: [0, 7, 12, 19], home: [0, 7, 12, 14, 16, 19], away: [[-7, 5, 9, 12, 16], [-3, 4, 9, 12, 14], [2, 9, 12, 17, 21], [-7, 5, 9, 14, 16]], lean: [-5, 2, 7, 12, 14] },
};

export interface Harmony { /** MIDI note of the key's root, near C2 */ key: number; /** the chord at a time, as MIDI notes, bass first */ at: (t: number) => number[]; /** where it changes */ turns: number[] }

/** The chords of a film: the ones its scenes ask for, or else one per shot, away from home and back. */
export function harmony(tl: Timeline, music: Video['music']): Harmony {
	const rnd = random(music.seed * 3571 + 11);
	const [, name, sign, mode] = /^([A-G])([#b]?) (major|minor)$/.exec(music.key ?? '') ?? [null, ['D', 'C', 'A', 'E'][Math.floor(rnd() * 4)], '', music.mood === 'bright' ? 'major' : 'minor'];
	const root = NOTES[name] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0);
	const key = 36 + ((root + 12) % 12);
	const plan = PLAN[mode as 'minor' | 'major'];
	const asked = tl.shots.flatMap((s) => (s.type === 'custom' ? (s.music.chords ?? []).map(([at, c]) => [s.start + at, c] as [number, number[]]) : []));
	let list = asked.sort((a, b) => a[0] - b[0]);
	if (!list.length) {
		const homes = tl.shots.map((s, i) => (s.type === 'custom' ? (s.music.home ?? s.music.final) : s.type === 'end-card' ? s.logoAt : undefined) ?? (i === tl.shots.length - 1 ? 0 : undefined));
		const start = Math.floor(rnd() * plan.away.length);
		list = tl.shots.flatMap((s, i) => {
			const lead = i + 1 < tl.shots.length && homes[i + 1] !== undefined && i > 0;
			const here = i === 0 ? plan.open : lead ? plan.lean : plan.away[(start + i) % plan.away.length];
			return homes[i] === undefined ? [[s.start, here]] : [...(homes[i]! > 0.05 ? [[s.start, i ? plan.lean : plan.open]] : []), [s.start + homes[i]!, plan.home]];
		}) as [number, number[]][];
	}
	if (!list.length || list[0][0] > 0) list.unshift([0, plan.open]);
	return { key, at: (t) => list[Math.max(0, list.findLastIndex(([a]) => a <= t + 1e-6))][1].map((n) => key + n), turns: list.map(([a]) => a) };
}

/** The note a thing of this size rings on: the tone of the chord nearest its natural pitch, or `up` tones above that. */
export function tuned(chord: number[], size: number, up = 0): number {
	const want = 98 - 54 * Math.max(0, Math.min(1, size));
	const classes = [...new Set(chord.map((n) => ((n % 12) + 12) % 12))];
	const notes = Array.from({ length: 92 }, (_, i) => i + 22).filter((n) => classes.includes(n % 12));
	const near = notes.reduce((b, n, i) => (Math.abs(n - want) < Math.abs(notes[b] - want) ? i : b), 0);
	return notes[Math.max(0, Math.min(notes.length - 1, near + up))];
}

/** What a built-in shot's cue becomes in a score written to picture. */
export function fromCue(c: Cue): Heard[] {
	const x = (c.pan / 0.4 + 1) / 2;
	const place = { gain: c.gain, x, z: 0.2 };
	const sweep = (dur: number, top: number, size: number): Heard => { const n = Math.round(dur * 120); return { kind: 'air', at: c.t - dur * 0.45, rate: 120, speed: Array.from({ length: n }, (_, i) => top * Math.sin((Math.PI * i) / (n - 1)) ** 2), x: [x], z: [0.2], size, gain: c.gain }; };
	const touch = (of: Extract<Heard, { kind: 'strike' }>['of'], size: number, force: number, ring = 1, tone = 0, late = 0): Heard => ({ kind: 'strike', at: c.t + late, of, size, force, ring, tone, ...place });
	switch (c.kind) {
		case 'whoosh': return [sweep(0.7, 3.4, 0.6)];
		case 'swish': return [sweep(0.34, 2.6, 0.2)];
		case 'click': return [touch('plastic', 0.2, 0.7), touch('steel', 0.04, 0.25, 0.1)];
		case 'tick': return [touch('steel', 0.06, 0.3, 0.12)];
		case 'pop': return [touch('glass', 0.34, 0.45, 0.6)];
		case 'note': return [touch('felt', 0.5, 0.5, 1, c.step ?? 0)];
		case 'drop': return [touch('wood', 0.5, 0.5, 1, -(c.step ?? 0))];
		case 'alert': return [touch('glass', 0.25, 0.5), touch('glass', 0.25, 0.4, 1, 1, 0.14)];
		case 'chime': return [0, 1, 2].map((k) => touch('glass', 0.42, 0.5 - k * 0.07, 1.2, k, k * 0.09));
		case 'confirm': return [touch('glass', 0.36, 0.4), touch('glass', 0.36, 0.5, 1.2, 2, 0.11)];
		case 'bloom': return [{ kind: 'glow', at: c.t - 0.15, rate: 60, level: Array.from({ length: 120 }, (_, i) => 0.75 * Math.sin((Math.PI * i) / 119) ** 1.5), x: [x], gain: c.gain }];
		case 'impact': return [{ kind: 'hit', at: c.t, weight: Math.min(1, 0.55 * c.gain), build: 0.6, breath: 0.08, of: 'steel', x, gain: 1 }];
		case 'riser': return [{ kind: 'glow', at: Math.max(0, c.t - 1.6), rate: 60, level: Array.from({ length: 96 }, (_, i) => 0.8 * (i / 95) ** 2.4), x: [x], gain: c.gain }];
	}
}

/** Puts a sound somewhere that can move: `x` 0..1 across the frame. */
function place(dst: Stereo, src: Stereo, at: number, gain: (t: number) => number, x: (t: number) => number): void {
	const o = Math.round(at * SR);
	let [gl, gr] = [0, 0];
	for (let i = 0; i < src.l.length; i++) {
		if (i % 64 === 0) { const a = (((x(i / SR) * 2 - 1) * 0.72 + 1) * Math.PI) / 4; const g = gain(i / SR) * Math.SQRT2; [gl, gr] = [Math.cos(a) * g, Math.sin(a) * g]; }
		if (i + o < 0 || i + o >= dst.l.length) continue;
		dst.l[i + o] += src.l[i] * gl;
		dst.r[i + o] += src.r[i] * gr;
	}
}

export interface Stems { near: Stereo; bed: Stereo; hits: Stereo; low: Stereo; room: Stereo }

/** What a score is made of and where it is played. The voices come from the picture; this is everything around them. */
interface Palette { /** what fills the room under the sounds */ bed: 'strings' | 'pad' | 'none'; /** how long the room rings, s, and how much of it is heard */ room: number; wet: number; /** the tonal balance to lean towards, octave by octave; none leaves it alone */ tone?: number[]; /** narrow, unsteady and hissing, as a worn tape */ worn?: boolean }
/** The palette a film is played on: the one it asks for, or the one that belongs to what it is made of. */
export const paletteOf = (tl: Pick<Timeline, 'look'>, music: Video['music']): SoundPalette => music.palette ?? tl.look?.medium.sound ?? 'studio';
export const PALETTES: Record<SoundPalette, Palette> = {
	studio: { bed: 'strings', room: 2.9, wet: 0.9, tone: TONE_OF_FILMS },
	hall: { bed: 'strings', room: 4.6, wet: 1.3, tone: TONE_OF_FILMS.map((v, i) => v + [-3, -2, -1, 0, 0, 1, 2, 2, 2, 2][i]) },
	table: { bed: 'none', room: 0.45, wet: 0.55 },
	glow: { bed: 'pad', room: 1.8, wet: 0.8, tone: TONE_OF_FILMS.map((v, i) => v + [0, 1, 0, -2, -1, 1, 3, 5, 6, 7][i]) },
	tape: { bed: 'none', room: 0.8, wet: 0.5, worn: true },
};

const distance = (z: number) => 1 / (1 + 1.7 * Math.max(0, z));
interface Parts { near: Stereo; bed: Stereo; hits: Stereo; low: Stereo; send: Stereo }
/** Plays every sound the picture makes, each where it is on screen, tuned to the chord that sounds. */
export function voices(sound: Heard[], H: Harmony, length: number, seed: number): Parts {
	const part = () => silence(length);
	const [near, bed, hits, low, send] = [part(), part(), part(), part(), part()];
	for (const [i, h] of sound.entries()) {
		const rnd = random(seed * 101 + i * 7919 + 5); // each sound its own chance, so editing one leaves the rest alone
		const chord = H.at(h.at + 0.02);
		if (h.kind === 'strike') {
			const note = h.semi !== undefined ? H.key + h.semi : tuned(chord, h.size, h.tone);
			let x = strike(midi(note), { of: h.of, size: h.size, force: h.force, ring: h.ring }, rnd);
			if (h.z > 0.25) x = filterStereo(x, 'low', 15000 * 0.18 ** h.z);
			place(near, x, h.at, () => h.gain * distance(h.z), () => h.x);
			place(send, x, h.at, () => h.gain * (0.16 + 0.4 * h.z), () => 0.5 + (h.x - 0.5) * 0.6);
		} else if (h.kind === 'air') {
			const x = air(h, rnd);
			const [px, pz] = [reader(h.x, h.rate), reader(h.z, h.rate)];
			place(near, x, h.at, (t) => h.gain * 0.8 * distance(pz(t)), px);
			place(send, x, h.at, (t) => h.gain * (0.12 + 0.25 * pz(t)), () => 0.5);
		} else if (h.kind === 'rub') {
			const x = rub(h, rnd);
			place(near, x, h.at, () => h.gain, reader(h.x, h.rate));
			place(send, x, h.at, () => h.gain * 0.12, () => 0.5);
		} else if (h.kind === 'glow') {
			// Light stays on through a change of harmony: the notes hand over, they don't restart.
			const end = h.at + h.level.length / h.rate;
			const cuts = [h.at, ...H.turns.filter((t) => t > h.at + 0.15 && t < end - 0.15), end];
			const px = reader(h.x, h.rate);
			for (let k = 0; k + 1 < cuts.length; k++) {
				const over = 0.35;
				const [a, b] = [k ? cuts[k] - over / 2 : cuts[k], k + 2 < cuts.length ? cuts[k + 1] + over / 2 : end];
				const level = reader(h.level, h.rate);
				const fade = (t: number) => Math.min(1, k ? (t - a) / over : 1, k + 2 < cuts.length ? (b - t) / over : 1);
				const notes = H.at((cuts[k] + cuts[k + 1]) / 2);
				const tones = (h.tones ?? notes.map((_, n) => n)).map((n) => notes[n % notes.length] + 12 * Math.floor(n / notes.length)).map((n) => (n < 47 ? n + 12 : n));
				const x = glow({ rate: h.rate, level: Array.from({ length: Math.max(2, Math.round((b - a) * h.rate)) }, (_, j) => level(a - h.at + j / h.rate) * Math.max(0, fade(a + j / h.rate))) }, tones.map(midi), rnd);
				place(bed, x, a, () => h.gain, (t) => px(a - h.at + t));
				place(send, x, a, () => h.gain * 0.55, () => 0.5);
			}
		} else if (h.kind === 'tone') {
			const x = tone(h, H.key);
			const px = reader(h.x, h.rate);
			place(near, { l: x, r: x }, h.at, () => h.gain, px);
			place(send, { l: x, r: x }, h.at, () => h.gain * 0.45, () => 0.5);
		} else {
			const s = hit(h, chord, rnd);
			const g = h.gain;
			add(hits, s.before, h.at - h.breath - h.build, g * 0.7);
			add(send, s.before, h.at - h.breath - h.build, g * 0.25);
			if (h.lands === false) continue;
			place(hits, s.x, h.at, () => g * 1.3, () => 0.5 + (h.x - 0.5) * 0.4);
			add(send, s.x, h.at, g * 0.6);
			add(low, s.low, h.at, g * (0.4 + 0.5 * h.weight));
		}
	}
	return { near, bed, hits, low, send };
}

/** Where everything stops before a big moment, gives way after it, and is silent because a scene said so: three gains over time. */
export function breaths(tl: Timeline, sound: Heard[], N: number): { gate: Float32Array; duck: Float32Array; silent: Float32Array } {
	const [gate, duck, silent] = [new Float32Array(N).fill(1), new Float32Array(N).fill(1), new Float32Array(N).fill(1)];
	const hold = (g: Float32Array, from: number, to: number, floor: number, out: number) => {
		const [a, b] = [Math.round((from - out) * SR), Math.round(to * SR)];
		for (let i = Math.max(0, a); i < Math.min(N, b); i++) g[i] = Math.min(g[i], Math.max(floor, 1 - (1 - floor) * Math.min(1, (i - a) / (out * SR))));
	};
	for (const h of sound) if (h.kind === 'hit' && h.lands !== false) {
		if (h.breath > 0.01) hold(gate, h.at - h.breath, h.at, 0.015, 0.05);
		const o = Math.round(h.at * SR);
		const dip = swell(0.004, 0.45);
		for (let i = 0; i < 2 * SR && o + i < N; i++) if (o + i >= 0) duck[o + i] = Math.min(duck[o + i], 1 - 0.55 * h.weight * dip(i / SR));
	}
	for (const s of tl.shots) for (const [from, to] of (s.type === 'custom' && s.music.hush) || []) hold(silent, s.start + from, s.start + to, 0, 0.03);
	return { gate, duck, silent };
}

/** The sounds the picture makes, over music with a beat: tuned to it, in a room of their own, and it stops for their big moments. `music` is changed in place. */
export function overBeat(tl: Timeline, music: Stereo, H: Harmony, o: Video['music']): Stereo {
	const N = music.l.length;
	const p = voices(tl.heard, H, N / SR, o.seed);
	const pal = PALETTES[paletteOf(tl, o)];
	const wet = convolve(filterStereo(p.send, 'high', 180), room(Math.min(1.6, pal.room)));
	const { gate, duck, silent } = breaths(tl, tl.heard, N);
	const out: Stereo = { l: new Float32Array(N), r: new Float32Array(N) };
	for (const c of ['l', 'r'] as const) for (let i = 0; i < N; i++) {
		music[c][i] *= gate[i] * duck[i] * silent[i];
		out[c][i] = (p.near[c][i] + p.bed[c][i] * 0.8 + p.low[c][i] + wet[c][i] * pal.wet * 0.7) * gate[i] + p.hits[c][i];
	}
	return out;
}

/** The whole sound of a film: score and effects are one thing here. Returns the mix, and its parts for anyone who wants to look. */
export function scoreToPicture(tl: Timeline, music: Video['music']): { out: Stereo; stems: Stems; key: number } {
	const total = tl.frames / tl.fps;
	const tail = 0.4;
	const pal = PALETTES[paletteOf(tl, music)];
	const sound: Heard[] = [...tl.heard, ...(tl.cues as Cue[]).flatMap(fromCue)].sort((a, b) => a.at - b.at);
	const H = harmony(tl, music);
	const new_ = () => silence(total + tail);
	const { near, bed, hits, low, send } = voices(sound, H, total + tail, music.seed);
	const N = near.l.length;

	// ---- the bed, if this palette has one, as full as each moment asks for
	const energy = (t: number) => {
		const s = tl.shots.findLast((v) => t >= v.start - 1e-6) ?? tl.shots[0];
		if (s.type === 'custom') return s.music.energy?.findLast(([at]) => t >= s.start + at - 1e-6)?.[1] ?? 1;
		return { statement: 1, ui: 2, 'ui-layers': 3, metric: 1, clip: 2, code: 1, device: 2, prop: 1, 'end-card': 2 }[s.type];
	};
	const full = reader([0, 0.22, 0.42, 0.68, 1], 1); // between two levels, something between
	const finals = tl.shots.flatMap((s) => (s.type === 'custom' && s.music.final !== undefined ? [s.start + s.music.final] : s.type === 'end-card' ? [s.start + s.logoAt] : []));
	const over = finals.at(-1) ?? total;
	const open = new Float32Array(Math.ceil((total + tail) * 100) + 2);
	for (let i = 0, v = 0; i < open.length; i++) {
		const t = i / 100;
		const fade = t > over + 0.4 ? Math.max(0, 1 - (t - over - 0.4) / Math.max(1, total - over - 0.5)) ** 1.5 : 1;
		const want = full(energy(t)) * fade;
		v += (want - v) * (want > v ? 0.012 : 0.02); // bows don't jump
		open[i] = v;
	}
	const level = reader(Array.from(open), 100);
	const edges = [...new Set([0, ...H.turns.filter((t) => t > 0.2 && t < total - 0.2)]), total + tail];
	const rnd = random(music.seed * 77 + 1);
	for (let k = 0; k + 1 < edges.length && pal.bed !== 'none'; k++) {
		const [a, b] = [Math.max(0, edges[k] - 0.25), Math.min(total + tail, edges[k + 1] + 0.7)];
		if (![...Array(20)].some((_, i) => level(a + ((b - a) * i) / 19) > 0.01)) continue;
		const chord = H.at(edges[k] + 0.01);
		const swelling = (t: number) => Math.max(0, level(a + t) * Math.min(1, k ? t / 0.6 : 1, k + 2 < edges.length ? (b - a - t) / 0.9 : 1));
		const x = pal.bed === 'strings' ? strings(chord.slice(0, 5), b - a, swelling, rnd) : glow({ rate: 60, level: Array.from({ length: Math.max(2, Math.round((b - a) * 60)) }, (_, i) => 0.62 * swelling(i / 60)) }, chord.slice(0, 5).map((n) => midi(n < 47 ? n + 12 : n)), rnd);
		add(bed, x, a, 1);
		add(send, x, a, 0.5);
		// the bass under them, felt more than heard
		const n = Math.max(2, Math.round((b - a) * 100));
		const bass = tone({ rate: 100, level: Array.from({ length: n }, (_, i) => level(a + i / 100) * Math.max(0, Math.min(1, i / 60, (n - i) / 90))), pitch: [chord[0] - H.key], edge: [0.12] }, H.key);
		add(low, bass, a, 1.1);
	}

	// ---- one room, and the breath before each big moment: everything stops, the room too
	const wet = convolve(filterStereo(send, 'high', 150), room(pal.room));
	const { gate, duck, silent } = breaths(tl, sound, N);
	// A breath stops everything but what gathers; a silence the scene asked for stops that too.
	for (const b of [near, bed, low, wet, hits]) for (let i = 0; i < N; i++) { const g = silent[i] * (b === hits ? 1 : gate[i]) * (b === bed ? duck[i] : 1); b.l[i] *= g; b.r[i] *= g; }

	let out = new_();
	for (const [b, g] of [[near, 1], [bed, 1], [hits, 1], [low, 1], [wet, pal.wet]] as [Stereo, number][]) add(out, b, 0, g);
	// ---- the master: the balance of the films it follows, a firm centre for the lows, and a clean end
	out = filterStereo(out, 'high', 26);
	if (pal.tone) out = balance(out, pal.tone, 4);
	if (pal.worn) out = worn(out, random(music.seed + 9));
	const side = Float32Array.from(out.l, (v, i) => (v - out.r[i]) / 2);
	const wide = filter(side, 'high', 130);
	let peak = 1e-9;
	for (let i = 0; i < N; i++) { const m = (out.l[i] + out.r[i]) / 2; out.l[i] = m + wide[i]; out.r[i] = m - wide[i]; peak = Math.max(peak, Math.abs(out.l[i]), Math.abs(out.r[i])); }
	const drive = 1.15 / peak;
	for (let i = 0; i < N; i++) {
		// The silences again, at the very end: the balance above smears a trace of sound into them.
		const g = silent[i] * Math.min(1, i / (0.01 * SR), Math.max(0, (total - i / SR) / Math.min(0.6, total * 0.1)));
		out.l[i] = Math.tanh(out.l[i] * drive) * g;
		out.r[i] = Math.tanh(out.r[i] * drive) * g;
	}
	const cut = (x: Stereo): Stereo => ({ l: x.l.slice(0, Math.ceil(total * SR)), r: x.r.slice(0, Math.ceil(total * SR)) });
	return { out: cut(out), stems: { near, bed, hits, low, room: wet }, key: H.key };
}

/** An old tape: it runs a little unsteadily, keeps only the middle, leans to mono, and hisses. */
function worn(x: Stereo, rnd: () => number): Stereo {
	const N = x.l.length;
	const [a, b, c] = [rnd() * 6, rnd() * 6, rnd() * 6];
	const sway = (t: number) => 0.0042 + 0.0016 * Math.sin(2 * Math.PI * 0.55 * t + a) + 0.0007 * Math.sin(2 * Math.PI * 1.7 * t + b) + 0.00009 * Math.sin(2 * Math.PI * 8.3 * t + c);
	const read = (y: Float32Array) => Float32Array.from({ length: N }, (_, i) => { const p = i - sway(i / SR) * SR; const k = Math.floor(p); return k < 0 ? 0 : y[k] + ((y[k + 1] ?? 0) - y[k]) * (p - k); });
	const y = filterStereo(filterStereo({ l: read(x.l), r: read(x.r) }, 'low', 7200, 0.6), 'high', 95, 0.6);
	let peak = 1e-9;
	for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(y.l[i]), Math.abs(y.r[i]));
	const hiss = filter(Float32Array.from({ length: N }, () => rnd() * 2 - 1), 'high', 2400);
	for (let i = 0; i < N; i++) { const m = (y.l[i] + y.r[i]) / 2; for (const s of ['l', 'r'] as const) y[s][i] = Math.tanh(((m * 0.55 + y[s][i] * 0.45) / peak) * 1.7) * 0.6 * peak + hiss[i] * 0.0011 * peak; }
	return y;
}
