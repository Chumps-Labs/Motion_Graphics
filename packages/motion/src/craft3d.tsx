// Things made by hand and filmed on a table: cut paper and card, wood, felt, cloth, clay, cotton, foil and thread, under one lamp, through
// a macro lens. What makes them look real: a cut edge is thick and paler than its face, no surface is quite flat, the lamp is warm and
// its shadow soft, only a few centimetres are in focus, and a hand moved everything between two photographs, so it steps and shivers.
// Give what is moved by hand `held(now)` time (12 a second), and the camera plain `t`.
import { useMemo, type ReactNode } from 'react';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as THREE from 'three';
import { DepthOfField, EffectComposer, memo, N8AO, TONE, ToneMapping, Vignette } from './three.tsx';

type V3 = [number, number, number];
type Pt = [x: number, y: number];
const dice = (seed: number) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

// ---------------------------------------------------------------- what things are made of
export type Stuff = 'paper' | 'card' | 'wood' | 'felt' | 'cloth' | 'clay' | 'cotton' | 'foil';
/** Smooth noise that tiles, about 0 to 1: each layer is how many cells across and down, and how much it counts. */
function cloud(n: number, layers: [cx: number, cy: number, weight: number][], seed: number): Float32Array {
	const out = new Float32Array(n * n);
	const rnd = dice(seed);
	const all = layers.reduce((s, l) => s + l[2], 0);
	for (const [cx, cy, weight] of layers) {
		const g = Float32Array.from({ length: cx * cy }, rnd);
		for (let y = 0; y < n; y++) {
			const fy = (y / n) * cy, y0 = Math.floor(fy), py = fy - y0, sy = py * py * (3 - 2 * py);
			const r0 = (y0 % cy) * cx, r1 = ((y0 + 1) % cy) * cx;
			for (let x = 0; x < n; x++) {
				const fx = (x / n) * cx, x0 = Math.floor(fx), px = fx - x0, sx = px * px * (3 - 2 * px);
				const a = x0 % cx, b = (x0 + 1) % cx;
				const t = g[r0 + a] + (g[r0 + b] - g[r0 + a]) * sx, u = g[r1 + a] + (g[r1 + b] - g[r1 + a]) * sx;
				out[y * n + x] += ((t + (u - t) * sy) * weight) / all;
			}
		}
	}
	return out;
}
function canvasOf(n: number, at: (i: number, x: number, y: number) => [number, number, number], over?: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
	const c = document.createElement('canvas');
	c.width = c.height = n;
	const g = c.getContext('2d')!;
	const d = g.createImageData(n, n);
	for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const v = at(i, x, y); d.data[i * 4] = v[0]; d.data[i * 4 + 1] = v[1]; d.data[i * 4 + 2] = v[2]; d.data[i * 4 + 3] = 255; }
	g.putImageData(d, 0, 0);
	over?.(g);
	return c;
}
const grey = (v: number): [number, number, number] => { const b = Math.max(0, Math.min(255, v * 255)); return [b, b, b]; };
/** Short curved hairs, drawn all over and across the edges so the tile has no seam. */
const hairs = (n: number, count: number, long: number, seed: number, ink: (k: number) => string) => (g: CanvasRenderingContext2D) => {
	const r = dice(seed);
	for (let i = 0; i < count; i++) {
		const [x, y, a, b, l] = [r() * n, r() * n, r() * 6.28, (r() - 0.5) * 2.4, long * (0.4 + r())];
		g.strokeStyle = ink(r());
		g.lineWidth = 0.7 + r() * 0.8;
		for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
			if (x + ox < -long * 2 || y + oy < -long * 2 || x + ox > n + long * 2 || y + oy > n + long * 2) continue;
			g.beginPath();
			g.moveTo(x + ox, y + oy);
			g.quadraticCurveTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l, x + ox + Math.cos(a) * l + Math.cos(a + b) * l, y + oy + Math.sin(a) * l + Math.sin(a + b) * l);
			g.stroke();
		}
	}
};
/** Each material's two pictures, its colour (white where it takes the colour you give) and its relief, and how many units one tile covers. */
function skin(of: Stuff): { map: HTMLCanvasElement; bump: HTMLCanvasElement; span: number } {
	return memo(`craft skin ${of}`, () => {
		const N = 1024;
		if (of === 'wood') {
			const long = cloud(N, [[2, 36, 1], [4, 120, 0.9], [10, 420, 0.8]], 3), bend = cloud(N, [[2, 5, 1], [5, 9, 0.4]], 8);
			const plank = (y: number) => Math.floor((y / N) * 4), gap = (y: number) => { const p = ((y / N) * 4) % 1; return p < 0.008 || p > 0.992 ? 0.35 : 1; };
			const grain = (i: number, y: number) => { const k = plank(y); return 0.5 + 0.5 * Math.sin((y / N) * 150 + bend[i] * 34 + k * 2.1); };
			return {
				span: 11,
				map: canvasOf(N, (i, _x, y) => { const k = plank(y); const v = (0.62 + 0.5 * (long[i] - 0.5) * 1.5 + 0.1 * grain(i, y) + [0, 0.05, -0.05, 0.02][k]) * gap(y); return [v * 208, v * 150, v * 102]; }),
				bump: canvasOf(N, (i, _x, y) => grey((0.55 + (long[i] - 0.5) * 0.9 + 0.08 * grain(i, y)) * gap(y))),
			};
		}
		if (of === 'cloth') {
			const n = cloud(N, [[8, 8, 1], [200, 200, 0.6]], 5);
			const weave = (x: number, y: number) => { const [u, v] = [(x / N) * 150 * Math.PI, (y / N) * 150 * Math.PI]; const over = (Math.floor(u / Math.PI) + Math.floor(v / Math.PI)) % 2; return over ? Math.abs(Math.sin(u)) : Math.abs(Math.sin(v)) * 0.82; };
			return { span: 2.4, map: canvasOf(N, (i, x, y) => grey(0.78 + 0.16 * weave(x, y) + 0.14 * (n[i] - 0.5))), bump: canvasOf(N, (i, x, y) => grey(0.2 + 0.6 * weave(x, y) + 0.25 * (n[i] - 0.5))) };
		}
		if (of === 'foil') {
			// Crumpled: flat facets that meet in creases.
			const r = dice(21), m = 13;
			const p = Array.from({ length: m * m }, () => [r(), r(), r() * 6.28, 0.5 + r()]);
			const face = (x: number, y: number) => { const [u, v] = [(x / N) * m, (y / N) * m]; const [cx, cy] = [Math.floor(u), Math.floor(v)]; let [best, value] = [9, 0]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = p[((cy + b + m) % m) * m + ((cx + a + m) % m)]; const [dx, dy] = [u - (cx + a + q[0]), v - (cy + b + q[1])]; const d = dx * dx + dy * dy; if (d < best) { best = d; value = 0.5 + (dx * Math.cos(q[2]) + dy * Math.sin(q[2])) * 0.42 * q[3]; } } return value; };
			return { span: 2, map: canvasOf(N, () => [255, 255, 255]), bump: canvasOf(N, (_, x, y) => grey(face(x, y))) };
		}
		if (of === 'clay') {
			const n = cloud(N, [[5, 5, 1], [13, 13, 0.5], [60, 60, 0.12], [260, 260, 0.06]], 9);
			// thumbs: patches of fine ridges
			const thumbs = (g: CanvasRenderingContext2D) => { const r = dice(4); for (let i = 0; i < 26; i++) { const [x, y, a, s] = [r() * N, r() * N, r() * 6.28, 34 + r() * 30]; for (let k = 2; k < 13; k++) { g.strokeStyle = `rgb(0 0 0 / ${0.13 * (1 - k / 15)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, (s * k) / 13, (s * 1.5 * k) / 13, a, 0.3, 5.4); g.stroke(); } } };
			return { span: 2.6, map: canvasOf(N, (i) => grey(0.93 + 0.12 * (n[i] - 0.5))), bump: canvasOf(N, (i) => grey(n[i]), thumbs) };
		}
		if (of === 'felt' || of === 'cotton') {
			const n = cloud(N, of === 'felt' ? [[14, 14, 0.5], [230, 230, 1], [500, 500, 0.8]] : [[17, 17, 0.6], [70, 70, 0.5], [330, 330, 1]], 12);
			return { span: of === 'felt' ? 1.6 : 1.2, map: canvasOf(N, (i) => grey((of === 'felt' ? 0.8 : 0.94) + 0.26 * (n[i] - 0.5)), hairs(N, of === 'felt' ? 5200 : 900, of === 'felt' ? 9 : 26, 6, (k) => `rgb(${k > 0.5 ? '255 255 255' : '60 50 40'} / ${of === 'felt' ? 0.16 : 0.05})`)), bump: canvasOf(N, (i) => grey(n[i]), hairs(N, of === 'felt' ? 5200 : 9000, of === 'felt' ? 9 : 30, 6, (k) => `rgb(${k > 0.4 ? '255 255 255' : '0 0 0'} / .34)`)) };
		}
		const rough = of === 'card';
		const n = cloud(N, [[4, 4, 0.9], [11, 11, 0.4], [150, 150, rough ? 0.34 : 0.2], [420, 420, 0.3]], rough ? 2 : 1);
		return { span: 2.6, map: canvasOf(N, (i) => grey(0.965 + 0.07 * (n[i] - 0.5)), hairs(N, rough ? 520 : 260, 12, 3, (k) => `rgb(${k > 0.45 ? '90 70 50' : '255 255 255'} / ${0.05 + 0.08 * k})`)), bump: canvasOf(N, (i) => grey(n[i]), hairs(N, rough ? 1500 : 800, 12, 3, (k) => `rgb(${k > 0.4 ? '255 255 255' : '0 0 0'} / .16)`)) };
	});
}
const FINISH: Record<Stuff, { roughness: number; bumpScale: number; metalness?: number; sheen?: number; clearcoat?: number }> = {
	paper: { roughness: 0.93, bumpScale: 1.6 }, card: { roughness: 0.96, bumpScale: 2.2 }, wood: { roughness: 0.62, bumpScale: 2.4, clearcoat: 0.12 }, felt: { roughness: 1, bumpScale: 4, sheen: 0.9 },
	cloth: { roughness: 0.95, bumpScale: 2.4, sheen: 0.35 }, clay: { roughness: 0.56, bumpScale: 5, clearcoat: 0.1 }, cotton: { roughness: 1, bumpScale: 0.9, sheen: 1 }, foil: { roughness: 0.28, bumpScale: 9, metalness: 1 },
};
/**
 * The surface of something, inside a `<mesh>` in place of a material. On `cut` shapes it lies at its true size; on a plane, box, sphere or
 * cylinder say how many units its picture runs `over`, [across, up]. `glow` is light of its own, as paper has with a lamp behind it.
 */
export function Made({ of = 'card', color = '#FFFFFF', over = [1, 1], glow = 0, light = color, ...rest }: { of?: Stuff; color?: string; over?: [number, number]; glow?: number; light?: string; attach?: string; [more: string]: unknown }) {
	const { map, bump, span } = skin(of);
	// One picture on the graphics card for every piece of a material: a copy of a texture shares its picture, and only tiles it differently.
	const size = over.map((v) => Math.max(0.05, Math.round(v * 20) / 20));
	const tile = (c: HTMLCanvasElement, kind: 'map' | 'bump') => memo(`craft ${of} ${kind} ${size}`, () => {
		const one = memo(`craft ${of} ${kind}`, () => {
			const t = new THREE.CanvasTexture(c);
			t.wrapS = t.wrapT = THREE.RepeatWrapping;
			t.anisotropy = 8;
			if (kind === 'map') t.colorSpace = THREE.SRGBColorSpace;
			return t;
		});
		const t = one.clone();
		t.version = one.version; // not `needsUpdate`, which would send the picture again
		t.repeat.set(size[0] / span, size[1] / span);
		return t;
	});
	return <meshPhysicalMaterial color={color} map={tile(map, 'map')} bumpMap={tile(bump, 'bump')} emissive={light} emissiveIntensity={glow} side={THREE.DoubleSide} sheenColor="#ffffff" sheenRoughness={0.6} clearcoatRoughness={0.5} {...FINISH[of]} {...rest} />;
}

// ---------------------------------------------------------------- cutting
const areaOf = (p: Pt[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const holds = (p: Pt[], [x, y]: Pt) => { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside; return inside; };
/** Closed outlines as shapes: an outline inside another is a hole in it, and one inside that is solid again. */
function nest(loops: Pt[][]): THREE.Shape[] {
	const all = loops.filter((l) => l.length > 2 && Math.abs(areaOf(l)) > 1e-7).map((l) => ({ l, depth: loops.filter((o) => o !== l && holds(o, l[0])).length }));
	const v = (l: Pt[]) => l.map(([x, y]) => new THREE.Vector2(x, y));
	return all.filter((a) => a.depth % 2 === 0).map((a) => {
		const s = new THREE.Shape(v(a.l));
		for (const b of all) if (b.depth === a.depth + 1 && holds(a.l, b.l[0])) s.holes.push(new THREE.Path(v(b.l)));
		return s;
	});
}
/** The outlines of an SVG path, y turned up as in space. */
const drawn = (d: string): Pt[][] => new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d.replace(/"/g, '')}"/></svg>`).paths.flatMap((p) => p.subPaths.map((s) => s.getPoints(20).map((q): Pt => [q.x, -q.y])));
/**
 * Something cut out of a sheet `thick` units thick, its front face at z 0: an outline as points (y up) or an SVG path (y down, as drawn). Holes
 * work. One unit is a few centimetres: card is about 0.05 thick, paper 0.015.
 */
export function cut(outline: string | Pt[] | Pt[][], thick = 0.05): THREE.BufferGeometry {
	return memo(`cut ${thick} ${typeof outline === 'string' ? outline : JSON.stringify(outline)}`, () => press(nest(typeof outline === 'string' ? drawn(outline) : typeof outline[0][0] === 'number' ? [outline as Pt[]] : (outline as Pt[][])), thick));
}
function press(shapes: THREE.Shape[], thick: number, soft = Math.min(0.008, thick * 0.22)): THREE.BufferGeometry {
	return new THREE.ExtrudeGeometry(shapes, { depth: Math.max(0.001, thick - soft * 2), bevelEnabled: true, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft, bevelSegments: soft > 0.02 ? 10 : 2, curveSegments: 12 }).translate(0, 0, -thick + soft);
}
/** Paler, as the core of coloured card is where it is cut. */
const core = (hex: string) => `#${new THREE.Color(hex).lerp(new THREE.Color('#FFFFFF'), 0.42).getHexString()}`;
interface Placed { position?: V3; rotation?: V3; scale?: number | V3 }
/** A piece of cut card or paper, with its paler edge. */
export const Cut = ({ shape, thick = 0.05, color = '#F4EEE1', edge = core(color), of = 'card', glow, light, children, ...at }: Placed & { shape: string | Pt[] | Pt[][]; thick?: number; color?: string; edge?: string; of?: Stuff; glow?: number; light?: string; children?: ReactNode }) => (
	<mesh geometry={cut(shape, thick)} castShadow receiveShadow {...at}><Made attach="material-0" of={of} color={color} glow={glow} light={light} /><Made attach="material-1" of="paper" color={edge} />{children}</mesh>
);

// ---------------------------------------------------------------- letters, cut out
/**
 * The outlines of a letter in any font the page has, in heights of the type (y up, from the baseline), found by tracing it large. It is the
 * letter as drawn for small sizes (`SMALL` px): a font with an optical size has hairlines at large ones that no card or clay could hold.
 */
const SMALL = 16;
function trace(ch: string, font: string, weight: number): { loops: Pt[][]; w: number } {
	return memo(`trace ${font} ${weight} ${ch}`, () => {
		const S = 300, pad = 24;
		const c = document.createElement('canvas');
		const g = c.getContext('2d', { willReadFrequently: true })!;
		const set = () => { g.font = `${weight} ${SMALL}px "${font}"`; g.textBaseline = 'alphabetic'; g.fillStyle = '#000'; };
		set();
		const w = (g.measureText(ch).width * S) / SMALL;
		[c.width, c.height] = [Math.ceil(w) + pad * 2 + 60, Math.ceil(S * 1.5)];
		set();
		const base = Math.round(S * 1.08);
		g.setTransform(S / SMALL, 0, 0, S / SMALL, pad + 20, base);
		g.fillText(ch, 0, 0);
		const [W, H] = [c.width, c.height];
		const a = g.getImageData(0, 0, W, H).data;
		const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : a[(y * W + x) * 4 + 3] / 255);
		// Marching squares: walk every edge between ink and paper, then join the steps into outlines.
		const next = new Map<string, Pt>();
		const key = (p: Pt) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`;
		const from = new Map<string, Pt>();
		for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
			const [tl, tr, br, bl] = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)];
			const code = (tl > 0.5 ? 8 : 0) | (tr > 0.5 ? 4 : 0) | (br > 0.5 ? 2 : 0) | (bl > 0.5 ? 1 : 0);
			if (code === 0 || code === 15) continue;
			const mid = (p: number, q: number) => (0.5 - p) / (q - p);
			const [T, R, B, L]: Pt[] = [[x + mid(tl, tr), y], [x + 1, y + mid(tr, br)], [x + mid(bl, br), y + 1], [x, y + mid(tl, bl)]];
			const go = (p: Pt, q: Pt) => { next.set(key(p), q); from.set(key(p), p); };
			switch (code) { // ink on the left of the way walked
				case 1: go(L, B); break; case 2: go(B, R); break; case 3: go(L, R); break; case 4: go(R, T); break; case 5: go(L, T); go(R, B); break; case 6: go(B, T); break; case 7: go(L, T); break;
				case 8: go(T, L); break; case 9: go(T, B); break; case 10: go(T, R); go(B, L); break; case 11: go(T, R); break; case 12: go(R, L); break; case 13: go(R, B); break; case 14: go(B, L); break;
			}
		}
		const loops: Pt[][] = [];
		while (next.size) {
			const start = next.keys().next().value as string;
			const loop: Pt[] = [];
			for (let k = start; next.has(k); ) { loop.push(from.get(k)!); const q = next.get(k)!; next.delete(k); k = key(q); }
			if (loop.length > 8) loops.push(thin(loop, 0.32).map(([x, y]): Pt => [(x - pad - 20) / S, (base - y) / S]));
		}
		return { loops, w: w / S };
	});
}
/** Fewer points, none further than `off` from where the line was. */
function thin(loop: Pt[], off: number): Pt[] {
	const keep = new Uint8Array(loop.length);
	const far = loop.reduce((b, p, i) => (Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]) > Math.hypot(loop[b][0] - loop[0][0], loop[b][1] - loop[0][1]) ? i : b), 0);
	const pts = [...loop, loop[0]];
	const split = (a: number, b: number) => {
		let [worst, at] = [off, -1];
		const [dx, dy] = [pts[b][0] - pts[a][0], pts[b][1] - pts[a][1]];
		const l = Math.hypot(dx, dy) || 1;
		for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - pts[a][0]) * dy - (pts[i][1] - pts[a][1]) * dx) / l; if (d > worst) [worst, at] = [d, i]; }
		if (at > 0) { keep[at] = 1; split(a, at); split(at, b); }
	};
	keep[0] = keep[far] = 1;
	split(0, far);
	split(far, loop.length);
	return loop.filter((_, i) => keep[i]);
}
export interface Letter { ch: string; /** its middle, from the middle of the line, and its width */ x: number; w: number; i: number; n: number }
/** Where each letter of a line stands, `size` units of type high, centred on 0. */
export function setLine(text: string, font: string, weight: number, size: number, track = 0): Letter[] {
	const all = [...text];
	const ws = all.map((c) => (trace(c, font, weight).w + track) * size);
	const total = ws.reduce((a, b) => a + b, 0) - track * size;
	let x = -total / 2;
	return all.map((ch, i) => { const l = { ch, x: x + (ws[i] - track * size) / 2, w: ws[i] - track * size, i, n: all.length }; x += ws[i]; return l; });
}
/**
 * A line of type as solid pieces, one a letter, in any font: cut from card, or of clay, wood or foil. Each is hung, stood or thrown by `each`,
 * which gives its place and turn relative to where it stands in the line, about its `pivot`. `skin` is any other material for them (a `<meshPhysicalMaterial>`),
 * and `soft` rounds their edges, in units: nearly half of `thick` makes them plump.
 */
export function Letters({ text, font = 'Fraunces', weight = 900, size = 1, track = 0, thick = 0.08, of = 'card', color = '#F4EEE1', edge, pivot = 'base', each, glow, skin: own, soft, ...at }: Placed & { skin?: ReactNode; soft?: number; text: string; font?: string; weight?: number; size?: number; track?: number; thick?: number; of?: Stuff; color?: string | ((l: Letter) => string); edge?: string; pivot?: 'base' | 'middle' | 'top'; each?: (l: Letter) => Placed | null; glow?: number }) {
	const up = { base: 0, middle: 0.34, top: 0.72 }[pivot] * size;
	return (
		<group {...at}>
			{setLine(text, font, weight, size, track).map((l) => {
				const how = each ? each(l) : {};
				const tint = typeof color === 'string' ? color : color(l);
				if (l.ch === ' ' || !how) return null;
				const p = how.position ?? [0, 0, 0];
				const g = memo(`letter ${font} ${weight} ${l.ch} ${size} ${thick} ${pivot} ${soft}`, () => press(nest(trace(l.ch, font, weight).loops.map((q) => q.map(([x, y]): Pt => [(x - trace(l.ch, font, weight).w / 2) * size, y * size - up]))), thick, soft));
				return <mesh key={l.i} geometry={g} castShadow receiveShadow position={[l.x + p[0], up + p[1], p[2]]} rotation={how.rotation} scale={how.scale}>{own ?? <><Made attach="material-0" of={of} color={tint} glow={glow} /><Made attach="material-1" of={of === 'card' ? 'paper' : of} color={edge ?? (of === 'card' ? core(tint) : tint)} /></>}</mesh>;
			})}
		</group>
	);
}

/** Words printed on a surface `w` by `h` units, facing +z: put it a hair in front of the card. Lines are centred; `size` is in units, less if a line would not fit. */
export function Printed({ lines, w, h, size, font = 'Fraunces', weight = 600, italic, color = '#2B2420', leading = 1.15, more, ...at }: Placed & { lines: string[]; w: number; h: number; size: number; font?: string; weight?: number; italic?: boolean; color?: string; leading?: number; /** draws anything else on it: the canvas, and px a unit */ more?: (g: CanvasRenderingContext2D, k: number) => void }) {
	const tex = memo(`printed ${lines.join('|')} ${w} ${h} ${size} ${font} ${weight} ${italic} ${color} ${leading} ${more ?? ''}`, () => {
		const k = Math.min(260, 2400 / Math.max(w, h));
		const c = document.createElement('canvas');
		[c.width, c.height] = [Math.round(w * k), Math.round(h * k)];
		const g = c.getContext('2d')!;
		g.fillStyle = g.strokeStyle = color;
		g.font = `${italic ? 'italic ' : ''}${weight} ${SMALL}px "${font}"`;
		const z = Math.min(size * k, ...lines.map((l) => (c.width * 0.9 * SMALL) / Math.max(1, g.measureText(l).width)));
		g.textAlign = 'center';
		g.textBaseline = 'alphabetic';
		lines.forEach((l, i) => { g.save(); g.translate(c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * z * leading + z * 0.34); g.scale(z / SMALL, z / SMALL); g.lineWidth = SMALL * 0.024; g.lineJoin = 'round'; g.strokeText(l, 0, 0); g.fillText(l, 0, 0); g.restore(); }); // ink spreads a little on paper
		more?.(g, k);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 12;
		return t;
	});
	return <mesh receiveShadow {...at}><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} transparent roughness={0.85} polygonOffset polygonOffsetFactor={-2} /></mesh>;
}

// ---------------------------------------------------------------- things that aren't flat
/** A stick, a wire, a rolled tube or a limb from `a` to `b`, `r` thick at `a` and `r2` at `b`. `round` closes it with soft ends, as clay has. */
export function Rod({ a, b, r = 0.03, r2 = r, of = 'wood', color = '#FFFFFF', round }: { a: V3; b: V3; r?: number; r2?: number; of?: Stuff; color?: string; round?: boolean }) {
	const [A, B] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
	const d = B.clone().sub(A);
	const len = Math.max(1e-4, d.length());
	const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(len));
	const skinOf = <Made of={of} color={color} over={[Math.max(0.2, r * 6.28), len]} />;
	return (
		<group>
			<mesh castShadow receiveShadow position={A.clone().add(B).multiplyScalar(0.5)} quaternion={turn} scale={[1, len, 1]}><cylinderGeometry args={[r2, r, 1, 28]} />{skinOf}</mesh>
			{round && <><mesh castShadow receiveShadow position={a}><sphereGeometry args={[r, 24, 18]} />{skinOf}</mesh><mesh castShadow receiveShadow position={b}><sphereGeometry args={[r2, 24, 18]} />{skinOf}</mesh></>}
		</group>
	);
}
/** A thread or wire through points. Straight between two; through more it hangs in a curve. */
export function Thread({ through, r = 0.005, color = '#D8D3C6' }: { through: V3[]; r?: number; color?: string }) {
	const line = through.length === 2 ? new THREE.LineCurve3(new THREE.Vector3(...through[0]), new THREE.Vector3(...through[1])) : new THREE.CatmullRomCurve3(through.map((p) => new THREE.Vector3(...p)));
	return <mesh><tubeGeometry args={[line as THREE.Curve<THREE.Vector3>, through.length === 2 ? 1 : 40, r, 6]} /><meshStandardMaterial color={color} roughness={0.8} /></mesh>;
}
/** A tuft of cotton wool about `size` units across: smoke, steam, snow, a cloud. Another `seed` is another tuft: swap them as it moves. */
export function Puff({ size = 1, seed = 0, color = '#FFFFFF', glow, light, ...at }: Placed & { size?: number; seed?: number; color?: string; glow?: number; light?: string }) {
	const k = ((Math.floor(seed) % 7) + 7) % 7;
	const { body, fuzz } = memo(`puff ${k}`, () => {
		const r = dice(k + 31);
		const balls = Array.from({ length: 13 }, () => { const [u, a] = [r() * 2 - 1, r() * 6.28]; const s = Math.sqrt(1 - u * u); const d = 0.2 + r() * 0.16; return { c: new THREE.Vector3(Math.cos(a) * s * d, u * d * 0.82, Math.sin(a) * s * d), r: 0.15 + r() * 0.11 }; });
		const ball = new THREE.IcosahedronGeometry(1, 34);
		ball.deleteAttribute('normal');
		ball.deleteAttribute('uv');
		const g = mergeVertices(ball, 1e-4); // joined up, or every facet would show
		const p = g.attributes.position as THREE.BufferAttribute;
		const v = new THREE.Vector3();
		const reach = (dir: THREE.Vector3) => balls.reduce((m, b) => { const along = b.c.dot(dir); const off = b.c.lengthSq() - along * along; return off < b.r * b.r ? Math.max(m, along + Math.sqrt(b.r * b.r - off)) : m; }, 0.2);
		for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const d = reach(v); v.multiplyScalar(d + 0.012 * Math.sin(v.x * 43 + k) * Math.sin(v.y * 39) * Math.sin(v.z * 47)); p.setXYZ(i, v.x, v.y, v.z); }
		g.computeVertexNormals();
		g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => { v.fromBufferAttribute(p, i).normalize(); return [Math.atan2(v.z, v.x) / 6.2832 + 0.5, v.y * 0.5 + 0.5]; }).flat(), 2));
		const hair: number[] = [];
		const w = new THREE.Vector3();
		for (let i = 0; i < 4200; i++) {
			const [u, a] = [r() * 2 - 1, r() * 6.28];
			const s = Math.sqrt(1 - u * u);
			v.set(Math.cos(a) * s, u, Math.sin(a) * s);
			const d = reach(v);
			let q = v.clone().multiplyScalar(d - 0.015);
			w.copy(v).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(2.2)).normalize();
			for (let j = 0; j < 4; j++) { const n = q.clone().addScaledVector(w, 0.02); hair.push(q.x, q.y, q.z, n.x, n.y, n.z); w.add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5)).normalize(); q = n; }
		}
		return { body: g, fuzz: new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(hair, 3)) };
	});
	const { scale = 1, ...place } = at;
	const s = (typeof scale === 'number' ? [scale, scale, scale] : scale).map((x) => x * size) as V3;
	return (
		<group {...place} scale={s}>
			<mesh geometry={body} castShadow receiveShadow><Made of="cotton" color={color} over={[4, 2.4]} glow={glow ?? 0.13} light={light ?? '#FFF3E2'} /></mesh>
			<lineSegments geometry={fuzz}><lineBasicMaterial color={color} transparent opacity={0.3} depthWrite={false} /></lineSegments>
		</group>
	);
}

// ---------------------------------------------------------------- the hand, the lamp and the lens
const jot = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
/** How far off a thing is each time a hand has put it back, for photograph `n` of thing `seed`: `k` units, and about as many radians. Add it to where it should be. */
export const touch = (n: number, seed: number, k = 0.008): { position: V3; rotation: V3 } => ({ position: [jot(n * 3.1 + seed) * k, 0, jot(n * 5.3 + seed * 2) * k], rotation: [jot(n * 7.7 + seed * 3) * k * 0.8, jot(n * 1.9 + seed * 5) * k * 1.2, jot(n * 2.3 + seed * 7) * k * 0.8] });
/** How bright the lamp was at photograph `n`: never quite the same. */
export const flicker = (n: number, k = 0.022): number => 1 + jot(n * 9.1 + 4) * k;
/** Turns what is inside about an edge, as a flap or a pop-up: the edge is where you put it, along x, and `up` goes from 0 (lying back) to 1 (standing). */
export const Flap = ({ up, position, children }: { up: number; position?: V3; children: ReactNode }) => <group position={position} rotation={[-(1 - up) * Math.PI * 0.5, 0, 0]}>{children}</group>;

/**
 * One warm lamp, its bulb `size` units across: shadows are sharp where things touch and soften with distance. `power` 3 lights a table. Turn a
 * light off with `power` 0, don't take it away: a change in how many lights there are makes the graphics card rebuild every material. At most
 * nine `shadows` over all lamps; with 0 it shines without casting any.
 */
export function Lamp({ at, to = [0, 0, 0], power = 3, color = '#FFE3BD', size = 0.7, spread = 0.5, shadows = 6 }: { at: V3; to?: V3; power?: number; color?: string; size?: number; spread?: number; shadows?: number }) {
	const aim = useMemo(() => new THREE.Object3D(), []);
	aim.position.set(...to);
	aim.updateMatrixWorld();
	const dir = new THREE.Vector3(...to).sub(new THREE.Vector3(...at)).normalize();
	const side = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
	const up = new THREE.Vector3().crossVectors(side, dir);
	const n = Math.max(1, shadows);
	return (
		<>
			<primitive object={aim} />
			{Array.from({ length: n }, (_, i) => {
				const [r, a] = [shadows ? size * Math.sqrt((i + 0.5) / n) : 0, i * 2.4];
				const p = new THREE.Vector3(...at).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
				return <spotLight key={i} target={aim} position={p} color={color} intensity={power / n} decay={0} angle={spread} penumbra={0.9} castShadow={shadows > 0} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.012} shadow-camera-near={2} shadow-camera-far={60} />;
			})}
		</>
	);
}
/** A macro lens close to small things: sharp at `focus`, soft `range` units either side, dark where things touch. Last inside `<Three>`. A layer with a lens is not see-through: it hides everything under it in black. So put the whole set into one `<Three>`, and give a layer that lies over something else no lens. */
export const Macro = ({ focus, range = 2.2, blur = 5, dark = 0.42, tone = 'neutral' }: { focus: V3; range?: number; blur?: number; dark?: number; tone?: keyof typeof TONE }) => (
	<EffectComposer multisampling={4}>
		<N8AO aoRadius={0.55} intensity={2.6} distanceFalloff={0.7} quality="high" />
		<DepthOfField target={focus} worldFocusRange={range} bokehScale={blur} resolutionScale={1} />
		<Vignette offset={0.32} darkness={dark} />
		<ToneMapping mode={TONE[tone]} />
	</EffectComposer>
);
