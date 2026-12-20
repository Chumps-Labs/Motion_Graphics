import { act, air, between, circle, clamp, ease, Figure, footfalls, flow, held, lerp, needle, penAlong, POSES, prog, rand, reach, rub, scene, Sewing, Sketch, Stroke, step, strike, stroke, Wash, wide, Write, writtenBy, type P2, Hatch } from 'mgs';

const INK = '#17161A', PAPER = '#FBFAF5', RED = '#E2452F', STEEL = '#8D939C';
const GY = 860, TY = 560, MH = 420;

const WALK0 = 0.4, WALK1 = 2.4, THUD = 2.4;
const SAY1 = { text: 'You made a thing.', at: 2.7, cps: 10 };
const IDEA = 4.7, SAY2 = { text: 'Draw it.', at: 4.7, cps: 8 };
const EYE0 = 5.0, BLINK = 6.5;
const TUNE0 = 7.0, SING0 = 8.9, NEEDLE = 10.6, GRAB = NEEDLE + 0.22, PULL0 = 10.9, END = 12.0;
const TI = [0, 0.25, 0.5, 0.75, 1, 1.5], NOTE = [0, 4, 2, 9, 7, 12];
const THING = { x: 1240, y: GY - 156, w: 520 };
const HS = [0.144, 0.223, 0.18, 0.31, 0.26, 0.36];

const lin = (t: number, at: number, dur: number) => prog(t, at, dur, ease.linear);
const drawn = (t: number, at: number, dur: number) => stroke(lin(t, at, dur));
const bump = (t: number, at: number, dur: number) => Math.sin(Math.PI * clamp(lin(t, at, dur), 0, 1));
const undo = (t: number, at: number, dur: number) => 1 - prog(t, at, dur, ease.move);

export interface ThingProps {
  t: number; x: number; y: number; w: number;
  look?: [number, number]; lids?: number; bars?: number[]; eyes?: number; eyeP?: number; fins?: number;
  wipeWin?: number; wipeEyes?: number; wipeBars?: number;
}

