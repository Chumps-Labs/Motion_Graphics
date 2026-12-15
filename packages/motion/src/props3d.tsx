// Props: 3D objects made to order from props/<name>.json. Each part becomes geometry with soft edges and a material preset in
// a brand colour; the same file always gives the same object.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import type { Brand, Prop as PropSpec, PropPart } from '@mgs/spec';
import { memo, roundedRect } from './three.tsx';

type V3 = [number, number, number];
type Ctx = { colours: Brand['colours']; fonts: Brand['fonts']; model: (name: string) => THREE.Object3D | undefined };
const deg = (v?: V3) => (v ? new THREE.Euler(...v.map((x) => THREE.MathUtils.degToRad(x)) as V3) : new THREE.Euler());

// ---------------------------------------------------------------- materials
/** Each preset tuned once, so any colour looks right in it. */
const PRESETS: Record<string, THREE.MeshPhysicalMaterialParameters> = {
	glossy: { roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 },
	matte: { roughness: 0.78, metalness: 0 },
	soft: { roughness: 0.55, metalness: 0, sheen: 0.7, sheenRoughness: 0.45 },
	rubber: { roughness: 0.92, metalness: 0, sheen: 0.3, sheenRoughness: 0.8 },
	metal: { roughness: 0.34, metalness: 1, anisotropy: 0.5 },
	chrome: { roughness: 0.04, metalness: 1 },
	gold: { roughness: 0.16, metalness: 1, clearcoat: 0.3 },
	glass: { roughness: 0.02, metalness: 0, transmission: 1, thickness: 0.6, ior: 1.5, transparent: true },
	frosted: { roughness: 0.38, metalness: 0, transmission: 1, thickness: 1.2, ior: 1.45, transparent: true },
	ceramic: { roughness: 0.12, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.08 },
	clay: { roughness: 1, metalness: 0 },
	glow: { roughness: 0.4, metalness: 0, emissiveIntensity: 1.6 },
	neon: { roughness: 0.3, metalness: 0, emissiveIntensity: 4 },
};
const GOLD = '#E3B341';
function colourOf(c: string, ctx: Ctx): string {
	if (c.startsWith('#')) return c;
	return ({ white: '#FFFFFF', black: '#0B0B0F' } as Record<string, string>)[c] ?? ctx.colours[c as keyof Brand['colours']];
}
function materialOf(preset: string, colour: string, ctx: Ctx): THREE.MeshPhysicalMaterial {
	const hex = preset === 'gold' && colour === 'primary' ? GOLD : colourOf(colour, ctx);
	return memo(`prop material ${preset} ${hex}`, () => {
		const m = new THREE.MeshPhysicalMaterial({ ...PRESETS[preset], color: hex });
		if (preset === 'glow' || preset === 'neon') m.emissive = new THREE.Color(hex);
		return m;
	});
}

// ---------------------------------------------------------------- geometry
/** A polyline with its corners rounded by up to r: the profile of a cylinder or a cone with soft rims. */
function roundCorners(pts: THREE.Vector2[], r: number): THREE.Vector2[] {
	if (r <= 0) return pts;
	const out: THREE.Vector2[] = [pts[0]];
	for (let i = 1; i < pts.length - 1; i++) {
		const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
		const [ba, bc] = [a.clone().sub(b), c.clone().sub(b)];
		const k = Math.min(r, ba.length() / 2, bc.length() / 2);
		const p = b.clone().add(ba.normalize().multiplyScalar(k));
		const q = b.clone().add(bc.normalize().multiplyScalar(k));
		const curve = new THREE.QuadraticBezierCurve(p, b, q);
		out.push(...curve.getPoints(10));
	}
	out.push(pts[pts.length - 1]);
	return out;
}
const lathe = (pts: THREE.Vector2[]) => new THREE.LatheGeometry(pts, 96);

