// "Give it legs." One drawing after another, twelve a second: a stick figure carries in the thing it made, nobody looks, so it draws
// legs on it. Black ink on paper, and one red, kept for the thing.
import { act, air, between, box, circle, clamp, curve, ease, Figure, flow, footfalls, handAt, held, Hatch, lerp, penAlong, POSES, prog, rand, reach, rub, scene, Sketch, STAND, step, strike, Stroke, stroke, Wash, Write, writtenBy, type P2, type Pose, type Writing } from 'mgs';

const INK = '#17161A', RED = '#E2452F', PAPER = '#FBFAF5';
const GROUND = 868, H = 410;
const THING = { w: 480, h: 336 };
/** When things happen. */
const DOWN = 2.55, PROUD = 2.95, ROLL = 4.35, SAD = 6.05, THINK = 7.0, IDEA = 8.0, LEG1 = 8.75, LEG2 = 9.65, UP = 10.5, GO = 11.15, STOP = 14.35;
const SAY: (Writing & { out: number; y?: number })[] = [
	{ text: 'We made a thing.', at: 3.15, cps: 17, out: 4.9 },
	{ text: 'Nobody looked.', at: 5.0, cps: 17, out: 7.1 },
	{ text: 'So we gave it legs.', at: 9.0, cps: 17, out: 11.5 },
];

// ---------------------------------------------------------------- the walk in, and the chase
const inPhase = (t: number) => t * 2.75;
const inX = (t: number) => 20 + inPhase(Math.min(t, DOWN - 0.1)) * 0.24 * H; // one stride a step, or the feet slide
const SET = inX(DOWN) + 0.62 * H; // where the thing is put down
const chase = (t: number) => Math.max(0, t - GO);
/** The thing's steps after it goes: two tries, then a run. */
const runPhase = (t: number) => { const c = Math.min(t, STOP) - GO; return c <= 0 ? 0 : c < 0.9 ? c * 2.2 : 1.98 + (c - 0.9) * 5.4; };
const PACE = [90, 206];
const runX = (t: number) => { const p = runPhase(t); return SET + (p < 2 ? p * PACE[0] : 2 * PACE[0] + (p - 2) * PACE[1]); };
const afterX = (t: number) => { const c = clamp((t - GO - 0.95) / (STOP - GO - 0.95 + 0.35)); return lerp(SET - THING.w / 2 - 150, runX(STOP) - 480, c ** 1.12); };
const afterPhase = (t: number) => (afterX(t) - afterX(GO)) / (0.44 * H);
const CROWD = [2440, 2650, 2830, 3010].map((x, i) => ({ x, h: [290, 336, 272, 314][i], hair: (['bob', 'cap', 'bun', 'curls'] as const)[i] }));
const cam = (t: number) => flow(t, [[0, 0], [GO + 0.5, 0], [GO + 1.6, 620], [STOP - 0.5, runX(STOP) - 1230], [STOP + 0.5, runX(STOP) - 1190]]);

