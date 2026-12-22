// 3D for custom scenes: `import { Three, THREE, ... } from 'mgs/3d'`. Three.js (MIT) through React Three Fiber (MIT), drawn in
// step with the rest of the frame: nothing runs on its own clock, so a frame looks the same whenever it's drawn.
import { useLayoutEffect, useRef, type CSSProperties, type FC, type ReactNode } from 'react';
import { advance, createRoot, extend, flushSync, type ReconcilerRoot } from '@react-three/fiber';
import * as postprocessing from '@react-three/postprocessing';
import { Effect } from 'postprocessing';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { assetUrl, track } from './assets.tsx';
import type { Frame, Screen } from './scene.tsx';

/** How large a layer is, px: the frame's `f`, or `{ w: 1920, h: 1080 }` where a component is given none. */
export type Size = Pick<Frame, 'w' | 'h'>;

extend(THREE as unknown as Parameters<typeof extend>[0]);

export { THREE };
// Pieces from drei and postprocessing that draw the same picture every time: no clocks, no files fetched from the web, no
// pictures built up over many frames.
import { PerspectiveCamera } from '@react-three/drei';
export { Center, ContactShadows, Environment, Lightformer, MeshTransmissionMaterial, PerspectiveCamera, RoundedBox } from '@react-three/drei';

// The package's own type files use import paths TypeScript's nodenext mode can't follow, so the effects we offer get types here.
type Fx<P> = FC<P & { blendFunction?: number; opacity?: number }>;
type V3 = [number, number, number] | THREE.Vector3;
interface Post {
	EffectComposer: FC<{ children: ReactNode; multisampling?: number; enableNormalPass?: boolean; resolutionScale?: number }>;
	Bloom: Fx<{ intensity?: number; luminanceThreshold?: number; luminanceSmoothing?: number; mipmapBlur?: boolean; radius?: number; levels?: number }>;
	DepthOfField: Fx<{ target?: V3; worldFocusDistance?: number; worldFocusRange?: number; focusDistance?: number; focalLength?: number; focusRange?: number; bokehScale?: number; resolutionScale?: number }>;
	Vignette: Fx<{ offset?: number; darkness?: number; eskil?: boolean }>;
	N8AO: FC<{ aoRadius?: number; intensity?: number; distanceFalloff?: number; quality?: 'performance' | 'low' | 'medium' | 'high' | 'ultra'; halfRes?: boolean; color?: string }>;
	SMAA: Fx<object>;
	ToneMapping: Fx<{ mode?: number }>;
	BrightnessContrast: Fx<{ brightness?: number; contrast?: number }>;
	HueSaturation: Fx<{ hue?: number; saturation?: number }>;
	ChromaticAberration: Fx<{ offset?: [number, number] | THREE.Vector2; radialModulation?: boolean; modulationOffset?: number }>;
}
const post = postprocessing as unknown as Post;
export const { EffectComposer, Bloom, DepthOfField, Vignette, N8AO, SMAA, ToneMapping, BrightnessContrast, HueSaturation, ChromaticAberration } = post;

/**
 * The page's 3D canvases, kept for reuse. A shot takes one when it mounts and gives it back when it leaves. Making a new WebGL
 * context each time fails when a check scrubs back and forth: Chrome keeps about 16 per page and drops the oldest.
 */
interface Slot { canvas: HTMLCanvasElement; root: ReconcilerRoot<HTMLCanvasElement>; ready: boolean; started: Promise<unknown>; busy: boolean; w: number; h: number }
const slots: Slot[] = [];
let clock = 0;
/** Draws every 3D layer again, for a picture that has just loaded. */
const repaint = () => { if (slots.some((s) => s.ready)) advance(clock, true); };

