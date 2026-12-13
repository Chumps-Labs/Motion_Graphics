// 3D props any film can use, in built-in shots or custom scenes: a studio, a phone, a laptop, and a logo tile.
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { assetUrl, track } from './assets.tsx';
import type { Screen } from './scene.tsx';
import { memo, picture, roundedPlane, roundedRect, screenTexture } from './three.tsx';

type V3 = [number, number, number];

/**
 * A photo studio, as light and reflections: a soft box above, strips at the sides, a front fill, a coloured ring behind for a rim,
 * and a narrow strip at `sweep` (-1 to 1, off to either side beyond that) that runs a highlight over glass and metal. Add a key
 * light so colours read true and things cast shadows.
 */
export function Studio({ sweep = -2, rim = '#ffffff', k = 1 }: { sweep?: number; rim?: string; k?: number }) {
	return (
		<>
			<directionalLight position={[3, 5, 7]} intensity={2.2 * k} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} />
			<ambientLight intensity={0.3 * k} />
			<Environment resolution={256} frames={Infinity}>
				<Lightformer form="rect" intensity={1.2 * k} position={[0, 1, 9]} scale={[9, 5, 1]} />
				<Lightformer form="rect" intensity={2.2 * k} position={[0, 5, 1]} scale={[10, 4, 1]} rotation-x={Math.PI / 2} />
				<Lightformer form="rect" intensity={1.4 * k} position={[-5, 0.5, 1]} scale={[2.5, 7, 1]} rotation-y={Math.PI / 2} />
				<Lightformer form="rect" intensity={1.1 * k} position={[5, 0.5, 0]} scale={[2.5, 7, 1]} rotation-y={-Math.PI / 2} />
				<Lightformer form="ring" color={rim} intensity={4 * k} position={[0, 0.5, -7]} scale={6} />
				<Lightformer form="rect" intensity={6 * k} position={[sweep * 6, 0.5, 5]} scale={[0.5, 8, 1]} />
			</Environment>
		</>
	);
}

/** Glass over a screen: only its reflections are added, so the picture under it keeps its colours. */
const Glass = ({ w, h, r, z }: { w: number; h: number; r: number; z: number }) => (
	<mesh geometry={roundedPlane(w, h, r)} position={[0, 0, z]}>
		<meshPhysicalMaterial color="#000" roughness={0.04} metalness={0} clearcoat={1} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
	</mesh>
);

// ---------------------------------------------------------------- phone
/** A phone's size for a screen: the screen is 0.92 wide, so the phone is about 1 wide and as tall as the screen asks. */
export const phoneSize = (screen: Screen) => ({ w: 0.99, h: 0.92 * (screen.height / screen.width) + 0.07 });

/** A phone with a titanium frame, the captured screen, and glass that catches the studio's light. Centred on its middle. */
export function Phone({ screen, position, rotation, scale = 1, frame = '#3A3646' }: { screen: Screen; position?: V3; rotation?: V3; scale?: number; frame?: string }) {
	const s = { w: 0.92, h: 0.92 * (screen.height / screen.width), r: 0.12 };
	const b = { w: s.w + 0.07, h: s.h + 0.07, r: 0.15, d: 0.07, bevel: 0.022 };
	const front = b.d / 2 + b.bevel;
	const body = memo(`phone body ${b.h.toFixed(3)}`, () => {
		const g = new THREE.ExtrudeGeometry(roundedRect(b.w, b.h, b.r), { depth: b.d, bevelEnabled: true, bevelThickness: b.bevel, bevelSize: b.bevel, bevelSegments: 8, curveSegments: 32 });
		g.translate(0, 0, -b.d / 2);
		return g;
	});
	return (
		<group position={position} rotation={rotation} scale={scale}>
			<mesh geometry={body} castShadow>
				<meshPhysicalMaterial color={frame} metalness={1} roughness={0.28} clearcoat={0.4} />
			</mesh>
			<mesh geometry={roundedPlane(s.w + 0.02, s.h + 0.02, s.r + 0.01)} position={[0, 0, front + 0.0005]}>
				<meshBasicMaterial color="#000" />
			</mesh>
			<mesh geometry={roundedPlane(s.w, s.h, s.r)} position={[0, 0, front + 0.001]}>
				<meshBasicMaterial map={screenTexture(screen)} toneMapped={false} />
			</mesh>
			<mesh geometry={roundedPlane(0.26, 0.075, 0.0375)} position={[0, s.h / 2 - 0.07, front + 0.0015]}>
				<meshBasicMaterial color="#000" />
			</mesh>
			<Glass w={s.w + 0.02} h={s.h + 0.02} r={s.r + 0.01} z={front + 0.002} />
			<mesh geometry={roundedPlane(b.w - 0.02, b.h - 0.02, b.r - 0.01)} position={[0, 0, -front - 0.001]} rotation-y={Math.PI}>
				<meshPhysicalMaterial color={frame} metalness={0.6} roughness={0.45} />
			</mesh>
		</group>
	);
}

