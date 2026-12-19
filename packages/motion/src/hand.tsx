// Drawn by hand: lines that waver, swell and end as a pen's do, redrawn a few times a second as drawn animation is, handwriting, and a
// stick figure that can act. For films in ink, marker, pencil, chalk or brush. What makes a line look drawn: it is never quite straight, it
// is thicker where the hand slows, corners overshoot, and no two drawings of it are the same. Give these `held(t)` time (12 a second).
import { Fragment, useId, type CSSProperties, type ReactNode } from 'react';
import { bones, type P2, type Pose } from './actor.ts';
import { held } from './moves.ts';
import { clamp, lerp } from './time.ts';

export type Tool = 'pen' | 'marker' | 'pencil' | 'chalk' | 'brush';

/** Smooth noise, -1 to 1, along s. */
function waver(s: number, seed: number): number {
	const i = Math.floor(s);
	const p = s - i;
	const r = (n: number) => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
	const q = p * p * (3 - 2 * p);
	return r(i) + (r(i + 1) - r(i)) * q;
}

// ---------------------------------------------------------------- paths
let ruler: SVGPathElement | undefined;
const walked = new Map<string, P2[]>();
/** An SVG path as points about `step` px apart. */
export function walk(d: string, step = 7): P2[] {
	const key = `${step}|${d}`;
	let pts = walked.get(key);
	if (!pts) {
		ruler ??= document.createElementNS('http://www.w3.org/2000/svg', 'path');
		ruler.setAttribute('d', d);
		const len = ruler.getTotalLength();
		const n = Math.max(2, Math.ceil(len / step));
		pts = Array.from({ length: n + 1 }, (_, i) => { const p = ruler!.getPointAtLength((len * i) / n); return [p.x, p.y] as P2; });
		if (walked.size > 4000) walked.clear();
		walked.set(key, pts);
	}
	return pts;
}
/** A smooth curve through points, as the points a pen would pass. */
export function curve(through: P2[], step = 7, closed = false): P2[] {
	const n = through.length;
	if (n < 3 && !closed) { const [a, b] = through; const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: k + 1 }, (_, i) => [lerp(a[0], b[0], i / k), lerp(a[1], b[1], i / k)]); }
	const at = (i: number) => (closed ? through[((i % n) + n) % n] : through[Math.max(0, Math.min(n - 1, i))]);
	const out: P2[] = [];
	for (let i = 0; i < (closed ? n : n - 1); i++) {
		const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
		const k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
		for (let j = 0; j < k; j++) {
			const p = j / k;
			const f = (m: 0 | 1) => 0.5 * (2 * b[m] + (c[m] - a[m]) * p + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * p * p + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * p ** 3);
			out.push([f(0), f(1)]);
		}
	}
	out.push(closed ? out[0] : through[n - 1]);
	return out;
}
/** Corners drawn one side at a time, each a little past the corner, as a hand draws a box. */
export const box = (x: number, y: number, w: number, h: number, over = 5): P2[][] => [[[x - over, y], [x + w + over * 0.6, y]], [[x + w, y - over * 0.7], [x + w, y + h + over]], [[x + w + over, y + h], [x - over * 0.5, y + h]], [[x, y + h + over * 0.6], [x, y - over]]];
export const circle = (x: number, y: number, r: number, ry = r, from = -2.2): P2[] => Array.from({ length: 15 }, (_, i) => { const a = from + (i / 14) * 6.75; const k = 1 + (i / 14 - 0.5) * 0.035; return [x + Math.cos(a) * r * k, y + Math.sin(a) * ry * k]; });

