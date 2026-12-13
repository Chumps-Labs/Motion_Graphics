import { clamp, ease, Fill, lerp, prog, scene, spring, Title } from 'mgs';
import { Bloom, DepthOfField, EffectComposer, gradient, PerspectiveCamera, Three, TONE, ToneMapping, Vignette } from 'mgs/3d';
import { INK, LIME, Phone, Quarter, Studio } from './parts.tsx';

/** 16:9: the phone right of centre, the title on the left. 9:16: the title on top, the phone below it. */
const G = {
	wide: { fov: 28, phone: [1.1, 0], title: { x: 110, y: 340, w: 760, size: 128 } },
	tall: { fov: 34, phone: [0, -0.5], title: { x: 64, y: 290, w: 952, size: 116 } },
};

export default scene({
	cues: ({ b }) => [{ kind: 'whoosh', at: 0.2, gain: 0.9 }, ...[0, 1, 2, 3].map((i) => ({ kind: 'pop' as const, at: b(1.2) + i * 0.09, gain: 0.5, x: 0.6 })), { kind: 'swish', at: b(3.6), gain: 0.7 }, { kind: 'whoosh', at: b(10) - 0.15, gain: 0.6 }],
	music: () => ({ energy: [[0, 2]] }),
	draw: ({ t, b, f, wide, screens }) => {
		const L = wide ? G.wide : G.tall;
		const [px, py] = L.phone;
		// The phone rises into the light and turns to face us, overshooting a little, then keeps turning slowly.
		const rise = spring(t + 0.12, 0.82, 9); // already on its way in the first frame, which players show as the thumbnail
		const turn = lerp(-1.25, -0.34, spring(t - 0.15, 0.85, 7)) + 0.07 * t;
		const tilt = lerp(0.45, 0.1, rise);
		const dolly = lerp(7.4, 6.4, prog(t, 0, 5, ease.move));
		const sweep = lerp(-1.4, 1.4, prog(t, b(3.2), b(5.4) - b(3.2), ease.camera));
		return (
			<Fill color={INK}>
				<Three f={f} t={t}>
					<color attach="background" args={[INK]} />
					<PerspectiveCamera makeDefault position={[0.25 - 0.05 * t, 0.15, dolly]} fov={L.fov} />
					<Studio sweep={sweep} />
					<mesh position={[px * 0.6, py, -6]} scale={[30, 30, 1]}>
						<planeGeometry />
						<meshBasicMaterial map={gradient([[0, '#4A35B8'], [0.35, '#251B5C'], [1, INK]])} toneMapped={false} />
					</mesh>
					<Phone screen={screens.split} position={[px, py + lerp(-2.6, 0, rise), 0]} rotation={[tilt, turn, -0.04]} />
					{[0, 1, 2, 3].map((q) => {
						// The logo's quarters orbit the phone, passing in front of it and behind it.
						const a = q * (Math.PI / 2) + 0.75 * t + 0.6;
						const grow = spring(t - b(1.2) - q * 0.09, 0.7, 14);
						return <Quarter key={q} q={q} scale={0.42 * clamp(grow)} position={[px + Math.cos(a) * 1.55, py + 0.5 * Math.sin(a * 1.3 + q), Math.sin(a) * 1.3]} rotation={[0.35 * t + q, 0.5 * t + q * 2, 0.4 * q]} />;
					})}
					<EffectComposer multisampling={4}>
						<DepthOfField worldFocusDistance={dolly} worldFocusRange={1.6} bokehScale={3.5} />
						<Bloom luminanceThreshold={0.85} intensity={0.45} mipmapBlur />
						<ToneMapping mode={TONE.neutral} />
						<Vignette offset={0.25} darkness={0.55} />
					</EffectComposer>
				</Three>
				<Title lines={['No maths', '*at the table*']} x={L.title.x} y={L.title.y} w={L.title.w} h={wide ? 300 : 260} size={L.title.size} t={t} at={[b(1.6), b(2.3)]} enter="blur" color="#fff" em={LIME} />
			</Fill>
		);
	},
});