// ---------------------------------------------------------------- laptop
/** A laptop's size for a screen, open: about 3.3 wide, and its lid as tall as the screen asks. */
export const laptopSize = (screen: Screen) => {
	const lid = { w: 3.2, h: 3.04 * (screen.height / screen.width) + 0.16 };
	return { w: 3.3, h: lid.h + 0.1, d: 2.25, lid };
};

/**
 * A laptop in silver aluminium with the captured screen on its lid. `open` is 0 shut to 1 open, a little past upright. The
 * origin is the middle of the hinge, at the back of the base; the base runs forward to z = 2.25 and stands on y 0.
 */
export function Laptop({ screen, open = 1, position, rotation, scale = 1, metal = '#D3D6DD' }: { screen: Screen; open?: number; position?: V3; rotation?: V3; scale?: number; metal?: string }) {
	const { w, d, lid } = laptopSize(screen);
	const s = { w: 3.04, h: 3.04 * (screen.height / screen.width) };
	const base = memo(`laptop base ${w} ${d}`, () => {
		const g = new THREE.ExtrudeGeometry(roundedRect(w, d, 0.14), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 4, curveSegments: 16 });
		g.rotateX(-Math.PI / 2); // lie flat, top face up
		return g;
	});
	const shell = memo(`laptop lid ${lid.h.toFixed(3)}`, () => {
		const g = new THREE.ExtrudeGeometry(roundedRect(lid.w, lid.h, 0.12), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 4, curveSegments: 16 });
		g.translate(0, lid.h / 2, -0.035); // stands on the hinge, its front face at z 0
		return g;
	});
	// Shut, the lid lies forward on the base, screen down; open, it leans back 15 degrees past upright.
	const angle = THREE.MathUtils.lerp(Math.PI / 2, -0.26, open);
	return (
		<group position={position} rotation={rotation} scale={scale}>
			<group position={[0, 0, d / 2]}>
				<mesh geometry={base} castShadow receiveShadow>
					<meshPhysicalMaterial color={metal} metalness={1} roughness={0.32} />
				</mesh>
				<mesh geometry={roundedPlane(w - 0.4, 1.05, 0.06)} position={[0, 0.083, -0.4]} rotation-x={-Math.PI / 2}>
					<meshStandardMaterial color="#25262B" roughness={0.6} />
				</mesh>
				<mesh geometry={roundedPlane(1.15, 0.72, 0.06)} position={[0, 0.083, 0.61]} rotation-x={-Math.PI / 2}>
					<meshPhysicalMaterial color={metal} metalness={0.9} roughness={0.22} />
				</mesh>
			</group>
			<group position={[0, 0.082, 0.04]} rotation-x={angle}>
				<mesh geometry={shell} castShadow>
					<meshPhysicalMaterial color={metal} metalness={1} roughness={0.32} />
				</mesh>
				<mesh geometry={roundedPlane(lid.w - 0.02, lid.h - 0.02, 0.11)} position={[0, lid.h / 2, 0.0115]}>
					<meshBasicMaterial color="#08080A" />
				</mesh>
				<mesh geometry={roundedPlane(s.w, s.h, 0.02)} position={[0, lid.h / 2 + 0.02, 0.013]}>
					<meshBasicMaterial map={screenTexture(screen)} toneMapped={false} />
				</mesh>
				<Glass w={lid.w - 0.02} h={lid.h - 0.02} r={0.11} z={0.0145} />
			</group>
		</group>
	);
}

