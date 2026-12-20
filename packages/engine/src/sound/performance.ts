// Motion controls a continuous read head. Keep the actual impact locked to
// picture, even when the motor later coasts, stops and accelerates again.
import { filter, SR, type Stereo } from './dsp.ts';
import type { Treatment } from './actions.ts';

export function valueAt(points: number[] | undefined, u: number) {
	if (!points) return 1;
	const p = Math.min(1, Math.max(0, u)) * (points.length - 1);
	const i = Math.floor(p);
	return points[i] + ((points[i + 1] ?? points[i]) - points[i]) * (p - i);
}

export function perform(x: Stereo, sync: number, motion: number[] | undefined, d: Treatment) {
	const db = (n: number) => 10 ** (n / 20);
	const { profile, edgeDb, energy } = d;
	const drive = profile === 'drive';
	const click = profile === 'click';
	const texture = profile === 'texture';
	const speed = (i: number) => valueAt(motion, (i - sync) / Math.max(1, x.l.length - sync - 1));
	const edge = db(edgeDb) - 1;
	// Tame individual spikes in a rubbing or writing take. Use the same
	// envelope in both channels and leave short mechanical impacts alone.
	const pressure = texture ? new Float32Array(x.l.length) : undefined;
	if (pressure) {
		let peak = 0, floor = 0;
		for (let i = 0; i < pressure.length; i++) {
			const a = Math.max(Math.abs(x.l[i]), Math.abs(x.r[i]));
			peak = Math.max(a, peak * 0.9988);
			floor += (a - floor) * 0.00072;
			pressure[i] = Math.max(0.55, Math.min(1, (0.25 + 3.5 * floor) / Math.max(0.001, peak)));
		}
	}
	const read = (input: Float32Array) => {
		const top = filter(input, 'high', click ? 2900 : 1750);
		const body = drive ? filter(input, 'band', 760, 0.65) : undefined;
		for (let i = 0; i < input.length; i++) {
			const t = Math.max(0, i - sync) / SR;
			const u = speed(i);
			let v = input[i] + edge * top[i];
			// Sharpen the contact without lifting the whole tail.
			if (click) v *= (0.57 + 0.43 * energy) + 0.55 * Math.exp(-t / 0.008);
			// Parallel soft saturation brings out the uneven whir as load rises.
			// Keep the low fundamental and back the harmonics off on coast-down.
			if (pressure) v *= pressure[i];
			if (body) v = v * 0.96 + 0.23 * u * energy * Math.tanh(body[i] * 3.2);
			input[i] = v * (motion ? u ** (drive ? 0.72 : 0.55) : 1);
		}
		if (texture) return filter(input, 'low', t => 2500 + (4900 + energy * 4900) * speed(t * SR));
		return motion && (drive || profile === 'flow') ? filter(input, 'low', t => 900 + 14200 * speed(t * SR) ** 1.5) : input;
	};
	return { l: read(x.l), r: read(x.r) };
}
