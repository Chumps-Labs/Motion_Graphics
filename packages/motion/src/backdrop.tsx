// Backgrounds: a flat ground, as in top films (measured: nine frames of ten have a near-neutral ground, and multi-colour
// gradients are rare). Paper and ink are made neutral; the brand colour is used flat. The only variation is lightness in the
// ground's own hue: a slow pool of light and a soft vignette, with grain so it never bands. No other hue is ever mixed in.
import { useLayoutEffect, useRef } from 'react';
import { fromLab, grounds, hexRgb, oklab, type Brand, type Frame } from '@mgs/spec';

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

/** The text and emphasis colours to use on each kind of background. */
export function inks(brand: Brand, kind: 'brand' | 'paper' | 'ink'): { text: string; em: string } {
	const { primary, accent } = brand.colours;
	const g = grounds(brand.colours);
	const ground = g[kind];
	const text = contrast('#FFFFFF', ground) >= contrast(g.ink, ground) ? '#FFFFFF' : g.ink;
	const em = [accent, primary].find((c) => c !== ground && contrast(c, ground) >= 3) ?? text;
	return { text, em };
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

// a: the ground, b: a little lighter, c: a little darker, all in the ground's own hue.
const FRAG = `precision highp float;uniform vec2 r;uniform float t;uniform float f;uniform vec3 a;uniform vec3 b;uniform vec3 c;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);
 float d=length(p-vec2(-.35+.12*sin(t*.23),.28+.08*cos(t*.19)));
 vec3 k=mix(a,b,smoothstep(1.1,.0,d)*.85);
 k=mix(k,c,smoothstep(.55,1.25,length(p*vec2(.9,1.15)))*.8);
 k+=(h(gl_FragCoord.xy+f*17.)-.5)*.014;gl_FragColor=vec4(k,1.);}`;

export function Backdrop({ frame, brand, kind, t, fps }: { frame: Frame; brand: Brand; kind: 'brand' | 'paper' | 'ink'; t: number; fps: number }) {
	const [a, b, c] = shades(grounds(brand.colours)[kind], kind);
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
		g.drawArrays(g.TRIANGLES, 0, 3);
		g.finish();
	});
	return <canvas ref={ref} width={frame.w} height={frame.h} style={{ position: 'absolute', inset: 0 }} />;
}
