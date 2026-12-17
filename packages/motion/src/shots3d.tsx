// The built-in shots drawn in 3D. They live in the 3D script, which only films with 3D load, and reach the page's toolkit
// through window.mgsKit.
import type { ReactNode } from 'react';
import { worldGrounds, type TDevice, type TEnd, type TProp, type Timeline } from '@mgs/spec';
import * as THREE from 'three';
import { clamp, ease, inks, lerp, prog, spring, tint, Title } from './scene.tsx';
import { Bloom, DepthOfField, EffectComposer, gradient, PerspectiveCamera, Three, TONE, ToneMapping, Vignette } from './three.tsx';
import { Laptop, laptopSize, LogoTile, Phone, phoneSize, Studio } from './devices3d.tsx';
import { Prop } from './library3d.tsx';
import { typeset } from './looktype.ts';

interface Props<T> { tl: Timeline; shot: T; t: number }
const markup = (runs: { text: string; em: boolean }[]) => runs.map((r) => (r.em ? `*${r.text}*` : r.text)).join('');

/** The studio's back wall and rim light for a backdrop: lit in the middle, falling off to the edges. */
function ground(tl: Timeline, backdrop: 'brand' | 'paper' | 'ink') {
	const { accent } = tl.brand.colours;
	// The wall is the film's ground: paper and ink made neutral, light to dark in their own hue, never tinted with another.
	const base = worldGrounds(tl.brand.colours, tl.look.world)[backdrop];
	const wall = backdrop === 'paper'
		? gradient([[0, '#FFFFFF'], [0.5, base], [1, tint(base, '#000000', 0.1)]])
		: gradient([[0, tint(base, '#FFFFFF', 0.12)], [0.4, base], [1, tint(base, '#000000', 0.45)]]);
	return { base, wall, accent, dark: backdrop !== 'paper' };
}

/**
 * 3D: the captured screen on a phone or a laptop in a studio. The device rises and turns to face us, or the camera circles it, or
 * the laptop opens; a light runs across the glass; the type, if any, sits beside it (above it on a tall frame).
 */
