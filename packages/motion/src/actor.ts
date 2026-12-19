// An actor, without a body: poses, what comes between them, a walk and a run, and where every joint is. It is drawn elsewhere, as ink lines
// (hand.tsx), flat print, cut paper or clay, so one way of acting serves every medium.
import { clamp, lerp } from './time.ts';

export type P2 = [x: number, y: number];

/**
 * A pose, in heights of the figure, from the ground between its feet: x to the side it faces, y up. Hands and feet are where they are, and
 * elbows and knees follow. Any part left out stays as it stands.
 */
export interface Pose {
	/** the hips: side, and height (0.4 standing) */
	hip: P2;
	/** degrees forward; and how round the back is, -1 to 1 */
	lean: number; round: number;
	/** degrees the head nods (down is positive) */
	nod: number;
	handL: P2; handR: P2; footL: P2; footR: P2;
	/** which way elbows and knees bend: 1 forward, -1 back */
	elbow: number; knee: number;
	/** where the eyes look, -1 to 1 each way; lids 0 open, 1 shut */
	look: P2; lids: number;
	/** -1 unhappy to 1 happy; 0 closed to 1 wide open; brows -1 worried to 1 raised */
	mood: number; mouth: number; brow: number;
	/** flattened (below 1) or stretched (over 1), about the ground */
	squash: number;
}
export const STAND: Pose = { hip: [0, 0.4], lean: 1, round: 0, nod: 0, handL: [-0.075, 0.4], handR: [0.085, 0.4], footL: [-0.055, 0], footR: [0.055, 0], elbow: 1, knee: 1, look: [0.25, 0], lids: 0, mood: 0.15, mouth: 0, brow: 0, squash: 1 };
const of = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });
/** Poses to start from. Mix them with `between`, or change any part. */
export const POSES = {
	stand: STAND,
	proud: of({ lean: -4, round: -0.3, handL: [-0.14, 0.43], handR: [0.14, 0.43], elbow: -1, nod: -6, mood: 0.8, brow: 0.4, footL: [-0.1, 0], footR: [0.1, 0] }),
	think: of({ lean: 5, round: 0.15, handL: [0.1, 0.5], handR: [0.1, 0.745], nod: 5, look: [0.5, 0.7], mood: -0.05, brow: 0.35 }),
	cheer: of({ lean: -3, handL: [-0.27, 0.82], handR: [0.27, 0.84], nod: -10, mood: 1, mouth: 0.7, brow: 0.8, elbow: 0.25 }),
	shrug: of({ handL: [-0.21, 0.6], handR: [0.21, 0.6], nod: 4, mood: -0.25, brow: 0.6, elbow: -1 }),
	droop: of({ lean: 11, round: 0.8, handL: [0.07, 0.34], handR: [0.13, 0.34], nod: 24, look: [0.2, -0.8], mood: -0.8, brow: -0.7, hip: [0, 0.385] }),
	point: of({ lean: 4, handR: [0.31, 0.7], handL: [-0.1, 0.45], look: [1, 0.1], mood: 0.4, brow: 0.3 }),
	start: of({ lean: -9, handL: [-0.19, 0.72], handR: [0.18, 0.76], nod: -6, mood: -0.1, mouth: 0.8, brow: 1, elbow: -1, hip: [-0.02, 0.415], footL: [-0.09, 0], footR: [0.06, 0.02] }),
	crouch: of({ hip: [-0.05, 0.22], lean: 30, round: 0.4, handL: [0.12, 0.2], handR: [0.18, 0.22], nod: -14, squash: 0.97 }),
	hold: of({ lean: -7, handL: [0.17, 0.5], handR: [0.19, 0.53], nod: -4 }),
	sit: of({ hip: [-0.02, 0.24], lean: 3, footL: [0.16, 0], footR: [0.2, 0], handL: [0.13, 0.3], handR: [0.17, 0.3] }),
} satisfies Record<string, Pose>;
const mixP = (a: P2, b: P2, p: number): P2 => [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
export function between(a: Pose, b: Pose, p: number): Pose {
	const n = (k: 'lean' | 'round' | 'nod' | 'elbow' | 'knee' | 'lids' | 'mood' | 'mouth' | 'brow' | 'squash') => lerp(a[k], b[k], p);
	return { hip: mixP(a.hip, b.hip, p), lean: n('lean'), round: n('round'), nod: n('nod'), handL: mixP(a.handL, b.handL, p), handR: mixP(a.handR, b.handR, p), footL: mixP(a.footL, b.footL, p), footR: mixP(a.footR, b.footR, p), elbow: n('elbow'), knee: n('knee'), look: mixP(a.look, b.look, clamp(p)), lids: clamp(n('lids')), mood: clamp(n('mood'), -1, 1), mouth: clamp(n('mouth')), brow: clamp(n('brow'), -1, 1), squash: n('squash') };
}
/**
 * Acting, pose to pose: `keys` are [when it starts to change, the pose it goes to]. Each change gathers a little the other way first, goes
 * fast, goes too far, and settles; between them the figure only breathes. `quick` is how long a change takes, in seconds.
 */
export function act(t: number, keys: [at: number, pose: Pose][], quick = 0.42): Pose {
	const i = Math.max(0, keys.findLastIndex((k) => t >= k[0]));
	const b = keys[i][1];
	const breathe = (p: Pose): Pose => { const s = Math.sin(t * 2.1) * 0.0035; return { ...p, hip: [p.hip[0], p.hip[1] + s], handL: [p.handL[0], p.handL[1] + s], handR: [p.handR[0], p.handR[1] + s] }; };
	if (!i) return breathe(b);
	const p = (t - keys[i][0]) / quick;
	if (p >= 1) return breathe(b);
	const q = p < 0.22 ? -0.1 * Math.sin((p / 0.22) * Math.PI * 0.5) : p < 0.62 ? -0.1 + 1.2 * ((p - 0.22) / 0.4) ** 0.85 : 1 + 0.1 * Math.cos(((p - 0.62) / 0.38) * Math.PI * 0.5);
	return between(keys[i - 1][1], b, q);
}
/** A step cycle: `phase` counts steps (0, 1, 2 ...), and at each whole number a foot comes down. `stride` in heights. Move the figure one stride a step. */
export function step(phase: number, o: { stride?: number; run?: number } = {}): Pose {
	const [run, stride] = [o.run ?? 0, o.stride ?? lerp(0.24, 0.44, o.run ?? 0)];
	const foot = (c: number): P2 => {
		const p = ((c % 2) + 2) % 2; // 0 to 1 on the ground and carried back, 1 to 2 through the air
		if (p < 1) return [stride * (0.5 - p), 0];
		const q = p - 1;
		const e = q * q * (3 - 2 * q);
		return [stride * (e - 0.5), Math.sin(q * Math.PI) ** 1.2 * lerp(0.055, 0.17, run)];
	};
	const swing = Math.cos(phase * Math.PI) * lerp(0.1, 0.17, run);
	const down = Math.abs(Math.sin(phase * Math.PI));
	const lift = lerp(0.016 * down, 0.05 * down - 0.02, run);
	return of({ hip: [0, 0.385 + lift], lean: lerp(4, 15, run), round: lerp(0, 0.2, run), handL: [swing + 0.01, lerp(0.42, 0.55, run) + Math.abs(swing) * 0.25], handR: [-swing + 0.01, lerp(0.42, 0.55, run) + Math.abs(swing) * 0.25], footL: foot(phase), footR: foot(phase + 1), nod: lerp(1, -8, run) + 2 * Math.cos(phase * 2 * Math.PI), look: [0.7, 0], squash: 1 - lerp(0.008, 0.02, run) * (1 - down), mood: 0.3 });
}
/** Which foot moments a walk has: the times whole steps fall between two moments, for a sound each. `phase` is the one you draw with. */
export function footfalls(from: number, to: number, phase: (t: number) => number): number[] {
	const out: number[] = [];
	for (let t = from + 1 / 240, last = Math.floor(phase(from)); t <= to; t += 1 / 240) { const n = Math.floor(phase(t)); if (n !== last) { out.push(t); last = n; } }
	return out;
}

/** The middle joint of an arm or a leg, for its two ends. */
function joint(a: P2, b: P2, upper: number, lower: number, bend: number): { mid: P2; end: P2 } {
	const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
	const d = Math.max(1e-4, Math.hypot(dx, dy));
	const r = Math.min(d, (upper + lower) * 0.999);
	const c = (upper * upper + r * r - lower * lower) / (2 * r);
	const h = Math.sqrt(Math.max(0, upper * upper - c * c)) * bend;
	const [ux, uy] = [dx / d, dy / d];
	return { mid: [a[0] + ux * c - uy * h, a[1] + uy * c + ux * h], end: [a[0] + ux * r, a[1] + uy * r] };
}
/** Where everything in a pose is, in heights of the figure from the ground between its feet. Draw any body on it: cut paper, flat ink, clay. */
export interface Bones { head: P2; /** the head's radius, and how it is turned, in radians */ r: number; turn: number; chest: P2; spine: P2; hip: P2; shoulder: P2; armL: [P2, P2, P2]; armR: [P2, P2, P2]; legL: [P2, P2, P2]; legR: [P2, P2, P2] }
export function bones(p: Pose): Bones {
	const rad = (p.lean * Math.PI) / 180;
	const [body, r] = [0.275, 0.118];
	const chest: P2 = [p.hip[0] + Math.sin(rad) * body, p.hip[1] + Math.cos(rad) * body];
	const spine: P2 = [(p.hip[0] + chest[0]) / 2 - p.round * 0.05, (p.hip[1] + chest[1]) / 2];
	const tilt = ((p.lean * 0.5 + p.nod * 0.5) * Math.PI) / 180;
	const head: P2 = [chest[0] + Math.sin(tilt) * (r + 0.045), chest[1] + Math.cos(tilt) * (r + 0.045)];
	const shoulder: P2 = [chest[0] - Math.sin(rad) * 0.03, chest[1] - Math.cos(rad) * 0.03];
	const limb = (a: P2, b: P2, l: number, bend: number): [P2, P2, P2] => { const j = joint(a, b, l, l, bend); return [a, j.mid, j.end]; };
	return { head, r, turn: ((p.nod * 0.6 + p.lean * 0.3) * Math.PI) / 180, chest, spine, hip: p.hip, shoulder, armL: limb(shoulder, p.handL, 0.168, -p.elbow), armR: limb(shoulder, p.handR, 0.168, -p.elbow), legL: limb(p.hip, p.footL, 0.21, p.knee), legR: limb(p.hip, p.footR, 0.21, p.knee) };
}

/** Where a figure stands: the ground between its feet, and its height, in frame pixels; `face` 1 looks right, -1 left. */
export interface Standing { x: number; y: number; h: number; pose: Pose; face?: 1 | -1 }
/** Where a figure's hand is in the frame, to make it carry, draw or push something. */
export function handAt({ x, y, h, pose, face = 1 }: Standing, which: 'L' | 'R' = 'R'): P2 { const p = which === 'L' ? pose.handL : pose.handR; return [x + p[0] * h * face, y - p[1] * h * pose.squash]; }
/** The pose that puts a hand at a point of the frame. */
export function reach(f: Standing, to: P2, which: 'L' | 'R' = 'R'): Pose { const p: P2 = [((to[0] - f.x) / f.h) * (f.face ?? 1), (f.y - to[1]) / f.h / f.pose.squash]; return { ...f.pose, [which === 'L' ? 'handL' : 'handR']: p }; }

/** A limb with flesh on it: a solid between two joints, `ra` thick at the first and `rb` at the second, as a path. For a body in flat ink or cut paper. */
export function taper(a: P2, b: P2, ra: number, rb: number): string {
	const d = Math.max(1e-3, Math.hypot(b[0] - a[0], b[1] - a[1]));
	const th = Math.atan2(b[1] - a[1], b[0] - a[0]);
	const phi = Math.acos(clamp((ra - rb) / d, -1, 1));
	const at = (c: P2, r: number, s: 1 | -1) => `${(c[0] + Math.cos(th + s * phi) * r).toFixed(1)} ${(c[1] + Math.sin(th + s * phi) * r).toFixed(1)}`;
	return `M${at(a, ra, 1)}L${at(b, rb, 1)}A${rb} ${rb} 0 ${ra > rb ? 0 : 1} 0 ${at(b, rb, -1)}L${at(a, ra, -1)}A${ra} ${ra} 0 ${ra > rb ? 1 : 0} 0 ${at(a, ra, 1)}Z`;
}
