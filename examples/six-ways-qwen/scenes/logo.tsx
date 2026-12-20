import { clamp, ease, flow, glow, prog, scene, strike, Text } from 'mgs';
import lockup from './lockup.svg';

const ACID = '#D7FF3A';
const PUP = '#000000';

const L1 = 0.3; // left eye lights
const L2 = 0.65; // right eye lights
const P1 = 1.2; // left pupil drops
const P2 = 1.4; // right pupil drops
const RISE = 1.9; // eyes rise onto the lockup, name uncovered below
const TAG = 2.8; // tagline
const SMALL = 3.6; // small line
const BLINK = 6.9; // one blink

const LOCK_W = 1000; // lockup shown 1000 px wide
const LOCK_TOP = 130; // its top near y = 130
const SC = LOCK_W / 2313; // file is 2313 wide, 1052 high
const LOCK_H = 1052 * SC;
const EYE_CY = LOCK_TOP + 324 * SC; // lockup eye pair middle
const EYE_R = 82; // lockup eye radius, scaled
const EYE_DX = 72; // eye centres either side of the middle
const EYE_BOT = LOCK_TOP + (324 + 189.5) * SC; // bottom of the lockup's eye band

const W = 520; // my eyes' window width
const R0 = 0.15 * W; // my eye radius before the rise
const Y0 = 528; // where the eyes light up

const lit = (t: number) => 0.55 * prog(t, L1, 0.34, ease.move) + 0.45 * prog(t, L2, 0.34, ease.move);
const glowLevel = (t: number) => lit(t) * (1 - prog(t, 0.85, 0.35));
const rise = (t: number) => prog(t, RISE, 1.0, ease.camera);
const fall = (p: number) => (p <= 0 ? 0 : 1 - Math.exp(-8 * p) * Math.cos(12 * p));
const lid = (t: number) => clamp(prog(t, BLINK, 0.12, ease.move) - prog(t, BLINK + 0.14, 0.22, ease.move));
const chord = (t: number) => 0.9 * prog(t, RISE, 0.7, ease.move) * (1 - prog(t, 6.3, 1.7, ease.move));

function Eye({ cx, cy, r, on, off, pupil, l }: { cx: number; cy: number; r: number; on: number; off: [number, number]; pupil: number; l: number }) {
  const pr = 0.52 * r;
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - r,
        top: cy - r,
        width: 2 * r,
        height: 2 * r,
        borderRadius: '50%',
        overflow: 'hidden',
        background: '#000',
      }}
    >
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: ACID, opacity: on }} />
      <div
        style={{
          position: 'absolute',
          width: 2 * pr,
          height: 2 * pr,
          borderRadius: '50%',
          background: PUP,
          left: r - pr + off[0],
          top: r - pr + off[1],
          opacity: pupil > 0 ? 1 : 0,
        }}
      />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 2 * r * l, background: '#000' }} />
    </div>
  );
}

export default scene({
  sound: ({ len }) => [
    strike(L1, 'glass', { semi: 0, size: 0.5, force: 0.55, ring: 1.4 }),
    strike(L2, 'glass', { semi: 7, size: 0.5, force: 0.5, ring: 1.4 }),
    strike(P1, 'plastic', { semi: 12, size: 0.12, force: 0.3 }),
    strike(P2, 'plastic', { semi: 19, size: 0.12, force: 0.28 }),
    glow(RISE, len, chord, { tones: [0, 5, 7, 12], gain: 0.5 }),
    strike(BLINK, 'felt', { size: 0.1, force: 0.18, semi: 24, gain: 0.5 }),
  ],
  music: () => ({
    chords: [
      [0, [0, 7, 12]],
      [RISE, [0, 5, 7, 12, 16]],
    ],
    final: RISE,
    energy: [
      [0, 0],
      [RISE, 1],
      [BLINK, 0],
    ],
    hush: [[0, 1.8]],
  }),
  draw: ({ t, f }) => {
    const p = rise(t);
    const y = flow(t, [[0, Y0], [RISE, Y0], [RISE + 1.0, EYE_CY]]);
    const r = 78 + (EYE_R - 78) * p;
    const dx = 71.2 + (EYE_DX - 71.2) * p;
    const leftDrop = fall(prog(t, P1, 0.46));
    const rightDrop = fall(prog(t, P2, 0.46));
    const mine = 1; // my eyes stay: they sit exactly where the file's eyes are, whose band stays clipped out
    const l = lid(t);
    const tagIn = prog(t, TAG, 0.4, ease.camera);
    const smallIn = prog(t, SMALL, 0.35, ease.camera);
    const reveal = p * (LOCK_H - (EYE_BOT - LOCK_TOP)); // the name uncovered downward
    return (
      <div style={{ position: 'absolute', inset: 0, background: '#000' }}>
        {t >= L1 && (
          <div
            data-scenery=""
            style={{
              position: 'absolute',
              left: 960 - 260,
              top: y - 260,
              width: 520,
              height: 520,
              borderRadius: '50%',
              background: `radial-gradient(circle, rgba(215,255,58,${0.22 * glowLevel(t)}) 0%, rgba(0,0,0,0) 62%)`,
            }}
          />
        )}
        {t >= RISE && (
          <div
            data-scenery=""
            style={{
              position: 'absolute',
              left: 960 - LOCK_W / 2,
              top: LOCK_TOP,
              width: LOCK_W,
              height: LOCK_H,
              clipPath: `inset(${EYE_BOT - LOCK_TOP}px 0 ${LOCK_H - (EYE_BOT - LOCK_TOP) - reveal}px 0)`,
            }}
          >
            <img src={lockup} style={{ width: LOCK_W, display: 'block' }} />
          </div>
        )}
        {mine > 0 && (
          <div style={{ opacity: mine }}>
            {t >= L1 && (
              <Eye cx={960 - dx} cy={y} r={r} on={prog(t, L1, 0.34, ease.move)} pupil={leftDrop} off={[0.34 * r * leftDrop, -0.34 * r * leftDrop]} l={l} />
            )}
            {t >= L2 && (
              <Eye cx={960 + dx} cy={y} r={r} on={prog(t, L2, 0.34, ease.move)} pupil={rightDrop} off={[-0.3 * r * rightDrop, 0.34 * r * rightDrop]} l={l} />
            )}
          </div>
        )}
        {l > 0 && (
          <div
            data-scenery=""
            style={{
              position: 'absolute',
              left: 960 - EYE_DX - EYE_R - 6,
              top: EYE_CY - EYE_R - 6,
              width: 2 * (EYE_DX + EYE_R + 6),
              height: (2 * EYE_R + 12) * l,
              background: '#000',
            }}
          />
        )}
        {t >= TAG && (
          <div style={{ position: 'absolute', left: 96, right: 96, top: 660, textAlign: 'center', opacity: tagIn, transform: `translateY(${(1 - tagIn) * 34}px)` }}>
            <Text size={60} weight={600} color="#FFFFFF" font="Instrument Sans" track={-0.02}>
              Launch films in any style you can name.
            </Text>
          </div>
        )}
        {t >= SMALL && (
          <div style={{ position: 'absolute', left: 96, right: 96, top: 800, textAlign: 'center', opacity: smallIn, transform: `translateY(${(1 - smallIn) * 26}px)` }}>
              <Text size={40} weight={500} color="#A3A8B2" font="Instrument Sans" track={0.01}>
              Coming soon to Chumps Lab
            </Text>
          </div>
        )}
      </div>
    );
  },
});
