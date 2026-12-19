// Sound from the same functions that draw the picture, for a score written to picture ("music": {"score": "picture"}).
// A scene's `sound` returns these. Give them the path, the light or the angle you draw with: the speed of the path becomes the
// rush of air, the light opens the chord, each notch the angle passes clicks. Why each one is tied to what it is tied to, with
// sources: docs/research/sound.md.
import type { Heard, Matter, Rub, SoundPalette } from '@mgs/spec';

export type { Heard, Matter, Rub };
/** Plays this one sound in another room than its shot's: `table`, `cloth`, `tape`, `stage`, `glow`, `studio`, `hall`. For a picture made of several styles at once. */
type Room = { room?: SoundPalette };
type Place = { gain?: number; /** 0 left to 1 right */ x?: number; /** 0 near to 1 far */ z?: number } & Room;
const inRoom = (o: Room) => (o.room ? { room: o.room } : {});
/** A place on screen while something moves: x and y in frame widths from the top left, z 0 near to 1 far. A number is a distance along a straight path, in frame widths. */
export type Path = (t: number) => number | readonly [x: number, y: number, z?: number];

const RATE = 120;
const round = (v: number) => Math.round(v * 1e4) / 1e4;
/** One sound without a number in it would silence the whole film, so it is said at once, and where. */
const sure = (v: number, t: number): number => { if (!Number.isFinite(v)) throw new Error(`a sound's function gives ${v} at ${t.toFixed(3)} s: it must give a number from the sound's first moment to its last (a power of a negative number has none: clamp it first)`); return v; };
const sample = (from: number, to: number, fn: (t: number) => number) => Array.from({ length: Math.max(2, Math.ceil((to - from) * RATE) + 1) }, (_, i) => { const t = Math.min(to, from + i / RATE); return round(sure(fn(t), t)); });

/**
 * Two things touch at `at`. `size` sets how deep it sounds (0 a bead, 1 a door), `force` how loud and bright. It rings on a note of
 * the chord that is sounding: `tone` counts up from the one nearest its size, `semi` asks for an exact note above the key.
 */
export const strike = (at: number, of: Matter, o: { size?: number; force?: number; tone?: number; semi?: number; ring?: number } & Place = {}): Heard =>
	({ kind: 'strike', at, of, size: o.size ?? 0.4, force: o.force ?? 0.6, tone: o.tone, semi: o.semi, ring: o.ring ?? 1, gain: o.gain ?? 1, x: o.x ?? 0.5, z: o.z ?? 0.2, ...inRoom(o) });

/** Something of this `size` moves through air along `path` (the function you draw it with). Only its speed is heard, so a slow start sounds slow. */
export function air(from: number, to: number, path: Path, o: { size?: number; gain?: number; /** overrides the path's own place */ x?: number; z?: number } & Room = {}): Heard {
	const at = (t: number) => { const p = path(t); return typeof p === 'number' ? [p, 0, 0, 0] : [p[0], p[1], p[2] ?? 0, 1]; };
	const h = 1 / 480;
	const speed = sample(from, to, (t) => { const [a, b] = [at(Math.max(from, t - h)), at(Math.min(to, t + h))]; return Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * 0.8) / (Math.min(to, t + h) - Math.max(from, t - h)); });
	return { kind: 'air', at: from, rate: RATE, speed, x: sample(from, to, (t) => o.x ?? (at(t)[3] ? at(t)[0] : 0.5)), z: sample(from, to, (t) => o.z ?? at(t)[2]), size: o.size ?? 0.4, gain: o.gain ?? 1, ...inRoom(o) };
}

/** Something is drawn or dragged along `path` (the function you draw it with, or how far along it is, in frame widths): the scratch of it, at its own speed. Silent where it stops. */
export function rub(from: number, to: number, of: Rub, path: Path, o: { gain?: number; x?: number } & Room = {}): Heard {
	const a = air(from, to, path, { x: o.x });
	return { kind: 'rub', at: from, rate: RATE, of, speed: a.kind === 'air' ? a.speed : [], x: a.kind === 'air' ? a.x : [0.5], gain: o.gain ?? 1, ...inRoom(o) };
}

