// Props made to order: the templates any model can start from, copying one into a project, and looking at one from all sides.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ffmpeg, withStage, type Gl } from '@mgs/engine';
import { compile, parseWith, Prop, SpecError, type Video } from '@mgs/spec';
import { openProject } from './project.ts';

/** The templates that ship with mgs: everyday objects of launch videos, made well. */
export const TEMPLATES = new URL('../props/', import.meta.url);
export function templates(): { name: string; about: string; parts: number }[] {
	return readdirSync(TEMPLATES).filter((f) => f.endsWith('.json')).map((f) => {
		const p = parseWith(Prop, JSON.parse(readFileSync(new URL(f, TEMPLATES), 'utf8')));
		return { name: f.slice(0, -5), about: p.about, parts: p.parts.length };
	});
}

/** Copies a template into the project's props folder, under a name. */
export function propFrom(dir: string, name: string, template: string, o: { dryRun?: boolean; force?: boolean } = {}): { file: string } {
	const src = new URL(`${template}.json`, TEMPLATES);
	if (!existsSync(src)) throw new SpecError([{ path: 'from', problem: `no template called "${template}"`, fix: `use one of: ${templates().map((t) => t.name).join(', ')}` }]);
	const file = join(dir, 'props', `${name}.json`);
	if (existsSync(file) && !o.force) throw new SpecError([{ path: `props/${name}.json`, problem: 'is already there', fix: 'pick another name, or add --force to replace it' }]);
	if (!o.dryRun) { mkdirSync(join(dir, 'props'), { recursive: true }); copyFileSync(src, file); }
	return { file };
}

/**
 * The prop from eight sides, one whole turn, in the studio light and the brand's colours: what to look at before using it.
 * Writes a sheet and returns its path.
 */
export async function look(dir: string, name: string, o: { out?: string; backdrop?: 'brand' | 'paper' | 'ink'; gl?: Gl } = {}): Promise<{ sheet: string; views: number }> {
	const p = await openProject(dir);
	if (!p.props[name]) throw new SpecError([{ path: `props/${name}.json`, problem: 'not found', fix: `the props are: ${Object.keys(p.props).join(', ') || 'none yet; mgs prop <project> <name> --from <template>'}` }]);
	const video: Video = { ...p.video, formats: ['16:9'], shots: [{ id: 'look', type: 'prop', beats: 16, prop: name, move: 'spin', lines: [], backdrop: o.backdrop ?? 'paper' }] };
	const tl = compile(video, '16:9', { brand: p.brand, screens: p.screens, library: p.library, props: p.props });
	const len = tl.frames / tl.fps;
	const sheet = o.out ?? join(dir, 'props', `${name}-look.jpg`);
	await withStage(tl, p.assets, o.gl ?? 'gpu', async (s) => {
		const frames = async function* () { for (let i = 0; i < 8; i++) { await s.seek(Math.round(((i / 8) * len) * tl.fps) / tl.fps); yield await s.shoot(); } };
		await ffmpeg(['-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', 'crop=1080:1080:420:0,scale=480:480,tile=4x2:padding=6:color=gray', '-frames:v', '1', '-q:v', '3', sheet], frames());
	});
	return { sheet, views: 8 };
}

/** Writes a prop after checking it, as `mgs save` does for the other files. */
export function saveProp(dir: string, name: string, text: string): { file: string } {
	let json: unknown;
	try { json = JSON.parse(text); } catch (e) { throw new SpecError([{ path: `props/${name}.json`, problem: `not valid JSON: ${(e as Error).message}` }]); }
	parseWith(Prop, json);
	const file = join(dir, 'props', `${name}.json`);
	mkdirSync(join(dir, 'props'), { recursive: true });
	writeFileSync(file, `${JSON.stringify(json, null, 1)}\n`);
	return { file };
}
