// Find one physical event in a longer field recording, or the steadiest
// uninterrupted interval for a sustained movement. All measurements are local.
import { ffmpeg } from '../env.ts';
import { filter, SR } from './dsp.ts';

export async function decode(bytes: Buffer) {
	const head = bytes.toString('latin1', 0, 4);
	const format = head === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WAVE' ? 'wav'
		: head === 'fLaC' ? 'flac' : head === 'OggS' ? 'ogg'
		: head.startsWith('ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) ? 'mp3' : null;
	if (!format) throw new Error('Unrecognised sound file');
	const pcm = await ffmpeg(['-protocol_whitelist', 'pipe', '-threads', '1', '-f', format, '-i', 'pipe:0',
		'-vn', '-sn', '-dn', '-t', '45', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], [bytes]);
	return new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength));
}

const step = SR / 200;
export function audition(samples: Float32Array, duration: number | undefined) {
	const loop = duration !== undefined && duration >= 0.45;
	if (samples.length < SR / 20 || !samples.every(Number.isFinite)) throw new Error('Empty or invalid sound');
	let clips = 0;
	for (const s of samples) if (Math.abs(s) >= 0.999) clips++;
	if (clips / samples.length > 0.012) throw new Error('Excessive clipping');
	const x = filter(samples, 'high', loop ? 42 : 75);
	const count = Math.floor(x.length / step);
	const env = Array.from({ length: count }, (_, i) => {
		let sum = 0;
		for (let j = i * step; j < (i + 1) * step; j++) sum += x[j] ** 2;
		return Math.sqrt(sum / step);
	});
	const peak = Math.max(...env);
	if (peak < 0.0004) throw new Error('Inaudible source');
	let first = 0, end = count, hit = 0;
	if (loop) {
		const span = Math.min(count, Math.ceil(Math.min(5, Math.max(1.2, duration)) * 200));
		if (span < 90) throw new Error('Recording too short to sustain');
		// Sliding geometric mean favours continuous movement over isolated peaks.
		const sums = [0];
		for (const a of env) sums.push(sums.at(-1)! + Math.log(Math.min(0.4, a / peak) + 0.0001));
		let best = -Infinity;
		for (let i = 0; i <= count - span; i++) {
			const value = (sums[i + span] - sums[i]) / span;
			if (value > best) { best = value; first = i; }
		}
		if (best < Math.log(0.004)) throw new Error('No continuous movement');
		end = first + span;
		hit = first;
	} else {
		const floor = [...env].sort((a, b) => a - b)[Math.floor(count * 0.25)];
		if (peak < 4 * floor) throw new Error('No distinct contact');
		const strong = env.indexOf(peak);
		const gate = Math.max(peak * 0.045, floor * 2.5);
		let start = strong, tail = strong;
		for (let i = strong - 1; i >= 0 && start - i < 14 && strong - i < 75; i--) if (env[i] > gate) start = i;
		for (let i = strong + 1; i < count && i - tail < 19 && i - strong < 185; i++) if (env[i] > gate) tail = i;
		hit = env.findIndex((a, i) => i >= start && a >= peak * 0.19);
		first = Math.max(0, start - 3, hit - 12);
		end = Math.min(count, tail + 10);
	}
	const y = x.slice(first * step, end * step);
	const front = Math.min(Math.floor(y.length / 4), loop ? 240 : 48);
	const back = Math.min(Math.floor(y.length / 4), loop ? 240 : 1440);
	let max = 0;
	for (let i = 0; i < y.length; i++) {
		y[i] *= Math.min(1, i / front, (y.length - 1 - i) / back);
		max = Math.max(max, Math.abs(y[i]));
	}
	if (!max) throw new Error('No usable audio');
	for (let i = 0; i < y.length; i++) y[i] *= 0.78 / max;
	return { y, startMs: first * 5, endMs: end * 5, syncMs: (hit - first) * 5, loop };
}
