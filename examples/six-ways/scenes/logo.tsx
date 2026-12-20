// 9. What is left is the logo. Two notes, left eye, right eye; each pupil drops to its place; and the name, quietly.
import { clamp, ease, glow, lerp, prog, scene, strike } from 'mgs';
import lockup from './lockup.svg';
import { blink } from './thing.ts';
import { ACID, INK, Thing } from './machine.tsx';

const LIGHT = [0.3, 0.65], DROP = [1.2, 1.4], FLAT = [0.95, 1.2], RISE = 1.55, NAME = 1.9, LINE = 2.8, SOON = 3.6, WINK = 6.9;
/** The pair in the brand's own proportions: two circles of 200 whose middles are 364 apart, pupils of 104 that travel 88, the right one in front with a gap. */
const toy = (deg: number): [number, number] => [Math.cos((deg * Math.PI) / 180) * 0.948, -Math.sin((deg * Math.PI) / 180) * 0.948];
const REST = [toy(58), toy(242)];
const drop = (t: number, i: number) => { const p = clamp((t - DROP[i]) / 0.3); return p <= 0 ? 0 : 1 - Math.exp(-p * 5.2) * Math.cos(p * 9) * (1 - p); };
function Mark({ x, y, h, t, opacity = 1, lids = 0 }: { x: number; y: number; h: number; t: number; opacity?: number; lids?: number }) {
	const w = (h * 764) / 400, [l, r] = REST.map(([a, b], i) => [a * drop(t, i) * 88, b * drop(t, i) * 88]);
	return (
		<svg data-m="" viewBox="-382 -200 764 400" style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, overflow: 'visible', opacity, transform: lids > 0.01 ? `scaleY(${(1 - 0.94 * lids).toFixed(3)})` : undefined }}>
			<defs>
				<clipPath id="mk-l"><circle cx={-182} cy={0} r={200} /></clipPath><clipPath id="mk-r"><circle cx={182} cy={0} r={200} /></clipPath>
				<mask id="mk-m" maskUnits="userSpaceOnUse" x={-430} y={-250} width={860} height={500}><rect x={-430} y={-250} width={860} height={500} fill="#fff" /><circle cx={182} cy={0} r={218} fill="#000" /></mask>
			</defs>
			<g mask="url(#mk-m)"><circle cx={-182} cy={0} r={200} fill={ACID} /><g clipPath="url(#mk-l)"><circle cx={-182 + l[0]} cy={l[1]} r={104} fill={INK} /></g></g>
			<circle cx={182} cy={0} r={200} fill={ACID} /><g clipPath="url(#mk-r)"><circle cx={182 + r[0]} cy={r[1]} r={104} fill={INK} /></g>
		</svg>
	);
}
/** The lockup as the brand draws it: 2313 by 1052, its eyes 378.76 tall with their middle at (1156.45, 324.38). */
const K = 1000 / 2313, TOP = 130;
const SANS = { fontFamily: '"Instrument Sans"', fontWeight: 500, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' } as const;

export default scene({
	sound: ({ len }) => [
		...LIGHT.map((s, i) => strike(s, 'glass', { semi: 24 + 7 * i, size: 0.5 - 0.06 * i, force: 0.76, ring: 1.9, x: 0.38 + 0.24 * i, z: 0.12 })),
		...DROP.map((s, i) => strike(s + 0.1, 'glass', { semi: 48 - 5 * i, size: 0.15, force: 0.34, ring: 0.35, x: 0.4 + 0.2 * i, z: 0.05 })),
		glow(LIGHT[0], len - 0.6, (t) => 0.42 * clamp((t - LIGHT[0]) * 1.2) * clamp((len - 0.6 - t) / 3.4), { gain: 1 }),
		...[0, 12, 19, 28].map((n, i) => strike(NAME + i * 0.03, 'felt', { semi: n, size: 0.9 - i * 0.13, force: 0.56 - i * 0.06, ring: 1.6, x: 0.42 + i * 0.05, z: 0.25 })),
	],
	music: () => ({ chords: [[0, [0, 7, 12, 16, 19, 26]]], energy: [[0, 0], [NAME, 1.6]], final: NAME, hush: [[0, LIGHT[0] - 0.02]], fader: [[0, 0.58]] }),
	draw: ({ t }) => {
		const on = LIGHT.map((s) => ease.expo(clamp((t - s) / 0.4))) as [number, number];
		const glass = 1 - clamp((t - FLAT[0]) / (FLAT[1] - FLAT[0]));
		const s = ease.camera(clamp((t - RISE) / 0.8));
		const far = { x: 960, y: 540, h: 300 }, eyes = { x: 960 + (1156.45 - 1156.5) * K, y: TOP + 324.38 * K, h: 378.76 * K };
		const line = (from: number) => ({ opacity: prog(t, from, 0.6, ease.expo), transform: `translateY(${((1 - prog(t, from, 0.7, ease.expo)) * 14).toFixed(2)}px)` });
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#000' }}>
				{glass > 0 && <Thing t={t} x={960} y={540 + 0.285 * 1000} w={1000} bars={[0, 0, 0, 0, 0, 0]} fins={0} more={{ lit: on, letters: true, nozzle: 0, loose: { body: [[0, -60, -60], [0, 0, 0]] } }} />}
				{on[0] > 0 && glass > 0 && <div data-scenery="" style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: glass, background: `radial-gradient(circle at ${960 - 137}px 540px, rgb(215 255 58 / ${0.26 * on[0]}), transparent 330px), radial-gradient(circle at ${960 + 137}px 540px, rgb(215 255 58 / ${0.26 * on[1]}), transparent 330px)` }} />}
				{glass < 1 && <Mark t={t} x={lerp(far.x, eyes.x, s)} y={lerp(far.y, eyes.y, s)} h={lerp(far.h, eyes.h, s)} opacity={1 - glass} lids={blink(t, WINK)} />}
				{t >= NAME && <div data-text="chumps motion" data-size={132} style={{ position: 'absolute', left: 460, top: TOP + 560 * K, width: 1000, height: (1052 - 560) * K, overflow: 'hidden', ...line(NAME) }}><img src={lockup} style={{ position: 'absolute', left: 0, top: -560 * K, width: 1000, height: 1052 * K }} /></div>}
				{t >= LINE && <div data-text="Launch films in any style you can name." data-size={60} style={{ position: 'absolute', left: 0, right: 0, top: TOP + 1052 * K + 74, textAlign: 'center', fontSize: 60, color: '#F4F5F6', ...SANS, ...line(LINE) }}>Launch films in any style you can name.</div>}
				{t >= SOON && <div data-text="Coming soon to Chumps Lab" data-size={40} style={{ position: 'absolute', left: 0, right: 0, top: TOP + 1052 * K + 172, textAlign: 'center', fontSize: 40, color: '#A3A8B2', ...SANS, ...line(SOON) }}>Coming soon to Chumps Lab</div>}
			</div>
		);
	},
});
