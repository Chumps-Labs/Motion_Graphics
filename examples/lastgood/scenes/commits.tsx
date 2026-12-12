import { clamp, ease, Fill, lerp, pop, prog, rand, scene, Scenery, Text, tint, Title } from 'mgs';
import { ALERT, Alert, Flood, GREEN, INK, PAPER, path, RED, Ring, snake, Svg } from './parts.tsx';

// The last good deploy and the 146 commits after it: 147 rings, 21 by 7.
const { at: SPOTS } = snake(147, { x: 92, y: 372, w: 1736, h: 660 }, 21);
const LAST = SPOTS.length - 1;
const R = 22;

export default scene({
	cues: ({ b, len }) => [
		{ kind: 'whoosh', at: 0.18, gain: 0.9, x: 0.9 },
		...Array.from({ length: 24 }, (_, i) => ({ kind: 'tick' as const, at: 0.4 + 1.25 * ease.camera((i + 0.5) / 24), gain: 0.28 + i * 0.012, x: rand(i) })),
		{ kind: 'pop', at: 1.68, gain: 0.8, x: 0.05 },
		{ kind: 'bloom', at: b(3.2), gain: 0.9 },
		{ kind: 'riser', at: len, gain: 0.7 }, { kind: 'whoosh', at: len - 0.12, gain: 0.8, x: 0.1 },
	],
	music: () => ({ energy: [[0, 2]] }),
	draw: ({ t, b, f, len }) => {
		const p = prog(t, 0.36, 1.35, ease.camera); // how far back the line has run
		const reach = LAST * (1 - p);
		const k = Math.ceil(reach);
		const part = k - reach;
		const tip: [number, number] = k > 0 ? [lerp(SPOTS[k][0], SPOTS[k - 1][0], part), lerp(SPOTS[k][1], SPOTS[k - 1][1], part)] : SPOTS[0];
		const doubt = (i: number) => { const q = (t - b(3.2)) / 0.9 - (1 - i / LAST) * 0.8; return q > 0 && q < 0.35 ? Math.sin((q / 0.35) * Math.PI) : 0; }; // suspicion runs down the line
		const tag = pop('saas')(clamp((t - 1.78) / 0.4)); // where the product gets its name
		const away = prog(t, len - 0.36, 0.36, ease.exit);
		const q = prog(t, 0, 0.44, ease.camera); // the alert shrinks into the newest commit
		const [lx, ly] = SPOTS[LAST];
		const dot = 2 * (R + 4);
		return (
			<Fill color={tint(RED, PAPER, prog(t, 0, 0.24, ease.linear))}>
				<Title lines={['146 new commits', '*One* broke it']} x={92} y={74} w={1736} h={270} size={128} t={t} at={[0.3, b(3)]} enter="waterfall" color={INK} em="#D9300F" />
				<Svg f={f}>
					{t > 0.36 && <path d={path([...SPOTS.slice(k).reverse(), tip], 30)} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />}
					{SPOTS.map(([x, y], i) => {
						if (i < reach - 0.2 || i === LAST || t < 0.36 || (i > 0 && i < 4 && tag > 0.6)) return null; // the label covers the first three
						const born = 0.36 + 1.35 * inverse((LAST - i) / LAST);
						const q = pop('saas')(clamp((t - born) / 0.34));
						const d = doubt(i);
						const first = i === 0;
						return <Ring key={i} x={x} y={y} r={(first ? 34 : R) * q * (1 + d * 0.28)} w={first ? 16 : 9} color={first ? GREEN : d > 0.12 ? RED : INK} inside={PAPER} />;
					})}
				</Svg>
				{tag > 0 && <div style={{ position: 'absolute', left: SPOTS[0][0] + 52, top: SPOTS[0][1] - 37, padding: '7px 26px 13px', borderRadius: 99, background: GREEN, transformOrigin: '0 50%', transform: `scale(${tag})` }}><Scenery><Text size={46} color={INK}>last good</Text></Scenery></div>}
				<Alert x={lerp(ALERT.x, lx - dot / 2, q)} y={lerp(ALERT.y, ly - dot / 2, q)} w={lerp(ALERT.w, dot, q)} h={lerp(ALERT.h, dot, q)} r={lerp(ALERT.r, dot / 2, Math.min(1, q * 1.4))} color={tint('#FFFFFF', RED, clamp((t - 0.05) / 0.12))} words={1 - clamp(t / 0.1)} seen />
				{away > 0 && <Flood f={f} x={SPOTS[0][0]} y={SPOTS[0][1]} r={34} p={away} color={GREEN} />}
			</Fill>
		);
	},
});

/** When, from 0 to 1, the line's easing reaches a given share of its way. */
function inverse(v: number): number {
	let [lo, hi] = [0, 1];
	for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (ease.camera(m) < v) lo = m; else hi = m; }
	return lo;
}
