// Example, liquid gloss: silk in the brand's own colours, one giant word at a time, and a lens that answers only on the hits. `kick` is 1 on a hit
// and dies away: drive everything with it, and leave the lens alone between hits.
import { Balls, clamp, CutOut, ease, Flare, handheld, hit, Leak, rand, Rush, scene, Silk, Split, strike, wide, type Ball } from 'mgs';

const TEAL = ['#00B8A9', '#7BF1DC', '#0B7285', '#B8F2E6'];
const BIG = { fontFamily: '"Archivo"', fontWeight: 850, fontStretch: '118%', letterSpacing: '-0.04em', lineHeight: 0.86, whiteSpace: 'pre' } as const;
const FRESH = 0.5, MINT = 1.5, OPEN = 2.5; // seconds into the shot
const kick = (t: number, at: number, fall = 0.15) => (t < at ? 0 : Math.exp(-(t - at) / fall));
const fill = (text: string, w: number, most = 520) => Math.min(most, (w / wide(text, BIG)) * 100); // the size at which a word is w wide

export default scene({
	sound: () => [hit(FRESH, 0.8, { build: 0.45, breath: 0.04, of: 'glass' }), ...[MINT, OPEN].map((at, i) => strike(at, 'glass', { semi: 24 + i * 7, size: 0.4, force: 0.7, ring: 1.2 })), ...[0, 1, 2, 3].map((i) => strike(OPEN + 0.2 + i * 0.16, 'bubble', { tone: i + 2, size: 0.3, force: 0.4, x: 0.2 + 0.2 * i }))],
	music: () => ({ chords: [[0, [0, 7, 12, 16, 21]]], energy: [[0, 1], [FRESH, 3]] }),
	draw: ({ t, f }) => {
		const { w, h } = f;
		const knock = Math.max(kick(t, FRESH), kick(t, MINT), kick(t, OPEN));
		const word = (text: string, at: number, size: number, color = '#FFFFFF') => <div data-text={text} data-size={size} style={{ position: 'absolute', left: 0, right: 0, top: h / 2 - size * 0.43, textAlign: 'center', fontSize: size, color, ...BIG, transform: `scale(${1 + 0.6 * (1 - ease.expo(clamp((t - at) / 0.3)))})` }}>{text}</div>;
		const balls: Ball[] = Array.from({ length: 12 }, (_, i) => { const z = (rand(i) + (t - OPEN) * 0.3) % 1; return { x: w / 2 + Math.cos(i * 2.4) * w * 0.5 * (0.4 + z), y: h / 2 + Math.sin(i * 2.4) * h * 0.55 * (0.4 + z), r: 40 + 120 * z * z, z: 1 - z }; });
		return (
			<div style={{ position: 'absolute', inset: 0, background: TEAL[2], overflow: 'hidden' }}>
				<div style={{ position: 'absolute', inset: 0, transform: handheld(t, 1 + 3 * knock) }}>
					{t < OPEN
						? /* white words need dark silk: deeper colours and less shine than where nobody has to read */ <Split by={18 * knock}><Silk w={w} h={h} t={t * 1.6} colours={['#06484F', '#00746B', '#04363B', '#0A5F62']} folds={2} shine={0.4} />{t >= FRESH && <Rush by={0.3 * kick(t, t < MINT ? FRESH : MINT, 0.07)}>{t < MINT ? word('FRESH', FRESH, fill('FRESH', 1650)) : word('MINT', MINT, fill('MINT', 1650))}</Rush>}</Split>
						: <CutOut fill={<Silk w={w} h={h} t={t * 2} colours={['#0B7285', '#00A79A', '#085F63', '#12B5A6']} folds={2.6} shine={1.2} />} around="#FFFFFF">{word('tea.', OPEN, fill('tea.', 1400, 700), '#000')}</CutOut>}
					{t >= OPEN && <Balls w={w} h={h} t={t} balls={balls} colours={TEAL} />}
				</div>
				<Leak w={w} h={h} t={t} colours={TEAL} k={0.25 + 0.5 * knock} />
				<Flare w={w} h={h} x={w * 0.78} y={h * 0.24} k={0.2 + 0.8 * knock} tint="#E3FFF8" />
			</div>
		);
	},
});
