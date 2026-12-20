import { clamp, ease, held, hit, lerp, scene, strike, rand, type Matter, Silk, Balls } from 'mgs';
import { Ground as InkGround, Thing as InkThing } from './draw';
import { Ground as SewGround, Thing as SewThing } from './sew';
import { Ground as PrintGround, Thing as PrintThing } from './print';
import { Ground as CardGround, Thing as CardThing } from './build';
import { Ground as GlossGround, Thing as GlossThing } from './pour';
import { Ground as SteelGround, Thing as SteelThing } from './machine';

const H = 1080, X = 960, Y = 560, W = 460;
const ER = 0.15 * W, EX = 0.137 * W;
const NOTE = [0, 4, 2, 9, 7, 12];
const HT = [0.144, 0.223, 0.18, 0.31, 0.26, 0.36];
const BAR_T = [0, 0.125, 0.25, 0.375, 0.5, 0.75];
const REL = [6.4, 6.55, 6.7, 6.85, 7.0, 7.15, 7.35];
const TUNE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MAT: ('paper' | 'string' | 'wood' | 'tine' | 'glass' | 'steel' | 'felt')[] = ['paper', 'string', 'wood', 'tine', 'glass', 'steel', 'string', 'string', 'wood', 'wood', 'tine', 'glass'];
const barV = (t: number) => BAR_T.map((b) => clamp((t - b) / 0.07));
const barX = (i: number) => X - 0.5 * W + (W * (i + 0.5)) / 6;
const barY = (h: number) => Y + 0.24 * W - (h * W) / 2;
const prog2 = (t: number) => clamp((t - 8) / 2);
const LIFT = 0.15;
const EDGE_T = [1.4, 2.5, 3.5, 4.5, 5.4];
const edgeY = (t: number, k: number) => (t - EDGE_T[k]) * (H / 0.9);
const scroll = (t: number) => t * 1600;
const drift = (t: number, at: number, vx: number, vy: number, spin: number) => {
  const p = clamp((t - at) / 2.6), e = ease.move(p);
  return { dx: vx * e * 2.6, dy: vy * e * 2.6 + 300 * e * e, rot: spin * e * 2.6, op: 1 - clamp((p - 0.55) / 0.45) };
};