/** The thing: a window with a little of everything in it. Its feet are placed like a figure's. */
function Thing({ t, x, y, tilt = 0, legs = [0, 0], feet, lift = 0, awake = 0 }: { t: number; x: number; y: number; tilt?: number; legs?: [number, number]; feet?: [P2, P2]; lift?: number; awake?: number }) {
	const { w, h } = THING;
	const by = y - lift;
	const ink = { t, width: 8, color: INK };
	const root = (i: 0 | 1): P2 => [x + (i ? 0.24 : -0.24) * w, by - 4];
	const leg = (i: 0 | 1) => {
		const a = root(i);
		const f: P2 = feet ? feet[i] : [a[0], y];
		const len = 62;
		const d = Math.min(len * 1.99, Math.hypot(f[0] - a[0], f[1] - a[1]));
		const k = Math.sqrt(Math.max(0, len * len - (d / 2) ** 2));
		const m: P2 = [(a[0] + f[0]) / 2 + k * 0.95, (a[1] + f[1]) / 2];
		return <g key={i}><Stroke {...ink} width={10} seed={70 + i} pts={[a, m, f]} drawn={legs[i] * 1.25} />{legs[i] > 0.8 && <Stroke {...ink} width={12} seed={74 + i} pts={[[f[0] - 4, f[1] - 2], [f[0] + 26, f[1] - 3]]} drawn={(legs[i] - 0.8) * 5} />}</g>;
	};
	const rect = `M${x - w / 2} ${by - h}h${w}v${h}h${-w}Z`;
	return (
		<g>
			{leg(0)}{leg(1)}
			<g transform={`rotate(${tilt} ${x - w / 2} ${by})`}>
				<path d={rect} fill={PAPER} />
				<Wash t={t} d={`M${x - w / 2 + 8} ${by - h + 6}h${w - 16}v46h${-(w - 16)}Z`} color={RED} off={4} />
				{box(x - w / 2, by - h, w, h).map((p, i) => <Stroke key={i} {...ink} seed={80 + i} pts={p} />)}
				<Stroke {...ink} width={6} seed={85} pts={[[x - w / 2, by - h + 56], [x + w / 2, by - h + 55]]} />
				{[0, 1].map((i) => <Stroke key={i} {...ink} width={5} seed={86 + i} pts={circle(x - w / 2 + 28 + i * 28, by - h + 29, 8)} />)}
				{[0.4, 0.62, 0.5, 0.86, 0.72].map((v, i) => <Hatch key={i} t={t} d={`M${x - w / 2 + 40 + i * 42} ${by - 34}v${-v * 140}h24v${v * 140}Z`} gap={9} width={4.5} color={i === 3 ? RED : INK} seed={90 + i} />)}
				{awake > 0.5
					? [0, 1].map((i) => <ellipse key={i} cx={x + 104 + i * 46} cy={by - 118} rx={9} ry={t % 2.4 < 0.09 ? 2 : 14} fill={INK} />)
					: [0, 1, 2].map((i) => <Stroke key={i} {...ink} width={5} seed={96 + i} pts={[[x + 62, by - 150 + i * 40], [x + [178, 150, 168][i], by - 151 + i * 40]]} />)}
				{awake > 0.5 && <Stroke {...ink} width={6} seed={99} pts={[[x + 108, by - 84], [x + 127, by - 72], [x + 148, by - 85]]} />}
			</g>
		</g>
	);
}

/** What everyone does, drawing by drawing. */
function stage(t: number) {
	const carry: Partial<Pose> = { handL: [0.2, 0.36], handR: [0.23, 0.62], lean: -9, nod: -2, elbow: 1 };
	const walk = { ...step(inPhase(t)), ...carry };
	const l1 = stroke((t - LEG1) / 0.62), l2 = stroke((t - LEG2) / 0.62);
	const rise = (p: number) => 104 * ease.move(clamp(p));
	const stand = { left: rise((t - LEG1 - 0.1) / 0.6), right: rise((t - LEG2 - 0.1) / 0.6) };
	const settled = t >= UP;
	const bob = t < GO ? (settled ? 10 * Math.sin((t - UP) * 13) * Math.exp(-(t - UP) * 5) - 22 * Math.sin(clamp((t - GO + 0.32) / 0.32) * Math.PI) : 0) : 0;
	const lift = settled ? 104 + bob : stand.left;
	const tilt = settled ? 0 : (-Math.atan2(stand.right - stand.left, THING.w) * 180) / Math.PI;
	return { walk, l1, l2, lift, tilt };
}