/** When a rising `value` (0 to 1) first passes each of `n` even heights: give each one a note, and a line plays its own shape. */
export function passes(from: number, to: number, value: (t: number) => number, n: number): [at: number, k: number][] {
	const out: [number, number][] = [];
	for (let t = from, k = 0; t <= to && k < n; t += 1 / 480) while (k < n && value(t) >= (k + 0.35) / n) out.push([t, k++]);
	return out;
}

/** Light: the chord swells and brightens as `level` (0 dark to 1 full) does. `tones` picks notes of the chord by number, lowest first. */
export const glow = (from: number, to: number, level: (t: number) => number, o: { x?: number | ((t: number) => number); tones?: number[]; gain?: number } & Room = {}): Heard =>
	({ kind: 'glow', at: from, rate: RATE, level: sample(from, to, level), x: sample(from, to, typeof o.x === 'function' ? o.x : () => (o.x as number | undefined) ?? 0.5), tones: o.tones, gain: o.gain ?? 1, ...inRoom(o) });

/** One held note that bends with the picture: `pitch` in semitones above the key (higher on screen is higher to the ear). `edge` 0 is a pure tone, 1 full of overtones. */
export const tone = (from: number, to: number, o: { level: (t: number) => number; pitch: number | ((t: number) => number); edge?: number | ((t: number) => number); x?: number | ((t: number) => number); gain?: number } & Room): Heard => {
	const fn = (v: number | ((t: number) => number) | undefined, d: number) => (typeof v === 'function' ? v : () => v ?? d);
	return { kind: 'tone', at: from, rate: RATE, level: sample(from, to, o.level), pitch: sample(from, to, fn(o.pitch, 12)), edge: sample(from, to, fn(o.edge, 0.2)), x: sample(from, to, fn(o.x, 0.5)), gain: o.gain ?? 1, ...inRoom(o) };
};

/** Something with notches turns or slides: one small strike each time `value` (an angle, a count) passes a multiple of `every`; faster is harder. `each` can change single ones. */
export function notches(from: number, to: number, value: (t: number) => number, every: number, of: Matter, o: { size?: number; force?: number; ring?: number; each?: (n: number, t: number) => { size?: number; force?: number; tone?: number; semi?: number; gain?: number; x?: number; ring?: number } | null } & Place = {}): Heard[] {
	const out: Heard[] = [];
	const h = 1 / 960;
	let last = Math.floor(value(from) / every + 1e-9);
	let lastAt = -1;
	for (let t = from + h; t <= to; t += h) {
		const n = Math.floor(value(t) / every + 1e-9);
		if (n === last) continue;
		const passed = Math.max(n, last);
		last = n;
		if (t - lastAt < 0.018) continue; // closer than the ear separates
		lastAt = t;
		const rate = Math.abs(value(t) - value(t - h)) / h / every; // notches a second
		const own = o.each ? o.each(passed, t) : {};
		if (own === null) continue;
		out.push(strike(t, of, { size: 0.08, ring: 0.25, ...o, force: Math.min(1, (o.force ?? 0.4) * (0.55 + 0.45 * Math.min(1, rate / 18))), ...own }));
	}
	return out;
}

/** Something gathers towards `at` and is cut off there: a promise, to be kept by a `hit` later on. */
export const gather = (at: number, weight: number, o: { build?: number; of?: Matter; gain?: number } & Room = {}): Heard =>
	({ kind: 'hit', at, weight, build: o.build ?? 1.8, breath: 0, of: o.of ?? 'steel', x: 0.5, gain: o.gain ?? 1, lands: false, ...inRoom(o) });

/** A big moment at `at`: something gathers for `build` seconds, everything holds its breath for `breath`, then it lands with `weight` 0..1. Use one to three in a film. */
export const hit = (at: number, weight: number, o: { build?: number; breath?: number; of?: Matter; x?: number; gain?: number } & Room = {}): Heard =>
	({ kind: 'hit', at, weight, build: o.build ?? 1.2, breath: o.breath ?? 0.16, of: o.of ?? 'steel', x: o.x ?? 0.5, gain: o.gain ?? 1, ...inRoom(o) });
