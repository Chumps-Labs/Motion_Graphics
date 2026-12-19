// Example, a real object in the dark: a steel dial turns, locks, and lights up. Nothing is seen here but edges and reflections, so light it with
// shapes: a thin strip that slides past (AreaLight and a Lightformer in the same place), one soft box above, and almost no fill.
import { clamp, ease, flowTo, glow, notches, scene, strike, Text } from 'mgs';
import { AreaLight, Bloom, DepthOfField, EffectComposer, Environment, Lightformer, memo, slab, THREE, Three, TrueTone, View } from 'mgs/3d';

const AMBER = '#FFB23E';
const TURN = 0.8, LOCK = 2.6, LIGHT = 3.0; // seconds into the shot
const angle = (t: number) => 2.4 * ease.move(clamp((t - TURN) / (LOCK - TURN)));
const stripX = (t: number) => -9 + 4.6 * t; // where the strip of light is
const lit = (t: number) => ease.expo(clamp((t - LIGHT) / 0.5));
const STEEL = { color: '#c9ccd2', metalness: 1, roughness: 0.28 } as const;
const GLASS = { color: '#0b0c0e', roughness: 0.16, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 } as const;

export default scene({
	sound: ({ len }) => [
		glow(0, 3.2, (t) => 0.5 * Math.exp(-((stripX(t) / 4) ** 2)), { x: (t) => 0.5 + stripX(t) / 24 }),
		...notches(TURN, LOCK, angle, 0.12, 'steel', { size: 0.12, force: 0.4, z: 0.2 }),
		strike(LOCK, 'steel', { size: 0.7, force: 0.6 }), strike(LIGHT, 'glass', { semi: 24, size: 0.5, force: 0.6, ring: 1.6 }),
		glow(LIGHT, len, (t) => 0.7 * lit(t)),
	],
	music: () => ({ chords: [[0, [0, 7, 12, 14, 19]], [LIGHT, [0, 7, 12, 16, 19]]], energy: [[0, 1], [LIGHT, 2]] }),
	draw: ({ t, f }) => {
		const eye = flowTo(t, [[0, -3.4, -4.2, 5], [2.6, -1.6, -3.4, 7.6], [4, 0, -1.6, 9.4]]);
		const tick = memo('tick', () => new THREE.BoxGeometry(0.05, 0.34, 0.05));
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#000' }}>
				<Three f={f} t={t}>
					<View f={f} fov={30} at={[eye[0], eye[1], eye[2]]} to={[0, 0, 0]} />
					<AreaLight at={[stripX(t), 0, 4]} to={[stripX(t), 0, 0]} w={0.35} h={12} power={16} color="#f2f5ff" />
					<AreaLight at={[-2, 8, 4]} w={10} h={3} power={2.2} color="#e8eeff" />
					<Environment resolution={256} frames={Infinity}>
						<color attach="background" args={['#000']} />
						<Lightformer form="rect" intensity={4} position={[stripX(t), 0, 5]} scale={[0.5, 14, 1]} />
						<Lightformer form="rect" intensity={1.1} position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[14, 3, 1]} />
						<Lightformer form="rect" intensity={0.5} position={[-8, 1, 1]} rotation-y={Math.PI / 2} scale={[3, 9, 1]} />
					</Environment>
					<mesh geometry={slab(6.4, 6.4, 0.5, 0.5, 0.05)} position={[0, 0, -0.5]}><meshPhysicalMaterial {...STEEL} color="#33363b" roughness={0.5} /></mesh>
					<mesh geometry={slab(5.8, 5.8, 0.3, 0.2)} position={[0, 0, -0.3]}><meshPhysicalMaterial {...GLASS} /></mesh>
					<group rotation={[0, 0, -angle(t)]}>
						<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.1]}><cylinderGeometry args={[1.5, 1.62, 0.8, 96]} /><meshPhysicalMaterial {...STEEL} /></mesh>
						<mesh position={[0, 1.05, 0.52]}><boxGeometry args={[0.14, 0.6, 0.04]} /><meshBasicMaterial color={new THREE.Color(AMBER).multiplyScalar(0.12 + 1.6 * lit(t))} /></mesh>
					</group>
					{Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 1.5 - Math.PI * 0.75; return <mesh key={i} geometry={tick} position={[Math.sin(a) * 2.15, Math.cos(a) * 2.15, -0.27]} rotation={[0, 0, -a]}><meshPhysicalMaterial {...STEEL} /></mesh>; })}
					<EffectComposer multisampling={4}>
						<DepthOfField target={[0, 0, 0.3]} focalLength={0.03} bokehScale={3} resolutionScale={1} />
						<Bloom intensity={0.5} luminanceThreshold={0.85} mipmapBlur radius={0.7} />
						<TrueTone />
					</EffectComposer>
				</Three>
				{/* the strip of light passes behind the words too, so the floor is kept dark */}
				<div data-scenery="" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 380, background: 'linear-gradient(0deg, rgb(0 0 0 / .9) 35%, rgb(0 0 0 / .6) 60%, transparent)' }} />
				{t > 0.5 && <div style={{ position: 'absolute', left: 0, right: 0, top: 900, display: 'flex', justifyContent: 'center', opacity: clamp((t - 0.5) * 3) }}><Text size={60} weight={500} color="#F4F5F6">One turn.</Text></div>}
			</div>
		);
	},
});
