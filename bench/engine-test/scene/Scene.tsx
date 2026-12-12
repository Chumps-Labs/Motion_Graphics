// The benchmark scene: 10 s at 120 BPM for a fictional billing product, "Tallyport".
// It stresses what launch videos need: kinetic type with masks, a WebGL background, a live DOM dashboard in CSS 3D,
// a cursor with a UI zoom, exploded layers with backdrop blur, and a logo ending. Downbeats fall every 2 s.
import React, { useLayoutEffect, useRef } from 'react';
import { clamp, ease, lerp, prog } from './time';

export const SCENE = { width: 1920, height: 1080, duration: 10 } as const;

const C = {
	cobalt: '#1B34E8', deep: '#0B1B8F', sky: '#7FA6FF', paper: '#F3F5FA', ink: '#0D1330', mute: '#5C6685',
	line: '#DDE2EF', sun: '#FFC62E', mint: '#19B58A', white: '#FFFFFF',
};
const SANS = "'Inter Variable', sans-serif";
const MONO = "'JetBrains Mono', monospace";
const fill: React.CSSProperties = { position: 'absolute', inset: 0 };

// ---------------------------------------------------------------- WebGL background
const FRAG = `precision highp float; uniform vec2 r; uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){ vec2 u=gl_FragCoord.xy/r; vec2 p=u*vec2(r.x/r.y,1.);
 float a=sin(p.x*2.1+t*.9)+sin(p.y*2.7-t*.7)+sin((p.x+p.y)*1.7+t*.5);
 float b=smoothstep(-1.6,2.2,a);
 vec3 c=mix(vec3(.043,.106,.56),vec3(.106,.204,.91),b);
 c=mix(c,vec3(.50,.65,1.),smoothstep(.72,1.,b)*.55);
 c+=(h(gl_FragCoord.xy+floor(t*30.+.5))-.5)*.022; gl_FragColor=vec4(c,1.);}`;

