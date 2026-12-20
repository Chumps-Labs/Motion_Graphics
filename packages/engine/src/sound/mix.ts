// Cues -> effects, effects + music -> one mastered WAV. Each effect's loudest moment lands on its cue (craft B-5).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Cue, CueKind, Timeline, Video } from '@mgs/spec';
import { CACHE, ffmpeg, ffmpegLog, sha } from '../env.ts';
import { add, filter, hit, limit, midi, noise, random, readWav, reverb, shape, silence, SR, writeWav, type Stereo } from './dsp.ts';
import { bell, compose } from './music.ts';
import { directionFor, shotAt } from './design.ts';
import { dub, sourceBytes } from './production.ts';
import { prepareSound } from './discovery.ts';
import { fromCue, overBeat, scoreToPicture, paletteOf } from './picture.ts';
import { envelope, loadRecording, pitched, type Recording, type SoundFile } from './recordings.ts';
import { trackBed, type Track } from './track.ts';

const DIR = join(import.meta.dirname, '../../assets/sfx');
const SAMPLES = (JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8')) as { file: string; kind: CueKind }[]);

interface Sound { x: Stereo; /** seconds from the start to the moment that must land on the cue */ peak: number }

/** Level of each kind against the music, before the cue's own gain. */
const LEVEL: Record<CueKind, number> = { whoosh: 0.34, swish: 0.2, click: 0.6, pop: 0.42, tick: 0.28, riser: 0.3, impact: 0.5, chime: 0.3, confirm: 0.32, bloom: 0.26, note: 0.24, alert: 0.2, drop: 0.24 };

const mono = (x: Float32Array): Stereo => ({ l: x, r: x });

/** Air moving past: noise through a band that sweeps up and down, loudest at `peak`. */
function air(seconds: number, peak: number, top: number, rnd: () => number): Stereo {
	const side = () => {
		const env = (t: number) => (t < peak ? (t / peak) ** 2.2 : Math.max(0, 1 - (t - peak) / (seconds - peak)) ** 1.8);
		return shape(filter(filter(noise(seconds, rnd), 'band', (t) => 350 + top * env(t) ** 0.7, 0.75), 'high', 260), env);
	};
	return { l: side(), r: side() };
}

function wet(x: Stereo, tail: number, amount: number): Stereo {
	const long = silence(x.l.length / SR + tail);
	add(long, x, 0);
	add(long, reverb(long, tail), 0, amount);
	return long;
}

/** One effect, in the key of the chord that is sounding. `own` are the project's recordings. */
export function effect(kind: CueKind, n: number, root: number, rnd: () => number, step = 0, own: Recording[] = []): Sound {
	const takes = own.filter((r) => r.kind === kind);
	if (takes.length) {
		// As loud as the effect it replaces, and never exactly the same twice.
		const r = takes[n % takes.length];
		const by = kind === 'drop' ? 2 ** (-(step * 3) / 12) : 1 + (rnd() - 0.5) * 0.05;
		const gain = (Math.max(...envelope(effect(kind, n, root, random(1), step).x)) / r.level) * r.gain;
		const x = pitched(r.x, by);
		for (const c of [x.l, x.r]) for (let i = 0; i < c.length; i++) c[i] *= gain;
		return { x, peak: r.hit / by };
	}
	const files = SAMPLES.filter((s) => s.kind === kind);
	if (files.length) {
		const x = readWav(join(DIR, files[n % files.length].file));
		let at = 0;
		for (let i = 0; i < x.l.length; i++) if (Math.abs(x.l[i]) > Math.abs(x.l[at])) at = i;
		return { x, peak: at / SR };
	}
	switch (kind) {
		case 'whoosh': return { x: air(0.75, 0.3, 3600, rnd), peak: 0.3 };
		case 'swish': return { x: air(0.32, 0.13, 5200, rnd), peak: 0.13 };
		case 'riser': {
			const len = 1.9;
			const env = (t: number) => (t / len) ** 2.4;
			const hiss = () => shape(filter(noise(len, rnd), 'band', (t) => 500 + 7000 * (t / len) ** 2, 1.1), env);
			const x: Stereo = { l: hiss(), r: hiss() };
			// A tone climbing one octave into the next chord.
			let ph = 0;
			for (let i = 0; i < x.l.length; i++) {
				const t = i / SR;
				ph += midi(root + 12 + 12 * (t / len) ** 2) / SR;
				const s = Math.sin(2 * Math.PI * ph) * 0.16 * env(t);
				x.l[i] += s;
				x.r[i] += s;
			}
			return { x, peak: len }; // stops dead on the reveal
		}
		case 'impact': {
			const low = new Float32Array(0.9 * SR);
			const base = midi(root - 12) < 45 ? midi(root) : midi(root - 12);
			let ph = 0;
			for (let i = 0; i < low.length; i++) {
				const t = i / SR;
				ph += (base + 70 * Math.exp(-t / 0.03)) / SR;
				low[i] = Math.tanh(1.8 * Math.sin(2 * Math.PI * ph)) * Math.min(1, t / 0.002) * Math.exp(-t / 0.24);
			}
			const crack = shape(filter(noise(0.4, rnd), 'low', (t) => 400 + 5200 * Math.exp(-t / 0.03)), hit(0.001, 0.045));
			const x = silence(0.9);
			add(x, low, 0, 0.9);
			add(x, crack, 0, 0.5);
			return { x: wet(x, 1.1, 0.16), peak: 0.006 };
		}
		case 'chime': {
			const x = silence(2.2);
			[0, 7, 12, 16].forEach((k, i) => add(x, bell(midi(root + 24 + k), 0.42), i * 0.055, 0.42 - i * 0.05, i % 2 ? 0.4 : -0.4));
			return { x: wet(x, 1.4, 0.35), peak: 0.06 };
		}
		case 'confirm': {
			const x = silence(0.9);
			add(x, bell(midi(root + 24 + 7), 0.13), 0, 0.5, -0.15);
			add(x, bell(midi(root + 24 + 12), 0.2), 0.085, 0.6, 0.15);
			return { x: wet(x, 0.8, 0.22), peak: 0.088 };
		}
		case 'note': { // one bell per change, climbing a major pentatonic scale in the music's key
			const scale = [0, 2, 4, 7, 9];
			const x = silence(0.8);
			add(x, bell(midi(root + 12 + scale[step % 5] + 12 * Math.min(2, Math.floor(step / 5))), 0.16), 0, 0.8);
			return { x: wet(x, 0.7, 0.18), peak: 0.004 };
		}
		case 'alert': { // a phone on a bedside table: two buzzes of a small motor, with a thin tone on top
			const x = new Float32Array(0.42 * SR);
			let [ph, hi] = [0, 0];
			for (let i = 0; i < x.length; i++) {
				const t = i / SR;
				ph += 152 / SR;
				hi += midi(root + 36) / SR;
				const on = t < 0.15 ? Math.min(1, t / 0.006, (0.15 - t) / 0.012) : t > 0.21 ? Math.min(1, (t - 0.21) / 0.006, (0.4 - t) / 0.02) : 0;
				x[i] = Math.max(0, on) * (Math.tanh(3 * Math.sin(2 * Math.PI * ph)) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 31 * t)) * 0.6 + 0.28 * Math.sin(2 * Math.PI * hi));
			}
			return { x: wet(mono(filter(x, 'low', 4200)), 0.4, 0.12), peak: 0.01 };
		}
		case 'drop': { // something small tips over and falls: a note that slides down and lands
			const from = midi(root + 24 - [0, 2, 5, 7][step % 4]);
			const x = new Float32Array(0.5 * SR);
			let ph = 0;
			for (let i = 0; i < x.length; i++) {
				const t = i / SR;
				ph += (from * 2 ** (-1.6 * Math.min(1, t / 0.34) ** 1.7)) / SR;
				x[i] = (Math.sin(2 * Math.PI * ph) + 0.25 * Math.sin(6 * Math.PI * ph)) * Math.min(1, t / 0.003) * Math.exp(-t / 0.15);
			}
			return { x: wet(mono(x), 0.5, 0.15), peak: 0.004 };
		}
		default: { // bloom: a soft chord that opens
			const x = silence(1.3);
			[0, 7, 12].forEach((k, i) => add(x, shape(filter(mono(bell(midi(root + 12 + k), 0.5)).l, 'low', 1800), (t) => Math.min(1, t / 0.09)), 0, 0.5, (i - 1) * 0.5));
			return { x: wet(x, 1.2, 0.4), peak: 0.1 };
		}
	}
}

