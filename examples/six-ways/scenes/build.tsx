// 4. Cut card on a table, at night, under one warm lamp. The Thing bursts out of the poster and is solid. It is built into a rocket, sings its tune on a
// music box, counts down, and does not go: one ball of cotton, and a fin falls off. Then something pink lands on its head.
import { air, clamp, ease, flow, flowTo, held, lerp, notches, Pour, rand, rub, Said, scene, strike, stroke, tone, Torn } from 'mgs';
import { Cut, Flap, flicker, Lamp, Letters, Macro, Made, memo, Puff, Rod, setLine, THREE, Thread, Three, touch, View } from 'mgs/3d';
import { barX, blink, CORNER, EYE, FIN, FOOT, HIGH, looks, NOTE, TALL, THICK, WHEN, type Look, type ThingProps } from './thing.ts';
import { CRACK, LastPrint, TORN } from './print.tsx';

type V3 = [number, number, number];
const C = { coral: '#E4573D', mustard: '#E7AE3F', cream: '#F6EFDF', teal: '#2F7A78', deep: '#1F5560', mint: '#8CC0AE', navy: '#2B4182', ink: '#2A211C' };
export const NIGHT = C.navy;
const FRAME = { w: 1920, h: 1080 } as Parameters<typeof Three>[0]['f'];

