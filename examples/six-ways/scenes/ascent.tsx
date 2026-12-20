// 8. Up. One shot: the Thing stays where it is and the six worlds fall past it, one above another; as each edge comes down over it, it is remade. Then the
// flame goes out, and there is no sound up here. It lets go of everything it no longer needs, until only the two eyes are left.
import { act, air, clamp, crosses, curve, ease, Figure, flow, glow, held, hit, lay, lerp, misprint, Pass, Pour, POSES, rand, rub, satin, scene, Sewing, Sketch, Stock, strike, Stroke, stitch, tone, Balls, Dots, type Heard, type P2, type Pose } from 'mgs';
import { Cut, THREE } from 'mgs/3d';
import { barX, blink, looks, NOTE, TALL, WHEN, type Look } from './thing.ts';
import { Ground as Paper, INK, PAPER, RED, Thing as InkThing } from './draw.tsx';
import { CLOTH, CREAM, LIME, Thing as ThreadThing, type Pen } from './sew.tsx';
import { Art, INKS, STOCK, Thing as PrintThing } from './print.tsx';
import { Thing as CardThing } from './build.tsx';
import { Gloss, HOT, Thing as GlossThing } from './pour.tsx';
import { ACID, Thing as SteelThing, type SteelProps } from './machine.tsx';
import { player } from './open.tsx';

type V3 = [number, number, number];
const W = 540, X = 960, Y = 560, TAIL = Y + (TALL / 2) * W; // the bottom of its window, where the fire is
// ---------------------------------------------------------------- when
/** When the edge of each world comes down over it: thread, print, card, gloss, space. */
const EDGE = [1.5, 2.5, 3.5, 4.5, 5.5];
const CUTOFF = 6.05, FINS = 6.45, BARS = 6.85, BODY = 7.45, DRIFT = 8, END = 10;
/** How high it has come, in px of the frame. It is heavy at first. */
const high = (t: number) => 170 * t * t + 480 * (t - (1 - Math.exp(-2.2 * t)) / 2.2);
/** How far down the frame something at this height is. */
const at = (t: number, up: number) => Y + high(t) - up;
const edgeY = (t: number, j: number) => at(t, high(EDGE[j]));

