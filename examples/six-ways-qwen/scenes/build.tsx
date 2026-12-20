// Shot 4, "build": a small cut-card set on a table at night, under one warm lamp. One unit is a few centimetres; the camera stands at z 60 and looks
// at 0,0, so 1 unit is 100 px and the middle of the frame is (0, 0). Hands move things 12 times a second (k), the poster and the drips run on plain t.
import { air, clamp, ease, held, lerp, prog, rand, scene, strike, Pour, Torn } from 'mgs';
import { Cut, flicker, Lamp, Letters, Made, Puff, Rod, Thread, Three, touch, View } from 'mgs/3d';
import { Ground as PosterGround, Thing as PosterThing } from './print';

const NAVY = '#1B2A5C', CARD = '#F4EEE1', EDGE = '#E08A63', TEAL = '#2A8A80', PINK = '#FF5E93';
const TEAR = 0.9, SET = 2.0, WORD = 2.2, FINS = [3.2, 3.6, 4.0], TUNE = [4.5, 4.75, 5.0, 5.25, 5.5, 6.0];
const ANS = 6.5, PUFF_T = 8.0, DROP = 10.4, POUR = 10.8;
const SEMI = [0, 4, 2, 9, 7, 12], HT = [0.144, 0.223, 0.18, 0.31, 0.26, 0.36];
const W = 7, TABLE_Y = -3.6, PAD_TOP = -3.25, THING_X = -0.8, THING_Y = -0.5;
const TX = 4.2;

const swingEnd = 0.5 * Math.sin((SET - TEAR) * 3.4) * Math.exp(-(SET - TEAR) * 0.9);
const thingX = (t: number) => t < TEAR ? 0 : t < SET ? 0.5 * Math.sin((t - TEAR) * 3.4) * Math.exp(-(t - TEAR) * 0.9) : lerp(swingEnd, THING_X, ease.move(clamp((t - SET) / 0.35)));
const thingY = (t: number) => lerp(0, THING_Y, ease.move(clamp((t - TEAR) / (SET - TEAR))));
const barAt = (i: number) => TUNE[i] + 0.14;
const barLevel = (i: number, t: number) => {
  let v = lerp(0.2, 1, prog(t, TUNE[i], 0.14, ease.move));
  if (i > 0) v = lerp(v, 0.2, prog(t, ANS + (5 - i) * 0.25, 0.14, ease.move));
  if (i === 0) v += 0.06 * Math.sin(t * 42) * (t > 7.9 && t < 8.06 ? 1 : 0);
  return clamp(v);
};
const lampOn = (i: number, t: number) => prog(t, barAt(i), 0.12, ease.pop) * (1 - prog(t, ANS + (5 - i) * 0.25 + 0.02, 0.1, ease.move));
const mix = (a: string, b: string, p: number) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), p)).toString(16).padStart(2, '0')).join('');
const rect = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const disc = (r: number, n = 24) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r] as [number, number]);
const hillShape = (baseY: number, amp: number, freq: number, phase: number): [number, number][] => {
  const pts: [number, number][] = [[-16, baseY - 3]];
  for (let i = 0; i <= 40; i++) pts.push([-16 + i * 0.8, baseY + amp * (0.5 + 0.5 * Math.sin((-16 + i * 0.8) * freq + phase))]);
  pts.push([16, baseY - 3]);
  return pts;
};

export interface ThingProps { t: number; x: number; y: number; w: number; look?: [number, number]; lids?: number; bars?: number[]; eyes?: number; fins?: number; }

