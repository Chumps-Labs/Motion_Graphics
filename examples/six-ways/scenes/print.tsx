// 3. Three inks on paper. A roller takes the cloth away and leaves a poster, one ink at a time; then the press runs, every print is the next drawing, and
// the Thing leaps off its little moon, turns over, and comes down on us until its face fills the sheet.
import { clamp, Dots, ease, flow, held, lerp, misprint, Pass, rand, Roller, rub, Said, scene, Stock, strike, stroke, tone, Torn, wide } from 'mgs';
import { barX, blink, CORNER, EYE, FIN, FOOT, HIGH, NOTE, singing, TALL, THICK, WHEN, type ThingProps } from './thing.ts';
import { Patch, SEWN } from './sew.tsx';

type Inks = [string, string, string];
export const INKS: Inks = ['#FFC400', '#FF4B70', '#1A37B4'];
/** On each note of the tune the drums are changed over: the same three inks, each in another's place. */
const SETS: Inks[] = [INKS, ['#FF4B70', '#FFC400', '#1A37B4'], ['#FFC400', '#1A37B4', '#FF4B70'], ['#FF4B70', '#1A37B4', '#FFC400']];
const ORDER = [0, 2, 0, 1, 0, 2];
export const STOCK = '#F3EDE0';
const SUN = { x: 960, y: 420, r: 330 }, MOON = { x: 960, y: 1290, r: 560 };
const W = 400;
// ---------------------------------------------------------------- when
const ROLLS: [from: number, to: number, way: 1 | -1][] = [[0, 1, 1], [1.3, 2.1, -1], [2.4, 3.2, 1]];
const RUN = 3.6, TUNE = 4.5, HANG = 6.02, FALL = 6.6, KNOCK = [8.2, 8.6], END = 9;
const rollerX = (t: number, [a, b, way]: (typeof ROLLS)[number]) => { const p = stroke((t - a) / (b - a)); return way > 0 ? lerp(-130, 2060, p) : lerp(2060, -130, p); };

// ---------------------------------------------------------------- the leap
const STANDS = MOON.y - MOON.r - (TALL * W) / 2 + 4;
/** Where it is, print by print: it crouches, goes up as the tune climbs, hangs, and falls towards us. */
function leap(t: number) {
	const crouch = t < TUNE ? ease.move(clamp((t - RUN - 0.15) / 0.45)) : Math.exp(-(t - TUNE) * 9);
	const up = t < TUNE ? 0 : Math.sin(clamp((t - TUNE) / (HANG - TUNE)) * Math.PI * 0.5) ** 1.1;
	const drop = ease.exit(clamp((t - FALL) / (KNOCK[0] - FALL)));
	const bump = KNOCK.reduce((m, at) => Math.max(m, t < at ? 0 : Math.exp(-(t - at) * 12)), 0);
	const w = W * lerp(1, 1, up) * (1 + 3.3 * drop ** 1.6) * (1 + 0.07 * bump);
	return {
		x: lerp(960, 960, up), y: lerp(STANDS + 26 * crouch, 400, up) + drop * 190, w,
		turn: t < TUNE ? 0 : 360 * ease.move(clamp((t - TUNE - 0.1) / (HANG - TUNE - 0.1))), squash: 1 - 0.2 * crouch + 0.1 * Math.sin(clamp((t - TUNE) / 0.4) * Math.PI) * Number(t >= TUNE),
		lids: blink(t, 3.35, HANG + 0.28),
	};
}
const bars = (t: number) => (t < RUN ? HIGH.map(() => 1) : t < TUNE - 0.1 ? HIGH.map((_, i) => lerp(1, 0.22, clamp((t - RUN) * 4 - i * 0.1))) : singing(t, TUNE, { stay: 1 }));