// ---------------------------------------------------------------- logo
interface Piece { geometry: THREE.ExtrudeGeometry; color: string }
const logos = new Map<string, Piece[] | null>();
/** Loads an SVG logo, so the frames that show it never wait. The page calls this as it starts. */
export function loadLogo(key: string): void {
	if (logos.has(key) || !key.endsWith('.svg')) return;
	logos.set(key, null);
	track(fetch(assetUrl(key)).then((r) => r.text()).then((svg) => {
		const { paths } = new SVGLoader().parse(svg);
		const pieces = paths.flatMap((p) => {
			const fill = (p.userData as { style?: { fill?: string } } | undefined)?.style?.fill;
			if (fill === 'none' || fill === 'transparent') return [];
			return SVGLoader.createShapes(p).map((shape) => ({ shape, color: `#${p.color.getHexString()}` }));
		});
		// One unit across, centred, the right way up: SVG's y runs down, and turning it over keeps the faces facing out.
		const box = new THREE.Box2();
		for (const { shape } of pieces) for (const pt of shape.getPoints()) box.expandByPoint(pt);
		const size = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) || 1;
		logos.set(key, pieces.map(({ shape, color }) => {
			const g = new THREE.ExtrudeGeometry(shape, { depth: size * 0.09, bevelEnabled: true, bevelThickness: size * 0.012, bevelSize: size * 0.012, bevelSegments: 5, curveSegments: 48 });
			g.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, 0);
			g.rotateX(Math.PI);
			g.scale(1 / size, 1 / size, 1 / size);
			return { geometry: g, color };
		}));
	}));
}

/**
 * A logo as a 3D object: a white tile like an app icon, with an SVG logo raised on its face in its own colours, or a picture
 * logo printed on it. `size` is the tile's width; the logo takes 62% of it, as on the 2D end card.
 */
export function LogoTile({ logo, size = 1, position, rotation }: { logo: string; size?: number; position?: V3; rotation?: V3 }) {
	const depth = 0.16 * size;
	const tile = memo(`tile ${size}`, () => {
		const g = new THREE.ExtrudeGeometry(roundedRect(size, size, size * 0.235), { depth, bevelEnabled: true, bevelThickness: size * 0.03, bevelSize: size * 0.03, bevelSegments: 8, curveSegments: 32 });
		g.translate(0, 0, -depth);
		return g;
	});
	const pieces = logos.get(logo);
	return (
		<group position={position} rotation={rotation}>
			<mesh geometry={tile} castShadow receiveShadow>
				<meshPhysicalMaterial color="#FFFFFF" roughness={0.3} clearcoat={1} clearcoatRoughness={0.08} />
			</mesh>
			{pieces
				? pieces.map((p, i) => (
					<mesh key={i} geometry={p.geometry} scale={size * 0.62} position={[0, 0, size * 0.03 + size * 0.62 * 0.09]} castShadow>
						<meshPhysicalMaterial color={p.color} roughness={0.25} clearcoat={1} clearcoatRoughness={0.05} />
					</mesh>
				))
				: <mesh geometry={roundedPlane(size * 0.62, size * 0.62, 0)} position={[0, 0, size * 0.031]}>
					<meshBasicMaterial map={picture(logo)} transparent toneMapped={false} />
				</mesh>}
		</group>
	);
}
