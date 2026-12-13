// What the Tallyport scenes share: colours, layouts, the dominoes (a payment and its invoice), the clock, the logo's bars.
import type { CSSProperties } from 'react';
import { clamp, Product, type Brand, type Frame, type LayerLook, type Screen } from 'mgs';

// Yellow is a payment, blue an invoice, ink the old way, light the closed month.
export const TAPE = '#DCE1EF';
export const BLUE = '#1B34E8', YELLOW = '#FFC62E', GOLD = '#FFB81F', INK = '#0D1330', LIGHT = '#F2F4FB', SOFT = '#5A6385';

// ---------------------------------------------------------------- layouts
const WIDE = {
	title: { x: 110, y: 300, w: 760, size: 140 },
	window: { x: 300, y: 250, w: 1320 },
	clock: { x: 1340, y: 560, r: 330 },
	grid: { x: 990, y: 150, w: 820, h: 780 },
	/** the logo's 40-unit box: its left edge, the bars' bottom, and the size of a unit */
	stacks: { x0: 960, base: 940, u: 22 },
};
const TALL: typeof WIDE = {
	title: { x: 64, y: 290, w: 900, size: 116 },
	window: { x: 40, y: 640, w: 1000 },
	clock: { x: 540, y: 960, r: 300 },
	grid: { x: 80, y: 620, w: 920, h: 980 },
	stacks: { x0: 104, base: 1500, u: 21.8 },
};
export const lay = (f: Frame) => (f.format === '16:9' ? WIDE : TALL);
export const windowOf = (f: Frame) => { const w = lay(f).window; return { ...w, k: w.w / 1440 }; };
export const onPage = (f: Frame, x: number, y: number) => { const w = windowOf(f); return { x: w.x + x * w.k, y: w.y + y * w.k }; };

/** Where ask leaves the camera, looking at the list of payments: zip starts there. */
export const listView = (f: Frame) => ({ ...onPage(f, 639, 605), z: f.format === '16:9' ? 1.75 : 1.95 });

/** The time at which an easing reaches v: for sounds that follow a move. */
export function when(e: (p: number) => number, v: number): number {
	let [lo, hi] = [0, 1];
	for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (e(m) < v) lo = m; else hi = m; }
	return lo;
}

// ---------------------------------------------------------------- 214 payments
/** Which of the 214 have no match before the click: 82 of them, spread out. */
export const UNMATCHED = new Set(Array.from({ length: 214 }, (_, i) => i).sort((a, b) => ((a * 7919) % 214) - ((b * 7919) % 214)).slice(0, 82));
/** An invoice (blue) and its payment (yellow), side by side. `apart` pulls them away from each other. */
export const Domino = ({ x, y, w, h = w * 0.64, apart = 0, scale = 1, dim = 0 }: { x: number; y: number; w: number; h?: number; apart?: number; scale?: number; dim?: number }) => (
	<g transform={`translate(${x} ${y}) scale(${scale})`}>
		<rect x={-w / 2 - apart} y={-h / 2} width={w / 2 - 1} height={h} rx={Math.min(w, h) * 0.18} fill={BLUE} fillOpacity={1 - dim} stroke={BLUE} strokeWidth={dim * 2.5} />
		<rect x={1 + apart} y={-h / 2} width={w / 2 - 1} height={h} rx={Math.min(w, h) * 0.18} fill={YELLOW} />
	</g>
);

// ---------------------------------------------------------------- the zipper
/**
 * One pair of teeth on a zipper running down the line x: the invoice's tooth comes from the left, the payment's from the right,
 * a quarter-step lower. `lock` is 0 apart to 1 interlocked; `gap` how far apart they stand when open.
 */