export function Thing({ t, x, y, w, look = [0, 0], lids = 0, bars = [0, 0, 0, 0, 0, 0], eyes = 1, eyeP, fins = 0, wipeWin = 0, wipeEyes = 0, wipeBars = 0 }: ThingProps) {
  const er = 0.15 * w, ey = y - 0.285 * w, base = y + 0.24 * w, lw = w * 0.014;
  const ep = eyeP ?? eyes;
  const dL = clamp(ep / 0.35), dR = clamp((ep - 0.35) / 0.35), dP = clamp((ep - 0.75) / 0.25);
  const eye = (cx: number, s: number, d: number) => {
    const cpts = circle(cx, ey, er);
    return (
      <g key={s}>
        <Wash t={t} seed={s + 10} color={PAPER} off={1} boil={4} pts={cpts} opacity={d} />
        <Stroke t={t} seed={s} color={INK} width={lw} wobble={w * 0.004} boil={12} pts={cpts} closed drawn={d} />
        {dP > 0.02 && (lids < 0.5 ? (
          <Wash t={t} seed={s + 20} color={INK} off={1} boil={6} opacity={dP}
            pts={circle(cx + look[0] * 0.066 * w, ey + look[1] * 0.066 * w, 0.078 * w)} />
        ) : (
          <Stroke t={t} seed={s + 20} color={INK} width={lw} wobble={w * 0.003} boil={12}
            pts={[[cx - 0.05 * w, ey], [cx + 0.05 * w, ey]]} drawn={dP} />
        ))}
      </g>
    );
  };
  // Right-to-left wipes: each part is erased from its right edge leftwards.
  const winX = x - 0.5 * w - 10, winW = w + 20;
  const eyesX = x - 0.137 * w - er - 10, eyesW = 0.274 * w + 2 * er + 20;
  const barsX = x - 0.5 * w, barsW = w;
  const winClip = wipeWin > 0 ? { x: winX, w: winW * (1 - wipeWin) } : null;
  const eyesClip = wipeEyes > 0 ? { x: eyesX, w: eyesW * (1 - wipeEyes) } : null;
  const barsClip = wipeBars > 0 ? { x: barsX, w: barsW * (1 - wipeBars) } : null;
  return (
    <Sketch w={1920} h={1080}>
      <g>
        <clipPath id="cw"><rect x={winX} y={y - 0.32 * w} width={winClip ? winClip.w : winW} height={0.64 * w} /></clipPath>
      <clipPath id="ce"><rect x={eyesX} y={ey - er - 10} width={eyesClip ? eyesClip.w : eyesW} height={2 * er + 20} /></clipPath>
      <clipPath id="cb"><rect x={barsX} y={base - 0.36 * w - 10} width={barsClip ? barsClip.w : barsW} height={0.36 * w + 20} /></clipPath>
      {fins > 0 && [1, -1].map((s) => (
        <g key={s}>
          <Hatch t={t} seed={81 + s} color={RED} width={3} gap={10} angle={-55}
            d={`M${x + s * 0.5 * w} ${y}L${x + s * 0.65 * w} ${y + 0.37 * w}L${x + s * 0.5 * w} ${y + 0.28 * w}Z`} drawn={fins} />
          <Stroke t={t} seed={83 + s} color={INK} width={lw} wobble={w * 0.004} boil={12}
            d={`M${x + s * 0.5 * w} ${y}L${x + s * 0.65 * w} ${y + 0.37 * w}L${x + s * 0.5 * w} ${y + 0.28 * w}Z`} drawn={fins} />
        </g>
      ))}
      <g clipPath="url(#cw)">
        <Stroke t={t} seed={11} color={INK} width={lw} wobble={w * 0.005} d={`M${x - 0.5 * w + 0.07 * w} ${y - 0.3 * w}H${x + 0.5 * w - 0.07 * w}Q${x + 0.5 * w} ${y - 0.3 * w} ${x + 0.5 * w} ${y - 0.3 * w + 0.07 * w}V${y + 0.3 * w - 0.07 * w}Q${x + 0.5 * w} ${y + 0.3 * w} ${x + 0.5 * w - 0.07 * w} ${y + 0.3 * w}H${x - 0.5 * w + 0.07 * w}Q${x - 0.5 * w} ${y + 0.3 * w} ${x - 0.5 * w} ${y + 0.3 * w - 0.07 * w}V${y - 0.3 * w + 0.07 * w}Q${x - 0.5 * w} ${y - 0.3 * w} ${x - 0.5 * w + 0.07 * w} ${y - 0.3 * w}Z`} />
      </g>
      <g clipPath="url(#ce)">
        {ep > 0 && eye(x - 0.137 * w, 41, dL)}
        {ep > 0 && eye(x + 0.137 * w, 42, dR)}
      </g>
      <g clipPath="url(#cb)">
        {HS.map((h, i) => {
          const bx = x - w / 2 + w * (i + 0.5) / 6, bh = h * w * clamp(bars[i], 0, 1);
          if (bh < 2) return null;
          const bw = 0.1 * w, r = Math.min(4, bh / 2, bw / 2);
          const d = `M${bx - bw / 2 + r} ${base}H${bx + bw / 2 - r}Q${bx + bw / 2} ${base} ${bx + bw / 2} ${base - r}V${base - bh + r}Q${bx + bw / 2} ${base - bh} ${bx + bw / 2 - r} ${base - bh}H${bx - bw / 2 + r}Q${bx - bw / 2} ${base - bh} ${bx - bw / 2} ${base - bh + r}V${base - r}Q${bx - bw / 2} ${base} ${bx - bw / 2 + r} ${base}Z`;
          return (
            <g key={i}>
              <Hatch t={t} seed={71 + i} color={INK} width={3} gap={10} angle={-55} d={d} drawn={clamp(bars[i])} />
              <Stroke t={t} seed={51 + i} color={INK} width={lw * 0.8} wobble={w * 0.003} boil={12} d={d} drawn={clamp(bars[i])} />
            </g>
          );
        })}
      </g>
    </g>
  </Sketch>
);
}

export function Ground({ t }: { t: number }) {
  return <div style={{ position: 'absolute', inset: 0, background: PAPER }} />;
}

