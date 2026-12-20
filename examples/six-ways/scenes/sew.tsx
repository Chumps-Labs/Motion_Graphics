// 2. Thread on cloth. The tight line is sewn down, and a mission patch grows out of it row by row, two needles at work; its bars are sewn on the notes of
// the tune, and its eyes are buttons.
import { air, button, clamp, cord, crosses, crossStitch, crossWide, ease, flow, held, lay, lerp, needle, type P2, passes, rand, rub, running, Said, satin, scene, Sewing, type Sewn, stitch, strike, tone } from 'mgs';
import { barX, blink, CORNER, EYE, FIN, FOOT, HIGH, looks, NOTE, singing, TALL, THICK, WHEN, type ThingProps } from './thing.ts';

export const CLOTH = '#1D4236', LIME = '#CBF53A', CREAM = '#FBF3E0', FIELD = '#2F7358', DARK = '#12281F';
const LINE = 560, CX = 960, CY = 500, R = 370, W = 500, TY = 530;
// ---------------------------------------------------------------- when
const BITE = 0.5, GROW = 1.5, GROWN = 3.4, WORDS = 1.2, BARS = 3.5, BUTTONS = [5.3, 5.6], LIGHT = 6, LEFT = 7.8;
const bitten = (t: number) => clamp((t - BITE) / 1) ** 1.5;
const grown = (t: number) => flow(t, [[GROW, 0], [GROW + 0.5, 0.16], [GROWN - 0.5, 0.78], [GROWN, 1.04]]);
const REACH = 440; // px from the line to the last row
const trembling = (x: number, t: number) => 34 * Math.sin((Math.PI * x) / 1920) * Math.cos(t * 30) * Math.exp(-t * 5);
/** The window light: still while the work goes on, then it comes round and the stitches answer it from left to right. */
const sunAt = (t: number) => (x: number) => -2.05 - 0.25 * clamp((t - LIGHT + 0.3) / 0.3) + 0.95 * ease.move(clamp((t - LIGHT - ((x - 560) / 800) * 0.95) / 0.6));