export default scene({
  sound: (s) => {
    const cues: any[] = [hit(0, 1, { build: 1.2, breath: 0.15, of: 'steel', gain: 0.9 })];
    TUNE.forEach((n, i) => cues.push(strike(n * 0.125, MAT[i], { semi: NOTE[i], size: 0.4, force: i < 6 ? 0.55 : 0.45, x: 0.4 + i * 0.02 })));
    cues.push(strike(0.15, 'felt', { size: 0.3, force: 0.5, x: 0.28 }));
    cues.push(strike(0.7, 'paper', { size: 0.15, force: 0.35, x: 0.28 }));
    const EDGE_MAT: Matter[] = ['felt', 'wood', 'tine', 'glass', 'steel'];
    EDGE_T.forEach((et, k) => cues.push(strike(et, EDGE_MAT[k], { size: 0.3, force: 0.4, x: 0.5 })));
    [5, 4, 3, 2, 1, 0].forEach((noteIdx, j) => cues.push(strike(REL[1 + j], 'steel', { semi: NOTE[noteIdx], size: 0.15, force: 0.3, x: 0.55 - j * 0.03, ring: 1.2 })));
    cues.push(strike(REL[6], 'steel', { size: 0.2, force: 0.25, x: 0.5, ring: 2 }));
    cues.push(strike(9.8, 'glass', { size: 0.1, force: 0.15, x: 0.5, ring: 3 }));
    return cues;
  },
  music: () => ({
    chords: [[0, [0, 7, 12, 16]], [5.4, [0, 7]], [8, [0, 7, 12]]],
    energy: [[0, 3], [5.4, 0], [8, 0]],
    hush: [[5.4, 10]],
    beat: 'driving' as const,
    beatTo: 6.0,
  }),
  draw: ({ t, now, f }) => {
    const k = held(now, 12), lift = ease.enter(clamp(t / LIFT));
    const bars = barV(t);
    const settle = [0, 1, 2, 3, 4, 5].map((i) => 1 - clamp((t - REL[1 + i]) / 0.08));
    const finP = 1 - clamp((t - REL[0]) / 0.08);
    const win = 1 - clamp((t - REL[6]) / 0.35);
    const turn = 1 - ease.move(clamp((t - REL[6]) / 0.35));
    const look: [number, number] = [0, clamp((t - 8.4) / 0.6) * 0.8];
    const sc = scroll(t);
    const sky = (i: number) => {
      const off = ((sc % H) + H) % H;
      return (
        <>
          <div style={{ position: 'absolute', left: 0, top: -off, width: f.w, height: H }}>{skies[i].g(k)}</div>
          <div style={{ position: 'absolute', left: 0, top: H - off, width: f.w, height: H }}>{skies[i].g(k)}</div>
        </>
      );
    };
    const bump = (cx: number, cy: number, r: number, seed: number) => {
      const pts = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, rr = r * (0.8 + 0.4 * rand(seed + i)); return [cx + Math.cos(a) * rr * 1.6, cy + Math.sin(a) * rr * 0.6]; });
      return 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L') + ' Z';
    };
    const cardCloud = (cx: number, cy: number, s: number, seed: number) => (
      <g key={seed} transform={`translate(${cx} ${cy})`}>
        <g filter="url(#soft)" opacity={0.5}>
          {[[0, 10], [-70 * s, 6], [70 * s, 4], [-20 * s, -18 * s]].map(([ox, oy], i) => <ellipse key={i} cx={ox} cy={oy} rx={(60 - i * 8) * s} ry={(34 - i * 4) * s} fill="#050B1E" />)}
        </g>
        {[[0, 0], [-70 * s, -4], [70 * s, -6], [-20 * s, -22 * s]].map(([ox, oy], i) => <ellipse key={i} cx={ox} cy={oy} rx={(60 - i * 8) * s} ry={(34 - i * 4) * s} fill="#F6EFDF" />)}
      </g>
    );
    const skies = [
      { g: (kk: number) => <svg width={f.w} height={H}><rect width={f.w} height={H} fill="#FDFCF7" />{[[300, 200, 1.2], [900, 350, 0.9], [1500, 150, 1.1], [500, 600, 0.8], [1200, 700, 1.0], [1700, 500, 0.7]].map(([cx, cy, s], i) => <path key={i} d={bump(cx, cy, 60 * s, i * 13)} fill="none" stroke="#2B2420" strokeWidth={3} />)}{[[200, 100], [600, 250], [1100, 180], [1600, 400], [400, 500], [1400, 650]].map(([bx, by], i) => <g key={i} transform={`translate(${bx} ${by})`}><path d="M0 0 Q10 -15 20 0 Q30 -15 40 0" fill="none" stroke="#2B2420" strokeWidth={2} /></g>)}</svg> },
      { g: (kk: number) => <svg width={f.w} height={H}><rect width={f.w} height={H} fill="#2F5D4F" />{[[400, 300], [1200, 200], [1600, 600], [300, 700]].map(([cx, cy], i) => <g key={i}><path d={bump(cx, cy, 70, i * 7 + 3)} fill="#F4EEE1" stroke="#B6E85A" strokeWidth={4} /></g>)}{Array.from({ length: 30 }, (_, i) => { const sx = rand(i * 7) * f.w, sy = rand(i * 11) * H; return <g key={i} transform={`translate(${sx} ${sy})`}><path d="M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2 Z" fill="#B6E85A" opacity={0.9} /></g>; })}</svg> },
      { g: (kk: number) => <svg width={f.w} height={H}><rect width={f.w} height={H} fill="#F4E8D8" />{Array.from({ length: 350 }, (_, i) => { const dx = rand(i * 3) * f.w, dy = rand(i * 5) * H; return <circle key={i} cx={dx} cy={dy} r={2 + rand(i * 9) * 3} fill="#FF4B70" opacity={0.8} />; })}<circle cx={1600} cy={200} r={110} fill="#FFD966" />{Array.from({ length: 40 }, (_, i) => { const a = rand(i * 11) * Math.PI, r = rand(i * 13) * 100; return <circle key={i} cx={1600 + Math.cos(a) * r} cy={200 + Math.sin(a) * r} r={2 + rand(i * 17) * 3} fill="#FF4B70" opacity={0.8} />; })}</svg> },
      { g: (kk: number) => <svg width={f.w} height={H}><defs><filter id="soft"><feGaussianBlur stdDeviation="6" /></filter></defs><rect width={f.w} height={H} fill="#1A2848" />{[[500, 250, 1.3], [1400, 400, 1.0], [900, 650, 0.9], [1700, 150, 1.1]].map(([cx, cy, s], i) => cardCloud(cx, cy, s, i))}<circle cx={300} cy={180} r={60} fill="#FFF8DC" />{[[280, 160, 12], [320, 190, 8], [290, 200, 6], [310, 150, 5]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill="#E4D9BC" />)}{Array.from({ length: 50 }, (_, i) => <circle key={i} cx={rand(i * 13) * f.w} cy={rand(i * 17) * H} r={1.5} fill="#FFF8DC" opacity={0.9} />)}</svg> },
      { g: (kk: number) => <><Silk w={f.w} h={H} t={kk * 1.4} colours={['#FF1493', '#FF69B4', '#C71585', '#FFB6C1']} folds={2.4} shine={1.15} seed={4} /><Balls w={f.w} h={H} t={kk} balls={Array.from({ length: 12 }, (_, i) => ({ x: rand(i * 3) * f.w, y: ((rand(i * 5) * H + kk * 60 * (1 + (i % 3))) % H), r: [26, 44, 70][i % 3], z: 1 - (i % 3) * 0.3 }))} colours={['#FF69B4', '#FFB6C1', '#FF1493']} focus={0.5} shine={1.2} /></> },
      { g: (kk: number) => <svg width={f.w} height={H}><rect width={f.w} height={H} fill="#04060B" />{Array.from({ length: 50 }, (_, i) => <circle key={i} cx={rand(i * 31) * f.w} cy={rand(i * 37) * H} r={0.8 + rand(i * 41) * 0.7} fill="#FFF8DC" opacity={0.3 + rand(i * 43) * 0.4} />)}</svg> },
    ];
    const things = [
      <InkThing t={k} x={X} y={Y} w={W} bars={bars} lids={0} look={[0, 0]} fins={1} />,
      <SewThing t={k} x={X} y={Y} w={W} bars={bars} fins={1} />,
      <PrintThing t={k} x={X} y={Y} w={W} bars={bars} fins={1} />,
      <CardThing t={k} x={X} y={Y} w={W} bars={bars} fins={1} />,
      <GlossThing t={k} x={X} y={Y} w={W} bars={bars} fins={1} />,
      <SteelThing t={k} x={X} y={Y} w={W} fins={finP} settle={settle} bars={bars} look={look} eyeGlow={[t < 6 ? 1 : 0, t < 6 ? 1 : 0]} lens={1} />,
    ];
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#04060B' }}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const edge = i === 0 ? H : edgeY(t, i - 1);
          if (edge <= 0) return null;
          const clipBot = Math.min(f.h, edge);
          return (
            <div key={i} style={{ position: 'absolute', left: 0, top: 0, width: f.w, height: f.h, clipPath: `inset(0 0 ${f.h - clipBot}px 0)` }}>
              {sky(i)}
              {i === 0 && (
                <svg style={{ position: 'absolute', inset: 0, transform: `translateY(${280 * ease.move(clamp((t - 1.4) / 0.9))}px)` }} width={f.w} height={f.h}>
                  <g transform="translate(250 680)">
                    <g transform={`rotate(${lerp(0, 78, ease.move(clamp((t - 0.15) / 0.4)))})`}>
                      <circle cx={0} cy={-104} r={17} fill="none" stroke="#2B2420" strokeWidth={5} />
                      <path d="M0 -87 L0 -34" stroke="#2B2420" strokeWidth={6} />
                      <path d="M0 -34 L-17 0 M0 -34 L16 0" stroke="#2B2420" strokeWidth={6} fill="none" />
                      <path d={t < 0.7 ? 'M0 -70 L-34 -54 M0 -70 L34 -56' : 'M0 -70 L-30 -44 M0 -70 L26 -104'} stroke="#2B2420" strokeWidth={6} fill="none" />
                    </g>
                  </g>
                </svg>
              )}
              <div style={{ position: 'absolute', inset: 0, opacity: win }}>{things[i]}</div>
            </div>
          );
        })}
        {t < 6 && t > 0 && (() => {
          const wi = EDGE_T.filter((e) => t >= e).length;
          return (
            <svg style={{ position: 'absolute', inset: 0 }} width={f.w} height={f.h}>
              <g transform={`translate(${X} ${Y + 0.3 * W})`}>
                {wi === 0 && <path d={`M${-65} 0 Q${-70 + 15 * Math.sin(k * 19)} ${130} ${0} ${260 * (0.9 + 0.15 * Math.sin(k * 21))} Q${70 + 15 * Math.sin(k * 17)} ${130} ${65} 0 Z`} fill="none" stroke="#2B2420" strokeWidth={3} />}
                {wi === 1 && <><path d={`M${-65} 0 Q${-70 + 15 * Math.sin(k * 19)} ${130} ${0} ${260 * (0.9 + 0.15 * Math.sin(k * 21))} Q${70 + 15 * Math.sin(k * 17)} ${130} ${65} 0 Z`} fill="#F4EEE1" stroke="#B6E85A" strokeWidth={4} strokeDasharray="8 6" /></>}
                {wi === 2 && <><path d={`M${-65} 0 Q${-70 + 15 * Math.sin(k * 19)} ${130} ${0} ${260 * (0.9 + 0.15 * Math.sin(k * 21))} Q${70 + 15 * Math.sin(k * 17)} ${130} ${65} 0 Z`} fill="#FFD966" /><path d={`M${-40} 0 Q${-45 + 10 * Math.sin(k * 23)} ${80} ${0} ${180 * (0.85 + 0.1 * Math.sin(k * 25))} Q${45 + 10 * Math.sin(k * 19)} ${80} ${40} 0 Z`} fill="#FF4B70" /></>}
                {wi === 3 && <path d={`M${-65} 0 Q${-70 + 15 * Math.sin(k * 19)} ${130} ${0} ${260 * (0.9 + 0.15 * Math.sin(k * 21))} Q${70 + 15 * Math.sin(k * 17)} ${130} ${65} 0 Z`} fill="#E4573D" stroke="#F6EFDF" strokeWidth={2} />}
                {wi === 4 && <><defs><radialGradient id="fg"><stop offset="0%" stopColor="#FFD966" /><stop offset="100%" stopColor="#FF1493" /></radialGradient></defs><path d={`M${-65} 0 Q${-70 + 15 * Math.sin(k * 19)} ${130} ${0} ${260 * (0.9 + 0.15 * Math.sin(k * 21))} Q${70 + 15 * Math.sin(k * 17)} ${130} ${65} 0 Z`} fill="url(#fg)" /><ellipse cx={0} cy={60} rx={20} ry={40} fill="#FFF" opacity={0.4} /></>}
                {wi === 5 && <circle cx={0} cy={80} r={100 * (1 - clamp((t - 5.4) / 0.6))} fill="#B6E85A" opacity={0.8 * (1 - clamp((t - 5.4) / 0.6))} filter="url(#soft)" />}
              </g>
            </svg>
          );
        })()}
        <svg style={{ position: 'absolute', inset: 0 }} width={f.w} height={f.h}>
          {[[0, -1, -150, 90, -0.6], [1, 1, 160, 110, 0.7], [2, -1, -90, 150, -0.9], [3, 1, 130, 170, 0.8], [4, -1, -180, 200, -0.5], [5, 1, 200, 130, 1]].map(([i, s, vx, vy, sp]) => {
            const at = REL[1 + i];
            if (t < at) return null;
            const d = drift(t, at, vx as number, vy as number, sp as number);
            const bx = barX(i as number), by = barY(HT[i as number] * settle[i as number]);
            return (
              <g key={i} transform={`translate(${bx + d.dx} ${by + d.dy}) rotate(${d.rot})`} opacity={d.op}>
                <rect x={-0.05 * W} y={-HT[i as number] * W} width={0.1 * W} height={HT[i as number] * W} rx={4} fill="#C9CDD4" stroke="#6E747E" strokeWidth={2} />
              </g>
            );
          })}
          {t >= REL[0] && [[-1, -1], [1, 1]].map(([s], j) => {
            const d = drift(t, REL[0], 120 * s, 70, 3 * s);
            const fx = X + s * (0.5 * W + 0.07 * W), fy = Y + 0.28 * W;
            return (
              <g key={j} transform={`translate(${fx + d.dx} ${fy + d.dy}) rotate(${d.rot})`} opacity={d.op}>
                <path d={`M0 0 L${s * 0.15 * W} ${0.09 * W} L0 ${0.28 * W} Z`} fill="#8E949E" stroke="#4A5058" strokeWidth={2} />
              </g>
            );
          })}
          {t >= 6.4 && [[889, 528], [1031, 528]].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={78} fill="#0A0A0A" stroke="#6E747E" strokeWidth={3} />
              <circle cx={cx} cy={cy} r={78} fill="none" stroke="#8E949E" strokeWidth={1} opacity={0.5} />
            </g>
          ))}
        </svg>
      </div>
    );
  },
});
