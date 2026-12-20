// "Nothing much. A mistake? A picture. Twelve a second: it moves." Three inks make a diver, one roller at a time, and each ink is a note:
// one alone, two that clash, and a third that makes a chord of them. Then the press runs, and every print is the next drawing of the dive.
// The name comes into register as its chord comes into tune.
import { air, between, bones, clamp, Dots, ease, lerp, misprint, Pass, rand, Roller, rub, scene, STAND, Stock, strike, stroke, taper, tone, wide, type P2, type Pose } from 'mgs';

type Inks = [string, string, string];
const SETS: Inks[] = [['#FFC400', '#FF4B70', '#1A37B4'], ['#FF8FB6', '#FF6A1A', '#251C73'], ['#86C5F4', '#FF5A86', '#2A1C6E']];
const DARK = '#22242A';
const PIC = { x: 60, y: 54, w: 1800, h: 816 }, SEA = 735, SUN = { x: 1010, y: 372, r: 282 };
const H = 395; // the diver

// ---------------------------------------------------------------- when
/** Each roller: when it starts, when it is across, and which way it goes. */
const ROLLS: [number, number, 1 | -1][] = [[-0.42, 0.98, 1], [2.1, 2.88, -1], [4.05, 4.83, 1]];
const SAYS: [string, number][] = [['NOTHING MUCH.', 1.14], ['A MISTAKE?', 3.04], ['A PICTURE.', 4.99]];
const RUN = 6.35, LEAP = 6, TOP = 13, IN = 25, LAST = 34;
/** When each print of the run comes down: by hand at first, then twelve a second, with a held breath at the top of the dive. */
const AT = [RUN];
for (let n = 0; n < LAST; n++) AT.push(AT[n] + (n === TOP ? 0.64 : Math.max(1 / 12, 0.42 * 0.76 ** n)));
const NAME = AT[LAST], TUNE = [0, 0.17, 0.34, 0.5, 0.66], MISS = [96, 46, 19, 6, 0];
const rollerX = (t: number, [a, b, way]: (typeof ROLLS)[number]) => { const p = stroke((t - a) / (b - a)); return way > 0 ? lerp(-150, 2080, p) : lerp(2080, -150, p); };

// ---------------------------------------------------------------- the dive, drawing by drawing
const of = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });
const READY = of({ lean: -3, handL: [0.06, 0.985], handR: [0.1, 0.98], elbow: -1, footL: [-0.02, 0.02], footR: [0.02, 0.02], hip: [0, 0.415] });
const DIP = of({ hip: [-0.07, 0.27], lean: 34, round: 0.2, handL: [-0.3, 0.44], handR: [-0.27, 0.4], footL: [-0.02, 0], footR: [0.02, 0], nod: -18, elbow: -1 });
const SWAN = of({ lean: -13, round: -0.7, handL: [-0.27, 0.86], handR: [0.2, 0.93], nod: -34, footL: [-0.05, 0.01], footR: [-0.01, 0.0], elbow: -1 });
const TUCK = of({ hip: [0, 0.36], lean: 52, round: 1.2, handL: [0.24, 0.36], handR: [0.27, 0.33], footL: [0.06, 0.2], footR: [0.09, 0.2], nod: 42 });
const ARROW = of({ lean: 1, handL: [0.0, 0.99], handR: [0.04, 0.99], nod: 4, elbow: -1, footL: [-0.012, 0.0], footR: [0.012, 0.0] });
const POSES: [number, Pose][] = [[0, READY], [3.4, DIP], [4, DIP], [LEAP, READY], [10, SWAN], [TOP, SWAN], [15.5, TUCK], [20, TUCK], [22.5, ARROW], [IN + 3, ARROW]];
const along = <T,>(n: number, keys: [number, T][], mix: (a: T, b: T, p: number) => T): T => { const i = keys.findLastIndex((k) => n >= k[0]); if (i < 0) return keys[0][1]; if (i === keys.length - 1) return keys[i][1]; const p = (n - keys[i][0]) / (keys[i + 1][0] - keys[i][0]); return mix(keys[i][1], keys[i + 1][1], p * p * (3 - 2 * p)); };
/** How far the board's tip is bent down, px: pressed, then let go, then ringing. */
const bend = (n: number) => (n < LEAP - 1 ? 40 * Math.sin(clamp(n / 3.6) * Math.PI * 0.5) ** 2 : 34 * Math.cos((n - LEAP + 1) * 2.1) * Math.exp(-(n - LEAP + 1) * 0.28));
const BOARD = 486, TIP = 188;
function dive(n: number) {
	const pose = along(n, POSES, between);
	const G = 3.8;
	const hipX = n < LEAP ? 600 + pose.hip[0] * H : 600 + (n - LEAP) * 42;
	const ground = BOARD - 10 + bend(n) * 0.92;
	const hipY = n < LEAP ? ground - pose.hip[1] * H : TIP + G * (n - TOP) ** 2;
	const spin = along(n, [[LEAP, 0], [TOP, 88], [15, 130], [21, 478], [IN, 540]] as [number, number][], lerp);
	return { pose, x: hipX, y: hipY, spin: n < LEAP ? 0 : spin, air: n >= LEAP };
}