// ---------------------------------------------------------------- the Thing, cut from card. One unit is a tenth of its window's width
const plate = (w: number, h: number, r: number): string => `M${-w / 2 + r} ${-h / 2}H${w / 2 - r}Q${w / 2} ${-h / 2} ${w / 2} ${-h / 2 + r}V${h / 2 - r}Q${w / 2} ${h / 2} ${w / 2 - r} ${h / 2}H${-w / 2 + r}Q${-w / 2} ${h / 2} ${-w / 2} ${h / 2 - r}V${-h / 2 + r}Q${-w / 2} ${-h / 2} ${-w / 2 + r} ${-h / 2}Z`;
const disc = (r: number): string => `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`;
export interface CardProps { look?: Look; lids?: number; bars?: number[]; eyes?: number; /** for each fin, left then right, where it still is and how it is turned; null: not there */ fins?: ([V3, number] | null)[]; nozzle?: number; n: number; /** how bright each bar's lamp shines through it */ lit?: number[]; splat?: number }
/** It is 10 units wide and stands in the middle of its window, facing us. */
export function Card({ look = [0, 0], lids = 0, bars = HIGH.map(() => 1), fins = [null, null], nozzle = 0, n, lit = [], splat = 0, eyes = 1 }: CardProps) {
	const S = 10, t = 0.36;
	return (
		<group>
			{fins.map((f, i) => f && <group key={i} position={f[0]} rotation={[0, 0, f[1]]}><Cut shape={FIN.map(([a, b]): [number, number] => [(a - 0.5) * S * (i ? 1 : -1) * 1.03, -b * S])} thick={t} color={C.coral} position={[(i ? 0.485 : -0.485) * S, 0, -0.06]} /></group>)}
			{nozzle > 0 && <group position={[0, (-TALL / 2) * S - 0.05, -0.3]}><Rod a={[0, 0.1, 0]} b={[0, -1.1, 0]} r={1.25} r2={1.75} of="foil" color="#C9CED2" /><Rod a={[0, 0.14, 0]} b={[0, -0.14, 0]} r={1.62} r2={1.62} of="card" color={C.deep} /></group>}
			<Cut shape={plate(S * 1.035, S * (TALL + 0.035), S * (CORNER + 0.014))} thick={t} color={C.coral} position={[0, 0, -0.3]} />
			<Cut shape={plate(S, S * TALL, S * CORNER)} thick={t} color={C.cream} />
			{/* the slots the bars come out of */}
			{HIGH.map((h, i) => <group key={i} position={[barX(i) * S, -FOOT * S, 0.02]}>
				<mesh position={[0, 0, 0.005]}><planeGeometry args={[THICK * S * 1.16, 0.12]} /><meshBasicMaterial color="#3A2E22" /></mesh>
				{(bars[i] ?? 0) > 0.02 && <group scale={[1, bars[i], 1]}><Cut shape={[[-THICK * S / 2, 0], [THICK * S / 2, 0], [THICK * S / 2, h * S - 0.1], [THICK * S / 2 - 0.1, h * S], [-THICK * S / 2 + 0.1, h * S], [-THICK * S / 2, h * S - 0.1]]} thick={0.16} color={i % 2 ? C.teal : C.deep} glow={0.55 * (lit[i] ?? 0)} light="#FFB04A" position={[0, 0, 0.2]} /></group>}
			</group>)}
			{eyes > 0 && [-1, 1].map((s, i) => (
				<group key={s} position={[s * EYE.dx * S, -EYE.y * S, 0.26 + i * 0.17]} rotation={touch(n, 70 + i, 0.012).rotation}>
					<Cut shape={disc(EYE.r * S * 1.07)} thick={0.14} color={C.coral} position={[0, 0, -0.02]} />
					<Cut shape={disc(EYE.r * S)} thick={0.14} color="#FFFDF6" edge="#EDE6D6" position={[0, 0, 0.1]} />
					{lids < 0.5 ? <group position={[look[0] * EYE.reach * S, -look[1] * EYE.reach * S, 0.22]}><Cut shape={disc(EYE.pupil * S)} thick={0.1} color={C.ink} edge="#5A4A3E" /><mesh position={[-0.24, 0.26, 0.012]}><circleGeometry args={[0.17, 24]} /><meshStandardMaterial color="#FFFFFF" roughness={0.7} /></mesh></group>
						: <><Cut shape={disc(EYE.r * S * 0.985)} thick={0.08} color="#F3D9C4" position={[0, 0, 0.17]} /><Cut shape={`M-1.05 -.1Q0 .62 1.05 -.1L1.05 .12Q0 .86 -1.05 .12Z`} thick={0.06} color={C.ink} position={[0, 0.1, 0.22]} /></>}
				</group>
			))}
			{splat > 0 && <group position={[1.15, TALL * 5 + 1.15, 0.72]} scale={[splat, 2 - splat, 1]}>
				<mesh position={[0, 0.16, 0]} scale={[1.28, 0.62, 0.5]} castShadow><sphereGeometry args={[1, 48, 32]} /><Wet /></mesh>
				{[[-0.78, 0.95, 0.2], [-0.12, 1.7, 0.27], [0.62, 1.15, 0.22]].map(([a, long, r], i) => <group key={i} position={[a, 0.1, 0.12]}><mesh position={[0, -long / 2, 0]} castShadow><cylinderGeometry args={[r * 1.25, r * 0.8, long, 24]} /><Wet /></mesh><mesh position={[0, -long, 0]} scale={[1, 1.25, 0.9]} castShadow><sphereGeometry args={[r * 1.12, 28, 20]} /><Wet /></mesh></group>)}
			</group>}
		</group>
	);
}
const Wet = () => <meshPhysicalMaterial color="#FF2E9A" roughness={0.07} clearcoat={1} clearcoatRoughness={0.04} />;
/** The warm lamp and the cool night that everything stands in. */
const Lights = ({ n, at = [-6.5, 12, 8.5], to = [0.4, 1, 0], power = 4.7, shadows = 6, front = 0 }: { n: number; at?: V3; to?: V3; power?: number; shadows?: number; /** a fill from where we stand, for what comes closer than the lamp */ front?: number }) => <><hemisphereLight args={['#B9CBF0', '#7A563C', 0.78 * flicker(n, 0.01)]} /><directionalLight position={[7, 9, -5]} color="#8FB4FF" intensity={0.7} /><directionalLight position={[-5, 7, 16]} color="#FFE6C4" intensity={front} /><Lamp at={at} to={to} power={power * flicker(n)} spread={0.56} shadows={shadows} /></>;
/** On its own, exactly where x, y and w say: one unit is 100 px at the front of the card. `children` go with it, in tenths of its window; `sky` puts the night behind it. */
export function Thing({ t, x, y, w, look, lids, bars, eyes = 1, fins = 0, turn = 0, nozzle = 0, sky, children }: ThingProps & { nozzle?: number; sky?: { drift: number }; children?: React.ReactNode }) {
	const n = Math.round(t * 12), k = w / 1000;
	return <Three f={FRAME} t={t}><View f={FRAME} fov={10.29} at={[0, 0, 60]} to={[0, 0, 0]} /><Lights n={n} at={[-9, 13, 17]} to={[0, 0, 0]} /><group position={[(x - 960) / 100, (540 - y) / 100, 0]} rotation={[0, 0, (-turn * Math.PI) / 180]} scale={k}><Card n={n} look={look} lids={lids} bars={bars} eyes={eyes} fins={fins > 0 ? [[[0, 0, 0], 0], [[0, 0, 0], 0]] : undefined} nozzle={nozzle} />{children}</group>{sky && <group position={[0, -6.6, -3]} scale={1.22}><Sky n={n} drift={sky.drift} /></group>}</Three>;
}

// ---------------------------------------------------------------- when
const DOWN = 2, WORDS = 2.2, LEFT = 3.2, RIGHT = 3.6, NOZZLE = 4.05, TUNE = 4.5, COUNT = 6.5, PUFF = 8, FALL = 8.75, HITS = [9.05, 9.33, 9.5, 9.6], PLOP = 10.4, POUR = 10.75, END = 12;
const COUNTS = [0, 0.25, 0.5, 0.75, 1]; // bars 5, 4, 3, 2, 1. The last one never drops
const K = 0.3; // the card's tenths, in the set's units: its window is 3 wide
const REST = 0.2 + 0.33 + (TALL / 2) * 10 * K; // the middle of its window, standing on its nozzle on the pad
const PAD = -0.75; // where the pad is, along the table
const SPOT: V3 = [PAD, 0.2, 0];