export function Thing(p: ThingProps) {
  const { t, x, y, w, look = [0, 0], lids = 0, bars = [0, 0, 0, 0, 0, 0], eyes = 1, fins = 0 } = p;
  const k = held(t), u = w / 100, px = (x - 960) / 100, py = (540 - y) / 100, a = u / 2, b = u * 0.3;
  const j = touch(Math.round(k * 12), 11, 0.008), wob = 0.05 * Math.sin(k * 9), finScale = clamp(fins);
  return (
    <Three f={{ w: 1920, h: 1080 }} t={t}>
      <View f={{ w: 1920, h: 1080 }} fov={10.29} at={[0, 0, 60]} to={[0, 0, 0]} />
      <hemisphereLight args={['#6B7EAE', '#3A2A1A', 0.6]} />
      <Lamp at={[-5, 6, 8]} to={[0, 0, 0]} power={3.0 * flicker(Math.round(k * 12), 0.04)} color="#FFE3BD" size={6} spread={1.2} shadows={0} />
      <group position={[px + j.position[0], py + j.position[1], 0]} rotation={[0, 0, j.rotation[2]]}>
        <Cut shape={rect(-a, -b, a, b)} thick={0.09} color={CARD} edge={EDGE} of="card" />
        {[...Array(6)].map((_, i) => {
          const h = HT[i] * u * clamp(bars[i]), bx = -a + u * (i + 0.5) / 6, y0 = -0.24 * u;
          return h > 0.01 ? <Cut key={i} shape={rect(bx - 0.05 * u, y0, bx + 0.05 * u, y0 + h)} thick={0.04} color={TEAL} position={[0, 0, 0.06]} /> : null;
        })}
        {eyes > 0 && [-1, 1].map((s) => (
          <group key={s} position={[s * 0.137 * u, 0.285 * u, s > 0 ? 0.14 : 0.1]}>
            <Thread through={[[0, 0, -0.05], [0, 1.6, -0.4]]} r={0.006} />
            <group rotation={[0, 0, wob * s]}>
              <Cut shape={disc(0.15 * u)} thick={0.03} color="#FBF6EA" edge={EDGE} of="card" />
              <mesh position={[look[0] * 0.066 * u, -look[1] * 0.066 * u, 0.03]}><circleGeometry args={[0.078 * u, 20]} /><Made of="paper" color="#2B2420" /></mesh>
              {lids > 0 && (
                <group position={[0, 0.15 * u * (1 - lids), 0.05]} scale={[1, Math.max(lids, 0.01), 1]}>
                  <mesh><circleGeometry args={[0.16 * u, 24]} /><Made of="card" color={CARD} /></mesh>
                </group>
              )}
            </group>
          </group>
        ))}
        {fins > 0 && [-1, 1].map((s) => (
          <group key={s} position={[s * a, 0, 0]} scale={[s * finScale, finScale, 1]}>
            <Cut shape={[[0, 0], [0.15 * u, -0.37 * u], [0, -0.28 * u]]} thick={0.05} color={EDGE} of="card" />
          </group>
        ))}
        {fins > 0.5 && <Cut shape={[[-0.11 * u, -b], [0.11 * u, -b], [0.07 * u, -b - 0.09 * u], [-0.07 * u, -b - 0.09 * u]]} thick={0.03} color="#C9C6BC" of="foil" position={[0, 0, 0.05]} />}
      </group>
    </Three>
  );
}