// ---------------------------------------------------------------- what each ink prints
function Body({ d, part }: { d: ReturnType<typeof dive>; part: 'skin' | 'suit' }) {
	const b = bones(d.pose);
	const q = ([a, c]: P2): P2 => [(a - b.hip[0]) * H, -(c - b.hip[1]) * H];
	const on = (a: P2, c: P2, p: number): P2 => [lerp(a[0], c[0], p), lerp(a[1], c[1], p)];
	const limb = (l: [P2, P2, P2], r: [number, number, number]) => taper(q(l[0]), q(l[1]), r[0], r[1]) + taper(q(l[1]), q(l[2]), r[1], r[2]);
	const toe = (l: [P2, P2, P2]) => { const k = d.air ? on(l[1], l[2], 1.24) : ([l[2][0] + 0.075, l[2][1] - 0.006] as P2); return taper(q(l[2]), q(k), 9.5, 5); };
	const head = q(on(b.chest, b.head, 0.86));
	const path = part === 'skin' ? limb(b.legL, [23, 15, 9.5]) + limb(b.legR, [23, 15, 9.5]) + toe(b.legL) + toe(b.legR) + limb(b.armL, [13.5, 10, 6.5]) + limb(b.armR, [13.5, 10, 6.5]) + taper(q(b.chest), q(b.hip), 26, 22) + taper(q(b.chest), head, 11, 11) : '';
	const suit = taper(q(on(b.chest, b.hip, 0.12)), q(b.hip), 27, 24) + taper(q(b.hip), q(on(b.hip, b.legL[1], 0.3)), 24, 21) + taper(q(b.hip), q(on(b.hip, b.legR[1], 0.3)), 24, 21);
	const turn = (b.turn * 180) / Math.PI;
	const [s0, s1] = [q(on(b.chest, b.hip, 0.5)), q(on(b.chest, b.hip, 0.64))];
	const across = (p: P2, k: number) => { const a = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]) + Math.PI / 2; return `${p[0] + Math.cos(a) * k} ${p[1] + Math.sin(a) * k}`; };
	return (
		<g transform={`translate(${d.x} ${d.y}) rotate(${d.spin})`}>
			<path d={path} />
			{part === 'skin' && <ellipse cx={head[0]} cy={head[1]} rx={27} ry={32} transform={`rotate(${turn} ${head[0]} ${head[1]})`} />}
			<g fill={part === 'skin' ? '#fff' : '#000'}><path d={suit} /><path transform={`rotate(${turn} ${head[0]} ${head[1]})`} d={`M${head[0] - 29} ${head[1] + 9}C${head[0] - 34} ${head[1] - 50} ${head[0] + 34} ${head[1] - 50} ${head[0] + 29} ${head[1] - 7}Z`} /></g>
			<path d={`M${across(s0, -34)}L${across(s0, 34)}M${across(s1, -34)}L${across(s1, 34)}`} stroke="#fff" strokeWidth={7} />
		</g>
	);
}
const wave = (y: number, amp: number, long: number, ph: number) => `M40 ${y}${Array.from({ length: 49 }, (_, i) => { const x = 40 + i * 38.4; return `L${x.toFixed(0)} ${(y + amp * Math.sin(x / long + ph) + amp * 0.4 * Math.sin(x / (long * 0.43) - ph * 1.3)).toFixed(1)}`; }).join('')}`;
const CLOUDS = ['M170 250c10-38 62-44 82-18 26-22 78-8 78 28 34 0 40 40 6 44H168c-34-2-32-48 2-54Z', 'M1478 190c12-46 78-52 100-20 34-24 92-6 92 34 42 2 46 48 8 52H1474c-42-4-38-60 4-66Z'];
const glints = (n: number) => Array.from({ length: 6 }, (_, i) => { const w = 250 - i * 30 + 60 * Math.sin(n * 0.9 + i * 2.1); return { x: SUN.x - w / 2 + 16 * Math.sin(n * 0.7 + i), y: SEA + 16 + i * 21, w, h: 8 + i * 0.8 }; });
const splash = (n: number) => (n < IN ? [] : Array.from({ length: 30 }, (_, i) => { const a = ((-168 + (i / 29) * 156) * Math.PI) / 180; const v = 30 + 34 * rand(i + 3); const s = n - IN + 0.8; return { x: 1400 + Math.cos(a) * v * s * 1.15, y: SEA - 8 + Math.sin(a) * v * s * 1.35 + 3.3 * s * s, r: (7 + 15 * rand(i)) * clamp(1.25 - s / 13) }; }).filter((d) => d.y < SEA + 6 && d.r > 1));

