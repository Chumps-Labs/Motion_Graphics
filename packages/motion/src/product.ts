import { clamp } from './time.ts';

/** Analytic motor response. Target units per second determine the angle units.
 * Add one result per speed change. Blur, stills and sound can all seek independently. */
export function spinUp(elapsed: number, target: number, tau: number) {
	if (!(tau > 0)) throw new RangeError('spinUp needs a positive time constant in seconds');
	const t = Math.max(0, elapsed);
	const ratio = -Math.expm1(-t / tau);
	return { angle: target * (t - tau * ratio), speed: target * ratio, ratio };
}

/** One step of a sprung mechanical selector. Add steps. Use seconds relative to contact. */
export function dialStep(elapsed: number, travel: number, step: number, overtravel = step * .028, settle = .116) {
	if (!(travel > 0 && settle > 0)) throw new RangeError('dialStep needs positive travel and settling times');
	const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
	return step * smooth(1 + elapsed / travel)
		+ overtravel * smooth(1 + elapsed / Math.min(.07, travel)) * (1 - smooth(elapsed / settle));
}
