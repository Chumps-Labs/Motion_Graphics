import { arrive, clamp, ease, Fill, leave, prog, scene, Scenery, spring, Svg, Text } from 'mgs';
import { BLUE, INK, LIGHT, SOFT, YELLOW } from './parts.tsx';

const FROM = 107377.5;
const RUN = [0.25, 1.45]; // seconds the difference runs down
const money = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Bank and ledger as two bars: the ledger comes up short by the difference, and catches up as it runs down. */
const G = {
	wide: { label: 230, number: 290, size: 180, bars: { x: 335, w: 1250, y: [600, 720], h: 90 }, agree: 860, small: 64, tag: 38 },
	tall: { label: 330, number: 390, size: 130, bars: { x: 140, w: 800, y: [760, 880], h: 90 }, agree: 1060, small: 58, tag: 36 },
};

export default scene({
	cues: () => [
		{ kind: 'whoosh', at: 0.05, gain: 0.6 },
		...Array.from({ length: 10 }, (_, i) => ({ kind: 'tick' as const, at: RUN[0] + (RUN[1] - RUN[0]) * (i / 10) ** 1.6, gain: 0.5, x: 0.5 })),
		{ kind: 'impact', at: RUN[1] + 0.02, gain: 0.8 }, { kind: 'confirm', at: RUN[1] + 0.08, gain: 0.9 },
	],
	music: () => ({ energy: [[0, 3]] }),
	draw: ({ t, now, len, f, wide }) => {
		const L = wide ? G.wide : G.tall;
		const B = L.bars;
		const left = 1 - prog(now, RUN[0], RUN[1] - RUN[0], ease.expo);
		const short = 1 - 0.2 * (1 - prog(t, RUN[0], RUN[1] - RUN[0], ease.expo));
		const hit = t > RUN[1] ? Math.exp(-(t - RUN[1]) / 0.18) * Math.sin((t - RUN[1]) * 22) * 0.012 : 0;
		const agree = spring(t - RUN[1] - 0.12, 0.74, 15);
		const centre = { position: 'absolute' as const, left: 0, width: f.w, display: 'flex', justifyContent: 'center' };
		return (
			<Fill color={LIGHT}>
				<div style={{ position: 'absolute', inset: 0, ...arrive(t, 0, 'up', true), ...leave(t, len, 'left', true) }}>
					<div style={{ ...centre, top: L.label }}><Text size={wide ? 46 : 50} font="Inter" weight={600} track={-0.02} color={SOFT}>Unexplained difference</Text></div>
					<div style={{ ...centre, top: L.number, transform: `scale(${1 + hit * 3})` }}><Text size={L.size} font="Inter" weight={680} track={-0.045} color={left < 0.001 ? BLUE : INK} reads="$0.00">{money(FROM * left)}</Text></div>
					<Svg f={f}>
						<g transform={`translate(${B.x + B.w / 2} 0) scale(${1 + hit}) translate(${-B.x - B.w / 2} 0)`}>
							<rect x={B.x} y={B.y[0]} width={B.w} height={B.h} rx={B.h * 0.3} fill={YELLOW} />
							<rect x={B.x + B.w * short} y={B.y[1]} width={B.w * (1 - short)} height={B.h} rx={B.h * 0.3} fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={4} strokeDasharray="14 12" />
							<rect x={B.x} y={B.y[1]} width={B.w * short} height={B.h} rx={B.h * 0.3} fill={BLUE} />
						</g>
					</Svg>
					<Scenery>
						<div style={{ position: 'absolute', left: B.x + 30, top: B.y[0] + B.h / 2 - L.tag * 0.55 }}><Text size={L.tag} font="Inter" weight={650} track={-0.01} color={INK}>Bank</Text></div>
						<div style={{ position: 'absolute', left: B.x + 30, top: B.y[1] + B.h / 2 - L.tag * 0.55 }}><Text size={L.tag} font="Inter" weight={650} track={-0.01} color="#fff">Ledger</Text></div>
					</Scenery>
					{agree > 0 && <div style={{ ...centre, top: L.agree, opacity: clamp(agree * 3), transform: `translateY(${(1 - agree) * 40}px)` }}><Text size={L.small} color={INK} weight={650}>Bank and ledger agree</Text></div>}
				</div>
			</Fill>
		);
	},
});
