import { clamp, ease, Fill, Hand, lerp, press, prog, scene, spring, Svg, Text, tint, Title } from 'mgs';
import { BAR_R, BAR_W, BARS, BLUE, BRICKS, INK, lay, LIGHT, PITCH, YELLOW } from './parts.tsx';
import { brick, GAP } from './stacks.tsx';

const CLICK = 5.5;
/** The mark's 40-unit box (left edge, the bars' bottom, a unit), the name beside or under it, and the button. */
const G = {
	wide: { mark: { x0: 260, base: 606, u: 8 }, name: { x: 606, y: 340, w: 1100, align: 'left' as const, size: 220 }, button: { x: 560, y: 730, w: 800, h: 120, size: 54 } },
	tall: { mark: { x0: 350, base: 800, u: 9.5 }, name: { x: 64, y: 830, w: 952, align: 'center' as const, size: 200 }, button: { x: 130, y: 1110, w: 820, h: 120, size: 50 } },
};

export default scene({
	cues: ({ b }) => [{ kind: 'whoosh', at: 0.35, gain: 0.8 }, { kind: 'impact', at: b(2), gain: 0.9 }, { kind: 'chime', at: b(2) + 0.05, gain: 0.7 }, { kind: 'pop', at: b(3.2) + 0.06, gain: 0.7 }, { kind: 'click', at: b(CLICK), gain: 1.2 }],
	music: ({ b }) => ({ energy: [[0, 1]], final: b(2) }),
	draw: ({ t, b, f, wide }) => {
		const { mark: M, name, button: B } = wide ? G.wide : G.tall;
		const S = lay(f).stacks;
		const fuse = prog(t, 0, 0.4, ease.move);
		const move = prog(t, 0.3, b(2) - 0.3, ease.camera);
		const [x0, base, u] = [lerp(S.x0, M.x0, move), lerp(S.base, M.base, move), S.u * (M.u / S.u) ** move];
		const answer = t > b(CLICK) ? 0.05 * Math.exp(-(t - b(CLICK)) / 0.15) * Math.cos((t - b(CLICK)) * 18) : 0;
		const cta = spring(t - b(3.2), 0.74, 15);
		const down = press(t, b(CLICK));
		const g = (GAP * PITCH) / 2;
		const cx = x0 + 20 * u, cy = base - 17 * u;
		return (
			<Fill color={LIGHT}>
				<Svg f={f}>
					<g transform={`translate(${cx} ${cy}) scale(${1 + answer}) translate(${-cx} ${-cy})`}>
						{BARS.map(([bx, h, color], c) => {
							const n = BRICKS[c];
							// From the stack of pairs to one solid bar: the gaps close, the height settles, both halves take the bar's colour.
							const [bottom, top] = [lerp(g, 0, fuse), lerp(n * PITCH - g, h, fuse)];
							const [x, y, w, hh] = [x0 + bx * u, base - top * u, BAR_W * u, (top - bottom) * u];
							// The bar's own colour sweeps across and pushes the other half out, so no colour passes through a muddy middle.
							const rx = lerp(PITCH * 0.09, BAR_R, fuse) * u;
							const gold = color !== BLUE;
							const [grow, give] = [(w / 2) * (1 + fuse), (w / 2) * (1 - fuse)];
							return (
								<g key={c}>
									{gold ? <rect x={x} y={y} width={give} height={hh} rx={Math.min(rx, give / 2)} fill={BLUE} /> : <rect x={x + w - give} y={y} width={give} height={hh} rx={Math.min(rx, give / 2)} fill={YELLOW} />}
									{gold ? <rect x={x + w - grow} y={y} width={grow} height={hh} rx={rx} fill={tint(YELLOW, color, fuse)} /> : <rect x={x} y={y} width={grow} height={hh} rx={rx} fill={BLUE} />}
									{fuse < 1 && Array.from({ length: n - 1 }, (_, j) => <rect key={j} x={x - 1} y={base - (brick(j).top + g) * u} width={w + 2} height={2 * g * u * (1 - fuse)} fill={LIGHT} />)}
								</g>
							);
						})}
					</g>
				</Svg>
				<Title lines="Tallyport" x={name.x} y={name.y} w={name.w} h={270} size={name.size} weight={680} align={name.align} valign="middle" t={t} at={b(2)} enter="blur" by="letter" color={INK} />
				{cta > 0 && <div style={{ position: 'absolute', left: B.x, top: B.y, width: B.w, height: B.h, borderRadius: B.h / 2, background: BLUE, display: 'grid', placeItems: 'center', opacity: clamp(cta * 4), transform: `translateY(${(1 - cta) * 60}px) scale(${1 - 0.05 * down})` }}><Text size={B.size} color="#fff" weight={640}>Try it at tallyport.example</Text></div>}
				<Hand t={t} from={{ x: f.w + 140, y: f.h + 160 }} stops={[{ x: B.x + B.w * 0.9, y: B.y + B.h * 0.6, at: b(CLICK) - 0.08, dur: 0.6 }]} clicks={[b(CLICK)]} size={wide ? 134 : 124} />
			</Fill>
		);
	},
});
