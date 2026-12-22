// The sound of a film as a picture, for anyone who can't hear it: most of the models that drive this can only look. Frames of the film
// on top; under them its spectrogram, its loudness, and what made each sound. And in words, what numbers can tell: how far loud is from
// quiet, whether a beat runs through it, and the mistakes that show (docs/research/sound.md has the films it is set against).
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { directionFor, ffmpeg, ffmpegLog, fft, mix, paletteOf, SR, withStage, type Gl } from '@mgs/engine';
import type { Cue, Format, Heard } from '@mgs/spec';
import { openProject, timelineOf } from './project.ts';

const W = 1920;
const ROWS = { frames: 136, spectrum: 420, level: 120, lane: 18 };
const LANES = ['strike', 'air', 'rub', 'glow', 'tone', 'hit', 'cue'] as const;
type Rgb = [number, number, number];
const TINT: Record<(typeof LANES)[number], Rgb> = { strike: [225, 230, 240], air: [120, 190, 255], rub: [230, 170, 200], glow: [215, 255, 58], tone: [255, 190, 120], hit: [255, 110, 100], cue: [190, 190, 190] };

export interface Hearing { out: string; lufs: number; /** loud against quiet, LU */ range: number; /** 0 no steady beat, towards 1 a machine's */ beat: number; shots: { id: string; from: number; to: number; level: number; sounds: string }[]; notes: string[] }

/** Audition the same master used by render, without encoding the picture. */
export async function soundtrack(path: string, o: { format?: Format; out: string; original?: boolean; designed?: boolean }) {
	const p = await openProject(path);
	const tl = await timelineOf(p, o.format ?? p.video.formats[0]);
	const music = o.original ? { ...p.video.music, design: false as const } : o.designed ? { ...p.video.music, design: p.video.music.design || {} } : p.video.music;
	const master = await mix(tl, music, p.sounds, p.track);
	mkdirSync(dirname(o.out), { recursive: true });
	copyFileSync(master.path, o.out);
	const dry = music.score === 'foley' || music.score === 'auto';
	const shots = tl.shots.map(s => ({
		id: s.id, from: s.start, to: s.end, room: dry ? null : paletteOf(tl, music, s),
		design: dry ? false as const : directionFor(tl, music, s) ?? false as const,
	}));
	const { events, unmatched, near, searches } = master.plan;
	const recordings = events.map(({ cue, key, take, own, treatment }) => ({
		treatment, motion: cue.recording?.motion,
		action: key, at: cue.t, duration: cue.recording?.duration, file: take?.file ?? own?.path, source: take ? 'library' : own?.receipt ? 'discovery' : own?.collection ? 'collection' : 'project', collection: own?.collection,
		syncMs: take ? take.sync * 1000 / SR : own?.syncMs, gain: cue.gain, distance: cue.recording?.distance ?? 0,
	}));
	return { out: o.out, lufs: master.lufs, peakDb: master.peakDb, score: music.score, shots, recordings, unmatched, near, searches, missingSounds: p.missingSounds };
}

