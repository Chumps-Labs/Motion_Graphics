// Explicit effects stay at recorded pitch. Auto can follow the speed of a drive. The sync point is
// where the mechanism engages. A little motion may precede it in the file.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Spot, type Cue, type Timeline, type Video } from '@mgs/spec';
import { ffmpeg } from '../env.ts';
import { add, filterStereo, readWav, silence, SR, type Stereo } from './dsp.ts';
import { direct, physicalCues, resolveAction, speedCurve, standIn, support, type Treatment } from './actions.ts';
import { perform, valueAt } from './performance.ts';
import type { SoundFile } from './recordings.ts';

const dir = join(import.meta.dirname, '../../assets/foley');
interface Take { action: string; file: string; sync: number; level: number; loop: boolean; source: string }
const manifest = readFileSync(join(dir, 'manifest.json'));
const { takes } = JSON.parse(manifest.toString()) as { takes: Take[] };
const field = readFileSync(join(dir, 'field.json'));
takes.push(...(JSON.parse(field.toString()) as { takes: Take[] }).takes);
export const ACTIONS = [...new Set(takes.map(t => t.action))];

/** A film of recorded actions in which nothing matches: a render stops, and a report can still say what is missing. */
export class NothingToPlay extends Error {
	unmatched: { at: number; description: string }[];
	constructor(unmatched: { at: number; description: string }[]) {
		super('No matching recorded actions. Describe the physical movement in foley(at, description). ' + unmatched.map(u => u.description).join(', '));
		this.unmatched = unmatched;
	}
}

interface Placement {
	cue: Cue;
	key: string;
	file: string;
	own?: SoundFile;
	take?: Take;
	treatment?: Treatment;
}

/** Keep a separate take counter for each action. A clock stays in phase when
 * something else happens in the middle of the shot. */
export function spot(tl: Timeline, music: Video['music'], sounds: SoundFile[], track: boolean = !!music.track, prepared?: { input: Cue[]; found: Map<Cue, SoundFile> }) {
	const auto = music.score === 'auto';
	if ((auto || music.score === 'foley') && track) throw new Error('Remove the music track for a Foley-only score, or select beat to mix recordings over the track.');
	const events: Placement[] = [];
	const cues: Cue[] = [];
	const next = new Map<string, number>();
	const unmatched: { at: number; description: string }[] = [];
	/** played by the nearest recording there is, which is of something else */
	const near: { at: number; description: string; action: string; plays: string }[] = [];
	const input = prepared?.input ?? (auto ? physicalCues(tl) : tl.cues);
	const addLayer = (cue: Cue, key: string, level: number, role: Treatment['role'], duration?: number, motion?: number[]) => {
		const own = sounds.find(s => s.action === key);
		const take = own ? undefined : takes.find(t => t.action === key)!;
		const recording = { action: key, distance: cue.recording?.distance, duration, motion, role, energy: cue.recording?.energy };
		const layer = { ...cue, recording, gain: cue.gain * level };
		events.push({ cue: layer, key, file: own?.path ?? join(dir, take!.file), own, take,
			treatment: direct(recording, key, own?.loop ?? take?.loop ?? false) });
	};
	const plan = input.map(cue => {
		const r = cue.recording;
		const discovered = prepared?.found.get(cue);
		const action = discovered?.action ?? (auto && r ? resolveAction(r.action, ACTIONS, sounds) : r?.action);
		const motion = auto && r && action ? speedCurve(r, action) : undefined;
		return { action, discovered, cue: motion && r ? { ...cue, recording: { ...r, motion } } : cue };
	});
	for (const { cue, action, discovered } of plan) {
		const r = cue.recording;
		if (r) Spot.parse({ ...r, at: cue.t, x: cue.pan / 0.8 + 0.5, gain: cue.gain });
		if (auto && r && !action) {
			unmatched.push({ at: cue.t, description: r.action });
			continue;
		}
		if (r?.motion && !r.duration) throw new Error(`Give "${r.action}" a duration in seconds for its motion curve.`);
		const key = action ?? cue.kind;
		if (!action && (music.score === 'beat' || track) && !sounds.some(s => !s.action && s.kind === cue.kind && (s.syncMs !== undefined || s.loop))) {
			cues.push(cue);
			continue;
		}
		const own = discovered ? [discovered] : sounds.filter(s => action ? s.action === action : !s.action && s.kind === cue.kind);
		const library = action && !own.length ? takes.filter(t => t.action === action) : [];
		const count = own.length || library.length;
		if (!count) {
			if (action) throw new Error(`No recording for ${action} at ${cue.t.toFixed(3)}s. Add it to sounds/manifest.json or use ${ACTIONS.join(', ')}`);
			if (music.score !== 'foley') cues.push(cue);
			continue;
		}
		const plays = auto && r && !own.length ? standIn(r.action, key) : undefined;
		if (plays && cue.gain > 0) near.push({ at: cue.t, description: r!.action, action: key, plays });
		const n = r?.take ?? (next.get(key) ?? 0) % count;
		if (n >= count) throw new Error(`${key}: take ${n} is unavailable. Number takes from 0 to ${count - 1}.`);
		next.set(key, n + 1);
		const loop = own[n]?.loop ?? library[n]?.loop ?? false;
		const treatment = auto && r ? direct(r, key, loop) : undefined;
		events.push({ cue, key, file: own[n]?.path ?? join(dir, library[n].file), own: own[n], take: library[n], treatment });
		const layer = auto && r && !own.length && support(key, r);
		if (layer && !plan.some(p => Math.abs(p.cue.t - cue.t) < 0.12 && p.action === layer.action)) {
			addLayer(cue, layer.action, layer.level, treatment?.role ?? 'hero', layer.duration, layer.motion);
		}
	}
	if (music.score === 'foley' && !events.length) throw new Error('This Foley score has no recordings. Add foley(at, action) in cues or put recorded actions in shot.style.foley.');
	if (auto && !events.length) throw new NothingToPlay(unmatched);
	if (auto && !events.some(e => e.key === 'room.quiet') && events.some(e => e.cue.gain > 0 && (!e.cue.recording?.motion || e.cue.recording.motion.some(v => v > 0)))) {
		addLayer({ t: 0, kind: 'click', gain: 1, pan: 0 }, 'room.quiet', 0.49, 'bed', tl.frames / tl.fps);
		events.sort((a, b) => a.cue.t - b.cue.t);
	}
	return { cues, events, unmatched, near };
}

