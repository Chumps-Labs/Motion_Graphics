import { clamp, ease, flowTo, glow, hit, notches, scene, snap, strike, Text } from 'mgs';
import { AreaLight, Environment, Lightformer, memo, slab, THREE, Three, View } from 'mgs/3d';

const ACID = '#D7FF3A';
const NOTES = [3.0, 3.5, 4.0, 4.5, 5.0, 6.0];
const SEMIS = [0, 4, 2, 9, 7, 12];
const LENS = 6.4, LIT_L = 7.0, LIT_R = 7.3;
const W = 12, H = 0.6 * W;
const BAR_H = [1.728, 2.676, 2.16, 3.72, 3.12, 4.32];

const eye = (t: number) => flowTo(t, [
  [0, -2.0, -1.0, 5], [0.8, -2.5, -1.2, 7], [2.8, -2.5, -1.2, 7],
  [3.0, -7.5, -3.0, 12], [3.5, -5.5, -3.0, 12], [4.0, -3.5, -3.0, 12], [4.5, -1.5, -3.0, 12],
  [5.0, 0.5, -3.0, 12], [6.0, 2.5, -3.0, 12], [7.0, 1.0, 0.5, 24], [7.6, 0.2, 0.3, 40], [10, 0, 0, 60],
]);
const aim = (t: number) => flowTo(t, [
  [0, -5.6, -3.2, 0], [2.8, -5.6, -3.2, 0],
  [3.0, -5.5, -1.4, 0], [3.5, -3.5, -1.4, 0], [4.0, -1.5, -1.4, 0], [4.5, 0.5, -1.4, 0],
  [5.0, 2.5, -1.4, 0], [6.0, 4.5, -1.4, 0], [7.0, 0, 0.2, 0], [7.6, 0, 0.7, 0], [10, 0, 0.7, 0],
]);
const stripX = (t: number) => -7.4 + 5.2 * ease.move(clamp((t - 0.7) / 2.3));
const stripLit = (t: number) => clamp((t - 0.7) / 0.5) * (1 - clamp((t - 2.7) / 0.5));
const barDrop = (i: number) => (t: number) => snap(t, NOTES[i], 0.5);
const barX = (i: number) => -0.5 * W + W * (i + 0.5) / 6;
const ring = (t: number) => ease.move(clamp((t - 5.6) / (LENS - 5.6))) * Math.PI * 2.2;
const lensIn = (t: number) => ease.expo(clamp((t - 5.7) / 0.7));
const litL = (t: number) => ease.expo(clamp((t - LIT_L) / 0.35));
const litR = (t: number) => ease.expo(clamp((t - LIT_R) / 0.35));
const fins = (t: number) => ease.move(clamp((t - 7.6) / 1.2));
const hum = (t: number) => clamp((t - 7.6) / 2.4);
const flash = (t: number, note: number) => t >= note ? Math.exp(-8 * (t - note)) * 0.8 : 0;

const STEEL = { color: '#d8dce2', metalness: 1, roughness: 0.18 } as const;
const DARK = { color: '#0a0b0d', metalness: 0.35, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 } as const;

interface ThingProps {
  t: number; x: number; y: number; w: number;
  look?: [number, number]; lids?: number; bars?: number[]; eyes?: number; fins?: number;
  settle?: number[]; lens?: number; eyeGlow?: [number, number];
  cam?: { at: [number, number, number]; to: [number, number, number]; fov?: number };
}

