// Embroidery: every mark on the cloth is a stitch, a small twisted rope that shines across its length and not along it. What makes it look sewn:
// stitches lie next to one another and never blend; two directions of the same thread are two colours; both ends dive into the cloth; and a needle
// puts them there one after another. Draw on one canvas with `Sewing`: everything here paints on it.
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { type P2 } from './actor.ts';
import { clamp, lerp } from './time.ts';

type Rgb = [number, number, number];
type Pen = CanvasRenderingContext2D;
const rgb = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const mix = (a: Rgb, b: Rgb, p: number): Rgb => [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], p))) as Rgb;
const css = (c: Rgb, a = 1) => `rgb(${c.join(' ')} / ${a})`;
const WHITE: Rgb = [255, 252, 240], BLACK: Rgb = [6, 8, 12];
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** The way the window light comes from unless you say, in radians: the upper left. */
export const SUN = -2.05;

const bolts = new Map<string, HTMLCanvasElement>();
/** Twill, `w` by `h` px: every thread goes over two and under two, one further along in each row, which draws the slanting ribs. Made once. */
export function twill(w: number, h: number, colour: string): HTMLCanvasElement {
	const key = `${w} ${h} ${colour}`;
	let c = bolts.get(key);
	if (c) return c;
	c = document.createElement('canvas');
	[c.width, c.height] = [Math.round(w), Math.round(h)];
	const g = c.getContext('2d')!;
	const d = g.createImageData(c.width, c.height);
	const k0 = rgb(colour);
	const P = 5;
	for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
		const [u, v] = [Math.floor(x / P), Math.floor(y / P)];
		const over = (u + v) % 4 < 2;
		const [fx, fy] = [(x % P) / P - 0.4, (y % P) / P - 0.4];
		const round = over ? 1 - 2.6 * fx * fx : 0.72 - 1.9 * fy * fy;
		const worn = 0.94 + 0.12 * rnd(over ? u * 7.1 : v * 3.7) + 0.05 * Math.sin(x * 0.004 + Math.sin(y * 0.006) * 2);
		const far = 1.06 - 0.3 * Math.hypot((x / c.width - 0.42) * 1.2, (y / c.height - 0.4) * 1.1) ** 1.6; // the window is at the upper left
		const k = (0.5 + 0.78 * round) * worn * far;
		for (let j = 0; j < 3; j++) d.data[i + j] = k0[j] * k + 5 * (rnd(x * 1.3 + y * 7.7) - 0.5);
		d.data[i + 3] = 255;
	}
	g.putImageData(d, 0, 0);
	if (bolts.size > 8) bolts.clear();
	bolts.set(key, c);
	return c;
}

/**
 * The cloth, and everything sewn on it: `paint` gets the canvas, in frame pixels. `zoom` draws it larger about (`cx`, `cy`) and stays sharp, so the camera
 * can come close. Without `cloth` only the stitches are drawn, to lay over something else.
 */
export function Sewing({ w, h, cloth, paint, zoom = 1, cx = w / 2, cy = h / 2, style }: { w: number; h: number; cloth?: string; paint: (g: Pen) => void; zoom?: number; cx?: number; cy?: number; style?: CSSProperties }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useLayoutEffect(() => {
		const g = ref.current!.getContext('2d')!;
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, w, h);
		g.setTransform(zoom, 0, 0, zoom, w / 2 - cx * zoom, h / 2 - cy * zoom);
		if (cloth) g.drawImage(twill(w, h, cloth), 0, 0);
		paint(g);
	});
	return <canvas ref={ref} width={Math.round(w)} height={Math.round(h)} style={{ position: 'absolute', left: 0, top: 0, ...style }} />;
}

