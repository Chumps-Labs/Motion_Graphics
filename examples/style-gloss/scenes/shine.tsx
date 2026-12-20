// "Some launches whisper. This one does not." Pale and nearly still; a held breath; then hot pink silk, words the size of the frame and a
// lens that flares at every one of them.
import { air, Balls, clamp, CutOut, ease, Flare, glow, handheld, hit, Leak, lerp, prog, rand, Rush, scene, Silk, Smear, Split, strike, wide, type Ball, type Setting } from 'mgs';

const PALE = ['#FFE4EF', '#FFCFE2', '#FFF1EA', '#FFBBD6'];
const HOT = ['#FF0F86', '#FF6CC0', '#FF8A3D', '#A80F74'];
const BIG = { fontFamily: '"Archivo"', fontWeight: 850, fontStretch: '118%', letterSpacing: '-0.045em', lineHeight: 0.86, whiteSpace: 'pre' } as const;
const WORDS = ['THIS', 'ONE', 'DOES', 'NOT.'];
/** Beats on which things happen. */
const DROP = 6, CUT = 10, THROUGH = 12.5, BURST = 14, PRESS = 16, END = 18;
/** The size at which a line is exactly `w` wide. */
const filling = (text: string, w: number) => (w / wide(text, BIG)) * 100;
const spots = [[0.2, 0.24], [0.82, 0.3], [0.28, 0.78], [0.76, 0.2]];
const kick = (t: number, at: number, fall = 0.16) => (t < at ? 0 : Math.exp(-(t - at) / fall));
const punch = (t: number, at: number) => 1 + 1.5 * (1 - ease.expo(clamp((t - at) / 0.26))) + 0.05 * clamp((t - at) / 0.5);
/** Twenty balls fly at the lens, and scatter when the button is pressed. */
const balls = (t: number, b: Setting['b'], w: number, h: number): Ball[] => Array.from({ length: 20 }, (_, i) => {
	const a = i * 2.399;
	const out = 1 + 2.6 * ease.expo(clamp((t - b(PRESS)) / 0.9));
	const depth = ((rand(i) + (t - b(BURST)) * 0.42) % 1 + 1) % 1; // 0 far, 1 at the lens
	const k = 0.22 + 1.9 * depth ** 2.6;
	const ring = (0.2 + 0.3 * rand(i + 9)) * out;
	return { x: w / 2 + Math.cos(a) * w * ring * k * 1.25, y: h / 2 + Math.sin(a) * h * ring * k * 1.7, r: h * 0.085 * k * (0.7 + 0.7 * rand(i + 3)), z: 1 - depth };
});

