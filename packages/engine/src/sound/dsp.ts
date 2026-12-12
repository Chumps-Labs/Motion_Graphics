// Small audio toolkit: 48 kHz stereo float buffers, oscillators, filters, reverb and WAV files. Same input, same samples.
import { readFileSync, writeFileSync } from 'node:fs';

export const SR = 48000;
export interface Stereo { l: Float32Array; r: Float32Array }
export const silence = (seconds: number): Stereo => ({ l: new Float32Array(Math.ceil(seconds * SR)), r: new Float32Array(Math.ceil(seconds * SR)) });
export const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

export function random(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Adds `src` into `dst` from `at` seconds. `pan` -1..1, equal power. `at` may be negative: the start is cut off. */
export function add(dst: Stereo, src: Stereo | Float32Array, at: number, gain = 1, pan = 0): void {
	const [sl, sr] = src instanceof Float32Array ? [src, src] : [src.l, src.r];
	const o = Math.round(at * SR);
	const a = ((pan + 1) * Math.PI) / 4;
	const [gl, gr] = [Math.cos(a) * Math.SQRT2 * gain, Math.sin(a) * Math.SQRT2 * gain];
	for (let i = Math.max(0, -o); i < sl.length && i + o < dst.l.length; i++) {
		dst.l[i + o] += sl[i] * gl;
		dst.r[i + o] += sr[i] * gr;
	}
}

/** State-variable filter (Simper), with a cutoff that can move. Returns a new buffer. */
export function filter(x: Float32Array, type: 'low' | 'high' | 'band', cutoff: number | ((sec: number) => number), q = 0.707): Float32Array {
	const y = new Float32Array(x.length);
	let [s1, s2] = [0, 0];
	let [a1, a2, a3, k] = [0, 0, 0, 1 / q];
	const set = (hz: number) => {
		const g = Math.tan((Math.PI * Math.min(20000, Math.max(20, hz))) / SR);
		k = 1 / q;
		a1 = 1 / (1 + g * (g + k));
		a2 = g * a1;
		a3 = g * a2;
	};
	if (typeof cutoff === 'number') set(cutoff);
	for (let i = 0; i < x.length; i++) {
		if (typeof cutoff !== 'number' && i % 16 === 0) set(cutoff(i / SR));
		const v3 = x[i] - s2;
		const v1 = a1 * s1 + a2 * v3;
		const v2 = s2 + a2 * s1 + a3 * v3;
		s1 = 2 * v1 - s1;
		s2 = 2 * v2 - s2;
		y[i] = type === 'low' ? v2 : type === 'band' ? v1 * k : x[i] - k * v1 - v2;
	}
	return y;
}
export const filterStereo = (x: Stereo, type: 'low' | 'high' | 'band', cutoff: number | ((sec: number) => number), q?: number): Stereo => ({ l: filter(x.l, type, cutoff, q), r: filter(x.r, type, cutoff, q) });

/** One sawtooth sample without harsh aliasing (PolyBLEP). `ph` 0..1, `dt` phase step. */
export function saw(ph: number, dt: number): number {
	let v = 2 * ph - 1;
	if (ph < dt) { const t = ph / dt; v -= t + t - t * t - 1; }
	else if (ph > 1 - dt) { const t = (ph - 1) / dt; v -= t * t + t + t + 1; }
	return v;
}

export const noise = (seconds: number, rnd: () => number) => Float32Array.from({ length: Math.ceil(seconds * SR) }, () => rnd() * 2 - 1);

/** Multiplies by an envelope given in seconds. */
export function shape(x: Float32Array, env: (sec: number) => number): Float32Array {
	for (let i = 0; i < x.length; i++) x[i] *= env(i / SR);
	return x;
}
/** Attack, then exponential decay. */
export const hit = (attack: number, decay: number) => (t: number) => (t < attack ? t / attack : Math.exp(-(t - attack) / decay));

/** A room: eight delay lines that feed each other (a feedback delay network), with the highs fading faster. Returns only the wet signal. */
export function reverb(x: Stereo, seconds: number, damp = 5200): Stereo {
	const len = [1557, 1777, 1973, 2161, 2383, 2617, 2833, 3067];
	const lines = len.map((n) => new Float32Array(n));
	const lp = new Float32Array(8);
	const gain = len.map((n) => 10 ** ((-3 * n) / SR / seconds));
	const a = 1 - Math.exp((-2 * Math.PI * damp) / SR);
	const pre = Math.round(0.012 * SR);
	const out: Stereo = { l: new Float32Array(x.l.length), r: new Float32Array(x.r.length) };
	const v = new Float32Array(8);
	for (let i = 0; i < x.l.length; i++) {
		let sum = 0;
		for (let j = 0; j < 8; j++) {
			lp[j] += a * (lines[j][i % len[j]] - lp[j]);
			v[j] = lp[j] * gain[j];
			sum += v[j];
		}
		const [il, ir] = i >= pre ? [x.l[i - pre], x.r[i - pre]] : [0, 0];
		for (let j = 0; j < 8; j++) lines[j][i % len[j]] = v[j] - sum / 4 + (j % 2 ? ir : il);
		out.l[i] = (v[0] + v[2] - v[4] + v[6]) * 0.35;
		out.r[i] = (v[1] - v[3] + v[5] + v[7]) * 0.35;
	}
	return out;
}

/** Echoes that bounce from side to side, losing highs each time. */
export function pingPong(x: Stereo, time: number, feedback: number): Stereo {
	const n = Math.round(time * SR);
	const out: Stereo = { l: new Float32Array(x.l.length), r: new Float32Array(x.r.length) };
	let [fl, fr] = [0, 0];
	for (let i = n; i < x.l.length; i++) {
		fl += 0.35 * (out.r[i - n] * feedback - fl);
		fr += 0.35 * (out.l[i - n] * feedback + (x.l[i - n] + x.r[i - n]) * 0.5 - fr);
		out.l[i] = fl;
		out.r[i] = fr;
	}
	return out;
}

/** Catches peaks before they reach `ceiling`, looking 3 ms ahead. */
export function limit(x: Stereo, ceiling: number): void {
	const look = Math.round(0.003 * SR);
	const n = x.l.length;
	const release = Math.exp(-1 / (0.08 * SR));
	const need = new Float32Array(n);
	for (let i = 0; i < n; i++) need[i] = Math.min(1, ceiling / Math.max(ceiling, Math.abs(x.l[i]), Math.abs(x.r[i])));
	let g = 1;
	const deque: number[] = [];
	let head = 0;
	for (let i = 0; i < n; i++) {
		const j = Math.min(n - 1, i + look);
		while (deque.length > head && need[deque[deque.length - 1]] >= need[j]) deque.pop();
		deque.push(j);
		while (deque[head] < i) head++;
		const target = need[deque[head]];
		g = target < g ? g + (target - g) * 0.06 : 1 - (1 - g) * release;
		g = Math.min(g, need[i]); // never over, even if the ramp was too slow
		x.l[i] *= g;
		x.r[i] *= g;
	}
}

export const peakOf = (x: Stereo) => { let p = 0; for (let i = 0; i < x.l.length; i++) p = Math.max(p, Math.abs(x.l[i]), Math.abs(x.r[i])); return p; };

export function writeWav(path: string, x: Stereo): void {
	const n = x.l.length;
	const b = Buffer.alloc(44 + n * 6);
	b.write('RIFF', 0);
	b.writeUInt32LE(36 + n * 6, 4);
	b.write('WAVEfmt ', 8);
	b.writeUInt32LE(16, 16);
	b.writeUInt16LE(1, 20);
	b.writeUInt16LE(2, 22);
	b.writeUInt32LE(SR, 24);
	b.writeUInt32LE(SR * 6, 28);
	b.writeUInt16LE(6, 32);
	b.writeUInt16LE(24, 34);
	b.write('data', 36);
	b.writeUInt32LE(n * 6, 40);
	const q = (v: number) => Math.round(Math.min(1, Math.max(-1, v)) * 8388607);
	for (let i = 0; i < n; i++) {
		b.writeIntLE(q(x.l[i]), 44 + i * 6, 3);
		b.writeIntLE(q(x.r[i]), 47 + i * 6, 3);
	}
	writeFileSync(path, b);
}

/** Reads 16-bit PCM WAV files, the only kind in our library, and converts them to 48 kHz. */
export function readWav(path: string): Stereo {
	const b = readFileSync(path);
	let [pos, ch, rate, bits] = [12, 0, 0, 0];
	while (pos < b.length) {
		const id = b.toString('latin1', pos, pos + 4);
		const size = b.readUInt32LE(pos + 4);
		if (id === 'fmt ') [ch, rate, bits] = [b.readUInt16LE(pos + 10), b.readUInt32LE(pos + 12), b.readUInt16LE(pos + 22)];
		if (id === 'data') {
			if (bits !== 16) throw new Error(`${path}: only 16-bit WAV files are supported`);
			const n = Math.floor(size / 2 / ch);
			const at = (i: number, c: number) => (i < n ? b.readInt16LE(pos + 8 + (i * ch + Math.min(c, ch - 1)) * 2) / 32768 : 0);
			const m = Math.floor((n * SR) / rate);
			const read = (c: number) => Float32Array.from({ length: m }, (_, i) => { const p = (i * rate) / SR; const k = Math.floor(p); return at(k, c) + (at(k + 1, c) - at(k, c)) * (p - k); });
			return { l: read(0), r: read(1) };
		}
		pos += 8 + size + (size % 2);
	}
	throw new Error(`${path}: no audio data`);
}