/** Where it hangs: thrown at us out of the sheet, then it swings back and forth over the pad and is let down on it, and lifted once more for the nozzle. */
function hang(t: number): { at: V3; tilt: V3 } {
	const swing = Math.exp(-t * 1.25) * Math.cos(t * 3.5) * clamp((DOWN - t) * 4);
	const side = Math.exp(-t * 1.2) * Math.sin(t * 3.1) * 1.1 * clamp((DOWN - t) * 4);
	const lift = flow(t, [[0, 0.62], [1.2, 0.62], [DOWN - 0.04, -0.33], [NOZZLE - 0.55, -0.33], [NOZZLE - 0.25, 0.42], [NOZZLE, 0]]);
	const knock = (a: number, k: number) => (t < a ? 0 : k * Math.exp(-(t - a) * 8) * Math.sin((t - a) * 34));
	const trying = t > COUNT + 1.05 && t < PUFF + 0.05 ? 0.018 * clamp((t - COUNT - 1.05) * 3) * Math.sin(t * 83) : 0;
	return { at: [PAD + side + trying * 2, REST + lift + trying, 7.15 * Math.max(swing, -0.16)], tilt: [0.22 * swing + knock(DOWN, 0.05), 0.16 * side, knock(DOWN, 0.04) + knock(LEFT, 0.05) - knock(RIGHT, 0.05) + knock(NOZZLE, 0.03) + trying * 0.5 + knock(PLOP, -0.035)] };
}
/** Googly: the pupils lag behind what the card does, and go on rolling after it. */
const googly = (t: number): Look => {
	const held_ = looks(t, [[0, 0, 0.1], [LEFT - 0.35, -0.95, 0.2], [RIGHT - 0.25, 0.95, 0.2], [NOZZLE - 0.45, 0, 0.95], [TUNE - 0.15, -0.6, 0.8], [TUNE + 0.6, 0.1, 0.8], [TUNE + 1.35, 0.9, 0.5], [COUNT - 0.35, 0, -0.7], [COUNT + 1.1, 0, -1], [PUFF + 0.22, -0.5, 0.95], [FALL + 0.12, 0.9, 0.4], [HITS[0], 0.95, 0.95], [9.82, 0, 0.05], [PLOP + 0.14, 0.35, -1], [PLOP + 0.75, 0, -1]]);
	const roll = t < DOWN + 1 ? Math.exp(-Math.max(0, t - 0.5) * 1.3) : 0;
	const shake = (a: number, k: number) => (t < a ? 0 : k * Math.exp(-(t - a) * 5) * Math.sin((t - a) * 27));
	return [held_[0] + roll * 0.9 * Math.sin(t * 9) + shake(DOWN, 0.5) + shake(LEFT, 0.5) + shake(RIGHT, 0.5), held_[1] + roll * 0.7 * Math.cos(t * 7.3) + shake(DOWN, 0.7) + shake(NOZZLE, 0.4) + shake(PLOP, 0.3)];
};
const barsAt = (t: number) => HIGH.map((_, i) => {
	const up = t - TUNE - WHEN[i];
	const rise = up < 0 ? 0.1 : 0.1 + 0.9 * (1 - Math.exp(-up * 15) * Math.cos(up * 22));
	if (i === 0) return rise + (t > COUNT + 1.05 && t < PUFF ? 0.07 * Math.sin(t * 71) : t >= PUFF ? -0.35 * clamp((t - PUFF) * 7) : 0);
	const off = t - COUNT - COUNTS[5 - i];
	return off < 0 ? rise : lerp(1, 0.1, clamp(off / 0.12) ** 0.6);
});
const lampOn = (t: number, i: number) => (t >= TUNE + WHEN[i] && (i === 0 ? t < PUFF : t < COUNT + COUNTS[5 - i]) ? 1 : 0);
/** Each fin comes in from its side on a thread; the right one does not stay. */
function finAt(t: number, i: 0 | 1): [V3, number] | null {
	const at = i ? RIGHT : LEFT;
	if (t < at - 0.6) return null;
	const p = clamp((t - at + 0.6) / 0.6), far = 1 - p * p * (2.2 - 1.2 * p);
	if (i && t >= FALL) return null;
	const droop = i && t > PUFF ? -0.13 * clamp((t - PUFF - 0.1) * 2) ** 2 : 0;
	return [[(i ? 1 : -1) * 24 * far, 9 * far, 3 * far], (i ? -1 : 1) * far * 1.4 + droop];
}
/** It lets go, drops on its point, bounces, and rocks to a stop on the table. In the set's units. */
function fallen(t: number): { at: V3; turn: V3 } {
	const s = clamp((t - FALL) / (HITS[0] - FALL)), down = s * s;
	const bounce = HITS.slice(0, -1).reduce((b, h, k) => (t >= h && t < HITS[k + 1] ? Math.sin(((t - h) / (HITS[k + 1] - h)) * Math.PI) * [0.26, 0.1, 0.04][k] : b), 0);
	const after = clamp((t - HITS[0]) / 0.5), rock = t > HITS[0] ? 0.3 * Math.exp(-(t - HITS[0]) * 3) * Math.sin((t - HITS[0]) * 23) : 0;
	const side = PAD + 0.485 * 10 * K;
	return { at: [lerp(side, side + 0.42, down) + 0.28 * after, lerp(REST, 0.98, down) + bounce - 0.9 * ease.move(after), lerp(0, 0.95, down) + 0.35 * after], turn: [lerp(0, -0.5, down) - 0.98 * ease.move(after) + rock, 0, -0.13 - 0.5 * down - 0.35 * after] };
}

