// "Once upon a launch." A pop-up book on a desk, moved by hand twelve times a second and filmed through a macro lens: a paper workshop
// where somebody is hammering, a rocket of rolled paper, smoke of cotton wool, and a sky of pinholes with a lamp behind it.
import { air, bones, clamp, ease, flowTo, held, lerp, rand, rub, scene, STAND, strike, type P2, type Pose } from 'mgs';
import { Cut, Flap, flicker, Lamp, Letters, Macro, Made, memo, Printed, Puff, Rod, setLine, THREE, Thread, Three, touch, View } from 'mgs/3d';

type V3 = [number, number, number];
const C = { coral: '#E4573D', mustard: '#E7AE3F', cream: '#F6EFDF', teal: '#2F7A78', deep: '#1F5560', mint: '#8CC0AE', navy: '#2B4182', ink: '#2A211C' };
const W = 4.6, D = 5.2, PAGE = 0.25;

// ---------------------------------------------------------------- when
const OPEN = 1.75, SOMEBODY = 2.95, GO = 5.6, LAMPS = [6.2, 6.6, 7.0], FIRE = 7.4, LIFT = 7.9, DROP = 10.35, REST = 12.05;
const opened = (k: number) => ease.move(clamp((k - OPEN) / 1.15));
/** A piece stands up as the page it sits on opens, the far ones first, and shakes a little when it is up. */
const rise = (k: number, i: number) => { const p = clamp((opened(k) - 0.42 - i * 0.045) / 0.4); return p < 1 ? p * p * (3 - 2 * p) : 1 + 0.02 * Math.sin((k - OPEN) * 21 + i) * Math.exp(-(k - OPEN - 0.9) * 4); };
const stands = (k: number, at: number) => { const p = (k - at) / 0.34; return p <= 0 ? 0 : p < 1 ? 1 - (1 - p) ** 3 : 1 + 0.06 * Math.sin((k - at - 0.34) * 26) * Math.exp(-(k - at - 0.34) * 9); };
const BEAT = 0.5; // the hammer
const strokeOf = (k: number) => { const p = (((k - 0.25) / BEAT) % 1 + 1) % 1; return p < 0.62 ? ease.move(p / 0.62) : 1 - ((p - 0.62) / 0.38) ** 2; };
const taps = Array.from({ length: 7 }, (_, i) => 2.75 + i * BEAT);

// ---------------------------------------------------------------- the rocket and where it goes
const WAY: [number, number, number, number][] = [[LIFT, 1.95, 0, -0.1], [8.5, 1.95, 0.55, -0.1], [9.1, 1.85, 2.7, -0.2], [9.8, 1.3, 7.2, -0.6], [10.5, -0.6, 11.0, -1.6], [11.3, -3.3, 11.3, -2.4], [12.2, -3.9, 11.25, -2.5], [14.6, -3.8, 11.3, -2.5]];
const rocketAt = (k: number): V3 => flowTo(Math.max(LIFT, k), WAY) as V3;
const heading = (k: number) => { const [a, b] = [rocketAt(k - 0.08), rocketAt(k + 0.08)]; const going = Math.hypot(b[0] - a[0], b[1] - a[1]); const lean = Math.atan2(-(b[0] - a[0]), Math.max(0.05, b[1] - a[1])); return k < LIFT + 0.1 ? 0 : lerp(lean, -0.62, clamp((k - 10.5) / 1.1) * clamp(1.4 - going)); };