// ---------------------------------------------------------------- fire, in every material
const inkFire = (t: number) => { const n = Math.round(t * 12); return [0, 1, 2].map((k) => { const long = [330, 250, 150][k] * (0.85 + 0.3 * rand(n * 3 + k)), wide = [92, 62, 34][k]; return <Stroke key={k} t={t} seed={n + k * 9} width={[9, 8, 7][k]} color={k === 1 ? RED : k === 0 ? INK : RED} pts={[[X - wide, TAIL + 10], [X - wide * 1.15, TAIL + long * 0.35], [X - wide * 0.5, TAIL + long * (0.62 + 0.1 * rand(n + k))], [X - wide * 0.35, TAIL + long * 0.5], [X + 14 * (rand(n + k * 5) - 0.5), TAIL + long], [X + wide * 0.4, TAIL + long * 0.55], [X + wide * 0.62, TAIL + long * (0.7 + 0.1 * rand(n + k + 4))], [X + wide * 1.1, TAIL + long * 0.32], [X + wide, TAIL + 10]]} />; }); };
const tongue = (n: number, long: number, wide: number, down = 6): [number, number][] => Array.from({ length: 9 }, (_, i) => { const side = (i / 8 - 0.5) * 2; const tip = i % 2 ? 0.6 : 1; return [side * wide * (0.8 + 0.4 * rand(n * 3 + i)), long * (1 - Math.abs(side) ** 1.6) * tip * (0.75 + 0.5 * rand(n * 7 + i * 2)) + down]; });
const sewnFire = (g: Pen, t: number) => { const n = Math.round(t * 12) % 4; const shape = (long: number, wide: number, k: number) => (q: Pen) => { q.beginPath(); for (const [a, b] of [[-wide, 0] as [number, number], ...tongue(n * 5 + k, long, wide), [wide, 0] as [number, number]]) q.lineTo(X + a, TAIL + b); q.closePath(); q.fill(); }; lay(g, satin(`fire ${n}`, shape(300, 96, 1), { angle: 1.35, pitch: 5.8, longest: 60 }), { colour: '#FFC247', w: 6.6, pale: 0.1 }); lay(g, satin(`fire in ${n}`, shape(190, 56, 2), { angle: 1.75, pitch: 5.6, longest: 50 }), { colour: CREAM, w: 6.2, pale: 0.2 }); };
const printFire = (t: number) => (ink: 0 | 1 | 2) => { const n = Math.round(t * 12); const d = (long: number, wide: number, k: number) => `M${[[-wide, 0] as [number, number], ...tongue(n + k, long, wide), [wide, 0] as [number, number]].map(([a, b]) => `${(X + a).toFixed(0)} ${(TAIL + b).toFixed(0)}`).join('L')}Z`; return ink === 0 ? <path d={d(340, 104, 1)} /> : ink === 1 ? <path d={d(340, 104, 1)} /> : null; };
const innerFire = (t: number) => (ink: 0 | 1 | 2) => { const n = Math.round(t * 12); return ink === 1 ? <path fill="#fff" d={`M${[[-58, 0] as [number, number], ...tongue(n + 2, 200, 58), [58, 0] as [number, number]].map(([a, b]) => `${(X + a).toFixed(0)} ${(TAIL + b + 8).toFixed(0)}`).join('L')}Z`} /> : null; };
/** The last three burn in the Thing's own space, where its window is 10 wide. */
const CardFire = ({ t }: { t: number }) => { const n = Math.round(t * 12); return <group position={[0, -3.95, -0.3]}>{[0, 1, 2].map((i) => <group key={i} rotation={[0, i * 1.05 + n * 0.4, 0]}><Cut shape={[[-1.5, 0], ...tongue(n + i, 6.6, 1.6, 0.1).map(([a, b]): [number, number] => [a, -b]), [1.5, 0]]} thick={0.05} of="paper" color="#E85A08" glow={0.5} light="#FF4A00" /><Cut shape={[[-0.9, 0], ...tongue(n + i + 5, 3.9, 0.95, 0.1).map(([a, b]): [number, number] => [a, -b]), [0.9, 0]]} thick={0.05} of="paper" color="#F2B21E" glow={0.6} light="#FFA010" position={[0, 0, 0.08]} /></group>)}<pointLight position={[0, -2, 2]} color="#FF9A45" intensity={9} distance={16} decay={1.6} /></group>; };
/** A jet of burning fuel, as one thick, wet tongue, and drops thrown off it. */
const GlossFire = ({ t }: { t: number }) => {
	const jet = (long: number, wide: number, seed: number) => { const g = new THREE.BufferGeometry(), pos: number[] = [], at: number[] = []; const [U, V] = [40, 34]; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const v = j / V, u = (i / U) * Math.PI * 2; const r = wide * (Math.sin(Math.min(1, v * 2.6 + 0.35) * Math.PI * 0.5) * (1 - v ** 1.7)) * (1 + 0.1 * Math.sin(v * 11 - t * 34 + seed)); const bend = v * v; pos.push(Math.cos(u) * r + bend * 1.1 * Math.sin(t * 23 + v * 5 + seed), -v * long * (0.94 + 0.06 * Math.sin(t * 41 + seed)), Math.sin(u) * r * 0.8 + bend * 0.5 * Math.cos(t * 19 + v * 4)); } for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const k = j * (U + 1) + i; at.push(k, k + U + 1, k + 1, k + 1, k + U + 1, k + U + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(at); g.computeVertexNormals(); return g; };
	return (
		<group position={[0, -2.9, 0]}>
			<mesh geometry={jet(8.6, 1.75, 0)}><Gloss color="#E23A00" glowing={0.5} light="#FF5A00" env={0.55} /></mesh>
			<mesh geometry={jet(4.6, 0.95, 2)} position={[0, 0.1, 1.15]}><Gloss color="#FFC400" glowing={0.7} light="#FFB000" env={0.4} /></mesh>
			{Array.from({ length: 10 }, (_, i) => { const p = (t * 2.1 + i / 10) % 1, side = i % 2 ? 1 : -1, r = 0.34 * (1 - p) * (0.6 + 0.8 * rand(i)); return <mesh key={i} position={[side * (0.9 + 3.6 * p * (0.5 + rand(i + 3))), -2 - 5.5 * p - 3 * p * p, rand(i + 5)]} scale={[r, r * 1.25, r]}><sphereGeometry args={[1, 24, 18]} /><Gloss color="#E23A00" glowing={0.5} light="#FF6A00" env={0.6} /></mesh>; })}
		</group>
	);
};
const SteelFire = ({ t, k }: { t: number; k: number }) => (k <= 0.01 ? null : (
	<div data-scenery="" style={{ position: 'absolute', left: X - 300, top: TAIL + 18, width: 600, height: 620, mixBlendMode: 'screen', opacity: k }}>
		<div style={{ position: 'absolute', left: 300 - 46, top: 0, width: 92, height: 430 * (0.94 + 0.06 * Math.sin(t * 90)), background: `linear-gradient(#FBFFE6, ${ACID} 22%, rgb(160 205 20 / .55) 55%, transparent)`, clipPath: 'polygon(18% 0, 82% 0, 62% 70%, 50% 100%, 38% 70%)', filter: 'blur(5px)' }} />
		<div style={{ position: 'absolute', left: 60, top: -150, width: 480, height: 520, background: 'radial-gradient(closest-side, rgb(215 255 58 / .5), rgb(150 190 20 / .16) 55%, transparent)' }} />
	</div>
));

