// The commands behind the CLI, and later the MCP server, the REST API and the web app.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { HOME_DIR, mix, render as renderVideo, withStage, type Gl, type RenderResult } from '@mgs/engine';
import { brandJsonSchema, videoJsonSchema, type Format } from '@mgs/spec';
import { check, verifyFile, type Finding } from './check.ts';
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
		const tl = timelineOf(p, format);
		const audio = await mix(tl, p.video.music);
		const out = join(dir, `${slug(p.video.title)}-${format.replace(':', 'x')}${o.quality === 'draft' ? '-draft' : ''}.mp4`);
		const r = await renderVideo({ timeline: tl, assets: p.assets, out, audio: audio.path, quality: o.quality, gl: o.gl, workers: o.workers, cache: o.cache, onProgress: (d, t) => o.onProgress?.(format, d, t) });
		findings.push(...(await verifyFile(out, tl)));
		videos.push({ ...r, format, lufs: audio.lufs });
	}
	return { findings, videos };
}

export async function checkProject(path: string, formats?: Format[], gl?: Gl): Promise<Finding[]> {
	const p = await openProject(path);
	return check(p, formats, gl);
}

/** One frame as a JPEG. */
export async function still(path: string, at: number, o: { format?: Format; out: string; gl?: Gl }): Promise<{ out: string; at: number; shot: string }> {
	const p = await openProject(path);
	const tl = timelineOf(p, o.format ?? p.video.formats[0]);
	const t = Math.min(tl.frames - 1, Math.max(0, Math.round(at * tl.fps))) / tl.fps;
	mkdirSync(dirname(o.out), { recursive: true });
	await withStage(tl, p.assets, o.gl ?? 'gpu', async (s) => { await s.seek(t); writeFileSync(o.out, await s.shoot()); });
	return { out: o.out, at: t, shot: tl.shots.findLast((s) => t >= s.start)!.id };
}

/** Names an agent can use in a spec: screens and their regions. */
export async function inspect(path: string) {
	const p = await openProject(path);
	const tl = timelineOf(p, p.video.formats[0]);
	return {
		title: p.video.title, seconds: tl.frames / tl.fps, formats: p.video.formats, bpm: tl.bpm,
		shots: tl.shots.map((s) => ({ id: s.id, type: s.type, start: s.start, end: s.end })),
		screens: Object.fromEntries(Object.values(p.screens).map((s) => [s.name, { size: `${s.width}x${s.height}`, regions: s.regions.map((r) => r.name), groups: [...new Set(s.regions.flatMap((r) => r.group ?? []))] }])),
	};
}

export const schemas = { video: videoJsonSchema, brand: brandJsonSchema };