// the set, once: sky, hills, cotton, the wooden table, the pad and the tower of six paper lamps
function Stage({ t }: { t: number }) {
  return (
    <>
      <hemisphereLight args={['#6B7EAE', '#3A2A1A', 1.0]} />
      <Lamp at={[-4, 8, 10]} to={[0, -1, 0]} power={4.5 * flicker(Math.round(held(t) * 12), 0.04)} color="#FFE3BD" size={8} spread={1.4} shadows={4} />
      <mesh position={[0, 0, -8]}><planeGeometry args={[30, 16]} /><Made of="paper" color={NAVY} over={[30, 16]} /></mesh>
      {[...Array(46)].map((_, i) => <mesh key={i} position={[-9 + rand(i) * 18, -2 + rand(i + 90) * 7, -7.6]}><circleGeometry args={[0.02 + rand(i + 40) * 0.02, 8]} /><Made of="paper" color="#F4EEE1" glow={0.5} light="#FFF3D2" /></mesh>)}
      <mesh position={[-5.5, 3.0, -7]}><circleGeometry args={[0.55, 40]} /><Made of="paper" color="#EFE3BE" glow={0.25} light="#FFE9B0" /></mesh>
      <Cut shape={hillShape(-3.0, 2.8, 0.4, 0.5)} color="#2E5E4E" edge="#3A7A62" of="card" position={[0, 0, -5]} thick={0.06} />
      <Cut shape={hillShape(-3.4, 2.2, 0.55, 2.1)} color="#275A63" edge="#347A7A" of="card" position={[0, 0, -4]} thick={0.06} />
      <group position={[-4.0, 2.0, -3]}><Puff seed={1} size={1.3} color="#E8E4D8" /><Puff seed={5} size={0.9} position={[0.9, -0.15, 0]} /></group>
      <group position={[3.8, 2.8, -3]}><Puff seed={3} size={1.1} color="#E8E4D8" /><Puff seed={7} size={0.7} position={[-0.8, -0.1, 0]} /></group>
      <Cut shape={rect(-16, -6.6, 16, TABLE_Y)} color="#6A4B33" of="wood" position={[0, 0, 0]} thick={0.15} />
      <Cut shape={[[-1.5, TABLE_Y], [1.5, TABLE_Y], [1.5, PAD_TOP - 0.16], [1.1, PAD_TOP], [-1.1, PAD_TOP], [-1.5, PAD_TOP - 0.16]]} color="#8A6440" of="wood" position={[THING_X, 0, 0.1]} thick={0.12} />
      <Cut shape={rect(TX - 0.04, TABLE_Y, TX + 0.04, 2.2)} color="#7A5A3C" of="wood" position={[0, 0, -0.3]} thick={0.08} />
      {[...Array(6)].map((_, i) => (
        <group key={i} position={[TX - 0.5, -2.2 + i * 0.7, -0.2]}>
          <Rod a={[0.46, 0, 0]} b={[0, 0, 0]} r={0.018} color="#7A5A3C" />
          <mesh><circleGeometry args={[0.25, 24]} /><Made of="paper" color={mix('#8C8F99', '#FFE9A8', lampOn(i, t))} glow={0.95 * lampOn(i, t)} light="#FFD08A" /></mesh>
        </group>
      ))}
    </>
  );
}

export function Ground({ t }: { t: number }) {
  return (
    <div style={{ position: 'absolute', inset: 0, background: NAVY }}>
      <Three f={{ w: 1920, h: 1080 }} t={t}><View f={{ w: 1920, h: 1080 }} fov={10.29} at={[0, 0, 60]} to={[0, 0, 0]} /><Stage t={t} /></Three>
    </div>
  );
}

