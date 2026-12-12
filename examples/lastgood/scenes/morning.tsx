import { ease, Fill, lerp, prog, scene, tint, Title } from 'mgs';
import { Clock, GREEN, INK, LINE, Svg } from './parts.tsx';
import { LOW } from './scale.tsx';

export default scene({
	cues: ({ b }) => [{ kind: 'whoosh', at: 0.1, gain: 0.5 }, { kind: 'tick', at: b(1), gain: 1.6 }, { kind: 'pop', at: b(1) + 0.14, gain: 0.5, x: 0.6 }],
	music: () => ({ energy: [[0, 1]] }),
	draw: ({ t, b, f, len }) => {
		const p = prog(t, 0, 0.45, ease.expo);
		return (
			<Fill color={INK}>
				<div style={{ position: 'absolute', inset: 0, height: lerp(LOW, LINE.y, p), overflow: 'hidden' }}><Clock color="#fff" seen={t < b(1) + 0.1} turn={prog(t, b(1) - 0.1, 0.32, ease.camera)} dy={(1 - p) * 230} /></div>
				<Title lines="Back to bed" x={132} y={720} w={1660} h={190} size={176} t={t} at={b(1.8)} out={len - 0.17} enter="ink" color="#fff" />
				<Svg f={f}><path d={`M-20 ${lerp(LOW, LINE.y, p)}H${f.w + 20}`} stroke={tint('#FFFFFF', GREEN, prog(t, 0, 0.35, ease.linear))} strokeWidth={LINE.w} /></Svg>
			</Fill>
		);
	},
});