const FIN: [number, number][] = [[0, 0.05], [0.4, -0.2], [0.44, 0.14], [0.2, 0.56], [0, 0.74]];
function Rocket({ n, lit }: { n: number; lit: boolean }) {
	const flame = (k: number, long: number, wide: number): [number, number][] => Array.from({ length: 9 }, (_, i) => { const side = (i / 8 - 0.5) * 2; const tip = i % 2 ? 0.62 : 1; return [side * wide * (0.75 + 0.5 * rand(n * 3 + i + k)), -long * (1 - Math.abs(side) ** 1.5) * tip * (0.75 + 0.5 * rand(n * 7 + i * 2 + k)) - 0.02] as [number, number]; }).concat([[wide * 0.5, 0.06], [-wide * 0.5, 0.06]]);
	return (
		<group>
			<Rod a={[0, 0.06, 0]} b={[0, 0.26, 0]} r={0.23} r2={0.15} of="foil" color="#C9CED2" />
			<Rod a={[0, 0.22, 0]} b={[0, 1.55, 0]} r={0.345} r2={0.335} of="paper" color={C.cream} />
			<Rod a={[0, 0.42, 0]} b={[0, 0.55, 0]} r={0.352} r2={0.351} of="paper" color={C.coral} /><Rod a={[0, 0.6, 0]} b={[0, 0.635, 0]} r={0.35} r2={0.35} of="paper" color={C.deep} />
			<Rod a={[0, 1.53, 0]} b={[0, 2.22, 0]} r={0.358} r2={0.012} of="paper" color={C.coral} />
			<mesh position={[0, 1.12, 0.318]} castShadow><torusGeometry args={[0.15, 0.032, 14, 36]} /><Made of="card" color={C.deep} over={[1, 0.2]} /></mesh>
			<mesh position={[0, 1.12, 0.33]}><circleGeometry args={[0.145, 32]} /><Made of="paper" color="#BDE3EE" glow={0.22} over={[0.4, 0.4]} /></mesh><Rod a={[-0.06, 1.19, 0.34]} b={[0.01, 1.22, 0.34]} r={0.012} of="paper" color="#FFFFFF" round />
			{[0.35, 1.92, 3.49, 5.06].map((a, i) => <group key={i} rotation={[0, a, 0]}><Cut shape={FIN} color={C.coral} thick={0.045} position={[0.325, 0.22, 0.02]} /></group>)}
			{lit && [0, 1, 2].map((i) => <group key={i} rotation={[0, i * 1.05 + n * 0.4, 0]}><Cut shape={flame(i * 11, 1.05, 0.25)} thick={0.012} of="paper" color="#FF7A1C" glow={0.85} light="#FF5A0A" /><Cut shape={flame(i * 11 + 5, 0.62, 0.15)} thick={0.012} of="paper" color="#FFD34A" glow={1.05} light="#FFB020" position={[0, 0, 0.02]} /></group>)}
			<pointLight position={[0, -0.35, 0.3]} color="#FF9A45" intensity={lit ? 9 * flicker(n, 0.2) : 0} distance={7} decay={1.6} />
		</group>
	);
}

// ---------------------------------------------------------------- what stands on the pages
const board = (w: number, h: number): [number, number][] => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
const HILLS = {
	farL: 'M0 0V-1.55C-.7-1.3-1.5-2.35-2.4-2.2C-3.2-2.05-3.7-1.45-4.35-1.8V0Z', farR: 'M0 0V-1.55C.8-1.95 1.5-1.25 2.2-1.75C3-2.3 3.7-2.45 4.35-1.95V0Z',
	nearL: 'M0 0V-.75C-.8-1.05-1.7-.6-2.5-1.1C-3.3-1.55-3.8-1.1-4.4-1.25V0Z', nearR: 'M0 0V-.75C.7-.5 1.5-1.15 2.5-.95C3.3-.75 3.9-1.35 4.4-1.1V0Z',
};
const grass = (from: number, to: number, seed: number): [number, number][] => { const out: [number, number][] = [[from, 0]]; const n = Math.round(Math.abs(to - from) / 0.085); for (let i = 0; i <= n; i++) out.push([lerp(from, to, i / n), i % 2 ? 0.13 + 0.06 * rand(i + seed) : 0.3 + 0.26 * rand(i * 3 + seed) * (0.5 + 0.5 * Math.sin(i * 0.31 + seed))]); out.push([to, 0]); return out; };
const Tree = ({ x, z, h, up, color }: { x: number; z: number; h: number; up: number; color: string }) => <Flap up={up} position={[x, 0.01, z]}><Cut shape={[[-0.045, 0], [0.045, 0], [0.04, h * 0.4], [-0.04, h * 0.4]]} color="#8A5B38" /><Cut shape={`M0 ${-h}C${h * 0.34} ${-h * 0.75} ${h * 0.36} ${-h * 0.3} 0 ${-h * 0.2}C${-h * 0.36} ${-h * 0.3} ${-h * 0.34} ${-h * 0.75} 0 ${-h}Z`} color={color} position={[0, 0, 0.055]} /></Flap>;