// ---------------------------------------------------------------- one line
export interface Ink {
	/** px */
	width?: number; color?: string; tool?: Tool;
	/** how far the line strays, px, and how many times a second it is drawn anew (0: a still drawing) */
	wobble?: number; boil?: number;
	seed?: number;
}
export interface StrokeProps extends Ink {
	t: number;
	/** an SVG path, or the points to pass through (smoothed unless `straight`) */
	d?: string; pts?: P2[]; straight?: boolean; closed?: boolean;
	/** how much of it is drawn, 0 to 1 */
	drawn?: number;
	opacity?: number;
}
const TOOLS: Record<Tool, { width: number; ends: number; press: number; wobble: number; rough: 0 | 1 | 2 }> = {
	pen: { width: 6, ends: 0.45, press: 0.2, wobble: 1.6, rough: 0 },
	marker: { width: 14, ends: 0.92, press: 0.07, wobble: 1.8, rough: 0 },
	pencil: { width: 5, ends: 0.35, press: 0.32, wobble: 1.5, rough: 1 },
	chalk: { width: 12, ends: 0.7, press: 0.22, wobble: 2.2, rough: 2 },
	brush: { width: 18, ends: 0.1, press: 0.55, wobble: 2.4, rough: 0 },
};
const n2 = (v: number) => Math.round(v * 10) / 10;
/** The points of a line as drawn this time, with the half width of the pen at each. */
function drawnLine(pts: P2[], o: Required<Pick<Ink, 'width' | 'wobble' | 'boil' | 'seed'>> & { tool: Tool; t: number; drawn: number }): [x: number, y: number, r: number][] {
	const m = TOOLS[o.tool];
	const frame = o.boil ? Math.floor(o.t * o.boil + 1e-6) : 0;
	const at: number[] = [0];
	for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
	const len = at.at(-1)! || 1;
	const end = len * clamp(o.drawn);
	const out: [number, number, number][] = [];
	const put = (x: number, y: number, s: number, dx: number, dy: number) => {
		const l = Math.hypot(dx, dy) || 1;
		const calm = Math.min(1, s / 26, (len - s) / 26 + 0.25); // a pen starts where it is put down
		const off = (0.62 * waver(s / 74, o.seed) + 0.38 * waver(s / 41, o.seed + 17 + frame * 7.3)) * o.wobble * (0.35 + 0.65 * calm);
		const tip = Math.min(1, (s + o.width * 0.35) / (o.width * 1.6), (end - s + o.width * 0.35) / (o.width * 1.6));
		const r = (o.width / 2) * (m.ends + (1 - m.ends) * clamp(tip)) * (1 + m.press * waver(s / 96, o.seed + 5 + frame * 3.1) + m.press * 0.35 * waver(s / 23, o.seed + 9 + frame));
		out.push([x - (dy / l) * off, y + (dx / l) * off, Math.max(0.3, r)]);
	};
	for (let i = 0; i < pts.length; i++) {
		if (at[i] > end) { const p = (end - at[i - 1]) / (at[i] - at[i - 1] || 1); put(lerp(pts[i - 1][0], pts[i][0], p), lerp(pts[i - 1][1], pts[i][1], p), end, pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); break; }
		const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
		put(pts[i][0], pts[i][1], at[i], b[0] - a[0], b[1] - a[1]);
	}
	return out;
}
/** A line of changing width as one outline. */
function outline(l: [number, number, number][]): string {
	const [left, right]: [string[], string[]] = [[], []];
	for (let i = 0; i < l.length; i++) {
		const [a, b] = [l[Math.max(0, i - 1)], l[Math.min(l.length - 1, i + 1)]];
		const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
		const k = Math.hypot(dx, dy) || 1;
		const [x, y, r] = l[i];
		left.push(`${n2(x - (dy / k) * r)} ${n2(y + (dx / k) * r)}`);
		right.unshift(`${n2(x + (dy / k) * r)} ${n2(y - (dx / k) * r)}`);
	}
	const cap = ([x, y, r]: [number, number, number]) => `M${n2(x - r)} ${n2(y)}a${n2(r)} ${n2(r)} 0 1 0 ${n2(r * 2)} 0a${n2(r)} ${n2(r)} 0 1 0 ${n2(-r * 2)} 0`;
	return `M${left.join('L')}L${right.join('L')}Z${cap(l[0])}${cap(l.at(-1)!)}`;
}

/** The tooth of paper showing through pencil and chalk. One per sketch. */
const Tooth = ({ id, rough, seed }: { id: string; rough: 1 | 2; seed: number }) => (
	<filter id={id} x="-5%" y="-5%" width="110%" height="110%">
		<feTurbulence type="fractalNoise" baseFrequency={rough === 1 ? 0.85 : 0.5} numOctaves={2} seed={seed} result="n" />
		<feColorMatrix in="n" type="matrix" values={rough === 1 ? '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.6' : '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -11 6.2'} result="m" />
		<feComposite in="SourceGraphic" in2="m" operator="in" />
	</filter>
);

/** A drawing: put `Stroke`, `Wash`, `Hatch` and `Figure` inside. It is as big as the frame, in frame pixels. */
export function Sketch({ w, h, children, style }: { w: number; h: number; children: ReactNode; style?: CSSProperties }) {
	return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', ...style }}>{children}</svg>;
}