export function Thing({ t, x, y, w, look = [0, 0], lids = 0, fins: finP = 0, eyes = 1, eyeGlow = [eyes, eyes], bars = [1, 1, 1, 1, 1, 1], settle = [1, 1, 1, 1, 1, 1], lens = 1, cam }: ThingProps) {
  const win = memo('win', () => {
    const s = new THREE.Shape();
    const r = 0.84, hw = 6, hh = 3.6;
    s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r); s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 16 });
  });
  const finR = memo('finR', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(1.8, -4.44); s.lineTo(0, -3.36); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 });
  });
  const finL = memo('finL', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(-1.8, -4.44); s.lineTo(0, -3.36); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 });
  });
  const scale = w / 1200;
  const px = (x - 960) / 100, py = -(y - 540) / 100;
  const fl = finP;
  const lL = eyeGlow[0] * (1 - lids);
  const lR = eyeGlow[1] * (1 - lids);

  return (
    <Three f={{ w: 1920, h: 1080 }} t={t} style={{ position: 'absolute', left: x - 960, top: y - 540, width: 1920, height: 1080 }}>
      {cam ? <View f={{ w: 1920, h: 1080 }} fov={cam.fov || 10.29} at={cam.at} to={cam.to} /> : <View f={{ w: 1920, h: 1080 }} fov={10.29} at={[0, 0, 60]} to={[0, 0, 0]} />}
      <AreaLight at={[0, 22, 70]} to={[0, 0, 0]} w={60} h={30} power={5} color="#dfe4ea" />
      <AreaLight at={[stripX(t), 0, 6]} to={[stripX(t), 0, 0]} w={0.35} h={14} power={14} color="#f2f5ff" />
      <Environment resolution={256} frames={Infinity}>
        <color attach="background" args={['#000']} />
        <Lightformer form="rect" intensity={1.6} position={[0, 20, 70]} scale={[60, 30, 1]} color="#dfe4ea" />
        <Lightformer form="rect" intensity={2.5 * stripLit(t)} position={[stripX(t), 0, 5]} scale={[0.4, 13, 1]} />
        <Lightformer form="rect" intensity={1.8} position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[16, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[-9, 1, 1]} rotation-y={Math.PI / 2} scale={[3, 10, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[9, 1, 1]} rotation-y={-Math.PI / 2} scale={[3, 10, 1]} />
      </Environment>
      <group position={[px, py, 0]} scale={scale}>
        <mesh geometry={finR} position={[W / 2, 0, -0.75]} rotation={[0, 0, -(1 - fl) * 1.1]} scale={fl}><meshPhysicalMaterial {...STEEL} roughness={0.32} /></mesh>
        <mesh geometry={finL} position={[-W / 2, 0, -0.75]} rotation={[0, 0, (1 - fl) * 1.1]} scale={fl}><meshPhysicalMaterial {...STEEL} roughness={0.32} /></mesh>
        <mesh geometry={slab(W, H, 1.0, 0.45, 0.06)} position={[0, 0, -0.95]}><meshPhysicalMaterial {...STEEL} roughness={0.4} /></mesh>
        <mesh geometry={win} position={[0, 0, -0.62]}><meshPhysicalMaterial {...DARK} /></mesh>
        {BAR_H.map((h0, i) => {
          const d = settle[i];
          const b = clamp(bars[i], 0, 1);
          const fl2 = flash(t, NOTES[i]);
          return b > 0.002 ? (
            <mesh key={i} position={[barX(i), -0.24 * W + h0 * b / 2 + (1 - d) * 5.5, -0.1 + (1 - d) * 3]} rotation-x={-0.055} scale={[1, b, 1]} geometry={memo(`b${i}`, () => new THREE.BoxGeometry(1.2, h0, 0.5))}>
              <meshPhysicalMaterial color="#e8ecf1" metalness={1} roughness={0.12} emissive={new THREE.Color(ACID)} emissiveIntensity={fl2 * 2} />
            </mesh>
          ) : null;
        })}
        {finP > 0 && (<>
          <mesh position={[0, -H / 2 - 0.35, -0.3]}><cylinderGeometry args={[0.5, 0.8, 1.0, 32]} /><meshPhysicalMaterial {...STEEL} roughness={0.3} /></mesh>
          <mesh position={[0, -H / 2 - 0.9, -0.1]}><circleGeometry args={[0.4, 24]} /><meshBasicMaterial color={new THREE.Color(ACID).multiplyScalar(0.3 + 1.5 * Math.max(lL, lR))} /></mesh>
        </>)}
        {[1, -1].map((s) => {
          const on = s < 0 ? lL : lR;
          const lx = s * 1.644, ly = 0.285 * W;
          return (
              <group key={s} position={[lx, ly + (1 - lens) * 3.5, 0.1]} scale={0.9 + 0.1 * lens}>
              <group rotation-z={ring(t)}>
                <mesh><torusGeometry args={[1.8, 0.06, 16, 64]} /><meshPhysicalMaterial {...STEEL} roughness={0.25} /></mesh>
                <mesh position={[1.8, 0, 0.02]}><boxGeometry args={[0.12, 0.3, 0.06]} /><meshPhysicalMaterial {...STEEL} roughness={0.5} /></mesh>
              </group>
              <group scale={[1, 1 - lids, 1]}>
                <mesh position={[0, 0, 0.05]}><circleGeometry args={[1.8, 48]} /><meshBasicMaterial color={new THREE.Color(ACID).multiplyScalar(0.15 + 2.2 * on)} /></mesh>
                <mesh position={[look[0] * 0.792, -look[1] * 0.792, 0.08]}><circleGeometry args={[0.936, 32]} /><meshBasicMaterial color="#000000" /></mesh>
              </group>
            </group>
          );
        })}
      </group>
    </Three>
  );
}