function take(w: number, h: number): Slot {
	let s = slots.find((x) => !x.busy && x.w === w && x.h === h);
	if (!s) {
		const canvas = document.createElement('canvas');
		[canvas.width, canvas.height] = [w, h];
		Object.assign(canvas.style, { position: 'absolute', left: '0', top: '0', width: `${w}px`, height: `${h}px` });
		const root = createRoot(canvas);
		const me: Slot = { canvas, root, ready: false, started: Promise.resolve(), busy: false, w, h };
		me.started = root.configure({
			frameloop: 'never', dpr: 1, size: { width: w, height: h, top: 0, left: 0 }, shadows: 'soft',
			gl: { antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' },
			// Neutral tone mapping keeps brand colours true where they're lit; ACES would darken and shift them.
			onCreated: (st) => { st.gl.toneMapping = THREE.NeutralToneMapping; st.gl.setClearColor(0x000000, 0); },
		}).then(() => { me.ready = true; });
		slots.push((s = me));
	}
	s.busy = true;
	return s;
}

const corner = new THREE.Vector3();
/**
 * Where each mesh lands on the screen, as hidden elements in the layer. The checks and the motion blur read the page's elements,
 * and can't see into a canvas: with these, a turning phone counts as movement, and gets blurred like anything else that moves.
 */
function mirror(box: HTMLDivElement, scene: THREE.Scene, camera: THREE.Camera, f: Size) {
	const rects: [number, number, number, number][] = [];
	scene.traverseVisible((o) => {
		const m = o as THREE.Mesh;
		if (!m.isMesh || !m.geometry) return;
		if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
		const b = m.geometry.boundingBox!;
		let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
		for (let i = 0; i < 8; i++) {
			corner.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld).project(camera);
			if (corner.z > 1) return; // partly behind the camera: its outline on screen means nothing
			const [x, y] = [((corner.x + 1) / 2) * f.w, ((1 - corner.y) / 2) * f.h];
			[x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
		}
		rects.push([x0, y0, x1 - x0, y1 - y0]);
	});
	// One for each part that is there now: none stays behind for a part that has left, or the same moment would not look the same twice.
	const marks = [...box.querySelectorAll<HTMLDivElement>(':scope > [data-m]')];
	for (const el of marks.splice(rects.length)) el.remove();
	for (const [i, r] of rects.entries()) {
		let el = marks[i];
		if (!el) {
			el = document.createElement('div');
			el.dataset.m = '';
			Object.assign(el.style, { position: 'absolute', visibility: 'hidden', pointerEvents: 'none' });
			box.appendChild(el);
		}
		Object.assign(el.style, { left: `${r[0]}px`, top: `${r[1]}px`, width: `${r[2]}px`, height: `${r[3]}px` });
	}
}

/**
 * A 3D layer as big as the frame. Children are React Three Fiber elements (`<mesh>`, `<PerspectiveCamera makeDefault>`, lights),
 * set from `t` like everything else in a scene. It's transparent: put a backdrop under it and type over it, as DOM. Only with a lens or other
 * effects in it (`Macro`, `EffectComposer`) it is not, and hides what is under it. Never put one `<Three>` inside another.
 */
export function Three({ f, t, children, exposure = 1, style, probe }: { f: Size; t: number; children: ReactNode; exposure?: number; style?: CSSProperties; probe?: (gl:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera)=>unknown }) {
	const box = useRef<HTMLDivElement>(null);
	const slot = useRef<Slot | null>(null);
	useLayoutEffect(() => {
		const s = take(f.w, f.h);
		box.current!.appendChild(s.canvas);
		slot.current = s;
		return () => {
			slot.current = null;
			s.canvas.remove();
			if (s.ready) flushSync(() => s.root.render(null));
			s.busy = false;
		};
	}, [f.w, f.h]);
	useLayoutEffect(() => {
		const s = slot.current!;
		const paint = () => {
			if (slot.current !== s) return; // the shot left before its canvas was ready
			const store = flushSync(() => s.root.render(children));
			store.getState().gl.toneMappingExposure = exposure;
			clock = t;
			advance(clock, true);
			const st = store.getState();
			mirror(box.current!, st.scene, st.camera, f);
			if(probe && document.body.hasAttribute('data-mgs-probe')) box.current!.dataset.probe=JSON.stringify(probe(st.gl,st.scene,st.camera));
		};
		if (s.ready) paint();
		else track(s.started.then(paint));
	});
	return <div ref={box} style={{ position: 'absolute', left: 0, top: 0, width: f.w, height: f.h, ...style }} />;
}

/**
 * A light with a shape, as in a photo studio: its own outline slides over glass and metal when it or they move, which is what makes
 * a surface read as expensive. `at` is where it hangs, `to` what it faces. It casts no shadow: add a directional light for that.
 */
export function AreaLight({ at, to = [0, 0, 0], w, h, power = 10, color = '#ffffff' }: { at: [number, number, number]; to?: [number, number, number]; w: number; h: number; power?: number; color?: string }) {
	memo('area lights', () => { RectAreaLightUniformsLib.init(); return true; });
	const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...at), new THREE.Vector3(...to), Math.abs(at[0] - to[0]) + Math.abs(at[2] - to[2]) < 1e-4 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)));
	return <rectAreaLight position={at} quaternion={turn} width={w} height={h} intensity={power} color={color} />;
}