// ---------------------------------------------------------------- the six worlds, each as high as the last one ends
const cloud = (x: number, y: number, k: number): P2[] => ([[-150, 30], [-168, -18], [-118, -52], [-70, -88], [-8, -94], [40, -66], [92, -78], [140, -40], [150, 8], [112, 36], [40, 34], [-60, 38]] as P2[]).map(([a, b]): P2 => [x + a * k, y + b * k]);
function InkWorld({ t, k }: { t: number; k: number }) {
	const floor = at(t, -182), gone = clamp((k - 0.05) / 0.35);
	const pose: Pose = act(k, [[0, { ...POSES.crouch, lean: -18 }], [0.02, { ...POSES.start, lean: -46, hip: [-0.18, 0.28], footL: [0.1, 0.2], footR: [0.2, 0.12], handL: [-0.36, 0.5], handR: [-0.2, 0.82] }], [0.42, { ...POSES.sit, handR: [0.14, 0.86 + 0.06 * Math.sin(k * 26)], handL: [-0.14, 0.12], look: [0.4, 1], mood: 1, mouth: 0.8, brow: 0.8 }]], 0.2);
	return (
		<>
			<Paper />
			<Sketch w={1920} h={1080}>
				{([[330, 470, 1.15], [1560, 330, 1], [1330, 800, 0.8], [520, 980, 1.2], [1650, 1150, 0.9]] as [number, number, number][]).map(([x, up, s], i) => <Stroke key={i} t={k} seed={30 + i} width={7} color={INK} closed pts={cloud(x, at(t, up), s)} />)}
				{([[700, 640], [780, 690], [1240, 520]] as P2[]).map(([x, up], i) => { const f = 16 * Math.sin(k * 14 + i * 2), y = at(t, up); return <Stroke key={i} t={k} seed={50 + i} width={6} color={INK} pts={[[x - 34, y - f], [x - 16, y - 12], [x, y + 8], [x + 16, y - 12], [x + 34, y - f]]} />; })}
				{floor < 1180 && <>
					<Stroke t={k} seed={3} width={7} color={INK} pts={[[-40, floor], [480, floor + 3], [960, floor - 2], [1440, floor + 3], [1960, floor]]} />
					{Array.from({ length: 16 }, (_, i) => { const side = i % 2 ? 1 : -1, p = 1 - Math.exp(-k * (2.6 + rand(i))), r = (34 + 62 * rand(i + 3)) * (0.35 + p); const x = X + side * (40 + (120 + (side < 0 ? 250 : 560) * rand(i + 7)) * p), y = floor - r * (0.5 + 0.8 * rand(i + 9)); const bumps = 5 + (i % 3), spin = rand(i) * 6; const pts = Array.from({ length: bumps * 4 }, (_, q): P2 => { const a = spin + (q / (bumps * 4)) * Math.PI * 2, out = r * (0.82 + 0.26 * Math.abs(Math.sin((q / 4) * Math.PI))); return [x + Math.cos(a) * out * 1.15, y + Math.sin(a) * out]; }); return <g key={i}><path d={`M${pts.map((q) => q.map((v) => v.toFixed(0)).join(' ')).join('L')}Z`} fill={PAPER} /><Stroke t={k} seed={70 + i} width={6} color={INK} closed pts={pts} /><Stroke t={k} seed={90 + i} width={5} color={INK} pts={[[x - r * 0.3, y + r * 0.1], [x - r * 0.05, y - r * 0.28], [x + r * 0.28, y - r * 0.1], [x + r * 0.12, y + r * 0.16]]} /></g>; })}
					<Figure t={k} x={lerp(520, 270, ease.expo(gone))} y={floor - 60 * Math.sin(gone * Math.PI)} h={360} pose={pose} paper={PAPER} color={INK} seed={10} />
				</>}
			</Sketch>
		</>
	);
}
const CLOUDS: [number, number, number][] = [[330, 180, 1.2], [1560, 420, 1.35], [420, 760, 1.05], [1500, 960, 1.1], [300, 1240, 1.25]];
const hem = (y: number): string => `M-10 -300H1930V${y.toFixed(1)}${Array.from({ length: 54 }, (_, i) => `L${1930 - (i + 1) * 36} ${(y + (i % 2 ? 0 : 20)).toFixed(1)}`).join('')}L-10 ${y.toFixed(1)}Z`;
function ThreadWorld({ t, k, y }: { t: number; k: number; y: number }) {
	const base = high(EDGE[0]);
	return <Sewing w={1920} h={1080} cloth={CLOTH} paint={(g) => {
		CLOUDS.forEach(([x, up, s], i) => { const cy = at(t, base + up); if (cy < -260 || cy > 1340) return; const pts = curve(cloud(960, 540, s), 10, true); const path = (q: Pen) => { q.beginPath(); pts.forEach((p) => q.lineTo(...p)); q.closePath(); }; lay(g, satin(`cloud edge ${i}`, (q) => { path(q); q.lineWidth = 15; q.stroke(); }, { angle: 0.9, longest: 34 }), { colour: LIME, w: 6.4, move: [x - 960, cy - 540] }); lay(g, satin(`cloud ${i}`, (q) => { path(q); q.fill(); }, { angle: 0.08, longest: 76 }), { colour: CREAM, pale: 0.16, high: 0.5, move: [x - 960, cy - 540] }); });
		for (let i = 0; i < 22; i++) { const x = 60 + 1800 * rand(i + 5), sy = at(t, base + 60 + 1450 * rand(i + 30)), m = 9 + 8 * rand(i); if (sy > -30 && sy < 1110) for (const [a, b] of [[m, 0], [0, m], [m * 0.6, m * 0.6], [m * 0.6, -m * 0.6]]) stitch(g, [x - a, sy - b], [x + a, sy + b], 4.6, CREAM, { high: 0.6, pale: 0.2, seed: i }); }
		for (let i = 0; i < 33; i++) stitch(g, [8 + i * 60, y - 26], [42 + i * 60, y - 26], 6.4, LIME, { seed: i }); // the hem is sewn
		void k; void crosses;
	}} />;
}
const ragged = (y: number, deep = 26, seed = 2): string => `M-10 -300H1930V${y.toFixed(1)}${Array.from({ length: 81 }, (_, i) => `L${(1920 - i * 24).toFixed(0)} ${(y + deep * (rand(i * 1.7 + seed) - 0.5) + deep * 0.8 * Math.sin(i * 0.5 + seed)).toFixed(1)}`).join('')}Z`;
function PrintWorld({ t, k }: { t: number; k: number }) {
	const base = high(EDGE[1]), sheet = Math.round(k * 12);
	const sun = { x: 1290, y: at(t, base + 720), r: 400 };
	const stars = Array.from({ length: 30 }, (_, i) => ({ x: 50 + 1820 * rand(i), y: at(t, base + 40 + 1600 * rand(i + 40)), r: 6 + 11 * rand(i + 80) ** 2 }));
	const spark = (x: number, y: number, r: number) => `M${x} ${y - r * 2.2}Q${x} ${y} ${x + r * 2.2} ${y}Q${x} ${y} ${x} ${y + r * 2.2}Q${x} ${y} ${x - r * 2.2} ${y}Q${x} ${y} ${x} ${y - r * 2.2}Z`;
	return (
		<Stock w={1920} h={1080} colour={STOCK} seed={sheet % 5}>
			<Pass ink={INKS[0]} off={misprint(sheet, 0)} seed={sheet}><Art><circle cx={sun.x} cy={sun.y} r={sun.r} /></Art></Pass>
			<Pass ink={INKS[1]} off={misprint(sheet, 1)} seed={sheet + 10}><Dots w={1920} h={1080} pitch={16} angle={24} tone={(x, y) => { const d = Math.hypot(x * 1920 - sun.x, y * 1080 - sun.y); return d < sun.r ? clamp((y * 1080 - sun.y + 190) / 640) * 0.9 : 0.5 - 0.14 * Math.sin(x * 5 + 1); }} /><Art>{stars.map((s, i) => <path key={i} d={spark(s.x, s.y, s.r)} fill="#fff" />)}</Art></Pass>
			<Pass ink={INKS[2]} off={misprint(sheet, 2)} seed={sheet + 20}><Art>{stars.filter((_, i) => i % 3 === 0).map((s, i) => <path key={i} d={spark(s.x, s.y, s.r * 0.6)} />)}{[[260, 330, 1.1], [520, 1050, 1.3], [1620, 1330, 1]].map(([x, up, s], i) => { const pts = curve(cloud(x, at(t, base + up), s), 12, true); return <path key={i} d={`M${pts.map((p) => p.map((v) => v.toFixed(0)).join(' ')).join('L')}Z`} />; })}</Art></Pass>
		</Stock>
	);
}
const SPACE = Array.from({ length: 150 }, (_, i) => ({ x: 1920 * rand(i), y: rand(i + 500), r: 0.8 + 2.2 * rand(i + 900) ** 4, deep: 0.16 + 0.84 * rand(i + 1300) ** 2 }));
/** Stars fall past while it burns, and hang there once it has stopped. */
function SpaceWorld({ t }: { t: number }) {
	const far = t < CUTOFF ? high(t) - high(EDGE[4]) : high(CUTOFF) - high(EDGE[4]) + 520 * (1 - Math.exp(-(t - CUTOFF) * 1.6)) + 12 * (t - CUTOFF);
	return <div data-scenery="" style={{ position: 'absolute', inset: 0, background: '#000' }}>{SPACE.map((s, i) => <div key={i} style={{ position: 'absolute', left: s.x, top: ((((s.y * 1200 + far * s.deep * 0.7) % 1200) + 1200) % 1200) - 60, width: s.r * 2, height: s.r * 2, borderRadius: '50%', background: '#E8ECF6', opacity: (0.25 + 0.6 * s.deep) * (1 - 0.75 * clamp((t - DRIFT) / 1.2)) }} />)}</div>;
}

