// L A U N C H: six letters, one for each style. The same condensed capitals in all of them; only what they are made of changes, and so does how each one
// comes and how it goes. `k` is 0 not there to 1 standing; `gone` 0 to 1 takes it away again. Each stands on (x, y), `h` px tall.
import { clamp, ease, Hatch, lay, lerp, misprint, satin, Stroke, stroke, type P2 } from 'mgs';
import { Letters } from 'mgs/3d';
import { CLOTH, CREAM, LIME, type Pen } from './sew.tsx';
import { INK, RED } from './draw.tsx';
import { FUEL, Gloss } from './pour.tsx';
import { Steel } from './machine.tsx';

const FACE = '"Anton"';
let tall: number | undefined;
/** How tall a capital is against the size of the type. */
const CAP = () => { if (!tall) { const g = document.createElement('canvas').getContext('2d')!; g.font = `200px ${FACE}`; tall = g.measureText('H').actualBoundingBoxAscent / 200; } return tall; };
export interface GlyphProps { x: number; y: number; h: number; k: number; gone?: number }

/** Drawn: an outline in one go, then shaded. It comes undone as it came. */
export function InkL({ t, x, y, h, k, gone = 0 }: GlyphProps & { t: number }) {
	const p = k * (1 - gone);
	if (p <= 0.01) return null;
	const [a, b, s, f] = [x - 0.235 * h, x + 0.235 * h, 0.205 * h, 0.17 * h];
	const pts: P2[] = [[a, y - h], [a + s, y - h], [a + s, y - f], [b, y - f], [b, y], [a, y], [a, y - h]];
	const d = `M${pts.map((q) => q.join(' ')).join('L')}Z`;
	return <g><Hatch t={t} seed={41} d={d} color={INK} width={h * 0.026} gap={h * 0.038} angle={-52} drawn={clamp(p * 1.6 - 0.5)} /><Stroke t={t} seed={42} straight pts={pts} color={INK} width={h * 0.034} drawn={stroke(clamp(p * 1.5))} /></g>;
}
void RED;

/** Sewn: rows from the bottom up, unpicked from the top. */
export function sewA(g: Pen, { x, y, h, k, gone = 0 }: GlyphProps) {
	const size = h / CAP();
	const shape = (grow: number) => (q: Pen) => { q.font = `${size}px ${FACE}`; q.textAlign = 'center'; q.lineWidth = grow; if (grow) q.strokeText('A', x, y); else q.fillText('A', x, y); };
	const edge = y - h * 1.06 * k * (1 - gone) + 4;
	const there = (s: { y: number }) => s.y > edge;
	lay(g, satin(`big A edge ${x} ${y} ${h}`, shape(h * 0.07), { angle: 1.1, pitch: 5.2, longest: 34 }), { colour: LIME, w: 6.4, when: there });
	lay(g, satin(`big A ${x} ${y} ${h}`, shape(0), { angle: -0.14, pitch: 5.4 }), { colour: CLOTH, w: 6.6, pale: 0.12, high: 0.9, when: there });
	void CREAM;
}

/** Printed: it comes down with a slap, a hair out of register, and is lifted off with the sheet. */
export function printU(ink: 0 | 1 | 2, { x, y, h, k, gone = 0, sheet = 1 }: GlyphProps & { sheet?: number }) {
	if (k <= 0.01 || gone >= 1) return null;
	const size = h / CAP(), m = misprint(sheet, ink + 3, 1.3);
	const s = lerp(1.25, 1, ease.expo(k));
	const letter = (fill: string, dx = 0, dy = 0) => <text x={x + dx} y={y + dy - gone * 0} textAnchor="middle" fontFamily="Anton" fontSize={size} fill={fill}>U</text>;
	return <g transform={`translate(${x} ${y - h / 2}) scale(${s}) translate(${-x} ${-(y - h / 2)}) translate(0 ${-gone * h * 1.1})`} opacity={1}>{ink === 0 ? letter('#fff') : ink === 1 ? letter('#000', m[0] + 9, m[1] + 7) : letter('#000', 0, 0)}</g>;
}

// The last three stand in the Thing's own space, where its window is 10 wide: `at` is the middle of their foot, `high` how tall they are.
interface Solid { at: [number, number, number]; high: number; k: number; gone?: number }
const size = (high: number) => high / CAP();
/** Card: folded flat, it stands up; it lies down again. */
export const CardN = ({ at, high, k, gone = 0 }: Solid) => (k <= 0.01 || gone >= 1 ? null : <group position={at} rotation={[-(1 - k * (1 - gone)) * 1.5, 0, 0]}><Letters text="N" font="Anton" weight={400} size={size(high)} thick={0.42} color="#2F7A78" /></group>);
/** Blown up: it pops out round, and goes flat. */
export const GlossC = ({ at, high, k, gone = 0 }: Solid) => { const p = k * (1 - gone); return p <= 0.01 ? null : <group position={[at[0], at[1] + high / 2, at[2]]} scale={[lerp(0.3, 1, p), lerp(0.1, 1, p), Math.max(0.05, p)]}><group position={[0, -high / 2, 0]}><Letters text="C" font="Anton" weight={400} size={size(high)} thick={0.74} soft={0.17} skin={<Gloss color={FUEL} glowing={0.4} light="#FF2A00" env={0.5} />} /></group></group>; };
/** Steel: it comes from in front, meets its place, and drops out of it. */
export const SteelH = ({ at, high, k, gone = 0, ring = 0 }: Solid & { ring?: number }) => (k <= 0.01 || gone >= 1 ? null : <group position={[at[0], at[1] - 9 * gone ** 2, at[2] + 7 * (1 - k) + 1.2 * gone]} rotation={[-0.045 + gone * 0.9, 0, gone * 0.25]}><Letters text="H" font="Anton" weight={400} size={size(high)} thick={0.5} soft={0.035} skin={<Steel ring={ring} />} /></group>);