export default scene({
  sound: () => [
    air(0, TEAR, (tt) => tt / TEAR, { size: 0.8, gain: 0.4 }),
    ...[0.12, 0.34, 0.55, 0.76].map((a, i) => strike(a, 'paper', { size: 0.5, force: 0.4 + i * 0.05 })),
    air(TEAR, SET, (tt) => thingX(tt) / 19, { size: 0.4 }),
    strike(SET, 'wood', { size: 0.6, force: 0.7 }),
    ...[...'Build it.'].map((_, i) => strike(WORD + i * 0.1, 'wood', { size: 0.35, force: 0.5, semi: [0, 2, 4, 5, 7, 9, 11, 12, 14][i], x: 0.4 + i * 0.02 })),
    ...[FINS[0], FINS[1]].map((a) => strike(a, 'paper', { size: 0.4, force: 0.55 })),
    strike(FINS[2], 'glass', { size: 0.2, force: 0.5 }),
    ...SEMI.map((s, i) => strike(barAt(i), 'tine', { semi: s, size: 0.3, force: 0.6, x: 0.42 + i * 0.03 })),
    ...[12, 7, 9, 2, 4].map((s, i) => strike(ANS + i * 0.25 + 0.14, 'tine', { semi: s, size: 0.3, force: 0.45, x: 0.42 + (5 - i) * 0.03 })),
    strike(PUFF_T, 'paper', { size: 0.25, force: 0.22 }),
    ...[8.6, 9.05, 9.35, 9.6, 9.8].map((a, i) => strike(a, 'wood', { size: 0.2, force: 0.3 - i * 0.04 })),
    strike(DROP, 'bubble', { size: 0.4, force: 0.5 }),
    strike(POUR, 'bubble', { size: 0.7, force: 0.8 }),
  ],
  music: () => ({ chords: [[0, [0, 4, 7]], [8.2, [0, 4, 7]], [POUR, [0, 4, 7]]], energy: [[0, 1], [8.0, 0], [POUR, 3]], hush: [[8.05, 10.35]] }),
  draw: ({ t, now, f }) => {
    const k = held(now), n = Math.round(k * 12);
    const tx = thingX(t), ty = thingY(t), w = 700;
    const px = 960 + tx * 100, py = 540 - ty * 100;
    const gap = t < TEAR ? lerp(140, 300, ease.move(clamp(t / TEAR))) : 300 + 600 * ease.exit(clamp((t - TEAR) / 1.2));
    const fall = t < TEAR ? 0 : ease.exit(clamp((t - TEAR) / 1.6));
    const bars = [...Array(6)].map((_, i) => barLevel(i, t));
    const look: [number, number] = t < 8.0 ? [0, 0] : t < 9.4 ? [0, 0.9] : t < DROP ? [0, -0.6] : [0, -1];
    const lids = t > 9.7 && t < 9.9 ? Math.sin(((t - 9.7) / 0.2) * Math.PI) : 0;
    const finGrow = Math.min(prog(k, FINS[0], 0.3, ease.pop), prog(k, FINS[1], 0.3, ease.pop));
    const finFall = prog(t, 8.2, 1.6, ease.exit);
    const cotton = prog(t, PUFF_T, 1.4, ease.move);
    const pourLevel = t >= POUR ? lerp(-0.2, 1.2, clamp((t - POUR) / 1.2) ** 0.6) : -0.2;

    return (
      <div style={{ position: 'absolute', inset: 0, background: NAVY }}>
        <Three f={f} t={t}>
          <View f={f} fov={10.29} at={[0, 0, 60]} to={[0, 0, 0]} />
          <Stage t={now} />
          {t > TEAR && t < 2.2 && <Thread through={[[tx, ty + 0.9, 0], [tx, 5.4, -6]]} r={0.008} />}
          {t > TEAR && t < 2.2 && <Thread through={[[tx + 0.7, ty + 0.9, 0], [tx + 0.7, 5.4, -6]]} r={0.008} />}
          {t > 8.2 && <group position={[lerp(THING_X - 1.1, -3.6, finFall), lerp(PAD_TOP - 0.6, TABLE_Y + 0.4, finFall), 0.2]} rotation={[0, 0, finFall < 1 ? finFall * 9 : 0.4 * Math.sin(k * 14) * (1 - finFall)]}><Cut shape={[[0, 0], [0.4, -0.95], [0, -0.73]]} thick={0.05} color={EDGE} /></group>}
          {cotton > 0 && cotton < 1 && <Puff seed={9} size={0.3} position={[lerp(THING_X, THING_X - 1.1, cotton), lerp(PAD_TOP - 0.7, TABLE_Y + 0.35, cotton), 0.4]} />}
          {k > WORD && <Letters text="Build it." size={1.35} color={(l) => [EDGE, TEAL, '#E7AE3F', CARD][l.i % 4]} position={[0, -4.6, 2.0]} each={(l) => (k < WORD + l.i * 0.1 ? null : { rotation: [-(1 - ease.pop(clamp((k - WORD - l.i * 0.1) / 0.22))) * 1.4, 0, 0] })} />}
        </Three>
        <Thing t={k} x={px} y={py} w={w} look={look} lids={lids} bars={bars} eyes={1} fins={finGrow} />
        {t < 2.6 && (
          <Torn w={f.w} h={f.h} x={960} y={540} open={gap} fall={fall} seed={5}>
            <div style={{ position: 'absolute', inset: 0 }}>
              <PosterGround t={0} />
              <PosterThing t={0} x={960} y={540} w={1920} look={[0, 0]} lids={0} bars={[1, 1, 1, 1, 1, 1]} eyes={1} />
            </div>
          </Torn>
        )}
        {t > DROP && t < POUR + 0.3 && <div style={{ position: 'absolute', left: px - 22, top: lerp(-60, py - 170, ease.move(clamp((t - DROP) / 0.34))), width: 44, height: 44, borderRadius: '50%', background: PINK, boxShadow: 'inset -6px -8px 10px rgba(140,20,60,.5), inset 6px 6px 8px rgba(255,255,255,.6)' }} />}
        {t >= POUR && <Pour w={f.w} h={f.h} t={t} level={pourLevel} colours={[PINK, '#FF8FB4', '#FFB3D1']} drips={11} thick={1.2} shine={1.3} seed={3} />}
      </div>
    );
  },
});
