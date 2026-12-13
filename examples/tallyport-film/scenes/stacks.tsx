import { ease, Fill, land, prog, rand, scene, Scenery, Svg, Text, Title } from 'mgs';
import { BAR_W, BARS, BLUE, BRICKS, INK, lay, LIGHT, PITCH, SOFT, YELLOW } from './parts.tsx';

/** The matched pairs, in the order they land: a row at a time, across the three stacks. */
export const ORDER = (() => { const o: [c: number, j: number][] = []; for (let j = 0; j < 12; j++) for (let c = 0; c < 3; c++) if (j < BRICKS[c]) o.push([c, j]); return o; })();
const lands = (k: number) => -0.15 + k * 0.06; // the first are already falling on the first frame
export const GAP = 0.12; // between bricks, as a share of the pitch

/** A brick's rectangle in the logo's units: its bottom and top, measured up from the bars' bottom. */
export const brick = (j: number) => ({ bottom: j * PITCH + (GAP * PITCH) / 2, top: (j + 1) * PITCH - (GAP * PITCH) / 2 });

export default scene({
	cues: () => [{ kind: 'whoosh', at: 0.05, gain: 0.6 }, ...ORDER.filter((_, k) => k % 2 === 0).map((_, i) => ({ kind: 'tick' as const, at: lands(i * 2) + 0.3, gain: 0.7, x: 0.7 })), { kind: 'pop', at: lands(ORDER.length - 1) + 0.32, gain: 0.8 }],
	music: () => ({ energy: [[0, 2]] }),
	draw: ({ t, f, len, wide }) => {
		const L = lay(f);
		const S = L.stacks;
		return (
			<Fill color={LIGHT}>
				<Svg f={f}>
					{ORDER.map(([c, j], k) => {
						const p = prog(t, lands(k), 0.42, land);
						if (p <= 0) return null;
						const [bx] = BARS[c];
						const r = brick(j);
						const [x, y, w, h] = [S.x0 + bx * S.u, S.base - r.top * S.u, BAR_W * S.u, (r.top - r.bottom) * S.u];
						const fall = (1 - p) * Math.min(y + h + 120 + rand(k) * 200, wide ? 2000 : 380);
						const spin = (1 - p) * (rand(k + 9) - 0.5) * 50;
						return (
							<g key={k} opacity={wide ? 1 : Math.min(1, p * 4)} transform={`translate(${(1 - p) * (rand(k + 3) - 0.5) * 160} ${-fall}) rotate(${spin} ${x + w / 2} ${y + h / 2})`}>
								<rect x={x} y={y} width={w / 2} height={h} rx={h * 0.1} fill={BLUE} />
								<rect x={x + w / 2} y={y} width={w / 2} height={h} rx={h * 0.1} fill={YELLOW} />
							</g>
						);
					})}
				</Svg>
				<Scenery>
					{['Bank', 'Bills', 'Ledger'].map((name, c) => (
						<div key={name} style={{ position: 'absolute', left: S.x0 + (BARS[c][0] + BAR_W / 2) * S.u - 150, top: S.base - BRICKS[c] * PITCH * S.u - (wide ? 58 : 60), width: 300, textAlign: 'center', opacity: prog(t, lands(ORDER.findLastIndex(([cc]) => cc === c)) + 0.3, 0.3, ease.expo) - prog(t, len - 0.3, 0.25, ease.linear) }}><Text size={wide ? 36 : 38} font="Inter" weight={620} track={-0.01} color={SOFT}>{name}</Text></div>
					))}
				</Scenery>
				<Title lines={['Bank, bills, ledger.', '*One place.*']} x={L.title.x} y={L.title.y} w={L.title.w} h={wide ? 360 : 260} size={L.title.size} t={t} at={[0.1, 0.9]} out={len - 0.35} color={INK} em={BLUE} />
			</Fill>
		);
	},
});