const DARK = '#1C100A';
/** Whoever is in the workshop, as a shadow on the window: one arm goes up and comes down on something. */
function Hammering({ k }: { k: number }) {
	const s = strokeOf(k);
	const pose: Pose = { ...STAND, lean: 10 - 8 * s, round: 0.25, handL: [0.2, 0.4], handR: [0.24 - 0.16 * s, 0.44 + 0.46 * s], nod: 14 - 10 * s };
	const b = bones(pose);
	const H = 0.92;
	const q = (p: P2): V3 => [p[0] * H, p[1] * H, 0];
	const bar = (a: P2, c: P2, r: number, key: string) => <Rod key={key} a={q(a)} b={q(c)} r={r} of="paper" color={DARK} round />;
	const hand = q(b.armR[2]);
	return (
		<group>
			{bar(b.hip, b.chest, 0.05, 'b')}{bar(b.armR[0], b.armR[1], 0.024, 'r1')}{bar(b.armR[1], b.armR[2], 0.022, 'r2')}{bar(b.armL[0], b.armL[1], 0.024, 'l1')}{bar(b.armL[1], b.armL[2], 0.022, 'l2')}
			<mesh position={q(b.head)}><sphereGeometry args={[0.092, 20, 16]} /><Made of="paper" color={DARK} /></mesh>
			<Rod a={hand} b={[hand[0] + 0.13, hand[1] + 0.03 + 0.1 * s, 0]} r={0.014} of="paper" color={DARK} />
			<mesh position={[hand[0] + 0.14, hand[1] + 0.03 + 0.1 * s, 0]} rotation={[0, 0, 0.4 * s]}><boxGeometry args={[0.055, 0.14, 0.05]} /><Made of="paper" color={DARK} /></mesh>
		</group>
	);
}
const FRONT: [number, number][][] = [[[-1.1, 0], [1.1, 0], [1.1, 1.12], [0, 1.86], [-1.1, 1.12]], [[-0.12, 0.4], [0.86, 0.4], [0.86, 1.1], [-0.12, 1.1]], [[-0.84, 0.02], [-0.34, 0.02], [-0.34, 0.92], [-0.84, 0.92]]];
function Workshop({ k, n, up }: { k: number; n: number; up: number }) {
	const glow = 1.25 * flicker(n, 0.07) * clamp((k - 2.5) * 3);
	const roof = Math.atan2(0.74, 1.1);
	return (
		<Flap up={up} position={[-2.35, 0.01, -0.55]}>
			<group scale={[1, 1, Math.max(0.05, up)]}>
				<Cut shape={FRONT} color={C.mustard} thick={0.07} />
				<mesh position={[0.37, 0.75, -0.42]}><planeGeometry args={[1.3, 1.0]} /><Made of="paper" color="#FFD58A" glow={glow} light="#FFB54D" over={[1.3, 1]} /></mesh>
				<group position={[0.22, 0.07, -0.24]}><Hammering k={k} /></group>
				<Rod a={[0.42, 0.44, -0.24]} b={[0.88, 0.44, -0.24]} r={0.03} of="paper" color={DARK} /><Rod a={[0.46, 0.52, -0.24]} b={[0.66, 0.52, -0.24]} r={0.045} of="paper" color={DARK} />
				<Cut shape={[[-0.13, 0.39], [0.87, 0.39], [0.87, 0.44], [-0.13, 0.44]]} color={C.cream} position={[0, 0, 0.04]} /><Cut shape={[[0.345, 0.4], [0.385, 0.4], [0.385, 1.1], [0.345, 1.1]]} color={C.cream} position={[0, 0, 0.02]} thick={0.03} />
				<group position={[-0.84, 0.02, 0]} rotation={[0, -0.55, 0]}><Cut shape={[[0, 0], [0.49, 0], [0.49, 0.89], [0, 0.89]]} color={C.deep} /></group>
				<mesh position={[-0.59, 0.45, -0.3]}><planeGeometry args={[0.6, 0.95]} /><Made of="paper" color="#E9A452" glow={glow * 0.5} light="#FF9C3D" over={[0.6, 1]} /></mesh>
				{[-1.08, 1.08].map((x) => <mesh key={x} position={[x, 0.56, -0.5]} castShadow receiveShadow><boxGeometry args={[0.06, 1.12, 1]} /><Made of="card" color="#CF9431" over={[1, 1.1]} /></mesh>)}
				{[-1, 1].map((s) => <mesh key={s} position={[s * 0.585, 1.545, -0.42]} rotation={[0, 0, -s * roof]} castShadow receiveShadow><boxGeometry args={[1.56, 0.07, 1.28]} /><Made of="card" color={C.coral} over={[1.56, 1.28]} /></mesh>)}
				<mesh position={[0.62, 1.86, -0.55]} castShadow><boxGeometry args={[0.26, 0.62, 0.26]} /><Made of="card" color={C.deep} over={[0.5, 0.6]} /></mesh>
				{k > 3 && [0, 1, 2].map((i) => { const a = (((k * 0.45 + i / 3) % 1) + 1) % 1; return <Puff key={i} seed={i + Math.floor(n / 4)} size={0.2 + 0.34 * a} position={[0.62 + 0.3 * a + 0.05 * Math.sin(n + i), 2.2 + 0.85 * a, -0.55]} scale={clamp(Math.min(a * 5, (1 - a) * 4)) * up} />; })}
			</group>
			<pointLight position={[0.35, 0.8, 0.5]} color="#FFB65C" intensity={glow * 1.5} distance={3.4} decay={1.6} />
		</Flap>
	);
}
function Tower({ k, n, up }: { k: number; n: number; up: number }) {
	const H = 2.55, w = 0.42;
	const away = ease.move(clamp((k - FIRE + 0.1) / 0.45));
	return (
		<Flap up={up} position={[3.15, 0.01, -0.35]}>
			{[0, 1].map((i) => <Rod key={i} a={[(i - 0.5) * w, 0, 0]} b={[(i - 0.5) * w, H, 0]} r={0.042} of="card" color={C.cream} />)}
			{Array.from({ length: 7 }, (_, i) => <group key={i}><Rod a={[-w / 2, 0.06 + i * 0.4, 0]} b={[w / 2, 0.06 + i * 0.4, 0]} r={0.028} of="card" color={C.cream} />{i < 6 && <Rod a={[(i % 2 ? 1 : -1) * w * 0.5, 0.06 + i * 0.4, 0]} b={[(i % 2 ? -1 : 1) * w * 0.5, 0.46 + i * 0.4, 0]} r={0.022} of="card" color={C.cream} />}</group>)}
			{[1.02, 1.82].map((y) => <group key={y} position={[-w / 2, y, 0.04]} rotation={[0, away * 1.7, 0]}><Rod a={[0, 0, 0]} b={[-0.62, 0, 0]} r={0.035} of="card" color={C.mustard} /></group>)}
			{LAMPS.map((at, i) => { const on = k >= at ? flicker(n + i, 0.1) : 0; return (
				<group key={i} position={[w / 2 + 0.16, 0.75 + i * 0.62, 0.06]}>
					<mesh castShadow><sphereGeometry args={[0.135, 26, 20]} /><Made of="paper" color={on ? '#FFD9A0' : '#D9CDB8'} glow={on * 1.9} light="#FFA63F" over={[0.8, 0.4]} /></mesh>
					<pointLight position={[0, 0, 0.3]} color="#FFAE55" intensity={1.5 * on} distance={2.6} />
				</group>
			); })}
		</Flap>
	);
}