// ---------------------------------------------------------------- letting go
/** Drifting off: which way, how it turns, and how long ago it let go. Nothing up here slows down. */
const off = (t: number, when: number, way: V3, spin: V3): [V3, V3] => { const s = Math.max(0, t - when); const g = s + 0.12 * (1 - Math.exp(-s * 6)); return [way.map((v) => v * g) as V3, spin.map((v) => v * s) as V3]; };
function parts(t: number): SteelProps {
	return {
		lit: [1 - clamp((t - CUTOFF) * 9), 1 - clamp((t - CUTOFF - 0.05) * 9)], burn: 0, nozzle: 1,
		loose: {
			fins: [off(t, FINS, [5.2, -1.6, 1.4], [0.5, 0.9, -0.7]), off(t, FINS + 0.1, [-5.0, -1.9, 1.0], [0.4, -0.8, 0.6])],
			bars: WHEN.map((_, i) => off(t, BARS + i * 0.1, [(barX(i) * 9.5), -2.6 + 2.2 * rand(i + 2), 8 + 3 * rand(i)], [1.2 * (rand(i) - 0.5) * 2, 1.1 * (rand(i + 4) - 0.5) * 2, 0.9 * (rand(i + 7) - 0.5) * 2])),
			body: off(t, BODY, [0.5, -5.4, -9], [1.15, 0.22, 0.16]),
		},
	};
}

