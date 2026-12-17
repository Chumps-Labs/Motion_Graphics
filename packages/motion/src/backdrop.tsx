// Backgrounds, drawn as the film's world asks (looks.ts). Most worlds are flat grounds whose only variation is lightness in
// the ground's own hue: a slow pool of light (or a spotlight from above) and a vignette, with grain so it never bands. Two
// worlds spend colour as light, because their films do: a gradient field moves soft fields of the brand's own colours, and
// neon draws one hue of light across black. No colour the brand doesn't own is ever mixed in.
import { useLayoutEffect, useRef } from 'react';
import { fromLab, hexRgb, oklab, tone, WORLDS, worldGrounds, type Brand, type Frame, type Look, type World } from '@mgs/spec';

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
const mix = (a: Rgb, b: Rgb, p: number) => a.map((v, i) => v + (b[i] - v) * p) as Rgb;
export const css = (c: Rgb) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
export const tint = (a: string, b: string, p: number) => css(mix(rgb(a), rgb(b), p));

/** WCAG contrast between two hex colours. */
export function contrast(a: string, b: string): number {
	const l = (c: string) => { const [r, g, bl] = rgb(c).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
	const [x, y] = [l(a), l(b)].sort((m, n) => n - m);
	return (x + 0.05) / (y + 0.05);
}

/** The text and emphasis colours to use on each kind of background in a world; `grey`, a quieter text for the words that
 * aren't emphasised, where the look's type sets emphasis by greying the rest. */
export function inks(brand: Brand, kind: 'brand' | 'paper' | 'ink', world: World = WORLDS.classic): { text: string; em: string; grey: string } {
	const { primary, accent } = brand.colours;
	const g = worldGrounds(brand.colours, world);
	const ground = g[kind];
	// On a gradient field the words sit on many colours: white or ink, whichever the field's darkest part leaves readable.
	const text = contrast('#FFFFFF', ground) >= contrast(g.ink, ground) ? '#FFFFFF' : g.ink;
	const em = kind === 'brand' && world.field !== 'flat' ? text : [accent, primary].find((c) => c !== ground && contrast(c, ground) >= 3) ?? text;
	const grey = tint(text, ground, 0.42);
	return { text, em, grey };
}

/** A ground and its lighter and darker shades, in its own hue: lightness changes, the hue never does. 0-1 RGB for the shader. */
export function shades(hex: string, kind: 'brand' | 'paper' | 'ink'): [Rgb, Rgb, Rgb] {
	const g = oklab(hexRgb(hex));
	const [up, down] = kind === 'paper' ? [0.025, 0.05] : kind === 'ink' ? [0.05, 0.035] : [0.045, 0.07];
	const at = (dL: number) => fromLab({ L: Math.min(1, Math.max(0, g.L + dL)), a: g.a, b: g.b }).map((v) => v / 255) as Rgb;
	return [at(0), at(up), at(-down)];
}

/** Set while only positions are being measured, to skip the drawing. */
export const paint = { off: false };

// a: the ground, b: a little lighter, c: a little darker, all in the ground's own hue. m: 0 a flat pool, 1 a field of the
// brand's colours (d the accent, e a shade between), 2 one hue of light across a dark ground. s: a spotlight from above.
// g: how strong the coloured light is; n: grain.
const FRAG = `precision highp float;uniform vec2 r;uniform float t;uniform float f;uniform vec3 a;uniform vec3 b;uniform vec3 c;
uniform vec3 d;uniform vec3 e;uniform float m;uniform float s;uniform float g;uniform float n;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);vec3 k;
 if(m>.5&&m<1.5){
  vec2 q1=vec2(-.6+.2*sin(t*.31),.28+.12*cos(t*.27)),q2=vec2(.55+.16*cos(t*.23),-.18+.15*sin(t*.29)),q3=vec2(.05+.22*sin(t*.17),-.5+.1*cos(t*.21));
  k=a;k=mix(k,d,exp(-dot(p-q2,p-q2)*1.9)*.95);k=mix(k,e,exp(-dot(p-q3,p-q3)*2.4)*.9);k=mix(k,b,exp(-dot(p-q1,p-q1)*2.2)*.7);
 }else{
  float dd=length(p-vec2(-.35+.12*sin(t*.23),.28+.08*cos(t*.19)));
  k=mix(a,b,smoothstep(1.1,.0,dd)*.85);
  k=mix(k,c,smoothstep(.55,1.25,length(p*vec2(.9,1.15)))*.8);
  if(s>.5){vec2 o=p-vec2(0.,.2);k=mix(c,b,exp(-dot(o*vec2(.75,1.),o*vec2(.75,1.))*2.6));}
  if(m>1.5){float x=dot(p,normalize(vec2(1.,.32)))-(-1.4+mod(t*.22,2.9));k+=d*g*exp(-x*x*34.)*exp(-p.y*p.y*1.6);}
  k+=d*g*.55*smoothstep(.62,1.45,length(p*vec2(.8,1.25)));
 }
 k+=(h(gl_FragCoord.xy+f*17.)-.5)*n;gl_FragColor=vec4(k,1.);}`;

export function Backdrop({ frame, brand, kind, t, fps, look }: { frame: Frame; brand: Brand; kind: 'brand' | 'paper' | 'ink'; t: number; fps: number; look?: Look }) {
	const world = look?.world ?? WORLDS.classic;
	const g = worldGrounds(brand.colours, world);
	const [a, b, c] = shades(g[kind], kind);
	const rgb01 = (hex: string) => hexRgb(hex).map((v) => v / 255) as Rgb;
	// The gradient field: the brand colour, its accent, and a shade between them; on paper and ink only a faint edge of it.
	const field = world.field === 'gradient' && kind === 'brand';
	const glow = world.field === 'glow' && kind === 'ink';
	const mode = field ? 1 : glow ? 2 : 0;
	const d = rgb01(field ? brand.colours.accent : brand.colours.primary);
	const e = rgb01(field ? tone(brand.colours.primary, 0.5) : brand.colours.primary);
	const edge = kind === 'brand' ? 0 : kind === 'ink' ? world.edge : world.edge * 0.4;
	const spot = world.light === 'spot' ? 1 : 0;
	const grain = look?.texture.grain ?? 0.014;
	const ref = useRef<HTMLCanvasElement>(null);
	const gl = useRef<{ g: WebGLRenderingContext; u: (n: string) => WebGLUniformLocation | null } | null>(null);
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
		g.enableVertexAttribArray(0);
		g.bindAttribLocation(pr, 0, 'p');
		g.vertexAttribPointer(g.getAttribLocation(pr, 'p'), 2, g.FLOAT, false, 0, 0);
		gl.current = { g, u: (n) => g.getUniformLocation(pr, n) };
		return () => g.getExtension('WEBGL_lose_context')?.loseContext();
	}, []);
	useLayoutEffect(() => {
		if (paint.off) return;
		const { g, u } = gl.current!;
		g.uniform2f(u('r'), frame.w, frame.h);
		g.uniform1f(u('t'), t);
		g.uniform1f(u('f'), Math.round(t * fps) % 64); // grain is seeded by the frame number, never by time
		g.uniform3fv(u('a'), a);
		g.uniform3fv(u('b'), b);
		g.uniform3fv(u('c'), c);
		g.uniform3fv(u('d'), d);
		g.uniform3fv(u('e'), e);
		g.uniform1f(u('m'), mode);
		g.uniform1f(u('s'), spot);
		g.uniform1f(u('g'), edge);
		g.uniform1f(u('n'), grain);
		g.drawArrays(g.TRIANGLES, 0, 3);
		g.finish();
	});
	return <canvas ref={ref} width={frame.w} height={frame.h} style={{ position: 'absolute', inset: 0 }} />;
}
