import { clamp, ease, Fill, land, lerp, prog, scene, spring, Text, Title } from 'mgs';
import { Bloom, EffectComposer, gradient, N8AO, PerspectiveCamera, Three, TONE, ToneMapping } from 'mgs/3d';
import { INK, LIGHT, Quarter, seat, Studio, VIOLET } from './parts.tsx';

const LOCK = 2.2; // the beat the quarters close
/** Where the mark sits in the world, how big, and where the name and the button go on the page. */
const G = {
	wide: { fov: 30, mark: [-1.75, 0.1], k: 0.8, name: { x: 860, y: 450, w: 860, align: 'left' as const }, button: { x: 868, y: 740, w: 700, h: 120, size: 52 } },
	tall: { fov: 40, mark: [0, 1.6], k: 0.78, name: { x: 64, y: 880, w: 952, align: 'center' as const }, button: { x: 160, y: 1110, w: 760, h: 116, size: 48 } },
};
/** Where each quarter comes from: a corner of its own, far off and turned. */
const FROM = [[3.2, 2.2, -1.5], [-3.4, 2.1, 1], [-3, -2.4, -2], [3.3, -2.2, 1.5]];

export default scene({
	cues: ({ b }) => [{ kind: 'whoosh', at: 0.1, gain: 0.8 }, { kind: 'impact', at: b(LOCK), gain: 1 }, { kind: 'chime', at: b(LOCK) + 0.05, gain: 0.7 }, { kind: 'swish', at: b(3.4), gain: 0.5 }, { kind: 'pop', at: b(4.6) + 0.06, gain: 0.7 }],
	music: ({ b }) => ({ energy: [[0, 1]], final: b(LOCK) }),
	draw: ({ t, b, f, wide }) => {
		const L = wide ? G.wide : G.tall;
		const [mx, my] = L.mark;
		const lock = b(LOCK);
		// After the lock the mark turns from three-quarters to face us, and a light runs across it.
		const face = lerp(0.75, 0, spring(t - lock, 0.8, 6)) + 0.12 * Math.sin((t - lock) * 0.9) * Math.min(1, Math.max(0, t - lock));
		const hit = t > lock ? 0.06 * Math.exp(-(t - lock) / 0.12) * Math.cos((t - lock) * 30) : 0;
		const sweep = lerp(-1.4, 1.4, prog(t, b(3.2), b(5.2) - b(3.2), ease.camera));
		const cta = spring(t - b(4.6), 0.74, 15);
		const B = L.button;
		return (
			<Fill color={LIGHT}>
				<Three f={f} t={t}>
					<color attach="background" args={[LIGHT]} />
					<PerspectiveCamera makeDefault position={[0, 0.35, 8.2 - 0.12 * t]} fov={L.fov} />
					<Studio sweep={sweep} k={1.15} />
					<mesh position={[0, 0, -5]} scale={[34, 34, 1]}>
						<planeGeometry />
						<meshBasicMaterial map={gradient([[0, '#FFFFFF'], [0.5, LIGHT], [1, '#E2DCFF']])} toneMapped={false} />
					</mesh>
					<group position={[mx, my, 0]} rotation={[0.08, face, 0]} scale={L.k * (1 + hit)}>
						{[0, 1, 2, 3].map((q) => {
							const p = prog(t, -0.25 + q * 0.07, lock + 0.25 - q * 0.07, land); // in flight from the first frame
							const s = seat(q);
							const [fx, fy, fz] = FROM[q];
							return <Quarter key={q} q={q} position={[lerp(fx, s.x, p), lerp(fy, s.y, p), lerp(fz, 0, p)]} rotation={[(1 - p) * (2.2 + q), (1 - p) * (1.6 - q), (1 - p) * (q - 1.5)]} />;
						})}
					</group>
					{/* A surface just behind the mark catches its shadow: the soft drop shadow of something standing off the page. */}
					<mesh position={[0, 0, -0.75]} receiveShadow>
						<planeGeometry args={[30, 30]} />
						<shadowMaterial opacity={0.16 * clamp((t - 0.4) / 0.6)} color={INK} />
					</mesh>
					<EffectComposer multisampling={4} enableNormalPass>
						<N8AO aoRadius={0.5} intensity={1.6} quality="medium" />
						<Bloom luminanceThreshold={0.9} intensity={0.3} mipmapBlur />
						<ToneMapping mode={TONE.neutral} />
					</EffectComposer>
				</Three>
				<Title lines="Even" x={L.name.x} y={L.name.y} w={L.name.w} h={260} size={wide ? 240 : 200} weight={700} align={L.name.align} valign="middle" t={t} at={b(LOCK) + 0.15} enter="blur" by="letter" color={INK} />
				{cta > 0 && <div style={{ position: 'absolute', left: B.x, top: B.y, width: B.w, height: B.h, borderRadius: B.h / 2, background: VIOLET, display: 'grid', placeItems: 'center', opacity: clamp(cta * 4), transform: `translateY(${(1 - cta) * 60}px)` }}><Text size={B.size} color="#fff" weight={640}>Get it at even.example</Text></div>}
			</Fill>
		);
	},
});