function Print({ inks, sheet, n, to, name, miss = 0, worn = 1 }: { inks: Inks; sheet: number; n: number; to?: [number, number][]; name?: boolean; miss?: number; worn?: number }) {
	const d = dive(n);
	const art = (c: React.ReactNode, clip = true) => <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}><clipPath id="pic"><rect {...{ x: PIC.x, y: PIC.y, width: PIC.w, height: PIC.h }} /></clipPath><clipPath id="sky"><rect x={0} y={0} width={1920} height={SEA - 2} /></clipPath><g clipPath={clip ? 'url(#pic)' : undefined}>{c}</g></svg>;
	const marks = art([[30, 27], [1890, 27], [30, 1053], [1890, 1053]].map(([x, y], i) => <g key={i} stroke="#000" strokeWidth={2.5} fill="none"><circle cx={x} cy={y} r={11} /><path d={`M${x - 19} ${y}h38M${x} ${y - 19}v38`} /></g>), false);
	const here = n < IN + 2 && !name;
	const letters = <div data-scenery="" style={{ position: 'absolute', left: 0, right: 0, top: 312, textAlign: 'center', fontFamily: '"Anton"', fontSize: (1690 / wide('CHUMPS MOTION', { fontFamily: '"Anton"' })) * 100, lineHeight: 1.1, color: '#000', whiteSpace: 'pre' }}>CHUMPS MOTION</div>;
	const drops = splash(n);
	/** Patches down the margin, one more ink in each: what has been printed so far. */
	const patch = (k: number) => !name && sheet === 0 && art(SAYS.map((_, i) => i >= k && <circle key={i} cx={104 + i * 606 + [0, 17, 8.5][k]} cy={968 + [0, 0, -15][k]} r={25} />), false);
	const off = (k: number): [number, number, number] => { const m = misprint(sheet + 1, k, name ? 0.5 : [1, 1.5, 0.6][k]); return name ? [m[0] + miss * [-1, 0.85, 0.06][k], m[1] + miss * [-0.42, 0.5, 0][k], m[2] + miss * [-0.012, 0.016, 0][k]] : m; };
	return (
		<Stock w={1920} h={1080} seed={1 + (sheet % 5)}>
			<Pass ink={inks[0]} off={off(0)} to={to?.[0]} seed={sheet + 2} worn={worn}>
				{art(<><circle cx={SUN.x} cy={SUN.y} r={SUN.r} /><rect x={60} y={SEA} width={1800} height={200} fill="#fff" />{glints(n).map((g, i) => <rect key={i} x={g.x - 5} y={g.y - 4} width={g.w + 10} height={g.h + 8} rx={6} />)}{!name && <path d={`M60 ${BOARD - 12}L640 ${BOARD - 12 + bend(n)}v12L60 ${BOARD}Z`} />}{here && <g clipPath="url(#sky)"><Body d={d} part="skin" /></g>}</>)}
				{name && letters}{patch(0)}{marks}
			</Pass>
			<Pass ink={inks[1]} off={off(1)} to={to?.[1]} seed={sheet + 12} worn={worn}>
				<div style={{ position: 'absolute', left: PIC.x, top: PIC.y, width: PIC.w, height: PIC.h, overflow: 'hidden' }}>
					<Dots w={PIC.w} h={SEA - PIC.y} pitch={15} angle={22} tone={(x, y) => { const [px, py] = [PIC.x + x * PIC.w, PIC.y + y * (SEA - PIC.y)]; const low = clamp((y - 0.3) / 0.7) ** 1.5; return Math.hypot(px - SUN.x, py - SUN.y) < SUN.r ? clamp((py - SUN.y + 120) / 420) * 0.95 : low * 0.5; }} />
				</div>
				{art(<>{CLOUDS.map((c, i) => <path key={i} d={c} transform={`translate(${n * (i ? -3 : 2.4)} 0)`} />)}{!name && <path d={`M60 ${BOARD}L640 ${BOARD + bend(n)}v13L60 ${BOARD + 18}Z`} />}{here && <g clipPath="url(#sky)"><Body d={d} part="skin" /></g>}{drops.map((p, i) => i % 3 === 0 && <circle key={i} cx={p.x + 8} cy={p.y} r={p.r} />)}</>)}
				{name && letters}{patch(1)}{marks}
			</Pass>
			<Pass ink={inks[2]} off={off(2)} to={to?.[2]} seed={sheet + 22} worn={worn}>
				{art(<>
					<path d={`${wave(SEA, 5, 62, n * 0.5)}V900H40Z`} />
					{glints(n).map((g, i) => <rect key={i} x={g.x} y={g.y} width={g.w} height={g.h} rx={5} fill="#fff" />)}
					{[[772, 4, 48], [806, 6, 66], [842, 8, 88]].map(([y, a, l], i) => <path key={i} d={wave(y, a, l, n * (0.6 + i * 0.12) + i * 2)} fill="none" stroke="#fff" strokeWidth={4 + i} strokeDasharray={`${150 + i * 40} ${90 + i * 50} ${60} ${120 + i * 30}`} strokeDashoffset={i * 170 + n * 5} strokeLinecap="round" />)}
					{n >= IN && [0, 1, 2].map((i) => { const s = n - IN - i * 1.7; return s > 0 && <ellipse key={i} cx={1400} cy={SEA + 26} rx={s * 34} ry={s * 7.5} fill="none" stroke="#fff" strokeWidth={Math.max(1, 8 - s * 0.6)} />; })}
					{!name && <><path d={`M60 ${BOARD + 8}L640 ${BOARD + 1 + bend(n)}v9L60 ${BOARD + 24}Z`} /><path d={`M118 ${BOARD + 18}V${SEA + 4}M238 ${BOARD + 14}V${SEA + 4}M118 ${BOARD + 96}h120M118 ${BOARD + 176}h120M118 ${BOARD + 18}V352h-70M238 ${BOARD}V392H118`} fill="none" stroke="#000" strokeWidth={11} strokeLinejoin="round" /></>}
					{[[420, 150, 1], [486, 186, 0.7], [1420, 330, 0.8]].map(([x, y, k], i) => { const f = 10 * Math.sin(n * 1.1 + i * 2); return <path key={i} d={`M${x + n * 4 - 34 * k} ${y - f * k}q${17 * k} ${-12 * k} ${34 * k} ${(10 + f) * k}q${17 * k} ${(-22 - f) * k} ${34 * k} ${(-10 - f) * k}`} fill="none" stroke="#000" strokeWidth={7 * k} strokeLinecap="round" strokeLinejoin="round" />; })}
					{here && <g clipPath="url(#sky)"><Body d={d} part="suit" /></g>}
					{drops.map((p, i) => i % 3 !== 0 && <circle key={i} cx={p.x} cy={p.y} r={p.r} />)}
					<rect x={PIC.x + 3} y={PIC.y + 3} width={PIC.w - 6} height={PIC.h - 6} fill="none" stroke="#000" strokeWidth={7} />
				</>)}
				{name && letters}{patch(2)}{marks}
			</Pass>
		</Stock>
	);
}
const line = { fontFamily: '"Anton"', fontSize: 80, lineHeight: 1, color: DARK, whiteSpace: 'pre', letterSpacing: '0.012em' } as const;