/** Cotton: it wells up round the pad, then stands in a column under the rocket. */
function Smoke({ k, n }: { k: number; n: number }) {
	if (k < FIRE) return null;
	const ground = Array.from({ length: 24 }, (_, i) => ({ at: FIRE + i * 0.045, a: i * 2.4, i }));
	const column = Array.from({ length: 24 }, (_, i) => ({ at: LIFT + 0.4 + i * 0.062, i }));
	return (
		<>
			{ground.map(({ at, a, i }) => {
				const age = k - at;
				if (age < 0) return null;
				const p = 1 - Math.exp(-age * 1.9);
				const r = (0.35 + 1.35 * rand(i + 2)) * p;
				return <Puff key={i} seed={i + Math.floor((n + i) / 3)} size={(0.5 + 0.75 * rand(i)) * Math.min(1, 0.3 + p)} position={[1.95 + Math.cos(a) * r * 1.35, PAGE + 0.12 + 0.34 * p * (0.5 + rand(i + 5)), 0.15 + Math.sin(a) * r * 0.85]} rotation={[0, i + n * 0.1, 0]} light="#FF9A4D" glow={0.28 * Math.exp(-r * 2.2) * clamp(1 - (k - LIFT - 0.4) * 1.4)} />;
			})}
			{column.map(({ at, i }) => {
				const age = k - at;
				if (age < 0) return null;
				const p = 1 - Math.exp(-age * 2.6);
				const [x, y, z] = rocketAt(at);
				return <Puff key={`c${i}`} seed={i * 2 + Math.floor((n + i) / 3)} size={(0.62 + 0.022 * i + 0.36 * rand(i + 8)) * (0.45 + 0.75 * p)} position={[x + (rand(i + 3) - 0.5) * 0.42 * p, y - 0.15, z + (rand(i + 6) - 0.5) * 0.3]} rotation={[i, n * 0.08, 0]} />;
			})}
		</>
	);
}

const STARS = Array.from({ length: 190 }, (_, i) => ({ x: (rand(i) - 0.5) * 34, y: 1.5 + rand(i + 400) * 17.5, r: 0.018 + 0.05 * rand(i + 800) ** 3, i }));
const CRATERS: [number, number, number][] = [[-0.45, 0.35, 0.26], [0.35, -0.1, 0.34], [-0.2, -0.6, 0.2], [0.55, 0.62, 0.15]];
const COTTON: [number, number, number, number][] = [[-4.1, 6.5, -3.2, 1.9], [4.3, 7.7, -4.2, 2.2], [-1.7, 5.4, -4.8, 1.5], [5.6, 4.6, -3.4, 1.4]];
function Sky({ n }: { n: number }) {
	const dot = memo('pinhole', () => new THREE.CircleGeometry(1, 14));
	return (
		<group>
			<mesh position={[0, 10, -8]} receiveShadow><planeGeometry args={[46, 30]} /><Made of="paper" color={C.navy} over={[46, 30]} bumpScale={4} /></mesh>
			{STARS.map((s) => <mesh key={s.i} geometry={dot} position={[s.x, s.y, -7.96]} scale={s.r * (1 + 0.35 * Math.sin(n * 0.9 + s.i * 2.3))}><meshBasicMaterial color={s.i % 4 ? '#FFF1CE' : '#FFD893'} toneMapped={false} /></mesh>)}
			<group position={[3.9, 12.4, -6.6]}>
				<mesh><circleGeometry args={[1.28, 64]} /><Made of="paper" color="#FFEFC7" glow={0.95 * flicker(n, 0.03)} light="#FFD98C" over={[2.5, 2.5]} /></mesh>
				{CRATERS.map(([x, y, r], i) => <mesh key={i} position={[x, y, 0.012]}><circleGeometry args={[r, 32]} /><Made of="paper" color="#F3D79C" glow={0.72} light="#F2BE6B" over={[0.5, 0.5]} /></mesh>)}
				<Thread through={[[0, 1.25, 0], [0.04, 9, 0]]} r={0.006} color="#8C97BE" />
			</group>
			{COTTON.map(([x, y, z, s], i) => <group key={i} position={[x + 0.03 * Math.sin(n * 0.35 + i), y, z]}><Puff seed={i + 2} size={s * 0.72} /><Puff seed={i + 4} size={s * 0.55} position={[s * 0.42, -0.1 * s, 0.1]} /><Puff seed={i + 1} size={s * 0.5} position={[-s * 0.42, -0.08 * s, 0.05]} /><Thread through={[[0, 0.2 * s, 0], [0.1, 14, 0]]} r={0.006} color="#8C97BE" /></group>)}
		</group>
	);
}