export async function hear(path: string, o: { format?: Format; out: string; gl?: Gl }): Promise<Hearing> {
	const p = await openProject(path);
	const tl = await timelineOf(p, o.format ?? p.video.formats[0]);
	const m = await mix(tl, p.video.music, p.sounds, p.track);
	const raw = await ffmpeg(['-i', m.path, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-']);
	const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
	const total = tl.frames / tl.fps;
	const H = ROWS.frames + ROWS.spectrum + ROWS.level + LANES.length * ROWS.lane;
	const img = Buffer.alloc(W * H * 3, 18);
	const dot = (px: number, py: number, c: Rgb) => { if (px >= 0 && px < W && py >= 0 && py < H) { const i = (py * W + px) * 3; [img[i], img[i + 1], img[i + 2]] = c; } };
	const at = (t: number) => Math.round((t / total) * (W - 1));

	// ---- the picture over it: what is on screen when each stretch sounds
	const n = 8;
	const w = Math.round((ROWS.frames - 4) * (tl.frame.w / tl.frame.h));
	const cells = Math.min(Math.floor(W / (w + 3)), n * 2);
	await withStage(tl, p.assets, o.gl ?? 'gpu', async (s) => {
		for (let k = 0; k < cells; k++) {
			await s.seek(Math.min(total - 0.05, ((k + 0.5) / cells) * total));
			const rgb = await ffmpeg(['-f', 'image2pipe', '-i', '-', '-vf', `scale=${w}:${ROWS.frames - 4}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], [await s.shoot()]);
			const left = Math.round(((k + 0.5) / cells) * W - w / 2);
			for (let y = 0; y < ROWS.frames - 4; y++) rgb.copy(img, (y * W + left) * 3, y * w * 3, (y + 1) * w * 3);
		}
	});

	// ---- the spectrogram, low notes at the bottom, 28 Hz to 16 kHz
	const size = 4096;
	const f = fft(size);
	const power = Array.from({ length: W }, (_, i) => {
		const o0 = Math.round((i / W) * total * SR) - size / 2;
		const [re, im] = [new Float64Array(size), new Float64Array(size)];
		for (let k = 0; k < size; k++) re[k] = (x[o0 + k] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / size));
		f.run(re, im);
		return Float32Array.from({ length: size / 2 }, (_, k) => 10 * Math.log10(re[k] ** 2 + im[k] ** 2 + 1e-9));
	});
	const top = power.reduce((a, c) => Math.max(a, c.reduce((b, v) => Math.max(b, v), -99)), -99);
	for (let i = 0; i < W; i++) for (let y = 0; y < ROWS.spectrum; y++) {
		const hz = 16000 * (28 / 16000) ** (y / (ROWS.spectrum - 1));
		const v = Math.max(0, Math.min(1, (power[i][Math.round((hz * size) / SR)] - top + 74) / 74));
		dot(i, ROWS.frames + y, [Math.round(255 * v ** 0.8), Math.round(238 * v ** 1.15), Math.round(90 * v ** 2.2 + 18 * v)]);
	}

	// ---- how loud it is, 0 to -60 dB
	const step = Math.round(SR * 0.05);
	const levels = Float32Array.from({ length: Math.floor(x.length / step) }, (_, i) => { let e = 0; for (let k = i * step; k < (i + 1) * step; k++) e += x[k] ** 2; return 10 * Math.log10(e / step + 1e-9); });
	const loudest = [...levels].sort((a, b) => b - a)[Math.floor(levels.length * 0.02)];
	const mean = (from: number, to: number) => { const v = levels.slice(Math.max(0, Math.round(from * 20)), Math.max(1, Math.round(to * 20))); return 10 * Math.log10(v.reduce((a, d) => a + 10 ** (d / 10), 0) / Math.max(1, v.length) + 1e-9); };
	for (let i = 0, last = -1; i < W; i++) {
		const y = ROWS.frames + ROWS.spectrum + 4 + Math.round(Math.min(1, Math.max(0, (loudest - levels[Math.min(levels.length - 1, Math.floor((i / W) * levels.length))]) / 60)) * (ROWS.level - 8));
		for (let k = Math.min(last < 0 ? y : last, y); k <= Math.max(last < 0 ? y : last, y); k++) dot(i, k, [120, 190, 255]);
		last = y;
	}

	// ---- what made each sound
	const recordedOnly = p.video.music.score === 'foley' || p.video.music.score === 'auto';
	const generated = recordedOnly ? [] : tl.heard;
	const audibleCues = recordedOnly ? m.plan.events.map(e => e.cue) : tl.cues;
	const heard: { kind: (typeof LANES)[number]; what: string; from: number; to: number; gain: number }[] = [
		...generated.map((h: Heard) => ({ kind: h.kind, what: h.kind === 'strike' ? h.of : h.kind === 'hit' ? (h.lands === false ? 'promise' : 'big moment') : h.kind === 'rub' ? h.of : { air: 'air', glow: 'light', tone: 'tone' }[h.kind], from: h.at, to: h.at + ('speed' in h ? h.speed.length / h.rate : 'level' in h ? h.level.length / h.rate : 0), gain: 'force' in h ? h.force : 'weight' in h ? h.weight : 1 })),
		...(audibleCues as Cue[]).map((c) => ({ kind: 'cue' as const, what: c.recording?.action ?? c.kind, from: c.t, to: Math.min(total, c.t + (c.recording?.duration ?? 0)), gain: c.gain })),
	];
	for (const h of heard) {
		const y0 = ROWS.frames + ROWS.spectrum + ROWS.level + LANES.indexOf(h.kind) * ROWS.lane;
		const tall = h.to > h.from ? 5 : Math.round(3 + 5 * Math.min(1, h.gain));
		for (let i = at(h.from); i <= Math.max(at(h.from) + 1, at(h.to)); i++) for (let y = -tall; y <= tall; y++) if (h.to === h.from || Math.abs(y) === tall || i === at(h.from)) dot(i, y0 + ROWS.lane / 2 + y, TINT[h.kind]);
	}
	for (const s of tl.shots.slice(1)) for (let y = ROWS.frames; y < H; y++) if (y % 3) dot(at(s.start), y, [215, 255, 58]);
	mkdirSync(dirname(o.out), { recursive: true });
	await ffmpeg(['-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', '-frames:v', '1', o.out], [img]);

	// ---- in words
	const sum = ffmpegLog(['-i', m.path, '-af', 'ebur128', '-f', 'null', '-']);
	const range = Number(/LRA:\s+(-?[\d.]+)/.exec(sum.slice(sum.lastIndexOf('Summary:')))?.[1]);
	const beat = steadiness(power.map((c, i) => { let up = 0; for (let k = 3; k < 1400; k += 3) up += Math.max(0, c[k] - (power[i - 1]?.[k] ?? c[k])); return up; }), W / total);
	const shots = tl.shots.map((s) => {
		const own = heard.filter((h) => h.from >= s.start - 1e-6 && h.from < s.end);
		const count = new Map<string, number>();
		for (const h of own) count.set(h.what, (count.get(h.what) ?? 0) + 1);
		return { id: s.id, from: s.start, to: s.end, level: Math.round(mean(s.start, s.end) - loudest), sounds: [...count].map(([k, v]) => (v > 1 ? `${v} ${k}` : k)).join(', ') || 'nothing of its own' };
	});
	const notes: string[] = [];
	const picture = p.video.music.score === 'picture' && !p.track;
	const asked = tl.shots.flatMap((s) => (s.type === 'custom' ? [...s.music.hush ?? [], ...s.music.silence ?? []].map(([a, b]) => [s.start + a, s.start + b]) : []));
	for (let i = 0, from = -1; i <= levels.length; i++) {
		const quiet = i < levels.length && levels[i] < loudest - 50;
		if (quiet && from < 0) from = i;
		if (!quiet && from >= 0) { const [a, b] = [from / 20, i / 20]; if (b - a > 1.2 && b < total - 0.5 && !asked.some(([c, d]) => a >= c - 0.6 && a <= d)) notes.push(`silent from ${a.toFixed(1)} to ${b.toFixed(1)} s, and no scene asked for it`); from = -1; }
	}
	for (const h of generated) if (h.kind === 'hit' && h.lands !== false && h.at < total - 0.5) {
		const [before, after] = [mean(h.at - h.breath - 0.6, h.at - h.breath), mean(h.at, h.at + 0.4)];
		if (after < before + 2) notes.push(`the big moment at ${h.at.toFixed(2)} s lands only ${(after - before).toFixed(1)} dB over what leads to it: quiet the build, or give it a breath`);
	}
	if (picture && beat > 0.25 && !tl.shots.some((s) => s.type === 'custom' && s.music.beat)) notes.push('a steady beat runs through a score meant to follow the picture');
	if (picture && range < 7) notes.push(`loud and quiet are only ${range} LU apart; films scored to picture range over 8 to 13`);
	return { out: o.out, lufs: m.lufs, range, beat, shots, notes };
}

/** How regular the rises of the sound are, at the best tempo between 60 and 180 BPM: 0 not at all, 1 a metronome. */
function steadiness(rise: number[], rate: number): number {
	const slow = rise.map((_, i) => { const v = rise.slice(Math.max(0, i - 40), i + 41); return v.reduce((a, b) => a + b, 0) / v.length; });
	const d = rise.map((v, i) => v - slow[i]);
	const all = d.reduce((a, v) => a + v * v, 0) || 1;
	let best = 0;
	for (let lag = Math.ceil(rate / 3); lag <= Math.floor(rate); lag++) { let s = 0; for (let i = lag; i < d.length; i++) s += d[i] * d[i - lag]; best = Math.max(best, s / all); }
	return Math.round(best * 100) / 100;
}
