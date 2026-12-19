// Light as a liquid: flowing silk in the brand's own colours with a wet shine, glossy balls in and out of focus, letters cut out of it;
// and what a lens adds to a picture: flare, leaks, split colours, a hand that isn't quite steady. For bright, shiny, camera-led films.
import { useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { clamp } from './time.ts';

// ---------------------------------------------------------------- shaders
/** One WebGL context draws every shader on the page, and each layer keeps a copy of its picture: Chrome allows only a few contexts. */
let press: { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; made: Map<string, WebGLProgram> } | undefined;
type Uniform = number | number[];
function shade(code: string, w: number, h: number, u: Record<string, Uniform>): HTMLCanvasElement {
	if (!press) { const canvas = document.createElement('canvas'); const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: true })!; press = { canvas, gl, made: new Map() };
		// one triangle that covers everything, for every shader
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	}
	const { canvas, gl, made } = press;
	if (canvas.width < w || canvas.height < h) [canvas.width, canvas.height] = [Math.max(w, canvas.width), Math.max(h, canvas.height)];
	let p = made.get(code);
	if (!p) {
		p = gl.createProgram()!;
		for (const [type, src] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;out vec4 o;uniform vec2 size;uniform float t;\n${code}`]] as const) {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`The shader does not compile: ${gl.getShaderInfoLog(s)}`);
			gl.attachShader(p, s);
		}
		gl.bindAttribLocation(p, 0, 'p');
		gl.linkProgram(p);
		made.set(code, p);
	}
	gl.useProgram(p);
	gl.viewport(0, canvas.height - h, w, h);
	for (const [k, v] of Object.entries({ size: [w, h], ...u })) {
		const at = gl.getUniformLocation(p, k);
		if (!at) continue;
		if (typeof v === 'number') gl.uniform1f(at, v); else if (v.length === 2) gl.uniform2fv(at, v); else if (v.length === 3) gl.uniform3fv(at, v); else if (v.length === 4) gl.uniform4fv(at, v); else gl.uniform3fv(at, v);
	}
	gl.uniform2f(gl.getUniformLocation(p, 'low'), 0, canvas.height - h);
	gl.disable(gl.BLEND);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	return canvas;
}
/**
 * A picture from a fragment shader (GLSL ES 3.0, body only): write `void main() { vec2 q = at(); ... o = vec4(colour, 1.); }`. `at()` is 0..1
 * across with y up, `size` the picture in px, `t` the time you give it. Uniforms by name; a list of colours is a `vec3[]`.
 */
export function Shader({ w, h, t, code, u = {}, fine = 1, style }: { w: number; h: number; t: number; code: string; u?: Record<string, Uniform>; /** below 1 draws it smaller and stretches it: quicker, for soft pictures */ fine?: number; style?: CSSProperties }) {
	const ref = useRef<HTMLCanvasElement>(null);
	const [pw, ph] = [Math.round(w * fine), Math.round(h * fine)];
	useLayoutEffect(() => { const c = ref.current!.getContext('2d')!; c.clearRect(0, 0, pw, ph); c.drawImage(shade(`uniform vec2 low;vec2 at(){return (gl_FragCoord.xy-low)/size;}\n${code}`, pw, ph, { ...u, t }), 0, 0, pw, ph, 0, 0, pw, ph); });
	return <canvas ref={ref} width={pw} height={ph} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, ...style }} />;
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** Exactly four colours, whatever was given, as one list. */
const four = (c: string[]) => Array.from({ length: 4 }, (_, i) => rgb(c[Math.min(c.length - 1, Math.round((i * (c.length - 1)) / 3))])).flat();

const SILK = `uniform vec3 c[4];uniform float folds,shine,seed,grain,zoom;
float field(vec2 p){for(float i=1.;i<6.;i++){p.x+=.62/i*sin(i*1.35*p.y+t*(.35+.07*i)+seed*i*1.7);p.y+=.55/i*cos(i*1.55*p.x-t*(.28+.05*i)+seed*2.3*i);}return p.x*.9+p.y*.7;}
void main(){vec2 q=(at()-.5)*vec2(size.x/size.y,1.)*folds/zoom;
float e=.0035*folds;float f=field(q);float fx=field(q+vec2(e,0.))-f,fy=field(q+vec2(0.,e))-f;
float s=f*1.15;float w=.5+.5*sin(s*2.1);float v=.5+.5*sin(s*.85+1.3);
vec3 k=mix(mix(c[0],c[1],smoothstep(.05,.95,w)),mix(c[2],c[3],smoothstep(.1,.9,v)),smoothstep(.15,.9,.5+.5*sin(s*1.35+.6)));
vec2 g=vec2(fx,fy)/e*cos(s*2.1)*.55;vec3 n=normalize(vec3(-g,1.15));
vec3 l1=normalize(vec3(-.45,.75,.62)),l2=normalize(vec3(.8,-.1,.55));
float d=.62+.38*dot(n,l1);float sp=pow(max(dot(n,normalize(l1+vec3(0.,0.,1.))),0.),70.)*1.15+pow(max(dot(n,normalize(l2+vec3(0.,0.,1.))),0.),26.)*.28;
float rim=pow(1.-n.z,2.2);
vec3 x=k*(.72+.5*d)+shine*(vec3(1.)*sp+mix(k,vec3(1.),.55)*rim*.34);
float r=fract(sin(dot(gl_FragCoord.xy+floor(t*30.)*7.3,vec2(12.9898,78.233)))*43758.5453)-.5;
o=vec4(clamp(x+r*grain,0.,1.),1.);}`;
/** Folds of wet silk in up to four of the brand's colours, flowing. `folds` is how many there are, `shine` how wet (0 matte), `speed` goes into `t`. */
export const Silk = ({ w, h, t, colours, folds = 2.2, shine = 1, seed = 1, grain = 0.03, zoom = 1, style }: { w: number; h: number; t: number; colours: string[]; folds?: number; shine?: number; seed?: number; grain?: number; zoom?: number; style?: CSSProperties }) =>
	<Shader w={w} h={h} t={t} code={SILK} u={{ c: four(colours), folds, shine, seed, grain, zoom }} style={style} />;

const BALLS = `uniform vec3 c[4];uniform vec4 b[24];uniform float n,focus,shine;
void main(){vec2 p=gl_FragCoord.xy-low;vec4 a=vec4(0.);
for(int i=0;i<24;i++){if(float(i)>=n)break;vec4 s=b[i];float R=s.z;float blur=1.5+abs(s.w-focus)*R*.55;vec2 d=(p-s.xy)/R;float m=length(d);
float cover=1.-smoothstep(1.-blur/R,1.+blur/R,m);if(cover<=0.)continue;
float z=sqrt(max(0.,1.-m*m));vec3 nn=vec3(d,z);
float h=fract(sin(float(i)*91.7)*431.5);vec3 k=mix(mix(c[0],c[1],smoothstep(-.9,.7,d.y+d.x*.4)),mix(c[2],c[3],h),.35+.3*h);
vec3 r=reflect(vec3(0.,0.,-1.),nn);vec3 deep=pow(k,vec3(2.6));
float lit=clamp(dot(nn,normalize(vec3(-.45,.75,.5)))*.5+.5,0.,1.);vec3 x=mix(deep,k,smoothstep(.12,.82,lit));
x+=mix(k,vec3(1.),.25)*.5*pow(clamp(1.-z,0.,1.),1.6)*smoothstep(.1,-.9,d.y-d.x*.35);
float win=smoothstep(.05,.0,abs(r.x+.42+r.y*.12)-.2)*smoothstep(.05,.0,abs(r.y-.66)-.15)*smoothstep(.0,.03,abs(r.x+.42+r.y*.12)-.012);
float strip=smoothstep(.06,.0,abs(r.x-.78)-.035)*smoothstep(.12,.0,abs(r.y-.1)-.5);float fr=pow(1.-z,3.5);
x=mix(x,mix(k,vec3(1.),.72),shine*fr*.85);x+=shine*(win*.92+strip*.55+.1*smoothstep(.2,.95,r.y));
a.rgb=mix(a.rgb,x,cover);a.a=max(a.a,cover);}
o=vec4(a.rgb*a.a,a.a);}`;
export interface Ball { x: number; y: number; r: number; /** 0 near to 1 far: how it falls out of focus, and what it stands behind */ z?: number }
/** Glossy balls, far ones first; those away from `focus` (0..1) blur like a real lens has them. */
export function Balls({ w, h, t, balls, colours, focus = 0.4, shine = 1, style }: { w: number; h: number; t: number; balls: Ball[]; colours: string[]; focus?: number; shine?: number; style?: CSSProperties }) {
	const far = [...balls].sort((a, b) => (b.z ?? 0.4) - (a.z ?? 0.4)).slice(0, 24);
	const list = Array.from({ length: 24 }, (_, i) => far[i] ? [far[i].x, h - far[i].y, Math.max(1, far[i].r), far[i].z ?? 0.4] : [0, 0, 1, 0]);
	return <Shader w={w} h={h} t={t} code={BALLS.replace(/uniform vec4 b\[24\];/, list.map((_, i) => `uniform vec4 b${i};`).join('')).replace('void main(){', `void main(){vec4 b[24]=vec4[24](${list.map((_, i) => `b${i}`).join(',')});`)} u={{ c: four(colours), n: far.length, focus, shine, ...Object.fromEntries(list.map((v, i) => [`b${i}`, v])) }} style={style} />;
}

const POUR = `uniform vec3 c[4];uniform float level,seed,shine,drips,thick;
float h1(float n){return fract(sin(n*127.1+seed*311.7)*43758.5453);}
float smin(float a,float b,float k){float m=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,m)-k*m*(1.-m);}
float field(vec2 p){for(float i=1.;i<5.;i++){p.x+=.5/i*sin(i*1.4*p.y+t*(.5+.1*i)+seed*i);p.y+=.4/i*cos(i*1.6*p.x-t*.3+seed*2.*i);}return p.x*.8+p.y;}
float body(vec2 p){float y=size.y-p.y;float u=p.x/size.y;
float top=level*size.y+size.y*(.035*sin(u*5.1+seed*3.)+.02*sin(u*11.3+t*.7+seed));float d=y-top;
for(float i=0.;i<18.;i++){if(i>=drips)break;float w=size.x/drips;float x=(i+.5+(h1(i)-.5)*.75)*w;float r=size.y*(.018+.03*h1(i+9.));
float run=size.y*(.06+.75*pow(h1(i+20.),1.6))*smoothstep(-.1,.55,level+.12)*(.7+.5*level);float end=top+run;
float bx=abs(p.x-x);float s=max(y-end,0.);float neck=r*(.62+.38*smoothstep(end-size.y*.16,end,y));
float cap=length(vec2(bx,y-end))-r*1.08;float col=y<end?bx-neck:1e4;d=smin(d,min(cap,col),size.y*.045);}
return d;}
void main(){vec2 p=gl_FragCoord.xy-low;float d=body(p);float e=1.5;
vec2 g=vec2(body(p+vec2(e,0.))-body(p-vec2(e,0.)),body(p+vec2(0.,e))-body(p-vec2(0.,e)))/(2.*e);
float depth=clamp(-d/(size.y*.05*thick),0.,1.);float slope=pow(1.-depth,2.2);
vec2 q=(p/size.y-.5)*2.3;float f=field(q);vec2 ff=vec2(field(q+vec2(.01,0.))-f,field(q+vec2(0.,.01))-f)/.01;
float wv=.5+.5*sin(f*2.4);vec3 k=mix(mix(c[0],c[1],smoothstep(.05,.95,wv)),mix(c[2],c[3],.5+.5*sin(f*1.1+1.)),.4*smoothstep(.2,.9,.5+.5*sin(f*1.5)));
vec3 n=normalize(vec3(g*slope*1.7-ff*.22*cos(f*2.4)*depth,1.));
vec3 l=normalize(vec3(-.45,.75,.62));float sp=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),60.);float sp2=pow(max(dot(n,normalize(vec3(.7,-.3,.6)+vec3(0.,0.,1.))),0.),24.);
vec3 x=k*(.6+.5*dot(n,l))+shine*(sp*1.1+sp2*.25*k+.25*slope*mix(k,vec3(1.),.4));
float in1=smoothstep(.9,-.9,d);float sh=(1.-in1)*.42*smoothstep(size.y*.05,0.,body(p+vec2(-size.y*.012,size.y*.022)));
o=vec4(clamp(x,0.,1.)*in1,in1+sh*(1.-in1));}`;
/**
 * Thick, wet liquid pouring down over whatever is behind it, in long drips: `level` is how far its edge has come, 0 at the top to 1 at the bottom (begin at -0.2
 * and go on to 1.2, when nothing else is left). A glossy way to leave one picture for another.
 */
export const Pour = ({ w, h, t, level, colours, drips = 11, thick = 1, shine = 1, seed = 1, style }: { w: number; h: number; t: number; level: number; colours: string[]; drips?: number; thick?: number; shine?: number; seed?: number; style?: CSSProperties }) =>
	level <= -0.2 ? null : <Shader w={w} h={h} t={t} code={POUR} u={{ c: four(colours), level, seed, shine, drips, thick }} style={style} />;

/** Whatever you put in `fill` shows only through `children` (text or shapes in black); all around it is `around` (a light colour). For letters made of silk. */
export const CutOut = ({ fill, around = '#FFFFFF', children, style }: { fill: ReactNode; around?: string; children: ReactNode; style?: CSSProperties }) => (
	<div style={{ position: 'absolute', inset: 0, isolation: 'isolate', ...style }}>{fill}<div style={{ position: 'absolute', inset: 0, background: around, color: '#000', mixBlendMode: 'screen' }}>{children}</div></div>
);

// ---------------------------------------------------------------- the lens
const sway = (t: number, seed: number) => Math.sin(t * 1.7 + seed) * 0.5 + Math.sin(t * 2.9 + seed * 2.3) * 0.3 + Math.sin(t * 5.3 + seed * 4.1) * 0.2;
/** A camera held by a person: small drifts and tilts that never repeat. `k` 1 is a calm hand. Use as a CSS transform on everything in front of it. */
export const handheld = (t: number, k = 1): string => `translate(${(sway(t, 1) * 7 * k).toFixed(2)}px, ${(sway(t, 7) * 6 * k).toFixed(2)}px) rotate(${(sway(t * 0.8, 13) * 0.28 * k).toFixed(3)}deg) scale(${1 + 0.012 * k})`;

/** Splits the colours of everything inside, as a cheap lens or a hard knock does: `by` px. */
export function Split({ by, children }: { by: number; children: ReactNode }) {
	const id = useId().replace(/[^a-z0-9]/gi, '');
	if (Math.abs(by) < 0.2) return <>{children}</>;
	const only = (r: number, g: number, b: number) => `${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0`;
	return (
		<div style={{ position: 'absolute', inset: 0, filter: `url(#s${id})` }}>
			<svg width={0} height={0} style={{ position: 'absolute' }}><filter id={`s${id}`} x="-2%" y="-2%" width="104%" height="104%" colorInterpolationFilters="sRGB">
				<feColorMatrix in="SourceGraphic" values={only(1, 0, 0)} result="r0" /><feOffset in="r0" dx={-by} dy={by * 0.12} result="r" />
				<feColorMatrix in="SourceGraphic" values={only(0, 1, 0)} result="g" />
				<feColorMatrix in="SourceGraphic" values={only(0, 0, 1)} result="b0" /><feOffset in="b0" dx={by} dy={-by * 0.12} result="b" />
				<feBlend in="r" in2="g" mode="screen" result="rg" /><feBlend in="rg" in2="b" mode="screen" />
			</filter></svg>
			{children}
		</div>
	);
}