export function Teeth({ x, y, step, w, lock, gap, o = 1 }: { x: number; y: number; step: number; w: number; lock: number; gap: number; o?: number }) {
	const h = step * 0.42;
	const l = clamp(lock);
	const blue = (x - gap / 2 - w) * (1 - l) + (x - w * 0.72) * l;
	const yellow = (x + gap / 2) * (1 - l) + (x - w * 0.28) * l;
	const tape = w * 0.6;
	return (
		<g opacity={o}>
			<rect x={blue - tape} y={y - step / 2} width={tape + w * 0.5} height={step + 0.5} fill={TAPE} />
			<rect x={yellow + w * 0.5} y={y - step / 2} width={tape + w * 0.5} height={step + 0.5} fill={TAPE} />
			<rect x={blue} y={y - step / 4 - h / 2} width={w} height={h} rx={h * 0.4} fill={BLUE} />
			<rect x={yellow} y={y + step / 4 - h / 2} width={w} height={h} rx={h * 0.4} fill={YELLOW} />
		</g>
	);
}
/** The zipper's slider, with its pull hanging below. */
export const Slider = ({ x, y, w, step, o = 1 }: { x: number; y: number; w: number; step: number; o?: number }) => (
	<g transform={`translate(${x} ${y})`} opacity={o}>
		<rect x={-w * 0.36} y={step * 0.2} width={w * 0.72} height={step * 1.9} rx={w * 0.2} fill={INK} />
		<circle cx={0} cy={step * 1.75} r={w * 0.13} fill={LIGHT} />
		<rect x={-w * 0.95} y={-step * 0.75} width={w * 1.9} height={step * 1.25} rx={step * 0.4} fill={INK} />
	</g>
);

// ---------------------------------------------------------------- the clock
/** A clock face. `turn` is in hours since twelve; `arc` fills the hours from twelve to the hand. */
export function Clock({ x, y, r, turn, color, hand, arc }: { x: number; y: number; r: number; turn: number; color: string; hand: string; arc?: string }) {
	const a = (turn / 12) * Math.PI * 2 - Math.PI / 2;
	const big = turn % 12 > 6 ? 1 : 0;
	return (
		<g>
			{arc && turn > 0.01 && <path d={`M${x} ${y}L${x} ${y - r * 0.8}A${r * 0.8} ${r * 0.8} 0 ${big} 1 ${x + Math.cos(a) * r * 0.8} ${y + Math.sin(a) * r * 0.8}Z`} fill={arc} />}
			<circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={r * 0.05} />
			{Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; const [c, s] = [Math.cos(t), Math.sin(t)]; const o = i % 3 ? 0.9 : 0.78; return <path key={i} d={`M${x + c * r * 0.84} ${y + s * r * 0.84}L${x + c * r * o} ${y + s * r * o}`} stroke={color} strokeWidth={r * (i % 3 ? 0.025 : 0.045)} strokeLinecap="round" />; })}
			<path d={`M${x} ${y}L${x + Math.cos(a) * r * 0.7} ${y + Math.sin(a) * r * 0.7}`} stroke={hand} strokeWidth={r * 0.07} strokeLinecap="round" />
			<circle cx={x} cy={y} r={r * 0.07} fill={hand} />
		</g>
	);
}

// ---------------------------------------------------------------- the logo
/** The logo's three bars in its 40-unit box: left edge, height, colour. */
export const BARS: [x: number, h: number, color: string][] = [[3, 15, BLUE], [15.5, 25, BLUE], [28, 34, GOLD]];
export const BAR_W = 9, BAR_BOTTOM = 37, BAR_R = 2.6;
/** How many pairs make each bar's stack in the stacks shot. */
export const BRICKS = [5, 9, 12];
export const PITCH = 34 / 12;

// ---------------------------------------------------------------- the window
export function Window({ f, screen, brand, look, y, style }: { f: Frame; screen: Screen; brand: Brand; look?: (r: string, i: number, old: boolean) => LayerLook | null; y?: number; style?: CSSProperties }) {
	const w = windowOf(f);
	return <Product screen={screen} w={w.w} brand={brand} look={look} style={{ left: w.x, top: y ?? w.y, ...style }} />;
}
