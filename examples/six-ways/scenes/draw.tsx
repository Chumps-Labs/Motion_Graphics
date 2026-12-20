// 1. Ink on paper. The Maker pushes in an empty window, and draws it alive: two eyes, and six bars, one stroke on every note of the tune. Then it turns
// out that the whole drawing was one line, because somebody pulls it.
import { act, air, box, circle, clamp, curve, ease, Figure, flow, footfalls, handAt, held, Hatch, lerp, needle, penAlong, POSES, prog, rand, reach, rub, scene, Sewing, Sketch, STAND, step, strike, Stroke, stroke, tone, wide, Write, writtenBy, type P2, type Pose, type Writing } from 'mgs';
import { barX, beatOf, blink, EYE, FIN, FOOT, HIGH, looks, NOTE, singing, TALL, THICK, WHEN, type Look, type ThingProps } from './thing.ts';

export const INK = '#17161A', RED = '#E2452F', PAPER = '#FBFAF5';
const GROUND = 868, H = 400, W = 520;
const HOME = 1060; // where the window ends up
const TOP = GROUND - (TALL * W) / 2 - 2; // the middle of the window, standing
// ---------------------------------------------------------------- when
const IN = 0.4, THUD = 2.4, STILL = 3.75, SHRUG = 4.1, IDEA = 4.7, EYES = [5.0, 5.42], DOTS = [5.9, 6.08], ALIVE = 6.5, BARS = 7, SING = 8.9, STEEL = 10.45, TINK = 10.72, PULL = 10.9, END = 12;
const SAY: (Writing & { out: number })[] = [{ text: 'You made a thing.', at: 2.7, cps: 19, out: IDEA - 0.1 }, { text: 'Draw it.', at: 4.78, cps: 17, out: 99 }];

// ---------------------------------------------------------------- what moves
const pushed = (t: number) => ease.camera(clamp((t - IN + 0.5) / (THUD - IN + 0.5))) * 0.35 + 0.65 * clamp((t - IN) / (THUD - IN)); // nearly even: it is heavy
const winX = (t: number) => lerp(-330, HOME, pushed(Math.min(t, THUD)));
const STRIDE = 0.36 * H;
const steps = (t: number) => (winX(t) - winX(IN)) / STRIDE;
const LOOP: P2[] = [[1636, GROUND + 5], [1692, GROUND + 3], [1740, GROUND - 18], [1752, GROUND - 60], [1712, GROUND - 92], [1668, GROUND - 68], [1668, GROUND - 22], [1712, GROUND + 4], [1776, GROUND - 3]];
const LOOSE = 1640; // the ground line ends here, with its end loose: somebody could take hold of it
const lineEnd = (t: number) => Math.min(LOOSE, winX(t) + 420 + 500 * clamp((t - THUD + 0.3) / 0.5));
/** The camera comes closer while it is drawn and sings, and is back before the line is pulled. */
const near = (t: number) => flow(t, [[EYES[0] - 0.4, 1], [ALIVE, 1.2], [SING, 1.3], [SING + 1.5, 1.3], [PULL, 1.0]]);
/** Six strokes with the pencil, each ending on its note. */
const struckUp = (t: number, i: number) => ease.move(clamp((t - BARS - WHEN[i] + 0.17) / 0.17));
/** How far the pull has run: 0 nothing yet, 1 only a tight line. Everything comes undone from the right. */
const pull = (t: number) => clamp((t - PULL) / (END - PULL - 0.12)) ** 1.35;
const left = (t: number, from: number, to: number) => 1 - clamp((pull(t) - from) / (to - from));
/** The line itself: the ground, until it is pulled straight and up to where the thread will be. */
export const TAUT = 560;
const lineAt = (t: number): P2[] => { const p = ease.camera(clamp((pull(t) - 0.5) / 0.5)); const loose = clamp(pull(t) * 5) * (1 - p); return Array.from({ length: 41 }, (_, i): P2 => { const x = t < PULL ? -40 + i * ((LOOSE + 40) / 40) : -40 + i * lerp((LOOSE + 40) / 40, 52, clamp((t - PULL) * 4)); return [x, lerp(GROUND + 4 + 3 * Math.sin(i * 1.7), TAUT, p) + loose * 26 * Math.sin(i * 0.9 - t * 46) * Math.sin((i / 40) * Math.PI)]; }); };