const makerX = (t: number) => {
  const walkX = lerp(-700, 820, prog(t, WALK0, 2, ease.move));
  // While drawing the bars (7.0–8.5) the Maker walks right so the hand is near each bar.
  // Bar x positions: tx - w/2 + w*(i+0.5)/6. First two bars: stay outside window left half (x < 980).
  const tx = 1240, tw = 520;
  const barX = (i: number) => tx - tw / 2 + tw * (i + 0.5) / 6;
  let drawX = walkX;
  if (t >= TUNE0 && t < TUNE0 + 1.6) {
    // Which bar is being drawn?
    let curBar = 0;
    for (let i = 0; i < TI.length; i++) { if (t >= TUNE0 + TI[i]) curBar = i; }
    // Target: hand near bar, so body is ~280px to the left of bar for bars 2-5, but for bars 0-1 stay at 820.
    const target = curBar <= 1 ? 820 : barX(curBar) - 280;
    // Interpolate from previous position toward target.
    const prevBar = Math.max(0, curBar - 1);
    const prevTarget = prevBar <= 1 ? 820 : barX(prevBar) - 280;
    const segStart = curBar === 0 ? TUNE0 : TUNE0 + TI[curBar - 1];
    const segP = prog(t, segStart, curBar === 0 ? 0.25 : TI[curBar] - TI[curBar - 1], ease.move);
    drawX = lerp(prevTarget, target, segP);
  } else if (t >= TUNE0 + 1.6 && t < SING0 - 0.5) {
    drawX = barX(5) - 280;
  }
  return drawX;
};
const phase = (t: number) => clamp(lin(t, WALK0, 2), 0, 1) * 6;
const pull = (t: number) => prog(t, PULL0, 1.05, ease.move);

const lookAt = (t: number): [number, number] => [
  flow(t, [[0, 0], [4.7, 0], [5.4, -0.7], [6.5, -0.7], [6.9, 0], [8.6, 0], [8.9, 0.3], [10.5, 0.3], [10.6, 0.9]]),
  flow(t, [[0, 0], [8.6, 0], [8.9, 0.6], [10.4, 0.6], [10.5, 0]]),
];
const Pencil = ({ t, tipX, tipY }: { t: number; tipX: number; tipY: number }) => {
  // 230px long, 22px thick, pointing upper-right at ~45°. Tip at (tipX, tipY).
  const ang = -0.72; // radians, pointing upper-right
  const dx = Math.cos(ang) * 230, dy = Math.sin(ang) * 230;
  const bx = tipX + dx, by = tipY + dy;
  // Cone: 30px from tip, narrowing to point.
  const cx = tipX + Math.cos(ang) * 30, cy = tipY + Math.sin(ang) * 30;
  const perp = ang + Math.PI / 2;
  const hw = 11; // half-width
  const px = Math.cos(perp) * hw, py = Math.sin(perp) * hw;
  return (
    <g>
      {/* Red body */}
      <Wash t={t} seed={90} color={RED} off={1} boil={4} pts={[
        [cx + px, cy + py], [bx + px, by + py], [bx - px, by - py], [cx - px, cy - py],
      ]} />
      {/* Black outline of body */}
      <Stroke t={t} seed={91} color={INK} width={2.5} wobble={0.5} boil={12} pts={[
        [cx + px, cy + py], [bx + px, by + py], [bx - px, by - py], [cx - px, cy - py],
      ]} closed />
      {/* Pale cone */}
      <Wash t={t} seed={92} color="#E8D8B0" off={1} boil={4} pts={[
        [cx + px, cy + py], [tipX, tipY], [cx - px, cy - py],
      ]} />
      {/* Black point */}
      <Wash t={t} seed={93} color={INK} off={0.5} boil={3} pts={[
        [tipX + Math.cos(ang + 0.6) * 6, tipY + Math.sin(ang + 0.6) * 6],
        [tipX, tipY],
        [tipX + Math.cos(ang - 0.6) * 6, tipY + Math.sin(ang - 0.6) * 6],
      ]} />
      {/* Outline of cone */}
      <Stroke t={t} seed={94} color={INK} width={2} wobble={0.4} boil={12} pts={[
        [cx + px, cy + py], [tipX, tipY], [cx - px, cy - py],
      ]} closed />
    </g>
  );
};

