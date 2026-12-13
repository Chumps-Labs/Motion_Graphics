import { arrive, ease, Fill, scene, Svg, Text, Title } from 'mgs';
import { Clock, INK, lay, when, YELLOW } from './parts.tsx';

/** The hand's hours at time t: six turns of the dial, three days. */
export const hours = (t: number) => 72 * ease.camera(Math.min(1, Math.max(0, (t - 0.3) / 2.1)));

export default scene({
	cues: ({ b }) => [
		...Array.from({ length: 18 }, (_, i) => ({ kind: 'tick' as const, at: 0.3 + 2.1 * when(ease.camera, (i + 1) / 19), gain: 0.6, x: 0.7 })),
		{ kind: 'impact', at: 2.45, gain: 0.6, x: 0.7 }, { kind: 'whoosh', at: b(0.1), gain: 0.6 },
	],
	music: () => ({ energy: [[0, 2]] }),
	draw: ({ t, b, f, wide }) => {
		const L = lay(f);
		const C = L.clock;
		const h = hours(t);
		const day = Math.min(3, Math.floor(h / 24) + 1);
		return (
			<Fill color={INK}>
				<div style={{ position: 'absolute', inset: 0, ...arrive(t, 0, 'left', true) }}>
					<Svg f={f}><Clock x={C.x} y={C.y} r={C.r} turn={h} color="#fff" hand={YELLOW} /></Svg>
					<div style={{ position: 'absolute', left: C.x - 200, top: C.y + C.r * 0.3, width: 400, textAlign: 'center' }}><Text size={wide ? 56 : 52} color={YELLOW} weight={650} reads="Day 3">{`Day ${day}`}</Text></div>
					<Title lines={['Three days', 'of checking']} x={L.title.x} y={L.title.y} w={L.title.w} h={wide ? 360 : 260} size={L.title.size} t={t} at={[b(0.4), b(0.9)]} enter="blur" color="#fff" />
				</div>
			</Fill>
		);
	},
});
