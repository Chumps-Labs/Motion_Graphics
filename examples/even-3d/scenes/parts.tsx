// What the 3D Even scenes share: colours, the studio light, the phone and the logo's quarters.
import type { Screen } from 'mgs';
import { Environment, Lightformer, memo, roundedPlane, roundedRect, screenTexture, THREE } from 'mgs/3d';

export const VIOLET = '#6B4EFF', LIME = '#C8F560', INK = '#17132B', LIGHT = '#F5F3FF';

/**
 * A photo studio as reflections: a big soft box above, two strips at the sides, and a coloured rim behind. `sweep` (-1 to 1) moves
 * a narrow strip across the front, so a highlight runs over glass and metal.
 */
export function Studio({ sweep = -2, rim = VIOLET, k = 1 }: { sweep?: number; rim?: string; k?: number }) {
	return (
		<>
		{/* A key light from the front and above, so colours read true and things cast shadows. */}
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

// ---------------------------------------------------------------- the phone
const BODY = { w: 0.99, h: 2.06, r: 0.15, d: 0.07, bevel: 0.022 };
const SCREEN = { w: 0.92, h: 0.92 * (844 / 390), r: 0.12 };
const front = BODY.d / 2 + BODY.bevel;

/** A phone with a titanium frame, the app's screen, and glass that catches the studio's light. */
export function Phone({ screen, position, rotation, scale = 1 }: { screen: Screen; position: [number, number, number]; rotation: [number, number, number]; scale?: number }) {
	const body = memo('phone body', () => {
		const g = new THREE.ExtrudeGeometry(roundedRect(BODY.w, BODY.h, BODY.r), { depth: BODY.d, bevelEnabled: true, bevelThickness: BODY.bevel, bevelSize: BODY.bevel, bevelSegments: 8, curveSegments: 32 });
		g.translate(0, 0, -BODY.d / 2);
		return g;
	});
	return (
		<group position={position} rotation={rotation} scale={scale}>
			<mesh geometry={body} castShadow>
				<meshPhysicalMaterial color="#3A3646" metalness={1} roughness={0.28} clearcoat={0.4} />
			</mesh>
			<mesh geometry={roundedPlane(SCREEN.w + 0.02, SCREEN.h + 0.02, SCREEN.r + 0.01)} position={[0, 0, front + 0.0005]}>
				<meshBasicMaterial color="#000" />
			</mesh>
			<mesh geometry={roundedPlane(SCREEN.w, SCREEN.h, SCREEN.r)} position={[0, 0, front + 0.001]}>
				<meshBasicMaterial map={screenTexture(screen)} toneMapped={false} />
			</mesh>
			<mesh geometry={roundedPlane(0.26, 0.075, 0.0375)} position={[0, SCREEN.h / 2 - 0.07, front + 0.0015]}>
				<meshBasicMaterial color="#000" />
			</mesh>
			{/* The glass: only its reflections are added on top of the screen. */}
			<mesh geometry={roundedPlane(SCREEN.w + 0.02, SCREEN.h + 0.02, SCREEN.r + 0.01)} position={[0, 0, front + 0.002]}>
				<meshPhysicalMaterial color="#000" roughness={0.04} metalness={0} clearcoat={1} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
			</mesh>
			<mesh geometry={roundedPlane(BODY.w - 0.02, BODY.h - 0.02, BODY.r - 0.01)} position={[0, 0, -front - 0.001]} rotation-y={Math.PI}>
				<meshPhysicalMaterial color="#2B2833" metalness={0.6} roughness={0.45} />
			</mesh>
		</group>
	);
}

// ---------------------------------------------------------------- the logo's quarters
/** The logo's radius and gap, in the units the quarters are built in: 15 and 2 of the logo's 40. */
export const R = 1, GAP = 2 / 15;
/** One quarter of the logo, extruded and bevelled. q 0 is the top right, counting anticlockwise; q 2 is the lime one. */
export function quarter(depth = 0.32) {
	return memo(`quarter ${depth}`, () => {
		const s = new THREE.Shape();
		s.moveTo(0, 0);
		s.lineTo(R, 0);
		s.absarc(0, 0, R, 0, Math.PI / 2, false);
		s.lineTo(0, 0);
		const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 10, curveSegments: 64 });
		g.translate(0, 0, -depth / 2);
		return g;
	});
}
/** Where quarter q sits in the closed logo, and how it's turned. */
export const seat = (q: number) => ({ x: (q === 0 || q === 3 ? 1 : -1) * GAP / 2, y: (q < 2 ? 1 : -1) * GAP / 2, turn: (q * Math.PI) / 2 });
export const colourOf = (q: number) => (q === 2 ? LIME : VIOLET);
export function Quarter({ q, position, rotation, scale = 1 }: { q: number; position: [number, number, number]; rotation: [number, number, number]; scale?: number }) {
	return (
		<group position={position} rotation={rotation} scale={scale}>
			<mesh geometry={quarter()} rotation-z={seat(q).turn} castShadow>
				<meshPhysicalMaterial color={colourOf(q)} roughness={0.2} clearcoat={1} clearcoatRoughness={0.04} />
			</mesh>
		</group>
	);
}