export default scene({
	sound: ({ b, len }) => [
		glow(0.1, b(DROP) - 0.2, (t) => 0.4 * Math.sin(clamp(t / b(DROP)) * Math.PI * 0.8), { tones: [2, 3, 4], gain: 0.9 }),
		...[0, 1, 2].map((i) => strike(0.3 + i * 0.5, 'glass', { tone: 4 + i * 2, size: 0.3, force: 0.16, ring: 0.8, x: 0.35 + i * 0.15 })),
		hit(b(DROP), 1, { build: 1.2, breath: 0.22, of: 'glass' }),
		...WORDS.flatMap((_, i) => [air(b(DROP + i) - 0.02, b(DROP + i) + 0.3, (t) => 1.3 * ease.expo(clamp((t - b(DROP + i)) / 0.26)), { size: 0.7, gain: 0.8, x: spots[i][0] }), strike(b(DROP + i), 'skin', { size: 0.95, force: 0.9 }), strike(b(DROP + i) + 0.01, 'glass', { tone: 3 + i, size: 0.34, force: 0.5, ring: 0.8, x: spots[i][0] })]),
		strike(b(CUT), 'bubble', { size: 0.35, force: 0.6 }), glow(b(CUT), b(BURST), (t) => 0.25 + 0.65 * clamp((t - b(CUT)) / (b(BURST) - b(CUT))) ** 2, { gain: 1 }),
		air(b(THROUGH) - 0.1, b(BURST), (t) => 3.2 * ease.exit(clamp((t - b(THROUGH)) / (b(BURST) - b(THROUGH)))), { size: 0.8, gain: 1 }),
		hit(b(BURST), 0.6, { build: 0.5, breath: 0.05, of: 'glass' }),
		...Array.from({ length: 9 }, (_, i) => strike(b(BURST) + 0.1 + i * 0.1, 'bubble', { tone: 2 + ((i * 5) % 7), size: 0.35, force: 0.3 + 0.2 * rand(i), x: 0.15 + 0.7 * rand(i + 4) })),
		strike(b(PRESS), 'plastic', { size: 0.3, force: 0.9 }), hit(b(PRESS) + 0.03, 0.7, { build: 0.3, breath: 0.02, of: 'glass' }), ...[0, 1, 2, 3, 4].map((i) => strike(b(PRESS) + 0.05 + i * 0.045, 'glass', { tone: i + 2, size: 0.32, force: 0.5, ring: 0.9, x: 0.3 + i * 0.1 })),
		air(b(PRESS), b(PRESS) + 0.9, (t) => 2.2 * ease.expo(clamp((t - b(PRESS)) / 0.9)), { size: 0.5, gain: 0.8 }),
		glow(b(END), len, (t) => 0.75 * Math.exp(-(((t - b(END + 3)) / 1.1) ** 2)) + 0.2 * (1 - clamp((t - b(END)) / (len - b(END)))), { x: (t) => clamp((t - b(END + 1)) / b(4)), gain: 1.1 }),
		strike(b(END), 'glass', { tone: 2, size: 0.5, force: 0.6, ring: 1.5 }), strike(b(END) + 0.02, 'felt', { size: 0.8, force: 0.6 }),
	],
	music: ({ b }) => ({ hush: [[0, b(DROP) - 0.02]], energy: [[0, 1], [b(DROP), 4], [b(CUT), 3], [b(BURST), 4], [b(END), 2]], final: b(END) }),
	draw: ({ t, f, b }) => {
		const { w, h } = f;
		const k = WORDS.findLastIndex((_, i) => t >= b(DROP + i));
		const loud = t >= b(DROP);
		const flash = kick(t, b(DROP), 0.09) + 0.7 * kick(t, b(BURST), 0.08) + 0.5 * kick(t, b(PRESS), 0.08);
		const knock = t < b(CUT) ? WORDS.reduce((m, _, i) => Math.max(m, kick(t, b(DROP + i), 0.1)), 0) : Math.max(kick(t, b(BURST), 0.14), kick(t, b(PRESS), 0.16));
		const through = ease.exit(clamp((t - b(THROUGH)) / (b(BURST) - b(THROUGH))));
		const silk = (speed: number, o: { folds?: number; zoom?: number; seed?: number; shine?: number } = {}) => <Silk w={w} h={h} t={t * speed} colours={HOT} folds={o.folds ?? 2.1} zoom={o.zoom ?? 1} seed={o.seed ?? 3} shine={o.shine ?? 1.15} />;
		const word = (text: string, size: number, at: number) => <div data-text={text} data-size={size} style={{ position: 'absolute', left: -400, right: -400, top: h / 2 - size * 0.43, textAlign: 'center', fontSize: size, color: '#FFFFFF', transform: `scale(${punch(t, at)})`, ...BIG }}>{text}</div>;
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#FF3D9A', overflow: 'hidden' }}>
				<div style={{ position: 'absolute', inset: 0, transform: handheld(t, loud ? 1.5 + 4 * knock : 0.6) }}>
					{!loud && <>
						<Silk w={w} h={h} t={t * 0.5} colours={PALE} folds={1.1} shine={0.3} seed={2} zoom={1 + t * 0.02} />
						<div data-text="some launches whisper." data-size={62} style={{ position: 'absolute', left: 0, right: 0, top: h / 2 - 36, textAlign: 'center', fontFamily: '"Instrument Serif"', fontStyle: 'italic', fontSize: 62, color: '#A32061', opacity: prog(t, 0.15, 0.7, ease.move) * (1 - prog(t, b(DROP) - 0.26, 0.1)), filter: `blur(${(1 - prog(t, 0.15, 0.8, ease.move)) * 9}px)`, letterSpacing: `${lerp(0.06, 0.012, prog(t, 0.15, 1.4, ease.move))}em` }}>some launches whisper.</div>
					</>}
					{loud && t < b(CUT) && <Split by={22 * knock}>{silk(1.9, { zoom: 1 + 0.25 * knock })}{k >= 0 && <Smear by={k < 3 ? 420 * clamp((t - b(DROP + k + 1) + 0.09) / 0.09) ** 2 : 0}><Rush by={0.34 * kick(t, b(DROP + k), 0.07)}>{word(WORDS[k], Math.min(560, filling(WORDS[k], 1700)), b(DROP + k))}</Rush></Smear>}</Split>}
					{t >= b(CUT) && t < b(BURST) && <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.05 * (t - b(CUT)) + 26 * through ** 2.2})`, transformOrigin: '38.2% 52%' }}>
						<CutOut fill={silk(2.2, { folds: 3 })} around="#FFFFFF">
							<div data-text="it shines." data-size={filling('it shines.', 1620)} style={{ position: 'absolute', left: 0, right: 0, top: h / 2 - filling('it shines.', 1620) * 0.43, textAlign: 'center', fontSize: filling('it shines.', 1620), color: '#000', ...BIG, transform: `translateY(${(1 - ease.expo(clamp((t - b(CUT)) / 0.5))) * 60}px)` }}>it shines.</div>
						</CutOut>
					</div>}
					{t >= b(BURST) && t < b(END) && <Split by={16 * knock}>
						{silk(1.2, { folds: 1.2, seed: 6, shine: 0.7 })}
						<Balls w={w} h={h} t={t} balls={balls(t, b, w, h)} colours={['#FF2E9A', '#FF9AD2', '#FF5FB0', '#FF8A4D']} focus={0.35} shine={1.1} />
						<div style={{ position: 'absolute', left: w / 2 - 330, top: h / 2 - 105, width: 660, height: 210, borderRadius: 105, overflow: 'hidden', transform: `scale(${ease.expo(clamp((t - b(BURST)) / 0.5)) * (1 - 0.08 * kick(t, b(PRESS), 0.12))})`, boxShadow: '0 40px 90px -20px rgb(120 0 70 / .55), inset 0 3px 2px rgb(255 255 255 / .9), inset 0 -10px 26px rgb(150 0 90 / .35)' }}>
							<Silk w={660} h={210} t={t * 1.6} colours={['#E3127E', '#B50C69', '#F0386F', '#D0147A']} folds={0.9} seed={9} shine={0.42} />
							<div style={{ position: 'absolute', left: 40, right: 40, top: 9, height: 40, borderRadius: 40, background: 'linear-gradient(rgb(255 255 255 / .8), rgb(255 255 255 / .06))' }} />
							<div data-text="Launch" data-size={104} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '"Archivo"', fontWeight: 780, fontSize: 104, letterSpacing: '-0.035em', color: '#fff', textShadow: '0 3px 14px rgb(130 0 70 / .5)' }}>Launch</div>
						</div>
						{t >= b(PRESS) && [0, 0.12].map((d) => { const p = clamp((t - b(PRESS) - d) / 0.8); return <div key={d} style={{ position: 'absolute', left: w / 2 - 330 - 900 * ease.expo(p), top: h / 2 - 105 - 900 * ease.expo(p), width: 660 + 1800 * ease.expo(p), height: 210 + 1800 * ease.expo(p), borderRadius: 2000, border: `${14 * (1 - p)}px solid rgb(255 255 255 / ${0.8 * (1 - p)})` }} />; })}
					</Split>}
					{t >= b(END) && <>
						{silk(0.8, { folds: 1.5, seed: 4, shine: 0.95, zoom: 1.15 - 0.03 * (t - b(END)) })}
						<div data-scenery="" style={{ position: 'absolute', left: w * 0.02, right: w * 0.02, top: h * 0.24, height: h * 0.52, background: 'radial-gradient(closest-side, rgb(124 4 78 / .92) 20%, rgb(140 6 88 / .74) 62%, transparent)' }} />
						<div data-text="chumps motion" data-size={filling('chumps motion', 1420)} style={{ position: 'absolute', left: 0, right: 0, top: h / 2 - 84, textAlign: 'center', fontSize: filling('chumps motion', 1420), color: '#fff', ...BIG, opacity: prog(t, b(END), 0.4, ease.expo), filter: `blur(${(1 - prog(t, b(END), 0.6, ease.expo)) * 16}px)` }}>chumps motion</div>
					</>}
				</div>
				<Leak w={w} h={h} t={t} colours={['#FF7A2F', '#FF3DA5', '#FFC2A0']} k={loud ? 0.42 + 0.4 * knock : 0.1} />
				{loud && k >= 0 && t < b(CUT) && <Flare w={w} h={h} x={w * spots[k][0] + (t - b(DROP + k)) * 160} y={h * spots[k][1]} k={0.45 + 0.75 * kick(t, b(DROP + k), 0.22)} tint="#FFD9EC" />}
				{t >= b(BURST) && t < b(END) && <Flare w={w} h={h} x={w * 0.72} y={h * 0.2} k={0.35 + 0.8 * kick(t, b(PRESS), 0.3)} tint="#FFE3D0" />}
				{t >= b(END) && <Flare w={w} h={h} x={lerp(-0.15, 1.15, clamp((t - b(END + 1)) / b(4))) * w} y={h * 0.2} k={0.8 * Math.exp(-(((t - b(END + 3)) / 0.95) ** 2))} tint="#FFE9F3" />}
				<div data-scenery="" style={{ position: 'absolute', inset: 0, background: '#fff', opacity: clamp(flash), pointerEvents: 'none' }} />
			</div>
		);
	},
});