export function DeviceShot({ tl, shot, t }: Props<TDevice>) {
	const f = tl.frame;
	const screen = tl.screens[shot.screen];
	const len = shot.end - shot.start;
	const beside = f.w / f.h > 1.2;
	const lines = shot.lines.length > 0;
	const { text, em } = inks(tl.brand, shot.backdrop, tl.look.world);
	const ty = typeset(tl);
	const g = ground(tl, shot.backdrop);
	const phone = shot.device === 'phone';

	// Framing: where the device sits on the frame (0 to 1), and how much of the frame it fills.
	// Laptops are framed on their middle, but focused on their screen.
	const size = phone ? { ...phoneSize(screen), centre: [0, 0, 0], screen: [0, 0, 0] } : { ...laptopSize(screen), centre: [0, 1, 0.75], screen: [0, 1, 0.15] };
	const at = beside ? { x: lines ? 0.66 : 0.5, y: 0.52 } : { x: 0.5, y: lines ? 0.63 : 0.52 };
	const fill = beside ? { h: phone ? 0.74 : 0.64, w: lines ? 0.42 : 0.6 } : { h: lines ? 0.5 : 0.62, w: 0.7 };
	const fov = beside ? 30 : 36;
	const tan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
	const aspect = f.w / f.h;
	const far = Math.max(size.h / fill.h / (2 * tan), size.w / fill.w / (2 * tan * aspect));
	const [H, W] = [far * tan, far * tan * aspect];
	const [cx, cy, cz] = size.centre;
	const target = new THREE.Vector3(cx - (at.x - 0.5) * 2 * W, cy + (at.y - 0.5) * 2 * H, cz);

	// The moves.
	const arrive = spring(t - 0.05, 0.82, 9);
	let [orbit, lift, dolly, turn, tilt, open] = [0, 0.15, 1, 0, 0, 1];
	if (shot.move === 'rise') {
		turn = lerp(phone ? -1.1 : -0.9, phone ? -0.3 : -0.32, spring(t, 0.85, 7)) + 0.05 * t;
		tilt = lerp(0.4, 0.08, arrive);
		dolly = lerp(1.12, 1, prog(t, 0, len, ease.move));
	} else if (shot.move === 'orbit') {
		orbit = lerp(-0.6, 0.45, prog(t, 0, len, ease.move));
		dolly = lerp(1.08, 0.98, prog(t, 0, len, ease.move));
	} else {
		open = spring(t - 0.15, 0.92, 6.5);
		orbit = lerp(-0.55, -0.22, prog(t, 0, shot.ready + 1, ease.camera));
		lift = lerp(1.6, 0.35, prog(t, 0, shot.ready + 1, ease.camera));
		dolly = lerp(1.3, 1, prog(t, 0, shot.ready + 1.2, ease.camera));
	}
	const d = far * dolly;
	const camera: [number, number, number] = [target.x + d * Math.sin(orbit), target.y + lift, target.z + d * Math.cos(orbit)];
	const focus = Math.hypot(camera[0] - size.screen[0], camera[1] - size.screen[1], camera[2] - size.screen[2]);
	const sweep = lerp(-1.4, 1.4, prog(t, shot.sweep, 1.4, ease.camera));
	const device = phone
		? <Phone screen={screen} rotation={[tilt, turn, -0.04]} position={[0, shot.move === 'rise' ? lerp(-size.h * 1.3, 0, arrive) : 0, 0]} />
		: <Laptop screen={screen} open={open} rotation={[tilt * 0.5, turn, 0]} position={[0, shot.move === 'rise' ? lerp(-size.h * 1.3, 0, arrive) : 0, 0]} />;
	return (
		<>
			<Three f={f} t={t}>
				<color attach="background" args={[g.base]} />
				<PerspectiveCamera makeDefault position={camera} fov={fov} onUpdate={(c) => c.lookAt(target)} />
				{/* A white rim: metal mirrors the studio, and a coloured one would turn a silver laptop gold. */}
				<Studio sweep={sweep} />
				{/* The wall is lit behind the device, so type beside it stands on the darker part. */}
				<mesh position={[cx, cy, -7]} scale={[60, 60, 1]}>
					<planeGeometry />
					<meshBasicMaterial map={g.wall} toneMapped={false} />
				</mesh>
				{device}
				<EffectComposer multisampling={4}>
					<DepthOfField worldFocusDistance={focus} worldFocusRange={phone ? 1.6 : 3} bokehScale={3} />
					{/* Only highlights brighter than white bloom: a white screen mustn't glow. */}
					<Bloom luminanceThreshold={1} intensity={0.4} mipmapBlur />
					<ToneMapping mode={TONE.neutral} />
					<Vignette offset={0.25} darkness={g.dark ? 0.5 : 0.25} />
				</EffectComposer>
			</Three>
			{lines && (beside
				? <Title lines={shot.lines.map((l) => markup(ty.cased(l.runs)))} x={110} y={f.h * 0.3} w={Math.min(f.w * 0.4, (at.x - fill.w / 2 - 0.04) * f.w - 110)} h={f.h * 0.4} size={128} valign="middle" t={t} at={shot.lines.map((l) => l.at)} enter={ty.enter === 'slam' || ty.enter === 'swap' ? 'blur' : ty.enter} font={ty.font} weight={ty.weight} leading={ty.leading} face={ty.face} emFont={ty.emFont} color={text} em={em} />
				: <Title lines={shot.lines.map((l) => markup(ty.cased(l.runs)))} x={f.safe.x + 10} y={f.safe.y + 20} w={f.safe.w - 20} h={f.h * 0.2} size={112} t={t} at={shot.lines.map((l) => l.at)} enter={ty.enter === 'slam' || ty.enter === 'swap' ? 'blur' : ty.enter} font={ty.font} weight={ty.weight} leading={ty.leading} face={ty.face} emFont={ty.emFont} color={text} em={em} />)}
		</>
	);
}