function outline(p: Extract<PropPart, { kind: 'shape' }>): THREE.Shape[] {
	const s = new THREE.Shape();
	const r = 0.5;
	if (p.shape === 'circle') { s.absarc(0, 0, r, 0, Math.PI * 2, false); return [s]; }
	if (p.shape === 'rounded-square') return [roundedRect(1, 1, 0.22)];
	if (p.shape === 'star' || p.shape === 'hexagon' || p.shape === 'polygon') {
		const k = p.shape === 'hexagon' ? 6 : p.points;
		const pts = p.shape === 'star' ? k * 2 : k;
		for (let i = 0; i < pts; i++) {
			const a = Math.PI / 2 + (i / pts) * Math.PI * 2;
			const rr = p.shape === 'star' && i % 2 ? r * 0.46 : r;
			if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
		}
		s.closePath();
		return [s];
	}
	if (p.shape === 'heart') {
		s.moveTo(0, -0.42);
		s.bezierCurveTo(-0.1, -0.32, -0.5, -0.1, -0.5, 0.15);
		s.bezierCurveTo(-0.5, 0.38, -0.32, 0.5, -0.17, 0.5);
		s.bezierCurveTo(-0.07, 0.5, 0, 0.42, 0, 0.32);
		s.bezierCurveTo(0, 0.42, 0.07, 0.5, 0.17, 0.5);
		s.bezierCurveTo(0.32, 0.5, 0.5, 0.38, 0.5, 0.15);
		s.bezierCurveTo(0.5, -0.1, 0.1, -0.32, 0, -0.42);
		return [s];
	}
	// An SVG path, made 1 wide and the right way up.
	const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${(p.path ?? '').replace(/"/g, '')}"/></svg>`).paths.flatMap((x) => SVGLoader.createShapes(x));
	if (!shapes.length) throw new Error(`prop part ${p.name ?? 'shape'}: its path draws nothing: ${(p.path ?? '').slice(0, 60)}`);
	const box = new THREE.Box2();
	for (const sh of shapes) for (const pt of sh.getPoints()) box.expandByPoint(pt);
	const w = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) || 1;
	const c = box.getCenter(new THREE.Vector2());
	return shapes.map((sh) => { const t = new THREE.Shape(); const pts = sh.extractPoints(12); t.setFromPoints(pts.shape.map((q) => new THREE.Vector2((q.x - c.x) / w, -(q.y - c.y) / w))); t.holes = pts.holes.map((h) => new THREE.Path(h.map((q) => new THREE.Vector2((q.x - c.x) / w, -(q.y - c.y) / w)))); return t; });
}

function geometryOf(p: Exclude<PropPart, { kind: 'group' | 'label' | 'model' }>): THREE.BufferGeometry {
	return memo(`prop geometry ${JSON.stringify({ ...p, at: 0, turn: 0, scale: 0, material: 0, colour: 0, repeat: 0, around: 0, name: 0 })}`, () => {
		switch (p.kind) {
			case 'box': { const [w, h, d] = p.size; return new RoundedBoxGeometry(w, h, d, 8, Math.min(p.round * Math.min(w, h, d), Math.min(w, h, d) * 0.499)); }
			case 'cylinder': { const b = p.round * Math.min(p.radius * 2, p.height); const h = p.height / 2; return lathe(roundCorners([new THREE.Vector2(0, -h), new THREE.Vector2(p.radius, -h), new THREE.Vector2(p.radius, h), new THREE.Vector2(0, h)], b)); }
			case 'cone': { const b = p.round * Math.min(p.radius, p.height); const h = p.height / 2; return lathe(roundCorners([new THREE.Vector2(0, -h), new THREE.Vector2(p.radius, -h), new THREE.Vector2(Math.max(p.top, 0.0001), h), new THREE.Vector2(0, h)], b)); }
			case 'sphere': return new THREE.SphereGeometry(p.radius, 96, 48);
			case 'capsule': return new THREE.CapsuleGeometry(p.radius, p.length, 16, 48);
			case 'torus': { const g = new THREE.TorusGeometry(p.radius, p.tube, 32, 128, THREE.MathUtils.degToRad(p.arc)); g.rotateX(-Math.PI / 2); return g; }
			case 'lathe': {
				const pts = p.profile.map(([r, y]) => new THREE.Vector2(r, y));
				return lathe(p.smooth && pts.length > 2 ? new THREE.SplineCurve(pts).getPoints(pts.length * 16) : pts);
			}
			case 'shape': {
				const g = new THREE.ExtrudeGeometry(outline(p), { depth: p.depth / p.size, bevelEnabled: p.bevel > 0, bevelThickness: (p.bevel * p.depth) / p.size, bevelSize: Math.min((p.bevel * p.depth) / p.size, 0.08), bevelSegments: 8, curveSegments: 48 });
				g.translate(0, 0, -p.depth / p.size / 2);
				g.scale(p.size, p.size, p.size);
				return g;
			}
			case 'tube': {
				const pts = p.points.map((v) => new THREE.Vector3(...v));
				const curve = p.smooth ? new THREE.CatmullRomCurve3(pts, p.closed, 'centripetal') : (() => { const c = new THREE.CurvePath<THREE.Vector3>(); for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i])); return c; })();
				return new THREE.TubeGeometry(curve as THREE.Curve<THREE.Vector3>, Math.max(64, pts.length * 32), p.radius, 24, p.closed);
			}
		}
	});
}

/** Printed text: drawn with the brand's font, white, then tinted by its material. */
function labelOf(p: Extract<PropPart, { kind: 'label' }>, ctx: Ctx): THREE.Mesh {
	const family = p.font === 'body' ? ctx.fonts.body : ctx.fonts.display;
	const tex = memo(`prop label ${family} ${p.weight} ${p.text}`, () => {
		const em = 256;
		const c = document.createElement('canvas');
		const g = c.getContext('2d')!;
		const font = `${p.weight} ${em}px "${family}"`;
		g.font = font;
		const w = Math.ceil(g.measureText(p.text).width) + em * 0.2;
		[c.width, c.height] = [w, Math.ceil(em * 1.3)];
		g.font = font;
		g.fillStyle = '#fff';
		g.textBaseline = 'middle';
		g.fillText(p.text, em * 0.1, c.height / 2);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 8;
		return { t, aspect: w / c.height };
	});
	// A capital is about 0.7 of the font's size.
	const h = (p.size / 0.7) * 1.3;
	const m = materialOf(p.material, p.colour, ctx).clone();
	Object.assign(m, { map: tex.t, transparent: true, alphaTest: 0.01, transmission: 0 });
	const mesh = new THREE.Mesh(memo(`label plane ${tex.aspect} ${h}`, () => new THREE.PlaneGeometry(h * tex.aspect, h)), m);
	return mesh;
}

/** One part as an object, with its copies. */
function partOf(p: PropPart, ctx: Ctx): THREE.Object3D {
	const one = (): THREE.Object3D => {
		let o: THREE.Object3D;
		if (p.kind === 'group') { o = new THREE.Group(); for (const c of p.parts) o.add(partOf(c, ctx)); }
		else if (p.kind === 'label') o = labelOf(p, ctx);
		else if (p.kind === 'model') {
			const src = ctx.model(p.model);
			if (!src) throw new Error(`no model called "${p.model}" in assets.json`);
			o = new THREE.Group();
			const copy = src.clone(true);
			const box = new THREE.Box3().setFromObject(src);
			const dims = box.getSize(new THREE.Vector3());
			const k = p.size / Math.max(dims.x, dims.y, dims.z, 1e-6);
			copy.position.copy(box.getCenter(new THREE.Vector3()).multiplyScalar(-k));
			copy.scale.setScalar(k);
			o.add(copy);
		} else o = new THREE.Mesh(geometryOf(p), materialOf(p.material, p.colour, ctx));
		o.traverse((x) => { if ((x as THREE.Mesh).isMesh) { x.castShadow = true; x.receiveShadow = true; } });
		return o;
	};
	const place = (o: THREE.Object3D) => {
		if (p.at) o.position.set(...p.at);
		if (p.turn) o.rotation.copy(deg(p.turn));
		if (p.scale !== undefined) typeof p.scale === 'number' ? o.scale.setScalar(p.scale) : o.scale.set(...p.scale);
		return o;
	};
	if (!p.repeat && !p.around) return place(one());
	const g = new THREE.Group();
	if (p.repeat) {
		for (let i = 0; i < p.repeat.count; i++) {
			const o = place(one());
			o.position.add(new THREE.Vector3(...p.repeat.step).multiplyScalar(i));
			if (p.repeat.turn) o.rotation.set(o.rotation.x + THREE.MathUtils.degToRad(p.repeat.turn[0] * i), o.rotation.y + THREE.MathUtils.degToRad(p.repeat.turn[1] * i), o.rotation.z + THREE.MathUtils.degToRad(p.repeat.turn[2] * i));
			g.add(o);
		}
	}
	if (p.around) {
		const { count, radius, axis, start, face } = p.around;
		for (let i = 0; i < count; i++) {
			const a = THREE.MathUtils.degToRad(start + (360 * i) / count);
			const holder = new THREE.Group();
			const o = place(one());
			o.position.add(axis === 'y' ? new THREE.Vector3(Math.sin(a) * radius, 0, Math.cos(a) * radius) : axis === 'z' ? new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0) : new THREE.Vector3(0, Math.cos(a) * radius, Math.sin(a) * radius));
			holder.add(o);
			if (face) { const r = axis === 'y' ? [0, a, 0] : axis === 'z' ? [0, 0, a] : [a, 0, 0]; o.rotateOnWorldAxis(new THREE.Vector3(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, axis === 'z' ? 1 : 0), r[0] + r[1] + r[2]); }
			g.add(holder);
		}
	}
	return g;
}

/** A whole prop, built once per file. */
export function buildProp(name: string, spec: PropSpec, ctx: Ctx): THREE.Group {
	return memo(`prop ${name} ${JSON.stringify(spec)}`, () => {
		const g = new THREE.Group();
		for (const p of spec.parts) g.add(partOf(p, ctx));
		return g;
	});
}