function GlBackground({ t }: { t: number }) {
	const ref = useRef<HTMLCanvasElement>(null);
	const gl = useRef<{ g: WebGLRenderingContext; r: WebGLUniformLocation; t: WebGLUniformLocation } | null>(null);
	useLayoutEffect(() => {
		const g = ref.current!.getContext('webgl', { preserveDrawingBuffer: true, antialias: false })!;
		const pr = g.createProgram()!;
		for (const [type, src] of [[g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [g.FRAGMENT_SHADER, FRAG]] as const) {
			const s = g.createShader(type)!;
			g.shaderSource(s, src);
			g.compileShader(s);
			g.attachShader(pr, s);
		}
		g.linkProgram(pr);
		g.useProgram(pr);
		g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
		g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
		const loc = g.getAttribLocation(pr, 'p');
		g.enableVertexAttribArray(loc);
		g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
		gl.current = { g, r: g.getUniformLocation(pr, 'r')!, t: g.getUniformLocation(pr, 't')! };
	}, []);
	useLayoutEffect(() => {
		const s = gl.current!;
		s.g.uniform2f(s.r, SCENE.width, SCENE.height);
		s.g.uniform1f(s.t, t);
		s.g.drawArrays(s.g.TRIANGLES, 0, 3);
		s.g.finish();
	}, [t]);
	return <canvas ref={ref} width={SCENE.width} height={SCENE.height} style={fill} />;
}

// ---------------------------------------------------------------- type
/** Letters rise out of a mask, 20 ms apart (T-6), and leave the same way. */
function Kinetic({ text, t, at, out, size, color = C.white, weight = 760 }: {
	text: string; t: number; at: number; out?: number; size: number; color?: string; weight?: number;
}) {
	let i = 0;
	return (
		<div style={{ display: 'flex', gap: size * 0.24, fontFamily: SANS, fontWeight: weight, fontSize: size, letterSpacing: '-0.045em', lineHeight: 1.08, color }}>
			{text.split(' ').map((w, wi) => (
				<span key={wi} style={{ display: 'inline-flex', overflow: 'hidden', padding: `0 ${size * 0.05}px ${size * 0.12}px 0`, margin: `0 -${size * 0.05}px -${size * 0.12}px 0` }}>
					{[...w].map((ch) => {
						const k = i++;
						const p = prog(t, at + k * 0.02, 0.62, ease.expo);
						const q = out === undefined ? 0 : prog(t, out + k * 0.008, 0.28, ease.exit);
						return <span key={k} style={{ display: 'inline-block', transform: `translateY(${(1 - p) * 112 - q * 112}%) rotate(${(1 - p) * 7}deg)`, transformOrigin: '0 100%' }}>{ch}</span>;
					})}
				</span>
			))}
		</div>
	);
}

function Hook({ t }: { t: number }) {
	return (
		<div style={{ ...fill, transform: `scale(${lerp(1, 1.06, clamp(t / 2))})` }}>
			<GlBackground t={t} />
			<div style={{ ...fill, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 150px' }}>
				<Kinetic text="Month-end close," t={t} at={0.05} out={1.68} size={176} />
				<Kinetic text="done by lunch." t={t} at={0.5} out={1.74} size={176} color={C.sun} />
			</div>
		</div>
	);
}

// ---------------------------------------------------------------- product UI (all live DOM)
const SERIES = [12, 18, 15, 24, 22, 31, 29, 38, 36, 47, 52, 61];
const W = 940;
const H = 300;
const pts = SERIES.map((v, i) => [i * (W / (SERIES.length - 1)), H - (v / 66) * H] as const);
const PATH = pts.reduce((d, [x, y], i) => {
	if (!i) return `M${x},${y}`;
	const [px, py] = pts[i - 1];
	const mx = (px + x) / 2;
	return `${d} C${mx},${py} ${mx},${y} ${x},${y}`;
}, '');

const money = (v: number) => '$' + Math.round(v).toLocaleString('en-US');
const card: React.CSSProperties = { background: C.white, borderRadius: 18, border: `1px solid ${C.line}`, boxShadow: '0 2px 4px rgba(13,19,48,.04), 0 18px 40px -18px rgba(13,19,48,.18)' };

function Kpi({ label, value, delta, p, hot }: { label: string; value: string; delta: string; p: number; hot?: number }) {
	return (
		<div style={{ ...card, flex: 1, padding: '24px 26px', opacity: p, transform: `translateY(${(1 - p) * 34}px)`, outline: `${(hot ?? 0) * 4}px solid ${C.sun}`, outlineOffset: 2 }}>
			<div style={{ fontSize: 19, color: C.mute, fontWeight: 500 }}>{label}</div>
			<div style={{ fontSize: 46, fontWeight: 700, letterSpacing: '-0.03em', marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
			<div style={{ fontSize: 18, color: C.mint, fontWeight: 600, marginTop: 6 }}>{delta}</div>
		</div>
	);
}

function Dashboard({ t, explode }: { t: number; explode: number }) {
	const at = 2.1;
	const z = (n: number): React.CSSProperties => ({ transform: `translateZ(${n * explode}px)` });
	const k = (i: number) => prog(t, at + 0.25 + i * 0.08, 0.5, ease.enter);
	const draw = prog(t, at + 0.55, 1.1, ease.move);
	const count = prog(t, at + 0.3, 1.0, ease.move);
	const hot = prog(t, 4.0, 0.16, ease.pop) - prog(t, 4.5, 0.4, ease.exit);
	const rows = ['Acme Robotics', 'Northfield Labs', 'Pier 9 Coffee', 'Vantage Freight', 'Juniper Health'];
	return (
		<div style={{ width: 1440, height: 860, position: 'relative', transformStyle: 'preserve-3d', fontFamily: SANS, color: C.ink }}>
			<div style={{ ...fill, background: C.paper, borderRadius: 26, border: `1px solid ${C.line}`, boxShadow: '0 60px 140px -40px rgba(11,27,143,.45)' }} />
			<div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 250, padding: 30, boxSizing: 'border-box', borderRight: `1px solid ${C.line}`, ...z(60) }}>
				<div style={{ display: 'flex', gap: 12, alignItems: 'center', fontSize: 26, fontWeight: 720, letterSpacing: '-0.03em' }}><Mark size={34} /> Tallyport</div>
				{['Overview', 'Invoices', 'Reconcile', 'Reports', 'Team'].map((s, i) => (
					<div key={s} style={{ marginTop: i ? 8 : 38, padding: '12px 14px', borderRadius: 10, fontSize: 20, fontWeight: i ? 500 : 650, color: i ? C.mute : C.cobalt, background: i ? 'transparent' : 'rgba(27,52,232,.08)' }}>{s}</div>
				))}
			</div>
			<div style={{ position: 'absolute', left: 280, right: 30, top: 30, display: 'flex', gap: 20, ...z(130) }}>
				<Kpi label="Cash collected" value={money(lerp(0, 482910, count))} delta="+18.4% this month" p={k(0)} hot={hot} />
				<Kpi label="Open invoices" value={String(Math.round(lerp(96, 14, count)))} delta="82 matched today" p={k(1)} />
				<Kpi label="Close time" value={`${lerp(72, 3.5, count).toFixed(1)} h`} delta="68 h faster" p={k(2)} />
			</div>
			<div style={{ ...card, position: 'absolute', left: 280, right: 30, top: 222, height: 400, padding: '24px 30px', boxSizing: 'border-box', opacity: k(3), ...z(220) }}>
				<div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 21, fontWeight: 650 }}>Collected per month<span style={{ fontFamily: MONO, fontWeight: 400, fontSize: 18, color: C.mute }}>FY26</span></div>
				<svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 30, right: 30, bottom: 26, width: 'calc(100% - 60px)', height: 300, overflow: 'visible' }}>
					<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.cobalt} stopOpacity=".28" /><stop offset="1" stopColor={C.cobalt} stopOpacity="0" /></linearGradient></defs>
					{[0, 1, 2, 3].map((i) => <line key={i} x1={0} x2={W} y1={(H / 3) * i} y2={(H / 3) * i} stroke={C.line} strokeWidth={1} />)}
					<path d={`${PATH} L${W},${H} L0,${H} Z`} fill="url(#a)" opacity={prog(t, at + 1.1, 0.7)} />
					<path d={PATH} fill="none" stroke={C.cobalt} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
					<circle cx={pts[11][0]} cy={pts[11][1]} r={10 * prog(t, at + 1.45, 0.35, ease.pop)} fill={C.sun} stroke={C.white} strokeWidth={4} />
				</svg>
			</div>
			<div style={{ ...card, position: 'absolute', left: 280, right: 30, top: 648, height: 182, overflow: 'hidden', ...z(130) }}>
				{rows.slice(0, 3).map((r, i) => {
					const p = prog(t, at + 0.7 + i * 0.07, 0.45);
					return (
						<div key={r} style={{ display: 'flex', alignItems: 'center', height: 60, padding: '0 28px', borderTop: i ? `1px solid ${C.line}` : 'none', fontSize: 20, fontWeight: 520, opacity: p, transform: `translateX(${(1 - p) * 26}px)` }}>
							<span style={{ width: 300 }}>{r}</span>
							<span style={{ fontFamily: MONO, color: C.mute, width: 260 }}>INV-20{41 + i}</span>
							<span style={{ width: 240, fontVariantNumeric: 'tabular-nums' }}>{money(18400 - i * 3120)}</span>
							<span style={{ marginLeft: 'auto', fontSize: 17, fontWeight: 650, color: C.mint, background: 'rgba(25,181,138,.12)', padding: '6px 14px', borderRadius: 99 }}>Matched</span>
						</div>
					);
				})}
			</div>
			<div style={{ position: 'absolute', right: -40, top: 520, width: 380, padding: '22px 24px', borderRadius: 18, background: 'rgba(255,255,255,.55)', backdropFilter: 'blur(14px)', border: '1px solid rgba(255,255,255,.8)', boxShadow: '0 30px 60px -20px rgba(13,19,48,.35)', opacity: explode, transform: `translateZ(${340 * explode}px)` }}>
				<div style={{ fontSize: 19, color: C.mute, fontWeight: 560 }}>Auto-reconcile</div>
				<div style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em', marginTop: 6 }}>82 of 82 matched</div>
			</div>
		</div>
	);
}

