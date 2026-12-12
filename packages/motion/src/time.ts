// Frame-pure timing helpers. Every value in the scene is a function of t (seconds), so any host can seek to any
// frame in any order and get the same pixels. Curves are the craft.md presets (E-1..E-6).

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export type Ease = (p: number) => number;

/** CSS-style cubic-bezier(x1, y1, x2, y2), solved by Newton with a bisection fallback. */
export function bezier(x1: number, y1: number, x2: number, y2: number): Ease {
	const c = (a: number, b: number, s: number) => ((1 - 3 * b + 3 * a) * s + (3 * b - 6 * a)) * s * s + 3 * a * s;
	const d = (a: number, b: number, s: number) => 3 * (1 - 3 * b + 3 * a) * s * s + 2 * (3 * b - 6 * a) * s + 3 * a;
	return (p) => {
		if (p <= 0) return 0;
		if (p >= 1) return 1;
		let s = p;
		for (let i = 0; i < 8; i++) {
			const slope = d(x1, x2, s);
			if (Math.abs(slope) < 1e-5) break;
			s -= (c(x1, x2, s) - p) / slope;
		}
		if (!(s >= 0 && s <= 1) || Math.abs(c(x1, x2, s) - p) > 1e-4) {
			let lo = 0;
			let hi = 1;
			for (let i = 0; i < 30; i++) {
				s = (lo + hi) / 2;
				if (c(x1, x2, s) < p) lo = s;
				else hi = s;
			}
		}
		return c(y1, y2, s);
	};
}

export const ease = {
	enter: bezier(0.05, 0.7, 0.1, 1),
	expo: bezier(0.16, 1, 0.3, 1),
	exit: bezier(0.3, 0, 0.8, 0.15),
	move: bezier(0.2, 0, 0, 1),
	camera: bezier(0.76, 0, 0.24, 1),
	pop: bezier(0.38, 1.21, 0.22, 1),
	/** one shot pushing the next: a soft start keeps the fastest frame slow enough to blur cleanly */
	push: bezier(0.42, 0, 0.1, 1),
	/** many things falling into one point */
	gather: bezier(0.5, 0, 0.8, 0.62),
	linear: (p: number) => clamp(p),
};

/** 0..1 progress of a move that starts at `at` and lasts `dur` seconds. */
export const prog = (t: number, at: number, dur: number, e: Ease = ease.enter) => e(clamp((t - at) / dur));

/** A pop that overshoots once, capped by tone (craft S-2): corporate 0%, SaaS about 4%, playful about 9%. */
export const pop = (tone: 'corporate' | 'saas' | 'playful'): Ease => {
	const zeta = { corporate: 1, saas: 0.72, playful: 0.61 }[tone];
	if (zeta === 1) return ease.expo;
	const w = 9.5; // settles by the end of the move
	const wd = w * Math.sqrt(1 - zeta * zeta);
	return (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-zeta * w * p) * (Math.cos(wd * p) + ((zeta * w) / wd) * Math.sin(wd * p)));
};