export default scene({
	sound: () => {
		const steps = footfalls(0, DOWN - 0.1, inPhase);
		const runs = footfalls(GO, STOP, runPhase);
		const after = footfalls(GO + 0.9, STOP, afterPhase);
		const bass = [-12, -5], tune = [12, 16, 19, 21, 24, 21, 19, 16];
		return [
			rub(0.05, 1.5, 'marker', (t) => 1.1 * ease.camera(clamp((t - 0.05) / 1.45)), { gain: 0.5, x: 0.4 }), // the ground is drawn
			// It walks on two plucked strings, left foot, right foot.
			...steps.map((at, i) => strike(at, 'string', { semi: 12 + bass[i % 2], size: 0.8, force: 0.62, x: 0.1 + at * 0.12 })),
			...steps.map((at, i) => strike(at, 'skin', { size: 0.75, force: 0.22, x: 0.1 + at * 0.12, gain: i % 2 ? 0.7 : 1 })),
			...steps.filter((_, i) => i % 2).map((at, i) => strike(at + 0.21, 'string', { semi: [28, 31, 28][i % 3], size: 0.45, force: 0.34, x: 0.3 })),
			// Put down: wood on the floor, and the air out from under it.
			strike(DOWN, 'wood', { size: 0.95, force: 0.8, x: 0.5 }), strike(DOWN, 'paper', { size: 0.8, force: 0.6, x: 0.5 }),
			...[12, 19, 24, 28].map((n, i) => strike(PROUD + 0.1 + i * 0.035, 'string', { semi: n, size: 0.5, force: 0.6, ring: 1.4, x: 0.4 })),
			...SAY.map((w) => rub(w.at, writtenBy(w), 'marker', penAlong(w, 0.36), { gain: 0.9, x: 0.5 })),
			// A ball of nothing rolls by. Crickets.
			rub(ROLL, ROLL + 2.3, 'paper', (t) => 1.15 * ((t - ROLL) / 2.3) + 0.018 * Math.sin((t - ROLL) * 15), { gain: 0.42 }),
			...[0, 0.09, 0.18, 0.9, 0.99, 1.08].map((d) => strike(ROLL + 0.5 + d, 'plastic', { size: 0.02, force: 0.2, x: 0.85, z: 0.5 })),
			...[19, 16, 14, 11].map((n, i) => strike(SAD + i * 0.17, 'string', { semi: n, size: 0.6, force: 0.5 - i * 0.06, x: 0.35 })),
			...[0, 1, 2, 3].map((i) => strike(THINK + 0.1 + i * 0.22, 'wood', { semi: i % 2 ? 31 : 36, size: 0.3, force: 0.3, ring: 0.5, x: 0.36 })),
			strike(IDEA, 'bubble', { semi: 36, size: 0.3, force: 0.7, x: 0.38 }), ...[24, 28, 31, 36].map((n, i) => strike(IDEA + 0.02 + i * 0.03, 'string', { semi: n, size: 0.4, force: 0.55, x: 0.4 })),
			// The legs: the pencil's own scratch, and the thing creaking up on them.
			rub(LEG1, LEG1 + 0.62, 'pencil', (t) => 0.62 * stroke((t - LEG1) / 0.62), { gain: 1.3, x: 0.46 }), rub(LEG2, LEG2 + 0.62, 'pencil', (t) => 0.62 * stroke((t - LEG2) / 0.62), { gain: 1.3, x: 0.56 }),
			...[0, 1, 2, 3].map((i) => strike(LEG1 + 0.16 + i * 0.13, 'wood', { semi: 12 + i * 2, size: 0.6, force: 0.24, ring: 0.5, x: 0.48 })), ...[0, 1, 2, 3].map((i) => strike(LEG2 + 0.16 + i * 0.13, 'wood', { semi: 19 + i * 2, size: 0.55, force: 0.26, ring: 0.5, x: 0.55 })),
			strike(UP, 'bubble', { semi: 24, size: 0.5, force: 0.6, x: 0.5 }), strike(UP + 0.24, 'bubble', { semi: 31, size: 0.4, force: 0.45, x: 0.5 }),
			// Off it goes: its feet are the tune.
			...runs.map((at, i) => strike(at, 'string', { semi: 12 + tune[i % tune.length], size: 0.42, force: 0.66, x: 0.6 })),
			...runs.map((at, i) => strike(at, i % 2 ? 'paper' : 'skin', { size: i % 2 ? 0.2 : 0.8, force: i % 2 ? 0.34 : 0.42, x: 0.6 })),
			...after.map((at, i) => strike(at, 'string', { semi: 12 + [-12, -5, -10, -3][(i >> 1) % 4 ? (i >> 1) % 4 : 0] + (i % 2 ? 7 : 0), size: 0.85, force: 0.5, x: 0.35 })),
			air(GO + 0.9, STOP, (t) => (runX(t) - runX(GO)) / 1920, { size: 0.35, gain: 0.35, x: 0.6 }),
			...CROWD.map((c, i) => { let at = GO; while (runX(at) < c.x - 60 && at < STOP) at += 0.01; return strike(at, 'bubble', { semi: [31, 36, 28, 33][i], size: 0.3, force: 0.4, x: 0.5 }); }),
			// It stops, and so does everything; one strum.
			strike(STOP, 'skin', { size: 0.9, force: 0.7, x: 0.55 }), ...[0, 7, 12, 16, 19, 24].map((n, i) => strike(STOP + 0.42 + i * 0.028, 'string', { semi: 12 + n, size: 0.6, force: 0.72, ring: 1.7, x: 0.45 })),
			rub(STOP + 0.5, STOP + 1.4, 'marker', penAlong({ text: 'chumps motion', at: STOP + 0.5, cps: 15 }, 0.36), { gain: 0.9, x: 0.5 }),
			strike(STOP + 1.75, 'bubble', { semi: 36, size: 0.3, force: 0.4, x: 0.62 }),
		];
	},
	music: () => ({ chords: [[0, [0, 7, 12, 16, 19]], [SAD, [-3, 4, 9, 12, 16]], [IDEA, [5, 9, 12, 17]], [GO, [0, 7, 12, 16, 19]]], energy: [[0, 0]], final: STOP + 0.42 }),
	draw: ({ now, f }) => {
		const t = held(now);
		const S = stage(t);
		const c = cam(t);
		const going = t >= GO;
		const me = going ? afterX(t) : t < DOWN ? inX(t) : flow(t, [[DOWN, inX(DOWN)], [PROUD + 0.1, SET - THING.w / 2 - 150], [IDEA + 0.45, SET - THING.w / 2 - 150], [LEG1 - 0.1, SET - THING.w * 0.5 - 44], [LEG1 + 0.6, SET - THING.w * 0.5 - 44], [LEG2 - 0.05, SET - 34], [LEG2 + 0.62, SET - 34], [UP + 0.35, SET - THING.w / 2 - 150]]);
		const mid = { x: me, y: GROUND, h: H };
		const look: P2 = t > ROLL && t < SAD ? [lerp(1, -0.9, clamp((t - ROLL - 0.3) / 1.6)), 0] : [0.4, 0];
		const draw1 = t > LEG1 - 0.35 && t < LEG2 - 0.05, draw2 = t >= LEG2 - 0.05 && t < UP - 0.1;
		const tipY = (p: number) => lerp(GROUND - 96, GROUND - 8, clamp(p * 1.1));
		const tip: P2 = [SET + (draw2 ? 0.24 : -0.24) * THING.w - 10, tipY(draw2 ? S.l2 : S.l1)];
		const base = act(t, [[0, STAND], [DOWN - 0.02, { ...POSES.crouch, handL: [0.3, 0.2], handR: [0.34, 0.26] }], [PROUD, { ...POSES.proud, look }], [SAD, POSES.droop], [THINK, POSES.think], [IDEA, POSES.start], [IDEA + 0.42, { ...POSES.crouch, look: [0.9, -0.3] }], [UP - 0.1, { ...POSES.start, look: [1, 0.2] }], [GO + 0.5, { ...POSES.point, mouth: 0.8, mood: 0.2 }]]);
		const p0 = t < DOWN - 0.02 ? ({ ...S.walk } as Pose) : going && t > GO + 0.95 && t < STOP ? { ...step(afterPhase(t), { run: 1 }), handR: [0.24, 0.66] as P2, mouth: 0.5, brow: 0.6 } : t >= STOP ? act(t, [[0, step(afterPhase(STOP), { run: 1 })], [STOP, { ...POSES.hold, lean: 24, round: 0.6, handL: [0.12, 0.26], handR: [0.15, 0.26], hip: [-0.03, 0.36], nod: 10, mouth: 0.6 }], [STOP + 1.35, POSES.cheer]]) : { ...base, look: t > PROUD && t < SAD ? look : base.look };
		const pose = (draw1 || draw2) ? reach({ ...mid, pose: { ...p0, hip: [0.1, 0.24], lean: 22 } }, tip) : p0;
		const hand = handAt({ ...mid, pose });
		const carried = t < DOWN;
		const thingX = carried ? me + 0.6 * H : going ? runX(t) : SET;
		const ph = runPhase(t);
		const pace = ph < 2 ? PACE[0] : PACE[1];
		const st = step(ph, { run: clamp((t - GO - 0.8) * 3), stride: 0.5 });
		const feet: [P2, P2] | undefined = going ? t > STOP + 0.12 ? [[thingX - 0.24 * THING.w, GROUND], [thingX + 0.24 * THING.w, GROUND]] : [[thingX - 0.06 * THING.w + (st.footL[0] / 0.5) * pace, GROUND - st.footL[1] * 330], [thingX + 0.06 * THING.w + (st.footR[0] / 0.5) * pace, GROUND - st.footR[1] * 330]] : undefined;
		const hop = going && t < STOP ? 20 * Math.abs(Math.sin(ph * Math.PI)) : t >= STOP ? -26 * Math.exp(-(t - STOP) * 5) * Math.cos((t - STOP) * 14) : 0;
		const ground = 60 + 1900 * ease.camera(clamp((t - 0.05) / 1.45));
		const roll = (t - ROLL) / 2.3;
		const ballX = lerp(2050, -160, roll);
		const ball = Array.from({ length: 34 }, (_, i) => { const a = i * 2.4 + roll * 26; const r = 26 + 34 * rand(i); return [ballX + Math.cos(a) * r, GROUND - 62 - 46 * Math.abs(Math.sin(roll * 9)) + Math.sin(a) * r] as P2; });
		const crowdAt = (x: number) => clamp((runX(t) - x + 420) / 260);
		return (
			<div style={{ position: 'absolute', inset: 0, background: PAPER }}>
				<Sketch w={f.w} h={f.h} style={{ transform: `translateX(${-Math.round(c)}px)` }}>
					<Stroke t={t} seed={3} width={7} color={INK} pts={[[-40, GROUND + 4], [ground * 0.33, GROUND + 7], [ground * 0.66, GROUND + 2], [ground, GROUND + 5]]} />
					{t > GO && <Stroke t={t} seed={4} width={7} color={INK} pts={[[1900, GROUND + 5], [2600, GROUND + 2], [3300, GROUND + 7], [4000, GROUND + 3], [4900, GROUND + 5]]} />}
					{[420, 1330, 2010, 2330, 3390, 3700].map((x, i) => (x < ground || t > GO) && [0, 1, 2].map((k) => <Stroke key={`${i}${k}`} t={t} boil={4} seed={i * 5 + k} width={5} color={INK} pts={[[x + k * 11, GROUND + 4], [x + k * 13 - 10 + k * 4, GROUND - 18 - rand(i + k) * 14]]} />))}
					{t > GO + 0.6 && CROWD.map((g, i) => { const seen = crowdAt(g.x); return <Figure key={i} t={t} seed={200 + i * 70} x={g.x} y={GROUND - 4} h={g.h} face={runX(t) < g.x ? -1 : 1} hair={g.hair} paper={PAPER} pose={between({ ...POSES.droop, nod: 14, handR: [0.12, 0.5], handL: [0.1, 0.5] }, { ...POSES.cheer, handL: [-0.26, 0.82 + 0.05 * Math.sin(t * 14 + i)], handR: [0.26, 0.84 + 0.05 * Math.sin(t * 15 + i * 2)] }, ease.move(seen))} />; })}
					{t > ROLL && roll < 1 && <Stroke t={t} seed={9} width={4} color={INK} pts={ball} />}
					{!carried && <Thing t={t} x={thingX} y={GROUND} tilt={S.tilt + (going ? (t < STOP ? 5 * Math.sin(ph * Math.PI) * clamp((t - GO - 0.8) * 2) + 4 * clamp((t - GO) * 2) : 7 * Math.exp(-(t - STOP) * 4) * Math.cos((t - STOP) * 13)) : 0)} legs={[S.l1, S.l2]} lift={t < LEG1 ? 0 : t < UP ? S.lift : 104 + (going ? hop : S.lift - 104)} feet={feet} awake={t > UP ? 1 : 0} />}
					{t > DOWN && t < DOWN + 0.34 && [-1, 1].map((s) => [0, 1].map((k) => <Stroke key={`${s}${k}`} t={t} seed={30 + k} width={5} color={INK} pts={curve([[SET + s * (THING.w / 2 + 14), GROUND - 6 - k * 12], [SET + s * (THING.w / 2 + 44 + (t - DOWN) * 190), GROUND - 22 - k * 26]])} />))}
					<Figure t={t} {...mid} pose={pose} hair="tuft" paper={PAPER} seed={10} holds={(draw1 || draw2 || (t > IDEA + 0.5 && t < UP)) ? <g transform="rotate(-62)"><path d="M0 -5L58 -9L58 7L0 4Z" fill={RED} stroke={INK} strokeWidth={4} strokeLinejoin="round" /><path d="M0 -5L-15 0L0 4Z" fill={INK} /></g> : undefined} />
					{carried && <Thing t={t} x={thingX} y={hand[1] + 146} tilt={-3 + 2 * Math.sin(inPhase(t) * Math.PI)} />}
					{t > IDEA && t < IDEA + 0.5 && [-50, -18, 14, 46].map((a, i) => { const r = (a * Math.PI) / 180; const [x0, y0] = [me + 4, GROUND - H * 0.88]; const k = 66 + (t - IDEA) * 60; return <Stroke key={i} t={t} seed={50 + i} width={6} color={RED} pts={[[x0 + Math.sin(r) * k, y0 - Math.cos(r) * k], [x0 + Math.sin(r) * (k + 34), y0 - Math.cos(r) * (k + 34)]]} />; })}
					{going && t > GO + 1.1 && t < STOP && [0, 1, 2, 3].map((i) => <Stroke key={i} t={t} seed={60 + i} width={5} color={INK} pts={[[thingX - THING.w * 0.62 - 30 * i, GROUND - 130 - i * 74], [thingX - THING.w * 0.62 - 120 - 60 * rand(i + Math.floor(t * 12)), GROUND - 128 - i * 74]]} />)}
				</Sketch>
				{SAY.map((w) => t >= w.at && t < w.out && <Write key={w.text} t={t} {...w} x={f.w / 2} y={150} size={112} color={INK} align="center" style={{ opacity: 1 - prog(t, w.out - 0.12, 0.12, ease.linear) }} />)}
				{t >= STOP + 0.5 && <Write t={t} text="chumps motion" at={STOP + 0.5} cps={15} x={f.w / 2} y={150} size={132} color={INK} align="center" weight={640} />}
			</div>
		);
	},
});
