import { arrive, ease, Fill, leave, prog, scene, Svg, Text, Title } from 'mgs';
import { BLUE, Clock, INK, lay, LIGHT, when, YELLOW } from './parts.tsx';

const SWEEP = [0.3, 1.4]; // seconds the hand takes for its 3.5 hours

export default scene({
	cues: () => [
		...Array.from({ length: 6 }, (_, i) => ({ kind: 'tick' as const, at: SWEEP[0] + (SWEEP[1] - SWEEP[0]) * when(ease.move, (i + 1) / 7), gain: 0.6, x: 0.7 })),
		{ kind: 'chime', at: SWEEP[1] - 0.05, gain: 0.8 },
	],
	music: () => ({ energy: [[0, 2]] }),
	draw: ({ t, now, b, len, f, wide }) => {
		const L = lay(f);
		const C = L.clock;
		const h = 3.5 * prog(t, SWEEP[0], SWEEP[1] - SWEEP[0], ease.move);
		return (
			<Fill color={LIGHT}>
				<div style={{ position: 'absolute', inset: 0, ...arrive(t, 0, 'left', true), ...leave(t, len, 'up', true) }}>
					<Svg f={f}><Clock x={C.x} y={C.y} r={C.r} turn={h} color={INK} hand={BLUE} arc={YELLOW} /></Svg>
					<div style={{ position: 'absolute', left: C.x - 250, top: C.y + C.r * 0.3, width: 500, textAlign: 'center' }}><Text size={wide ? 56 : 52} font="Inter" weight={650} color={INK} reads="3.5 hours">{`${(3.5 * prog(now, SWEEP[0], SWEEP[1] - SWEEP[0], ease.move)).toFixed(1)} hours`}</Text></div>
					<Title lines={['Now closed', '*by lunch*']} x={L.title.x} y={L.title.y} w={L.title.w} h={wide ? 360 : 260} size={L.title.size} t={t} at={[0.15, b(1.6)]} enter="slam" color={INK} em={BLUE} />
				</div>
			</Fill>
		);
	},
});