export default scene({
	sound: ({ len }) => {
		const phrase = (from: number, i: number): Heard[] => WHEN.flatMap((d, n) => player(i, from + d / 2, 24 + NOTE[n], 0.95).map((h) => ({ ...h, ...('x' in h && typeof h.x === 'number' ? { x: 0.3 + 0.08 * n } : {}) }) as Heard));
		const far = (s: number, semi: number, x: number, force = 0.3) => strike(s, 'steel', { semi, size: 0.14, force, ring: 0.9, x, z: 0.85, room: 'hall' as const });
		return [
			// Home, at last: the note the film has owed us since the pffft, in all six materials at once.
			hit(0.004, 1, { build: 0, breath: 0, of: 'steel', room: 'hall' }), ...[0, 1, 2, 3, 4, 5].flatMap((i) => player(i, 0.004, 24, 0.9)), ...[0, 7, 12, 16, 19, 24].map((n, i) => strike(0.01 + i * 0.012, 'string', { semi: 12 + n, size: 0.6, force: 0.8, ring: 2, x: 0.3 + 0.08 * i, room: 'hall' })),
			// The roar: air at its real speed, and under it a note that climbs.
			air(0, CUTOFF, (t) => high(t) / 1500, { size: 1, gain: 1.25, x: 0.5, z: 0.1, room: 'hall' }), rub(0, CUTOFF, 'brush', (t) => high(t) / 1700 + t * 0.5, { gain: 1.5, room: 'hall' }),
			tone(0.02, CUTOFF, { level: (t) => 0.4 * clamp(t * 9) * (0.85 + 0.15 * Math.sin(t * 55)), pitch: (t) => -12 + 12 * (t / CUTOFF) ** 1.6, edge: 0.6, room: 'hall' }),
			// The tune, twice as fast, once in every world, on what that world is made of; and a seam each time an edge goes by.
			phrase(0.5, 0), ...EDGE.slice(0, 4).map((s, i) => phrase(s, i + 1)),
			rub(0.1, 1.4, 'pencil', (t) => 1.5 * t, { gain: 0.7, room: 'table' }), rub(EDGE[0] - 0.12, EDGE[0] + 0.25, 'cloth', (t) => 2.6 * (t - EDGE[0] + 0.12), { gain: 2, room: 'cloth' }),
			rub(EDGE[1] - 0.1, EDGE[1] + 0.25, 'paper', (t) => 3.2 * (t - EDGE[1] + 0.1), { gain: 2, room: 'tape' }), strike(EDGE[1], 'skin', { size: 1, force: 0.9, room: 'tape' }), strike(EDGE[2], 'paper', { size: 1, force: 1, room: 'stage' }), strike(EDGE[2], 'wood', { size: 0.9, force: 0.7, room: 'stage' }),
			...[0, 1, 2, 3].map((i) => strike(EDGE[3] + i * 0.05, 'bubble', { semi: 12 + 5 * i, size: 0.5, force: 0.8, ring: 1.8, x: 0.3 + 0.13 * i, room: 'glow' })), strike(EDGE[4], 'steel', { semi: 0, size: 0.9, force: 1, ring: 1.4, room: 'hall' }), strike(EDGE[4], 'steel', { semi: 24, size: 0.4, force: 0.7, ring: 1, room: 'hall' }),
			glow(EDGE[2], CUTOFF, (t) => 0.2 + 0.7 * ((t - EDGE[2]) / (CUTOFF - EDGE[2])) ** 1.4, { gain: 1.1, room: 'hall' }),
			// Space. What lets go is heard through the metal it lets go of, if at all.
			far(FINS, 31, 0.66, 0.34), far(FINS + 0.1, 28, 0.34, 0.3), ...WHEN.map((_, i) => far(BARS + i * 0.1, 24 + NOTE[i], 0.38 + 0.05 * i, 0.22)), far(BODY, 12, 0.5, 0.34),
		].flat().filter((h) => h.at < len);
	},
	music: () => ({ beat: 'driving', beatTo: CUTOFF, chords: [[0, [0, 7, 12, 16, 19]], [1.5, [-3, 4, 9, 12, 16]], [2.5, [-7, 5, 9, 12, 16]], [3.5, [2, 9, 12, 17, 21]], [4.5, [-5, 2, 7, 11, 14]], [5.5, [0, 7, 12, 16, 19]]], energy: [[0, 4], [CUTOFF, 0]], hush: [[CUTOFF + 0.02, FINS - 0.01], [8.7, END]], fader: [[0, 1], [5.5, 1.12], [CUTOFF, 1.12], [CUTOFF + 0.05, 0.7]] }),
	draw: ({ t, now }) => {
		const k = held(now);
		const shake = t < CUTOFF ? 7 * Math.exp(-t * 1.6) + 2.2 + 3.4 * (t / CUTOFF) ** 2 : 0;
		const [jx, jy] = [shake * Math.sin(t * 97), shake * Math.cos(t * 113)];
		const sway = t < CUTOFF ? 2.6 * Math.sin(t * 5.2) * clamp(t * 2) : 0;
		const look: Look = looks(t, [[0, 0, -0.95], [0.5, 0, -0.95], [1.6, -0.7, -0.6], [2.6, 0.75, -0.4], [3.6, 0.9, -0.3], [4.6, 0, -0.95], [CUTOFF + 0.12, 0, 0], [FINS + 0.1, 0.9, 0.7], [BARS, 0, 0.95], [BODY + 0.15, 0, 0.95], [BODY + 0.75, 0, 0]]);
		const p = { x: X + jx, y: Y + jy, w: W, look, lids: blink(t, 0.04, 2.2, 5.05), bars: WHEN.map((d) => { const s = ((t * 2) % 1.5) / 1; return 0.55 + 0.45 * Math.exp(-Math.abs(s - d) * 9); }), fins: 1, turn: sway };
		const y = EDGE.map((_, j) => edgeY(t, j));
		const inView = (j: number) => (j < 0 || y[j] > -340) && (j + 1 > 4 || y[j + 1] < 1120); // world j + 1, between its own edge and the next one's
		const layer = (j: number, clip: string | undefined, children: React.ReactNode, shadow = true) => <div key={j} style={{ position: 'absolute', inset: 0, filter: clip && shadow && y[j] < 1120 ? 'drop-shadow(0 14px 16px rgb(0 0 0 / .42))' : undefined }}><div style={{ position: 'absolute', inset: 0, clipPath: clip && y[j] < 1130 ? `path('${clip}')` : undefined }}>{children}</div></div>;
		const straight = (v: number) => `M-10 -300H1930V${v.toFixed(1)}H-10Z`;
		const alone = t >= EDGE[4];
		// Up here the camera comes to the eyes: they end in the middle of the frame, as large as the logo begins.
		const z = ease.camera(clamp((t - DRIFT) / 1.75)), w = lerp(W, 1000, z);
		const steel = { ...p, w, y: lerp(Y + jy, 540 + 0.285 * 1000, z), x: lerp(X + jx, X, z), bars: [1, 1, 1, 1, 1, 1], lids: blink(t, 8.55), turn: t < CUTOFF ? sway : flow(t, [[CUTOFF, 2.6 * Math.sin(CUTOFF * 5.2)], [7.4, 5], [9.7, 0]]) };
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#000' }}>
				{inView(-1) && <><InkWorld t={t} k={k} /><Sketch w={1920} h={1080}>{inkFire(k)}<InkThing t={k} {...p} /></Sketch></>}
				{inView(0) && layer(0, hem(y[0]), <><ThreadWorld t={t} k={k} y={y[0]} /><ThreadThing t={k} {...p} under={(g) => sewnFire(g, k)} /></>)}
				{inView(1) && <>{layer(1, ragged(y[1] + 15, 30, 5), <div style={{ position: 'absolute', inset: 0, background: '#FFFDF6' }} />)}{layer(1, ragged(y[1]), <><PrintWorld t={t} k={k} /><PrintThing t={k} {...p} under={printFire(k)} more={innerFire(k)} /></>, false)}</>}
				{inView(2) && layer(2, straight(y[2]), <><div style={{ position: 'absolute', inset: 0, background: '#1a2a5c' }} /><CardThing t={k} {...p} nozzle={1} sky={{ drift: (high(t) - high(EDGE[2])) / 190 }}><CardFire t={k} /></CardThing><div style={{ position: 'absolute', left: 0, right: 0, top: y[2] - 9, height: 9, background: '#8FA3DC' }} /></>)}
				{inView(3) && <><Pour w={1920} h={1080} t={t * 1.6} level={y[3] / 1080} colours={HOT} drips={12} seed={7} thick={1.2} />{layer(3, straight(y[3]), <><Balls w={1920} h={1080} t={t} colours={['#FF2E9A', '#FF9AD2', '#FF5FB0', '#FF8A4D']} focus={0.5} balls={Array.from({ length: 14 }, (_, i) => ({ x: 1920 * rand(i + 2), y: at(t, high(EDGE[3]) + 120 + 1900 * rand(i + 20)), r: 34 + 90 * rand(i + 50) ** 2, z: rand(i + 70) })).filter((b) => Math.abs(b.x - X) > 330)} /><GlossThing t={t} {...p}><GlossFire t={t} /></GlossThing></>, false)}</>}
				{(alone || inView(4)) && layer(4, straight(y[4]), <><SpaceWorld t={t} /><SteelFire t={t} k={clamp((CUTOFF - t) * 22)} /><SteelThing t={t} {...steel} more={t < CUTOFF ? { nozzle: 1, burn: 1 } : parts(t)} />{!alone || y[4] < 1120 ? <div style={{ position: 'absolute', left: 0, right: 0, top: y[4] - 3, height: 3, background: '#DfE4EE' }} /> : null}</>, false)}
				{t < 0.2 && <div data-scenery="" style={{ position: 'absolute', inset: 0, background: '#fff', opacity: 0.8 * Math.exp(-t * 22) }} />}
			</div>
		);
	},
});
