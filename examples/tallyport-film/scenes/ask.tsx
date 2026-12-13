import { Camera, cameraPath, clamp, ease, Fill, Flood, Hand, lerp, onScreen, prog, regionRect, scene, tap, tint, Title } from 'mgs';
import { BLUE, INK, lay, LIGHT, listView, Window, windowOf } from './parts.tsx';

const CLICK = 5;

export default scene({
	cues: ({ b }) => [
		{ kind: 'whoosh', at: 0.25, gain: 0.8 }, { kind: 'whoosh', at: b(3.6), gain: 0.6, x: 0.8 },
		{ kind: 'click', at: b(CLICK), gain: 1.3, x: 0.8 }, { kind: 'whoosh', at: b(6.1), gain: 0.7, x: 0.3 },
	],
	music: ({ b }) => ({ energy: [[0, 3]], hush: [[b(CLICK) - 0.3, b(CLICK)]] }),
	draw: ({ t, b, f, wide, screens, brand }) => {
		const L = lay(f);
		const W = windowOf(f);
		const btn = regionRect(screens.open, 'match-button', W.w);
		const B = { x: W.x + btn.x, y: W.y + btn.y, w: btn.w, h: btn.h };
		const cam = cameraPath(t, { x: f.w / 2, y: f.h / 2, z: 1 }, [
			{ from: b(3.2), to: b(4.3), x: B.x + B.w / 2 - (wide ? 140 : 90), y: B.y + 120, z: wide ? 2.4 : 2.7 },
			{ from: b(5.7), to: b(7.7), ...listView(f) },
		]);
		const light = prog(t, 0.05, 0.45, ease.camera);
		// The dial of the clock becomes the button that does its work.
		const C = L.clock;
		const m = prog(t, 0, 0.55, ease.camera);
		const tip = onScreen(f, cam, { x: B.x + B.w * 0.7, y: B.y + B.h * 0.6 });
		const press = tap(t, b(CLICK));
		return (
			<Fill color={INK}>
				<Flood f={f} x={C.x} y={C.y} p={light} color={LIGHT} />
				<Camera f={f} z={cam.z} cx={cam.x} cy={cam.y}>
					<Title lines="Tallyport matches it all" x={wide ? W.x : L.title.x} y={wide ? 70 : L.title.y} w={wide ? W.w : L.title.w} h={160} size={wide ? 124 : 112} t={t} at={0.2} out={b(3.3)} color={INK} />
					<Window f={f} screen={screens.open} brand={brand} style={{ opacity: clamp((light - 0.55) / 0.35) }} look={(n, i) => { if (n === 'match-button') return { opacity: m, transform: `scale(${1 - press * 0.06})` }; const q = prog(t, 0.12 + Math.min(i, 8) * 0.04, 0.6, ease.expo); return { opacity: clamp(q * 2), transform: `translateY(${(1 - q) * 50}px)` }; }} />
				</Camera>
				{m < 1 && (() => {
					const to = onScreen(f, cam, B);
					const z = cam.z;
					const box = { x: lerp(C.x - C.r, to.x, m), y: lerp(C.y - C.r, to.y, m), w: lerp(2 * C.r, B.w * z, m), h: lerp(2 * C.r, B.h * z, m), r: lerp(C.r, 12 * W.k * z, m) };
					return <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: box.r, border: `${lerp(C.r * 0.05, 0, m)}px solid ${tint('#FFFFFF', BLUE, m)}`, background: m > 0.5 ? BLUE : 'transparent', opacity: 1 - clamp((m - 0.85) / 0.15) }} />;
				})()}
				<Hand t={t} from={{ x: f.w + 140, y: f.h + 160 }} stops={[{ ...tip, at: b(CLICK) - 0.08, dur: 0.6 }]} clicks={[b(CLICK)]} exit={{ x: f.w + 160, y: f.h + 180, at: b(6.4), dur: 0.5 }} size={wide ? 134 : 120} />
			</Fill>
		);
	},
});