/** How a video's sound is encoded. */
export const AAC = ['-c:a', 'aac', '-b:a', '320k', '-ar', '48000'];

export interface MixResult { path: string; lufs: number; peakDb: number; plan: Awaited<ReturnType<typeof prepareSound>> }

/** Leave extra headroom for a sparse recording of a mechanical action. */
export const aimFor = (music: Video['music'], track?: unknown) => music.score === 'foley' || music.score === 'auto' ? -20 : music.score === 'picture' && !track ? -16 : -14;

/** Music and effects for one timeline. Measure the WAV and AAC output, cache by content. */
export async function mix(tl: Timeline, music: Video['music'], sounds: SoundFile[] = [], track?: Track): Promise<MixResult> {
	const prepared = await prepareSound(tl, music, sounds, !!(track || music.track));
	const { cues, events } = prepared;
	const code = ['dsp', 'music', 'mix', 'recordings', 'track', 'picture', 'voices', 'space', 'design', 'foley', 'production', 'actions', 'performance'].map((f) => readFileSync(join(import.meta.dirname, `${f}.ts`)));
	code.push(...sourceBytes(events));
	const selected = music.score === 'auto' ? [...new Set(events.flatMap(e => e.own ? [e.own] : []))] : sounds;
	const plan = music.score === 'auto' ? events.map(e => [e.key, e.take?.file, e.own && selected.indexOf(e.own), e.cue, e.treatment]) : undefined;
	const id = sha(...code, ...selected.map((s) => readFileSync(s.path)), ...(track ? [readFileSync(track.path)] : []), JSON.stringify([track && { ...track, path: undefined }, selected.map(({ path: _, ...s }) => s), plan, tl.cues, tl.heard, tl.frames, tl.fps, tl.bpm, music, paletteOf(tl, music), tl.shots.map((s) => [s.type, s.start, s.end, paletteOf(tl, music, s), directionFor(tl, music, s), s.type === 'end-card' ? s.logoAt : s.type === 'custom' ? s.music : 0])]));
	const dir = join(CACHE, 'audio');
	const path = join(dir, `${id}.wav`);
	if (!existsSync(path)) {
		mkdirSync(dir, { recursive: true });
		const total = tl.frames / tl.fps;
		const aim = aimFor(music, track);
		const base = { ...tl, cues };
		const out = music.score === 'foley' || music.score === 'auto' ? silence(total)
			: aim === -16 ? scoreToPicture(base, music).out
			: await overTrack(base, music, total, sounds.filter(s => !s.action), track);
		await dub(out, events, tl, music);
		limit(out, 0.89);
		// Different requests for the same mix may be in flight in one studio process.
		const work = mkdtempSync(join(dir, 'mix-'));
		try {
			const raw = join(work, 'input.wav');
			const part = join(work, 'master.wav');
			const probe = join(work, 'encoded.m4a');
			writeWav(raw, out);
			// One gain for the whole piece, with lookahead only where the peaks need it.
			const m = loudness(raw);
			// A video with only a small click or distant ambience should stay
			// quiet. Never turn a silent or background-only project into a loud bed.
			const foreground = events.some(e => e.treatment?.role === 'hero' && e.cue.gain > 0 &&
				(!e.cue.recording?.motion || e.cue.recording.motion.some(v => v > 0)));
			const maxGain = music.score !== 'auto' ? Infinity : foreground ? 18 : 5;
			let gain = Math.min(maxGain, aim - m.lufs);
			let ceiling = -1.6;
			for (let tries = 0; tries < 8; tries++) {
				const loud = gain > ceiling - m.peakDb;
				const limiter = loud ? `,alimiter=limit=${10 ** (ceiling / 20)}:attack=3:release=60:level=disabled:latency=1` : '';
				await ffmpeg(['-y', '-i', raw, '-af', `volume=${gain}dB${limiter}`, '-ar', String(SR), '-c:a', 'pcm_s24le', part]);
				await ffmpeg(['-y', '-i', part, ...AAC, probe]);
				const heard = loudness(probe);
				const peak = Math.max(heard.peakDb, loudness(part).peakDb);
				if (Number.isNaN(peak) || !Number.isFinite(heard.lufs)) throw new Error('Could not measure the audio master');
				// Reserve a final pass for headroom. Prefer a slightly quieter master to an unsafe peak.
				if (peak > -1.1) {
					if (tries === 7) throw new Error(`Master exceeds the true peak target (${peak} dBTP)`);
					const excess = peak + 1.2;
					ceiling -= excess;
					if (tries >= 5) gain -= excess + 0.4;
				} else if (tries < 5 && gain < maxGain && m.lufs > -70 && heard.lufs < aim - 0.3) gain = Math.min(maxGain, gain + aim - heard.lufs);
				else break;
			}
			if (!existsSync(path)) renameSync(part, path);
		} finally {
			rmSync(work, { recursive: true, force: true });
		}
	}
	const { lufs, peakDb } = loudness(path);
	return { path, lufs, peakDb, plan: prepared };
}