// ---------------------------------------------------------------- the Thing, in ink
interface Parts { /** how much of each part is drawn, 0 to 1 */ window?: number; ring?: [number, number]; dots?: [number, number]; strokes?: number[] }
export function Thing({ t, x, y, w, look = [0.2, 0.1], lids = 0, bars = HIGH.map(() => 1), eyes = 1, fins = 0, turn = 0, part = {} }: ThingProps & { part?: Parts }) {
	const px = (a: number, b: number): P2 => [x + a * w, y + b * w];
	const line = { t, color: INK, width: Math.max(4, w * 0.015) };
	const { window: wd = 1, ring = [eyes, eyes], dots = [eyes, eyes] } = part;
	const [x0, y0] = px(-0.5, -TALL / 2);
	const k = w * 0.02;
	const four = box(x0, y0, w, w * TALL, 4);
	return (
		<g transform={turn ? `rotate(${turn.toFixed(2)} ${x} ${y})` : undefined}>
			{fins > 0 && [1, -1].map((s) => <g key={s}><path d={`M${FIN.map(([a, b]) => px(a * s, b).join(' ')).join('L')}Z`} fill={PAPER} /><Hatch {...line} width={line.width * 0.5} gap={w * 0.022} angle={s > 0 ? 62 : -62} color={RED} seed={60 + s} d={`M${FIN.map(([a, b]) => px(a * s, b).join(' ')).join('L')}Z`} drawn={fins} /><Stroke {...line} seed={50 + s} straight pts={[...FIN, FIN[0]].map(([a, b]) => px(a * s, b))} drawn={fins} /></g>)}
			{wd > 0.98 && <path d={`M${x0 + k} ${y0}h${w - 2 * k}v${w * TALL}h${-(w - 2 * k)}Z`} fill={PAPER} />}
			{four.map((p, i) => <Stroke key={i} {...line} seed={80 + i} pts={p} drawn={clamp(wd * 4 - i)} />)}
			{bars.map((b, i) => {
				const n = part.strokes?.[i] ?? 1;
				if (n <= 0.01 || b <= 0.02) return null;
				const tall = HIGH[i] * b * n * w, wide = THICK * w, [cx, foot] = px(barX(i), FOOT);
				return <g key={i}><Hatch {...line} width={w * 0.013} gap={w * 0.021} angle={-52} seed={90 + i} d={`M${cx - wide / 2} ${foot}v${-tall}h${wide}v${tall}Z`} /><Stroke {...line} width={line.width * 0.72} seed={100 + i} straight pts={[[cx - wide / 2, foot], [cx - wide / 2, foot - tall], [cx + wide / 2, foot - tall], [cx + wide / 2, foot], [cx - wide / 2, foot]]} /></g>;
			})}
			{[-1, 1].map((s, i) => {
				if (ring[i] <= 0.01) return null;
				const [cx, cy] = px(s * EYE.dx, EYE.y), r = EYE.r * w;
				const open = 1 - lids;
				return (
					<g key={s}>
						{ring[i] > 0.9 && <circle cx={cx} cy={cy} r={r} fill={PAPER} />}
						<Stroke {...line} seed={110 + i} pts={circle(cx, cy, r)} drawn={ring[i]} />
						{dots[i] > 0 && (open > 0.25 ? <ellipse cx={cx + look[0] * EYE.reach * w} cy={cy + look[1] * EYE.reach * w} rx={EYE.pupil * w * dots[i]} ry={EYE.pupil * w * dots[i] * open} fill={INK} /> : <Stroke {...line} seed={116 + i} pts={[[cx - r * 0.72, cy + r * 0.12], [cx, cy + r * 0.3], [cx + r * 0.72, cy + r * 0.12]]} />)}
					</g>
				);
			})}
		</g>
	);
}
export const Ground = () => <div style={{ position: 'absolute', inset: 0, background: PAPER }} />;