// ---------------------------------------------------------------- stitches
export interface StitchLook { /** the way the light comes from, in radians: thread shines when it lies across it. Turn it and the whole piece answers */ sun?: number; /** how far it stands off the cloth */ high?: number; seed?: number; /** paler thread throws light back from every side: about 0.2 for cream */ pale?: number }
/** One stitch from a to b, `w` thick. */
export function stitch(g: Pen, a: P2, b: P2, w: number, colour: string, { sun = SUN, high = 1, seed = a[0] * 0.37 + a[1], pale = 0 }: StitchLook = {}): void {
	const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
	const l = Math.hypot(dx, dy);
	if (l < 0.5) return;
	const c = rgb(colour);
	const turn = Math.atan2(dy, dx);
	const shine = Math.abs(Math.sin(turn - sun)) ** 5;
	const [nx, ny] = [-dy / l, dx / l]; // across it
	const up = nx * Math.cos(sun) + ny * Math.sin(sun) > 0 ? 1 : -1; // the side the light is on
	const line = (off: number, width: number, style: string, cut = 0) => { g.strokeStyle = style; g.lineWidth = width; g.beginPath(); g.moveTo(a[0] + nx * off + (dx / l) * cut, a[1] + ny * off + (dy / l) * cut); g.lineTo(b[0] + nx * off - (dx / l) * cut, b[1] + ny * off - (dy / l) * cut); g.stroke(); };
	g.lineCap = 'round';
	g.strokeStyle = 'rgb(0 0 0 / .5)';
	g.lineWidth = w;
	g.beginPath(); g.moveTo(a[0] + 1.5 * high, a[1] + 2.6 * high); g.lineTo(b[0] + 1.5 * high, b[1] + 2.6 * high); g.stroke();
	const tint = 0.92 + 0.16 * rnd(seed);
	const base = mix(BLACK, c, clamp((0.62 + pale + 0.3 * shine) * tint));
	line(0, w, css(mix(BLACK, base, 0.66)));
	line(up * w * 0.1, w * 0.76, css(mix(BLACK, c, clamp((0.78 + pale + 0.24 * shine) * tint))), w * 0.2);
	line(up * w * 0.22, w * 0.26, css(mix(c, WHITE, 0.25 + 0.6 * shine), 0.35 + 0.6 * shine), w * 0.5);
	if (w > 4) { // the twist of the strands
		g.strokeStyle = css(mix(BLACK, c, 0.35), 0.4);
		g.lineWidth = 0.9;
		g.beginPath();
		for (let s = w * 0.5; s < l - w * 0.3; s += w * 0.62) { const [x, y] = [a[0] + (dx / l) * s, a[1] + (dy / l) * s]; g.moveTo(x - nx * w * 0.42 - (dx / l) * w * 0.26, y - ny * w * 0.42 - (dy / l) * w * 0.26); g.lineTo(x + nx * w * 0.42 + (dx / l) * w * 0.26, y + ny * w * 0.42 + (dy / l) * w * 0.26); }
		g.stroke();
	}
}
/** A loose thread through points (give it many, a few px apart), laid down a short piece at a time, so it lies over itself with a shadow. */
export function cord(g: Pen, pts: P2[], w: number, colour: string, { sun = SUN, high = 1.6 }: StitchLook = {}): void {
	const c = rgb(colour);
	const [lx, ly] = [Math.cos(sun), Math.sin(sun)];
	const path = (from: number, to: number, ox: number, oy: number, width: number, style: string) => { g.strokeStyle = style; g.lineWidth = width; g.beginPath(); for (let i = from; i <= to; i++) g[i === from ? 'moveTo' : 'lineTo'](pts[i][0] + ox, pts[i][1] + oy); g.stroke(); };
	g.lineJoin = g.lineCap = 'round';
	for (let i = 0; i + 1 < pts.length; i += 5) {
		const [a, b] = [Math.max(0, i - 1), Math.min(pts.length - 1, i + 6)];
		const turn = Math.atan2(pts[b][1] - pts[a][1], pts[b][0] - pts[a][0]);
		const shine = Math.abs(Math.sin(turn - sun)) ** 3;
		path(a, b, 1.6 * high, 2.8 * high, w * 1.05, 'rgb(0 0 0 / .34)');
		path(a, b, 0, 0, w, css(mix(BLACK, c, 0.46)));
		path(a, b, lx * w * 0.1, ly * w * 0.1, w * 0.72, css(mix(BLACK, c, 0.8 + 0.2 * shine)));
		path(a, b, lx * w * 0.24, ly * w * 0.24, w * 0.22, css(mix(c, WHITE, 0.3 + 0.5 * shine), 0.5 + 0.5 * shine));
		g.strokeStyle = css(mix(BLACK, c, 0.4), 0.5);
		g.lineWidth = 1;
		g.beginPath();
		for (let j = a; j < b; j++) {
			const [dx, dy] = [pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]];
			const l = Math.hypot(dx, dy) || 1;
			for (let s = 0; s < l; s += w * 0.7) { const [x, y] = [pts[j][0] + (dx / l) * s, pts[j][1] + (dy / l) * s]; g.moveTo(x + (dy / l) * w * 0.4 - (dx / l) * w * 0.25, y - (dx / l) * w * 0.4 - (dy / l) * w * 0.25); g.lineTo(x - (dy / l) * w * 0.4 + (dx / l) * w * 0.25, y + (dx / l) * w * 0.4 + (dy / l) * w * 0.25); }
		}
		g.stroke();
	}
}
/** A running stitch along a line: `drawn` (0 to 1) of it is sewn so far. Returns where the needle is. */
export function running(g: Pen, pts: P2[], o: StitchLook & { w?: number; colour: string; /** px of each stitch, and of the gap after it */ long?: number; gap?: number; drawn?: number }): P2 {
	const { w = 8, long = 40, gap = 26, drawn = 1 } = o;
	const at: number[] = [0];
	for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
	const end = at.at(-1)! * clamp(drawn);
	const on = (s: number): P2 => { const i = Math.max(1, at.findIndex((v) => v >= s)); const p = (s - at[i - 1]) / (at[i] - at[i - 1] || 1); return [lerp(pts[i - 1][0], pts[i][0], p), lerp(pts[i - 1][1], pts[i][1], p)]; };
	for (let s = 0, i = 0; s < end; s += long + gap, i++) stitch(g, on(s), on(Math.min(end, s + long)), w, o.colour, { ...o, seed: (o.seed ?? 0) + i });
	return on(end);
}