const hop = (t: number) => [6.5, ...TI.map((i) => SING0 + i)].reduce((a, at) => Math.max(a, 56 * bump(t, at, 0.4)), 0);

const barsAt = (t: number) => TI.map((ti, i) => {
  const up = drawn(t, TUNE0 + ti, 0.2);
  const sing = bump(t, SING0 + ti, 0.42);
  return clamp(up * (1 - 0.65 * prog(t, SING0 - 0.5, 0.5, ease.move)) + 0.9 * sing, 0, 1);
});

const thingHop = (t: number) => 0.4 * hop(t);

export default scene({
  sound: (s) => {
    const w1 = wide(SAY1.text, { fontFamily: 'Shantell Sans', fontWeight: 520 }) / 1920;
    const w2 = wide(SAY2.text, { fontFamily: 'Shantell Sans', fontWeight: 520 }) / 1920;
    return [
      rub(WALK0, WALK1, 'pencil', (t) => 0.9 * drawn(t, WALK0, 2), { x: 0.3 }),
      ...footfalls(WALK0, WALK1, phase).map((at) => strike(at, 'wood', { size: 0.45, force: 0.5, x: 0.4 })),
      strike(THUD, 'wood', { size: 0.7, force: 0.6, x: 0.65 }),
      rub(SAY1.at, writtenBy(SAY1), 'pencil', penAlong(SAY1, w1), { x: 0.5 }),
      strike(IDEA, 'bubble', { size: 0.3, force: 0.8, semi: 19, x: 0.5 }),
      rub(IDEA, writtenBy(SAY2), 'pencil', penAlong(SAY2, w2), { x: 0.5 }),
      rub(EYE0, EYE0 + 1.2, 'pencil', (t) => lin(t, EYE0, 1.2), { x: 0.62 }),
      strike(EYE0 + 0.9, 'bubble', { size: 0.3, force: 0.7, semi: 24, x: 0.6 }),
      strike(EYE0 + 1.05, 'bubble', { size: 0.3, force: 0.7, semi: 31, x: 0.66 }),
      strike(BLINK, 'string', { size: 0.35, force: 0.5, semi: 12, x: 0.6 }),
      strike(BLINK + 0.12, 'string', { size: 0.35, force: 0.5, semi: 7, x: 0.6 }),
      ...TI.flatMap((ti, i) => [
        strike(TUNE0 + ti, 'string', { semi: NOTE[i], size: 0.6, force: 0.6, x: 0.55 + i * 0.04 }),
        rub(TUNE0 + ti, TUNE0 + ti + 0.18, 'pencil', (t) => 0.6 + 0.04 * i, { x: 0.55 + i * 0.04 }),
      ]),
      ...TI.flatMap((ti, i) => [
        strike(SING0 + ti, 'tine', { semi: NOTE[i], size: 0.45, force: 0.7, x: 0.55 + i * 0.04 }),
        air(SING0 + ti, SING0 + ti + 0.34, () => 0.6 + 0.04 * i, { size: 0.2, x: 0.55 + i * 0.04 }),
      ]),
      strike(GRAB, 'steel', { size: 0.1, force: 0.45, semi: 24, x: 0.9 }),
      rub(PULL0, END - 0.1, 'paper', (t) => 0.35 + 0.7 * pull(t), { x: 0.6 }),
      air(PULL0, END, (t) => 0.7 + 0.3 * pull(t), { size: 0.35, x: 0.7 }),
      strike(END, 'string', { semi: 0, size: 0.9, force: 0.8, x: 0.5 }),
    ];
  },
  music: () => ({
    chords: [[0, [0, 4, 7]], [10.9, [0, 4, 7, 11]]],
    energy: [[0, 0], [4.7, 1], [8.9, 2], [10.9, 3]],
    hush: [[3.8, 4.7], [8.5, 8.9]],
    home: 11.9,
  }),
  draw: ({ now, f }) => {
    const t = held(now);
    const mx = makerX(t), tx = mx + 420, pl = pull(t);
    const amp = 3.4 * (1 - pl) + 0.3;
    const lineY = lerp(GY, TY, pl);
    const linePts: P2[] = Array.from({ length: 33 }, (_, i) => [i * (1920 / 32), lineY + (rand(i) - 0.5) * 2 * amp]);
    const tipX = 1890 + 300 * pl;
    const tipY = lerp(lineY, TY, pl);
    const out = 1 - prog(t, 10.9, 0.35, ease.exit);
    const hopY = hop(t), thingH = thingHop(t);
    const ep = clamp(lin(t, EYE0, 1.2));
    const bars = barsAt(t);
    const lids = clamp(bump(t, BLINK - 0.05, 0.28), 0, 1);
    const look = lookAt(t);
    const st = { x: mx, y: GY, h: MH, face: 1 as const, pose: POSES.stand };
    const eyY = THING.y - 0.285 * THING.w - thingH;
    const eyeTarget: P2 = ep < 0.35 ? [tx - 0.137 * THING.w, eyY] : ep < 0.75 ? [tx + 0.137 * THING.w, eyY] : [tx, eyY];
    const dbE = prog(t, 4.9, 0.25, ease.move) * (1 - prog(t, 6.3, 0.25, ease.move));
    const dbB = prog(t, 6.9, 0.2, ease.move) * (1 - prog(t, 8.6, 0.25, ease.move));
    const db = Math.max(dbE, dbB);
    // During bar drawing, aim hand at the current bar.
    let barTarget: P2 = [tx - 0.1 * THING.w, THING.y + 0.05 * THING.w];
    if (dbB > 0.01) {
      let curBar = 0;
      for (let i = 0; i < TI.length; i++) { if (t >= TUNE0 + TI[i]) curBar = i; }
      const bxp = tx - THING.w / 2 + THING.w * (curBar + 0.5) / 6;
      barTarget = [bxp, THING.y + 0.05 * THING.w];
    }
    const aim = dbB >= dbE ? barTarget : eyeTarget;
    const walkPose = between(step(phase(t), { stride: 0.42 }), reach(st, [mx + 420 - 250, GY - 110], 'R'), 0.7);
    const acting = act(t, [
      [0, POSES.stand], [2.3, POSES.stand],
      [3.8, { ...POSES.think, look: [-0.7, 0] }], [4.3, { ...POSES.shrug, look: [0, 0] }],
      [4.7, POSES.start], [6.4, POSES.start], [6.5, POSES.cheer], [10.4, POSES.cheer],
      [10.6, { ...POSES.hold, look: [0.9, 0] }],
    ]);
    const pose = between(between(walkPose, acting, prog(t, 2.3, 0.35, ease.move)), reach(st, aim, 'R'), db * 0.85);

    // Wipe progress (right-to-left erasure, staggered in time)
const wipeMaker = prog(t, PULL0, 0.25, ease.move);
const wipeBars = prog(t, PULL0 + 0.15, 0.25, ease.move);
const wipeEyes = prog(t, PULL0 + 0.3, 0.25, ease.move);
const wipeWindow = prog(t, PULL0 + 0.45, 0.25, ease.move);
const wipeWords = prog(t, PULL0 + 0.6, 0.2, ease.move);

    // Pencil tip position: during eye drawing and bar drawing, it follows the hand.
    // During eye drawing (5.0–6.2): tip traces the two eye circles then pupils.
    let pencilTip: P2 | null = null;
    if (t >= EYE0 && t < EYE0 + 1.2) {
      // Trace eye circles and dots
      const ep2 = clamp(lin(t, EYE0, 1.2));
      const eLx = tx - 0.137 * THING.w, eRx = tx + 0.137 * THING.w, eYy = eyY;
      const er2 = 0.15 * THING.w;
      if (ep2 < 0.3) {
        // Left eye circle
        const a = ep2 / 0.3 * Math.PI * 2;
        pencilTip = [eLx + er2 * Math.cos(a), eYy + er2 * Math.sin(a)];
      } else if (ep2 < 0.6) {
        // Right eye circle
        const a = (ep2 - 0.3) / 0.3 * Math.PI * 2;
        pencilTip = [eRx + er2 * Math.cos(a), eYy + er2 * Math.sin(a)];
      } else if (ep2 < 0.8) {
        // Left pupil dot
        const a = (ep2 - 0.6) / 0.2 * Math.PI * 2;
        pencilTip = [eLx + 0.078 * THING.w * Math.cos(a), eYy + 0.078 * THING.w * Math.sin(a)];
      } else {
        // Right pupil dot
        const a = (ep2 - 0.8) / 0.2 * Math.PI * 2;
        pencilTip = [eRx + 0.078 * THING.w * Math.cos(a), eYy + 0.078 * THING.w * Math.sin(a)];
      }
    } else if (dbB > 0.5) {
      // During bar drawing: tip at the bar being drawn
      let curBar = 0;
      for (let i = 0; i < TI.length; i++) { if (t >= TUNE0 + TI[i]) curBar = i; }
      const bxp = tx - THING.w / 2 + THING.w * (curBar + 0.5) / 6;
      const bTop = THING.y + 0.24 * THING.w - HS[curBar] * THING.w;
      pencilTip = [bxp, bTop];
    }

    // Maker wipe clip
    const makerWipeP = wipeMaker;
    const makerLeft = mx - MH * 0.5;
    const makerW = MH;
    const makerClipW = makerW * (1 - makerWipeP);

    return (
      <div style={{ position: 'absolute', inset: 0 }}>
        <Ground t={t} />
        <Sketch w={f.w} h={f.h}>
          <Stroke t={t} seed={3} color={INK} width={7} wobble={amp} boil={12} pts={linePts} drawn={drawn(t, WALK0, 2)} />
          <g transform={`translate(${pl * 300} 0)`}>
            {t >= WALK0 && makerWipeP < 1 && (
              <g clipPath={`url(#cm)`}>
              <clipPath id="cm"><rect x={makerLeft} y={GY - MH - 160} width={makerClipW} height={MH + 220} /></clipPath>
                <Figure t={t} x={mx} y={GY - hopY} h={MH} pose={pose} face={1} hair="cap"
                  paper={PAPER} color={INK} width={MH * 0.03} wobble={MH * 0.006} seed={61} />
              </g>
            )}
            {pencilTip && (
              <Pencil t={t} tipX={pencilTip[0]} tipY={pencilTip[1]} />
            )}
          </g>
          {t >= NEEDLE - 0.3 && (
            <g>
              <Wash t={t} seed={95} color={STEEL} off={3} boil={8} pts={[[tipX, tipY], [tipX + 12, tipY - 4], [tipX + 495, tipY - 158], [tipX + 480, tipY - 150]]} />
              <Stroke t={t} seed={96} color="#AEB4BD" width={14} wobble={0} boil={12} pts={[[tipX, tipY], [tipX + 490, tipY - 155]]} />
              <Stroke t={t} seed={98} color="#E8ECF0" width={5} wobble={0} boil={12} pts={[[tipX + 25, tipY - 8], [tipX + 470, tipY - 148]]} />
              <Wash t={t} seed={97} color={PAPER} off={1} boil={4} pts={circle(tipX + 450, tipY - 143, 8)} />
            </g>
          )}
        </Sketch>
        <Thing t={t} x={tx + pl * 300} y={THING.y - thingH} w={THING.w} look={look} lids={lids} bars={bars} eyeP={ep}
          wipeWin={wipeWindow} wipeEyes={wipeEyes} wipeBars={wipeBars} />
        {t >= SAY1.at && t < 4.75 && (
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - prog(t, 4.55, 0.18, ease.exit) }}>
            <Write t={t} {...SAY1} x={960} y={110} size={92} color={INK} align="center" />
          </div>
        )}
        {t >= SAY2.at && (
          <div style={{
            position: 'absolute', inset: 0,
            transform: `scale(${0.72 + 0.28 * ease.pop(prog(t, IDEA, 0.5))})`,
            transformOrigin: '960px 156px',
            clipPath: wipeWords > 0 ? `inset(0 ${wipeWords * 100}% 0 0)` : undefined,
          }}>
            <Write t={t} {...SAY2} x={960} y={110} size={104} color={INK} align="center" />
          </div>
        )}
      </div>
    );
  },
});