// ---------------------------------------------------------------- what each ink prints of the Thing
type Ink = 0 | 1 | 2;
/** Yellow is its body, pink its bars, its cheeks and its fins, blue the lines and the pupils. White is knocked out. */
export function Inked({ ink, x, y, w, look = [0, 0.1], lids = 0, bars: b = HIGH.map(() => 1), eyes = 1, fins = 0, turn = 0, squash = 1 }: Omit<ThingProps, 't'> & { ink: Ink; squash?: number }) {
	const n = (v: number) => (v * w).toFixed(1);
	const line = 0.022;
	const win = (grow: number) => <rect x={n(-0.5 - grow)} y={n(-TALL / 2 - grow)} width={n(1 + grow * 2)} height={n(TALL + grow * 2)} rx={n(CORNER + grow)} />;
	const eye = (r: number, fill: string) => [-1, 1].map((s) => <circle key={s} cx={n(s * EYE.dx)} cy={n(EYE.y)} r={n(r)} fill={fill} />);
	const bar = (grow: number, fill?: string) => b.map((h, i) => h > 0.02 && <rect key={i} x={n(barX(i) - THICK / 2 - grow)} y={n(FOOT - HIGH[i] * h - grow)} width={n(THICK + grow * 2)} height={n(HIGH[i] * h + grow * 2)} rx={n(0.012)} fill={fill} />);
	const fin = (grow: number, fill?: string) => fins > 0 && [1, -1].map((s) => <path key={s} d={`M${FIN.map(([a, c]) => `${n(0.5 * s + (a - 0.5) * s * fins)} ${n(c)}`).join('L')}Z`} fill={fill} stroke={grow ? '#000' : undefined} strokeWidth={n(grow)} strokeLinejoin="round" />);
	return (
		<g transform={`translate(${x.toFixed(1)} ${(y + ((1 - squash) * TALL * w) / 2).toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${(1 + (1 - squash) * 0.5).toFixed(3)} ${squash.toFixed(3)})`}>
			{ink === 0 && <>{win(0)}{bar(0, '#fff')}{eye(EYE.r, '#fff')}</>}
			{ink === 1 && <><g fill="#fff">{win(0)}</g>{bar(0)}{fin(0)}{eye(EYE.r, '#fff')}</>}
			{ink === 2 && <>
				{fin(line, 'none')}
				<path fillRule="evenodd" d={`M${n(-0.5 - line)} ${n(-TALL / 2 - line + CORNER)}q0 ${n(-CORNER)} ${n(CORNER)} ${n(-CORNER)}h${n(1 + line * 2 - CORNER * 2)}q${n(CORNER)} 0 ${n(CORNER)} ${n(CORNER)}v${n(TALL + line * 2 - CORNER * 2)}q0 ${n(CORNER)} ${n(-CORNER)} ${n(CORNER)}h${n(-(1 + line * 2 - CORNER * 2))}q${n(-CORNER)} 0 ${n(-CORNER)} ${n(-CORNER)}Z`} />
				<g fill="#fff">{win(0)}</g>
				{eyes > 0 && [-1, 1].map((s) => <g key={s}><circle cx={n(s * EYE.dx)} cy={n(EYE.y)} r={n(EYE.r + line)} /><circle cx={n(s * EYE.dx)} cy={n(EYE.y)} r={n(EYE.r)} fill="#fff" />
					{lids > 0.5 ? <path d={`M${n(s * EYE.dx - 0.1)} ${n(EYE.y)}q${n(0.1)} ${n(0.07)} ${n(0.2)} 0`} fill="none" stroke="#000" strokeWidth={n(line)} strokeLinecap="round" /> : <><circle cx={n(s * EYE.dx + look[0] * EYE.reach)} cy={n(EYE.y + look[1] * EYE.reach)} r={n(EYE.pupil)} /><circle cx={n(s * EYE.dx + look[0] * EYE.reach - 0.024)} cy={n(EYE.y + look[1] * EYE.reach - 0.028)} r={n(0.017)} fill="#fff" /></>}</g>)}
			</>}
		</g>
	);
}
export const Art = ({ children }: { children: React.ReactNode }) => <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>{children}</svg>;
/** Only the Thing, in three passes, laid over whatever is there. `more` is anything else each ink prints, over it, and `under` before it. */
export function Thing({ t, more, under, ...p }: ThingProps & { more?: (ink: 0 | 1 | 2) => React.ReactNode; under?: (ink: 0 | 1 | 2) => React.ReactNode }) {
	const sheet = Math.round(t * 12);
	return <div style={{ position: 'absolute', inset: 0, isolation: 'isolate' }}><svg width={0} height={0} /><div style={{ position: 'absolute', inset: 0, background: STOCK, clipPath: shape(p) }} />{([0, 1, 2] as Ink[]).map((i) => <Pass key={i} ink={INKS[i]} off={misprint(sheet, i, 0.7)} seed={sheet + i * 10}><Art>{under?.(i)}<Inked ink={i} {...p} />{more?.(i)}</Art></Pass>)}</div>;
}
/** The outline of the Thing, filled with paper under the inks, so that nothing behind it shows through. */
const shape = ({ x, y, w, fins = 0 }: Omit<ThingProps, 't'>) => { const e = (s: number) => `M${x + s * EYE.dx * w - (EYE.r + 0.02) * w} ${y + EYE.y * w}a${(EYE.r + 0.02) * w} ${(EYE.r + 0.02) * w} 0 1 1 ${(EYE.r + 0.02) * 2 * w} 0a${(EYE.r + 0.02) * w} ${(EYE.r + 0.02) * w} 0 1 1 ${-(EYE.r + 0.02) * 2 * w} 0Z`; return `path('M${x - 0.515 * w} ${y - 0.315 * w}h${1.03 * w}v${0.63 * w}h${-1.03 * w}Z${e(-1)}${e(1)}${fins > 0 ? [1, -1].map((s) => `M${FIN.map(([a, b]) => `${x + a * s * w} ${y + b * w}`).join('L')}Z`).join('') : ''}')`; };