/** Everything inside smeared one way, as when a camera whips past: `by` px, along `turn` degrees (0 sideways, 90 up and down). */
export function Smear({ by, turn = 0, children }: { by: number; turn?: number; children: ReactNode }) {
	const id = useId().replace(/[^a-z0-9]/gi, '');
	if (Math.abs(by) < 0.5) return <>{children}</>;
	return (
		<div style={{ position: 'absolute', inset: 0, transform: `rotate(${turn}deg)`, filter: `url(#w${id})` }}>
			<svg width={0} height={0} style={{ position: 'absolute' }}><filter id={`w${id}`} x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation={`${Math.abs(by) / 2.4} 0`} edgeMode="duplicate" /></filter></svg>
			<div style={{ position: 'absolute', inset: 0, transform: `rotate(${-turn}deg)` }}>{children}</div>
		</div>
	);
}
/** Everything inside rushing at the lens or away from it, smeared out from one point: `by` is how much bigger the far end of the smear is (0.3 is a lot). */
export const Rush = ({ by, x = 0.5, y = 0.5, n = 9, children }: { by: number; x?: number; y?: number; n?: number; children: ReactNode }) => (Math.abs(by) < 0.004 ? <>{children}</> : (
	<div style={{ position: 'absolute', inset: 0 }}>{Array.from({ length: n }, (_, i) => <div key={i} {...(i && { 'data-scenery': '' })} style={{ position: 'absolute', inset: 0, opacity: 1 / (i + 1), transform: `scale(${1 + (by * i) / (n - 1)})`, transformOrigin: `${x * 100}% ${y * 100}%` }}>{children}</div>)}</div>
));