/**
 * The 3D tile of an end card. The 2D card lays out the name, tagline and button and leaves an empty box where its tile would be;
 * this draws a 3D tile there, with the logo raised on it, flying in, landing and catching the light.
 */
export function EndIcon({ tl, shot, t }: Props<TEnd>): ReactNode {
	const f = tl.frame;
	const fov = 30;
	const D = 10;
	const H = D * Math.tan(THREE.MathUtils.degToRad(fov / 2));
	const land = spring(t - Math.max(0, shot.logoAt - 0.35), 0.72, 10);
	const sweep = lerp(-1.4, 1.4, prog(t, shot.logoAt + 0.7, 1.4, ease.camera));
	const turn = 0.32 * Math.exp(-Math.max(0, t - shot.logoAt) / 1.6); // lands at three-quarters, then turns to face us
	return (
		<Three f={f} t={t}>
			<PerspectiveCamera makeDefault position={[0, 0, D]} fov={fov} />
			<Studio sweep={sweep} rim={tl.brand.colours.accent} k={1.1} />
			<Placed id={shot.id} logo={tl.brand.logo} w={f.w} h={f.h} H={H} land={land} turn={turn} />
		</Three>
	);
}

/**
 * Reads the box the 2D card left, once the page has laid it out (3D draws after the page), and puts the tile there. A plane
 * through the origin, seen from the end card's camera, maps page pixels to the world: H is its half height.
 */
function Placed({ id, logo, w, h, H, land, turn }: { id: string; logo: string; w: number; h: number; H: number; land: number; turn: number }) {
	const seen = document.querySelector(`[data-shot="${id}"] [data-icon3d]`)?.getBoundingClientRect();
	const stage = document.getElementById('stage')?.getBoundingClientRect();
	if (!seen || !stage) return null;
	// In stage pixels: a player scales the stage to fit its window, a render doesn't.
	const k = stage.width / w;
	const box = { left: (seen.left - stage.left) / k, top: (seen.top - stage.top) / k, width: seen.width / k, height: seen.height / k };
	const [x, y] = [((box.left + box.width / 2 - w / 2) / (h / 2)) * H, (-(box.top + box.height / 2 - h / 2) / (h / 2)) * H];
	const size = (box.width / (h / 2)) * H;
	return (
		<>
			{/* A soft drop shadow under the tile, as on the 2D card, that comes as it lands. */}
			<mesh position={[x, y - size * 0.22, -size * 0.6]} scale={[size * 1.9, size * 1.6, 1]}>
				<planeGeometry />
				<meshBasicMaterial map={gradient([[0, 'rgba(0,0,0,0.5)'], [0.45, 'rgba(0,0,0,0.18)'], [0.7, 'rgba(0,0,0,0)']], true, 256)} transparent opacity={clamp(land)} depthWrite={false} toneMapped={false} />
			</mesh>
			<group position={[x, y + (1 - land) * -2.6, (1 - land) * -4]} rotation={[(1 - land) * 1.1, (1 - land) * -1.5 + turn, (1 - land) * 0.3]}>
				<LogoTile logo={logo} size={size} />
			</group>
		</>
	);
}

/**
 * 3D: one of the project's props in the studio. It turns, rises, floats or drops into place; a light runs over it; the type, if
 * any, sits beside it (above it on a tall frame).
 */