// ---------------------------------------------------------------- the poster
const BIG = { fontFamily: '"Anton"', whiteSpace: 'pre', letterSpacing: '0.01em' } as const;
const TITLE = { x: 100, y: 634, w: 400, h: 376, size: () => (400 / wide('PRINT', BIG)) * 100 };
const STARS = Array.from({ length: 26 }, (_, i) => ({ x: 70 + 1780 * rand(i), y: 60 + 560 * rand(i + 40), r: 5 + 11 * rand(i + 80) ** 2 })).filter((s) => Math.hypot(s.x - SUN.x, s.y - SUN.y) > SUN.r + 40);
const spark = (x: number, y: number, r: number) => `M${x} ${y - r * 2.2}Q${x} ${y} ${x + r * 2.2} ${y}Q${x} ${y} ${x} ${y + r * 2.2}Q${x} ${y} ${x - r * 2.2} ${y}Q${x} ${y} ${x} ${y - r * 2.2}Z`;
const CRATERS = [[-250, -440, 46, 15], [190, -476, 60, 17], [430, -330, 70, 24], [-460, -290, 52, 20], [40, -400, 34, 10]];
/** One sheet of it. `to` is how far each roller has come, `fall` sends the moon and the sun away as the Thing comes at us. */
function Poster({ inks, sheet, to, p, fall = 0, words = 1, worn = 1 }: { inks: Inks; sheet: number; to?: [number, number][]; p: Omit<ThingProps, 't'> & { squash?: number }; fall?: number; words?: number; worn?: number }) {
	const k = (i: number) => ({ ink: inks[i], off: misprint(sheet + 1, i, [1, 1.4, 0.6][i]), to: to?.[i], seed: sheet + 2 + i * 10, worn });
	const sunR = SUN.r * (1 + 0.9 * fall), moonY = MOON.y + 900 * fall ** 1.5;
	// Two lines in the corner the moon leaves free: the long word above, where there is more room.
	const title = words > 0 && <div style={{ position: 'absolute', left: TITLE.x, top: TITLE.y, fontSize: TITLE.size(), lineHeight: 0.98, color: '#000', ...BIG }}>PRINT<br />IT.</div>;
	const marks = <Art>{[[34, 30], [1886, 30], [34, 1050], [1886, 1050]].map(([x, y], i) => <g key={i} stroke="#000" strokeWidth={2.5} fill="none"><circle cx={x} cy={y} r={11} /><path d={`M${x - 19} ${y}h38M${x} ${y - 19}v38`} /></g>)}</Art>;
	return (
		<Stock w={1920} h={1080} colour={STOCK} seed={1 + (sheet % 5)}>
			<Pass {...k(0)}><Art><circle cx={SUN.x} cy={SUN.y} r={sunR} /><circle cx={MOON.x} cy={moonY} r={MOON.r} /><Inked ink={0} {...p} /></Art>{marks}</Pass>
			<Pass {...k(1)}>
				<Dots w={1920} h={1080} pitch={16} angle={24} tone={(x, y) => { const [px, py] = [x * 1920, y * 1080]; const d = Math.hypot(px - SUN.x, py - SUN.y); return d < sunR ? clamp((py - SUN.y + 150) / 520) * 0.9 : clamp(1.06 - Math.abs(px - 960) / 2100 - y * 0.62) * 0.62; }} />
				<Art><circle cx={MOON.x} cy={moonY} r={MOON.r} fill="#fff" />{CRATERS.map(([x, y, rx, ry], i) => <ellipse key={i} cx={MOON.x + x} cy={moonY + y} rx={rx} ry={ry} transform={`rotate(${x * 0.075} ${MOON.x + x} ${moonY + y})`} />)}{STARS.map((s, i) => <path key={i} d={spark(s.x, s.y, s.r)} fill="#fff" />)}<Inked ink={1} {...p} /></Art>{marks}
			</Pass>
			<Pass {...k(2)}>
				<Art>
					<circle cx={MOON.x} cy={moonY} r={MOON.r} fill="none" stroke="#000" strokeWidth={9} />
					{CRATERS.map(([x, y, rx, ry], i) => <path key={i} d={`M${MOON.x + x - rx} ${moonY + y}a${rx} ${ry} 0 0 1 ${rx * 2} 0`} fill="none" stroke="#000" strokeWidth={6} transform={`rotate(${x * 0.075} ${MOON.x + x} ${moonY + y})`} />)}
					{STARS.filter((_, i) => i % 3 === 0).map((s, i) => <path key={i} d={spark(s.x, s.y, s.r * 0.6)} />)}
					{fall < 0.02 && <g fill="none" stroke="#000" strokeWidth={5} strokeDasharray="4 16" strokeLinecap="round"><ellipse cx={SUN.x} cy={SUN.y} rx={620} ry={150} transform={`rotate(-14 ${SUN.x} ${SUN.y})`} /></g>}
					<Inked ink={2} {...p} />
				</Art>
				{title}{marks}
			</Pass>
		</Stock>
	);
}
export const Ground = ({ t }: { t: number }) => { const sheet = Math.round(t * 12); return <Stock w={1920} h={1080} colour={STOCK} seed={sheet % 5}><Pass ink={INKS[0]} off={misprint(sheet, 0)} seed={sheet}><Art><circle cx={SUN.x} cy={SUN.y} r={SUN.r} /></Art></Pass><Pass ink={INKS[1]} off={misprint(sheet, 1)} seed={sheet + 10}><Dots w={1920} h={1080} pitch={16} angle={24} tone={(x, y) => { const d = Math.hypot(x * 1920 - SUN.x, y * 1080 - SUN.y); return d < SUN.r ? clamp((y * 1080 - SUN.y + 150) / 520) * 0.9 : clamp(1.06 - Math.abs(x - 0.5) * 0.9 - y * 0.62) * 0.62; }} /><Art>{STARS.map((s, i) => <path key={i} d={spark(s.x, s.y, s.r)} fill="#fff" />)}</Art></Pass></Stock>; };

