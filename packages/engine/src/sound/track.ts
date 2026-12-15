// A recorded music track as the bed, instead of our own music. It is stretched to the video's tempo (pitch kept), its bars are
// lined up with the video's, and it follows the same plan as our music: quieter where a shot asks for less, silent where a
// scene asks for a pause, and fading under the ending.
import type { Timeline } from '@mgs/spec';
import { ffmpeg } from '../env.ts';
import { SR, type Stereo } from './dsp.ts';
import type { Score } from './music.ts';

export interface Track {
	path: string;
	/** the track's own tempo */
	bpm: number;
	/** second of the track's first downbeat */
	downbeat: number;
	/** MIDI note of its key's root, so our effects are in tune with it */
	root: number;
	/** bars of the track to skip before the video starts */
	skip?: number;
}

const LEVEL = [0.42, 0.6, 0.82, 1, 1]; // by energy

/** How far FFmpeg's tempo stretch moves sound earlier, in seconds of the result. Measured with one click, once per ratio. */
const shifts = new Map<number, Promise<number>>();
function shiftOf(ratio: number): Promise<number> {
	if (!shifts.has(ratio)) shifts.set(ratio, (async () => {
		const raw = await ffmpeg(['-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.5,0.505),0.9,0)':d=1.5:s=48000", '-af', `atempo=${ratio}`, '-f', 'f32le', '-ac', '1', '-']);
		const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
		const at = x.findIndex((v) => Math.abs(v) > 0.3);
		return at < 0 ? 0 : 0.5 / ratio - at / SR;
	})());
	return shifts.get(ratio)!;
}

export async function trackBed(tl: Timeline, t: Track): Promise<Score> {
	const ratio = tl.bpm / t.bpm;
	const stretch = Math.abs(ratio - 1) > 1e-3;
	const raw = await ffmpeg(['-i', t.path, '-af', stretch ? `atempo=${ratio}` : 'anull', '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-']);
	const all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
	const n = all.length / 2;
	const bar = (4 * 60) / tl.bpm;
	const start = t.downbeat / ratio - (stretch ? await shiftOf(ratio) : 0) + (t.skip ?? 0) * bar;
	const total = tl.frames / tl.fps;
	// Whole bars of the track after the start; a short track repeats them, crossfading over 30 ms at each seam.
	const bars = Math.floor((n / SR - start) / bar);
	if (bars < 2) throw new Error(`${t.path}: under two bars of music after the downbeat`);
	const loop = Math.round(bars * bar * SR);
	const from = Math.round(start * SR);
	const fade = Math.round(0.03 * SR);
	const music: Stereo = { l: new Float32Array(Math.ceil((total + 0.5) * SR)), r: new Float32Array(Math.ceil((total + 0.5) * SR)) };
	for (let i = 0; i < music.l.length; i++) {
		const k = i % loop;
		const at = from + k;
		let [l, r] = [all[at * 2] ?? 0, all[at * 2 + 1] ?? 0];
		if (i >= loop && k < fade) { const w = k / fade; const b = from + loop + k; l = l * w + (all[b * 2] ?? 0) * (1 - w); r = r * w + (all[b * 2 + 1] ?? 0) * (1 - w); }
		music.l[i] = l;
		music.r[i] = r;
	}
	// The plan: energy, pauses and the end, as our own music would follow it.
	const card = tl.shots.findLast((s) => s.type === 'end-card');
	const finals = tl.shots.flatMap((s) => (s.type === 'custom' && s.music.final !== undefined ? [s.start + s.music.final] : []));
	const end = finals.at(-1) ?? (card ? card.start + card.logoAt : total);
	const energy = (time: number) => {
		const shot = tl.shots.findLast((s) => time >= s.start - 1e-6) ?? tl.shots[0];
		if (shot.type === 'custom') return shot.music.energy?.findLast(([at]) => time >= shot.start + at - 1e-6)?.[1] ?? 3;
		return { statement: 1, ui: 3, 'ui-layers': 4, metric: 2, clip: 3, code: 2, device: 3, prop: 2, 'end-card': 2 }[shot.type];
	};
	const hush = tl.shots.flatMap((s) => (s.type === 'custom' ? (s.music.hush ?? []).map(([a, b]) => [s.start + a, s.start + b]) : []));
	let g = LEVEL[energy(0)];
	const smooth = Math.exp(-1 / (0.08 * SR));
	for (let i = 0; i < music.l.length; i++) {
		const time = i / SR;
		const target = LEVEL[Math.max(0, Math.min(4, Math.round(energy(time))))] * (time > end ? Math.max(0, 1 - (time - end) / Math.max(0.8, total - end)) ** 1.5 : 1);
		g = target + (g - target) * smooth;
		// Pauses cut hard, with a 12 ms ramp, and come back with the beat.
		const quiet = hush.reduce((q, [a, b]) => Math.min(q, Math.min(1, Math.max(0, (a - time) / 0.012, (time - b) / 0.003))), 1);
		music.l[i] *= g * quiet;
		music.r[i] *= g * quiet;
	}
	return { key: t.root, rootAt: () => t.root, music };
}
