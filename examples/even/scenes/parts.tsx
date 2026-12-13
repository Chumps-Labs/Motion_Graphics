// What the Even scenes share: colours, the receipt, the friends, the phone and the pie.
import type { CSSProperties, ReactNode } from 'react';
import { Product, Scenery, Text, type Brand, type Frame, type LayerLook, type Screen } from 'mgs';

export const VIOLET = '#6B4EFF', LIME = '#C8F560', INK = '#17132B', LIGHT = '#F5F3FF', SOFT = '#6E6893';

// ---------------------------------------------------------------- layouts
const WIDE = {
	title: { x: 110, y: 300, w: 760, size: 150 },
	receipt: { x: 960, y: 60, w: 640, font: 36, lh: 60 },
	faces: [[770, 250], [1750, 250], [770, 800], [1750, 800]] as [number, number][],
	face: 150,
	phone: { x: 1180, y: 96, w: 440 },
	pie: { x: 1290, y: 560, r: 330 },
};
const TALL: typeof WIDE = {
	title: { x: 64, y: 290, w: 900, size: 116 },
	receipt: { x: 180, y: 500, w: 720, font: 38, lh: 62 },
	faces: [[150, 1260], [150, 1420], [150, 1580], [150, 1740]],
	face: 132,
	phone: { x: 230, y: 560, w: 620 },
	pie: { x: 540, y: 880, r: 250 },
};
export const lay = (f: Frame) => (f.format === '16:9' ? WIDE : TALL);

// ---------------------------------------------------------------- the receipt
export const ITEMS: [string, string][] = [['2 x Ramen', '$34.00'], ['Gyoza', '$9.50'], ['Edamame', '$6.00'], ['4 x Lemonade', '$18.00'], ['Mochi', '$11.00'], ['Tax and tip', '$7.90']];
/** Lines of the paper: a header, the items, a rule and the total. */
export const LINES = ITEMS.length + 3;
/** Thermal paper with a torn edge. `lines` says how many have printed (it may be a fraction); `total` makes the total land. */
export function Receipt({ x, y, w, font, lh, lines = LINES, total = 1, scale = 1, seen = false, style }: { x: number; y: number; w: number; font: number; lh: number; lines?: number; total?: number; scale?: number; /** the viewer has read it before */ seen?: boolean; style?: CSSProperties }) {
	const pad = font * 1.1;
	const height = pad + Math.min(lines, LINES) * lh + pad * 0.6;
	const row = (i: number, body: ReactNode) => (i < lines ? <div key={i} style={{ position: 'absolute', left: pad, right: pad, top: pad + i * lh, height: lh, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>{body}</div> : null);
	return (
		<div style={{ position: 'absolute', left: x, top: y, width: w, height, transformOrigin: '50% 0', transform: `scale(${scale})`, ...style }}>
			<div style={{ position: 'absolute', inset: 0, background: '#FFFFFF', boxShadow: '0 30px 60px -24px rgb(0 0 0 / .5)', clipPath: torn(w, height, font * 0.5) }} />
			<Scenery style={{ position: 'absolute', inset: 0, fontFamily: '"JetBrains Mono"', fontSize: font, color: '#4A4466' }}>
				{row(0, <span style={{ width: '100%', textAlign: 'center', letterSpacing: '0.12em', color: INK, fontWeight: 700 }}>KUMO NOODLE BAR</span>)}
				{ITEMS.map(([a, b], i) => row(i + 1, <><span>{a}</span><span>{b}</span></>))}
				{row(ITEMS.length + 1, <span style={{ width: '100%', borderTop: `${font * 0.08}px dashed #CFC9EE` }} />)}
			</Scenery>
			{lines > LINES - 1 && (() => {
				const row = (
					<div data-text="Total $86.40" data-size={font * 1.25} style={{ position: 'absolute', left: pad, right: pad, top: pad + (LINES - 1) * lh - lh * 0.15, height: lh * 1.3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: '"JetBrains Mono"', fontWeight: 800, fontSize: font * 1.25, color: INK, transformOrigin: '100% 50%', transform: `scale(${1 + 0.12 * Math.sin(Math.min(1, total) * Math.PI)})` }}>
						<span>TOTAL</span><span>$86.40</span>
					</div>
				);
				return seen ? <Scenery>{row}</Scenery> : row;
			})()}
		</div>
	);
}
/** The bottom edge of the paper, torn in small teeth. */
function torn(w: number, h: number, tooth: number): string {
	const n = Math.max(2, Math.round(w / (tooth * 2)));
	const pts = ['0 0', `${w}px 0`, `${w}px ${h - tooth}px`];
	for (let i = n; i >= 0; i--) pts.push(`${(w * i) / n}px ${h - (i % 2 ? 0 : tooth)}px`);
	return `polygon(${pts.join(',')})`;
}

// ---------------------------------------------------------------- the friends
export const FRIENDS = [{ name: 'You', colour: LIME }, { name: 'Maya', colour: '#FFC9B8' }, { name: 'Jon', colour: '#B9E4FF' }, { name: 'Sam', colour: '#FFE58A' }];
/** A friend at the table: a coloured circle with an initial. The order follows the pie: top left, top right, bottom right, bottom left. */
export const SEAT = [1, 2, 3, 0]; // which friend sits at each quarter: You are bottom left, as in the logo
export const Face = ({ x, y, d, who, scale = 1 }: { x: number; y: number; d: number; who: number; scale?: number }) => (
	<div style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: '50%', background: FRIENDS[who].colour, display: 'grid', placeItems: 'center', boxShadow: '0 16px 30px -14px rgb(0 0 0 / .45)', transform: `scale(${scale})` }}>
		<Scenery><Text size={d * 0.46} color={INK} weight={700} track={0}>{FRIENDS[who].name[0]}</Text></Scenery>
	</div>
);

