// The commands behind the CLI, and later the MCP server, the REST API and the web app.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { aimFor, ffmpeg, HOME_DIR, mix, render as renderVideo, withStage, type Gl, type RenderResult } from '@mgs/engine';
import { brandJsonSchema, videoJsonSchema, type Format } from '@mgs/spec';
import { check, checkTimeline, colourRules, verifyFile, type Finding } from './check.ts';
import { looksOf, noteLook } from './looks.ts';
import { openProject, timelineOf } from './project.ts';

export interface RenderOpts { formats?: Format[]; quality?: 'draft' | 'final'; out?: string; gl?: Gl; workers?: number; cache?: boolean; force?: boolean; onProgress?: (format: Format, done: number, total: number) => void }
export interface RenderReport { findings: Finding[]; videos: (RenderResult & { format: Format; lufs: number })[] }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Checks the project, then renders each format. Stops on errors unless `force` is set. */
export async function render(path: string, o: RenderOpts = {}): Promise<RenderReport> {
	const p = await openProject(path);
	const formats = o.formats ?? p.video.formats;
	const findings = await check(p, formats, o.gl);
	if (!o.force && findings.some((f) => f.level === 'error')) return { findings, videos: [] };
	const dir = o.out ?? join(HOME_DIR, 'renders', slug(p.video.title));
	const videos: RenderReport['videos'] = [];
	for (const format of formats) {
		const tl = await timelineOf(p, format);
		const audio = await mix(tl, p.video.music, p.sounds, p.track);
		const out = join(dir, `${slug(p.video.title)}-${format.replace(':', 'x')}${o.quality === 'draft' ? '-draft' : ''}.mp4`);
		const r = await renderVideo({ timeline: tl, assets: p.assets, out, audio: audio.path, quality: o.quality, gl: o.gl, workers: o.workers, cache: o.cache, onProgress: (d, t) => o.onProgress?.(format, d, t) });
		findings.push(...(await verifyFile(out, tl, p.video.music.score === 'auto' ? audio.lufs : aimFor(p.video.music, p.track))));
		videos.push({ ...r, format, lufs: audio.lufs });
	}
	// A finished film counts towards the looks used lately, whoever chose it, so the next one is chosen afresh.
	const made = looksOf(p.video);
	if (o.quality !== 'draft' && made.look) noteLook(made.look, made.mix, p.dir);
	return { findings, videos };
}

export async function checkProject(path: string, formats?: Format[], gl?: Gl, o: { quick?: boolean } = {}): Promise<Finding[]> {
	const p = await openProject(path);
	if (!o.quick) return check(p, formats, gl);
	// No browser: the rules that read the timeline (timing, reading time, structure). Seconds, not a minute.
	const all = [...await Promise.all((formats ?? p.video.formats).map(async (f) => checkTimeline(await timelineOf(p, f)))), colourRules(p)];
	const seen = new Set<string>();
	return all.flat().filter((x) => { const k = `${x.rule}|${x.shot}|${x.problem}`; return !seen.has(k) && seen.add(k); });
}

/** One frame as a JPEG. */
export async function still(path: string, at: number, o: { format?: Format; out: string; gl?: Gl }): Promise<{ out: string; at: number; shot: string }> {
	const p = await openProject(path);
	const tl = await timelineOf(p, o.format ?? p.video.formats[0]);
	const t = Math.min(tl.frames - 1, Math.max(0, Math.round(at * tl.fps))) / tl.fps;
	mkdirSync(dirname(o.out), { recursive: true });
	await withStage(tl, p.assets, o.gl ?? 'gpu', async (s) => { await s.seek(t); writeFileSync(o.out, await s.shoot()); });
	return { out: o.out, at: t, shot: tl.shots.findLast((s) => t >= s.start)!.id };
}

/** Many moments in one picture, left to right and top to bottom: the quickest way to look at motion. */
export async function sheet(path: string, o: { from?: number; to?: number; every?: number; /** one row per cut, from 0.2 s before it to 0.2 s after */ cuts?: boolean; columns?: number; format?: Format; out: string; gl?: Gl }): Promise<{ out: string; columns: number; rows: { at: number[]; shot: string }[] }> {
	const p = await openProject(path);
	const tl = await timelineOf(p, o.format ?? p.video.formats[0]);
	const total = tl.frames / tl.fps;
	const [from, to] = [Math.max(0, o.from ?? 0), Math.min(total, o.to ?? total)];
	const every = Math.max(1 / tl.fps, o.every ?? Math.max(0.1, (to - from) / 40));
	const step = (t: number) => Math.round(t * tl.fps) / tl.fps;
	const times = o.cuts ? tl.shots.slice(1).flatMap((s) => Array.from({ length: 7 }, (_, i) => step(s.start + (i - 3.5) / 15))) : Array.from({ length: Math.min(120, Math.max(1, Math.ceil((to - from) / every - 1e-6))) }, (_, i) => Math.round((from + i * every) * tl.fps) / tl.fps);
	const columns = o.cuts ? 7 : o.columns ?? (tl.frame.w > tl.frame.h ? 5 : 8);
	const width = Math.round(2000 / columns / 2) * 2;
	mkdirSync(dirname(o.out), { recursive: true });
	await withStage(tl, p.assets, o.gl ?? 'gpu', async (s) => {
		const frames = async function* () { for (const t of times) { await s.seek(t); yield await s.shoot(); } };
		await ffmpeg(['-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${width}:-2,tile=${columns}x${Math.ceil(times.length / columns)}:padding=6:color=gray`, '-frames:v', '1', '-q:v', '3', o.out], frames());
	});
	const rows = Array.from({ length: Math.ceil(times.length / columns) }, (_, i) => times.slice(i * columns, (i + 1) * columns)).map((at) => ({ at, shot: tl.shots.findLast((x) => at[0] >= x.start)!.id }));
	return { out: o.out, columns, rows };
}

/** Names an agent can use in a spec: screens and their regions. */
export async function inspect(path: string) {
	const p = await openProject(path);
	const tl = await timelineOf(p, p.video.formats[0]);
	return {
		title: p.video.title, seconds: tl.frames / tl.fps, formats: p.video.formats, bpm: tl.bpm,
		shots: tl.shots.map((s) => ({ id: s.id, type: s.type, start: s.start, end: s.end })),
		screens: Object.fromEntries(Object.values(p.screens).map((s) => [s.name, { size: `${s.width}x${s.height}`, regions: s.regions.map((r) => r.name), groups: [...new Set(s.regions.flatMap((r) => r.group ?? []))] }])),
	};
}

export const schemas = { video: videoJsonSchema, brand: brandJsonSchema };