function Cursor({ x, y, press }: { x: number; y: number; press: number }) {
	return (
		<svg width={54} height={54} viewBox="0 0 24 24" style={{ position: 'absolute', left: x, top: y, transform: `scale(${1 - press * 0.16})`, transformOrigin: '20% 12%', filter: 'drop-shadow(0 6px 8px rgba(13,19,48,.35))' }}>
			<path d="M4 2l15 11.2-6.6.9-3.4 6.1z" fill={C.ink} stroke={C.white} strokeWidth={1.5} strokeLinejoin="round" />
		</svg>
	);
}

/** 2.0–8.0 s: tilt in, flatten, click a card, zoom to the chart, then pull back and explode the layers. */
function Product({ t }: { t: number }) {
	const enter = prog(t, 2.0, 0.95, ease.expo);
	const flat = prog(t, 2.5, 0.9, ease.camera);
	const zoom = prog(t, 4.25, 0.98, ease.camera);
	const back = prog(t, 5.9, 0.8, ease.camera);
	const z = zoom - back;
	const explode = prog(t, 6.0, 1.0, ease.camera);
	const rx = lerp(26, 0, flat) + explode * 34;
	const rz = explode * -26;
	const ry = lerp(-24, 0, flat);
	const cx = prog(t, 3.2, 0.75, ease.move);
	const press = prog(t, 3.94, 0.08, ease.linear) - prog(t, 4.04, 0.16, ease.enter);
	const scale = lerp(0.82, 1.04, enter) * lerp(1, 1.85, z) * lerp(1, 0.8, explode) * lerp(1, 1.05, clamp((t - 7) / 1));
	return (
		<div style={{ ...fill, background: `linear-gradient(180deg, #E3E9FB, ${C.paper} 70%)`, overflow: 'hidden' }}>
			<div style={{ ...fill, perspective: 2200 }}>
				<div style={{ position: 'absolute', left: 240, top: 110, transformStyle: 'preserve-3d', transformOrigin: '50% 50%', transform: `translate3d(${z * -330}px, ${(1 - enter) * 420 + z * 30 + explode * 40}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})` }}>
					<Dashboard t={t} explode={explode} />
				</div>
			</div>
			<div style={{ opacity: prog(t, 3.15, 0.2) - prog(t, 4.3, 0.2) }}>
				<Cursor x={lerp(1660, 690, cx)} y={lerp(980, 250, cx) - Math.sin(cx * Math.PI) * 60} press={press} />
			</div>
			<div style={{ position: 'absolute', left: 120, bottom: 84 }}>
				<Kinetic text="Every invoice, matched." t={t} at={6.45} out={7.72} size={84} color={C.ink} />
			</div>
		</div>
	);
}