export function sourceBytes(events: Placement[]) {
	const files = [...new Set(events.filter(e => e.take).map(e => e.file))];
	return files.length ? [manifest, field, ...files.map(f => readFileSync(f))] : [];
}

interface Audio { x: Stereo; sync: number; level: number; loop: boolean }

async function userRecording(f: SoundFile): Promise<Audio> {
	const raw = await ffmpeg(['-i', f.path, '-t', String(f.length ?? 30), '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-']);
	const data = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
	const x = { l: data.filter((_, i) => !(i % 2)), r: data.filter((_, i) => !!(i % 2)) };
	let peak = 0, top = 0;
	for (let i = 0; i < x.l.length; i++) {
		const a = Math.max(Math.abs(x.l[i]), Math.abs(x.r[i]));
		if (a > peak) { peak = a; top = i; }
	}
	if (!(peak > 0)) throw new Error(`${f.path}: empty recording`);
	const swell = f.kind && ['whoosh', 'swish', 'riser', 'bloom'].includes(f.kind);
	const onset = x.l.findIndex((s, i) => Math.max(Math.abs(s), Math.abs(x.r[i])) > peak * 0.15);
	const sync = f.syncMs !== undefined ? Math.round(f.syncMs * SR / 1000) : f.loop ? 0 : swell ? top : onset;
	if (sync >= x.l.length) throw new Error(`${f.path}: syncMs is outside the recording`);
	const first = Math.max(0, Math.min(onset, sync) - Math.round(0.04 * SR));
	return { x: { l: x.l.slice(first), r: x.r.slice(first) }, sync: sync - first, level: (f.loop ? 0.08 : 0.43) / peak * (f.gain ?? 1), loop: !!f.loop };
}