/** Frame, moon and stars round the title on the cloth cover. */
const stamp = (g: CanvasRenderingContext2D, u: number) => {
	const [w, h] = [g.canvas.width, g.canvas.height];
	g.lineWidth = 0.035 * u; g.strokeRect(0.3 * u, 0.3 * u, w - 0.6 * u, h - 0.6 * u); g.lineWidth = 0.014 * u; g.strokeRect(0.4 * u, 0.4 * u, w - 0.8 * u, h - 0.8 * u);
	const star = (x: number, y: number, r: number) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 - 1.5708; const k = i % 2 ? r * 0.34 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.fill(); };
	g.beginPath(); g.arc(w / 2, 1.28 * u, 0.36 * u, 0.5, 4.2); g.arc(w / 2 + 0.17 * u, 1.17 * u, 0.3 * u, 3.9, 0.8, true); g.closePath(); g.fill();
	[[0.95, 1.1, 0.11], [w / u - 0.95, 1.4, 0.13], [1.25, 1.65, 0.06], [w / u - 1.3, 0.95, 0.06], [1.2, h / u - 0.95, 0.09], [w / u - 1.2, h / u - 0.95, 0.09], [w / u / 2, h / u - 1.0, 0.13]].forEach(([x, y, r]) => star(x * u, y * u, r * u));
};
const FACE_DOWN = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0)));

const VIEW: [number, ...number[]][] = [
	[0, 2.75, 8.5, 5.9, 2.35, 0.1, 0.12], [1.65, 2.45, 7.9, 5.9, 2.35, 0.15, 0.1], [2.95, 0, 4.6, 11.6, 0, 1.0, 0.3], [3.9, -1.7, 3.2, 9.6, -1.5, 1.0, 0.2], [5.0, -1.8, 2.9, 8.9, -1.45, 1.05, 0.2],
	[6.1, 0.8, 2.5, 9.8, 1.3, 1.15, 0.2], [7.9, 0.9, 2.2, 9.3, 1.45, 1.35, 0.1], [8.8, 0.9, 3.0, 9.6, 1.2, 3.6, -0.4], [10.3, 0.1, 9.3, 12.2, 0, 10.2, -2], [14.4, 0, 9.7, 13.2, 0, 10.75, -2],
];

// ---------------------------------------------------------------- the name, on threads
const NAME = 'chumps motion', TALL = 1.55, HANG = 8.75;
/** How far above its place a letter still is: it drops, reaches the end of its thread and bounces. */
const fallOf = (k: number, i: number) => { const s = k - DROP - i * 0.07; if (s < 0) return undefined; const p = clamp(s / 0.34); return p < 1 ? (1 - p ** 2.2) * 6 : -0.16 * Math.sin((s - 0.34) * 15) * Math.exp(-(s - 0.34) * 4.2); };
function Name({ k, n }: { k: number; n: number }) {
	const line = setLine(NAME, 'Fraunces', 900, TALL);
	return (
		<>
			<Letters text={NAME} font="Fraunces" weight={900} size={TALL} thick={0.13} pivot="top" position={[0, HANG, -2]} color={(l) => [C.cream, C.coral, C.mustard, C.mint][(l.i * 3 + (l.i > 6 ? 1 : 0)) % 4]}
				each={(l) => {
					const fall = fallOf(k, l.i);
					if (fall === undefined) return null;
					const s = k - DROP - l.i * 0.07, j = touch(n, l.i + 60, 0.006);
					return { position: [0, fall, 0.12 * Math.sin(l.i * 2.1)], rotation: [0.05 * Math.sin(s * 4 + l.i) * Math.exp(-s * 0.8), 0.28 * Math.sin(s * 2.1 + l.i * 1.9) * Math.exp(-s * 0.55) + j.rotation[1], 0.16 * Math.sin(s * 4.3 + l.i * 1.3) * Math.exp(-s * 0.95)] };
				}} />
			{line.map((l) => { const fall = fallOf(k, l.i); return l.ch !== ' ' && fall !== undefined && <Thread key={l.i} through={[[l.x, HANG + fall + 0.7 * TALL, -2.06 + 0.12 * Math.sin(l.i * 2.1)], [l.x * 0.98, 24, -2.06]]} r={0.0065} color="#C9CEE0" />; })}
		</>
	);
}

