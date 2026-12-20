import { clamp, Dots, ease, held, lerp, misprint, Pass, rand, Roller, rub, scene, snap, Stock, strike, tone, Torn, wide } from 'mgs';
import { Ground as SewGround, Thing as SewThing } from './sew';

const YELLOW = '#FFC400', PINK = '#FF4B70', BLUE = '#1A37B4', PAPER = '#F3EDE0';
const R0 = 0.0, R1 = 1.3, R2 = 2.4, RD = 1.0;
const PRESS = 3.6, HANG = 6.0, FALL = 6.6, KNOCK = 8.2, TEAR = 8.6;
const NOTES = [4.5, 4.75, 5.0, 5.25, 5.5, 6.0];
const SEMI = [0, 4, 2, 9, 7, 12];
const SUN: [number, number, number] = [960, 150, 250];
const MOON_R = 640, MOON_CX = 960, MOON_CY = 1300, MOON_TOP = MOON_CY - MOON_R;
const THING_W = 400, THING_X = 960, THING_Y = MOON_TOP - 0.3 * THING_W;
const FULL = [0.144, 0.223, 0.18, 0.31, 0.26, 0.36];
const BIG = { fontFamily: '"Anton"', whiteSpace: 'pre' } as const;

export interface ThingProps {
  t: number; x: number; y: number; w: number;
  look?: [number, number]; lids?: number; bars?: number[]; eyes?: number; fins?: number;
  inks?: [string, string, string];
  pink?: number;
}

/** The Thing, in three inks on cream paper. A layer as big as the frame, complete in itself. */
export function Thing({ t, x, y, w, look = [0, 0], lids = 0, bars = [0, 0, 0, 0, 0, 0], eyes = 1, fins = 0, inks = [YELLOW, PINK, BLUE], pink = 1 }: ThingProps) {
  const [c0, c1, c2] = inks;
  const W = 1920, H = 1080;
  const lx = x, ly = y;
  const hw = 0.6 * w, er = 0.15 * w, pr = 0.078 * w;
  const eyeY = ly - 0.285 * w, barY = ly + 0.24 * w;
  const barX = (i: number) => lx - 0.5 * w + w * (i + 0.5) / 6;
  const lay = (s: React.ReactNode) => (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>{s}</svg>
  );
  return (
    <div style={{ position: 'absolute', inset: 0, width: W, height: H }}>
      <Stock w={W} h={H} colour="#00000000" seed={1}>
        <Pass ink={c0} seed={1}>
          {lay(
            <>
              <rect x={lx - w / 2} y={ly - hw / 2} width={w} height={hw} rx={0.07 * w} />
              {eyes > 0 && (
                <>
                  <circle cx={lx - 0.137 * w} cy={eyeY} r={er} fill="#fff" />
                  <circle cx={lx + 0.137 * w} cy={eyeY} r={er} fill="#fff" />
                </>
              )}
            </>
          )}
        </Pass>
        {/* the Thing lies on paper of its own: opaque white so the sky cannot show through the whites */}
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
          {eyes > 0 && (
            <>
              <circle cx={lx - 0.137 * w} cy={eyeY} r={er} fill="#fff" />
              <circle cx={lx + 0.137 * w} cy={eyeY} r={er} fill="#fff" />
            </>
          )}
        </svg>
        <Pass ink={c1} seed={2} style={pink < 1 ? { clipPath: `inset(0 0 0 ${(1 - pink) * 100}%)` } : undefined}>
          {lay(
            <>
              {FULL.map((hh, i) => (
                <rect key={i} x={barX(i) - 0.05 * w} y={barY - hh * w * bars[i]} width={0.1 * w} height={hh * w * bars[i]} />
              ))}
              {fins > 0 && (
                <>
                  <polygon points={`${lx - w / 2},${ly} ${lx - 0.65 * w},${ly + 0.37 * w} ${lx - w / 2},${ly + 0.28 * w}`} />
                  <polygon points={`${lx + w / 2},${ly} ${lx + 0.65 * w},${ly + 0.37 * w} ${lx + w / 2},${ly + 0.28 * w}`} />
                </>
              )}
            </>
          )}
        </Pass>
        <Pass ink={c2} seed={3}>
          {lay(
            <>
              {fins > 0 && (
                <>
                  <polygon points={`${lx - w / 2},${ly} ${lx - 0.65 * w},${ly + 0.37 * w} ${lx - w / 2},${ly + 0.28 * w}`} fill="none" stroke="#000" strokeWidth={w * 0.018} />
                  <polygon points={`${lx + w / 2},${ly} ${lx + 0.65 * w},${ly + 0.37 * w} ${lx + w / 2},${ly + 0.28 * w}`} fill="none" stroke="#000" strokeWidth={w * 0.018} />
                </>
              )}
              <rect x={lx - w / 2} y={ly - hw / 2} width={w} height={hw} rx={0.07 * w} fill="none" stroke="#000" strokeWidth={w * 0.02} />
              {eyes > 0 && (
                <>
                  <circle cx={lx - 0.137 * w} cy={eyeY} r={er} fill="none" stroke="#000" strokeWidth={w * 0.014} />
                  <circle cx={lx + 0.137 * w} cy={eyeY} r={er} fill="none" stroke="#000" strokeWidth={w * 0.014} />
                  {lids < 0.5 ? (
                    <>
                      <circle cx={lx - 0.137 * w + look[0] * 0.066 * w} cy={eyeY + look[1] * 0.066 * w} r={pr} />
                      <circle cx={lx + 0.137 * w + look[0] * 0.066 * w} cy={eyeY + look[1] * 0.066 * w} r={pr} />
                    </>
                  ) : (
                    <>
                      <path d={`M${lx - 0.137 * w - er * 0.7},${eyeY} Q${lx - 0.137 * w},${eyeY + er * 0.5} ${lx - 0.137 * w + er * 0.7},${eyeY}`} fill="none" stroke="#000" strokeWidth={w * 0.016} />
                      <path d={`M${lx + 0.137 * w - er * 0.7},${eyeY} Q${lx + 0.137 * w},${eyeY + er * 0.5} ${lx + 0.137 * w + er * 0.7},${eyeY}`} fill="none" stroke="#000" strokeWidth={w * 0.016} />
                    </>
                  )}
                </>
              )}
            </>
          )}
        </Pass>
      </Stock>
    </div>
  );
}

