// 6. Steel and glass in the dark. One strip of light is all there is to see by. Six bars come down into their slots, half as fast as anybody has sung it yet;
// two lenses lock and light up; and we draw back until the finished thing stands before us.
import { air, clamp, ease, flow, flowTo, glow, lerp, notches, rub, scene, snap, strike, tone } from 'mgs';
import { AreaLight, Bloom, DepthOfField, EffectComposer, Environment, Lightformer, memo, N8AO, roundedRect, slab, THREE, Three, TrueTone, View } from 'mgs/3d';
import { barX, CORNER, EYE, FIN, FOOT, HIGH, looks, NOTE, TALL, THICK, type Look, type ThingProps } from './thing.ts';

type V3 = [number, number, number];
export const ACID = '#D7FF3A', INK = '#0E0E10';
const FRAME = { w: 1920, h: 1080 } as Parameters<typeof Three>[0]['f'];

// ---------------------------------------------------------------- surfaces
/** Brushed metal: fine scratches along x, as a map of where it is smoother. */
const brushed = () => memo('brushed steel', () => {
	const c = document.createElement('canvas');
	[c.width, c.height] = [1024, 1024];
	const g = c.getContext('2d')!;
	g.fillStyle = '#9a9a9a';
	g.fillRect(0, 0, 1024, 1024);
	for (let i = 0; i < 5200; i++) { const q = (n: number) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }; const v = Math.round(120 + 90 * (q(1) - 0.5) * 2); g.fillStyle = `rgb(${v} ${v} ${v} / ${0.1 + 0.25 * q(2)})`; g.fillRect(q(3) * 1024 - 200, q(4) * 1024, 120 + q(5) * 700, 0.6 + q(6)); }
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(0.22, 0.22);
	t.anisotropy = 8;
	return t;
});
const Hull = () => <meshPhysicalMaterial color="#33363b" metalness={1} roughness={0.6} roughnessMap={brushed()} anisotropy={0.6} />;
export const Steel = ({ ring = 0 }: { ring?: number }) => <meshPhysicalMaterial color="#d3d6dc" metalness={1} roughness={0.27} emissive={ACID} emissiveIntensity={ring} />;
const Glass = () => <meshPhysicalMaterial color="#0b0c0e" roughness={0.16} metalness={0.1} clearcoat={1} clearcoatRoughness={0.08} />;

