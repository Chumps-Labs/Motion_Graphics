// What the scenes share: the line, the clock and the commits.
import type { ReactNode } from 'react';
import { lerp, Scenery, Text, type Frame } from 'mgs';

export const RED = '#FF4D2E', GREEN = '#12B76A', INK = '#0C1512', PAPER = '#EEF3F0', MIST = '#8FA39A';

// ---------------------------------------------------------------- the line
export const LINE = { y: 936, w: 16 }; // where it rests under the clock

/** A path through points, with rounded corners. */
export function path(ps: [number, number][], r = 0): string {
	if (ps.length < 2) return '';
	let d = `M${ps[0][0].toFixed(2)} ${ps[0][1].toFixed(2)}`;
	for (let i = 1; i < ps.length - 1; i++) {
		const [[ax, ay], [bx, by], [cx, cy]] = [ps[i - 1], ps[i], ps[i + 1]];
		const [la, lc] = [Math.hypot(ax - bx, ay - by) || 1, Math.hypot(cx - bx, cy - by) || 1];
		const k = Math.min(r, la / 2, lc / 2);
		d += ` L${(bx + ((ax - bx) / la) * k).toFixed(2)} ${(by + ((ay - by) / la) * k).toFixed(2)} Q${bx.toFixed(2)} ${by.toFixed(2)} ${(bx + ((cx - bx) / lc) * k).toFixed(2)} ${(by + ((cy - by) / lc) * k).toFixed(2)}`;
	}
	const [x, y] = ps[ps.length - 1];
	return `${d} L${x.toFixed(2)} ${y.toFixed(2)}`;
}
export const Svg = ({ f, children }: { f: Frame; children: ReactNode }) => <svg width={f.w} height={f.h} viewBox={`0 0 ${f.w} ${f.h}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{children}</svg>;

// ---------------------------------------------------------------- the clock
export const CLOCK = { x: 118, y: 92, size: 560 };
/** 3:12 am. `turn` rolls the last digit on to the next minute. */
export function Clock({ color, minute = 2, turn = 0, dy = 0, seen = false }: { color: string; minute?: number; turn?: number; dy?: number; /** the viewer has read it before */ seen?: boolean }) {
	const { size } = CLOCK;
	const digit = { fontFamily: '"Instrument Sans"', fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: '-0.045em', fontVariantNumeric: 'tabular-nums', color, whiteSpace: 'pre' } as const;
	const face = (
		<div data-text={`3:1${minute + (turn > 0.5 ? 1 : 0)} am`} data-size={size * 0.3} style={{ position: 'absolute', left: CLOCK.x, top: CLOCK.y + dy, display: 'flex', alignItems: 'flex-end' }}>
			<div style={digit}>3:1</div>
			<div style={{ ...digit, height: size, overflow: 'hidden', position: 'relative', width: size * 0.6 }}>
				<div style={{ position: 'absolute', left: 0, top: 0, transform: `translateY(${-turn * 100}%)` }}>{minute}</div>
				<div style={{ position: 'absolute', left: 0, top: 0, transform: `translateY(${(1 - turn) * 100}%)` }}>{minute + 1}</div>
			</div>
			<div style={{ ...digit, fontSize: size * 0.3, letterSpacing: '-0.03em', marginBottom: size * 0.085, marginLeft: size * 0.02 }}>am</div>
		</div>
	);
	return seen ? <Scenery>{face}</Scenery> : face;
}

// ---------------------------------------------------------------- the alert
export const ALERT = { x: 118, y: 690, w: 1500, h: 262, r: 60 };
/** A phone alert, drawn large. `words` fades what's on it. */
export function Alert({ x, y, w, h, r, color = '#fff', words = 1, turn = 0, seen = false }: typeof ALERT & { color?: string; words?: number; turn?: number; seen?: boolean }) {
	const title = <Text size={118} color={INK} weight={660}>Checkout is failing</Text>;
	return (
		<div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: r, background: color, overflow: 'hidden', transform: `rotate(${turn}deg)` }}>
			{words > 0 && (
				<div style={{ position: 'absolute', left: 0, top: 0, width: ALERT.w, height: ALERT.h, opacity: words }}>
					<div style={{ position: 'absolute', left: 52, top: 52, width: 158, height: 158, borderRadius: 38, background: INK, display: 'grid', placeItems: 'center' }}><Scenery><Text size={120} color={RED} weight={700}>!</Text></Scenery></div>
					<div style={{ position: 'absolute', left: 256, top: 42 }}><Scenery><Text size={46} color="#5C6B64" weight={560}>On call, now</Text></Scenery></div>
					<div style={{ position: 'absolute', left: 254, top: 102 }}>{seen ? <Scenery>{title}</Scenery> : title}</div>
				</div>
			)}
		</div>
	);
}

// ---------------------------------------------------------------- the product
/** The window in the world, and how large one pixel of the page is there. */
export const WINDOW = { x: 160, y: 292, w: 1600, k: 1600 / 1440 };
export const onPage = (x: number, y: number) => ({ x: WINDOW.x + x * WINDOW.k, y: WINDOW.y + y * WINDOW.k });

// ---------------------------------------------------------------- the commits
/** Places n commits in a box along one line that snakes from row to row. */
export function snake(n: number, box: { x: number; y: number; w: number; h: number }, cols?: number): { at: [number, number][]; pitch: number } {
	let best = { cols: 1, pitch: 0 };
	for (let c = cols ?? 1; c <= (cols ?? n); c++) { const pitch = Math.min(box.w / c, box.h / Math.ceil(n / c)); if (pitch > best.pitch) best = { cols: c, pitch }; }
	const rows = Math.ceil(n / best.cols);
	const [px, py] = [best.cols > 1 ? box.w / best.cols : 0, box.h / rows];
	return {
		pitch: best.pitch,
		at: Array.from({ length: n }, (_, i) => { const r = Math.floor(i / best.cols); const k = i % best.cols; const c = r % 2 ? best.cols - 1 - k : k; return [box.x + (best.cols > 1 ? px * (c + 0.5) : 0), box.y + py * (r + 0.5)]; }),
	};
}
export const Ring = ({ x, y, r, w, color, inside }: { x: number; y: number; r: number; w: number; color: string; inside: string }) => (r > 0.2 ? <circle cx={x} cy={y} r={r} fill={inside} stroke={color} strokeWidth={w} /> : null);

/** A circle of colour that opens from, or closes into, a point. `p` 0 is the small circle, 1 covers the frame. */
export function Flood({ f, x, y, r = 0, p, color }: { f: Frame; x: number; y: number; r?: number; p: number; color: string }) {
	const far = Math.max(...[[0, 0], [f.w, 0], [0, f.h], [f.w, f.h]].map(([a, b]) => Math.hypot(a - x, b - y))) + 4;
	const R = lerp(r, far, p);
	return R <= 0 ? null : <div style={{ position: 'absolute', left: x - R, top: y - R, width: R * 2, height: R * 2, borderRadius: '50%', background: color }} />;
}
