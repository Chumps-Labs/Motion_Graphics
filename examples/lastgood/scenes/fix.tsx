import { Camera, clamp, ease, Fill, Hand, lerp, press, Product, prog, regionRect, scene, Scenery, spring, Text, tint, Title } from 'mgs';
import { Flood, GREEN, INK, onPage, RED, Svg, WINDOW } from './parts.tsx';

// The whole shot happens on the real page. It starts so close to one line of code that the line fills the frame.
const CODE = 'timeout: 30_000,';
const SIZE = 18 * WINDOW.k;
const STEP = SIZE * 0.6; // every letter of a code font is equally wide
const LINE = onPage(1032.6, 662); // the line's left end and middle
const CLOSE = { z: 8.6, x: LINE.x + (960 - 108) / 8.6, y: LINE.y + (540 - 400) / 8.6 };
const WIDE = { z: 1.13, x: 960, y: 742 };

/** The letters that fall, the beat each falls on, and the beat it's back. */
const FALL: Record<number, [down: number, back: number]> = { 14: [0.5, 5], 13: [0.95, 4.5], 12: [1.4, 4], 11: [1.52, 3.5] };
const SHUT = 1.8; // the comma moves up
const CLICK = 3;
const HOME = 5; // the last zero lands: everything works again
const BACK = [7.3, 8.9]; // the camera pulls back
const BUTTON = { x: 112, y: 812, w: 486 };
export const CHART_Y = 540 + (onPage(0, 397.6).y - WIDE.y) * WIDE.z;