// ---------------------------------------------------------------- the set
const hill = (d: string, color: string, at: V3) => <Cut shape={d} color={color} position={at} />;
const HILLS = ['M-12 0V-1.6C-10-2.5-8.4-1.5-6.6-2.2C-4.6-3-3-1.7-.8-2.1C1.4-2.5 2.8-3.2 4.8-2.6C6.8-2 8.4-2.9 12-2V0Z', 'M-12 0V-.9C-9.6-1.5-7.6-.8-5.4-1.3C-3-1.9-1-.9 1.4-1.2C3.8-1.5 5.4-.8 7.6-1.4C9.6-1.9 11-1.1 12-1.3V0Z'];
const grass = (from: number, to: number, seed: number): [number, number][] => { const out: [number, number][] = [[from, 0]]; const n = Math.round((to - from) / 0.1); for (let i = 0; i <= n; i++) out.push([lerp(from, to, i / n), i % 2 ? 0.12 + 0.05 * rand(i + seed) : 0.26 + 0.22 * rand(i * 3 + seed) * (0.5 + 0.5 * Math.sin(i * 0.31 + seed))]); out.push([to, 0]); return out; };
const Tree = ({ x, z, h, color }: { x: number; z: number; h: number; color: string }) => <group position={[x, 0, z]}><Cut shape={[[-0.045, 0], [0.045, 0], [0.04, h * 0.4], [-0.04, h * 0.4]]} color="#8A5B38" /><Cut shape={`M0 ${-h}C${h * 0.34} ${-h * 0.75} ${h * 0.36} ${-h * 0.3} 0 ${-h * 0.2}C${-h * 0.36} ${-h * 0.3} ${-h * 0.34} ${-h * 0.75} 0 ${-h}Z`} color={color} position={[0, 0, 0.055]} /></group>;
/** The tower, with a paper lamp for each bar, the lowest for the first. */
function Tower({ t, n }: { t: number; n: number }) {
	const H = 3.35, w = 0.46;
	return (
		<group position={[PAD + 2.75, 0, -0.45]}>
			{[0, 1].map((i) => <Rod key={i} a={[(i - 0.5) * w, 0, 0]} b={[(i - 0.5) * w, H, 0]} r={0.045} of="card" color={C.cream} />)}
			{Array.from({ length: 9 }, (_, i) => <group key={i}><Rod a={[-w / 2, 0.08 + i * 0.4, 0]} b={[w / 2, 0.08 + i * 0.4, 0]} r={0.028} of="card" color={C.cream} />{i < 8 && <Rod a={[(i % 2 ? 1 : -1) * w * 0.5, 0.08 + i * 0.4, 0]} b={[(i % 2 ? -1 : 1) * w * 0.5, 0.48 + i * 0.4, 0]} r={0.022} of="card" color={C.cream} />}</group>)}
			{[0, 1, 2, 3, 4, 5].map((i) => { const on = lampOn(t, i) * flicker(n + i, 0.08); return (
				<group key={i} position={[w / 2 + 0.2, 0.42 + i * 0.52, 0.08]}>
					<Rod a={[-0.2, 0, -0.04]} b={[0, 0, -0.04]} r={0.02} of="card" color={C.cream} />
					<mesh castShadow><sphereGeometry args={[0.165, 28, 20]} /><Made of="paper" color={on ? '#FFD9A0' : '#CFC3AE'} glow={on * 2.1} light="#FFA63F" over={[0.9, 0.5]} /></mesh>
					{i % 2 === 0 && <pointLight position={[0, 0.2, 0.35]} color="#FFAE55" intensity={1.9 * on} distance={3.2} />}
				</group>
			); })}
		</group>
	);
}
const PINS = Array.from({ length: 170 }, (_, i) => ({ x: (rand(i) - 0.5) * 30, y: 1 + rand(i + 400) * 10, r: 0.016 + 0.045 * rand(i + 800) ** 3, i }));
const COTTON: [number, number, number, number][] = [[-4.6, 4.5, -3.6, 1.8], [5.2, 4.9, -4.2, 1.9], [0.9, 5.5, -4.9, 1.4], [-7.6, 3.4, -4.4, 1.4]];
/** Blue paper with pinholes, a lamp behind it; a paper moon, and cotton clouds on threads. `drift` moves the clouds down past us. */
export function Sky({ n, drift = 0, moon = [4.9, 4.75] as [number, number] }: { n: number; drift?: number; moon?: [number, number] }) {
	const dot = memo('pinhole', () => new THREE.CircleGeometry(1, 14));
	return (
		<group>
			<mesh position={[0, 6, -8]} receiveShadow><planeGeometry args={[52, 34]} /><Made of="paper" color={C.navy} over={[52, 34]} bumpScale={4} /></mesh>
			{PINS.map((s) => <mesh key={s.i} geometry={dot} position={[s.x, s.y - ((drift * 0.5) % 11), -7.96]} scale={s.r * (1 + 0.35 * Math.sin(n * 0.9 + s.i * 2.3))}><meshBasicMaterial color={s.i % 4 ? '#FFF1CE' : '#FFD893'} toneMapped={false} /></mesh>)}
			<group position={[moon[0], moon[1] - drift * 0.6, -6.6]}>
				<mesh><circleGeometry args={[1.05, 64]} /><Made of="paper" color="#FFEFC7" glow={0.95 * flicker(n, 0.03)} light="#FFD98C" over={[2.5, 2.5]} /></mesh>
				{[[-0.36, 0.3, 0.22], [0.28, -0.1, 0.28], [-0.16, -0.5, 0.16], [0.45, 0.5, 0.12]].map(([x, y, r], i) => <mesh key={i} position={[x, y, 0.012]}><circleGeometry args={[r, 32]} /><Made of="paper" color="#F3D79C" glow={0.72} light="#F2BE6B" over={[0.5, 0.5]} /></mesh>)}
				<Thread through={[[0, 1.05, 0], [0.04, 12, 0]]} r={0.006} color="#8C97BE" />
			</group>
			{(drift > 0 ? [...COTTON, ...COTTON.map(([x, y, z, s], i): [number, number, number, number] => [-x * 0.9 + (i % 2 ? 1.4 : -1.2), y + 6.2, z, s]), ...COTTON.map(([x, y, z, s], i): [number, number, number, number] => [x * 1.1 + (i % 2 ? -1.5 : 0.8), y + 12, z, s * 1.1])] : COTTON).map(([x, y, z, s], i) => <group key={i} position={[x + 0.03 * Math.sin(n * 0.35 + i), y - drift, z]}><Puff seed={i + 2} size={s * 0.72} /><Puff seed={i + 4} size={s * 0.55} position={[s * 0.42, -0.1 * s, 0.1]} /><Puff seed={i + 1} size={s * 0.5} position={[-s * 0.42, -0.08 * s, 0.05]} /><Thread through={[[0, 0.2 * s, 0], [0.1, 16, 0]]} r={0.006} color="#8C97BE" /></group>)}
		</group>
	);
}
export const Ground = ({ t, drift = 0 }: { t: number; drift?: number }) => { const n = Math.round(t * 12); return <Three f={FRAME} t={t}><View f={FRAME} fov={28} at={[0, 4.6, 10]} to={[0, 4.6, 0]} /><Lights n={n} at={[-6, 12, 9]} to={[0, 5, -3]} shadows={2} /><Sky n={n} drift={drift} /></Three>; };

