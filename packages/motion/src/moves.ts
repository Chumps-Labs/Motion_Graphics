// Moves with measured values, as pure functions of time.
// The values come from HyperFrames (https://github.com/heygen-com/hyperframes, Apache-2.0, Copyright HeyGen): the skills
// motion-doctrine, cut-the-curve and oversized-cursor, and the components native-notification-pop, per-word-rise,
// cursor-zoom-follow and whip-pan-cut. The code is our own; theirs drives GSAP timelines. See docs/legal/licences.md.
import type { CSSProperties } from 'react';
import { clamp, lerp, type Ease } from './time.ts';

/** Accelerating and slowing down by a power, like GSAP's power2 (n = 3) to power4 (n = 5). */
export const powIn = (n: number): Ease => (p) => clamp(p) ** n;
/**
 * A value through stops [time, value] that never halts between them: one smooth path, at rest only at its two ends, never past a stop.
 * For a camera or a light in a long take, where easing each leg on its own would stop it at every stop.
 */
export function flow(t: number, stops: [at: number, value: number][]): number {
	const n = stops.length - 1;
	if (t <= stops[0][0]) return stops[0][1];
	if (t >= stops[n][0]) return stops[n][1];
	const i = stops.findLastIndex((s) => s[0] <= t);
	const slope = (k: number) => {
		if (k <= 0 || k >= n) return 0;
		const [a, b, c] = [stops[k - 1], stops[k], stops[k + 1]];
		const [d0, d1] = [(b[1] - a[1]) / (b[0] - a[0]), (c[1] - b[1]) / (c[0] - b[0])];
		return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1);
	};
	const [a, b] = [stops[i], stops[i + 1]];
	const h = b[0] - a[0];
	const p = (t - a[0]) / h;
	const [p2, p3] = [p * p, p * p * p];
	return (2 * p3 - 3 * p2 + 1) * a[1] + (p3 - 2 * p2 + p) * h * slope(i) + (-2 * p3 + 3 * p2) * b[1] + (p3 - p2) * h * slope(i + 1);
}
/** `flow` for points: `stops` are [time, x, y, ...]. */
export const flowTo = (t: number, stops: [at: number, ...v: number[]][]): number[] => stops[0].slice(1).map((_, k) => flow(t, stops.map((s) => [s[0], s[k + 1]])));
/** A part pulled home as by a magnet: it speeds up, touches at `at` (put the strike there) and gives by a hair. 0 to 1. */
export const snap = (t: number, at: number, dur = 0.3): number => (t < at - dur ? 0 : t < at ? clamp((t - at + dur) / dur) ** 2.4 : 1 - 0.02 * Math.sin(Math.min(Math.PI, (t - at) * 24)) * Math.exp(-(t - at) * 9));
/** A line being drawn: nearly even, soft at both ends, so things it passes on the way come as a phrase and not all at once. */
export const stroke: Ease = (p) => { const q = clamp(p); return 0.35 * q + 0.65 * q * q * (3 - 2 * q); };
/**
 * Time that moves in steps, as drawn or stop-motion pictures do: 12 a second is animation "on twos", 8 "on threes". Give it to whatever is
 * drawn or moved by hand, and the real time to the camera, if the camera is a camera.
 */
export const held = (t: number, fps = 12): number => Math.floor(t * fps + 1e-6) / fps;
export const powOut = (n: number): Ease => (p) => 1 - (1 - clamp(p)) ** n;

/**
 * A spring: 0 at the start, then 1, `s` seconds after it's let go. `zeta` is how damped it is: 1 never overshoots, 0.74 is a
 * phone notification (3% over), 0.5 is playful. `omega` is how fast it is. Use it for position and size, never for colour.
 */
export function spring(s: number, zeta = 0.74, omega = 15): number {
	if (s <= 0) return 0;
	if (zeta >= 1) return 1 - Math.exp(-omega * s) * (1 + omega * s);
	const d = omega * Math.sqrt(1 - zeta * zeta);
	return 1 - Math.exp(-zeta * omega * s) * (Math.cos(d * s) + ((zeta * omega) / d) * Math.sin(d * s));
}

/** Slow, fast, slow: for sliding a group that's already on screen. It starts without a jolt and creeps to rest. */
export const nudge: Ease = (p) => {
	if (p <= 0) return 0;
	if (p >= 1) return 1;
	if (p < 0.2) return 0.1 * (p / 0.2) ** 4;
	if (p < 0.38) return lerp(0.1, 0.75, (p - 0.2) / 0.18);
	return lerp(0.75, 1, powOut(5)((p - 0.38) / 0.62));
};

/** Arrives fast, then glides its last few pixels instead of stopping dead. */
export const land: Ease = (p) => {
	if (p <= 0) return 0;
	if (p >= 1) return 1;
	const [split, rest] = [0.78, 0.07];
	if (p < split) return (1 - rest) * (0.5 * powOut(3)(p / split) + 0.5 * (p / split));
	const u = (p - split) / (1 - split);
	const b = ((1 - rest) / split) * 0.5 * (1 - split);
	return 1 - rest + b * u + (3 * rest - 2 * b) * u * u + (b - 2 * rest) * u ** 3;
};

/**
 * How one picture hands over to the next: the first leaves, the cut lands at top speed, and the second carries on the same way.
 * left, right, up, down: a short travel in that direction. push: towards the viewer. pull: away, for something big arriving.
 * whip: a camera swung to the left, a full frame wide.
 */