// ---------------------------------------------------------------- the Thing, sewn
export type Pen = CanvasRenderingContext2D;
const at = (w: number, a: number, b: number): P2 => [960 + a * w, 540 + b * w];
const round = (g: Pen, w: number, grow = 0) => { const [x, y] = at(w, -0.5, -TALL / 2); g.beginPath(); g.roundRect(x - grow, y - grow, w + grow * 2, w * TALL + grow * 2, CORNER * w + grow); };
/** The stitches of each part, for a Thing w px wide in the middle of the frame: found once, then moved. */
const parts = (w: number) => ({
	edge: satin(`edge ${w}`, (g) => { round(g, w); g.lineWidth = w * 0.034; g.stroke(); }, { angle: 0.9, pitch: 5.4, longest: 40 }),
	fill: satin(`fill ${w}`, (g) => { round(g, w, -w * 0.012); g.fill(); }, { angle: 0.1, longest: 64 }),
	bar: HIGH.map((h, i) => satin(`bar ${i} ${w}`, (g) => { const [x, y] = at(w, barX(i) - THICK / 2, FOOT - h * 1.2); g.fillRect(x, y, THICK * w, h * 1.2 * w); }, { angle: i % 2 ? 0.05 : -0.05, pitch: 5.2, longest: 90 })),
	fin: [1, -1].map((s) => satin(`fin ${s} ${w}`, (g) => { g.beginPath(); for (const [a, b] of FIN) g.lineTo(...at(w, a * s, b)); g.closePath(); g.fill(); g.lineWidth = w * 0.012; g.stroke(); }, { angle: s > 0 ? 1.1 : -1.1, longest: 46 })),
});
interface SewnOn { /** which stitches are there yet, by where they will lie in the frame */ there?: (x: number, y: number, part: 'edge' | 'fill' | 'bar' | 'fin') => boolean; sun?: (x: number) => number; /** how high above its place each eye's button still is, 0 down */ drop?: [number, number] }
export function paintThing(g: Pen, { x, y, w, look = [0.1, 0], lids = 0, bars = HIGH.map(() => 1), eyes = 1, fins = 0, turn = 0 }: ThingProps, o: SewnOn = {}) {
	const p = parts(w);
	const [mx, my] = [x - 960, y - 540];
	const there = o.there ?? (() => true);
	const sun = (s: Sewn) => (o.sun ? o.sun(s.x + mx) : -2.05);
	const move: [number, number] = [mx, my];
	g.save();
	if (turn) { g.translate(x, y); g.rotate((turn * Math.PI) / 180); g.translate(-x, -y); }
	if (fins > 0) for (const f of p.fin) lay(g, f, { colour: LIME, w: 6.2, move, sun, when: (s) => there(s.x + mx, s.y + my, 'fin') && s.y < 540 + (0.37 * fins + 0.02) * w });
	lay(g, p.edge, { colour: LIME, w: 6.2, move, sun, when: (s) => there(s.x + mx, s.y + my, 'edge') });
	lay(g, p.fill, { colour: CREAM, w: 6.6, pale: 0.16, high: 0.5, move, sun, when: (s) => there(s.x + mx, s.y + my, 'fill') });
	bars.forEach((b, i) => lay(g, p.bar[i], { colour: CLOTH, w: 6.2, pale: 0.12, high: 0.9, move, sun, when: (s) => s.y > 540 + (FOOT - HIGH[i] * b) * w && there(s.x + mx, s.y + my, 'bar') }));
	if (eyes > 0) [-1, 1].forEach((s, i) => {
		const up = o.drop?.[i] ?? 0;
		if (up >= 1) return;
		const [cx, cy, r] = [x + s * EYE.dx * w, y + EYE.y * w - up * w * 0.25, EYE.r * w * (1 + up * 0.25)];
		if (up < 0.02) { g.fillStyle = DARK; g.beginPath(); g.arc(cx, cy, r * 1.06, 0, 7); g.fill(); } // felt under the button, so that the two stay apart
		button(g, cx, cy, r, CREAM, { holes: 0, high: 1 + up * 6, sun: -2.05 });
		if (lids > 0.5) { const arc = (q: number): P2 => [cx + Math.cos(q) * r * 0.66, cy - r * 0.2 + Math.sin(q) * r * 0.5]; for (let k = 0; k < 7; k++) stitch(g, arc(0.35 + (k / 7) * 2.44), arc(0.35 + ((k + 0.8) / 7) * 2.44), w * 0.02, DARK, { high: 0.5, seed: k }); }
		else button(g, cx + look[0] * EYE.reach * w, cy + look[1] * EYE.reach * w, EYE.pupil * w, DARK, { holes: 2, thread: LIME, turn: 0.6 + i, high: 0.6 + up * 4, sun: -2.05 });
	});
	g.restore();
}
/** On its own, on nothing: for the shots that put several styles side by side. */
export const Thing = ({ more, under, ...p }: ThingProps & { /** sewn over it, and before it */ more?: (g: Pen) => void; under?: (g: Pen) => void }) => <Sewing w={1920} h={1080} paint={(g) => { under?.(g); paintThing(g, p); more?.(g); }} />;
export const Ground = () => <Sewing w={1920} h={1080} cloth={CLOTH} paint={() => {}} />;