export function Ground({ t }: { t: number }) {
  return <div style={{ position: 'absolute', inset: 0, background: '#000' }} />;
}

export default scene({
  sound: ({ len }) => [
    glow(0.7, 3.2, (t) => stripLit(t) * 0.5, { x: (t) => 0.5 + stripX(t) / 20 }),
    ...NOTES.map((at, i) => strike(at, 'steel', { size: 0.5, force: 0.45, semi: SEMIS[i], z: 0.3 - i * 0.04 })),
    hit(6.0, 0.6, { build: 0.2, breath: 0.05, of: 'steel' }),
    ...notches(5.6, LENS, ring, 0.35, 'steel', { size: 0.08, force: 0.3, z: 0.1 }),
    strike(LIT_L, 'glass', { semi: 12, size: 0.4, force: 0.5, ring: 1.8, x: 0.42 }),
    strike(LIT_R, 'glass', { semi: 19, size: 0.4, force: 0.5, ring: 1.8, x: 0.58 }),
    glow(7.6, len, (t) => 0.4 * hum(t), { tones: [0, 7, 12] }),
  ],
  music: () => ({ chords: [[0.8, [0, 7, 12]], [3.0, [0, 4, 7]], [6.0, [0, 5, 7, 12]], [7.6, [0, 7, 12, 16]]], energy: [[0, 0], [0.8, 1], [3.0, 2], [7.6, 3]], hush: [[0, 0.8]] }),
  draw: ({ t, f }) => {
    const e = eye(t), a = aim(t);
    const cam = { at: e, to: a, fov: 10.29 };
    return (
      <div style={{ position: 'absolute', inset: 0 }}>
        <Ground t={t} />
        <Thing t={t} x={960} y={540} w={1200} look={[0, 0]} lids={0} fins={fins(t)} cam={cam}
          settle={NOTES.map((_, i) => barDrop(i)(t))} lens={lensIn(t)} eyeGlow={[litL(t), litR(t)]} />
        {t > 0.9 && t < 3.1 && (
          <div style={{ position: 'absolute', left: 0, right: 0, top: 900, display: 'flex', justifyContent: 'center', opacity: clamp((t - 0.9) * 2.5) * (1 - clamp((t - 2.8) / 0.3)) }}>
            <Text size={48} weight={500} color="#EDEFF2">Machine it.</Text>
          </div>
        )}
      </div>
    );
  },
});
