// One room for a whole film. Sounds that share a space belong together; effects laid dry over a wet track never do. The room is
// made, not recorded: noise that dies at its own rate in every octave, after a few early reflections.
import { random, SR, type Stereo } from './dsp.ts';

/** In-place radix-2 FFT. */
export class FFT {
	n: number;
	private cos: Float64Array;
	private sin: Float64Array;
	private rev: Uint32Array;
	constructor(n: number) {
		this.n = n;
		this.cos = Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n));
		this.sin = Float64Array.from({ length: n / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / n));
		this.rev = new Uint32Array(n);
		const bits = Math.log2(n);
		for (let i = 0; i < n; i++) { let r = 0; for (let b = 0, v = i; b < bits; b++, v >>= 1) r = (r << 1) | (v & 1); this.rev[i] = r >>> 0; }
	}
	run(re: Float64Array, im: Float64Array, inverse = false): void {
		const { n, cos, sin, rev } = this;
		for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { const a = re[i]; const b = im[i]; re[i] = re[j]; im[i] = im[j]; re[j] = a; im[j] = b; } }
		for (let size = 2; size <= n; size <<= 1) {
			const half = size >> 1;
			const step = n / size;
			for (let s = 0; s < n; s += size) for (let k = 0, t = 0; k < half; k++, t += step) {
				const c = cos[t];
				const d = inverse ? sin[t] : -sin[t];
				const j = s + k + half;
				const x = re[j] * c - im[j] * d;
				const y = re[j] * d + im[j] * c;
				re[j] = re[s + k] - x;
				im[j] = im[s + k] - y;
				re[s + k] += x;
				im[s + k] += y;
			}
		}
		if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
	}
}
const plans = new Map<number, FFT>();
export const fft = (n: number) => { if (!plans.has(n)) plans.set(n, new FFT(n)); return plans.get(n)!; };

/** Each side of `x` through its own side of `h`. As long as `x`; `late` drops that many samples from the front (a filter's delay). */
export function convolve(x: Stereo, h: Stereo, late = 0): Stereo {
	const m = h.l.length;
	let n = 1 << 15;
	while (n < m * 2) n <<= 1;
	const f = fft(n);
	const spec = (c: Float32Array) => { const [re, im] = [new Float64Array(n), new Float64Array(n)]; re.set(c); f.run(re, im); return [re, im]; };
	const [[lr, li], [rr, ri]] = [spec(h.l), spec(h.r)];
	const hop = n - m + 1;
	const len = x.l.length;
	const out: Stereo = { l: new Float32Array(len), r: new Float32Array(len) };
	const [re, im, yr, yi] = Array.from({ length: 4 }, () => new Float64Array(n));
	for (let o = 0; o < len; o += hop) {
		re.fill(0); im.fill(0);
		let any = false;
		for (let i = 0; i < hop && o + i < len; i++) { re[i] = x.l[o + i]; im[i] = x.r[o + i]; any ||= re[i] !== 0 || im[i] !== 0; }
		if (!any) continue;
		f.run(re, im);
		for (let k = 0; k < n; k++) {
			// Both sides went through one transform, as the real and the imaginary part: take them apart, filter each, put them back.
			const j = (n - k) & (n - 1);
			const [ar, ai] = [(re[k] + re[j]) / 2, (im[k] - im[j]) / 2];
			const [br, bi] = [(im[k] + im[j]) / 2, (re[j] - re[k]) / 2];
			const [cr, ci] = [ar * lr[k] - ai * li[k], ar * li[k] + ai * lr[k]];
			const [dr, di] = [br * rr[k] - bi * ri[k], br * ri[k] + bi * rr[k]];
			yr[k] = cr - di;
			yi[k] = ci + dr;
		}
		f.run(yr, yi, true);
		for (let i = 0; i < n; i++) { const at = o + i - late; if (at >= len) break; if (at >= 0) { out.l[at] += yr[i]; out.r[at] += yi[i]; } }
	}
	return out;
}