const DARK = '#10131c';
/** sky dots: big at the top, finer downwards, none below 0.65 of the sheet */
const skyTone = (_x: number, y: number) => (y > 0.65 ? 0 : 0.95 * (1 - y / 0.65) ** 0.8);
export function Ground({ t }: { t: number }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Stock w={1920} h={1080} colour={PAPER} seed={1}>
        <Pass ink={PINK} seed={2}>
          <Dots w={1920} h={1080} angle={22} pitch={14} tone={skyTone} />
        </Pass>
        <Pass ink={BLUE} seed={3}>
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
            {Array.from({ length: 26 }, (_, i) => (
              <circle key={i} cx={140 + rand(i) * 1640} cy={70 + rand(i + 40) * 560} r={3 + rand(i + 80) * 4} />
            ))}
          </svg>
        </Pass>
      </Stock>
    </div>
  );
}

const roll = (t: number, at: number) => ease.move(clamp((t - at) / RD));

export default scene({
  sound: () => {
    const out: any[] = [];
    [R0, R1, R2].forEach((at, i) => {
      out.push(rub(at, at + RD, 'cloth', (t) => (i === 1 ? lerp(1, 0, roll(t, at)) : roll(t, at)), { gain: 0.8 }));
      out.push(strike(at + RD, 'wood', { size: 0.8, force: 0.7, semi: [0, 4, 2][i] }));
    });
    for (const [from, to] of [[PRESS, HANG], [FALL, KNOCK]] as [number, number][]) {
      for (let i = 0; from + i / 12 < to; i++) {
        const at = from + i / 12;
        out.push(strike(at, 'paper', { size: 0.35, force: 0.75, gain: 0.9 }));
        if (i % 6 === 0) {
          out.push(strike(at, 'skin', { size: 0.85, force: 0.95 }));
          out.push(strike(at, 'wood', { size: 0.7, force: 0.9 }));
        }
      }
    }
    NOTES.forEach((n, i) => out.push(strike(n, 'wood', { size: 0.45, force: 0.6, semi: SEMI[i] })));
    out.push(tone(FALL, KNOCK, {
      level: (t) => clamp((t - FALL) / 0.4) * (1 - clamp((t - KNOCK + 0.15) / 0.15)),
      pitch: (t) => lerp(12, -12, clamp((t - FALL) / (KNOCK - FALL))),
      edge: 0.4, gain: 0.35,
    }));
    out.push(strike(KNOCK, 'paper', { size: 0.9, force: 0.7 }));
    out.push(strike(TEAR, 'paper', { size: 1, force: 0.85 }));
    out.push(rub(TEAR, TEAR + 0.4, 'paper', () => 0.5, { gain: 0.6 }));
    return out;
  },
  music: () => ({
    chords: [[0, [0, 4, 7]], [PRESS, [5, 9, 12]], [FALL, [0, 4, 7, 12]]] as [number, number[]][],
    energy: [[0, 0], [PRESS, 2], [FALL, 3], [KNOCK, 1]] as [number, number][],
    hush: [[HANG, HANG + 0.6]] as [number, number][],
    fader: [[0, 2.5], [9, 2.5]] as [number, number][],
  }),
  draw: ({ t, now, f }) => {
    const h = held(now, 12);
    const sheet = 1 + (Math.floor(h * 4) % 5);
    const p0 = roll(t, R0), p1 = roll(t, R1), p2 = roll(t, R2);
    const k = NOTES.filter((n) => h >= n).length;
    const ink = (i: number) => [YELLOW, PINK, BLUE][(i + k) % 3];

    const crouch = 1 - ease.move(clamp((h - PRESS) / 0.5));
    const leap = ease.move(clamp((h - PRESS - 0.5) / (HANG - PRESS - 0.5)));
    const spin = 360 * ease.move(clamp((leap - 0.25) / 0.5));
    const fall = clamp((now - FALL) / (KNOCK - FALL));
    const fallEase = ease.expo(fall);
    const scale = lerp(1, 4.25, fallEase);
    const thingY = lerp(THING_Y, 540, fallEase);
    const thingW = THING_W * scale;
    const look: [number, number] = fall > 0 ? [0, 0] : [0, -0.2 * (1 - crouch)];
    const bars = fall > 0 ? [1, 1, 1, 1, 1, 1] : FULL.map((_, i) => lerp(0.2, [0.85, 0.6, 0.75, 0.95, 0.7, 1][i], clamp((h - NOTES[i]) / 0.2)));
    const squash = 1 - 0.35 * crouch;

    const zoom = fall > 0 ? lerp(1, 4.25, fallEase) : 1;
    const zoomY = (yy: number) => 540 + (yy - 540) * zoom;

    const thing = (
      <div style={{ position: 'absolute', inset: 0, transformOrigin: `${THING_X}px ${thingY}px`, transform: `rotate(${spin}deg) scaleY(${squash})` }}>
        <Thing t={h} x={THING_X} y={thingY} w={thingW} bars={bars} look={look} inks={[ink(0), ink(1), ink(2)]} pink={p1} />
      </div>
    );

    /** the pink plate: sky of dots, with holes where the moon, the window and the eyes are; dots only in the sun's lower half */
    const pinkTone = (u: number, v: number) => {
      const px = u * f.w, py = v * f.h;
      const sx = px - SUN[0], sy = py - SUN[1];
      if (sx * sx + sy * sy < SUN[2] * SUN[2] && sy < 0) return 0;
      const mx = px - MOON_CX, my = py - MOON_CY;
      if (mx * mx + my * my < MOON_R * MOON_R) return 0;
      if (Math.abs(px - THING_X) < 0.5 * THING_W && Math.abs(py - THING_Y) < 0.3 * THING_W) return 0;
      const eyY = THING_Y - 0.285 * THING_W;
      const ex1 = px - (THING_X - 0.137 * THING_W), ey1 = py - eyY;
      if (ex1 * ex1 + ey1 * ey1 < 0.15 * THING_W * 0.15 * THING_W) return 0;
      const ex2 = px - (THING_X + 0.137 * THING_W);
      if (ex2 * ex2 + ey1 * ey1 < 0.15 * THING_W * 0.15 * THING_W) return 0;
      return skyTone(u, v);
    };
    const wordsGone = clamp((now - 7.0) / 0.4);
    const poster = (
      <div style={{ position: 'absolute', inset: 0 }}>
        <Stock w={f.w} h={f.h} seed={sheet}>
          <Pass ink={ink(0)} off={misprint(sheet, 0)} to={[0, p0]} seed={sheet}>
            <svg width={f.w} height={f.h} style={{ position: 'absolute', inset: 0 }}>
              <circle cx={SUN[0]} cy={zoomY(SUN[1])} r={SUN[2] * zoom} />
              <circle cx={MOON_CX} cy={zoomY(MOON_CY)} r={MOON_R * zoom} />
            </svg>
          </Pass>
          <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${(1 - p1) * 100}%)` }}>
            <Pass ink={ink(1)} off={misprint(sheet, 1)} seed={sheet + 10}>
              <Dots w={f.w} h={f.h} angle={22} pitch={14} tone={pinkTone} />
            </Pass>
          </div>
          <Pass ink={ink(2)} off={misprint(sheet, 2)} to={[0, p2]} seed={sheet + 20}>
            <svg width={f.w} height={f.h} style={{ position: 'absolute', inset: 0 }}>
              <circle cx={SUN[0]} cy={zoomY(SUN[1])} r={SUN[2] * zoom} fill="none" stroke="#000" strokeWidth={7} />
              <circle cx={MOON_CX} cy={zoomY(MOON_CY)} r={MOON_R * zoom} fill="none" stroke="#000" strokeWidth={7} />
              {Array.from({ length: 26 }, (_, i) => (
                <circle key={i} cx={140 + rand(i) * 1640} cy={70 + rand(i + 40) * 560} r={3 + rand(i + 80) * 4} />
              ))}
            </svg>
            {p2 > 0.12 && wordsGone < 1 && (
              <div style={{ position: 'absolute', left: 100, top: zoomY(640) + 220 * wordsGone, fontSize: (400 / wide('PRINT', BIG)) * 100, lineHeight: 1.1, color: BLUE, ...BIG, opacity: 1 - wordsGone }}>
                PRINT<br />IT.
              </div>
            )}
          </Pass>
        </Stock>
        {thing}
      </div>
    );

    const open = t < KNOCK ? 0 : t < TEAR ? lerp(0, 40, ease.pop(clamp((now - KNOCK) / 0.3))) : lerp(40, 280, ease.pop(clamp((now - TEAR) / 0.5)));
    const bump = 1 + 0.02 * (snap(now, KNOCK) + snap(now, TEAR));

    return (
      <div style={{ position: 'absolute', inset: 0, background: DARK }}>
        {t < RD && (
          <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${p0 * 100}%)` }}>
            <SewGround t={h} />
            <SewThing t={h} x={960} y={560} w={500} bars={[0, 0, 0, 0, 0, 0]} />
          </div>
        )}
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${bump})`, transformOrigin: '960px 540px' }}>
          {t >= KNOCK ? <Torn w={f.w} h={f.h} x={960} y={540} open={open} seed={sheet}>{poster}</Torn> : poster}
        </div>
        {p0 < 1 && <Roller x={lerp(0, f.w, p0)} h={f.h} ink={YELLOW} />}
        {t > R1 && p1 < 1 && <Roller x={lerp(f.w, 0, p1)} h={f.h} ink={PINK} />}
        {t > R2 && p2 < 1 && <Roller x={lerp(0, f.w, p2)} h={f.h} ink={BLUE} />}
      </div>
    );
  },
});