const LINE = 'Build it.', TYPE = 1;
const stands = (t: number, i: number) => { if (t > COUNT - 0.42) return Math.max(0, 1 - clamp((t - COUNT + 0.42 - i * 0.02) / 0.2) ** 1.6); const p = (t - WORDS - i * 0.125) / 0.3; return p <= 0 ? 0 : p < 1 ? 1 - (1 - p) ** 3 : 1 + 0.07 * Math.sin((p - 1) * 8) * Math.exp(-(p - 1) * 2.6); };
/** One small ball of cotton, which is all that comes. */
function Pfft({ t, n }: { t: number; n: number }) {
	if (t < PUFF) return null;
	const s = t - PUFF, p = 1 - Math.exp(-s * 2.1);
	return <Puff seed={3 + Math.floor(n / 4) * Number(s < 1.2)} size={0.2 + 0.36 * Math.min(1, s * 5)} position={[SPOT[0] - 0.25 - 1.5 * p, 0.28 + 0.16 * Math.abs(Math.sin(p * 9)) * (1 - p), 0.55 + 0.85 * p]} rotation={[0, 0, p * 6]} />;
}
const VIEW: [number, ...number[]][] = [[0, 0, 2.3, 11, -0.3, 2.1, 0], [0.9, 0.1, 2.4, 11, -0.3, 1.95, 0], [2, 0.6, 2.2, 10.6, 0.1, 1.72, 0], [4.2, 0.2, 2.1, 10, 0.15, 1.75, 0], [6.4, -0.3, 2.0, 9.5, 0.1, 1.7, 0], [7.9, -0.35, 1.9, 8.5, -0.15, 1.52, 0], [8.8, 0, 1.95, 8.5, -0.05, 1.48, 0], [10, 0, 1.95, 8.1, -0.15, 1.6, 0], [12, 0, 2, 7.6, -0.2, 1.85, 0]];