export default scene({
	sound: ({ len }) => {
		const pieces = [0, 7, 12, 16, 19, 24];
		const letters = [...NAME].flatMap((ch, i) => (ch === ' ' ? [] : [i]));
		return [
			// A music box: four notes for the title.
			...[24, 28, 31, 36].map((n, i) => strike(0.12 + i * 0.36, 'glass', { semi: n, size: 0.32, force: 0.34, ring: 0.9, x: 0.42 + i * 0.05 })),
			// The cover is cloth and card, and each piece that stands up is a plucked string and a click.
			rub(OPEN, OPEN + 1.1, 'cloth', (t) => [0.72 - 0.5 * opened(t), 0.45], { gain: 1.5 }), rub(OPEN + 0.35, OPEN + 1.05, 'paper', (t) => 0.8 * opened(t), { gain: 1.2, x: 0.45 }),
			...pieces.flatMap((n, i) => [strike(OPEN + 0.62 + i * 0.062, 'string', { semi: n + 7, size: 0.7 - i * 0.06, force: 0.6, ring: 1.3, x: 0.3 + i * 0.08 }), strike(OPEN + 0.64 + i * 0.062, 'paper', { size: 0.3, force: 0.5, x: 0.3 + i * 0.08 })]),
			strike(OPEN + 1.12, 'wood', { size: 0.85, force: 0.6, x: 0.25 }), strike(OPEN + 1.12, 'paper', { size: 0.9, force: 0.6, x: 0.25 }),
			// Somebody is at work: each tap is the arm you see come down.
			...taps.flatMap((at, i) => [strike(at, 'wood', { semi: 36 + (i % 2 ? 4 : 0), size: 0.22, force: 0.5, ring: 0.5, x: 0.36 }), strike(at + 0.004, 'steel', { size: 0.14, force: 0.16, ring: 0.16, x: 0.36 })]),
			...[SOMEBODY, GO].flatMap((at, i) => [strike(at + 0.1, 'paper', { size: 0.5, force: 0.7, x: i ? 0.66 : 0.34 }), strike(at + 0.3, 'wood', { size: 0.4, force: 0.34, x: i ? 0.66 : 0.34 }), strike(at + 0.3, 'string', { semi: i ? 12 : 19, size: 0.65, force: 0.5, ring: 1.3, x: i ? 0.66 : 0.34 })]),
			...LAMPS.flatMap((at, i) => [strike(at, 'glass', { semi: [24, 28, 31][i], size: 0.3, force: 0.42, ring: 0.8, x: 0.7 }), strike(at, 'plastic', { size: 0.14, force: 0.4, x: 0.7 })]),
			// Fire is tissue paper, smoke is cotton, and the climb is the reel that winds the wire: a click and a note each time it turns.
			strike(FIRE, 'skin', { size: 1, force: 0.8, x: 0.6 }), rub(FIRE, FIRE + 2.2, 'paper', (t) => 2.4 * (1 - Math.exp(-(t - FIRE) * 1.1)) + 0.03 * Math.sin(t * 61), { gain: 0.75, x: 0.6 }), rub(FIRE + 0.1, FIRE + 1.6, 'cloth', (t) => 0.9 * (1 - Math.exp(-(t - FIRE) * 1.6)), { gain: 0.8, x: 0.62 }),
			...Array.from({ length: 16 }, (_, i) => { const at = LIFT + 0.12 + i * (0.17 - 0.0035 * i); return [strike(at, 'string', { semi: [0, 4, 7, 12, 16, 19, 24, 28][i % 8] + (i > 7 ? 12 : 0), size: 0.8 - i * 0.03, force: 0.55, ring: 1, x: 0.62 - i * 0.015 }), strike(at, 'wood', { size: 0.16, force: 0.3, ring: 0.3, x: 0.6 })]; }).flat(),
			air(LIFT + 0.2, 10.6, (t) => { const [x, y] = rocketAt(t); return [0.5 + x / 12, y / 8]; }, { size: 0.4, gain: 0.8 }),
			// The letters reach the end of their threads, one by one.
			...letters.flatMap((i, j) => [strike(DROP + 0.34 + i * 0.07, 'glass', { semi: [12, 16, 19, 24, 28, 31, 24, 28, 31, 36, 40, 43][j], size: 0.42, force: 0.42, ring: 1.1, x: 0.16 + 0.68 * (i / 12) }), strike(DROP + 0.35 + i * 0.07, 'paper', { size: 0.2, force: 0.3, x: 0.16 + 0.68 * (i / 12) })]),
			...[0, 7, 12, 16, 19, 23, 28].map((n, i) => strike(REST + i * 0.035, 'string', { semi: n, size: 0.8 - i * 0.06, force: 0.72, ring: 2.2, x: 0.35 + i * 0.05 })),
			...[36, 43, 40].map((n, i) => strike(REST + 0.7 + i * 0.36, 'glass', { semi: n, size: 0.28, force: 0.26, ring: 1.2, x: 0.7 })),
		].filter((h) => h.at < len);
	},
	music: () => ({ chords: [[0, [0, 7, 12, 16, 19]], [GO, [-7, 5, 9, 12, 16]], [FIRE, [-5, 2, 7, 11, 14]], [DROP, [0, 7, 12, 16, 19, 23]]], energy: [[0, 0]], final: REST }),
	draw: ({ t, now, f }) => {
		const k = held(now), n = Math.round(k * 12); // the hand: twelve photographs a second
		const eye = flowTo(t, VIEW); // the camera runs smoothly
		const shake = k > FIRE && k < 9.2 ? 0.02 * Math.exp(-((k - LIFT) ** 2) * 1.5) : 0;
		const open = opened(k);
		const up = (i: number) => rise(k, i);
		const lit = k >= FIRE && k < 10.9;
		const at = rocketAt(k), r = touch(n, 5, 0.012), flying = k > LIFT;
		const low = t < 9.9, high = t > 8.5;
		const focus: V3 = t < 2.6 ? [2.3, 0.45, 0] : flowTo(t, [[2.6, 0, 1, 0.6], [3.6, -2.1, 1, 1.5], [5.0, -2.0, 1, 1.5], [6.1, 1.95, 1.2, 1.5], [7.6, 1.95, 1.2, 0], [9, 1.8, 2.8, -0.2], [10.3, 0, 10, -2], [14.4, 0, 10, -2]]) as V3;
		const strip = (i: number, text: string, w: number, x: number, when: number, until: number) => {
			const s = stands(k, when) * (1 - ease.move(clamp((k - until) / 0.3))), j = touch(n, 40 + i, 0.006);
			return s > 0.01 && <Flap up={s} position={[x + j.position[0], 0.02, 3.25]}><group rotation={[-0.34, j.rotation[1], 0]}><Cut shape={board(w, 0.74)} color={C.cream} thick={0.06} /><Printed lines={[text]} w={w} h={0.74} size={0.46} weight={650} color={C.ink} position={[0, 0.37, 0.004]} /></group></Flap>;
		};
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#0E1220' }}>
				<Three f={f} t={t}>
					<View f={f} fov={28} at={[eye[0] + shake * Math.sin(n * 5), eye[1] + shake * Math.cos(n * 7), eye[2]]} to={[eye[3], eye[4], eye[5]]} />
					<hemisphereLight args={['#A9BEE8', '#6B4A34', 0.55 * flicker(n, 0.01)]} />
					<directionalLight position={[7, 9, -5]} color="#8FB4FF" intensity={0.7} />
					<Lamp at={[-6.5, 12, 8.5]} to={[0.4, 1, 0]} power={low ? 3.8 * flicker(n) : 0} spread={0.56} shadows={5} />
					<Lamp at={[-6, 15, 9]} to={[0, 10.2, -2]} power={high ? 4 * flicker(n) : 0} spread={0.6} shadows={3} />
					<mesh position={[0, 0, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[44, 26]} /><Made of="wood" over={[44, 26]} /></mesh>
					<Sky n={n} />
					{/* the book: the right half lies still, the left is the cover */}
					<mesh position={[W / 2 + 0.06, 0.045, 0]} castShadow receiveShadow><boxGeometry args={[W + 0.2, 0.09, D + 0.28]} /><Made of="cloth" color={C.coral} over={[W, D]} /></mesh>
					<mesh position={[W / 2, 0.17, 0]} castShadow receiveShadow><boxGeometry args={[W, 0.16, D]} /><Made of="paper" color="#EADFC8" over={[W, D]} /></mesh>
					<group position={[0, PAGE, 0]}>
						<mesh position={[W / 2, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[W, D]} /><Made of="paper" color={C.mint} over={[W, D]} /></mesh>
						{open > 0.3 && <>
							<Flap up={up(0)} position={[0, 0.01, -2.1]}><Cut shape={HILLS.farR} color={C.deep} /></Flap><Flap up={up(1)} position={[0, 0.01, -1.45]}><Cut shape={HILLS.nearR} color={C.teal} /></Flap>
							<Tower k={k} n={n} up={up(3)} />
							<Tree x={4.1} z={0.75} h={1.25} up={up(5)} color={C.teal} /><Tree x={0.45} z={-0.95} h={1.0} up={up(2)} color="#4C9484" />
							<group position={[1.95, 0.01, -0.1]} scale={[1, Math.max(0.02, up(2)), 1]}><Rod a={[0, 0, 0]} b={[0, 0.13, 0]} r={0.82} r2={0.78} of="card" color="#B9C4BC" /><Rod a={[0, 0.125, 0]} b={[0, 0.145, 0]} r={0.56} r2={0.55} of="card" color={C.cream} /></group>
							<Flap up={up(6)} position={[0, 0.01, 1.72]}><Cut shape={grass(0.02, 4.45, 3)} color="#4C9484" /></Flap>
						</>}
					</group>
					{open > 0.45 && (
						<group position={[at[0] + r.position[0] * (flying ? 2 : 1), PAGE + 0.15 + at[1], at[2] + r.position[2]]} scale={[1, Math.max(0.03, up(4)), Math.max(0.05, up(4))]}
							rotation={[0, 0, heading(k) + (k > FIRE && k < LIFT + 0.4 ? 0.02 * Math.sin(n * 2.9) : 0) + (k > 11 ? 0.07 * Math.sin((k - 11) * 3.1) * Math.exp(-(k - 11) * 0.5) : 0)]}>
							<group rotation={[0, (flying ? (k - LIFT) * 0.5 : 0) + r.rotation[1], 0]}><Rocket n={n} lit={lit} /></group>
						</group>
					)}
					{open > 0.97 && <Thread through={[[at[0] - Math.sin(heading(k)) * 2.2, PAGE + 0.15 + at[1] + Math.cos(heading(k)) * 2.2, at[2]], [at[0] * 0.8, 26, at[2] - 0.3]]} r={0.006} color="#D9D4C6" />}
					{low && <Smoke k={k} n={n} />}
					<group position={[0, PAGE, 0]} rotation={[0, 0, -(1 - open) * Math.PI]}>
						<mesh position={[-W / 2 - 0.06, -0.205, 0]} castShadow receiveShadow><boxGeometry args={[W + 0.2, 0.09, D + 0.28]} /><Made of="cloth" color={C.coral} over={[W, D]} /></mesh>
						<mesh position={[-W / 2, -0.08, 0]} castShadow receiveShadow><boxGeometry args={[W, 0.16, D]} /><Made of="paper" color="#EADFC8" over={[W, D]} /></mesh>
						<mesh position={[-W / 2, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[W, D]} /><Made of="paper" color={C.mint} over={[W, D]} /></mesh>
						<group position={[-W / 2 - 0.06, -0.253, 0]} quaternion={FACE_DOWN}><Printed lines={['Once upon', 'a launch']} w={W + 0.1} h={D + 0.18} size={0.74} weight={700} color="#F9E7BC" leading={1.08} more={stamp} /></group>
						{open > 0.3 && <>
							<Flap up={up(0)} position={[0, 0.01, -2.1]}><Cut shape={HILLS.farL} color={C.deep} /></Flap><Flap up={up(1)} position={[0, 0.01, -1.45]}><Cut shape={HILLS.nearL} color={C.teal} /></Flap>
							<Workshop k={k} n={n} up={up(3)} />
							<Tree x={-4.05} z={0.2} h={1.5} up={up(4)} color={C.teal} /><Tree x={-0.7} z={0.25} h={0.95} up={up(5)} color="#4C9484" />
							<Flap up={up(6)} position={[0, 0.01, 1.72]}><Cut shape={grass(-0.02, -4.45, 8)} color="#4C9484" /></Flap>
						</>}
					</group>
					{strip(0, 'Somebody made a thing,', 4.6, -1.5, SOMEBODY, GO - 0.35)}{strip(1, 'and let it go.', 3.0, 1.35, GO, LIFT)}
					{/* what was used to make it, left on the desk */}
					<group position={[-6.4, 0.12, 2.6]} rotation={[0, 0.5, 0]}><Rod a={[0, 0, 0]} b={[3.1, 0, 0]} r={0.12} of="wood" color="#FFC94A" /><Rod a={[3.1, 0, 0]} b={[3.5, 0, 0]} r={0.12} r2={0.02} of="wood" color="#F3D9B0" /></group>
					{Array.from({ length: 9 }, (_, i) => <Cut key={i} shape={[[0, 0], [0.3 + 0.5 * rand(i), 0.1], [0.5 * rand(i + 3), 0.35 + 0.3 * rand(i + 6)]]} thick={0.02} color={[C.coral, C.teal, C.mustard, C.deep][i % 4]} position={[(i % 2 ? -1 : 1) * (5.4 + 2.2 * rand(i + 11)), 0.03 + i * 0.002, 3.4 - 4.5 * rand(i + 14)]} rotation={[-Math.PI / 2, 0, rand(i + 17) * 6]} />)}
					{high && <Name k={k} n={n} />}
					<Macro focus={focus} range={t < 2.8 ? 3.2 : t > 9.6 ? 4.5 : t < 7.6 ? 4.6 : 3} blur={t > 9.6 ? 3.5 : 5} dark={0.36} />
				</Three>
			</div>
		);
	},
});
