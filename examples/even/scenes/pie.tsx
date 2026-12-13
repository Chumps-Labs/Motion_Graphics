import { clamp, ease, Fill, lerp, prog, regionRect, scene, Scenery, spring, Svg, Text, tint, Title } from 'mgs';
import { around, Face, INK, lay, LIGHT, LIME, Phone, SEAT, VIOLET, wedge } from './parts.tsx';

/** How a slice looks: paid slices are full; the others wait, pale. */
export const pale = '#C6BBFF'; // violet, two thirds of the way to the light ground
export const label = (f: { format: string }) => (f.format === '16:9' ? 54 : 50);

export default scene({
	cues: ({ b }) => [
		{ kind: 'whoosh', at: 0.2, gain: 0.9 }, { kind: 'tick', at: b(1), gain: 1.3 }, { kind: 'tick', at: b(1.5), gain: 1.3 }, { kind: 'swish', at: b(2), gain: 0.8 },
		...[2.5, 2.75, 3, 3.25].map((n, i) => ({ kind: 'pop' as const, at: b(n), gain: 0.7, x: [0.25, 0.75, 0.75, 0.25][i] })),
		{ kind: 'confirm', at: b(4.5), gain: 0.9, x: 0.3 },
	],
	music: ({ b }) => ({ energy: [[0, 3]], hush: [[b(0.75), b(1)]] }),
	draw: ({ t, b, f, wide, screens, brand }) => {
		const L = lay(f);
		const { x: cx, y: cy, r } = L.pie;
		// The phone leaves, and its violet button grows into a disc.
		const P = L.phone;
		const btn = regionRect(screens.split, 'button', P.w);
		const grow = prog(t, 0, 0.55, ease.camera);
		const drop = prog(t, 0, 0.45, ease.exit);
		const box = { x: lerp(P.x + btn.x, cx - r, grow), y: lerp(P.y + btn.y, cy - r, grow), w: lerp(btn.w, 2 * r, grow), h: lerp(btn.h, 2 * r, grow), rad: lerp(18 * (P.w / 390), r, grow) };
		const cut = [prog(t, b(1) - 0.1, 0.2, ease.move), prog(t, b(1.5) - 0.1, 0.2, ease.move)];
		const gap = spring(t - b(2), 0.62, 14) * r * 0.08;
		const yours = prog(t, b(4.5), 0.25, ease.linear);
		const wait = prog(t, b(4), 0.3, ease.linear); // the others turn pale: they haven't paid yet
		const whole = t < b(2);
		return (
			<Fill color={LIGHT}>
				{drop < 1 && <Phone x={P.x} y={P.y + drop * 1200} w={P.w} screen={screens.split} brand={brand} look={(n) => (n === 'button' ? { opacity: 0 } : {})} />}
				{whole && <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: box.rad, background: VIOLET }} />}
				<Svg f={f}>
					{!whole && [0, 1, 2, 3].map((i) => <path key={i} d={wedge(cx, cy, r, i, gap)} fill={i === 3 ? tint(VIOLET, LIME, yours) : tint(VIOLET, pale, wait)} />)}
					{whole && <path d={`M${cx} ${cy - r}V${cy - r + 2 * r * cut[0]}`} stroke={LIGHT} strokeWidth={r * 0.05} strokeLinecap="round" opacity={grow} />}
					{whole && <path d={`M${cx - r} ${cy}H${cx - r + 2 * r * cut[1]}`} stroke={LIGHT} strokeWidth={r * 0.05} strokeLinecap="round" opacity={grow} />}
				</Svg>
				{!whole && [0, 1, 2, 3].map((i) => {
					const [x, y] = around(cx, cy, r, i, 0.5);
					const q = clamp((t - b(2) - 0.1) / 0.2);
					return <div key={i} style={{ position: 'absolute', left: x - 120, top: y - label(f) * 0.62, width: 240, textAlign: 'center', opacity: q }}><Text size={label(f)} font="Inter" weight={700} color={i === 3 && yours > 0.5 ? INK : wait > 0.5 && i !== 3 ? VIOLET : '#fff'} track={-0.03}>$21.60</Text></div>;
				})}
				{[0, 1, 2, 3].map((i) => {
					const [x, y] = around(cx, cy, r, i, 1.42);
					const pop = spring(t - b([2.5, 2.75, 3, 3.25][i]), 0.6, 16);
					return pop > 0.01 && <Face key={i} x={x} y={y} d={L.face * 0.9} who={SEAT[i]} scale={pop} />;
				})}
				{yours > 0 && (() => { const [x, y] = around(cx, cy, r, 3, 1.42); return <div style={{ position: 'absolute', left: x - 80, top: y + L.face * 0.4, width: 160, padding: '4px 0 8px', borderRadius: 99, background: LIME, textAlign: 'center', transform: `scale(${spring(t - b(4.5), 0.6, 16)})` }}><Scenery><Text size={wide ? 40 : 48} color={INK} weight={700} track={0}>Paid</Text></Scenery></div>; })()}
				<Title lines="$21.60 each" x={L.title.x} y={wide ? L.title.y + 60 : L.title.y} w={wide ? 640 : L.title.w} h={wide ? 220 : 180} size={L.title.size} t={t} at={b(2.2)} out={b(7.7)} enter="waterfall" color={INK} />
			</Fill>
		);
	},
});