// ---------------------------------------------------------------- the phone
/** The real app in a phone, `w` wide. The screen is 390 by 844. */
export function Phone({ x, y, w, screen, brand, look, before, swap, style }: { x: number; y: number; w: number; screen: Screen; brand: Brand; look?: (r: string, i: number, old: boolean) => LayerLook | null; before?: Screen; swap?: (r: string) => number; style?: CSSProperties }) {
	const h = (w * 844) / 390;
	return (
		<div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: w * 0.13, overflow: 'hidden', background: LIGHT, boxShadow: `0 0 0 ${w * 0.03}px #0B0A14, 0 0 0 ${w * 0.036}px #3B3752, 0 ${w * 0.12}px ${w * 0.24}px -${w * 0.08}px rgb(0 0 0 / .55)`, ...style }}>
			<Product screen={screen} w={w} brand={brand} frame={false} look={look} before={before} swap={swap} />
			<div style={{ position: 'absolute', left: '35%', top: w * 0.03, width: '30%', height: w * 0.085, borderRadius: 99, background: '#0B0A14' }} />
		</div>
	);
}
/** A finger on glass. */
export const Touch = ({ x, y, d, press, on }: { x: number; y: number; d: number; press: number; on: number }) => (on > 0 ? <div style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: '50%', background: 'rgb(255 255 255 / .4)', border: `${d * 0.05}px solid rgb(255 255 255 / .92)`, boxShadow: '0 8px 22px rgb(0 0 0 / .3)', opacity: on, transform: `scale(${1 - press * 0.2})` }} /> : null);

// ---------------------------------------------------------------- the pie
/** Quarter i of a circle (0 top left, 1 top right, 2 bottom right, 3 bottom left), pushed `gap` px out from the middle. */
export function wedge(cx: number, cy: number, r: number, i: number, gap = 0): string {
	const [sx, sy] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i];
	const [x, y] = [cx + (sx * gap) / Math.SQRT2, cy + (sy * gap) / Math.SQRT2];
	const a = [Math.PI, 1.5 * Math.PI, 0, 0.5 * Math.PI][i];
	const [x1, y1, x2, y2] = [x + r * Math.cos(a), y + r * Math.sin(a), x + r * Math.cos(a + Math.PI / 2), y + r * Math.sin(a + Math.PI / 2)];
	return `M${x} ${y}L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z`;
}
/** The middle of quarter i's arc, for labels and faces: `k` times the radius out. */
export const around = (cx: number, cy: number, r: number, i: number, k: number) => { const [sx, sy] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i]; return [cx + (sx * r * k) / Math.SQRT2, cy + (sy * r * k) / Math.SQRT2] as [number, number]; };