export default scene({
	sound: ({ len }) => {
		const chord = (at: number, semis: number[], force: number, off = 0, ring = 1.8) => semis.map((n, i) => strike(at + i * 0.022, 'string', { semi: n + (i % 2 ? off : -off * 0.7), size: 0.85 - n / 70, force: force * (1 - i * 0.05), ring, x: 0.35 + i * 0.05 }));
		const ladder = [0, 4, 7, 11, 12, 16, 19, 23, 24, 28, 31, 35, 36, 40];
		const height = (n: number) => clamp((SEA - dive(n).y) / (SEA - TIP));
		return [
			...ROLLS.flatMap((r, i) => [
				...(r[0] > 0 ? [strike(r[0], 'steel', { size: 0.42, force: 0.3, ring: 0.2, x: r[2] > 0 ? 0.05 : 0.95 })] : []),
				rub(Math.max(0, r[0]), r[1], 'cloth', (t) => [rollerX(t, r) / 1920, 0.5], { gain: 0.85 }), rub(Math.max(0, r[0]), r[1], 'brush', (t) => [rollerX(t, r) / 1920, 0.5], { gain: 0.25 }),
				tone(Math.max(0, r[0]), r[1] + 0.1, { level: (t) => 0.3 * Math.sin(clamp((t - r[0]) / (r[1] - r[0])) * Math.PI) ** 0.7, pitch: 0, edge: 0.35 }),
				strike(r[1], 'wood', { size: 0.85, force: 0.7, x: r[2] > 0 ? 0.92 : 0.08 }), strike(r[1], 'skin', { size: 0.9, force: 0.5 }),
				...chord(r[1], [[23], [23, 24], [0, 12, 16, 19, 23, 24, 28]][i], 0.75),
			]),
			...SAYS.flatMap(([, at]) => [strike(at, 'skin', { size: 0.5, force: 0.6 }), strike(at, 'wood', { size: 0.55, force: 0.5 }), strike(at + 0.012, 'paper', { size: 0.3, force: 0.5 })]),
			// The run: a slap of paper for each print, and a note as high as the diver is.
			...AT.slice(0, LAST).flatMap((at, n) => [
				strike(at, 'paper', { size: 0.5, force: n < 6 ? 0.7 : 0.45, x: 0.5 }), strike(at + 0.006, 'steel', { size: 0.2, force: 0.2, ring: 0.12, x: 0.6 }),
				...(n < 7 || n % 2 === 0 ? [strike(at, 'skin', { size: 0.9, force: n < 6 ? 0.55 : 0.32 })] : []),
				...(n <= IN ? [strike(at, 'string', { semi: ladder[Math.round(height(n) * (ladder.length - 1))], size: 0.6, force: n === TOP ? 0.75 : 0.5, ring: n === TOP ? 2.4 : 0.8, x: 0.3 + 0.02 * n })] : []),
			]),
			...[0, 1, 2, 3, 4].map((i) => strike(AT[LEAP] + i * 0.075, 'wood', { size: 0.6, force: 0.5 * 0.62 ** i, ring: 0.6, x: 0.3 })), // the board rings
			air(AT[TOP + 1], AT[IN], (t) => { const n = along(t, AT.map((a, i) => [a, i] as [number, number]), lerp); const d = dive(n); return [d.x / 1920, d.y / 1920]; }, { size: 0.3, gain: 1.6 }),
			strike(AT[IN], 'skin', { size: 1, force: 1, x: 0.7 }), strike(AT[IN], 'paper', { size: 1, force: 1, x: 0.7 }), rub(AT[IN], AT[IN] + 0.95, 'brush', (t) => 1.9 * (1 - Math.exp(-(t - AT[IN]) * 4.2)), { gain: 1.3, x: 0.7 }),
			...Array.from({ length: 9 }, (_, i) => strike(AT[IN] + 0.16 + i * 0.075 + 0.04 * rand(i), 'bubble', { tone: Math.floor(rand(i + 2) * 6), size: 0.25 + 0.3 * rand(i + 7), force: 0.34 * (1 - i * 0.07), x: 0.6 + 0.2 * rand(i + 1) })),
			// Out of register, out of tune; then in.
			...TUNE.flatMap((d, k) => [strike(NAME + d, 'skin', { size: 0.95, force: 0.6 + 0.08 * k }), strike(NAME + d, 'paper', { size: 0.6, force: 0.5 }), strike(NAME + d, 'wood', { size: 0.8, force: 0.4 }), ...chord(NAME + d, k === 4 ? [0, 7, 12, 16, 19, 23, 28, 31] : [12, 16, 19, 23], k === 4 ? 0.85 : 0.5, [0.85, 0.48, 0.2, 0.07, 0][k], k === 4 ? 2.6 : 0.5)]),
		].filter((h) => h.at < len);
	},
	music: () => ({ chords: [[0, [0, 7, 11]], [ROLLS[2][1], [0, 4, 7, 11, 16]]], energy: [[0, 0]], final: NAME + TUNE[4] }),
	draw: ({ t, now }) => {
		const run = AT.findLastIndex((a) => now >= a);
		const on = now >= NAME ? TUNE.findLastIndex((d) => now >= NAME + d - 1e-6) : -1;
		const still = now < RUN;
		const n = Math.max(0, run);
		const inks = SETS[n >= TOP && n < TOP + 5 ? 1 : n >= TOP + 5 && n < IN ? 2 : 0];
		const slap = still ? 1 : clamp((t - AT[n]) / 0.07);
		const idle = on === 4 ? Math.floor((now - NAME - TUNE[4]) * 3) : 0; // the press turns over: the last sheet is printed again and again
		const bump = ROLLS.reduce((s, r) => s + (t > r[1] ? 9 * r[2] * Math.exp(-(t - r[1]) * 16) * Math.cos((t - r[1]) * 60) : 0), 0);
		return (
			<div style={{ position: 'absolute', inset: 0, background: '#DAD2C2', overflow: 'hidden', transform: `translateX(${bump.toFixed(2)}px)` }}>
				{still ? <>
					<Print inks={SETS[0]} sheet={0} n={0} to={ROLLS.map((r) => { const x = clamp(rollerX(t, r) / 1920); return t < r[0] ? [0, 0] : r[2] > 0 ? [0, x] : [x, 1]; })} />
					{SAYS.map(([s, at], i) => t >= at && <div key={s} data-text={s} data-size={80} style={{ position: 'absolute', left: 168 + i * 606, top: 924, ...line, transform: `scale(${1 + 0.22 * (1 - clamp((t - at) / 0.07))}) rotate(${[-0.8, 0.9, -0.5][i]}deg)`, transformOrigin: '0 60%' }}>{s}</div>)}
					{ROLLS.map((r, i) => t > r[0] && t < r[1] && <Roller key={i} x={rollerX(t, r)} h={1080} ink={SETS[0][i]} />)}
				</> : <>
					<Stock w={1920} h={1080} seed={3} />
					<div style={{ position: 'absolute', inset: 0, transform: `translate(${(rand(n) - 0.5) * 12}px, ${(rand(n + 9) - 0.5) * 8 - (1 - slap) * 46}px) rotate(${((rand(n + 4) - 0.5) * 0.5).toFixed(3)}deg) scale(${1 + 0.035 * (1 - slap)})`, boxShadow: `0 ${6 + 40 * (1 - slap)}px ${16 + 50 * (1 - slap)}px rgb(0 0 0 / .4)` }}>
						{on >= 0 ? <Print inks={SETS[0]} sheet={60 + on + idle} n={LAST + on + idle} name miss={MISS[on]} /> : <Print inks={inks} sheet={n + 1} n={n} />}
						{on < 0 && n >= 4 && <div data-text="TWELVE A SECOND: IT MOVES." data-size={80} style={{ position: 'absolute', left: 88, top: 924, ...line }}>TWELVE A SECOND: IT MOVES.</div>}
						{on < 0 && <div data-scenery="" style={{ position: 'absolute', right: 92, top: 946, fontFamily: '"JetBrains Mono"', fontWeight: 600, fontSize: 46, color: DARK }}>No. {String(Math.max(0, AT.findLastIndex((a) => now >= a)) + 1).padStart(2, '0')}</div>}
					</div>
					{on >= 0 && <div data-text="CHUMPS MOTION" data-size={300} style={{ position: 'absolute', left: 115, width: 1690, top: 330, height: 290, fontFamily: '"Anton"', color: 'transparent' }} />}
				</>}
			</div>
		);
	},
});
void ease;