// ---------------------------------------------------------------- ending
function Mark({ size, p = 1, color = C.cobalt }: { size: number; p?: number; color?: string }) {
	return (
		<svg width={size} height={size} viewBox="0 0 40 40">
			{[0, 1, 2].map((i) => {
				const h = (14 + i * 11) * ease.expo(clamp(p * 1.5 - i * 0.22));
				return <rect key={i} x={3 + i * 12.4} y={38 - h} width={9} height={h} rx={2.6} fill={i === 2 ? C.sun : color} />;
			})}
		</svg>
	);
}

function Ending({ t }: { t: number }) {
	const p = prog(t, 8.0, 0.9, ease.linear);
	const wipe = prog(t, 8.0, 0.6, ease.expo);
	const cta = prog(t, 8.75, 0.5);
	return (
		<div style={{ ...fill, background: C.cobalt, clipPath: `circle(${wipe * 72}% at 50% 50%)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
			<div style={{ display: 'flex', alignItems: 'center', gap: 40, transform: `scale(${lerp(0.93, 1, prog(t, 8.05, 0.55)) * lerp(1, 1.03, clamp((t - 8.6) / 1.4))})` }}>
				<Mark size={170} p={p} color={C.white} />
				<Kinetic text="Tallyport" t={t} at={8.2} size={190} />
			</div>
			<div style={{ marginTop: 46, fontFamily: SANS, fontSize: 42, fontWeight: 560, color: C.ink, background: C.sun, borderRadius: 99, padding: '18px 44px', opacity: cta, transform: `translateY(${(1 - cta) * 24}px)` }}>Close your books at tallyport.example</div>
		</div>
	);
}

export function Scene({ t }: { t: number }) {
	return (
		<div className="scene" style={{ ...fill, background: C.cobalt, overflow: 'hidden' }}>
			<style>{'.scene *{box-sizing:border-box;margin:0}'}</style>
			{t < 2 && <Hook t={t} />}
			{t >= 2 && t < 8.7 && <Product t={t} />}
			{t >= 8 && <Ending t={t} />}
		</div>
	);
}
