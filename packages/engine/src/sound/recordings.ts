// A project's own sounds: recordings that replace our effects of the same kind. Each is trimmed to its audible part, matched in
// loudness to the effect it replaces, and placed so that its first strong moment lands on the cue.
import type { CueKind } from '@mgs/spec';
import { ffmpeg } from '../env.ts';
import { SR, type Stereo } from './dsp.ts';

export interface SoundFile { receipt?: import('./discovery.ts').Receipt; collection?: { source: string; licence: string; name: string }; kind?: CueKind; action?: string; syncMs?: number; loop?: boolean; path: string; /** against our own effect's level */ gain?: number; /** cut after this many seconds */ length?: number }
export interface Recording { kind: CueKind; x: Stereo; /** seconds from the start to the moment that lands on the cue */ hit: number; level: number; gain: number }

/** Loudness in 10 ms steps. */
export function envelope(x: Stereo): number[] {
	const w = Math.round(SR / 100);
	return Array.from({ length: Math.floor(x.l.length / w) }, (_, i) => { let e = 0; for (let k = i * w; k < (i + 1) * w; k++) e += x.l[k] ** 2 + x.r[k] ** 2; return Math.sqrt(e / (2 * w)); });
}
/** Sounds of moving air are centred on their loudest moment; everything else starts with its hit. */
const SWELLS: CueKind[] = ['whoosh', 'swish', 'riser', 'bloom'];

export async function loadRecording(f: SoundFile): Promise<Recording> {
	if (!f.kind) throw new Error(`${f.path}: use the action recording mixer for named recordings`);
	const raw = await ffmpeg(['-i', f.path, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-']);
	const all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
	const x: Stereo = { l: all.filter((_, i) => i % 2 === 0), r: all.filter((_, i) => i % 2 === 1) };
	const env = envelope(x);
	const max = Math.max(...env);
	if (!(max > 0)) throw new Error(`${f.path}: no sound in this file`);
	const start = Math.max(0, env.findIndex((v) => v >= max * 0.03) / 100 - 0.01);
	const threshold = max * (SWELLS.includes(f.kind) ? 0.999 : 0.5);
	const strong = env.findIndex((v) => v >= threshold) / 100;
	const end = Math.min(x.l.length / SR, start + (f.length ?? 4));
	const cut = (c: Float32Array) => {
		const y = c.slice(Math.round(start * SR), Math.round(end * SR));
		const fade = Math.min(y.length, Math.round((f.length ? 0.35 : 0.05) * SR));
		for (let i = 0; i < fade; i++) y[y.length - 1 - i] *= i / fade;
		return y;
	};
	return { kind: f.kind, x: { l: cut(x.l), r: cut(x.r) }, hit: strong - start, level: max, gain: f.gain ?? 1 };
}

/** The same sound, higher (over 1) or lower. */
export function pitched(x: Stereo, by: number): Stereo {
	const read = (c: Float32Array) => Float32Array.from({ length: Math.floor(c.length / by) }, (_, i) => { const p = i * by; const k = Math.floor(p); return c[k] + ((c[k + 1] ?? 0) - c[k]) * (p - k); });
	return { l: read(x.l), r: read(x.r) };
}
