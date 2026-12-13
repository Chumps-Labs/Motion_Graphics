import { clamp, ease, Fill, leave, prog, rand, scene, spring, Svg, Title } from 'mgs';
import { Domino, INK, lay, UNMATCHED, YELLOW } from './parts.tsx';

/** The grid of 214 pairs: as many columns as keep the cells square in the box. */
export function grid(box: { x: number; y: number; w: number; h: number }) {
	const cols = Math.round(Math.sqrt((214 * box.w) / box.h));
	const rows = Math.ceil(214 / cols);
	const [cw, ch] = [box.w / cols, box.h / rows];
	return { w: Math.min(cw, ch * 1.4) * 0.82, at: (i: number): [number, number] => [box.x + cw * ((i % cols) + 0.5), box.y + ch * (Math.floor(i / cols) + 0.5)] };
}
const SPLIT = 3; // the beat the 82 lose their partner

export default scene({
	cues: ({ b, len }) => [
		...Array.from({ length: 22 }, (_, i) => ({ kind: 'tick' as const, at: 0.12 + i * 0.055, gain: 0.5 + i * 0.012, x: rand(i) })),
		{ kind: 'drop', at: b(SPLIT), gain: 1, step: 0, x: 0.7 }, { kind: 'bloom', at: b(SPLIT) + 0.15, gain: 0.7 },
		{ kind: 'whoosh', at: len - 0.12, gain: 0.8, x: 0.2 },
	],
	music: ({ b }) => ({ energy: [[0, 1], [b(SPLIT), 2]] }),
	draw: ({ t, b, f, len, wide }) => {
		const L = lay(f);
		const g = grid(L.grid);
		const split = prog(t, b(SPLIT), 0.3, ease.expo);
		return (
			<Fill color={INK}>
				<div style={{ position: 'absolute', inset: 0, ...leave(t, len, 'left', true) }}>
					<Svg f={f}>
						{Array.from({ length: 214 }, (_, i) => {
							const [x, y] = g.at(i);
							const pop = spring(t + 0.3 - i * 0.0055, 0.65, 18); // the first are there from the first frame
							const lost = UNMATCHED.has(i);
							// The ones without a match shiver and come apart.
							const shiver = lost && t > b(SPLIT) ? Math.sin(t * 38 + i) * 1.5 * clamp((t - b(SPLIT)) / 0.3) : 0;
							return pop > 0.02 && <Domino key={i} x={x + shiver} y={y} w={g.w} scale={pop} apart={lost ? split * g.w * 0.22 : 0} dim={lost ? split : 0} />;
						})}
					</Svg>
					<Title lines={['214 payments', '*82* without a match']} x={L.title.x} y={L.title.y} w={L.title.w} h={wide ? 360 : 260} size={L.title.size} t={t} at={[0.2, b(SPLIT) + 0.1]} enter="waterfall" color="#fff" em={YELLOW} />
				</div>
			</Fill>
		);
	},
});