/**
 * The tone curve for real screens in a lit scene: colours stay exactly as captured up to three quarters of white, and only
 * highlights roll off. (The neutral curve also pulls dark greys down to black, which ruins a dark interface.) Last in an EffectComposer.
 */
class TrueToneEffect extends Effect {
	constructor() {
		super('TrueTone', `void mainImage(const in vec4 c, const in vec2 uv, out vec4 o) {
			vec3 x = max(c.rgb, vec3(0.0));
			float p = max(x.r, max(x.g, x.b));
			const float s = 0.76;
			if (p > s) { float d = 1.0 - s; float n = 1.0 - d * d / (p + d - s); x *= n / p; x = mix(x, vec3(n), 1.0 - 1.0 / (0.12 * (p - n) + 1.0)); }
			o = vec4(x, c.a);
		}`);
	}
}
export const TrueTone = () => <primitive object={memo('true tone', () => new TrueToneEffect())} dispose={null} />;

/** A slab with softened edges, front face at z 0: w by h, corners r, thickness t. An edge is what catches light, so it is never sharp. */
export const slab = (w: number, h: number, r: number, t: number, edge = 0.028): THREE.BufferGeometry => memo(`slab ${w} ${h} ${r} ${t} ${edge}`, () => new THREE.ExtrudeGeometry(roundedRect(w - edge * 2, h - edge * 2, Math.max(0.01, r - edge)), { depth: t - edge * 2, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -t + edge));

/**
 * The camera, standing `at` and looking `to`. `fov` is its vertical angle in 16:9; other frames keep nearly the same width of view and
 * gain height, so one set of positions works in every format.
 */
export function View({ f, at, to, fov = 28, roll = 0 }: { f: Size; at: [number, number, number]; to: [number, number, number]; fov?: number; roll?: number }) {
	const up = Math.max(1, (16 / 9 / (f.w / f.h)) * 0.86);
	const angle = (2 * Math.atan(Math.tan(((fov / 2) * Math.PI) / 180) * up) * 180) / Math.PI;
	const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...at), new THREE.Vector3(...to), new THREE.Vector3(0, 1, 0)));
	if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (roll * Math.PI) / 180));
	return <PerspectiveCamera makeDefault fov={angle} near={0.05} far={900} position={at} quaternion={q} />;
}

/**
 * One region of a captured screen as a thing in space, `k` units a pixel, its middle at the origin: it glows as a screen does (`on`), and
 * with `lit` above 0 the glass over it reflects the studio. With `lit` 0 it is pixel for pixel the capture.
 */
export function ScreenPart({ screen, region, k = 0.01, on = 1, lit = 0, opacity = 1, order = 1, position }: { screen: Screen; region: string; k?: number; on?: number; lit?: number; opacity?: number; order?: number; position?: [number, number, number] }) {
	const r = screen.regions.find((v) => v.name === region);
	if (!r) throw new Error(`ScreenPart: the screen has no region "${region}"; it has ${screen.regions.map((v) => v.name).join(', ')}`);
	const tex = picture(r.layer);
	return (
		<mesh position={position} renderOrder={order}>
			<planeGeometry args={[r.pic.w * k, r.pic.h * k]} />
			<meshPhysicalMaterial color="#000000" map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={on} opacity={opacity} transparent depthWrite={false} roughness={0.17} specularIntensity={lit} envMapIntensity={lit} />
		</mesh>
	);
}