/** Light straight into the lens at (x, y): a burst, a long streak across the frame, and ghosts on the far side of the middle. `k` 0..1. */
export function Flare({ w, h, x, y, k, tint = '#FFFFFF' }: { w: number; h: number; x: number; y: number; k: number; tint?: string }) {
	if (k <= 0.004) return null;
	const [cx, cy] = [w / 2, h / 2];
	const a = (v: number) => `color-mix(in srgb, ${tint} ${(clamp(v * k) * 100).toFixed(1)}%, transparent)`;
	const spot = (px: number, py: number, r: number, bg: string, extra: CSSProperties = {}, key?: number) => <div key={key} style={{ position: 'absolute', left: px - r, top: py - r, width: r * 2, height: r * 2, borderRadius: '50%', background: bg, ...extra }} />;
	return (
		<div data-scenery="" style={{ position: 'absolute', inset: 0, overflow: 'hidden', mixBlendMode: 'screen', pointerEvents: 'none' }}>
			{spot(x, y, h * 0.75, `radial-gradient(closest-side, ${a(0.5)}, ${a(0.13)} 35%, transparent)`)}
			{spot(x, y, h * 0.16, `radial-gradient(closest-side, rgb(255 255 255 / ${clamp(k)}), ${a(0.7)} 30%, transparent)`)}
			{spot(x, y, h * 0.42, `repeating-conic-gradient(from 12deg, ${a(0.3)} 0deg 1.2deg, transparent 2.4deg 20deg)`, { maskImage: 'radial-gradient(closest-side, #000, transparent)' })}
			<div style={{ position: 'absolute', left: x - w, top: y - 5, width: w * 2, height: 10, background: `radial-gradient(closest-side, rgb(255 255 255 / ${clamp(k * 0.95)}), ${a(0.45)} 30%, transparent)` }} />
			{[[0.35, 0.05, 0.16], [0.8, 0.028, 0.2], [1.25, 0.1, 0.1], [1.6, 0.045, 0.16], [2.05, 0.17, 0.08]].map(([d, r, v], i) => spot(x + (cx - x) * d, y + (cy - y) * d, h * r, `radial-gradient(closest-side, ${a(v * 0.35)} 60%, ${a(v)} 92%, transparent)`, {}, i))}
		</div>
	);
}

/** Stray light washing in from the edges, as when a camera's back isn't shut. `colours` from the brand; `k` 0..1. */
export const Leak = ({ w, h, t, colours, k, seed = 1 }: { w: number; h: number; t: number; colours: string[]; k: number; seed?: number }) => (k <= 0.004 ? null : (
	<div data-scenery="" style={{ position: 'absolute', inset: 0, overflow: 'hidden', mixBlendMode: 'screen', pointerEvents: 'none', opacity: clamp(k) }}>
		{[0, 1, 2].map((i) => { const s = i % 2 ? -1 : 1; const r = h * (0.75 + 0.2 * i); return <div key={i} style={{ position: 'absolute', left: (i % 2 ? w : 0) - r + s * sway(t * 0.5, seed + i * 3) * w * 0.12, top: h * (0.2 + 0.3 * i) - r + sway(t * 0.4, seed + i * 5) * h * 0.2, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(closest-side, ${colours[i % colours.length]}, transparent)`, opacity: 0.85 - i * 0.2 }} />; })}
	</div>
));
