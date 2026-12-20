// 5. Fuel. The pink that came down over everything turns out to be silk, and there is a beat. The Thing is a balloon now; its six bars are tanks, and they
// fill on the tune. Then they are full, and the pressure goes on rising until somebody turns out the light.
import { air, Balls, clamp, CutOut, ease, Flare, flow, gather, glow, handheld, hit, Leak, lerp, prog, rand, Rush, scene, Silk, Smear, Split, strike, tone, wide, type Ball } from 'mgs';
import { Environment, Lightformer, memo, roundedRect, THREE, Three, View } from 'mgs/3d';
import { barX, blink, CORNER, EYE, FIN, FOOT, HIGH, looks, NOTE, TALL, THICK, WHEN, type Look, type ThingProps } from './thing.ts';

export const HOT = ['#E0107C', '#FF4FA8', '#FF7A3C', '#A30B66'];
export const FUEL = '#D22400';
const PEARL = '#FFF3F8', NIGHT = '#4A0432';
const FRAME = { w: 1920, h: 1080 } as Parameters<typeof Three>[0]['f'];

// ---------------------------------------------------------------- the Thing, blown up. Ten units wide, as the card one is
/** Air in a skin: a box from the front, round from the side (a superellipsoid), so that every highlight slides over it in a curve. */
const A = 5.12, B = 3.1, DEEP = 1.55, BOXY = 0.3, ROUND = 0.8;
const pw = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
const body = () => memo('vinyl', () => {
	const [U, V] = [220, 90];
	const g = new THREE.BufferGeometry(), pos: number[] = [], at: number[] = [];
	for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const [u, v] = [(i / U) * Math.PI * 2, (j / V - 0.5) * Math.PI]; const c = pw(Math.cos(v), ROUND); pos.push(A * c * pw(Math.cos(u), BOXY), B * c * pw(Math.sin(u), BOXY), DEEP * pw(Math.sin(v), ROUND)); }
	for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const k = j * (U + 1) + i; at.push(k, k + 1, k + U + 2, k, k + U + 2, k + U + 1); }
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(at); g.computeVertexNormals();
	// where the skin closes on itself both edges share one normal, or a seam would show
	const n = g.attributes.normal as THREE.BufferAttribute;
	for (let j = 0; j <= V; j++) { const [p, q] = [j * (U + 1), j * (U + 1) + U]; const m = new THREE.Vector3(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize(); n.setXYZ(p, m.x, m.y, m.z); n.setXYZ(q, m.x, m.y, m.z); }
	return g;
});
/** How far the skin stands out at a place on its front. */
const skin = (x: number, y: number) => { const q = clamp(((Math.abs(x) / A) ** (2 / BOXY) + (Math.abs(y) / B) ** (2 / BOXY)) ** (BOXY / 2)); return DEEP * Math.sqrt(Math.max(0, 1 - q ** (2 / ROUND))) ** ROUND; };
const soft = (key: string, shape: () => THREE.Shape, deep: number, edge: number) => memo(`soft ${key}`, () => new THREE.ExtrudeGeometry(shape(), { depth: deep, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 14, curveSegments: 24 }).translate(0, 0, -deep / 2));
export const Gloss = ({ color, rough = 0.12, glowing = 0, light = color, env = 1 }: { color: string; rough?: number; glowing?: number; light?: string; env?: number }) => <meshPhysicalMaterial color={color} roughness={rough} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={env} emissive={light} emissiveIntensity={glowing} />;
export interface BalloonProps { look?: Look; lids?: number; /** how full each tank is */ bars?: number[]; fins?: number; eyes?: number; /** how hard it is blown up: 0 as it is, 1 about to burst */ full?: number }
export function Balloon({ look = [0, 0], lids = 0, bars = HIGH.map(() => 1), fins = 1, eyes = 1, full = 0, tanks: shown = true }: BalloonProps & { tanks?: boolean }) {
	const S = 10, fat = 1 + 0.45 * full;
	return (
		<group>
			{fins > 0 && [1, -1].map((s) => <mesh key={s} geometry={soft('fin', () => { const p = new THREE.Shape(); const q = FIN.map(([a, b]): [number, number] => [(a - 0.46) * S * 1.12, -b * S]); p.moveTo(...q[0]); p.lineTo(...q[1]); p.lineTo(...q[2]); p.closePath(); return p; }, 0.3, 0.36)} position={[s * 0.46 * S, 0, -0.1]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><Gloss color="#D93A00" glowing={0.12} light="#FF4A00" env={0.6} /></mesh>)}
			<mesh geometry={body()} scale={[1 + 0.05 * full, 1 + 0.1 * full, fat]}><Gloss color={PEARL} /></mesh>
			{shown && HIGH.map((h, i) => {
				const r = (THICK * S) / 2, tall = h * S, p = clamp(bars[i] ?? 0, 0, 1.06), over = bars[i] > 1 ? (bars[i] - 1) * 2 : 0;
				const z = Math.max(...[0.1, 0.35, 0.6, 0.85].map((q) => skin(barX(i) * S, -FOOT * S + tall * q))) * fat - 0.06;
				return (
					<group key={i} position={[barX(i) * S, -FOOT * S, z]} scale={[1 + over, 1 + over * 0.4, 1]} rotation={[0, barX(i) * 0.35, 0]}>
						{/* the tank: a dark bed in the skin, the fuel in it, and the glass's highlight over both */}
						<mesh position={[0, tall / 2, 0.02]} scale={[1.2, 1.015, 0.55]}><capsuleGeometry args={[r, Math.max(0.01, tall - r * 2), 12, 32]} /><Gloss color="#5A0838" rough={0.2} env={0.7} /></mesh>
						{p > 0.04 && <mesh position={[0, (tall * p) / 2, 0.2]} scale={[0.92, 1, 0.62]}><capsuleGeometry args={[r * 0.92, Math.max(0.01, tall * p - r * 1.84), 12, 32]} /><Gloss color={FUEL} glowing={0.42} light="#FF2A00" env={0.45} /></mesh>}
						<mesh position={[-r * 0.42, tall * 0.52, 0.5]} scale={[1, 1, 0.3]}><capsuleGeometry args={[r * 0.12, Math.max(0.01, tall - r * 2.6), 6, 12]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} /></mesh>
					</group>
				);
			})}
			{eyes > 0 && [-1, 1].map((s, i) => (
				<group key={s} position={[s * EYE.dx * S, -EYE.y * S, 0.55 + i * 0.4 + 0.4 * full]} scale={1 + 0.1 * full}>
					<mesh scale={[1.06, 1.06, 0.42]}><sphereGeometry args={[EYE.r * S, 64, 48]} /><Gloss color="#FF1F8F" /></mesh>
					<mesh position={[0, 0, 0.2]} scale={[0.96, 0.96, 0.52]}><sphereGeometry args={[EYE.r * S, 64, 48]} /><Gloss color="#FFFFFF" rough={0.05} /></mesh>
					{lids < 0.5 ? <mesh position={[look[0] * EYE.reach * S * 0.92, -look[1] * EYE.reach * S * 0.92, 0.72]} scale={[1, 1, 0.5]}><sphereGeometry args={[EYE.pupil * S, 48, 32]} /><Gloss color={NIGHT} rough={0.04} /></mesh>
						: <mesh position={[0, 0, 0.24]} scale={[0.985, 0.985, 0.55]}><sphereGeometry args={[EYE.r * S, 64, 48]} /><Gloss color="#FF6FB5" /></mesh>}
				</group>
			))}
		</group>
	);
}
/** Lights for wet things: dark pink all round, so that the few white windows in it are seen sliding over every curve. */
const Studio = ({ turn = 0 }: { turn?: number }) => (
	<>
		<ambientLight intensity={0.3} color="#FFE3EF" /><directionalLight position={[-7, 12, 13]} intensity={2.9} /><directionalLight position={[10, -6, 7]} intensity={1.3} color="#FF4F9E" />
		<Environment resolution={512} frames={Infinity}>
			<color attach="background" args={['#B3125F']} />
			<Lightformer form="rect" intensity={20} position={[-5 + turn * 3, 8, 6]} scale={[8, 3, 1]} target={[0, 0, 0]} /><Lightformer form="rect" intensity={15} position={[9, 2 + turn, 6]} scale={[0.9, 10, 1]} target={[0, 0, 0]} />
			<Lightformer form="rect" intensity={11} position={[-3.4 + turn * 5, 1.5, 14]} rotation-z={0.35} scale={[3.2, 14, 1]} target={[0, 0, 0]} /><Lightformer form="rect" intensity={9} position={[1.2 + turn * 5, 1.5, 14]} rotation-z={0.35} scale={[0.8, 14, 1]} target={[0, 0, 0]} />
			<Lightformer form="rect" intensity={2.4} position={[0, -9, 4]} scale={[14, 3, 1]} target={[0, 0, 0]} color="#FF8A3D" /><Lightformer form="rect" intensity={2} position={[-10, -1, 2]} scale={[2, 8, 1]} target={[0, 0, 0]} color="#FF6FC0" />
		</Environment>
	</>
);
/** On its own, exactly where x, y and w say. */
export function Thing({ t, x, y, w, look, lids, bars, eyes = 1, fins = 0, turn = 0, children }: ThingProps & { children?: React.ReactNode }) {
	return <Three f={FRAME} t={t}><View f={FRAME} fov={10.29} at={[0, 0, 60]} to={[0, 0, 0]} /><Studio /><group position={[(x - 960) / 100, (540 - y) / 100, 0]} rotation={[0, 0, (-turn * Math.PI) / 180]} scale={w / 1000}><Balloon look={look} lids={lids} bars={bars} eyes={eyes} fins={fins} tanks={!!bars?.some((b) => b > 0.01)} />{children}</group></Three>;
}
export const Ground = ({ t }: { t: number }) => <Silk w={1920} h={1080} t={t * 1.3} colours={HOT} folds={1.7} seed={6} shine={0.95} />;

// ---------------------------------------------------------------- when
const BIG = { fontFamily: '"Archivo"', fontWeight: 850, fontStretch: '118%', letterSpacing: '-0.045em', lineHeight: 0.86, whiteSpace: 'pre' } as const;
const IT = 1, THROUGH = 1.55, ON = 2, AGAIN = 4, SWELL = 5.5, HOLD = 8.4, OUT = 8.6;
const kick = (t: number, at: number, fall = 0.13) => (t < at ? 0 : Math.exp(-(t - at) / fall));
/** Time, which stops when it holds its breath. */
const alive = (t: number) => Math.min(t, HOLD);
const filling = (text: string, w: number) => (w / wide(text, BIG)) * 100;
const swelling = (t: number) => clamp((t - SWELL) / (HOLD - SWELL)) ** 1.35;
/** It comes down on every beat, flat, and goes up again round. */
const bounce = (t: number) => { const p = (t * 2) % 1; return { up: Math.sin(p * Math.PI) ** 0.8, flat: Math.exp(-p * 7) }; };
const tanks = (t: number) => HIGH.map((_, i) => {
	const one = t - ON - WHEN[i], two = t - AGAIN - WHEN[i];
	const fill = (s: number, to: number) => (s < 0 ? 0 : to * (1 - Math.exp(-s * 14) * Math.cos(s * 20)));
	return two >= -0.02 ? lerp(0.62, 1.0, clamp(fill(two, 1), 0, 1.25)) + 0.09 * kick(t, AGAIN + WHEN[i]) + 0.14 * swelling(t) * (0.5 + 0.5 * Math.sin(t * 40 + i * 2)) : fill(one, 0.62);
});
const balls = (t: number): Ball[] => Array.from({ length: 22 }, (_, i) => {
	const depth = ((rand(i) + (t - ON) * (0.34 + 0.3 * swelling(t))) % 1 + 1) % 1, a = i * 2.399 + 0.2;
	const k = 0.2 + 1.9 * depth ** 2.4, out = 0.42 + 0.26 * rand(i + 9);
	return { x: 960 + Math.cos(a) * 1920 * out * k, y: 540 + Math.sin(a) * 1080 * out * k * 1.35, r: 88 * k * (0.6 + 0.7 * rand(i + 3)), z: 1 - depth };
});

export default scene({
	sound: () => [
		hit(0.005, 1, { build: 0, breath: 0, of: 'glass' }), air(0, 0.4, (t) => 1.6 * ease.expo(clamp(t / 0.3)), { size: 0.9, gain: 1 }),
		hit(IT, 0.55, { build: 0.2, breath: 0.02, of: 'glass' }), air(THROUGH - 0.05, ON + 0.05, (t) => 3.4 * ease.exit(clamp((t - THROUGH) / (ON - THROUGH))), { size: 0.8, gain: 0.9 }),
		hit(ON, 0.6, { build: 0, breath: 0, of: 'glass' }),
		// The tune, wet: glass with a drop of water on every note. The second time an octave up, and doubled.
		...[ON, AGAIN].flatMap((from, k) => WHEN.flatMap((d, i) => { const s = from + d, x = 0.26 + 0.096 * i; return [
			strike(s, 'glass', { semi: 24 + 12 * k + NOTE[i], size: 0.34, force: 0.95, ring: 0.9, x, gain: 1.25 }), strike(s + 0.006, 'bubble', { semi: 12 + 12 * k + NOTE[i], size: 0.45, force: 0.95, ring: 2.2, x, gain: 1.2 }),
			strike(s + 0.11, 'bubble', { semi: 24 + 12 * k + NOTE[i], size: 0.3, force: 0.4, ring: 1.2, x: 1 - x }),
			...(k ? [strike(s + 0.125, 'glass', { semi: 36 + NOTE[i], size: 0.2, force: 0.5, ring: 0.6, x: 1 - x }), strike(s, 'glass', { semi: 19 + NOTE[i], size: 0.4, force: 0.4, ring: 0.8, x })] : [])]; })),
		...Array.from({ length: 14 }, (_, i) => strike(ON + 0.25 + i * 0.25, 'bubble', { semi: [12, 16, 19, 24, 28][Math.floor(rand(i) * 5)], size: 0.4, force: 0.16 + 0.12 * rand(i + 5), x: 0.1 + 0.8 * rand(i + 2) })),
		glow(ON, SWELL, (t) => 0.25 + 0.2 * clamp((t - ON) / 3), { gain: 0.8 }),
		// Full, and still rising.
		glow(SWELL, HOLD, (t) => 0.3 + 0.7 * swelling(t), { gain: 1.2, x: (t) => 0.5 + 0.3 * Math.sin(t * 7) }),
		tone(SWELL, HOLD, { level: (t) => 0.08 + 0.4 * swelling(t), pitch: (t) => 12 + 24 * swelling(t) + 0.5 * Math.sin(t * 36) * swelling(t), edge: (t) => 0.25 + 0.5 * swelling(t) }),
		...Array.from({ length: 44 }, (_, i) => SWELL + (HOLD - SWELL) * (1 - (1 - i / 44) ** 1.9)).filter((s) => s < HOLD - 0.02).map((s, i) => strike(s, 'skin', { semi: 12 + i * 0.28, size: 0.7 - i * 0.01, force: 0.2 + 0.014 * i, ring: 0.6, x: i % 2 ? 0.4 : 0.6 })),
		gather(HOLD, 1, { build: 2.4, of: 'glass' }), air(SWELL + 0.6, HOLD, (t) => 4.5 * swelling(t), { size: 0.9, gain: 1 }),
		hit(OUT, 0.5, { build: 0, breath: 0, of: 'stone' }), strike(OUT, 'skin', { size: 1, force: 1 }),
	],
	music: () => ({ beat: 'driving', chords: [[0, [-3, 4, 9, 12, 16]], [2, [0, 7, 12, 16, 19]], [4, [-7, 5, 9, 12, 16]], [6, [-5, 2, 7, 11, 14]]], energy: [[0, 4], [2, 3], [4, 4]], hush: [[HOLD, OUT - 0.01], [OUT + 0.34, 9]] }),
	draw: ({ t: real, f }) => {
		if (real >= OUT) { const p = (real - OUT) / 0.1; return <div style={{ position: 'absolute', inset: 0, background: '#000' }}>{p < 1 && <div data-scenery="" style={{ position: 'absolute', left: 0, right: 0, top: 540 - 3 * (1 - p), height: 6 * (1 - p), background: '#FFB3DA', opacity: 1 - p }} />}</div>; }
		const t = alive(real);
		const { w, h } = f;
		const sw = swelling(t), b = bounce(t);
		const hits = [0, IT, ON, AGAIN], notes = [...WHEN.map((d) => ON + d), ...WHEN.map((d) => AGAIN + d)];
		const knock = Math.max(...hits.map((at) => kick(t, at, 0.14)), 0.35 * Math.max(...notes.map((at) => kick(t, at, 0.1))), 0.5 * sw);
		const through = ease.exit(clamp((t - THROUGH) / (ON - THROUGH)));
		const shake = sw * 26, near = 1 + 0.16 * Math.max(kick(t, ON, 0.25), kick(t, AGAIN, 0.25)) + 1.35 * sw ** 1.6 + 0.03 * kick(t % 0.5, 0, 0.1);
		const size = filling('POUR', 1610), size2 = Math.min(760, filling('IT.', 1300));
		const yaw = t < ON ? 0 : 0.42 * Math.sin((t - ON) * Math.PI) * (1 - sw), look: Look = looks(t, [[0, 0, 0], [ON + 0.1, -0.7, 0.8], [ON + 0.75, 0.1, 0.8], [ON + 1.4, 0.8, 0.7], [ON + 1.8, 0, 0], [AGAIN + 0.1, -0.7, 0.8], [AGAIN + 0.75, 0.1, 0.8], [AGAIN + 1.4, 0.8, 0.7], [SWELL + 0.3, 0, 0.9], [SWELL + 1.2, 0, 0], [SWELL + 1.9, -0.8, 0], [SWELL + 2.3, 0.8, 0], [SWELL + 2.65, 0, 0]]);
		return (
			<div style={{ position: 'absolute', inset: 0, background: HOT[0], overflow: 'hidden' }}>
				<div style={{ position: 'absolute', inset: 0, transform: handheld(t, 1.3 + 4 * knock) }}>
					{t < IT && <Split by={22 * knock}><Silk w={w} h={h} t={t * 2 + 1} colours={['#B4085F', '#CF1C79', '#B93A1B', '#6E0544']} folds={1.9} seed={4} shine={0.6} zoom={1 + 0.25 * knock} /><Smear by={360 * clamp((t - IT + 0.08) / 0.08) ** 2}><Rush by={0.4 * kick(t, 0, 0.08)}><div data-text="POUR" data-size={size} style={{ position: 'absolute', left: -300, right: -300, top: h / 2 - size * 0.43, textAlign: 'center', fontSize: size, color: '#fff', ...BIG, transform: `scale(${1 + 0.9 * (1 - ease.expo(clamp(t / 0.3))) + 0.05 * t})` }}>POUR</div></Rush></Smear></Split>}
					{t >= IT && t < ON && <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.06 * (t - IT) + 34 * through ** 2.3})`, transformOrigin: `${50 + 21.5 * (size2 / 760)}% ${50 + 16.7 * (size2 / 760)}%` }}>
						<CutOut fill={<Silk w={w} h={h} t={t * 2.4} colours={HOT} folds={2.8} seed={2} shine={1.1} />} around="#FFFFFF"><div data-text="IT." data-size={size2} style={{ position: 'absolute', left: 0, right: 0, top: h / 2 - size2 * 0.43, textAlign: 'center', fontSize: size2, color: '#000', ...BIG, transform: `scale(${1 + 0.5 * (1 - ease.expo(clamp((t - IT) / 0.26)))})` }}>IT.</div></CutOut>
					</div>}
					{t >= ON && <Split by={14 * knock + 10 * sw}>
						<Silk w={w} h={h} t={t * (1.5 + 0.8 * sw)} colours={HOT} folds={1.5 + 0.7 * sw} seed={6} shine={0.95} zoom={1 + 0.5 * sw} />
						<Balls w={w} h={h} t={t} balls={balls(t).filter((q) => (q.z ?? 0) > 0.62)} colours={['#FF2E9A', '#FF9AD2', '#FF5FB0', '#FF8A4D']} focus={0.7} shine={1.1} />
						<Rush by={0.22 * Math.max(kick(t, ON, 0.08), kick(t, AGAIN, 0.08)) + 0.1 * sw ** 3} n={5}>
							<Three f={f} t={t}>
								<View f={f} fov={26} at={[0, 0.4, 30]} to={[0, 0.2, 0]} roll={2.4 * Math.sin(t * Math.PI * 0.5) * (1 - sw)} />
								<Studio turn={Math.sin(t * 1.4)} />
								<group scale={near * 0.86 * lerp(0.2, 1, ease.pop(clamp((t - ON) / 0.3)))} position={[shake * 0.01 * Math.sin(t * 91), (b.up * 1.5 - 0.75) * (1 - sw) - 0.35 + shake * 0.01 * Math.cos(t * 83), 0]} rotation={[0.12 * Math.sin(t * 2.2) + 0.1, yaw, 0.02 * sw * Math.sin(t * 77)]}>
									<group scale={[1 + 0.1 * b.flat * (1 - sw), 1 - 0.13 * b.flat * (1 - sw), 1 + 0.06 * b.flat]}><Balloon look={look} lids={blink(t, ON + 1.9, SWELL + 0.9)} bars={tanks(t)} fins={1} full={sw} /></group>
								</group>
							</Three>
						</Rush>
						<Balls w={w} h={h} t={t} balls={balls(t).filter((q) => (q.z ?? 0) <= 0.62)} colours={['#FF2E9A', '#FF9AD2', '#FF5FB0', '#FF8A4D']} focus={0.55} shine={1.1} />
					</Split>}
				</div>
				<Leak w={w} h={h} t={t} colours={['#FF7A2F', '#FF3DA5', '#FFC2A0']} k={0.14 + 0.36 * knock} />
				{(t < IT || t >= ON) && <Flare w={w} h={h} x={w * (0.78 - 0.1 * Math.sin(t))} y={h * 0.2} k={0.1 + 0.8 * Math.max(...hits.map((at) => kick(t, at, 0.2))) + 0.35 * sw ** 2} tint="#FFE3EF" />}
				<div data-scenery="" style={{ position: 'absolute', inset: 0, background: '#fff', opacity: clamp(0.75 * kick(t, 0, 0.07) + 0.4 * kick(t, ON, 0.06) + 0.35 * kick(t, AGAIN, 0.06) + 0.22 * sw ** 9), pointerEvents: 'none' }} />
			</div>
		);
	},
});
void flow; void prog;