/** The moment each print of the run comes down: twelve a second, and one that stays while it hangs in the air. */
const printAt = (t: number) => (t >= HANG && t < FALL ? HANG : held(t));
/** How the Thing lies on the last sheet, for the next shot, where it comes through it. */
export const LastPrint = () => { const l = leap(END - 0.02); return <Poster inks={INKS} sheet={7} p={{ ...l, bars: bars(END), look: [0, 0.15] }} fall={1} words={0} />; };
export const CRACK = { x: 960, y: 590 };
/** How far each knock from behind has torn the sheet, px: the next shot goes on from the last of them. */
export const TORN = [0, 58, 124];

export default scene({
	sound: () => {
		const prints: number[] = [];
		for (let t = RUN; t < KNOCK[0]; t += 1 / 12) if (!(t > HANG + 0.02 && t < FALL)) prints.push(t);
		return [
			...ROLLS.flatMap((r, i) => [
				...(i ? [strike(r[0], 'steel', { size: 0.42, force: 0.34, ring: 0.2, x: r[2] > 0 ? 0.05 : 0.95 })] : []),
				rub(r[0], r[1], 'cloth', (t) => [rollerX(t, r) / 1920, 0.5], { gain: 1 }), rub(r[0], r[1], 'brush', (t) => [rollerX(t, r) / 1920, 0.5], { gain: 0.3 }),
				tone(r[0], r[1] + 0.06, { level: (t) => 0.4 * Math.sin(clamp((t - r[0]) / (r[1] - r[0])) * Math.PI) ** 0.6, pitch: -12, edge: 0.35, x: (t) => rollerX(t, r) / 1920 }),
				strike(r[1], 'wood', { size: 0.9, force: 0.8, x: r[2] > 0 ? 0.92 : 0.08 }), strike(r[1], 'skin', { size: 0.95, force: 0.65 }),
				// one note; two that clash; three that are a chord
				...[[9], [9, 10], [0, 5, 9, 12, 17, 21]][i].map((n, k) => strike(r[1] + k * 0.018, 'string', { semi: 12 + n, size: 0.6, force: 0.75 - k * 0.05, ring: 1.8, x: 0.4 + 0.04 * k })),
			]),
			// The press is the drum kit: a sheet on every print, the bed of the press on every sixth, a clank between.
			...prints.flatMap((s, i) => [strike(s, 'paper', { size: 0.5, force: 0.4 + 0.2 * Number(i % 3 === 0), x: 0.5 }), ...(i % 6 === 0 ? [strike(s, 'skin', { size: 0.95, force: 0.75 }), strike(s, 'wood', { size: 0.95, force: 0.4 })] : []), ...(i % 6 === 3 ? [strike(s, 'steel', { semi: 33, size: 0.2, force: 0.34, ring: 0.12, x: 0.62 }), strike(s, 'paper', { size: 0.9, force: 0.6 })] : []), ...(i % 3 === 1 ? [strike(s, 'plastic', { size: 0.12, force: 0.2, x: 0.38 })] : [])]),
			// The tune, on wood: every note is a change of inks.
			...WHEN.flatMap((d, i) => { const s = TUNE + d; return [strike(s, 'wood', { semi: 24 + NOTE[i], size: 0.45, force: 0.95, ring: 2.2, x: 0.3 + 0.08 * i }), strike(s + 0.004, 'wood', { semi: 12 + NOTE[i], size: 0.6, force: 0.6, ring: 2, x: 0.3 + 0.08 * i }), strike(s, 'string', { semi: 12 + NOTE[i], size: 0.6, force: 0.42, ring: 1.2, x: 0.5 })]; }),
			// It comes down: a whistle that falls, and the press running away with itself.
			tone(FALL, KNOCK[0], { level: (t) => 0.22 * clamp((t - FALL) * 4) * (1 + 0.5 * (t - FALL)), pitch: (t) => 43 - 26 * ((t - FALL) / (KNOCK[0] - FALL)) ** 1.6, edge: 0.06 }),
			...Array.from({ length: 12 }, (_, i) => FALL + 1.6 * (1 - (1 - i / 12) ** 1.7)).map((s, i) => strike(s, 'skin', { size: 0.9 - i * 0.03, force: 0.4 + 0.035 * i })),
			...KNOCK.flatMap((s, i) => [strike(s, 'paper', { size: 1, force: 1 }), strike(s, 'skin', { size: 1, force: 0.9 + 0.1 * i }), strike(s + 0.02, 'paper', { size: 0.3, force: 0.6, x: 0.4 }), strike(s + 0.05, 'paper', { size: 0.15, force: 0.4, x: 0.6 })]),
		];
	},
	music: () => ({ chords: [[0, [5, 9, 12]], [ROLLS[2][1], [-7, 5, 9, 12, 17]], [RUN, [-5, 2, 7, 11, 14]], [TUNE, [0, 7, 12, 16, 19]], [FALL, [-5, 2, 7, 11]]], energy: [[0, 0]], hush: [[HANG + 0.22, FALL]], fader: [[0, 1.2], [RUN, 1.5]] }),
	draw: ({ t, now }) => {
		const rolling = now < RUN;
		const k = printAt(now), sheet = Math.max(0, Math.round((k - RUN) * 12) + 1);
		const l = leap(k);
		const note = WHEN.findLastIndex((d) => k >= TUNE + d - 0.01);
		const inks = k >= TUNE && k < FALL ? SETS[ORDER[Math.max(0, note)]] : INKS;
		const last = ROLLS.findLast((r) => t > r[1]);
		const bump = last ? 10 * last[2] * Math.exp(-(t - last[1]) * 16) * Math.cos((t - last[1]) * 60) : 0;
		const slap = rolling || (now >= HANG && now < FALL) ? 1 : clamp((t - held(now)) / 0.05);
		const look: [number, number] = k < RUN ? [0, 0.1] : k < TUNE ? [0, -0.9] : k < FALL ? [0, 0.1] : [0, 0.15];
		const p = { x: l.x, y: l.y, w: l.w, turn: l.turn, squash: l.squash, lids: l.lids, bars: bars(k), look };
		const hits = KNOCK.filter((at) => now >= at).length;
		const poster = <Poster inks={inks} sheet={sheet} p={p} fall={ease.exit(clamp((k - FALL) / (KNOCK[0] - FALL)))} words={k < FALL + 0.5 ? 1 : 0} />;
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#CFC7B6', overflow: 'hidden', transform: `translateX(${bump.toFixed(2)}px)` }}>
				{rolling ? <>
					{t < ROLLS[0][1] && <Patch t={SEWN} />}
					<div style={{ position: 'absolute', inset: 0, clipPath: t < ROLLS[0][1] ? `inset(0 ${Math.max(0, 1920 - rollerX(t, ROLLS[0])).toFixed(1)}px 0 0)` : undefined }}>
						<Poster inks={INKS} sheet={0} p={p} to={ROLLS.map((r): [number, number] => { const x = clamp(rollerX(t, r) / 1920); return t < r[0] ? [0, 0] : r[2] > 0 ? [0, x] : [x, 1]; })} />
					</div>
					{ROLLS.map((r, i) => t >= r[0] && t < r[1] && <Roller key={i} x={rollerX(t, r)} h={1080} ink={INKS[i]} r={i ? 105 : 130} />)}
				</> : (
					<div style={{ position: 'absolute', inset: 0, transform: `translate(${((rand(sheet) - 0.5) * 12).toFixed(1)}px, ${((rand(sheet + 9) - 0.5) * 8 - (1 - slap) * 40).toFixed(1)}px) rotate(${((rand(sheet + 4) - 0.5) * 0.5).toFixed(3)}deg) scale(${(1.012 + 0.03 * (1 - slap)).toFixed(4)})` }}>
						{hits ? <><div style={{ position: 'absolute', left: CRACK.x - 320, top: CRACK.y - 320, width: 640, height: 640, background: '#0B0E16' }} /><Torn w={1920} h={1080} x={CRACK.x} y={CRACK.y} open={TORN[hits]} seed={3}>{poster}</Torn></> : poster}
					</div>
				)}
				{(rolling ? t > ROLLS[2][0] + 0.35 : k < FALL + 0.5) && <Said text="PRINT IT." x={TITLE.x} y={TITLE.y} w={TITLE.w} h={TITLE.h} size={180} />}
			</div>
		);
	},
});
void flow; void blink;
