import { clamp, ease, Fill, Hand, lerp, press, prog, scene, spring, Text, tint, Title } from 'mgs';
import { Clock, GREEN, INK, lay, PAPER, Ring, Svg } from './parts.tsx';

// The logo is 40 units wide: two ends of a line, at 3-13 and 27-37, and a ring of radius 7.5 between them.
const SIZE = 196;
const U = SIZE / 40;
const CLICK = 5;
/** 16:9: the mark beside the name. 9:16: the mark above it, everything centred. */
const G = {
	wide: { c: { x: 590, y: 436 }, name: { x: 716, y: 306, w: 900, align: 'left' as const }, button: { x: 520, y: 606, w: 880, h: 132, size: 66 } },
	tall: { c: { x: 540, y: 600 }, name: { x: 90, y: 700, w: 900, align: 'center' as const }, button: { x: 110, y: 1010, w: 860, h: 124, size: 60 } },
};

export default scene({
	cues: ({ b }) => [{ kind: 'whoosh', at: 0.2, gain: 0.8 }, { kind: 'impact', at: b(1), gain: 0.9 }, { kind: 'chime', at: b(1) + 0.05, gain: 0.7 }, { kind: 'pop', at: b(2.3) + 0.06, gain: 0.7 }, { kind: 'click', at: b(CLICK), gain: 1.2 }],
	music: ({ b }) => ({ energy: [[0, 1]], final: b(1) }),
	draw: ({ t, b, f, wide }) => {
		const { c: C, name, button: BUTTON } = wide ? G.wide : G.tall;
		const LINE = lay(f).line;
		const dawn = prog(t, 0, 0.4, ease.camera);
		const p = prog(t, 0.14, b(1) - 0.12, ease.move);
		const y = lerp(LINE.y, C.y, p);
		const w = lerp(LINE.w, 5 * U, p);
		const click = b(CLICK);
		const down = press(t, click);
		// The ring lands with the last chord, and answers the click.
		const ring = spring(t - b(1) + 0.12, 0.6, 16) + (t > click ? 0.34 * Math.exp(-(t - click) / 0.16) * Math.cos((t - click) * 14) : 0);
		const stroke = f.h * (1 - dawn) < y ? INK : GREEN; // green on the night, ink on the day
		const cta = spring(t - b(2.3), 0.74, 15);
		return (
			<Fill color={INK}>
				<Clock f={f} color="#fff" turn={1} seen />
				<div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: f.h * dawn, background: PAPER }} />
				<Svg f={f}>
					<path d={`M${lerp(-20, C.x - 17 * U, p)} ${y}H${lerp(f.w / 2, C.x - 7 * U, p)}`} stroke={stroke} strokeWidth={w} strokeLinecap="round" />
					<path d={`M${lerp(f.w / 2, C.x + 7 * U, p)} ${y}H${lerp(f.w + 20, C.x + 17 * U, p)}`} stroke={stroke} strokeWidth={w} strokeLinecap="round" />
					<Ring x={C.x} y={y} r={7.5 * U * Math.max(0, ring)} w={5 * U * Math.max(0, Math.min(1, ring))} color={GREEN} inside={PAPER} />
				</Svg>
				<Title lines="Lastgood" x={name.x} y={name.y} w={name.w} h={250} size={200} align={name.align} weight={700} valign="middle" t={t} at={b(1)} enter="blur" by="letter" color={INK} />
				{cta > 0 && <div style={{ position: 'absolute', left: BUTTON.x, top: BUTTON.y, width: BUTTON.w, height: BUTTON.h, borderRadius: 30, background: tint(GREEN, INK, down * 0.2), display: 'grid', placeItems: 'center', opacity: clamp(cta * 4), transform: `translateY(${(1 - cta) * 60}px) scale(${1 - 0.05 * down})` }}><Text size={BUTTON.size} color={INK} weight={640}>Try it at lastgood.example</Text></div>}
				<Hand t={t} from={{ x: f.w + 140, y: f.h + 160 }} size={wide ? 134 : 120} stops={[{ x: BUTTON.x + BUTTON.w * 0.86, y: BUTTON.y + BUTTON.h * 0.62, at: b(4.6), dur: 0.65 }]} clicks={[click]} />
			</Fill>
		);
	},
});
