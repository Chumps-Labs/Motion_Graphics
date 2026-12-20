import { air, Balls, CutOut, ease, Flare, glow, held, hit, Leak, prog, rand, scene, Silk, strike, tone, wide, type Ball, clamp } from 'mgs';
import { AreaLight, memo, slab, THREE, Three, View } from 'mgs/3d';
import { type ReactNode } from 'react';

const FRAME = { w: 1920, h: 1080 } as any;

export interface ThingProps {
  t: number;
  x: number; y: number;
  w: number;
  look?: [number, number];
  lids?: number;
  bars?: number[];
  eyes?: number;
  fins?: number;
  tanks?: number; // 1 (default): six tanks with fuel; 0: none, just the smooth balloon
}

const FULL = [0.144, 0.223, 0.18, 0.31, 0.26, 0.36];

export function Thing({ t, x, y, w, look = [0, 0], lids = 0, bars = [0, 0, 0, 0, 0, 0], eyes = 1, fins = 0, tanks = 1 }: ThingProps) {
  const u = w / 100;
  const body = memo('body', () => slab(1, 0.6, 0.07, 0.3, 0.05));
  const fin = memo('fin', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(-0.15, -0.37); s.lineTo(0, -0.28); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4 });
  });
  const WET = { color: '#FFD3E4', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 };
  const cx = (x - 960) / 100, cy = -(y - 540) / 100;
  return (
    <Three f={FRAME} t={t} style={{ position: 'absolute', inset: 0 }}>
      <View f={FRAME} fov={10.29} at={[0, 0, 60]} to={[0, 0, 0]} />
      <AreaLight at={[-4, 5, 6]} to={[cx, cy, 0]} w={7} h={4} power={16} color="#ffffff" />
      <AreaLight at={[5, -2, 6]} to={[cx, cy, 0]} w={2} h={8} power={7} color="#ffeef5" />
      <group position={[cx, cy, 0]}>
        {fins > 0 &&
          ([0, 1] as const).map((s) => (
            <mesh key={s} geometry={fin} position={[(s ? 0.5 : -0.5) * u, 0, -0.02]} scale={[(s ? -u : u) * fins, u * fins, u * fins]}>
              <meshPhysicalMaterial color="#FF7A1A" roughness={0.12} metalness={0.1} clearcoat={1} clearcoatRoughness={0.05} />
            </mesh>
          ))}
        <mesh geometry={body} scale={[u, u, u]}><meshPhysicalMaterial {...WET} /></mesh>
        {eyes > 0 &&
          [-1, 1].map((s) => (
            <group key={s} position={[s * 0.137 * u, 0.285 * u, 0.18 * u]}>
              <mesh><sphereGeometry args={[0.15 * u, 48, 32]} /><meshPhysicalMaterial color="#ffffff" roughness={0.08} clearcoat={1} /></mesh>
              <mesh position={[look[0] * 0.066 * u, -look[1] * 0.066 * u, 0.11 * u]}><sphereGeometry args={[0.078 * u, 32, 24]} /><meshPhysicalMaterial color="#20101a" roughness={0.05} clearcoat={1} /></mesh>
              {lids > 0.02 && (
                <mesh position={[0, 0.15 * u * (1 - lids), 0.17 * u]} scale={[1, lids, 1]}>
                  <circleGeometry args={[0.15 * u, 48]} />
                  <meshStandardMaterial color="#FF7FB0" roughness={0.45} />
                </mesh>
              )}
            </group>
          ))}
        {tanks > 0 && bars.map((b, i) => {
          const bx = (-0.5 + (i + 0.5) / 6) * u, by = -0.24 * u, H = FULL[i] * u, r = 0.05 * u;
          return (
            <group key={i} position={[bx, by, 0.17 * u]}>
              <mesh position={[0, H / 2, 0]}><capsuleGeometry args={[r, Math.max(0.01, H - 2 * r), 16, 32]} /><meshPhysicalMaterial color="#3A1026" roughness={0.05} clearcoat={1} transparent opacity={0.3} /></mesh>
              {b > 0.001 && (
                <group position={[0, r + (H - 2 * r) * b / 2, r * 0.55]}>
                  <mesh><cylinderGeometry args={[r * 0.72, r * 0.72, Math.max(0.001, (H - 2 * r) * b), 24]} /><meshStandardMaterial color="#FF4E14" emissive="#FF4E14" emissiveIntensity={2.6} /></mesh>
                  <mesh position={[0, (H - 2 * r) * b / 2, 0]}><sphereGeometry args={[r * 0.72, 24, 12]} /><meshStandardMaterial color="#FF4E14" emissive="#FF4E14" emissiveIntensity={2.6} /></mesh>
                  <mesh position={[0, (H - 2 * r) * b / 2 - r * 0.1, r * 0.62]}><sphereGeometry args={[r * 0.3, 16, 12]} /><meshBasicMaterial color="#ffffff" /></mesh>
                  <mesh position={[-r * 0.35, 0, r * 0.55]}><cylinderGeometry args={[r * 0.1, r * 0.1, Math.max(0.001, (H - 2 * r) * b * 0.8), 12]} /><meshBasicMaterial color="#ffffff" /></mesh>
                </group>
              )}
            </group>
          );
        })}
      </group>
    </Three>
  );
}

