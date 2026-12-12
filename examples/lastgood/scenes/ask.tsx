import { Camera, clamp, ease, Fill, Hand, lerp, Product, prog, scene, Text, tint, Title, tap } from 'mgs';
import { NUMBER } from './halves.tsx';
import { GREEN, INK, onPage, WINDOW } from './parts.tsx';

// Where things are on the page, in its own pixels.
const BUTTON = onPage(1284, 126);
const LIST = onPage(470, 640);
/** "146" in the list's headline: it becomes the giant number of the next shot. */
const HEADLINE = '146 commits since the last good deploy';
const SIZE = 19 * WINDOW.k;
const DIVE = NUMBER.size / SIZE;

const CLICK = 4;
const READ = 5.3; // the product starts going through the list
const IN = [6.9, 8.4]; // the camera dives

export default scene({
	cues: ({ b }) => [
		{ kind: 'swish', at: 0.12, gain: 0.7 },
		{ kind: 'whoosh', at: b(2.8), gain: 0.7, x: 0.7 }, { kind: 'click', at: b(CLICK), gain: 1.3, x: 0.6 }, { kind: 'whoosh', at: b(5), gain: 0.7, x: 0.35 },
		...Array.from({ length: 5 }, (_, i) => ({ kind: 'tick' as const, at: b(READ + i * 0.25), gain: 1.1, x: 0.4 })),
		{ kind: 'riser', at: b(8.2), gain: 0.7 }, { kind: 'whoosh', at: b(7.8), gain: 1 },
	],
	music: ({ b }) => ({ energy: [[0, 3], [b(7), 2]], hush: [[b(CLICK - 0.5), b(CLICK)]] }),
	draw: ({ t, now, b, f, screens, brand }) => {
		const line = screens.alert.texts.find((x) => x.text === HEADLINE)!.rect;
		const small = onPage(line.x, line.y + line.h / 2);
		const cam = { x: f.w / 2, y: f.h / 2, z: 1 };
		for (const s of [
			{ from: 2.3, to: 3.4, x: BUTTON.x - 60, y: BUTTON.y + 70, z: 2.5 },
			{ from: 4.4, to: 5.5, x: LIST.x, y: LIST.y, z: 1.85 },
			{ from: IN[0], to: IN[1], x: small.x - (NUMBER.x - 960) / DIVE, y: small.y - (NUMBER.y + NUMBER.size * 0.52 - 540) / DIVE, z: DIVE },
		]) {
			const p = prog(t, b(s.from), b(s.to) - b(s.from), ease.camera);
			const z = cam.z * (s.z / cam.z) ** p;
			const g = Math.abs(s.z - cam.z) < 0.01 ? p : (1 / cam.z - 1 / z) / (1 / cam.z - 1 / s.z); // a straight course while zooming
			cam.x = lerp(cam.x, s.x, g);
			cam.y = lerp(cam.y, s.y, g);
			cam.z = z;
		}
		const click = b(CLICK);
		const rise = prog(t, -0.14, 0.8, ease.expo);
		const dive = prog(t, b(IN[0]), b(IN[1]) - b(IN[0]), ease.camera);
		const ink = prog(t, b(7.5), b(IN[1]) - b(7.5), ease.camera);
		const held = tap(t, click);
		const at = (p: { x: number; y: number }) => ({ x: f.w / 2 + (p.x - cam.x) * cam.z, y: f.h / 2 + (p.y - cam.y) * cam.z });
		const tip = at({ x: BUTTON.x + 24, y: BUTTON.y + 4 });
		const row = Math.floor((now - b(READ)) / b(0.25)); // the product reads the list, row by row
		return (
			<Fill color={dive > 0.5 ? tint('#FFFFFF', INK, ink) : GREEN}>
				<Camera f={f} z={cam.z} cx={cam.x} cy={cam.y}>
					<Title lines="Lastgood finds it" x={WINDOW.x} y={76} w={WINDOW.w} h={170} size={146} t={t} at={0.12} enter="blur" color={INK} />
					<div style={{ opacity: 1 - ink }}>
						<Product screen={screens.alert} w={WINDOW.w} brand={brand} style={{ left: WINDOW.x, top: WINDOW.y + (1 - rise) * 800 }}
							look={(name, i) => { const q = prog(t, -0.02 + Math.min(i, 8) * 0.045, 0.6, ease.expo); return { transform: `translateY(${(1 - q) * 60}px) scale(${name === 'button' ? 1 - held * 0.06 : 1})`, opacity: clamp(q * 2) }; }} />
						{t > b(READ) && row < 6 && Array.from({ length: Math.min(5, row + 1) }, (_, i) => {
							const p = onPage(49, 546 + i * 64);
							return <div key={i} style={{ position: 'absolute', left: p.x, top: p.y, width: 878 * WINDOW.k, height: 64 * WINDOW.k, background: GREEN, opacity: i === row ? 0.28 : 0.1 }} />;
						})}
					</div>
					{/* The same number, live, so it stays sharp all the way in. */}
					{dive > 0 && <div style={{ position: 'absolute', left: small.x, top: small.y - SIZE * 0.52 }}><div style={{ position: 'absolute', left: -SIZE * 0.1, top: 0, width: SIZE * 1.86, height: SIZE * 1.04, background: tint('#FFFFFF', INK, ink), opacity: 1 - clamp(ink * 3) }} /><Text size={SIZE} font="Inter" weight={680} track={lerp(-0.022, -0.055, dive)} color={tint(INK, '#FFFFFF', ink)} reads="146" style={{ position: 'relative', fontVariantNumeric: 'normal' }}>146</Text></div>}
				</Camera>
				<Hand t={t} from={{ x: 2080, y: 1240 }} stops={[{ ...tip, at: b(3.6), dur: 0.6 }]} clicks={[click]} exit={{ x: 2100, y: 1260, at: b(5.2), dur: 0.5 }} />
			</Fill>
		);
	},
});
