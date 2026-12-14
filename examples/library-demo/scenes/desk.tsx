import { ease, Fill, lerp, prog, scene, Title } from 'mgs';
import { Bloom, DepthOfField, EffectComposer, Hdri, Material, Model, PerspectiveCamera, Three, TONE, ToneMapping, Vignette } from 'mgs/3d';

/** Four props from the library on a desk, in a photo studio's light. Everything here was fetched the first time it was used. */
export default scene({
	cues: ({ b }) => [{ kind: 'whoosh', at: 0.15, gain: 0.7 }, { kind: 'swish', at: b(2), gain: 0.5 }],
	music: () => ({ energy: [[0, 2]] }),
	draw: ({ t, b, f, wide, c, len }) => {
		const move = prog(t, 0, len, ease.move);
		const cam: [number, number, number] = wide ? [lerp(-1.4, 0.6, move), lerp(1.7, 1.45, move), lerp(4.6, 3.9, move)] : [lerp(-0.6, 0.3, move), lerp(2.2, 1.9, move), lerp(5.6, 4.9, move)];
		return (
			<Fill color={c.ink}>
				<Three f={f} t={t}>
					<color attach="background" args={[c.ink]} />
					<PerspectiveCamera makeDefault position={cam} fov={wide ? 32 : 44} onUpdate={(x) => x.lookAt(wide ? 0.55 : 0, 0.45, 0)} />
					<Hdri name="studio" intensity={0.9} rotation={1.2} />
					<directionalLight position={[3, 6, 4]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} />
					<mesh rotation-x={-Math.PI / 2} receiveShadow>
						<planeGeometry args={[12, 8]} />
						<Material name="desk" repeat={3} />
					</mesh>
					<Model name="vase" size={0.8} stand position={[0.15, 0, 0.55]} rotation={[0, 0.3 * move, 0]} />
					<Model name="books" size={1.1} stand position={[-0.95, 0, -0.2]} rotation={[0, 0.35, 0]} />
					<Model name="plant" size={1.35} stand position={[1.4, 0, -0.5]} />
					<Model name="lamp" size={1.7} stand position={[2.7, 0, -1.3]} rotation={[0, -0.9, 0]} />
					<EffectComposer multisampling={4}>
						<DepthOfField worldFocusDistance={Math.hypot(cam[0] - 0.2, cam[1] - 0.3, cam[2] - 0.55)} worldFocusRange={2.2} bokehScale={2.5} />
						<Bloom luminanceThreshold={1} intensity={0.3} mipmapBlur />
						<ToneMapping mode={TONE.neutral} />
						<Vignette offset={0.25} darkness={0.5} />
					</EffectComposer>
				</Three>
				<Title lines={['Real props.', '*Free to use.*']} font="Space Grotesk" weight={700} x={wide ? 110 : f.safe.x + 10} y={wide ? 90 : f.safe.y + 20} w={wide ? 900 : f.safe.w - 20} h={wide ? 260 : 300} size={wide ? 120 : 112} t={t} at={[b(1), b(1.6)]} enter="blur" color="#fff" em={c.accent} />
			</Fill>
		);
	},
});
