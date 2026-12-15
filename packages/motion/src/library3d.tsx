// Library assets in 3D: models (glTF, from Blender and other tools), HDRI light and physical materials, named in the project's
// assets.json. They're loaded as the page starts, so no frame waits.
import type { ReactNode } from 'react';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { library, libraryUrl, track } from './assets.tsx';
import type { Brand, Prop as PropSpec } from '@mgs/spec';
import { buildProp } from './props3d.tsx';
import { memo } from './three.tsx';

type V3 = [number, number, number];
const models = new Map<string, THREE.Object3D>();
const hdris = new Map<string, THREE.DataTexture>();
const materials = new Map<string, Record<string, THREE.Texture>>();

/** Loads every model, HDRI and material the project names. The 3D script calls this as it starts. */
export function loadLibrary(): void {
	for (const [name, a] of Object.entries(library.index)) {
		if (a.kind === 'model') track(new GLTFLoader().loadAsync(libraryUrl(name)).then((g) => { models.set(name, g.scene); }));
		if (a.kind === 'hdri') track(new HDRLoader().loadAsync(libraryUrl(name)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; hdris.set(name, t); }));
		if (a.kind === 'material') {
			const maps: Record<string, THREE.Texture> = {};
			materials.set(name, maps);
			for (const [role, file] of Object.entries(a.maps ?? {})) {
				track(new THREE.TextureLoader().loadAsync(libraryUrl(name, file)).then((t) => {
					t.colorSpace = role === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
					t.wrapS = t.wrapT = THREE.RepeatWrapping;
					t.anisotropy = 8;
					maps[role] = t;
				}));
			}
		}
	}
}

const need = <T,>(m: Map<string, T>, name: string, kind: string): T => {
	const x = m.get(name);
	if (!x) throw new Error(`no ${kind} called "${name}" in assets.json; add one with mgs use`);
	return x;
};

/**
 * A model from the library. `size` scales it so its longest side is that many units, whatever units its maker used; it's
 * centred on the origin, or stands on it with `stand`. `copy` tells apart several of the same model in one frame.
 */
export function Model({ name, size, stand = false, copy = 0, position, rotation, scale = 1, shadows = true }: { name: string; size?: number; stand?: boolean; copy?: number; position?: V3; rotation?: V3; scale?: number; shadows?: boolean }) {
	const src = need(models, name, 'model');
	const object = memo(`model ${name} ${copy}`, () => {
		const o = src.clone(true);
		o.traverse((x) => { if ((x as THREE.Mesh).isMesh) { x.castShadow = shadows; x.receiveShadow = shadows; } });
		return o;
	});
	const box = memo(`model box ${name}`, () => new THREE.Box3().setFromObject(src));
	const dims = box.getSize(new THREE.Vector3());
	const k = (size ? size / Math.max(dims.x, dims.y, dims.z, 1e-6) : 1) * scale;
	const c = box.getCenter(new THREE.Vector3());
	return (
		<group position={position} rotation={rotation} scale={k}>
			<primitive object={object} position={[-c.x, stand ? -box.min.y : -c.y, -c.z]} />
		</group>
	);
}

/** Light and reflections from a photographed place: an HDRI from the library. `background` shows it behind everything too. */
export function Hdri({ name, background = false, blur = 0, intensity = 1, rotation = 0 }: { name: string; background?: boolean; blur?: number; intensity?: number; rotation?: number }) {
	return <Environment map={need(hdris, name, 'HDRI')} background={background} backgroundBlurriness={blur} environmentIntensity={intensity} environmentRotation={[0, rotation, 0]} backgroundRotation={[0, rotation, 0]} />;
}

/**
 * A physical material from the library (wood, metal, concrete...), with its colour, normal, roughness and other maps, repeated
 * `repeat` times. Put it inside a mesh, as its material.
 */
export function Material({ name, repeat = 1, color, roughness = 1, metalness, children }: { name: string; repeat?: number; color?: string; roughness?: number; metalness?: number; children?: ReactNode }) {
	const maps = need(materials, name, 'material');
	const tex = (role: string) => {
		const t = maps[role];
		if (!t) return undefined;
		return memo(`material ${name} ${role} ${repeat}`, () => { const c = t.clone(); c.repeat.set(repeat, repeat); c.needsUpdate = true; return c; });
	};
	return (
		<meshStandardMaterial map={tex('color')} normalMap={tex('normal')} roughnessMap={tex('roughness')} metalnessMap={tex('metalness')} aoMap={tex('ao')} color={color} roughness={roughness} metalness={metalness ?? (maps.metalness ? 1 : 0)}>
			{children}
		</meshStandardMaterial>
	);
}

// ---------------------------------------------------------------- props
const props: { specs: Record<string, PropSpec>; brand?: Brand } = { specs: {} };
/** The project's props and its brand, for building props in its colours and fonts. The 3D script calls this as it starts. */
export function setProps(specs: Record<string, PropSpec>, brand: Brand): void { props.specs = specs; props.brand = brand; }

/** A prop the project made (props/<name>.json), sized like a Model: `<Prop name="trophy" size={2} stand />`. */
export function Prop({ name, size, stand = false, copy = 0, position, rotation, scale = 1 }: { name: string; size?: number; stand?: boolean; copy?: number | string; position?: V3; rotation?: V3; scale?: number }) {
	const spec = props.specs[name];
	if (!spec || !props.brand) throw new Error(`no prop called "${name}" in props/; make one with mgs prop`);
	const src = buildProp(name, spec, { colours: props.brand.colours, fonts: props.brand.fonts, model: (m) => models.get(m) });
	const object = memo(`prop object ${name} ${copy}`, () => src.clone(true));
	const box = memo(`prop box ${name}`, () => new THREE.Box3().setFromObject(src));
	const dims = box.getSize(new THREE.Vector3());
	const k = (size ? size / Math.max(dims.x, dims.y, dims.z, 1e-6) : 1) * scale;
	const c = box.getCenter(new THREE.Vector3());
	return (
		<group position={position} rotation={rotation} scale={k}>
			<primitive object={object} position={[-c.x, stand ? -box.min.y : -c.y, -c.z]} />
		</group>
	);
}