export type Seam = 'left' | 'right' | 'up' | 'down' | 'push' | 'pull' | 'whip';
const WAY: Partial<Record<Seam, [number, number]>> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** The style of what leaves, gone by `cut`. `full` is for a whole frame, not just type. */
export function leave(t: number, cut: number, how: Seam, full = false): CSSProperties {
	const way = WAY[how];
	if (way) {
		const p = powIn(5)((t - cut + 0.32) / 0.32);
		return { transform: `translate(${way[0] * p * 230}px, ${way[1] * p * 230}px)`, opacity: full ? 1 : 1 - clamp((t - cut + 0.2) / 0.18) };
	}
	if (how === 'whip') return { transform: `translateX(${-960 * powIn(4)((t - cut + 0.275) / 0.275)}px)` };
	const p = clamp((t - cut + 0.22) / 0.22);
	return { transform: `scale(${1 + (how === 'push' ? 0.2 : -0.2) * p ** 4})`, opacity: lerp(1, 0.15, p), filter: p > 0 ? `blur(${(full ? 18 : 10) * p ** 4}px)` : undefined };
}

/** The style of what arrives at `cut`. Use the same seam on both sides. */
export function arrive(t: number, cut: number, how: Seam, full = false): CSSProperties {
	const way = WAY[how];
	if (way) {
		const p = 1 - powOut(5)((t - cut) / 0.42);
		return { transform: `translate(${-way[0] * p * 230}px, ${-way[1] * p * 230}px)`, opacity: full ? 1 : lerp(0.35, 1, (t - cut) / 0.1) };
	}
	if (how === 'whip') return { transform: `translateX(${960 * (1 - powOut(4)((t - cut) / 0.275))}px)` };
	const p = powOut(6)((t - cut) / 0.5);
	return { transform: `scale(${lerp(how === 'push' ? 0.75 : 1.25, 1, p)})`, opacity: lerp(0.15, 1, p), filter: p < 0.99 ? `blur(${(full ? 18 : 10) * (1 - p)}px)` : undefined };
}

/** How the words or letters of a title arrive. Vary them within a film. */
export type Entrance = 'rise' | 'blur' | 'ink' | 'waterfall' | 'slam' | 'type' | 'swap';
export interface Pace { /** seconds from the start to unit i of n */ when: (i: number, n: number) => number; dur: number; style: (p: number) => CSSProperties }
export const ENTRANCES: Record<Exclude<Entrance, 'rise'>, Pace> = {
	/** words come into focus where they stand */
	blur: { when: (i) => i * 0.067, dur: 0.16, style: (p) => ({ opacity: p, filter: p < 1 ? `blur(${(1 - p) * 7}px)` : undefined }) },
	/** words darken from a pale version of themselves, like speech */
	ink: { when: (i) => i * 0.085, dur: 0.22, style: (p) => ({ opacity: 0.16 + 0.84 * p }) },
	/** words whip up from below, each gap shorter than the one before */
	waterfall: { when: (i) => (0.062 * (1 - 0.84 ** i)) / 0.16, dur: 0.2, style: (p) => ({ opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - powOut(5)(p)) * 64}px)` }) },
	/** the whole line lands from in front of the screen */
	slam: { when: () => 0, dur: 0.24, style: (p) => ({ opacity: clamp(p * 4), transform: `scale(${1 + 0.5 * (1 - powOut(5)(p))})` }) },
	/** typed out letter by letter behind a block cursor (Linear Releases, Pika, Notion: about 22 letters a second) */
	type: { when: (i) => i * 0.045, dur: 0.001, style: (p) => ({ opacity: p > 0 ? 1 : 0 }) },
	/** there at once, replacing what stood in its place (Attio, GPT-5, Lovable Growth) */
	swap: { when: () => 0, dur: 0.001, style: (p) => ({ opacity: p > 0 ? 1 : 0 }) },
};
/** Entrances that leave as they came, at once, instead of blurring away. */
export const INSTANT = new Set<Entrance>(['type', 'swap']);

// ---------------------------------------------------------------- the pointer
export interface Stop { x: number; y: number; /** when it gets there */ at: number; /** seconds on the way */ dur?: number }
/**
 * Where a large pointer is at time t. It comes in from outside the frame, travels in slight arcs, slows into each stop, and
 * speeds up as it leaves. Nothing fades.
 */
export function travel(t: number, from: { x: number; y: number }, stops: Stop[], exit?: Stop): { x: number; y: number } {
	let here = from;
	const arc = (a: { x: number; y: number }, b: { x: number; y: number }, u: number, bend: number) => {
		const [cx, cy] = [(a.x + b.x) / 2 - (b.y - a.y) * bend, (a.y + b.y) / 2 + (b.x - a.x) * bend];
		const w = 1 - u;
		return { x: w * w * a.x + 2 * w * u * cx + u * u * b.x, y: w * w * a.y + 2 * w * u * cy + u * u * b.y };
	};
	for (const s of stops) {
		const dur = s.dur ?? 0.6;
		if (t < s.at - dur) return here;
		if (t < s.at) return arc(here, s, powOut(4)((t - s.at + dur) / dur), 0.1);
		here = s;
	}
	return exit && t > exit.at - (exit.dur ?? 0.5) ? arc(here, exit, powIn(3)((t - exit.at + (exit.dur ?? 0.5)) / (exit.dur ?? 0.5)), -0.08) : here;
}
/** 0 to 1 and back as something is pressed at `at`: down in 0.1 s, up in 0.22 s. The hit is the bottom. */
export const press = (t: number, at: number) => (t < at ? powIn(3)((t - at + 0.1) / 0.1) : 1 - powOut(3)((t - at) / 0.22));