export default scene({
	cues: ({ b, len }) => [
		...[0.5, 0.95, 1.4].map((n, i) => ({ kind: 'drop' as const, at: b(n), gain: 1, step: i, x: 0.86 - i * 0.06 })),
		{ kind: 'click', at: b(SHUT) + 0.1, gain: 0.6, x: 0.7 }, { kind: 'pop', at: b(2) + 0.06, gain: 0.8, x: 0.2 },
		{ kind: 'click', at: b(CLICK), gain: 1.4, x: 0.25 },
		...[3.5, 4, 4.5, 5].map((n, i) => ({ kind: 'pop' as const, at: b(n), gain: 1 + i * 0.12, x: 0.68 + i * 0.06 })),
		...[3.5, 4, 4.5, 5].map((n, i) => ({ kind: 'note' as const, at: b(n), gain: 1.4, step: 4 + i, x: 0.6 })),
		{ kind: 'impact', at: b(HOME), gain: 1.1 }, { kind: 'whoosh', at: b(8.1), gain: 0.9 },
		...Array.from({ length: 6 }, (_, i) => ({ kind: 'tick' as const, at: b(8.5) + i * 0.11, gain: 0.9, x: 0.75 - i * 0.08 })),
		{ kind: 'confirm', at: b(10.1), gain: 0.9 }, { kind: 'whoosh', at: len - 0.16, gain: 0.9 },
	],
	music: ({ b }) => ({ energy: [[0, 1], [b(HOME), 4]], hush: [[b(0.4), b(SHUT)], [b(CLICK - 0.1), b(HOME)]], home: b(HOME) }),
	draw: ({ t, now, b, f, len, screens, brand }) => {
		const back = prog(t, b(BACK[0]), b(BACK[1]) - b(BACK[0]), ease.camera);
		const z = CLOSE.z * (WIDE.z / CLOSE.z) ** back;
		const g = (1 / CLOSE.z - 1 / z) / (1 / CLOSE.z - 1 / WIDE.z);
		const cam = { x: lerp(CLOSE.x, WIDE.x, g), y: lerp(CLOSE.y, WIDE.y, g) };
		const enter = prog(t, -0.12, 0.5, ease.expo);
		const shut = prog(t, b(SHUT), 0.18, ease.move) * (1 - prog(t, b(3.2), 0.14, ease.move));
		const green = prog(t, b(HOME), 0.4, ease.camera);
		const ground = 1 - clamp(back * 2.6 - 0.35); // the colour clears and the page is behind it
		const live = 1 - clamp((back - 0.9) / 0.1);
		const button = regionRect(screens.found, 'button', 1440);
		const pop = spring(t - b(2), 0.7, 17);
		const gone = prog(t, b(HOME), 0.2, ease.exit);
		const hit = press(t, b(CLICK));
		const rate = regionRect(screens.fixed, 'error-rate', WINDOW.w);
		const q = prog(now, b(8.4), b(10) - b(8.4), ease.move);
		const swapAt = (name: string) => {
			if (name === 'cause') return -1;
			if (name === 'error-rate') return b(10);
			if (name === 'chart' || name === 'title') return b(8.6);
			const r = regionRect(screens.fixed, name, 1440);
			return b(8.2) + (Math.hypot(r.x + r.w / 2 - 1172, r.y + r.h / 2 - 662) / 1300) * 0.6;
		};
		const y = f.h / 2 + (onPage(0, 397.6).y - cam.y) * z;
		const [x0, x1] = [75, 901].map((x) => f.w / 2 + (onPage(x, 0).x - cam.x) * z);
		const spread = prog(t, len - 0.6, 0.34, ease.camera);
		const night = prog(t, len - 0.34, 0.34, ease.exit);
		const letter = { fontFamily: '"JetBrains Mono"', fontSize: SIZE, lineHeight: 1.2, whiteSpace: 'pre', fontWeight: 700, color: tint(INK, '#086B3E', clamp(back * 2 - 1)) } as const;
		return (
			<Fill color={GREEN}>
				<Camera f={f} z={z} cx={cam.x} cy={cam.y}>
					{back > 0 && (
						<Product screen={screens.fixed} before={screens.found} w={WINDOW.w} brand={brand} style={{ left: WINDOW.x, top: WINDOW.y }}
							swap={(n) => (n === 'chart' || n === 'title' ? (t < swapAt(n) ? 0 : t < swapAt(n) + 0.7 ? 0.5 : 1) : prog(t, swapAt(n), 0.3, ease.expo))}
							look={(n, _, old) => {
								if (n !== 'chart' && n !== 'title') return {};
								const s = prog(t, swapAt(n), 0.7, ease.move) * 100; // the new line is drawn over the old one, and the headline with it
								return { clip: old ? `inset(0 0 0 ${s}%)` : `inset(0 ${100 - s}% 0 0)` };
							}} />
					)}
					{back > 0 && t < b(10.2) && (
						<div style={{ position: 'absolute', left: WINDOW.x + rate.x + 22, top: WINDOW.y + rate.y + 78, width: 420, height: 128, background: '#fff', paddingLeft: 9, paddingTop: 5 }}>
							<Text size={104 * WINDOW.k} font="Inter" weight={680} track={-0.055} color={tint('#D9300F', '#0A8A50', clamp(q * 3 - 2))} reads="0.0%" style={{ fontVariantNumeric: 'tabular-nums' }}>{`${(38.2 * (1 - q)).toFixed(1)}%`}</Text>
						</div>
					)}
				</Camera>
				{ground > 0 && (
					<Fill color={RED} style={{ opacity: ground }}>
						{green > 0 && <Flood f={f} x={1440} y={400} p={green} color={GREEN} />}
					</Fill>
				)}
				<Camera f={f} z={z} cx={cam.x} cy={cam.y}>
					<Scenery><div style={{ ...letter, position: 'absolute', left: LINE.x + (1 - enter) * 18, top: LINE.y - 38 * WINDOW.k - SIZE * 0.6, opacity: 0.22 * ground, fontWeight: 600 }}>retries: 3,</div></Scenery>
					{live > 0 && (
						<Scenery style={{ position: 'absolute', left: LINE.x, top: LINE.y - SIZE * 0.6, opacity: live }}>
							{[...CODE].map((ch, i) => {
								const move = FALL[i];
								const x = (i === 15 ? lerp(15, 11, shut) : i) * STEP;
								if (!move) return <span key={i} style={{ ...letter, position: 'absolute', left: x, top: 0 }}>{ch}</span>;
								// Down with gravity; back up the same way, as if time ran backwards.
								const s = t < b(2.8) ? Math.max(0, t - b(move[0])) : Math.max(0, b(move[1]) - t);
								if (s > 0.6) return null;
								const fall = Math.max(0, s - 0.07);
								const tip = clamp(s / 0.16);
								const land = t > b(move[1]) ? 1 + 0.16 * Math.exp(-(t - b(move[1])) / 0.06) : 1;
								return <span key={i} style={{ ...letter, position: 'absolute', left: x + fall * (7 + i), top: 330 * fall * fall, transform: `rotate(${tip * 14 + fall * (150 + (i % 3) * 70)}deg) scale(${land})`, transformOrigin: s > 0 && s < 0.16 ? '100% 85%' : '50% 60%' }}>{ch}</span>;
							})}
						</Scenery>
					)}
				</Camera>
				<Title lines="Tidied up three zeros" x={112} y={606} w={1200} h={140} size={104} t={t} at={0.04} out={b(CLICK) + 0.04} enter="ink" color={INK} />
				<Title lines="One click puts it back" x={112} y={606} w={1200} h={140} size={104} t={t} at={b(3.45)} out={b(7.3)} enter="blur" color={INK} />
				{t > b(2) && gone < 1 && (
					<div style={{ position: 'absolute', left: BUTTON.x, top: BUTTON.y, transform: `translateY(${gone * 320}px) scale(${pop * (1 - 0.06 * hit)})`, transformOrigin: '30% 50%', borderRadius: 13 * (BUTTON.w / button.w), boxShadow: '0 26px 50px -18px rgb(60 6 0 / .5)', background: INK }}>
						<Scenery><div style={{ width: BUTTON.w, height: (BUTTON.w * button.h) / button.w, display: 'grid', placeItems: 'center' }}><Text size={58} font="Inter" weight={640} track={-0.011} color="#fff">Revert</Text></div></Scenery>
					</div>
				)}
				<Hand t={t} from={{ x: 1500, y: 1300 }} stops={[{ x: BUTTON.x + BUTTON.w * 0.7, y: BUTTON.y + 70, at: b(2.75), dur: 0.55 }]} clicks={[b(CLICK)]} exit={{ x: 1300, y: 1300, at: b(5.3), dur: 0.5 }} />
				{night > 0 && <div style={{ position: 'absolute', left: 0, right: 0, top: lerp(y, 0, night), height: lerp(0, f.h, night), background: INK }} />}
				{spread > 0 && <Svg f={f}><path d={`M${lerp(x0, -20, spread)} ${y}H${lerp(x1, f.w + 20, spread)}`} stroke={GREEN} strokeWidth={lerp(5 * WINDOW.k * z, 16, spread)} strokeLinecap="round" /></Svg>}
			</Fill>
		);
	},
});