// Run beds until the requested stop. Crossfade the end into the beginning on
// repeats. One-shots never repeat to fill an interval or change pitch to fit.
function play(a: Audio, cue: Cue, remaining: number, treatment?: Treatment): Stereo {
	const { sync, x, loop } = a;
	const distance = cue.recording?.distance ?? 0;
	const stop = cue.recording?.duration;
	const length = x.l.length;
	const limit = sync + Math.min(remaining, stop === undefined ? length - sync : Math.round(stop * SR));
	const n = Math.max(0, loop ? limit : Math.min(length, limit));
	const join = Math.min(Math.floor(length / 4), Math.round(0.18 * SR));
	const fade = Math.min(Math.floor(n / 3), Math.round((loop ? 0.16 : 0.007) * SR));
	const motion = treatment && cue.recording?.motion;
	const variable = loop && treatment?.profile === 'drive' && motion;
	const read = (c: Float32Array) => {
		const y = new Float32Array(n);
		const sample = (p: number) => {
			const idx = Math.floor(p);
			return c[idx] + ((c[idx + 1] ?? c[idx]) - c[idx]) * (p - idx);
		};
		for (let i = 0, j = 0; i < n; i++) {
			if (j >= length) j -= length - join;
			let v = variable ? sample(j) : c[j];
			if (loop && join && j >= length - join && (variable || i + length - j < n)) {
				const k = j - length + join, theta = Math.PI * k / (2 * join);
				v = Math.cos(theta) * v + Math.sin(theta) * (variable ? sample(k) : c[k]);
			}
			j += variable && i >= sync ? 0.50 + 0.50 * valueAt(motion, (i - sync) / Math.max(1, n - sync - 1)) : 1;
			const ramp = loop ? Math.min(1, i / Math.max(1, fade)) : 1;
			y[i] = v * ramp * Math.min(1, (n - 1 - i) / Math.max(1, fade));
		}
		return y;
	};
	const output = { l: read(x.l), r: read(x.r) };
	const shaped = treatment ? perform(output, sync, motion, treatment) : output;
	return distance ? filterStereo(shaped, 'low', 17500 * 0.18 ** distance) : shaped;
}

export async function dub(out: Stereo, events: Placement[], tl: Timeline, music: Video['music']) {
	if (!events.length) return;
	const layers = silence(out.l.length / SR);
	const under = music.score === 'auto' ? silence(out.l.length / SR) : undefined;
	const cache = new Map<Take | SoundFile, Audio>();
	const focus = new Float32Array(out.l.length).fill(1);
	for (const { file, take, own, cue, treatment } of events) {
		const source = take ?? own!;
		let audio = cache.get(source);
		if (!audio) {
			audio = take ? { x: readWav(file), sync: take.sync, level: take.level, loop: take.loop } : await userRecording(own!);
			cache.set(source, audio);
		}
		const offset = Math.round(cue.t * SR);
		if (offset >= out.l.length || cue.gain === 0) continue;
		const distance = cue.recording?.distance ?? 0;
		const x = play(audio, cue, out.l.length - offset, treatment);
		const at = (offset - audio.sync) / SR;
		const gain = audio.level * cue.gain * 10 ** ((treatment?.trimDb ?? 0) / 20) / (1 + 1.9 * distance);
		const target = under && treatment?.role !== 'hero' ? under : layers;
		add(target, x, at, gain, cue.pan);
		// A distant contact has a little reflected energy from the opposite side.
		if (distance && !audio.loop) add(target, x, at + 0.013 + 0.012 * distance, gain * distance * 0.115, -cue.pan * 0.65);
		if (audio.loop || treatment || music.score === 'foley' || !audio.level) continue;
		const shot = tl.shots.findLast(s => s.start <= cue.t + 1e-6);
		const amount = music.design === false ? 0 : shot?.design?.focus ?? music.design?.focus ?? 1;
		const dip = Math.min(0.48, 0.33 * amount * cue.gain / (1 + distance));
		for (let i = Math.max(0, offset - 720); i < Math.min(out.l.length, offset + 8400); i++) {
			const u = (i - offset) / (i < offset ? -720 : 8400);
			focus[i] = Math.min(focus[i], 1 - dip * (1 - u) ** 2);
		}
	}
	// Gently clear space under the foreground, using the same gain on both
	// channels. Fast attack, slow recovery so a brief contact won't pump the bed.
	if (under) {
		let follow = 0;
		for (let i = 0; i < layers.l.length; i++) {
			const strength = Math.max(Math.abs(layers.l[i]), Math.abs(layers.r[i]));
			follow += (strength - follow) * (strength > follow ? 0.006 : 0.00019);
			const amount = 1 / (1 + Math.min(0.65, follow * 3.9));
			layers.l[i] += under.l[i] * amount;
			layers.r[i] += under.r[i] * amount;
		}
	}
	// Hush on a beat leaves foreground sound alone. Full pauses include the room.
	for (const s of tl.shots) if (s.type === 'custom') {
		const marks = [...(s.music.silence ?? []), ...(music.score === 'picture' && !music.track ? s.music.hush ?? [] : [])];
		for (const [a, b] of marks) {
			const start = Math.round((s.start + a) * SR), end = Math.round((s.start + b) * SR);
			for (let i = Math.max(0, start - 576); i < Math.min(end + 144, layers.l.length); i++) {
				const g = Math.max(0, (start - i) / 576, (i - end) / 144);
				layers.l[i] *= g; layers.r[i] *= g;
			}
		}
	}
	for (const c of ['l', 'r'] as const) for (let i = 0; i < out[c].length; i++) out[c][i] = out[c][i] * focus[i] + layers[c][i];
}