function Set({ t, k, n, only = false }: { t: number; k: number; n: number; only?: boolean }) {
	const h = hang(k), eye = flowTo(t, VIEW);
	const up = [REST + 14, REST + 14];
	const drop = k < PLOP ? clamp((k - PLOP + 0.5) / 0.5) ** 2 : 1;
	const body = (
		<group position={h.at} rotation={h.tilt} scale={K}>
			<Card n={n} look={googly(k)} lids={blink(k, 2.6, 5.9, 9.98, 10.22)} bars={barsAt(k)} lit={HIGH.map((_, i) => lampOn(k, i))} fins={[finAt(k, 0), finAt(k, 1)]} nozzle={k >= NOZZLE - 0.02 ? 1 : 0} splat={k >= PLOP ? 1 + 0.25 * Math.exp(-(k - PLOP) * 7) * Math.sin((k - PLOP) * 30) : 0} />
		</group>
	);
	return (
		<>
			<View f={FRAME} fov={28} at={[eye[0], eye[1], eye[2]]} to={[eye[3], eye[4], eye[5]]} />
			<Lights n={n} front={3.1 * clamp((h.at[2] - 0.6) / 3.2)} />
			{body}
			{k < NOZZLE + 0.3 && [-1.15, 1.15].map((x, i) => <Thread key={i} through={[[h.at[0] + x, h.at[1] + 0.86, h.at[2] - 0.05], [PAD + x * 0.8, up[i], 0]]} r={0.0065} color="#D9D4C6" />)}
			{([0, 1] as const).map((i) => { const f = finAt(k, i); const a = i ? RIGHT : LEFT; return f && k < a + 0.1 && <Thread key={i} through={[[h.at[0] + (f[0][0] + (i ? 5.6 : -5.6)) * K, h.at[1] + f[0][1] * K, h.at[2] + f[0][2] * K], [h.at[0] + (f[0][0] * 0.6 + (i ? 5 : -5)) * K, 15, 0]]} r={0.006} color="#D9D4C6" />; })}
			{!only && <>
				{k >= NOZZLE - 0.5 && k < NOZZLE - 0.02 && <group position={[lerp(-7, SPOT[0], ease.move(clamp((k - NOZZLE + 0.5) / 0.3))), 0.2, 0]} rotation={[0, n, 0]}><Rod a={[0, 0.33, -0.09]} b={[0, 0, -0.09]} r={0.375} r2={0.525} of="foil" color="#C9CED2" /><Rod a={[0, 0.38, -0.09]} b={[0, 0.29, -0.09]} r={0.486} of="card" color={C.deep} /></group>}
				<mesh position={[0, 0, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[44, 26]} /><Made of="wood" over={[44, 26]} /></mesh>
				<Sky n={n} />
				{hill(HILLS[0], C.deep, [0, 0, -3.1])}{hill(HILLS[1], C.teal, [0, 0, -2.2])}
				<Cut shape={grass(-11, 11, 3)} color="#4C9484" position={[0, 0, -1.55]} />
				<Tree x={-4.3} z={-1.2} h={1.7} color={C.teal} /><Tree x={-5.5} z={-0.6} h={1.2} color="#4C9484" /><Tree x={4.6} z={-1.0} h={1.45} color={C.teal} /><Tree x={3.75} z={-1.4} h={1.05} color="#4C9484" />
				<Rod a={[SPOT[0], 0, 0]} b={[SPOT[0], 0.17, 0]} r={1.35} r2={1.28} of="card" color="#B9C4BC" /><Rod a={[SPOT[0], 0.165, 0]} b={[SPOT[0], 0.2, 0]} r={0.85} of="card" color={C.cream} />
				<Tower t={k} n={n} />
				<Letters text={LINE} size={TYPE} thick={0.12} position={[0.12, 0, 1.75]} color={(l) => [C.coral, C.mustard, C.cream, C.mint][l.i % 4]} each={(l) => { const s = stands(k, l.i); return s ? { rotation: [-(1 - s) * 1.55 - 0.05, touch(n, l.i + 60, 0.012).rotation[1], 0] } : null; }} />
				<Pfft t={k} n={n} />
				{k >= FALL && (() => { const q = fallen(k); return <group position={q.at} rotation={q.turn} scale={K}><Cut shape={FIN.map(([a, b]): [number, number] => [(a - 0.5) * 10 * 1.03, -b * 10])} thick={0.36} color={C.coral} /></group>; })()}
				{k > PLOP - 0.5 && k < PLOP && <mesh position={[PAD + 0.33, lerp(8, REST + 1.35, drop), 0.2]} scale={[0.8, 1.35, 0.8]}><sphereGeometry args={[0.17, 32, 24]} /><meshPhysicalMaterial color="#FF2E9A" roughness={0.06} clearcoat={1} clearcoatRoughness={0.04} /></mesh>}
				{/* what was used to make it, left on the table */}
				<group position={[-4.9, 0.11, 2.3]} rotation={[0, 0.6, 0]}><Rod a={[0, 0, 0]} b={[2.3, 0, 0]} r={0.1} color="#FFC94A" /><Rod a={[2.3, 0, 0]} b={[2.62, 0, 0]} r={0.1} r2={0.015} color="#F3D9B0" /></group>
				{Array.from({ length: 10 }, (_, i) => <Cut key={i} shape={[[0, 0], [0.3 + 0.4 * rand(i), 0.1], [0.4 * rand(i + 3), 0.3 + 0.3 * rand(i + 6)]]} thick={0.02} color={[C.coral, C.teal, C.mustard, C.cream][i % 4]} position={[(i % 2 ? -1 : 1) * (2.9 + 2.6 * rand(i + 11)), 0.03 + i * 0.002, 1.2 + 2 * rand(i + 14)]} rotation={[-Math.PI / 2, 0, rand(i + 17) * 6]} />)}
			</>}
			{!only && <Macro focus={[h.at[0], lerp(1.6, h.at[1], clamp(1 - t)), h.at[2] + 0.1 + 0.6 * clamp((t - 2) * 2) * clamp((6 - t) * 1)]} range={t < 1.2 ? 1.6 : 3.4} blur={t < 1.2 ? 7 : 4.6} dark={0.38} />}
		</>
	);
}
/** Its whole picture at a moment, for the shot after, which begins under the last of the pink. */
export const PINKS = ['#E3127E', '#FF4FA8', '#FF7A3C', '#B50C69'];

export default scene({
	sound: () => {
		const box = (s: number, n: number, force: number, x: number, ring = 1.2) => [strike(s, 'tine', { semi: n, size: 0.3, force, ring, x }), strike(s + 0.003, 'tine', { semi: n + 12, size: 0.2, force: force * 0.3, ring: ring * 0.6, x })];
		const swingX = (t: number) => hang(t).at;
		const turning = [...notches(TUNE - 0.3, TUNE + 1.9, (t) => t * 13, 1, 'plastic', { size: 0.05, force: 0.12, x: 0.62, gain: 0.6 }), ...notches(COUNT - 0.2, COUNT + 1.1, (t) => t * 13, 1, 'plastic', { size: 0.05, force: 0.12, x: 0.62, gain: 0.6 })];
		return [
			// Paper, torn from the middle out: the long rip, its snags, and what drops.
			rub(0, 0.75, 'paper', (t) => 2.7 * (1 - Math.exp(-t * 4.5)) + 0.05 * Math.sin(t * 61), { gain: 1.75, x: 0.5 }), rub(0.02, 0.6, 'chalk', (t) => 2 * (1 - Math.exp(-t * 5)) + 0.06 * Math.sin(t * 93), { gain: 0.45, x: 0.42 }),
			...[0, 0.05, 0.12, 0.2, 0.3, 0.42].map((d, i) => strike(d + 0.005, 'paper', { size: 0.9 - i * 0.1, force: 0.95 - i * 0.1, x: 0.35 + 0.3 * rand(i) })), strike(0.005, 'skin', { size: 1, force: 0.85 }), strike(0.86, 'paper', { size: 0.9, force: 0.5, x: 0.3 }), strike(0.95, 'paper', { size: 0.9, force: 0.45, x: 0.7 }),
			air(0.02, DOWN, (t) => { const p = swingX(t); return [0.5 + p[0] / 10, p[1] / 10, p[2] / 9]; }, { size: 0.7, gain: 1.4 }),
			tone(0.3, 10.9, { level: (t) => 0.018 * clamp((t - 0.3) * 2) * clamp((10.9 - t) * 3), pitch: 2.5, edge: 0.75, x: 0.3 }), // the lamp: it hums, and you only notice when all else stops
			strike(DOWN, 'wood', { size: 0.75, force: 0.75, x: 0.45 }), strike(DOWN, 'paper', { size: 0.7, force: 0.6, x: 0.45 }), strike(DOWN + 0.13, 'wood', { size: 0.6, force: 0.3, x: 0.45 }),
			...[...LINE].flatMap((ch, i) => (ch === ' ' ? [] : [strike(WORDS + i * 0.125 + 0.2, 'wood', { semi: 24 + [0, 2, 4, 7, 9, 0, 12, 14, 16][i], size: 0.3, force: 0.5, ring: 0.7, x: 0.3 + 0.045 * i }), strike(WORDS + i * 0.125 + 0.2, 'paper', { size: 0.25, force: 0.42, x: 0.3 + 0.045 * i })])),
			...[LEFT, RIGHT].flatMap((s, i) => [air(s - 0.6, s, (t) => finAt(t, i as 0 | 1)![0][0] / 26, { size: 0.35, gain: 0.8, x: i ? 0.75 : 0.2 }), strike(s, 'wood', { semi: i ? 12 : 7, size: 0.5, force: 0.7, ring: 0.8, x: i ? 0.6 : 0.32 }), strike(s, 'paper', { size: 0.5, force: 0.75, x: i ? 0.6 : 0.32 })]),
			rub(NOZZLE - 0.5, NOZZLE - 0.2, 'paper', (t) => ease.move(clamp((t - NOZZLE + 0.5) / 0.3)) * 0.6, { gain: 0.7, x: 0.3 }), strike(NOZZLE, 'steel', { semi: 31, size: 0.14, force: 0.6, ring: 0.3, x: 0.45 }), strike(NOZZLE, 'wood', { size: 0.6, force: 0.5, x: 0.45 }),
			// The tune, on a music box somebody winds; a click for every lamp.
			...turning,
			...WHEN.flatMap((d, i) => [...box(TUNE + d, 24 + NOTE[i], 0.8, 0.36 + 0.05 * i, 1.5), strike(TUNE + d, 'paper', { size: 0.16, force: 0.4, x: 0.36 + 0.05 * i }), strike(TUNE + d + 0.02, 'plastic', { size: 0.12, force: 0.34, x: 0.68 })]),
			...[[0, 0], [0.5, 7], [1, 4], [1.5, 0], [1.5, 7], [1.5, 16]].map(([d, n]) => strike(TUNE + d, 'string', { semi: n, size: 0.75, force: 0.34, ring: 1.4, x: 0.5 })),
			// The answer, going home: five notes of the six.
			...COUNTS.flatMap((d, k) => [...box(COUNT + d, 24 + NOTE[5 - k], 0.82, 0.61 - 0.05 * k, 1.1), strike(COUNT + d, 'wood', { semi: 36, size: 0.18, force: 0.45, ring: 0.4, x: 0.68 }), strike(COUNT + d + 0.02, 'paper', { size: 0.2, force: 0.36, x: 0.61 - 0.05 * k })]),
			...notches(COUNT + 1.1, PUFF - 0.04, (t) => t * 24, 1, 'paper', { size: 0.12, force: 0.3, x: 0.36 }),
			// Pffft.
			rub(PUFF, PUFF + 0.42, 'cloth', (t) => 0.9 * (1 - Math.exp(-(t - PUFF) * 12)), { gain: 1.5, x: 0.42 }), strike(PUFF, 'bubble', { semi: -3, size: 0.6, force: 0.5, x: 0.42 }), strike(PUFF + 0.01, 'paper', { size: 0.6, force: 0.34, x: 0.42 }),
			// And a fin.
			strike(FALL, 'paper', { size: 0.2, force: 0.4, x: 0.6 }), ...HITS.flatMap((s, i) => [strike(s, 'wood', { semi: 19 - i, size: 0.42, force: 0.62 * 0.62 ** i, ring: 0.6, x: 0.66 }), strike(s, 'paper', { size: 0.3, force: 0.5 * 0.6 ** i, x: 0.66 })]),
			// Something wet.
			strike(PLOP, 'bubble', { semi: 12, size: 0.6, force: 0.9, ring: 1.6, x: 0.52 }), strike(PLOP, 'clay', { size: 0.4, force: 0.75, x: 0.52 }), strike(PLOP + 0.09, 'bubble', { semi: 24, size: 0.3, force: 0.4, x: 0.54 }),
			...Array.from({ length: 13 }, (_, i) => POUR + 0.1 + 1.12 * (i / 13) ** 0.8).map((s, i) => strike(s, i % 3 ? 'bubble' : 'clay', { semi: 19 - i + 7 * rand(i), size: 0.5 + 0.3 * rand(i + 3), force: 0.3 + 0.03 * i, ring: 1.6, gain: 0.5, x: 0.15 + 0.7 * rand(i + 7), room: 'glow' })),
			tone(POUR, END, { level: (t) => 0.16 * clamp((t - POUR) / 0.9), pitch: (t) => 12 - 24 * ((t - POUR) / (END - POUR)) ** 0.9, edge: 0.35, room: 'glow' }), rub(POUR, END, 'brush', (t) => 1.6 * ((t - POUR) / 1.25) ** 1.4, { gain: 0.6, room: 'glow' }),
		];
	},
	music: () => ({ chords: [[0, [0, 7, 12, 16, 19]], [TUNE, [0, 7, 12, 16, 19]], [COUNT, [-5, 2, 7, 11, 14]], [POUR, [-3, 4, 9, 12]]], energy: [[0, 0]] }),
	draw: ({ t, now, f }) => {
		const k = held(now), n = Math.round(k * 12);
		const open = TORN[2] + 1200 * clamp(k / 0.5) ** 1.5, gone = clamp((k - 0.34) / 0.62);
		const level = t < POUR ? -1 : lerp(-0.2, 1.25, ((t - POUR) / (END - POUR - 0.02)) ** 1.5);
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#0E1220' }}>
				<Three f={f} t={t}><Set t={t} k={k} n={n} /></Three>
				{gone < 1 && <Torn w={f.w} h={f.h} x={CRACK.x} y={CRACK.y} open={open} fall={gone} seed={3}><LastPrint /></Torn>}
				{/* it comes out through the hole, in front of the sheet */}
				{gone < 1 && <Three f={f} t={t}><Set t={t} k={k} n={n} only /></Three>}
				{k > WORDS + 0.6 && k < COUNT - 0.45 && <Said text="Build it." x={440} y={826} w={1060} h={190} />}
				<Pour w={f.w} h={f.h} t={t * 1.4} level={level} colours={PINKS} seed={4} drips={10} />
			</div>
		);
	},
});
void Flap; void setLine; void stroke;