// ---------------------------------------------------------------- filling a shape
export interface Sewn { a: P2; b: P2; /** its middle */ x: number; y: number; seed: number; /** one of several in a run: its ends lie on its neighbours, not on the cloth */ split: boolean }
const fills = new Map<string, Sewn[]>();
let mask: HTMLCanvasElement | undefined;
let notes: CanvasRenderingContext2D | undefined;
/** What a drawing does, as text: every call with its numbers. The same shape somewhere else, or larger, is another text. */
function traced(shape: (g: Pen) => void): string {
	notes ??= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d')!;
	const log: unknown[] = [];
	notes.save();
	shape(new Proxy(notes, {
		get: (g, k) => { const v = Reflect.get(g, k, g) as unknown; return typeof v === 'function' ? (...a: unknown[]) => { log.push(k, a); return (v as (...x: unknown[]) => unknown).apply(g, a); } : v; },
		set: (g, k, v) => { log.push(k, v); return Reflect.set(g, k, v, g); },
	}));
	notes.restore();
	return JSON.stringify(log);
}
/**
 * The stitches that fill a shape: `shape` draws it on a canvas (any path, circle or text, with g.fill, g.stroke or g.fillText, in frame pixels). Rows lie `pitch`
 * apart at `angle`, cut where the shape ends, and long runs are split as a hand splits them. They are found once for each shape, wherever it is drawn (which takes a
 * moment: let a shape grow with `when` in `lay`, not by drawing it larger in every frame). `key` is its name.
 * Then lay them with `lay`.
 */
export function satin(key: string, shape: (g: Pen) => void, o: { angle?: number; pitch?: number; longest?: number; w?: number; h?: number } = {}): Sewn[] {
	const { angle = -0.16, pitch = 5.6, longest = 88, w = 1920, h = 1080 } = o;
	const id = `${key}|${angle}|${pitch}|${longest}|${w}|${h}|${traced(shape)}`;
	const was = fills.get(id);
	if (was) return was;
	mask ??= document.createElement('canvas');
	[mask.width, mask.height] = [w, h];
	const g = mask.getContext('2d', { willReadFrequently: true })!;
	g.clearRect(0, 0, w, h);
	g.fillStyle = g.strokeStyle = '#000';
	g.lineJoin = 'round';
	shape(g);
	const a = g.getImageData(0, 0, w, h).data;
	const ink = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && a[(Math.round(y) * w + Math.round(x)) * 4 + 3] > 127;
	const [cs, sn] = [Math.cos(angle), Math.sin(angle)];
	const out: Sewn[] = [];
	const R = Math.hypot(w, h) / 2;
	for (let v = -R, r = 0; v < R; v += pitch, r++) {
		let from = NaN;
		for (let u = -R; u <= R; u += 2) {
			const on = ink(w / 2 + u * cs - v * sn, h / 2 + u * sn + v * cs);
			if (on && Number.isNaN(from)) from = u;
			if ((!on || u + 2 > R) && !Number.isNaN(from)) {
				const n = Math.max(1, Math.ceil((u - from) / longest));
				const shift = n > 1 ? (rnd(r * 3.1) - 0.5) * 0.5 : 0;
				const cut = (q: number) => (q <= 0 ? from : q >= n ? u : lerp(from, u, (q + shift) / n));
				for (let k = 0; k < n; k++) {
					const at = (q: number, lap: number): P2 => { const uu = cut(q) + (q <= 0 || q >= n ? (rnd(r * 5.3 + k + q) - 0.5) * 2.4 : lap); return [w / 2 + uu * cs - v * sn, h / 2 + uu * sn + v * cs]; };
					const [p, q] = [at(k, -5), at(k + 1, 5)];
					out.push({ a: p, b: q, x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, seed: r * 13 + k, split: n > 1 });
				}
				from = NaN;
			}
		}
	}
	if (fills.size > 240) fills.clear();
	fills.set(id, out);
	return out;
}
/**
 * Lays a fill on the cloth. `when` says which stitches are there yet, by their place: `(s) => s.y > edge` grows it upwards, a distance or an angle grows it
 * round. `sun` can differ for each, so that light passes over the piece. `move` puts the whole fill elsewhere: [x, y, scale].
 */