export function Ground({ t }: { t: number }) {
  return <Silk w={1920} h={1080} t={held(t, 30) * 1.5} colours={PINK} folds={2.9} shine={1.3} seed={5} />;
}

const PINK = ['#FF2E88', '#FF6FB0', '#E0166E', '#FF9AC4'];
const DEEP = ['#180009', '#240010', '#2E0016', '#1E000C'];
const BIG = { fontFamily: '"Archivo"', fontWeight: 850, fontStretch: '118%', letterSpacing: '-0.05em', lineHeight: 0.86, whiteSpace: 'pre' } as const;

const DROP = 0;
const IT = 1.0;
const TUNE = 2.0;
const TUNE2 = 4.0;
const SWELL = 5.5;
const BREATH = 8.4;
const DARK = 8.6;

const NOTES = [0, 4, 2, 9, 7, 12];
const STEPS = [0, 0.25, 0.5, 0.75, 1.0, 1.5];
const STEPS2 = STEPS.map((d) => (d * 2) / 3);
const snapUp = (t: number, at: number) => (t < at ? 0 : ease.pop(clamp((t - at) / 0.07)));
const FALL = 3.7;

const kick = (t: number, at: number, fall = 0.14) => (t < at ? 0 : Math.exp(-(t - at) / fall));
const fill = (text: string, room: number, most = 560) => Math.min(most, (room / wide(text, BIG)) * 100);

