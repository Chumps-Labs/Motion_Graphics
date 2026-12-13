import { clamp, ease, Fill, lerp, prog, scene, Scenery, spring, Svg, Text, tint, Title } from 'mgs';
import { around, Face, INK, lay, LIGHT, LIME, SEAT, SOFT, VIOLET, wedge } from './parts.tsx';
import { label, pale } from './pie.tsx';

/** The beat each friend pays on: top left, top right, bottom right. You paid already. */
const PAID = [1, 2, 3];
const CLOSE = 4; // everyone has paid; the slices close up into the mark
const LEFT = ['$64.80', '$43.20', '$21.60', '$0.00'];

export default scene({
	cues: ({ b }) => [
		...PAID.flatMap((n, i) => [{ kind: 'note' as const, at: b(n), gain: 1.4, step: i * 2, x: [0.25, 0.75, 0.75][i] }, { kind: 'pop' as const, at: b(n), gain: 0.9, x: [0.25, 0.75, 0.75][i] }]),
		{ kind: 'impact', at: b(CLOSE), gain: 1 }, { kind: 'chime', at: b(CLOSE) + 0.05, gain: 0.6 }, { kind: 'whoosh', at: b(7.6), gain: 0.7 },
	],
	music: ({ b }) => ({ energy: [[0, 3], [b(CLOSE), 4]], hush: [[b(CLOSE) - 0.3, b(CLOSE)]], home: b(CLOSE) }),
	draw: ({ t, now, b, f, wide }) => {
		const L = lay(f);
		const { x: cx, y: cy, r } = L.pie;
		const paid = PAID.map((n) => clamp((t - b(n)) / 0.12));
		const left = PAID.filter((n) => now >= b(n) - 1e-4).length;
		const close = prog(t, b(CLOSE) - 0.1, 0.32, ease.camera);
		// In the logo the four quarters stand one unit apart on each axis, out of a radius of fifteen.
		const gap = lerp(r * 0.08, (r / 15) * Math.SQRT2, close);
		const counter = 1 - prog(t, b(CLOSE) + 0.1, 0.25, ease.exit);
		const fill = (i: number) => (i === 3 ? LIME : tint(pale, VIOLET, paid[i]));
		const bump = (i: number) => (i < 3 && t > b(PAID[i]) ? 1 + 0.07 * Math.exp(-(t - b(PAID[i])) / 0.12) : 1);
		const counterBox = wide ? { x: L.title.x, y: 300 } : { x: L.title.x, y: 290 };
		return (
			<Fill color={LIGHT}>
				<Svg f={f}>
					{[0, 1, 2, 3].map((i) => <path key={i} d={wedge(cx, cy, r * bump(i), i, gap)} fill={fill(i)} />)}
				</Svg>
				{close < 0.6 && [0, 1, 2, 3].map((i) => {
					const [x, y] = around(cx, cy, r, i, 0.5);
					return <div key={i} style={{ position: 'absolute', left: x - 120, top: y - label(f) * 0.62, width: 240, textAlign: 'center', opacity: 1 - close / 0.6 }}><Scenery><Text size={label(f)} font="Inter" weight={700} color={i === 3 ? INK : paid[i] > 0.5 ? '#fff' : VIOLET} track={-0.03}>$21.60</Text></Scenery></div>;
				})}
				{[0, 1, 2, 3].map((i) => {
					const [x, y] = around(cx, cy, r, i, lerp(1.42, 0.4, close));
					const s = 1 - close;
					const pill = i === 3 ? 1 : spring(t - b(PAID[i]), 0.6, 16);
					return s > 0.02 && (
						<div key={i}>
							<Face x={x} y={y} d={L.face * 0.9} who={SEAT[i]} scale={s} />
							{pill > 0.01 && <div style={{ position: 'absolute', left: x - 80, top: y + L.face * 0.4, width: 160, padding: '4px 0 8px', borderRadius: 99, background: LIME, textAlign: 'center', transform: `scale(${pill * s})` }}><Scenery><Text size={wide ? 40 : 48} color={INK} weight={700} track={0}>Paid</Text></Scenery></div>}
						</div>
					);
				})}
				{counter > 0 && (
					<div style={{ position: 'absolute', left: counterBox.x, top: counterBox.y, opacity: counter }}>
						<Text size={wide ? 54 : 50} color={SOFT} weight={560} reads="Left to pay">Left to pay</Text>
						<Text size={wide ? 190 : 160} font="Inter" weight={700} color={left === 3 ? VIOLET : INK} track={-0.05} reads="$0.00" style={{ fontVariantNumeric: 'tabular-nums' }}>{LEFT[left]}</Text>
					</div>
				)}
				<Title lines={['Everyone paid', 'in 9 seconds']} x={counterBox.x} y={counterBox.y} w={wide ? 760 : L.title.w} h={wide ? 360 : 300} size={wide ? 128 : 126} t={t} at={b(CLOSE) + 0.3} enter="blur" color={INK} em={VIOLET} />
			</Fill>
		);
	},
});
