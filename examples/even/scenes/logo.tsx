import { clamp, ease, Fill, lerp, press, prog, scene, spring, Svg, Text, Title, travel } from 'mgs';
import { INK, lay, LIGHT, LIME, Touch, VIOLET, wedge } from './parts.tsx';

const CLICK = 5;
/** 16:9: the mark beside the name. 9:16: the mark above it, everything centred. */
const G = {
	wide: { mark: { x: 660, y: 430, r: 150 }, name: { x: 860, y: 300, w: 760, align: 'left' as const }, button: { x: 560, y: 650, w: 800, h: 128, size: 58 } },
	tall: { mark: { x: 540, y: 640, r: 160 }, name: { x: 90, y: 820, w: 900, align: 'center' as const }, button: { x: 130, y: 1060, w: 820, h: 124, size: 56 } },
};

export default scene({
	cues: ({ b }) => [{ kind: 'whoosh', at: 0.2, gain: 0.8 }, { kind: 'impact', at: b(1), gain: 0.9 }, { kind: 'chime', at: b(1) + 0.05, gain: 0.7 }, { kind: 'pop', at: b(2.3) + 0.06, gain: 0.7 }, { kind: 'click', at: b(CLICK), gain: 1.2 }],
	music: ({ b }) => ({ energy: [[0, 1]], final: b(1) }),
	draw: ({ t, b, f, wide }) => {
		const { mark: M, name, button: B } = wide ? G.wide : G.tall;
		const L = lay(f);
		// The four quarters fly in from where the phone was and close on the last chord.
		const land = prog(t, 0.05, b(1) - 0.05, ease.move);
		const turn = (1 - land) * 140;
		const gap = lerp(M.r * 0.9, (M.r / 15) * Math.SQRT2, land);
		const answer = t > b(CLICK) ? 0.06 * Math.exp(-(t - b(CLICK)) / 0.15) * Math.cos((t - b(CLICK)) * 18) : 0;
		const cta = spring(t - b(2.3), 0.74, 15);
		const finger = travel(t, { x: f.w + 120, y: f.h + 160 }, [{ x: B.x + B.w * 0.94, y: B.y + B.h * 0.62, at: b(CLICK) - 0.06, dur: 0.6 }]);
		const down = press(t, b(CLICK));
		const from = { x: L.phone.x + L.phone.w / 2, y: f.h * 0.9 };
		const [mx, my] = [lerp(from.x, M.x, land), lerp(from.y, M.y, land)];
		return (
			<Fill color={LIGHT}>
				<Svg f={f}>
					<g transform={`rotate(${turn} ${mx} ${my}) scale(${1 + answer})`} style={{ transformOrigin: `${mx}px ${my}px` }}>
						{[0, 1, 2, 3].map((i) => <path key={i} d={wedge(mx, my, M.r * lerp(0.5, 1, land), i, gap)} fill={i === 3 ? LIME : VIOLET} />)}
					</g>
				</Svg>
				<Title lines="Even" x={name.x} y={name.y} w={name.w} h={260} size={wide ? 240 : 210} weight={700} align={name.align} valign="middle" t={t} at={b(1)} enter="blur" by="letter" color={INK} />
				{cta > 0 && <div style={{ position: 'absolute', left: B.x, top: B.y, width: B.w, height: B.h, borderRadius: B.h / 2, background: VIOLET, display: 'grid', placeItems: 'center', opacity: clamp(cta * 4), transform: `translateY(${(1 - cta) * 60}px) scale(${1 - 0.05 * down})` }}><Text size={B.size} color="#fff" weight={640}>Get it at even.example</Text></div>}
				<Touch x={finger.x} y={finger.y} d={wide ? 96 : 120} press={down} on={clamp((t - b(CLICK) + 0.75) / 0.2)} />
			</Fill>
		);
	},
});