// ---------------------------------------------------------------- the patch
const STARS: [number, number, number][] = [[-166, -196, 3], [172, -190, 3], [-92, -252, 2], [104, -258, 2], [0, -278, 2], [-222, -140, 2], [226, -132, 2], [-128, 218, 3], [118, 224, 2], [-12, 248, 2], [-200, 206, 2], [196, 200, 3]];
const ring = () => satin('ring', (g) => { g.lineWidth = 56; g.beginPath(); g.arc(CX, CY, R - 28, 0, 7); g.stroke(); }, { angle: 0.75, pitch: 5.8, longest: 62 });
const inner = () => satin('inner ring', (g) => { g.lineWidth = 13; g.beginPath(); g.arc(CX, CY, R - 66, 0, 7); g.stroke(); }, { angle: -0.8, pitch: 5.2, longest: 30 });
const field = () => satin('field', (g) => { g.beginPath(); g.arc(CX, CY, R - 52, 0, 7); g.fill(); }, { angle: -0.06, pitch: 6, longest: 70 });
/** Where each needle is: it runs to and fro along the row being sewn, inside the ring. */
const shuttle = (t: number, up: boolean): { p: P2; right: boolean } => { const q = (((t - GROW) * 2.4 + (up ? 0 : 1)) % 2 + 2) % 2; const y = LINE + (up ? -1 : 1) * (14 + grown(t) * (up ? REACH : 330)); const half = Math.sqrt(Math.max(90 ** 2, (R - 10) ** 2 - (y - CY) ** 2)); return { p: [CX + lerp(-half, half, q < 1 ? ease.move(q) : ease.move(2 - q)), y], right: q < 1 }; };

function paint(g: Pen, t: number) {
	const sun = sunAt(t);
	const edge = grown(t) * REACH;
	const row = (y: number) => Math.abs(y - LINE) < edge;
	if (t >= GROW) {
		lay(g, field(), { colour: FIELD, w: 6.8, high: 0.4, sun: (s) => sun(s.x), when: (s) => row(s.y) });
		lay(g, inner(), { colour: CREAM, w: 6, pale: 0.2, sun: (s) => sun(s.x), when: (s) => row(s.y) });
		lay(g, ring(), { colour: (s) => (Math.abs(Math.abs(s.y - LINE) - edge) < 14 && t < GROWN ? '#E9FF9A' : LIME), w: 7, high: 1.1, sun: (s) => sun(s.x), when: (s) => row(s.y) });
		STARS.forEach(([x, y, k], i) => { if (!row(CY + y)) return; const [px, py, m] = [CX + x, CY + y, k * 5.4]; for (const [a, b] of [[m, 0], [0, m], [m * 0.6, m * 0.6], [m * 0.6, -m * 0.6]]) stitch(g, [px - a, py - b], [px + a, py + b], 4.4, CREAM, { high: 0.6, pale: 0.2 + 0.15 * Math.sin(t * 5 + i * 2), seed: i }); });
	}
	// the line: tight, then bitten into the cloth from the left; the patch grows over it
	const b = bitten(t), wide = (x: number) => Math.abs(x - CX) > (t >= GROW ? Math.sqrt(Math.max(0, R ** 2 - (LINE - CY) ** 2)) * clamp((t - GROW) * 8) : 0);
	if (b < 1) cord(g, Array.from({ length: 400 }, (_, i): P2 => [-40 + i * 5, 0]).map(([x]): P2 => [x, LINE + trembling(x, t)]).filter(([x]) => x >= lerp(-80, 2010, b)), 9, LIME, { high: 2.4 });
	for (let i = 0; i < 29; i++) { const x = 20 + i * 66; if (b > 0 && x < lerp(-80, 2010, b) && wide(x + 20)) stitch(g, [x, LINE + (rand(i) - 0.5) * 2], [x + 42, LINE + (rand(i + 5) - 0.5) * 2], 9, LIME, { seed: i }); }
	if (t >= GROW + 0.1) {
		const p = { t, x: CX, y: TY, w: W, look: looks(t, [[0, 0, 0.1], [BUTTONS[1] + 0.25, 0, 0.1], [LIGHT + 0.1, -0.8, -0.5], [LIGHT + 0.55, 0.1, -0.8], [LIGHT + 1.05, 0.85, -0.3], [LIGHT + 1.5, 0, 0.1], [LEFT, -1, 0.05]]), lids: blink(t, LIGHT + 1.35), bars: t < BARS - 0.2 ? HIGH.map(() => 0) : WHEN.map((d) => clamp((t - BARS - d + 0.19) / 0.19) * 1.0), eyes: 1 };
		paintThing(g, p, { sun, there: (_x, y, part) => (part === 'bar' ? true : Math.abs(y - LINE) < edge - 46), drop: BUTTONS.map((b) => clamp((b - t) / 0.17)) as [number, number] });
	}
	// the needles
	if (t > BITE - 0.2 && t < GROW + 0.05) { const x = lerp(-80, 2010, b); needle(g, x + 70, LINE + 14 * Math.sin(t * 60), 0.14, 210); }
	if (t >= GROW && t < GROWN) for (const up of [true, false]) {
		const { p: [x, y], right } = shuttle(t, up), was = shuttle(t - 0.3, up).p;
		const eye: P2 = [x + (right ? -190 : 190), y + (up ? -24 : 24)];
		cord(g, Array.from({ length: 24 }, (_, i): P2 => { const q = i / 23; return [lerp(was[0], eye[0], q), lerp(was[1], eye[1], q) + (up ? -1 : 1) * 40 * Math.sin(q * Math.PI)]; }), 6, LIME, { high: 4 });
		needle(g, x, y, (right ? 0 : Math.PI) + (up ? 0.13 : -0.13) * (right ? 1 : -1), 210);
	}
	// and the one that sews the bars
	if (t > BARS - 0.25 && t < BARS + 1.75) { const i = Math.max(0, WHEN.findIndex((d) => t < BARS + d + 0.03)); const n = t > BARS + 1.53 ? 5 : i; const q = clamp((t - BARS - WHEN[n] + 0.19) / 0.19); const [x, y] = [CX + barX(n) * W, TY + (FOOT - HIGH[n] * q) * W]; needle(g, x + 26 * Math.sin(t * 90), y - 6, 2.2, 200); }
	crossStitch(g, 'SEW IT', CX, 925, { cell: 12.5, colour: CREAM, drawn: clamp((t - WORDS) / 1) });
	void crosses;
}
/** The whole picture at a moment: the next shot still has it ahead of its roller. */
export const Patch = ({ t }: { t: number }) => <Sewing w={1920} h={1080} cloth={CLOTH} paint={(g) => paint(g, t)} />;
export const SEWN = 9;