/** One line, as a hand draws it. Inside a `Sketch`. */
export function Stroke({ t, d, pts, straight, closed, drawn = 1, opacity, tool = 'pen', width = TOOLS[tool].width, color = '#16161A', wobble = TOOLS[tool].wobble, boil = 12, seed = 1 }: StrokeProps) {
	const id = useId().replace(/[^a-z0-9]/gi, '');
	if (drawn <= 0.001) return null;
	const line = d ? walk(d) : straight ? pts!.flatMap((p, i) => (i ? curve([pts![i - 1], p]).slice(1) : [p])) : curve(pts!, 7, closed);
	const shape = outline(drawnLine(line, { width, wobble, boil, seed, tool, t, drawn }));
	const { rough } = TOOLS[tool];
	return <g opacity={opacity}>{rough > 0 && <Tooth id={`t${id}`} rough={rough as 1 | 2} seed={(seed + Math.floor(t * boil)) % 97} />}<path data-m="" d={shape} fill={color} filter={rough ? `url(#t${id})` : undefined} /></g>;
}

/** A patch of colour put down before the line, so it never quite fits it: `off` px astray. Give it the same path as the line round it. */
export function Wash({ t, d, pts, color, off = 5, wobble = 4, boil = 4, seed = 1, opacity }: { t: number; d?: string; pts?: P2[]; color: string; off?: number; wobble?: number; boil?: number; seed?: number; opacity?: number }) {
	const line = d ? walk(d, 12) : curve(pts!, 12, true);
	const f = boil ? Math.floor(t * boil + 1e-6) : 0;
	const p = line.map(([x, y], i) => `${n2(x + off + waver(i / 5, seed + f) * wobble)} ${n2(y + off * 0.6 + waver(i / 5, seed + 40 + f) * wobble)}`);
	return <path d={`M${p.join('L')}Z`} fill={color} opacity={opacity} />;
}

/** Shading: lines across a shape, laid on in one back-and-forth. `drawn` fills it in. */
export function Hatch({ t, d, gap = 16, angle = -55, drawn = 1, ...ink }: Ink & { t: number; d: string; gap?: number; angle?: number; drawn?: number }) {
	const id = useId().replace(/[^a-z0-9]/gi, '');
	const pts = walk(d, 14);
	const a = (angle * Math.PI) / 180;
	const [c, s] = [Math.cos(a), Math.sin(a)];
	const uv = pts.map(([x, y]) => [x * c + y * s, -x * s + y * c]);
	const [v0, v1, u0, u1] = [Math.min(...uv.map((p) => p[1])), Math.max(...uv.map((p) => p[1])), Math.min(...uv.map((p) => p[0])), Math.max(...uv.map((p) => p[0]))];
	const zig: P2[] = [];
	for (let v = v0 + gap * 0.4, i = 0; v < v1; v += gap, i++) for (const u of i % 2 ? [u1, u0] : [u0, u1]) zig.push([u * c - v * s, u * s + v * c]);
	return <g><clipPath id={`h${id}`}><path d={d} /></clipPath><g clipPath={`url(#h${id})`}><Stroke {...ink} t={t} pts={zig} straight drawn={drawn} /></g></g>;
}

// ---------------------------------------------------------------- writing
export interface Writing { text: string; /** when the pen touches down */ at: number; /** letters a second */ cps?: number }
/** How far through its text the pen is, in letters. It slows at each letter's end and lifts between words. */
export const written = (w: Writing, t: number): number => clamp((t - w.at) * (w.cps ?? 15), 0, w.text.length);
export const writtenBy = (w: Writing): number => w.at + w.text.length / (w.cps ?? 15);
/** The pen's way along a text, in frame widths, for `rub`: it scratches where there is a letter and is silent where there is a space. `wide` is the text's width on screen over the frame's. */
export const penAlong = (w: Writing, wide: number) => (t: number): number => {
	const n = written(w, t);
	const whole = Math.floor(n);
	const marks = [...w.text.slice(0, whole)].filter((c) => c !== ' ').length;
	const p = n - whole;
	return ((marks + (w.text[whole] && w.text[whole] !== ' ' ? p - Math.sin(2 * Math.PI * p) / (2 * Math.PI) * 0.8 : 0)) * wide * 3.2) / Math.max(1, w.text.length);
};
/** Handwriting: the letters come in the order and at the speed a hand writes them, and breathe a little after. */
export function Write({ t, text, at, cps, x, y, size, color = '#16161A', font = 'Shantell Sans', weight = 520, align = 'left', boil = 6, style }: Writing & { t: number; x: number; y: number; size: number; color?: string; font?: 'Shantell Sans' | 'Caveat'; weight?: number; align?: 'left' | 'center' | 'right'; boil?: number; style?: CSSProperties }) {
	const n = written({ text, at, cps }, t);
	if (n <= 0) return null;
	const f = boil ? Math.floor(t * boil + 1e-6) : 0;
	return (
		<div data-text={text} data-size={size} style={{ position: 'absolute', left: x, top: y, transform: align === 'center' ? 'translateX(-50%)' : align === 'right' ? 'translateX(-100%)' : undefined, fontFamily: `"${font}"`, fontWeight: weight, fontSize: size, lineHeight: 1.12, whiteSpace: 'pre', color, ...style }}>
			{[...text].map((ch, i) => {
				const p = clamp(n - i);
				const [a, b] = [waver(i * 1.7, 3), waver(i * 2.3, 11 + f)];
				return <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', opacity: p > 0 ? 1 : 0, clipPath: p < 1 ? `inset(-20% ${((1 - p) * 100).toFixed(0)}% -20% -20%)` : undefined, fontVariationSettings: font === 'Shantell Sans' ? `'BNCE' ${(a * 14 + b * 7).toFixed(1)}, 'INFM' ${(50 + 40 * a).toFixed(0)}` : undefined, transform: `rotate(${(a * 1.6 + b * 0.5).toFixed(2)}deg)` }}>{ch}</span>;
			})}
		</div>
	);
}