export default scene({
  sound: () => [
    hit(DROP, 1, { build: 0.2, breath: 0.03, of: 'glass', x: 0.5 }),
    strike(IT, 'glass', { semi: 12, size: 0.5, force: 0.95, ring: 0.9, x: 0.64 }),
    ...NOTES.map((n, i) => strike(TUNE + STEPS[i], 'glass', { semi: n, size: 0.4, force: 0.6 + 0.4 * (i === 5 ? 1 : 0), ring: 0.7 + (i === 5 ? 0.8 : 0), x: 0.28 + i * 0.09 })),
    ...NOTES.map((n, i) => strike(TUNE2 + STEPS2[i], 'glass', { semi: n + 12, size: 0.3, force: 0.6, ring: 0.4, x: 0.72 - i * 0.09 })),
    air(4.0, 6.2, (t) => [0.5 + (rand(3) - 0.5) * 0.5, 0.42, 0.15], { size: 0.5, gain: 0.5 }),
    glow(SWELL, BREATH, (t) => prog(t, SWELL, BREATH - SWELL, ease.expo), { tones: [0, 7, 12, 16], gain: 0.8 }),
    tone(SWELL, BREATH, { level: (t) => 0.3 + 0.7 * prog(t, SWELL, BREATH - SWELL), pitch: (t) => 4 * prog(t, SWELL, BREATH - SWELL), edge: 0.5 }),
    strike(DARK, 'stone', { size: 1, force: 1, tone: 0, semi: 0, ring: 2.4, x: 0.5 }),
  ],
  music: () => ({
    chords: [[0, [0, 4, 7, 9]], [TUNE2, [0, 5, 7, 11]]],
    energy: [[0, 4], [SWELL, 3], [BREATH, 0]],
    hush: [[BREATH, 9]],
    beat: 'driving',
    beatTo: BREATH,
    home: DROP,
  }),
  draw: ({ t, f }) => {
    const { w, h } = f;
    const ht = held(t, 30);
    const ts = Math.min(t, BREATH);

    const knock = Math.max(
      kick(t, DROP, 0.2),
      kick(t, IT),
      ...NOTES.map((_, i) => kick(t, TUNE + STEPS[i], 0.1)),
      ...NOTES.map((_, i) => kick(t, TUNE2 + STEPS2[i], 0.08)),
    );

    const word = (text: string, size: number, color: string) => (
      <div data-text={text} data-size={size} style={{ position: 'absolute', left: 0, right: 0, top: h / 2 - size * 0.43, textAlign: 'center', fontSize: size, color, ...BIG }}>{text}</div>
    );

    const pourOut = prog(t, 0.9, 0.1, ease.exit);
    const itOut = prog(t, 1.9, 0.1, ease.exit);

    const bars = NOTES.map((_, i) => Math.min(1, Math.max(snapUp(t, TUNE + STEPS[i]), snapUp(t, TUNE2 + STEPS2[i]))));

    const drop = ease.expo(prog(t, TUNE, 0.45));
    const beat = Math.abs(Math.sin((Math.PI * ts) / 0.5));
    const land = Math.pow(1 - beat, 3);
    const swell = prog(ts, SWELL, BREATH - SWELL, ease.expo);
    const zoom = 1 + 0.45 * swell;
    const shake = 40 * swell * swell;

    const tw = 900 * (1 + 0.1 * land) * (0.5 + 0.5 * drop) * (1 + 0.06 * swell);
    const tx = 960 + shake * Math.sin(ht * 97);
    const ty = h * 0.5 + 120 - 380 * (1 - drop) - 80 * beat * drop + shake * Math.sin(ht * 71 + 1.3);

    const balls: Ball[] = [];
    if (t >= TUNE2 && t < 6.4) {
      for (let i = 0; i < 16; i++) {
        const sp = 0.5 + rand(i) * 0.6;
        const z = (rand(i + 50) + (t - TUNE2) * sp) % 1;
        balls.push({
          x: w * (0.5 + (rand(i + 11) - 0.5) * 1.5 * (0.5 + z)),
          y: h * (0.5 + (rand(i + 23) - 0.5) * 1.3 * (0.5 + z)),
          r: 16 + 78 * z * z,
          z: 1 - z,
        });
      }
    }

    const answer = snapUp(t, TUNE + STEPS[5]);
    const solo: Ball[] = t >= TUNE + STEPS[5]
      ? [{ x: tx - 0.5 * tw + tw / 6 * 5.5, y: ty + 0.24 * tw - 0.36 * tw * (0.25 + 0.75 * answer) - 40 * answer, r: 26 + 18 * answer, z: 0.35 }]
      : [];
    const droplet: Ball[] = t >= 5.4 && t < 5.9 ? [{ x: w * 0.18, y: h * 0.72 - (t - 5.4) * h * 0.9, r: 60 + 260 * (t - 5.4), z: 0.05 }] : [];

    const hero: ReactNode = t >= TUNE ? (
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: '50% 50%' }}>
        <div style={{ position: 'absolute', inset: 0, transform: `rotate(${2.5 * Math.sin((2 * Math.PI * ts) / 1.0)}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.08 * land}, ${1 - 0.1 * land})`, transformOrigin: `${tx}px ${ty + 0.3 * tw}px` }}>
            <Thing t={ht} x={tx} y={ty} w={tw} look={[0.15 * Math.sin(ht * 3), 0.5]} bars={bars} eyes={1} fins={1} />
          </div>
        </div>
      </div>
    ) : null;

    const dark = t >= DARK;
    return (
      <div style={{ position: 'absolute', inset: 0, background: dark ? '#000' : PINK[2], overflow: 'hidden' }}>
        <Silk w={w} h={h} t={ht * 1.5} colours={PINK} folds={2.9} shine={1.3} seed={5} />
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(70% 60% at 50% 45%, rgba(255,255,255,0.28), transparent 70%)' }} />
        {t < 1.0 && (
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - pourOut, transform: `scale(${1 + 0.5 * pourOut})` }}>
            <CutOut fill={<Silk w={w} h={h} t={ht * 2.2} colours={DEEP} folds={3.4} shine={0.8} seed={9} />} around="#FFFFFF">{word('POUR', fill('POUR', 1660), '#000')}</CutOut>
          </div>
        )}
        {t >= IT && t < 2.0 && (
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - itOut, transform: `scale(${1 + 0.5 * itOut})` }}>
            <CutOut fill={<Silk w={w} h={h} t={ht * 2.2} colours={DEEP} folds={3.4} shine={0.8} seed={9} />} around="#FFFFFF">{word('IT.', fill('IT.', 760, 460), '#000')}</CutOut>
          </div>
        )}
        {hero}
        {(balls.length > 0 || droplet.length > 0) && (
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - prog(t, 6.0, 0.4) }}>
            <Balls w={w} h={h} t={ht} balls={balls.concat(droplet)} colours={PINK} focus={0.35} />
          </div>
        )}
        {solo.length > 0 && (
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - prog(t, FALL, 0.3) }}>
            <Balls w={w} h={h} t={ht} balls={solo} colours={PINK} focus={0.5} />
          </div>
        )}
        <Leak w={w} h={h} t={t} colours={PINK} k={0.2 + 0.6 * knock} seed={2} />
        <Flare w={w} h={h} x={w * 0.72} y={h * 0.26} k={0.12 + 0.88 * knock} tint="#FFE6F0" />
        <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: prog(t, DARK, 0.16) }} />
      </div>
    );
  },
});
