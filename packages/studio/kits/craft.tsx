// Example, made by hand: a paper boat on a cloth sea under a paper moon. One unit is a few centimetres; y is up, the camera looks from +z. Hands move
// things 12 times a second (k), and the camera runs on plain t. A light is dimmed with power 0, never taken out.
import { air, clamp, ease, flowTo, held, lerp, Said, scene, strike } from 'mgs';
import { Cut, flicker, Lamp, Letters, Macro, Made, Puff, Rod, Thread, Three, touch, View } from 'mgs/3d';

const PAPER = '#F6EFDF', RED = '#E4573D', SEA = '#2F7A78', NIGHT = '#2B4182';
const SAIL = 0.3, MOOR = 2.4, STAND = 2.7; // seconds into the shot
const boatX = (t: number) => lerp(-5.2, -0.4, ease.move(clamp((t - SAIL) / (MOOR - SAIL))));
const up = (t: number, at: number) => { const p = clamp((t - at) / 0.35); return p < 1 ? 1 - (1 - p) ** 3 : 1 + 0.05 * Math.sin((t - at - 0.35) * 25) * Math.exp(-(t - at - 0.35) * 8); };

export default scene({
	sound: () => [
		air(SAIL, MOOR, (t) => boatX(t) / 14, { size: 0.5 }), strike(MOOR, 'wood', { size: 0.5, force: 0.5, x: 0.45 }), strike(MOOR, 'paper', { size: 0.5, force: 0.5, x: 0.45 }),
		...[...'Land'].flatMap((_, i) => [strike(STAND + i * 0.14, 'wood', { semi: [24, 28, 31, 36][i], size: 0.25, force: 0.5, x: 0.35 + i * 0.1 }), strike(STAND + i * 0.14, 'paper', { size: 0.2, force: 0.4, x: 0.35 + i * 0.1 })]),
	],
	music: () => ({ chords: [[0, [0, 7, 12, 16, 19]]], energy: [[0, 0]] }),
	draw: ({ t, now, f }) => {
		const k = held(now), n = Math.round(k * 12); // photograph number n
		const eye = flowTo(t, [[0, -1.5, 2.6, 11.5, -0.8, 1.4, 0], [4, 0.4, 2.2, 10.2, 0, 1.5, 0]]); // where the camera stands, and what it looks at
		const rock = 0.06 * Math.sin(k * 3), j = touch(n, 3, 0.01);
		const wave = (y: number, off: number): [number, number][] => [[-9, -1], ...Array.from({ length: 37 }, (_, i): [number, number] => [-9 + i * 0.5, y + 0.16 * Math.sin(i * 1.1 + off)]), [9, -1]];
		return (
			<div style={{ position: 'absolute', inset: 0, background: NIGHT }}>
				<Three f={f} t={t}>
					<View f={f} fov={28} at={[eye[0], eye[1], eye[2]]} to={[eye[3], eye[4], eye[5]]} />
					<hemisphereLight args={['#A9BEE8', '#6B4A34', 0.6]} />
					<Lamp at={[-6, 9, 8]} to={[0, 1, 0]} power={3.6 * flicker(n)} shadows={6} />
					<mesh position={[0, 5, -5]} receiveShadow><planeGeometry args={[40, 22]} /><Made of="paper" color={NIGHT} over={[40, 22]} /></mesh>
					<mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 14]} /><Made of="wood" over={[40, 14]} /></mesh>
					<mesh position={[3, 4.3, -4.4]}><circleGeometry args={[0.8, 48]} /><Made of="paper" color="#FFEFC7" glow={0.8 * flicker(n, 0.04)} light="#FFD98C" /></mesh>
					<group position={[-2.6 + 0.05 * Math.sin(n * 0.4), 3.9, -3.6]}><Puff seed={2} size={1.3} /><Puff seed={4} size={0.9} position={[0.8, -0.1, 0.1]} /><Thread through={[[0, 0.4, 0], [0, 9, 0]]} color="#8C97BE" /></group>
					<Cut shape={wave(0.75, k * 1.4)} color="#256662" of="cloth" position={[0, 0, -0.7]} />
					<group position={[boatX(k) + j.position[0], 0.55, 0]} rotation={[0, 0, rock]}>
						<Cut shape={[[-1.5, 0.7], [1.5, 0.7], [1, 0], [-1, 0]]} color={PAPER} thick={0.5} position={[0, 0, 0.25]} />
						<Rod a={[0, 0.6, 0]} b={[0, 2.7, 0]} r={0.05} /><Cut shape={[[0.08, 0.95], [1.2, 1.1], [0.08, 2.6]]} color={RED} /><Cut shape={[[-0.08, 1.05], [-0.9, 1.15], [-0.08, 2.3]]} color={PAPER} />
					</group>
					<Cut shape={wave(0.5, 2 - k * 1.7)} color={SEA} of="cloth" position={[0, 0, 0.7]} />
					<Letters text="Land" size={0.95} color={(l) => [RED, '#E7AE3F', PAPER, RED][l.i]} position={[1.9, 0, 2]} each={(l) => (k < STAND + l.i * 0.14 ? null : { rotation: [-(1 - up(k, STAND + l.i * 0.14)) * 1.5, touch(n, l.i + 9, 0.01).rotation[1], 0] })} />
					<Macro focus={[0, 1, 1]} range={4} blur={4} />
				</Three>
				{/* shows nothing: tells the checks what stands here to be read, from when it stands */}
				{k > STAND + 0.35 && <Said text="Land" x={1110} y={770} w={640} h={200} />}
			</div>
		);
	},
});