export function lay(g: Pen, sewn: Sewn[], o: { w?: number; colour: string | ((s: Sewn) => string); when?: (s: Sewn) => boolean; sun?: number | ((s: Sewn) => number); high?: number; pale?: number; move?: [x: number, y: number, k?: number] }): void {
	const { w = 6.6, when, sun = SUN, high = 0.8, pale, move } = o;
	if (move) { g.save(); g.translate(move[0], move[1]); g.scale(move[2] ?? 1, move[2] ?? 1); }
	for (const s of sewn) if (!when || when(s)) stitch(g, s.a, s.b, w, typeof o.colour === 'string' ? o.colour : o.colour(s), { sun: typeof sun === 'number' ? sun : sun(s), seed: s.seed, high: s.split ? high * 0.15 : high, pale });
	if (move) g.restore();
}

// ---------------------------------------------------------------- cross-stitch on the weave, for small words
const FONT: Record<string, string> = { A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01111100001000010000100001000001111', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101110', H: '10001100011000111111100011000110001', I: '11111001000010000100001000010011111', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011101110001', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', 0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100', '.': '00000000000000000000000000000000100', '!': '00100001000010000100001000000000100', '?': '01110100010000100010001000000000100' };
/** How wide a line of cross-stitch is, for crosses of `cell` px. */
export const crossWide = (text: string, cell = 12): number => (text.length * 6 - 1) * cell;
/** The middles of the crosses of a line, centred on x with its top at y, in the order a hand makes them: letter by letter, column by column. */
export const crosses = (text: string, x: number, y: number, cell = 12): P2[] => [...text.toUpperCase()].flatMap((ch, i) => (FONT[ch] ? Array.from({ length: 35 }, (_, n) => [n % 5, Math.floor(n / 5)]).filter(([c, r]) => FONT[ch][r * 5 + c] === '1').sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(([c, r]): P2 => [x - crossWide(text, cell) / 2 + (i * 6 + c) * cell, y + r * cell]) : []));
/** Small words in cross-stitch: `drawn` (0 to 1) of the crosses are there. Seven crosses high; put a `Said` over it, so the checks can read it. */
export function crossStitch(g: Pen, text: string, x: number, y: number, o: StitchLook & { cell?: number; colour: string; drawn?: number }): void {
	const { cell = 12, drawn = 1 } = o;
	const all = crosses(text, x, y, cell);
	const m = cell * 0.5 - 0.6;
	all.slice(0, Math.round(all.length * clamp(drawn))).forEach(([px, py], i) => { stitch(g, [px - m, py + m], [px + m, py - m], cell / 3, o.colour, { high: 0.6, pale: 0.2, ...o, seed: i }); stitch(g, [px - m, py - m], [px + m, py + m], cell / 3, o.colour, { high: 0.8, pale: 0.2, ...o, seed: i + 0.5 }); });
}

// ---------------------------------------------------------------- things
/** The needle: steel, `l` px long, with the thread in its eye. (x, y) is its point, `turn` the way it points, in radians; `shadow` is darker on cloth than on paper. Returns where its eye is. */
export function needle(g: Pen, x: number, y: number, turn = 0, l = 190, shadow = 0.4): P2 {
	const k = (l / 190) ** 0.8 * 5; // a longer needle is thicker, but not as much
	const body = (dy: number) => { g.beginPath(); g.moveTo(0, dy); g.quadraticCurveTo(-l * 0.3, -k * 1.1 + dy, -l, -k + dy); g.quadraticCurveTo(-l - k * 1.8, dy, -l, k + dy); g.quadraticCurveTo(-l * 0.3, k * 1.1 + dy, 0, dy); g.closePath(); };
	g.save();
	g.translate(x + k * 0.9, y + k * 2); // its shadow falls away from the window, however it is turned
	g.rotate(turn);
	g.fillStyle = `rgb(0 0 0 / ${shadow})`; body(0); g.fill();
	g.restore();
	g.save();
	g.translate(x, y);
	g.rotate(turn);
	const lit = Math.cos(turn) < 0 ? -1 : 1; // lit from above, whichever way it points
	const s = g.createLinearGradient(0, -k * 1.2 * lit, 0, k * 1.2 * lit);
	[[0, '#F6F8FB'], [0.3, '#FFFFFF'], [0.5, '#8A93A3'], [0.75, '#3E4552'], [1, '#A7B0BF']].forEach(([a, c]) => s.addColorStop(a as number, c as string));
	g.fillStyle = s; body(0); g.fill();
	g.fillStyle = '#14161D'; g.beginPath(); g.ellipse(-l + k * 3.4, 0, k * 2.4, k * 0.38, 0, 0, 7); g.fill();
	g.restore();
	return [x - Math.cos(turn) * (l - k * 3.4), y - Math.sin(turn) * (l - k * 3.4)];
}
/** A button, `r` px, sewn on with a cross of `thread`: a raised rim, a dish, four holes. `high` lifts it off the cloth, for one that is being put down. */
export function button(g: Pen, x: number, y: number, r: number, colour: string, o: { thread?: string; holes?: 0 | 2 | 4; high?: number; turn?: number; sun?: number } = {}): void {
	const { thread, holes = 4, high = 1, turn = 0, sun = SUN } = o;
	const c = rgb(colour);
	const [lx, ly] = [Math.cos(sun), Math.sin(sun)];
	const disc = (px: number, py: number, pr: number, fill: string | CanvasGradient) => { g.fillStyle = fill; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill(); };
	const lit = (pr: number, a: number, b: number) => { const s = g.createLinearGradient(x + lx * pr, y + ly * pr, x - lx * pr, y - ly * pr); s.addColorStop(0, css(mix(c, WHITE, Math.max(0, a)))); s.addColorStop(0.45, css(c)); s.addColorStop(1, css(mix(c, BLACK, b))); return s; };
	g.save();
	g.filter = `blur(${(r * 0.05 * (0.6 + high)).toFixed(1)}px)`;
	disc(x - lx * r * 0.09 * high, y - ly * r * 0.11 * high, r * 1.01, 'rgb(0 0 0 / .5)');
	g.filter = 'none';
	disc(x, y, r, lit(r, 0.55, 0.45));
	disc(x, y, r * 0.95, lit(r, 0.25, 0.2));
	disc(x, y, r * 0.76, lit(r * -0.76, 0.3, 0.3)); // the dish: lit on the far side
	disc(x, y, r * 0.71, lit(r * 0.7, 0.1, 0.06));
	// light on the rim
	g.strokeStyle = css(WHITE, 0.75);
	g.lineWidth = r * 0.045;
	g.lineCap = 'round';
	const a = Math.atan2(ly, lx);
	g.beginPath(); g.arc(x, y, r * 0.87, a - 0.55, a + 0.4); g.stroke();
	const at = Array.from({ length: holes }, (_, i): P2 => { const q = turn + (holes === 4 ? Math.PI / 4 : 0) + (i / holes) * 2 * Math.PI; return [x + Math.cos(q) * r * 0.25, y + Math.sin(q) * r * 0.25]; });
	for (const [hx, hy] of at) { disc(hx - lx * r * 0.015, hy - ly * r * 0.015, r * 0.088, css(mix(c, WHITE, 0.5), 0.8)); disc(hx, hy, r * 0.08, css(mix(c, BLACK, 0.82))); }
	g.restore();
	if (thread) for (const [i, j] of holes === 4 ? [[0, 2], [1, 3]] : holes === 2 ? [[0, 1]] : []) stitch(g, at[i], at[j], Math.max(2.5, r * 0.11), thread, { sun, high: 0.7 });
}