/** Music with a beat, and an effect on each cue. */
async function overTrack(tl: Timeline, music: Video['music'], total: number, sounds: SoundFile[], track?: Track): Promise<Stereo> {
	const own = await Promise.all(sounds.map(loadRecording));
	const score = track ? await trackBed(tl, track) : compose(tl, music);
	const out = silence(total);
	// Recorded replacements take priority. Send stock gestures through the same rooms,
	// material voices and faders that custom shots use, even over a supplied track.
	const heard = [...tl.heard];
	const dry: Cue[] = [];
	for (const c of tl.cues) {
		const d = directionFor(tl, music, shotAt(tl, c.t));
		if (!d || own.some(r => r.kind === c.kind) || ['alert', 'riser', 'drop'].includes(c.kind)) {
			dry.push(c);
			continue;
		}
		const gestures = fromCue(c, d);
		for (const h of gestures) {
			// The beat already leads into a cut. Avoid double risers and repeated sub hits.
			if (h.kind === 'hit') {
				h.build = 0;
				h.breath = 0;
				h.gain = c.gain * 0.55;
			}
			heard.push(h);
		}
	}
	if (heard.length) {
		// Sounds the picture makes can ride on a beat too: in tune with it, and it stops for their big moments.
		const chord = score.chordAt ?? ((t: number) => [score.rootAt(t) - 12, score.rootAt(t) - 5, score.rootAt(t)]);
		const bar = 240 / tl.bpm;
		const turns = Array.from({ length: Math.ceil(total / bar) }, (_, i) => i * bar).filter((t, i) => i === 0 || chord(t + 0.01).join() !== chord(t - 0.01).join());
		const made = overBeat({ ...tl, heard: heard.sort((a, b) => a.at - b.at) }, score.music, { key: score.key - 12, at: chord, turns }, music);
		add(out, made, 0, 1);
	}
	add(out, score.music, 0, 0.8);
	const rnd = random(music.seed + 101);
	const count: Partial<Record<CueKind, number>> = {};
	for (const c of dry) {
		const n = (count[c.kind] = (count[c.kind] ?? -1) + 1);
		// A riser leads into the next chord; everything else belongs to the chord that is sounding.
		const s = effect(c.kind, n, c.kind === 'note' ? score.key : score.rootAt(c.t), rnd, c.step, own);
		add(out, s.x, c.t - s.peak, LEVEL[c.kind] * c.gain, c.pan);
	}
	// 'hush' leaves room for a foreground performance over a muted track.
	// 'silence' also closes the dry path, including the project's recorded effects.
	for (const s of tl.shots) if (s.type === 'custom') for (const [from, to] of s.music.silence ?? []) {
		const a = Math.round((s.start + from) * SR), b = Math.round((s.start + to) * SR);
		for (let i = Math.max(0, a - 576); i < Math.min(b + 144, out.l.length); i++) {
			const g = Math.max(0, (a - i) / 576, (i - b) / 144);
			out.l[i] *= g;
			out.r[i] *= g;
		}
	}
	return out;
}

/** Integrated loudness (LUFS) and true peak (dBTP) of any audio or video file. */
export function loudness(path: string): { lufs: number; peakDb: number } {
	const log = ffmpegLog(['-i', path, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
	const sum = log.slice(log.lastIndexOf('Summary:'));
	const peak = /Peak:\s+(-?[\d.]+|-inf)/.exec(sum)?.[1];
	return { lufs: Number(/I:\s+(-?[\d.]+)/.exec(sum)?.[1]), peakDb: peak === '-inf' ? -Infinity : Number(peak) };
}