export default scene({
	sound: () => {
		const cell = 12.5, letters = [...'SEW IT'].flatMap((ch, i) => (ch === ' ' ? [] : [0, 1, 2].map((k) => ({ at: WORDS + (i + k / 3) / 6, x: 0.5 + ((i / 6 - 0.45) * crossWide('SEW IT', cell)) / 1920 }))));
		const turns = passes(GROW, GROWN, (t) => ((t - GROW) * 2.4) / 4.6, 5);
		return [
			strike(0.01, 'string', { semi: 0, size: 1, force: 1, ring: 2.6 }), strike(0.01, 'string', { semi: 12, size: 0.8, force: 0.55, ring: 1.8 }), strike(0.01, 'skin', { size: 0.95, force: 0.75 }),
			// The line bites: a drum for each stitch, as fast as they come.
			...passes(BITE, GROW, bitten, 22).flatMap(([s, i]) => [strike(s, 'skin', { semi: 12 + [0, 7][i % 2], size: 0.4, force: 0.5, ring: 0.5, x: 0.04 + 0.92 * (i / 22) }), strike(s + 0.008, 'paper', { size: 0.2, force: 0.16, x: 0.04 + 0.92 * (i / 22) })]),
			...letters.map(({ at: s, x }, i) => strike(s, 'skin', { semi: 31 + (i % 3) * 2, size: 0.22, force: 0.26, ring: 0.4, x })),
			// The rows climb, in two strings a tenth apart, and a wooden tick where each needle turns.
			rub(GROW, GROWN, 'cloth', (t) => 1.7 * grown(t), { gain: 1.2, x: 0.5 }),
			...passes(GROW, GROWN, (t) => grown(t), 18).flatMap(([s, i]) => [strike(s, 'string', { semi: [-3, 0, 4, 7, 9, 12, 16, 19, 21][Math.floor(i / 2)], size: 0.8 - i * 0.02, force: 0.4 + 0.014 * i, ring: 1, x: 0.36 }), ...(i % 2 ? [strike(s + 0.03, 'string', { semi: [-15, -12, -8, -5, -3, 0, 4, 7, 9][Math.floor(i / 2)], size: 0.95, force: 0.34, ring: 1.1, x: 0.64 })] : [])]),
			...turns.map(([s, i]) => strike(s, 'wood', { semi: 24 + (i % 2) * 5, size: 0.35, force: 0.4, ring: 0.5, x: i % 2 ? 0.34 : 0.66 })),
			// The tune, on a string stretched tight: a drum where the needle goes in, the note where the bar is done.
			...WHEN.flatMap((d, i) => { const s = BARS + d, x = (CX + barX(i) * W) / 1920; return [strike(s - 0.1, 'skin', { semi: 19, size: 0.3, force: 0.36, ring: 0.4, x }), strike(s - 0.05, 'skin', { semi: 24, size: 0.26, force: 0.4, ring: 0.4, x }), strike(s, 'string', { semi: 12 + NOTE[i], size: 0.75, force: 0.95, ring: 1.6, x }), strike(s + 0.006, 'string', { semi: 24 + NOTE[i], size: 0.45, force: 0.5, ring: 1.1, x }), strike(s, 'skin', { semi: 12, size: 0.5, force: 0.5, ring: 0.5, x })]; }),
			...BUTTONS.flatMap((s, i) => [strike(s, 'wood', { semi: 31 + i * 5, size: 0.3, force: 0.75, ring: 0.6, x: 0.46 + i * 0.08 }), strike(s, 'plastic', { size: 0.22, force: 0.6, x: 0.46 + i * 0.08 }), strike(s + 0.07, 'plastic', { size: 0.15, force: 0.28, x: 0.46 + i * 0.08 })]),
			// Light: a note from every part it reaches.
			...[0, 1, 2, 3, 4, 5, 6].map((i) => strike(LIGHT + 0.16 + i * 0.16, 'glass', { semi: [24, 28, 31, 33, 36, 40, 43][i], size: 0.3, force: 0.24, ring: 1.4, x: 0.3 + i * 0.065 })),
			// Something heavy, from the left.
			tone(LEFT, SEWN, { level: (t) => 0.5 * clamp((t - LEFT) / 1.2) ** 1.5, pitch: -12, edge: 0.4, x: 0.05 }), rub(LEFT, SEWN, 'brush', (t) => 0.9 * ((t - LEFT) / 1.2) ** 2, { gain: 1.2, x: 0.03 }), air(LEFT, SEWN, (t) => 0.7 * ((t - LEFT) / 1.2) ** 2, { size: 1, gain: 0.8, x: 0.05 }),
		];
	},
	music: () => ({ chords: [[0, [0, 7, 12]], [GROW, [-3, 4, 9, 12, 16]], [BARS, [0, 7, 12, 16, 19]], [LEFT, [-5, 2, 7, 11, 14]]], energy: [[0, 0]] }),
	draw: ({ t, now }) => {
		const k = held(now);
		const z = flow(t, [[0, 1], [BITE, 1], [GROW + 0.6, 1.2], [GROWN, 1.04], [BARS + 0.4, 1.05], [BARS + 1.6, 1.3], [LIGHT + 0.2, 1.62], [LIGHT + 1.5, 1.5], [LEFT + 0.7, 1], [SEWN, 1]]);
		return (
			<div style={{ position: 'absolute', inset: 0, background: CLOTH, overflow: 'hidden' }}>
				<Sewing w={1920} h={1080} cloth={CLOTH} paint={(g) => paint(g, k)} zoom={z} cx={CX} cy={flow(t, [[BARS, 540], [LIGHT + 0.2, 470], [LEFT + 0.7, 540]])} />
				{k > WORDS + 0.5 && k < BARS + 1 && z < 1.12 && <Said text="SEW IT" x={CX - crossWide('SEW IT', 12.5) / 2} y={919} w={crossWide('SEW IT', 12.5)} h={92} />}
			</div>
		);
	},
});
void singing;
