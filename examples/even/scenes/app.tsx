import { clamp, ease, Fill, Flood, lerp, press, prog, regionRect, scene, tint, Title, travel } from 'mgs';
import { INK, lay, LIGHT, Phone, Receipt, Touch } from './parts.tsx';

export const TAPS = [4, 6.5]; // "Split 4 ways", then "Send requests"

export default scene({
	cues: ({ b, len }) => [
		{ kind: 'whoosh', at: 0.25, gain: 0.8 }, { kind: 'pop', at: 0.7, gain: 0.7 },
		{ kind: 'click', at: b(TAPS[0]), gain: 1.2 }, ...[0, 1, 2, 3, 4].map((i) => ({ kind: 'tick' as const, at: b(TAPS[0]) + 0.12 + i * 0.08, gain: 0.7, x: 0.5 })),
		{ kind: 'click', at: b(TAPS[1]), gain: 1.2 }, { kind: 'whoosh', at: len - 0.1, gain: 0.9 },
	],
	music: ({ b }) => ({ energy: [[0, 3]], hush: [[b(TAPS[0]) - 0.25, b(TAPS[0])]] }),
	draw: ({ t, b, f, len, wide, screens, brand }) => {
		const L = lay(f);
		const P = L.phone;
		const rise = prog(t, -0.05, 0.75, ease.expo);
		const y = P.y + (1 - rise) * (wide ? 1100 : 1500);
		// The receipt flies into the app, where the app shows it as a card.
		const card = regionRect(screens.bill, 'receipt', P.w);
		const fly = prog(t, 0, 0.62, ease.camera);
		const R = L.receipt;
		const [x0, y0, s0] = [R.x, R.y, 1];
		const s1 = card.w / R.w;
		const landed = clamp((t - 0.55) / 0.15);
		const swap = (n: string) => {
			const order = ['receipt', 'total', 'people', 'share-1', 'share-2', 'share-3', 'share-4', 'top', 'button'];
			return prog(t, b(TAPS[0]) + 0.1 + Math.max(0, order.indexOf(n)) * 0.07, 0.3, ease.expo);
		};
		const split = t >= b(TAPS[0]) + 0.1;
		const button = regionRect(screens.bill, 'button', P.w);
		const [bx, by] = [P.x + button.x + button.w * 0.62, y + button.y + button.h * 0.55];
		const finger = travel(t, { x: f.w + 120, y: f.h + 160 }, [{ x: bx, y: by, at: b(TAPS[0]) - 0.08, dur: 0.6 }], { x: f.w + 140, y: f.h + 200, at: b(TAPS[1]) + 0.55, dur: 0.45 });
		const down = Math.max(press(t, b(TAPS[0])), press(t, b(TAPS[1])));
		const light = prog(t, 0.2, 0.5, ease.camera);
		return (
			<Fill color={INK}>
				<Flood f={f} x={P.x + P.w / 2} y={f.h} p={light} color={LIGHT} />
				<Title lines={wide ? ['Even', 'splits it'] : 'Even splits it'} x={L.title.x} y={L.title.y} w={L.title.w} h={wide ? 300 : 200} size={L.title.size} t={t} at={0.75} enter="blur" color={tint('#FFFFFF', INK, light)} />
				<Phone x={P.x} y={y} w={P.w} screen={split ? screens.split : screens.bill} before={split ? screens.bill : undefined} swap={split ? swap : undefined} brand={brand}
					look={(n, _, old) => (n === 'receipt' && !split ? { opacity: landed } : n === 'button' ? { transform: `scale(${1 - down * 0.05})` } : old ? {} : {})} />
				{landed < 1 && <Receipt {...R} x={lerp(x0, P.x + card.x - (R.w - card.w) / 2, fly)} y={lerp(y0, y + card.y, fly)} scale={lerp(s0, s1, fly)} seen style={{ opacity: 1 - landed }} />}
				<Touch x={finger.x} y={finger.y} d={wide ? 96 : 120} press={down} on={clamp((t - b(TAPS[0]) + 0.9) / 0.2)} />
			</Fill>
		);
	},
});