const rooms = new Map<string, Stereo>();
/** The room's answer to one click. `seconds` is how long its middle takes to fade by 60 dB; lows linger, highs go first. */
export function room(seconds: number, seed = 5): Stereo {
	const key = `${seconds}|${seed}`;
	const known = rooms.get(key);
	if (known) return known;
	const octaves = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
	const last = [1.0, 1.05, 1.12, 1.12, 1.05, 1, 0.84, 0.62, 0.4, 0.24]; // how long each octave lasts against the middle
	const rnd = random(seed * 977 + 3);
	let n = 1 << 15;
	while (n < seconds * 1.25 * SR) n <<= 1;
	const f = fft(n);
	const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
	const side = () => {
		const [nr, ni] = [Float64Array.from({ length: n }, gauss), new Float64Array(n)];
		f.run(nr, ni);
		const y = new Float32Array(Math.min(n, Math.ceil(seconds * 1.25 * SR)));
		for (const [b, hz] of octaves.entries()) {
			const [re, im] = [new Float64Array(n), new Float64Array(n)];
			for (let k = 1; k < n; k++) {
				const at = Math.abs(Math.log2((Math.min(k, n - k) * SR) / n / hz));
				const g = at >= 1 ? 0 : Math.cos((at * Math.PI) / 2);
				re[k] = nr[k] * g;
				im[k] = ni[k] * g;
			}
			f.run(re, im, true);
			const rate = 6.91 / (seconds * last[b]);
			// Echoes get dense only after a moment, and big spaces open slowly.
			for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] += re[i] * Math.exp(-rate * t) * (1 - Math.exp(-t / 0.014)); }
		}
		// A few early reflections: the walls.
		const loud = Math.sqrt(y.reduce((a, v) => a + v * v, 0));
		for (let k = 0; k < 11; k++) {
			const t = 0.007 + 0.06 * ((k + rnd()) / 11) ** 1.2;
			const g = (0.13 * loud * (rnd() < 0.5 ? -1 : 1)) / (1 + k * 0.35);
			const at = Math.round(t * SR);
			for (let i = 0; i < 24; i++) y[at + i] += g * Math.exp(-i / 5); // off a wall, not a mirror
		}
		const all = Math.sqrt(y.reduce((a, v) => a + v * v, 0));
		for (let i = 0; i < y.length; i++) y[i] /= all;
		return y;
	};
	const pre = Math.round(0.016 * SR);
	const late = (y: Float32Array) => { const z = new Float32Array(y.length + pre); z.set(y, pre); return z; };
	const ir: Stereo = { l: late(side()), r: late(side()) };
	rooms.set(key, ir);
	return ir;
}

/** Level of each octave band against the whole, in dB (31.5 Hz to 16 kHz). */
export function octaveLevels(x: Stereo): number[] {
	const n = 1 << 14;
	const f = fft(n);
	const sum = new Float64Array(10);
	let total = 0;
	for (let o = 0; o + n < x.l.length; o += n) {
		const [re, im] = [new Float64Array(n), new Float64Array(n)];
		for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); re[i] = x.l[o + i] * w; im[i] = x.r[o + i] * w; }
		f.run(re, im);
		for (let k = 1; k < n / 2; k++) {
			const e = re[k] ** 2 + im[k] ** 2 + re[n - k] ** 2 + im[n - k] ** 2;
			total += e;
			const b = Math.round(Math.log2((k * SR) / n / 31.5));
			if (b >= 0 && b < 10) sum[b] += e;
		}
	}
	return [...sum].map((v) => 10 * Math.log10(v / (total || 1) + 1e-12));
}

/** Bends the tone of a mix towards `want` (dB an octave band), by at most `most` dB anywhere: a mastering engineer's broad strokes. */
export function balance(x: Stereo, want: number[], most = 4): Stereo {
	const have = octaveLevels(x);
	const diff = want.map((w, i) => w - have[i]);
	const mid = diff.slice(2, 8).reduce((a, v) => a + v, 0) / 6; // only the shape counts, not the level
	const raw = diff.map((d) => Math.max(-most, Math.min(most, d - mid)));
	const gain = raw.map((_, i) => (raw[Math.max(0, i - 1)] + 2 * raw[i] + raw[Math.min(9, i + 1)]) / 4);
	const n = 4096;
	const f = fft(n);
	const [re, im] = [new Float64Array(n), new Float64Array(n)];
	for (let k = 0; k <= n / 2; k++) {
		const p = Math.max(0, Math.min(9, Math.log2(Math.max(20, (k * SR) / n) / 31.5)));
		const i = Math.min(8, Math.floor(p));
		const g = 10 ** ((gain[i] + (gain[i + 1] - gain[i]) * (p - i)) / 20);
		const turn = -Math.PI * k; // centred in the window
		re[k] = g * Math.cos(turn);
		if (k && k < n / 2) re[n - k] = re[k];
	}
	f.run(re, im, true);
	const h = Float32Array.from({ length: n }, (_, i) => re[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)));
	return convolve(x, { l: h, r: h }, n / 2);
}