export function PropShot({ tl, shot, t }: Props<TProp>) {
	const f = tl.frame;
	const len = shot.end - shot.start;
	const beside = f.w / f.h > 1.2;
	const lines = shot.lines.length > 0;
	const { text, em } = inks(tl.brand, shot.backdrop, tl.look.world);
	const ty = typeset(tl);
	const g = ground(tl, shot.backdrop);
	const at = beside ? { x: lines ? 0.66 : 0.5, y: 0.52 } : { x: 0.5, y: lines ? 0.62 : 0.52 };
	const size = 2;
	const fill = beside ? 0.6 : lines ? 0.42 : 0.5; // share of the frame's height the prop takes
	const fov = beside ? 30 : 36;
	const tan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
	const far = size / fill / (2 * tan);
	const [H, W] = [far * tan, far * tan * (f.w / f.h)];
	const target = new THREE.Vector3(-(at.x - 0.5) * 2 * W, (at.y - 0.5) * 2 * H, 0);
	const arrive = spring(t - 0.05, 0.8, 9);
	// It first touches down about 0.21 s into the spring: on `ready`, where the impact sound is.
	const drop = spring(t - Math.max(0.05, shot.ready - 0.21), 0.45, 11); // bounces as it lands
	const p = { turn: 0, y: 0, tilt: 0.12 };
	if (shot.move === 'turn') p.turn = lerp(-0.9, 0.9, prog(t, 0, len, ease.move));
	if (shot.move === 'spin') p.turn = (t / len) * Math.PI * 2;
	if (shot.move === 'rise') { p.y = lerp(-2.6, 0, arrive); p.turn = lerp(-1.2, -0.25, spring(t, 0.85, 7)) + 0.06 * t; }
	if (shot.move === 'float') { p.y = 0.08 * Math.sin(t * 1.9); p.turn = -0.35 + 0.18 * Math.sin(t * 0.9); p.tilt = 0.12 + 0.05 * Math.sin(t * 1.3); }
	if (shot.move === 'drop') { p.y = lerp(3.2, 0, drop); p.turn = -0.4 + 0.05 * t; }
	const sweep = lerp(-1.4, 1.4, prog(t, Math.min(len - 1.5, 1.4), 1.4, ease.camera));
	const camera: [number, number, number] = [target.x, target.y + 0.35, far * lerp(1.06, 1, prog(t, 0, len, ease.move))];
	return (
		<>
			<Three f={f} t={t}>
				<color attach="background" args={[g.base]} />
				<PerspectiveCamera makeDefault position={camera} fov={fov} onUpdate={(c) => c.lookAt(target)} />
				<Studio sweep={sweep} />
				<mesh position={[0, 0, -7]} scale={[60, 60, 1]}>
					<planeGeometry />
					<meshBasicMaterial map={g.wall} toneMapped={false} />
				</mesh>
				<group position={[0, p.y, 0]} rotation={[p.tilt, p.turn, 0]}>
					<Prop name={shot.prop} size={size} copy={`shot ${shot.id}`} />
				</group>
				<EffectComposer multisampling={4}>
					<DepthOfField worldFocusDistance={far} worldFocusRange={2.5} bokehScale={2.5} />
					<Bloom luminanceThreshold={1} intensity={0.45} mipmapBlur />
					<ToneMapping mode={TONE.neutral} />
					<Vignette offset={0.25} darkness={g.dark ? 0.5 : 0.25} />
				</EffectComposer>
			</Three>
			{lines && (beside
				? <Title lines={shot.lines.map((l) => markup(ty.cased(l.runs)))} x={110} y={f.h * 0.3} w={Math.min(f.w * 0.4, (at.x - 0.2 - 0.04) * f.w - 110)} h={f.h * 0.4} size={128} valign="middle" t={t} at={shot.lines.map((l) => l.at)} enter={ty.enter === 'slam' || ty.enter === 'swap' ? 'blur' : ty.enter} font={ty.font} weight={ty.weight} leading={ty.leading} face={ty.face} emFont={ty.emFont} color={text} em={em} />
				: <Title lines={shot.lines.map((l) => markup(ty.cased(l.runs)))} x={f.safe.x + 10} y={f.safe.y + 20} w={f.safe.w - 20} h={f.h * 0.2} size={112} t={t} at={shot.lines.map((l) => l.at)} enter={ty.enter === 'slam' || ty.enter === 'swap' ? 'blur' : ty.enter} font={ty.font} weight={ty.weight} leading={ty.leading} face={ty.face} emFont={ty.emFont} color={text} em={em} />)}
		</>
	);
}