/** Tone curves for `<ToneMapping mode>` inside an EffectComposer, which turns the renderer's own off. */
export const TONE = { neutral: 9, agx: 8, aces: 7, linear: 0 } as const;

const made = new Map<string, unknown>();
/** Builds a geometry, shape or texture once per key and keeps it, so a frame doesn't rebuild it 30 times a second. */
export function memo<T>(key: string, build: () => T): T {
	if (!made.has(key)) made.set(key, build());
	return made.get(key) as T;
}

/** A rectangle with rounded corners, centred on the origin, for extruding (a phone, a card) or filling. */
export function roundedRect(w: number, h: number, r: number): THREE.Shape {
	const [x, y] = [-w / 2, -h / 2];
	const s = new THREE.Shape();
	s.moveTo(x + r, y);
	s.lineTo(x + w - r, y);
	s.quadraticCurveTo(x + w, y, x + w, y + r);
	s.lineTo(x + w, y + h - r);
	s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	s.lineTo(x + r, y + h);
	s.quadraticCurveTo(x, y + h, x, y + h - r);
	s.lineTo(x, y + r);
	s.quadraticCurveTo(x, y, x + r, y);
	return s;
}

/** A flat rounded rectangle whose texture fills it edge to edge: a screen. */
export function roundedPlane(w: number, h: number, r: number): THREE.ShapeGeometry {
	return memo(`plane ${w} ${h} ${r}`, () => {
		const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 24);
		const pos = g.attributes.position;
		const uv = new Float32Array(pos.count * 2);
		for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / w + 0.5; uv[i * 2 + 1] = pos.getY(i) / h + 0.5; }
		g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
		return g;
	});
}

/** A gradient as a texture, for a backdrop: `stops` from the centre out when radial, else from top to bottom. */
export function gradient(stops: [at: number, color: string][], radial = true, size = 1024): THREE.CanvasTexture {
	return memo(`gradient ${radial} ${size} ${JSON.stringify(stops)}`, () => {
		const c = document.createElement('canvas');
		c.width = c.height = size;
		const g = c.getContext('2d')!;
		const fill = radial ? g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.71) : g.createLinearGradient(0, 0, 0, size);
		for (const [at, color] of stops) fill.addColorStop(at, color);
		g.fillStyle = fill;
		g.fillRect(0, 0, size, size);
		const tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	});
}

const screensMade = new Map<string, THREE.CanvasTexture>();
/**
 * A captured screen as one texture, for a 3D phone or monitor: its background with every region's picture drawn back in place.
 * (A capture keeps them apart so the 2D shots can move each region; `base` alone is the page with its content cut out.)
 */
export function screenTexture(screen: Screen): THREE.CanvasTexture {
	const key = `${screen.name} ${screen.base}`;
	let tex = screensMade.get(key);
	if (!tex) {
		const c = document.createElement('canvas');
		[c.width, c.height] = [Math.round(screen.width * screen.scale), Math.round(screen.height * screen.scale)];
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 8;
		const load = (k: string) => { const img = new Image(); img.src = assetUrl(k); return img.decode().then(() => img); };
		track(Promise.all([load(screen.base), ...screen.regions.map((r) => load(r.layer))]).then(([base, ...layers]) => {
			const g = c.getContext('2d')!;
			g.drawImage(base, 0, 0, c.width, c.height);
			screen.regions.forEach((r, i) => g.drawImage(layers[i], r.pic.x * screen.scale, r.pic.y * screen.scale, r.pic.w * screen.scale, r.pic.h * screen.scale));
			t.needsUpdate = true;
			repaint();
		}));
		screensMade.set(key, (tex = t));
	}
	return tex;
}

const pictures = new Map<string, THREE.Texture>();
/**
 * A picture from the project, such as a captured screen's `base`, as a texture for a 3D surface. Loaded once; the frame waits for
 * it, then draws again.
 */
export function picture(key: string): THREE.Texture {
	let tex = pictures.get(key);
	if (!tex) {
		const img = new Image();
		img.src = assetUrl(key);
		tex = new THREE.Texture(img);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = 8;
		const t = tex;
		track(img.decode().then(() => { t.needsUpdate = true; repaint(); }));
		pictures.set(key, tex);
	}
	return tex;
}