// ---------------------------------------------------------------- a figure in ink
export type Hair = 'none' | 'tuft' | 'bob' | 'bun' | 'curls' | 'cap' | 'long';
export interface FigureProps extends Ink {
	t: number;
	/** where it stands (the ground between its feet), and how tall it is, px */
	x: number; y: number; h: number;
	pose: Pose;
	/** 1 faces right, -1 left */
	face?: 1 | -1;
	hair?: Hair;
	/** a simple top in this colour; none is a true stick figure */
	top?: string;
	/** what its head is filled with: the ground's colour */
	paper?: string;
	/** something held: drawn at the right hand, in frame pixels around (0, 0) */
	holds?: ReactNode;
	/** how much of it is drawn, 0 to 1: every line grows, or comes undone, at once */
	drawn?: number;
}
/** A stick figure: a head, a line for a body, four lines for limbs, and a face that says enough. Inside a `Sketch`. */
export function Figure({ t, x, y, h, pose: p, face = 1, hair = 'tuft', top, paper = '#FFFFFF', holds, width = h * 0.028, color = '#16161A', tool = 'pen', wobble = h * 0.005, boil = 12, seed = 1, drawn = 1 }: FigureProps) {
	if (drawn <= 0.001) return null;
	const sq = p.squash;
	const wide = 1 + (1 - sq) * 0.6;
	const px = ([a, b]: P2): P2 => [x + a * h * face * wide, y - b * h * sq];
	const { head, r: R, chest, spine, turn: turned, armL: aL, armR: aR, legL: lL, legR: lR } = bones(p);
	const ink = { t, width, color, tool, wobble, boil, drawn };
	const line = (pts: P2[], k: number, w = 1) => <Stroke {...ink} width={width * w} seed={seed + k} pts={pts.map(px)} />;
	const shoe = ([, , e]: P2[], k: number) => line([[e[0] - 0.012, e[1] + 0.006], [e[0] + 0.05, e[1] + 0.004]], k, 1.25);
	const [hx, hy] = px(head);
	const r = R * h;
	const turn = turned * face;
	const on = (a: number, b: number): P2 => [hx + (a * Math.cos(turn) - b * Math.sin(turn)) * r * wide, hy + (a * Math.sin(turn) + b * Math.cos(turn)) * r * sq];
	const eyes = [0.17 + p.look[0] * 0.17, 0.02 - p.look[1] * 0.2];
	const face3 = (a: number, b: number) => on(a * face, b);
	const shirt = top && [[chest[0] - 0.058, chest[1] - 0.005], [chest[0] + 0.058, chest[1] - 0.005], [p.hip[0] + 0.062, p.hip[1] - 0.015], [p.hip[0] - 0.062, p.hip[1] - 0.015]] as P2[] | undefined;
	return (
		<g>
			{line(aL, 1)}
			{line(lL, 2)}{shoe(lL, 3)}
			{shirt && <><path d={`M${shirt.map((q) => px(q).map(n2).join(' ')).join('L')}Z`} fill={top} />{line([...shirt, shirt[0]], 4, 0.8)}</>}
			{!shirt && line([p.hip, spine, chest], 4, 1.08)}
			{line(lR, 5)}{shoe(lR, 6)}
			{(hair === 'long' || hair === 'bob') && <path d={`M${curve([face3(-0.95, -0.45), face3(-1.22, 0.2), face3(hair === 'long' ? -1.25 : -1.1, hair === 'long' ? 1.35 : 0.85), face3(-0.35, hair === 'long' ? 1.3 : 0.8), face3(0.1, -0.2)], 8, true).map((q) => q.map(n2).join(' ')).join('L')}Z`} fill={color} />}
			{drawn > 0.95 && <ellipse cx={hx} cy={hy} rx={r * wide} ry={r * sq} fill={paper} />}
			<Stroke {...ink} seed={seed + 7} pts={circle(hx, hy, r * wide, r * sq, -2.4 + turn)} />
			{hair === 'tuft' && [[-0.25, -1.3, 0.35], [0.02, -1.42, 0.1], [0.3, -1.3, -0.2]].map(([a, b, c], k) => <Stroke key={k} {...ink} width={width * 0.8} seed={seed + 20 + k} pts={[face3(c * -0.2, -0.95), face3(a, b)]} />)}
			{(hair === 'bob' || hair === 'long') && <path d={`M${curve([face3(-0.98, 0.1), face3(-0.85, -0.65), face3(0, -1.08), face3(0.85, -0.65), face3(0.98, -0.12), face3(0.25, -0.5)], 8, true).map((q) => q.map(n2).join(' ')).join('L')}Z`} fill={color} />}
			{hair === 'bun' && <><circle cx={face3(-0.45, -1.2)[0]} cy={face3(-0.45, -1.2)[1]} r={r * 0.36} fill={color} /><path d={`M${curve([face3(-0.99, 0), face3(-0.8, -0.7), face3(0, -1.06), face3(0.8, -0.66), face3(0.4, -0.72)], 8, true).map((q) => q.map(n2).join(' ')).join('L')}Z`} fill={color} /></>}
			{hair === 'curls' && Array.from({ length: 9 }, (_, k) => { const a = -2.95 + k * 0.335; const q = face3(Math.cos(a) * 0.98, Math.sin(a) * 1.0); return <circle key={k} cx={q[0]} cy={q[1]} r={r * (0.3 + 0.05 * waver(k, seed))} fill={color} />; })}
			{hair === 'cap' && <><path d={`M${curve([face3(-1.02, -0.22), face3(-0.82, -0.85), face3(0, -1.14), face3(0.82, -0.85), face3(1.02, -0.26)], 8).map((q) => q.map(n2).join(' ')).join('L')}Z`} fill={color} /><Stroke {...ink} width={width * 1.5} seed={seed + 31} pts={[face3(0.2, -0.27), face3(1.55, -0.2)]} /></>}
			{[-0.27, 0.27].map((k, i) => { const c = face3(eyes[0] + k, eyes[1]); return p.lids > 0.6 ? <Stroke key={i} {...ink} width={width * 0.65} seed={seed + 40 + i} pts={[face3(eyes[0] + k - 0.12, eyes[1]), face3(eyes[0] + k + 0.12, eyes[1])]} /> : <ellipse key={i} cx={c[0]} cy={c[1]} rx={r * 0.085 * drawn} ry={r * 0.125 * (1 - p.lids * 0.8) * drawn} fill={color} />; })}
			{Math.abs(p.brow) > 0.05 && [-0.27, 0.27].map((k, i) => <Stroke key={i} {...ink} width={width * 0.6} seed={seed + 50 + i} pts={[face3(eyes[0] + k - 0.13, eyes[1] - 0.3 - 0.12 * p.brow + (i ? 1 : -1) * Math.min(0, p.brow) * 0.1), face3(eyes[0] + k + 0.13, eyes[1] - 0.3 - 0.12 * p.brow - (i ? 1 : -1) * Math.min(0, p.brow) * 0.1)]} />)}
			{p.mouth > 0.15 ? <ellipse cx={face3(eyes[0], eyes[1] + 0.5)[0]} cy={face3(eyes[0], eyes[1] + 0.5)[1]} rx={r * (0.12 + 0.07 * p.mouth)} ry={r * (0.06 + 0.17 * p.mouth)} fill={color} /> : <Stroke {...ink} width={width * 0.62} seed={seed + 60} pts={[face3(eyes[0] - 0.2, eyes[1] + 0.46 - 0.06 * p.mood), face3(eyes[0], eyes[1] + 0.46 + 0.1 * p.mood), face3(eyes[0] + 0.2, eyes[1] + 0.46 - 0.06 * p.mood)]} />}
			{holds && <g transform={`translate(${px(aR[2]).map(n2).join(' ')})`}>{holds}</g>}
			{line(aR, 8)}
		</g>
	);
}

/** Everything inside is drawn anew a few times a second, as if photographed drawing by drawing. Children get the stepped time. */
export const Twos = ({ t, fps = 12, children }: { t: number; fps?: number; children: (t: number) => ReactNode }) => <Fragment>{children(held(t, fps))}</Fragment>;