// ---------------------------------------------------------------- the Thing, machined. Ten units wide, like the others
const lathe = (key: string, pts: [number, number][]) => memo(`lathe ${key}`, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 128).rotateX(Math.PI / 2));
/** Fine rays, as on the blades behind a lens. */
const rays = () => memo('steel rays', () => { const c = document.createElement('canvas'); [c.width, c.height] = [512, 512]; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); for (let i = 0; i < 700; i++) { const q = (n: number) => { const v = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return v - Math.floor(v); }; g.rotate((2 * Math.PI) / 700); g.fillStyle = `rgb(255 255 255 / ${0.08 + 0.5 * q(1) * q(2)})`; g.fillRect(110 + 40 * q(3), -0.7, 146 - 30 * q(4), 1.4); } const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; });
/** One eye: a steel ring, dark glass with blades behind it, and a light of its own. */
function Lens({ at, lit, look, turn = 0, lids = 0 }: { at: V3; lit: number; look: Look; turn?: number; lids?: number }) {
	const R = EYE.r * 10;
	const open = 1 - lids;
	return (
		<group position={at} rotation={[0, 0, turn]}>
			<mesh geometry={lathe('barrel', [[R * 0.9, -1.2], [R * 0.9, 0.16], [R * 0.915, 0.27], [R * 0.955, 0.33], [R * 0.995, 0.27], [R, 0.16], [R, -1.2]])} castShadow><meshPhysicalMaterial color="#8b9098" metalness={1} roughness={0.3} /></mesh>
			{Array.from({ length: 24 }, (_, i) => <mesh key={i} rotation={[0, 0, (i / 24) * Math.PI * 2]} position={[Math.cos((i / 24) * Math.PI * 2) * R * 0.997, Math.sin((i / 24) * Math.PI * 2) * R * 0.997, -0.1]}><boxGeometry args={[0.05, 0.07, 0.4]} /><meshPhysicalMaterial color="#5a5e66" metalness={1} roughness={0.4} /></mesh>)}
			<mesh position={[0, 0, 0.02]}><circleGeometry args={[R * 0.905, 96]} /><meshBasicMaterial color="#030304" /></mesh>
			<mesh position={[0, 0, 0.03]}><circleGeometry args={[R * 0.9, 96]} /><meshBasicMaterial map={rays()} color={new THREE.Color('#9aa3b5').multiplyScalar(0.2 * (1 - lit))} transparent blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
			<group rotation={[0, 0, -turn]}>
				<mesh position={[0, 0, 0.05]} scale={[1, Math.max(0.02, open), 1]}><circleGeometry args={[R * 0.9, 96]} /><meshBasicMaterial color={new THREE.Color(ACID).multiplyScalar(1.02)} transparent opacity={lit} /></mesh>
				<mesh position={[look[0] * EYE.reach * 10, -look[1] * EYE.reach * 10 * open, 0.07]} scale={[1, Math.max(0.02, open), 1]}><circleGeometry args={[EYE.pupil * 10, 96]} /><meshBasicMaterial color={lit > 0.02 ? INK : '#000'} transparent opacity={Math.max(clamp(lit * 6), 0.6)} /></mesh>
			</group>
			<mesh geometry={memo('steel dome', () => { const S = R * 1.5, a = Math.asin((R * 0.9) / S); return new THREE.SphereGeometry(S, 64, 24, 0, Math.PI * 2, 0, a).rotateX(Math.PI / 2).translate(0, 0, -S * Math.cos(a) + 0.16); })} renderOrder={5}><meshPhysicalMaterial color="#000" roughness={0.06} clearcoat={1} clearcoatRoughness={0.04} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
		</group>
	);
}
export interface SteelProps {
	look?: Look; lids?: number;
	/** how tall each bar is, 0 to 1, how far each still is from its slot, in units, and how it rings */
	bars?: number[]; off?: number[]; ring?: number[];
	/** how brightly each eye shines, how far each lens still is from home and turned */
	lit?: [number, number]; lens?: [number, number][];
	/** 0 folded behind, 1 out */
	fins?: number; nozzle?: number; burn?: number; letters?: boolean;
	/** parts that have let go: [x, y, z, turn] added to each */
	loose?: { fins?: [V3, V3][]; bars?: [V3, V3][]; body?: [V3, V3]; eyes?: [V3, V3] };
}
export function Rocket({ look = [0, 0], lids = 0, bars = HIGH.map(() => 1), off = [], ring = [], lit = [1, 1], lens = [[0, 0], [0, 0]], fins = 1, nozzle = 1, burn = 0, letters = false, loose = {} }: SteelProps) {
	const S = 10, t = 0.9;
	const fin = memo('steel fin', () => { const p = new THREE.Shape(); const q = FIN.map(([a, b]): [number, number] => [(a - 0.5) * S * 0.98, -b * S]); p.moveTo(...q[0]); p.lineTo(...q[1]); p.lineTo(...q[2]); p.closePath(); return new THREE.ExtrudeGeometry(p, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 4 }).translate(0, 0, -0.14); });
	const body = loose.body ?? [[0, 0, 0], [0, 0, 0]], eyes = loose.eyes ?? [[0, 0, 0], [0, 0, 0]];
	return (
		<group>
			{fins > 0.004 && [1, -1].map((s, i) => { const [p, q] = loose.fins?.[i] ?? [[0, 0, 0], [0, 0, 0]]; return (
				<group key={s} position={[s * 0.5 * S + p[0], p[1], -0.42 + p[2]]} rotation={q as V3}><group rotation={[0, (s > 0 ? 0 : Math.PI) + (1 - fins) * Math.PI * 0.96 * (s > 0 ? 1 : -1), 0]}>
					<mesh geometry={fin} castShadow receiveShadow><meshPhysicalMaterial color="#a9aeb6" metalness={1} roughness={0.34} /></mesh>
					{[[0.17, -0.62], [0.2, -1.5], [0.2, -2.35]].map(([a, b], k) => <mesh key={k} position={[a, b, s > 0 ? 0.09 : -0.17]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.06, 20]} /><Steel /></mesh>)}
				</group></group>
			); })}
			<group position={body[0]} rotation={body[1]}>
				<mesh geometry={slab(S, S * TALL, S * CORNER, t, 0.07)} position={[0, 0, 0]} castShadow receiveShadow><Hull /></mesh>
				<mesh geometry={slab(S - 0.46, S * TALL - 0.46, S * CORNER - 0.2, 0.2, 0.035)} position={[0, 0, 0.06]} castShadow receiveShadow><Glass /></mesh>
				{[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b], i) => <group key={i} position={[a * (S / 2 - 0.42), b * ((S * TALL) / 2 - 0.42), 0.085]} rotation={[0, 0, i * 0.9 + 0.4]}><mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13, 0.13, 0.07, 28]} /><Steel /></mesh><mesh position={[0, 0, 0.037]}><boxGeometry args={[0.19, 0.03, 0.01]} /><meshBasicMaterial color="#050505" /></mesh></group>)}
				{!letters && HIGH.map((h, i) => <mesh key={i} geometry={memo(`slot ${i}`, () => new THREE.ShapeGeometry(roundedRect(THICK * S + 0.1, h * S + 0.1, 0.17), 12))} position={[barX(i) * S, (-FOOT + h / 2) * S, 0.065]}><meshStandardMaterial color="#020203" roughness={0.85} /></mesh>)}
				{nozzle > 0 && <group position={[0, (-TALL / 2) * S, -0.45]}><mesh geometry={memo('steel bell', () => new THREE.LatheGeometry([[0.62, 0.1], [0.7, 0.02], [0.72, -0.14], [0.95, -0.5], [1.28, -0.86], [1.34, -0.9], [1.24, -0.88], [0.9, -0.5], [0.6, -0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 96))}><meshPhysicalMaterial color="#8f949c" metalness={1} roughness={0.32} side={THREE.DoubleSide} /></mesh><mesh position={[0, -0.82, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[1.18, 64]} /><meshBasicMaterial color={new THREE.Color(ACID).multiplyScalar(1.6 * burn)} side={THREE.DoubleSide} transparent opacity={clamp(burn * 2)} /></mesh><mesh position={[0, -1.9, 0.5]}><planeGeometry args={[7, 5]} /><meshBasicMaterial map={memo('steel glow', () => { const c = document.createElement('canvas'); [c.width, c.height] = [256, 256]; const g = c.getContext('2d')!; const q = g.createRadialGradient(128, 96, 0, 128, 128, 128); q.addColorStop(0, 'rgb(246 255 206)'); q.addColorStop(0.18, 'rgb(215 255 58 / .75)'); q.addColorStop(0.5, 'rgb(150 190 20 / .2)'); q.addColorStop(1, 'rgb(0 0 0 / 0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })} color={new THREE.Color('#fff').multiplyScalar(burn)} transparent blending={THREE.AdditiveBlending} depthWrite={false} /></mesh><pointLight position={[0, -1.6, 0.6]} color={ACID} intensity={26 * burn} distance={9} decay={1.6} /></group>}
			</group>
			{!letters && HIGH.map((h, i) => { const [p, q] = loose.bars?.[i] ?? [[0, 0, 0], [0, 0, 0]]; const k = bars[i] ?? 1; return k > 0.02 && (off[i] ?? 0) < 30 && <group key={i} position={[barX(i) * S + p[0], (-FOOT + (h * k) / 2) * S + p[1], 0.5 + (off[i] ?? 0) + p[2]]} rotation={q as V3}><mesh geometry={slab(THICK * S, h * S, 0.13, 0.5, 0.035)} scale={[1, k, 1]} rotation={[-0.045, 0, 0]} castShadow receiveShadow><Steel ring={ring[i] ?? 0} /></mesh></group>; })}
			<group position={eyes[0]} rotation={eyes[1]}>{[-1, 1].map((s, i) => <Lens key={s} at={[s * EYE.dx * S, -EYE.y * S, 0.34 + i * 0.2 + lens[i][0]]} lit={lit[i]} look={look} turn={lens[i][1]} lids={lids} />)}</group>
		</group>
	);
}
/** The studio: nothing of it is seen, only what it does to metal and glass. `strip` is where the narrow light is. */
export function Night({ strip, k = 1, box = 0.1, room = 0.25, show = 0, front = 0, shadows = true }: { strip: number; k?: number; box?: number; room?: number; show?: number; /** 0 for a camera that looks across it, 1 for one that stands before it */ front?: number; shadows?: boolean }) {
	return (
		<>
			<ambientLight intensity={0.1 * room} />
			<directionalLight position={[-6, 9, 9]} intensity={Math.max(0, box - 0.2) * 0.9} castShadow={shadows} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={6} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-near={0.5} shadow-camera-far={40} />
			<AreaLight at={[-3, 9.5, 5]} w={13} h={3.4} power={7 * box} color="#eef3ff" /><AreaLight at={[13, 1, 3]} w={3} h={10} power={5 * box} color="#dfe8ff" />
			<AreaLight at={[strip, 0, 4.2]} to={[strip, 0, 0]} w={0.34} h={15} power={15 * k} color="#f4f7ff" />
			<AreaLight at={[-12, -3, -5]} to={[-7, 0, 0]} w={2} h={12} power={26 * box} color="#e6edff" /><AreaLight at={[4, 10, -6]} to={[2, 4, 0]} w={14} h={1.5} power={22 * box} color="#e6edff" />
			<Environment resolution={256} frames={Infinity}>
				<color attach="background" args={['#000000']} />
				<Lightformer form="rect" intensity={0.95 * room * (1 - front)} position={[-2, -3, 12]} scale={[18, 9, 1]} />
				{/* from straight ahead flat glass shows only what is behind the camera: next to nothing, and above that the edge of a soft box */}
				<Lightformer form="rect" intensity={2.1 * front} position={[0, 2.35, 14]} scale={[26, 3.4, 1]} color="#eef2ff" /><Lightformer form="rect" intensity={0.1 * front} position={[0, -3, 14]} scale={[26, 7, 1]} />
				<Lightformer form="rect" intensity={4.2 * k} position={[strip, 0, 5]} scale={[0.5, 16, 1]} />
				<Lightformer form="rect" intensity={3.4 * show} position={[13, 1.5, 4.5]} rotation-y={-Math.PI * 0.6} scale={[7, 12, 1]} color="#f3f6ff" /><Lightformer form="rect" intensity={2.2 * show} position={[3, 11, 7]} rotation-x={Math.PI * 0.62} scale={[16, 3, 1]} />
				<Lightformer form="rect" intensity={1.5 * room} position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[16, 4, 1]} /><Lightformer form="rect" intensity={1.0 * room} position={[-9, 2, 1]} rotation-y={Math.PI / 2} scale={[4, 10, 1]} /><Lightformer form="rect" intensity={0.7 * room} position={[9, 0, 2]} rotation-y={-Math.PI / 2} scale={[3, 9, 1]} /><Lightformer form="rect" intensity={0.35 * room} position={[0, -7, 3]} rotation-x={-Math.PI / 2} scale={[14, 3, 1]} />
			</Environment>
		</>
	);
}
/** How the finished one is lit, here at the end and in every shot after. */
export const DONE = { strip: 5.4, k: 0.5, box: 0.85, room: 1, show: 0.8, front: 1 };
export function Thing({ t, x, y, w, look, lids, bars, fins = 0, turn = 0, more = {}, children }: ThingProps & { more?: SteelProps; children?: React.ReactNode }) {
	return <Three f={FRAME} t={t}><View f={FRAME} fov={10.29} at={[0, 0, 60]} to={[0, 0, 0]} /><Night {...DONE} shadows={false} /><group position={[(x - 960) / 100, (540 - y) / 100, 0]} rotation={[0, 0, (-turn * Math.PI) / 180]} scale={w / 1000}><Rocket look={look} lids={lids} bars={bars} fins={fins} nozzle={fins} {...more} />{children}</group></Three>;
}
export const Ground = () => <div style={{ position: 'absolute', inset: 0, background: '#000' }} />;

// ---------------------------------------------------------------- when
const DROP = 0.5, SWEEP = [0.75, 3.4], WORDS = 1.0, BARS = [3, 3.5, 4, 4.5, 5, 6], TURN = [6.4, 6.95], LIT = [7, 7.3], BACK = 7.55, FINS = 8.55, END = 10;
const strip = (t: number) => (t < 3.4 ? flow(t, [[SWEEP[0], -8.5], [1.9, -1.6], [SWEEP[1], 8.5]]) : flow(t, [[3.4, 8.5], [4.6, 2.5], [6.2, -5.5], [8.0, -2], [END, DONE.strip]]));
const barOff = (t: number, i: number) => (t < BARS[i] - 0.6 ? 99 : 7.5 * (1 - snap(t, BARS[i], 0.6)));
const ringing = (t: number, i: number) => (t < BARS[i] ? 0 : 1.25 * Math.exp(-(t - BARS[i]) / 0.28));
const turned = (t: number, i: 0 | 1) => (1 - ease.move(clamp((t - TURN[0] - i * 0.07) / (TURN[1] - TURN[0] - 0.07)))) * Math.PI * 0.55;
const unfolded = (t: number) => { const p = clamp((t - FINS + 0.75) / 0.75); return p < 1 ? p ** 2.1 : 1 - 0.03 * Math.exp(-(t - FINS) * 9) * Math.sin((t - FINS) * 40); };
const burning = (t: number) => ease.move(clamp((t - 8.7) / 1.3)) * (0.75 + 0.1 * Math.sin(t * 47) + 0.06 * Math.sin(t * 83));

/** Where we stand: how much of it we see from top to bottom, how long the lens is, from which side, and what we look at. The last stop is the next shot's. */
const HEIGHT = 10.8 / 1.2, AIM: V3 = [0, 0.7 / 1.2, 0];
function eye(t: number): { at: V3; to: V3; fov: number } {
	const tall = Math.exp(flow(t, [[0.6, Math.log(3.5)], [2.6, Math.log(3.5)], [3.4, Math.log(4.1)], [4.7, Math.log(4.7)], [6.2, Math.log(5.2)], [7.4, Math.log(5.2)], [9.75, Math.log(HEIGHT)]]));
	const fov = flow(t, [[0.6, 30], [7.4, 30], [9.75, 10.29]]);
	const from = flowTo(t, [[0.6, -0.5, -0.78, 0.36], [2.6, -0.42, -0.8, 0.46], [4.0, -0.5, -0.74, 0.62], [5.0, -0.34, -0.7, 0.7], [6.2, 0.24, -0.52, 0.86], [7.4, 0.2, -0.16, 0.98], [9.75, 0, 0, 1]]);
	const to = flowTo(t, [[0.6, -3.5, -2.3, 0.2], [2.6, -3.5, -1.5, 0.5], [3.4, -2.9, -1.3, 0.7], [4.2, -0.9, -1.0, 0.6], [5.0, 1.6, -0.7, 0.5], [6.0, 2.2, -0.1, 0.4], [6.6, 0.8, 0.9, 0.3], [7.4, 0, 1.75, 0.3], [9.75, ...AIM]]) as V3;
	const n = Math.hypot(...from), d = tall / (2 * Math.tan((fov * Math.PI) / 360));
	return { at: to.map((v, i) => v + (from[i] / n) * d) as V3, to, fov };
}

export default scene({
	sound: ({ len }) => [
		strike(DROP, 'steel', { semi: 43, size: 0.05, force: 0.3, ring: 0.9, x: 0.56, z: 0.5 }), // one drop of what is left falls somewhere
		glow(SWEEP[0], SWEEP[1], (t) => 0.62 * Math.exp(-(((strip(t) + 1.2) / 3.6) ** 2)), { x: (t) => 0.5 + strip(t) / 20, gain: 1 }), air(SWEEP[0], SWEEP[1], (t) => strip(t) / 15, { size: 0.8, gain: 1, z: 0.4 }),
		...[-4.6, -3.1, -1.4, 0.4, 2.4, 4.5].flatMap((x, i) => { for (let t = SWEEP[0]; t < SWEEP[1]; t += 1 / 240) if (strip(t) >= x) return [strike(t, 'glass', { tone: i % 4, size: 0.13 + 0.03 * (i % 3), force: 0.26, ring: 0.9, x: 0.2 + 0.1 * i, z: 0.45 })]; return []; }),
		// The tune at half its speed, in steel, with the air each bar pushes down into its slot.
		...BARS.flatMap((s, i) => [
			air(s - 0.6, s, (t) => (7.5 - Math.min(7.5, barOff(t, i))) / 9, { size: 0.55, gain: 1, x: 0.24 + 0.1 * i, z: 0.15 }),
			strike(s, 'steel', { semi: 12 + NOTE[i], size: 0.62, force: 0.85, ring: 1.5, x: 0.24 + 0.1 * i, z: 0.18 }), strike(s + 0.004, 'steel', { semi: 24 + NOTE[i], size: 0.36, force: 0.42, ring: 1, x: 0.24 + 0.1 * i, z: 0.3 }),
			strike(s, 'felt', { semi: i === 5 ? 0 : [-12, -5, -8, -3, -5][i], size: 1, force: i === 5 ? 0.9 : 0.42, ring: 1.4, z: 0.25 }), strike(s, 'stone', { size: 0.85, force: 0.35, x: 0.24 + 0.1 * i, z: 0.2 }),
		]),
		...notches(TURN[0], TURN[1] + 0.07, (t) => turned(t, 0), 0.11, 'steel', { size: 0.08, force: 0.42, x: 0.43, z: 0.12 }), ...notches(TURN[0] + 0.04, TURN[1] + 0.1, (t) => turned(t, 1) + 0.05, 0.11, 'steel', { size: 0.07, force: 0.36, x: 0.57, z: 0.12 }), strike(TURN[1] + 0.04, 'steel', { size: 0.5, force: 0.45, ring: 0.4, x: 0.5 }),
		// The logo's two notes: home, and the fifth above it.
		...LIT.flatMap((s, i) => [strike(s, 'glass', { semi: 24 + 7 * i, size: 0.5 - 0.05 * i, force: 0.8, ring: 1.9, x: 0.4 + 0.2 * i, z: 0.12 })]),
		glow(LIT[0], len, (t) => 0.5 * clamp((t - LIT[0]) * 2.5) * (0.6 + 0.4 * clamp((t - BACK) / 2)), { gain: 1 }),
		air(BACK, END - 0.1, (t) => eye(t).at[2] / 26, { size: 1, gain: 1.1, z: 0.35 }),
		air(FINS - 0.75, FINS, (t) => unfolded(t) * 0.6, { size: 0.45, gain: 1.1 }), ...[0.28, 0.72].map((x) => strike(FINS, 'steel', { semi: x < 0.5 ? 0 : 7, size: 0.8, force: 0.75, ring: 1.3, x, z: 0.2 })), rub(FINS - 0.5, FINS, 'chalk', (t) => 0.8 * unfolded(t), { gain: 0.25 }),
		// The engine wakes: a low note you feel first.
		tone(8.6, len, { level: (t) => 0.55 * burning(t), pitch: (t) => -12 + 0.12 * Math.sin(t * 47), edge: 0.45 }), rub(8.7, len, 'brush', (t) => 0.75 * ease.move(clamp((t - 8.7) / 1.3)) * t, { gain: 0.6 }),
	],
	music: ({ len }) => ({ chords: [[0, [0, 7, 12, 14, 19]], [4.4, [-3, 4, 7, 12, 16]], [6, [-7, 5, 9, 12, 16]], [LIT[0], [0, 7, 12, 14, 19]], [FINS, [-5, 2, 7, 12, 14]]], energy: [[0, 0], [SWEEP[0], 1], [BARS[0], 1.4], [BARS[5], 2.2], [TURN[0], 1.6], [BACK, 2.6], [9, 3.2]], hush: [[0, DROP - 0.01]], fader: [[0, 0.8], [2.8, 0.62], [LIT[0], 0.6], [len, 0.72]] }),
	draw: ({ t, f }) => {
		const cam = eye(t);
		const p = ease.move(clamp((t - BACK) / 2)), near = 1 - clamp((t - BACK) / 1.5);
		const look = looks(t, [[0, 0, 0], [LIT[1] + 0.2, 0, 0.1], [BACK + 0.45, 0, 0.15]]);
		const on = LIT.map((s) => ease.expo(clamp((t - s) / 0.4))) as [number, number];
		const lens = ([0, 1] as const).map((i): [number, number] => [1.1 * (1 - ease.move(clamp((t - TURN[0] + 0.5) / 0.9))), turned(t, i)]);
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#000' }}>
				{t > 0.55 && <Three f={f} t={t}>
					<View f={f} {...cam} />
					<Night strip={strip(t)} k={lerp(1, DONE.k, p) * clamp((t - 0.6) * 5)} box={lerp(0.05 + 0.09 * clamp((t - 2.6) / 2), DONE.box, p)} room={lerp(0.16 + 0.14 * clamp((t - 2.6) / 2), DONE.room, p)} show={DONE.show * p} front={p} />
					<Rocket look={look} lit={on} lens={lens} off={HIGH.map((_, i) => barOff(t, i))} ring={HIGH.map((_, i) => ringing(t, i))} fins={unfolded(t)} nozzle={1} burn={burning(t)} />
					<EffectComposer multisampling={4}>
						<N8AO aoRadius={0.9} intensity={2.2} distanceFalloff={1} quality="medium" />
						{near > 0.01 ? <DepthOfField target={cam.to} focalLength={0.03} bokehScale={3.2 * near} resolutionScale={1} /> : <></>}
						<Bloom intensity={0.45} luminanceThreshold={0.85} luminanceSmoothing={0.15} mipmapBlur radius={0.75} />
						<TrueTone />
					</EffectComposer>
				</Three>}
				<div data-scenery="" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 390, background: 'linear-gradient(0deg, rgb(0 0 0 / .86) 18%, rgb(0 0 0 / .5) 55%, transparent)', opacity: 1 - p }} />
				{t >= WORDS && t < BACK + 0.3 && <div data-text="Machine it." data-size={64} style={{ position: 'absolute', left: 0, right: 0, top: 902, textAlign: 'center', fontFamily: '"Instrument Sans"', fontWeight: 500, fontSize: 64, letterSpacing: '-0.022em', lineHeight: 1.1, color: '#F4F5F6', opacity: ease.expo(clamp((t - WORDS) / 0.6)) * (1 - clamp((t - BACK) / 0.25)) }}>Machine it.</div>}
			</div>
		);
	},
});