/** A pencil as long as an arm and a half, its tip at (x, y), coming from `from`. */
function Pencil({ x, y, from }: { x: number; y: number; from: P2 }) {
	const a = (Math.atan2(y - from[1], x - from[0]) * 180) / Math.PI;
	return <g transform={`translate(${x} ${y}) rotate(${a})`}><path d="M-44 -13L-250 -13L-250 13L-44 13Z" fill={RED} stroke={INK} strokeWidth={5} strokeLinejoin="round" /><path d="M-44 -13L0 0L-44 13Z" fill={PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" /><path d="M-15 -4.5L0 0L-15 4.5Z" fill={INK} /><path d="M-250 -13h-24v26h24Z" fill={INK} /></g>;
}

// ---------------------------------------------------------------- the Maker
const eyeAt = (i: number): P2 => [HOME + (i ? 1 : -1) * EYE.dx * W, TOP + EYE.y * W];
/** Where the pencil's tip is. Round each eye, a dot in each, then up each bar on its note. */
function tip(t: number): P2 | null {
	if (t < EYES[0] - 0.25 || t > BARS + 1.62) return null;
	const round = (i: number, p: number): P2 => { const [x, y] = eyeAt(i); const a = -2.2 + p * 6.75; return [x + Math.cos(a) * EYE.r * W, y + Math.sin(a) * EYE.r * W]; };
	const dot = (i: number): P2 => [eyeAt(i)[0] + 0.2 * EYE.reach * W, eyeAt(i)[1] + 0.1 * EYE.reach * W];
	const barAt = (i: number, p: number): P2 => [HOME + barX(i) * W, TOP + (FOOT - HIGH[i] * p) * W];
	const stops: [number, P2][] = [[EYES[0] - 0.25, [HOME - 200, 520]], ...Array.from({ length: 9 }, (_, k): [number, P2] => [EYES[0] + k * 0.0475, round(0, k / 8)]), ...Array.from({ length: 9 }, (_, k): [number, P2] => [EYES[1] + k * 0.0475, round(1, k / 8)]), [DOTS[0], dot(0)], [DOTS[1], dot(1)], [ALIVE - 0.1, [HOME - 60, 640]], [ALIVE + 0.15, [HOME - 420, 560]], ...WHEN.flatMap((d, i): [number, P2][] => [[BARS + d - 0.17, barAt(i, 0)], [BARS + d, barAt(i, 1)]]), [BARS + 1.62, [HOME + 330, 480]]];
	const i = Math.max(0, stops.findLastIndex((s) => t >= s[0]));
	const [a, b] = [stops[i], stops[Math.min(stops.length - 1, i + 1)]];
	const p = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0])) : 1;
	return [lerp(a[1][0], b[1][0], p), lerp(a[1][1], b[1][1], p)];
}
/** Where the Maker stands. It works from the left of what it draws, and runs along as it plays the bars. */
const makerX = (t: number): number => {
	if (t < THUD) return winX(t) - W / 2 - 0.2 * H;
	const at = tip(t);
	const REST = HOME - W / 2 - 150;
	if (at && t > EYES[0] && t < ALIVE - 0.15) return Math.max(HOME - W / 2 - 70, at[0] - 330);
	return flow(t, [[THUD, HOME - W / 2 - 0.2 * H], [THUD + 0.5, REST], [IDEA, REST], [EYES[0], HOME - W / 2 - 70], [ALIVE - 0.1, HOME - W / 2 - 60], [ALIVE + 0.22, REST - 60], [BARS - 0.3, REST - 40], [BARS, HOME - W / 2 - 150], [BARS + 1, HOME + 20], [BARS + 1.5, HOME + 60], [BARS + 2.0, HOME + W / 2 + 170]]);
};
function maker(t: number): { pose: Pose; face: 1 | -1 } {
	if (t < THUD - 0.02) return { pose: { ...step(steps(t), { run: 0.35, stride: 0.36 }), handL: [0.2, 0.6], handR: [0.2, 0.46], lean: 24, round: 0.3, nod: 6, elbow: -1, look: [0.8, 0], mood: -0.1, mouth: 0.25 }, face: 1 };
	const side = t > BARS + 1.85 ? -1 : 1;
	const base = act(t, [[0, STAND], [THUD - 0.02, { ...POSES.crouch, lean: 20, hip: [-0.04, 0.33], handL: [0.1, 0.4], handR: [0.14, 0.4] }], [THUD + 0.3, { ...POSES.proud, look: [0.7, 0.2] }], [STILL, { ...POSES.stand, look: [0.8, -0.1], mood: -0.1 }], [SHRUG, { ...POSES.shrug, look: [-0.1, 0.1] }], [IDEA, { ...POSES.start, look: [0.6, 0.3] }], [EYES[0] - 0.2, POSES.stand], [ALIVE + 0.02, { ...POSES.start, hip: [-0.06, 0.44], footL: [-0.14, 0.06], footR: [0.05, 0.09] }], [ALIVE + 0.3, { ...POSES.start, look: [1, 0.2] }], [BARS - 0.25, POSES.stand], [BARS + 1.9, POSES.proud], [SING, POSES.cheer], [SING + 0.5, { ...POSES.cheer, handL: [-0.3, 0.74], handR: [0.3, 0.9] }], [SING + 1, { ...POSES.cheer, handL: [-0.26, 0.92], handR: [0.28, 0.76] }], [SING + 1.5, POSES.cheer], [TINK + 0.05, { ...POSES.start, look: [-0.9, -0.5] }]], 0.34);
	const at = tip(t);
	if (!at || (t > ALIVE - 0.1 && t < BARS - 0.2)) return { pose: base, face: side };
	// The hand holds the pencil a third of the way up; the body bends to whatever it is drawing.
	const me = { x: makerX(t), y: GROUND, h: H, pose: { ...STAND, hip: [0.02, t < ALIVE ? 0.42 : 0.34] as P2, lean: t < ALIVE ? 6 : 16, footL: [-0.1, 0] as P2, footR: [0.12, 0] as P2, look: [0.9, t < ALIVE ? 0.6 : -0.1] as P2, mouth: 0.2, mood: 0.4 } };
	const from: P2 = [me.x + 40, GROUND - 0.6 * H];
	const d = Math.hypot(at[0] - from[0], at[1] - from[1]) || 1;
	const pose = t > BARS - 0.2 ? { ...me.pose, ...(({ footL, footR, hip }) => ({ footL, footR, hip: [0.02, hip[1] - 0.05] as P2 }))(step((makerX(t) - makerX(BARS)) / (0.4 * H) + 0.5, { run: 0.6, stride: 0.4 })) } : me.pose;
	return { pose: reach({ ...me, pose }, [at[0] - ((at[0] - from[0]) / d) * 190, at[1] - ((at[1] - from[1]) / d) * 190]), face: 1 };
}

