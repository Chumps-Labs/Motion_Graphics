import { scene, clamp, prog, flow, ease, held, strike, gather, tone } from 'mgs';
import { Ground as InkGround, Thing as InkThing } from './draw';
import { Ground as ThreadGround, Thing as ThreadThing } from './sew';
import { Ground as PrintGround, Thing as PrintThing } from './print';
import { Ground as CardGround, Thing as CardThing } from './build';
import { Ground as GlossGround, Thing as GlossThing } from './pour';
import { Ground as SteelGround, Thing as SteelThing } from './machine';

const W = 1200;
const CX = 960;
const CY = 610;

const TUNE_AT = [0.15, 0.4, 0.65, 0.9, 1.15, 1.65];
const NOTES = [0, 4, 2, 9, 7, 12];
const CLOSED = 0.2;
const RISE = 0.13;

const BLINK = 2.0;
const LOOK_UP = 2.2;
const GATHER_AT = 2.86;

const CUTS = [0, 560, 760, 960, 1160, 1360, 1920];

const ROOMS = ['table', 'cloth', 'tape', 'stage', 'glow', 'hall'] as const;

function barAt(i: number) {
  return TUNE_AT[i];
}

function barLevel(i: number, t: number) {
  return CLOSED + (1 - CLOSED) * prog(t, barAt(i), RISE, ease.pop);
}

function eyeX(t: number) {
  return flow(t, [
    [0, 0],
    [0.15, -1],
    [0.4, -0.6],
    [0.65, -0.2],
    [0.9, 0.2],
    [1.15, 0.6],
    [1.65, 1],
    [2.02, 1],
    [2.7, 0.2],
  ]);
}

function eyeY(t: number) {
  return -prog(t, LOOK_UP, 0.55, ease.move);
}

function lids(t: number) {
  return clamp(prog(t, 1.95, 0.07, ease.move) - prog(t, 2.03, 0.1, ease.move), 0, 1);
}

function barsFor(i: number, t: number) {
  const out = [CLOSED, CLOSED, CLOSED, CLOSED, CLOSED, CLOSED];
  out[i] = barLevel(i, t);
  return out;
}

function strip(i: number, x0: number, x1: number, node: any) {
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        clipPath: `inset(0px ${1920 - x1}px 0px ${x0}px)`,
      }}
    >
      {node}
    </div>
  );
}

const draw = (m: any) => {
  const t = m.t;
  const look: [number, number] = [eyeX(t), eyeY(t)];
  const lid = lids(t);
  const th = held(t, 12);

  const bars = [0, 1, 2, 3, 4, 5].map((i) => barsFor(i, t));

  const layers = [
    <InkGround t={th} key="g0" />,
    <ThreadGround t={th} key="g1" />,
    <PrintGround t={th} key="g2" />,
    <CardGround t={th} key="g3" />,
    <GlossGround t={t} key="g4" />,
    <SteelGround t={t} key="g5" />,
  ];

  const faces = [
    <InkThing t={th} x={CX} y={CY} w={W} look={look} lids={lid} bars={bars[0]} eyes={1} key="f0" />,
    <ThreadThing t={th} x={CX} y={CY} w={W} look={look} lids={lid} bars={bars[1]} eyes={1} key="f1" />,
    <PrintThing t={th} x={CX} y={CY} w={W} look={look} lids={lid} bars={bars[2]} eyes={1} key="f2" />,
    <CardThing t={th} x={CX} y={CY} w={W} look={look} lids={lid} bars={bars[3]} eyes={1} key="f3" />,
    <GlossThing t={t} x={CX} y={CY} w={W} look={look} lids={lid} bars={bars[4]} eyes={1} key="f4" />,
    <SteelThing t={t} x={CX} y={CY} w={W} look={look} lids={lid} bars={bars[5]} eyes={1} key="f5" />,
  ];

  const out: any[] = [];
  for (let i = 0; i < 6; i++) out.push(strip(i, CUTS[i], CUTS[i + 1], layers[i]));
  for (let i = 0; i < 6; i++) out.push(strip(i, CUTS[i], CUTS[i + 1], faces[i]));
  return <>{out}</>;
};

const sound = (s: any) => {
  const len = s.len;
  const notes: any[] = [];

  for (let i = 0; i < 6; i++) {
    const at = barAt(i);
    const semi = NOTES[i];
    const x = (CUTS[i] + CUTS[i + 1]) / 2 / 1920;

    const room = ROOMS[i];
    if (i === 0) notes.push(strike(at, 'string', { size: 0.45, semi, force: 0.6, x, room: ROOMS[i] }));
    if (i === 1) {
      notes.push(strike(at, 'skin', { size: 0.35, semi, force: 0.5, x, room: ROOMS[i] }));
      notes.push(strike(at - 0.02, 'steel', { size: 0.1, force: 0.22, x, room: ROOMS[i] }));
    }
    if (i === 2) notes.push(strike(at, 'wood', { size: 0.5, semi, force: 0.6, x, room: ROOMS[i] }));
    if (i === 3) notes.push(strike(at, 'tine', { size: 0.25, semi, ring: 1.4, force: 0.55, x, room: ROOMS[i] }));
    if (i === 4) {
      notes.push(strike(at, 'glass', { size: 0.3, semi, force: 0.5, x, room: ROOMS[i] }));
      notes.push(strike(at + 0.01, 'bubble', { size: 0.12, force: 0.3, x, room: ROOMS[i] }));
    }
    if (i === 5) notes.push(strike(at, 'steel', { size: 0.5, semi, force: 0.7, ring: 1.2, x, room: ROOMS[i] }));
  }

  notes.push(strike(BLINK, 'plastic', { size: 0.12, force: 0.25 }));

  notes.push(
    tone(LOOK_UP, len, {
      level: (t: number) => 0.35 * prog(t, LOOK_UP, 0.6, ease.move),
      pitch: -12,
      edge: 0.4,
    })
  );

  notes.push(gather(GATHER_AT, 0.85, { build: 0.62 }));

  return notes;
};

const music = (s: any) => ({
  energy: [
    [0, 1],
    [BLINK, 0],
  ] as [number, number][],
  hush: [[BLINK + 0.05, s.len]] as [number, number][],
  chords: [
    [0, [0, 4, 7]],
    [LOOK_UP, [0, 5, 7]],
  ] as [number, number[]][],
});

export default scene({ sound, music, draw });