export default scene({
	sound: () => {
		const feet = footfalls(IN, THUD - 0.05, steps);
		const pluck = (at: number, n: number, force: number, o: { size?: number; ring?: number; x?: number } = {}) => strike(at, 'string', { semi: n, size: o.size ?? 0.5, force, ring: o.ring ?? 1, x: o.x ?? 0.5 });
		return [
			rub(IN, THUD + 0.2, 'marker', (t) => lineEnd(t) / 1920, { gain: 0.42 }),
			rub(IN + 0.15, THUD, 'paper', (t) => winX(t) / 1920, { gain: 0.5 }),
			...feet.flatMap((at, i) => [pluck(at, i % 2 ? -5 : 0, 0.6, { size: 0.8, x: winX(at) / 1920 - 0.15 }), strike(at, 'skin', { size: 0.7, force: 0.2, x: winX(at) / 1920 - 0.15 })]),
			strike(THUD, 'wood', { size: 0.95, force: 0.85, x: 0.55 }), strike(THUD, 'paper', { size: 0.8, force: 0.55, x: 0.55 }),
			...SAY.map((s) => rub(s.at, writtenBy(s), 'marker', penAlong(s, 0.36), { gain: 0.72 })),
			// They stand there. Nothing.
			strike(IDEA, 'bubble', { semi: 36, size: 0.3, force: 0.7, x: 0.35 }),
			// Two eyes, round and round, and a dot in each.
			...[0, 1].map((i) => rub(EYES[i], EYES[i] + 0.38, 'pencil', (t) => 0.5 * clamp((t - EYES[i]) / 0.38), { gain: 0.8, x: 0.5 + i * 0.08 })), ...DOTS.map((at, i) => strike(at, 'bubble', { semi: 31 + i * 5, size: 0.25, force: 0.6, x: 0.5 + i * 0.08 })),
			strike(ALIVE, 'paper', { size: 0.1, force: 0.5, x: 0.55 }), strike(ALIVE + 0.09, 'paper', { size: 0.12, force: 0.4, x: 0.55 }), pluck(ALIVE + 0.06, 19, 0.6, { x: 0.35 }), pluck(ALIVE + 0.14, 25, 0.7, { x: 0.35 }),
			// The tune: each bar is a scratch that ends on its note.
			...WHEN.flatMap((d, i) => { const at = BARS + d, x = (HOME + barX(i) * W) / 1920; return [rub(at - 0.17, at, 'pencil', (t) => 0.42 * ease.move(clamp((t - at + 0.17) / 0.17)), { gain: 0.75, x }), pluck(at, 24 + NOTE[i], 0.8, { x, ring: 1.3 }), pluck(at, 12 + NOTE[i], 0.4, { size: 0.7, x })]; }),
			// And now it sings by itself, an octave fuller, hopping.
			...WHEN.flatMap((d, i) => { const at = SING + d, x = (HOME + barX(i) * W) / 1920; return [pluck(at, 24 + NOTE[i], 0.85, { x, ring: 1.3 }), pluck(at + 0.012, 36 + NOTE[i], 0.42, { size: 0.3, x }), strike(at, 'wood', { semi: i % 2 ? 19 : 12, size: 0.5, force: 0.34, ring: 0.5, x: 0.55 }), strike(at, 'skin', { size: 0.8, force: 0.32, x: 0.55 })]; }),
			...[0, 0.5, 1, 1.5].map((d, i) => pluck(SING + d, [0, -5, -3, 0][i], 0.6, { size: 0.9 })),
			// Steel: it does not belong here, and you can hear that too.
			air(STEEL, TINK, (t) => 0.4 * ((t - STEEL) / (TINK - STEEL)), { size: 0.1, gain: 0.5, x: 0.9 }), strike(TINK, 'steel', { semi: 43, size: 0.08, force: 0.5, ring: 0.7, x: 0.92, room: 'hall' }),
			rub(PULL, END, 'cloth', (t) => 2.6 * pull(t), { gain: 1.15, x: 0.7 }), rub(PULL, END - 0.1, 'pencil', (t) => 2.2 * pull(t), { gain: 0.35, x: 0.6 }),
			tone(PULL + 0.25, END, { level: (t) => 0.3 * clamp((t - PULL - 0.25) / 0.6) ** 1.6, pitch: (t) => -10 + 10 * pull(t) ** 1.5, edge: 0.5 }),
		];
	},
	music: () => ({ chords: [[0, [0, 7, 12, 16, 19]], [STILL, [-3, 4, 9, 12]], [IDEA, [5, 9, 12, 17]], [BARS, [0, 7, 12, 16, 19]]], energy: [[0, 0]], hush: [[STILL + 0.15, SHRUG - 0.02]] }),
	draw: ({ now, f }) => {
		const t = held(now);
		const me = maker(t);
		const x = makerX(t);
		const at = tip(t);
		const gone = t >= PULL;
		const hop = t > SING && t < SING + 1.9 ? 34 * Math.max(...WHEN.map((d) => { const s = t - SING - d; return s < 0 || s > 0.24 ? 0 : Math.sin((s / 0.24) * Math.PI); })) : 0;
		const thud = t >= THUD ? 10 * Math.exp(-(t - THUD) * 9) * Math.cos((t - THUD) * 40) : 0;
		const look: Look = looks(t, [[0, 0.2, 0.1], [ALIVE + 0.1, -0.9, 0.35], [BARS - 0.1, -0.9, 0.6], [BARS + 0.25, -0.5, 0.8], [BARS + 0.75, 0, 0.8], [BARS + 1.1, 0.6, 0.8], [BARS + 1.6, 0.9, 0.2], [SING - 0.15, 0, 0.1], [SING + 1.6, 0.9, 0.2], [TINK - 0.1, 1, 0.4], [PULL, 1, 0.8]]);
		const bars = t >= SING ? singing(t, SING, { stay: 1 }) : HIGH.map(() => 1);
		const line = { t, color: INK };
		// the needle's point: it goes through the loop at the line's end, tips up, and is off with it
		const steel = t >= STEEL ? (t < PULL ? lerp(2100, LOOSE - 70, ease.expo(clamp((t - STEEL) / (TINK - STEEL))))   : LOOSE - 70 + 3400 * (t - PULL) ** 2) : 0;
		const tipped = 0.2 * ease.move(clamp((t - TINK - 0.04) / 0.14));
		const z = near(t);
		return (
			<div style={{ position: 'absolute', inset: 0, background: PAPER }}>
				<Sketch w={f.w} h={f.h} style={{ transform: z > 1 ? `scale(${z.toFixed(4)})` : undefined, transformOrigin: `${HOME - 40}px 830px` }}>
					{t >= IN && <Stroke {...line} seed={3} width={7} pts={gone ? lineAt(t) : lineAt(0).filter((p) => p[0] < lineEnd(t) + 1)} wobble={gone ? 1 : 1.6} />}
					{t > THUD + 0.2 && !gone && <Stroke {...line} seed={5} width={7} pts={LOOP} drawn={stroke((t - THUD - 0.2) / 0.25)} />}
					{[260, 560, 1470].map((gx, i) => gx < lineEnd(t) - 30 && [0, 1, 2].map((k) => <Stroke key={`${i}${k}`} {...line} boil={4} seed={i * 5 + k} width={5} pts={[[gx + k * 11, GROUND + 4], [gx + k * 13 - 10 + k * 4, GROUND - 18 - rand(i + k) * 14]]} drawn={left(t, 0.05 + 0.1 * (3 - i), 0.2 + 0.1 * (3 - i))} />))}
					{t >= IN && left(t, 0.3, 0.75) > 0.01 && <Thing t={t} x={winX(t)} y={TOP + thud - hop} w={W} look={look} lids={blink(t, ALIVE, ALIVE + 0.24, 8.75)} bars={bars.map((b) => b * left(t, 0.2, 0.45))} turn={t < THUD ? -1.2 + 1.2 * Math.sin(steps(t) * Math.PI) : hop ? 2.4 * Math.sin((t - SING) * 13) : 0}
						part={{ window: left(t, 0.3, 0.72), ring: [0, 1].map((i) => Math.min(stroke((t - EYES[i]) / 0.38), left(t, 0.25 - i * 0.1, 0.55 - i * 0.1))) as [number, number], dots: [0, 1].map((i) => (gone && pull(t) > 0.2 ? 0 : clamp((t - DOTS[i] + 0.02) * 12))) as [number, number], strokes: WHEN.map((_, i) => (t < BARS - 0.2 ? 0 : struckUp(t, i))) }} />}
					{t > THUD && t < THUD + 0.34 && [-1, 1].map((s) => [0, 1].map((k) => <Stroke key={`${s}${k}`} {...line} seed={30 + k} width={5} pts={curve([[HOME + s * (W / 2 + 14), GROUND - 6 - k * 12], [HOME + s * (W / 2 + 46 + (t - THUD) * 190), GROUND - 22 - k * 26]])} />))}
					{t >= IN - 0.1 && <Figure t={t} x={x} y={GROUND} h={H} pose={me.pose} face={me.face} paper={PAPER} color={INK} seed={10} drawn={left(t, 0.02, 0.34)} />}
					{at && !(t > ALIVE + 0.2 && t < BARS - 0.2) && <Pencil x={at[0]} y={at[1]} from={handAt({ x, y: GROUND, h: H, pose: me.pose, face: me.face })} />}
					{t > IDEA - 0.02 && t < IDEA + 0.42 && [-46, -15, 16, 47].map((a, i) => { const r = (a * Math.PI) / 180; const k = 74 + (t - IDEA) * 70; const [hx, hy] = [x + 4, GROUND - H * 0.87]; return <Stroke key={i} {...line} seed={50 + i} width={6} color={RED} pts={[[hx + Math.sin(r) * k, hy - Math.cos(r) * k], [hx + Math.sin(r) * (k + 34), hy - Math.cos(r) * (k + 34)]]} />; })}
					{t >= ALIVE && t < ALIVE + 0.3 && [-30, 0, 30].map((a, i) => { const r = (a * Math.PI) / 180; const k = 190 + (t - ALIVE) * 120; return <Stroke key={i} {...line} seed={54 + i} width={6} pts={[[HOME + Math.sin(r) * k, TOP - 150 - Math.cos(r) * k + 130], [HOME + Math.sin(r) * (k + 36), TOP - 150 - Math.cos(r) * (k + 36) + 130]]} />; })}
				</Sketch>
				{/* while it comes undone it is a drawing, not something to read */}
				{SAY.map((s) => t >= s.at && t < s.out && <div key={s.text} {...(gone && { 'data-scenery': '' })}><Write t={t} {...s} {...(gone && { at: s.at, text: s.text.slice(0, Math.ceil(s.text.length * left(t, 0.3, 0.6))) })} x={f.w / 2 - (gone ? wide('Draw it.', { fontFamily: '"Shantell Sans"', fontWeight: 520 }) * 0.6 : 0)} y={130} size={120} color={INK} align={gone ? 'left' : 'center'} style={{ opacity: 1 - prog(t, s.out - 0.1, 0.1, ease.linear) }} /></div>)}
				{steel > 0 && <Sewing w={f.w} h={f.h} paint={(g) => needle(g, steel, GROUND - 48 - 90 * tipped - (gone ? 320 * (t - PULL) : 0), Math.PI + tipped, 560, 0.16)} />}
				{/* the near side of the loop lies over the needle */}
				{steel > 0 && !gone && <Sketch w={f.w} h={f.h}><clipPath id="near"><rect x={1714} y={GROUND - 130} width={200} height={150} /></clipPath><g clipPath="url(#near)"><Stroke {...line} seed={5} width={7} pts={LOOP} /></g></Sketch>}
			</div>
		);
	},
});
void beatOf;
