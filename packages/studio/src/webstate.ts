// What the web app shows of a project, in one answer: the files a person edits, the pictures and videos made from them, and the
// versions. Files are named by URL under /files/<project>/, with their change time, so a browser never shows an old picture.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { Brand, FONTS, parseWith, SpecError } from '@mgs/spec';
import { brandReport, PRESETS } from './make.ts';
import { modelAt } from './plan.ts';
import { shotOf } from './screenshot.ts';
import { keep, projectDir, projects, stash, versions, type Version } from './store.ts';

export interface FileCard { name: string; url: string; size: number; at: string }
export interface ScreenCard { name: string; kind: 'capture' | 'html' | 'upload'; picture: string | null; width: number | null; height: number | null; regions: { name: string; group?: string }[] }
export interface ProjectState {
	id: string; dir: string; title: string;
	brief: string | null;
	brand: Brand | null; brandNotes: string[]; logo: string | null;
	video: unknown; videoProblem: string | null;
	screens: ScreenCard[]; screensProblem: string | null;
	frames: Record<string, { url: string; stale: boolean }>; sheet: string | null;
	renders: FileCard[]; exports: FileCard[];
	versions: Version[];
	props: string[];
	presets: { name: string; what: string; format: string }[];
	fonts: readonly string[];
	model: { url: string; up: boolean; vision: boolean };
}

const read = (f: string) => (existsSync(f) ? readFileSync(f, 'utf8') : null);
const mtime = (f: string) => (existsSync(f) ? statSync(f).mtimeMs : 0);
/** A project file's URL, changing whenever the file does. */
export const fileUrl = (id: string, dir: string, file: string) => `/files/${encodeURIComponent(id)}/${relative(dir, file).split(/[\\/]/).map(encodeURIComponent).join('/')}?v=${Math.round(mtime(file))}`;

/** Every file under a folder whose name passes, newest first. */
function filesIn(id: string, dir: string, folder: string, keep: RegExp): FileCard[] {
	const root = join(dir, folder);
	if (!existsSync(root)) return [];
	const out: FileCard[] = [];
	const walk = (d: string) => {
		for (const e of readdirSync(d, { withFileTypes: true })) {
			const f = join(d, e.name);
			if (e.isDirectory()) walk(f);
			else if (keep.test(e.name)) { const st = statSync(f); out.push({ name: relative(root, f).replace(/\\/g, '/'), url: fileUrl(id, dir, f), size: st.size, at: st.mtime.toISOString() }); }
		}
	};
	walk(root);
	return out.sort((a, b) => b.at.localeCompare(a.at));
}

/** Regions named in an HTML screen, read from its markup. */
const regionsIn = (html: string) => [...html.matchAll(/data-region="([^"]+)"(?:\s+data-group="([^"]+)")?/g)].map((m) => ({ name: m[1], ...(m[2] ? { group: m[2] } : {}) }));

function screensOf(id: string, dir: string): ScreenCard[] {
	const text = read(join(dir, 'screens.json'));
	if (!text) return [];
	const screens = JSON.parse(text) as Record<string, { capture?: string; html?: string; width?: number; height?: number }>;
	return Object.entries(screens).map(([name, s]) => {
		if (s.capture) {
			const f = join(dir, s.capture, 'screen.json');
			const sc = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as { width: number; height: number; base: string; regions: { name: string; group?: string }[] }) : null;
			return { name, kind: 'capture', picture: sc ? fileUrl(id, dir, join(dir, s.capture, sc.base)) : null, width: sc?.width ?? null, height: sc?.height ?? null, regions: sc?.regions.map((r) => ({ name: r.name, ...(r.group ? { group: r.group } : {}) })) ?? [] };
		}
		const shot = s.html ? shotOf(dir, s.html) : null;
		const html = s.html ? read(join(dir, s.html)) : null;
		return { name, kind: shot ? 'upload' : 'html', picture: shot ? fileUrl(id, dir, join(dir, shot)) : null, width: s.width ?? 1440, height: s.height ?? 900, regions: html ? regionsIn(html) : [] };
	});
}

let model: { at: number; value: ProjectState['model'] } | undefined;
/** Whether a model answers, asked at most every half minute. */
async function modelState(): Promise<ProjectState['model']> {
	if (model && Date.now() - model.at < (model.value.up ? 30_000 : 3_000)) return model.value; // a model that was down is looked for again soon
	const url = (process.env.MGS_MODEL_URL ?? 'http://127.0.0.1:8081/v1').replace(/\/$/, '');
	const value = await modelAt().then((m) => ({ url: m.url, up: true, vision: m.vision }), () => ({ url, up: false, vision: false }));
	model = { at: Date.now(), value };
	return value;
}

export async function projectState(id: string): Promise<ProjectState> {
	const dir = projectDir(id);
	if (!existsSync(dir)) throw new SpecError([{ path: id, problem: 'no such project' }]);
	let brand: Brand | null = null;
	let brandNotes: string[] = [];
	try { const r = brandReport(dir); brand = r.brand; brandNotes = r.notes; } catch (e) { brandNotes = [e instanceof SpecError ? e.problems.map((p) => `brand.json: ${p.path}: ${p.problem}`).join('; ') : `brand.json: ${(e as Error).message}`]; }
	let video: unknown = null;
	let videoProblem: string | null = null;
	const videoText = read(join(dir, 'video.json'));
	if (videoText) try { video = JSON.parse(videoText); } catch (e) { videoProblem = `video.json is not valid JSON: ${(e as Error).message}`; }
	// A frame is stale when anything it is drawn from changed after it.
	const sources = Math.max(...['video.json', 'brand.json', 'screens.json'].map((f) => mtime(join(dir, f))), ...(existsSync(join(dir, 'props')) ? readdirSync(join(dir, 'props')).map((f) => mtime(join(dir, 'props', f))) : [0]));
	const frames: ProjectState['frames'] = {};
	const board = join(dir, 'storyboard');
	if (existsSync(board)) for (const f of readdirSync(board)) {
		const m = /^\d{2}-(.+)\.jpg$/.exec(f.replace(/-strip\.jpg$/, '.strip'));
		if (m) frames[m[1]] = { url: fileUrl(id, dir, join(board, f)), stale: mtime(join(board, f)) < sources };
	}
	const sheet = existsSync(join(board, 'storyboard.jpg')) ? fileUrl(id, dir, join(board, 'storyboard.jpg')) : null;
	// A broken screens.json is said, not fatal: the project still opens, so it can be put right.
	let screens: ScreenCard[] = [];
	let screensProblem: string | null = null;
	try { screens = screensOf(id, dir); } catch (e) { screensProblem = `screens.json: ${(e as Error).message}`; }
	return {
		id, dir: dir.replace(/\\/g, '/'), title: (video as { title?: string } | null)?.title ?? brand?.name ?? id,
		brief: read(join(dir, 'brief.md')),
		brand, brandNotes, logo: brand && existsSync(join(dir, brand.logo)) ? fileUrl(id, dir, join(dir, brand.logo)) : null,
		video, videoProblem,
		screens, screensProblem,
		frames, sheet,
		renders: filesIn(id, dir, 'renders', /\.(mp4|webm|mov)$/i),
		exports: filesIn(id, dir, 'exports', /\.(mp4|webm|mov|gif|png|jpg)$/i),
		versions: versions(dir),
		props: existsSync(join(dir, 'props')) ? readdirSync(join(dir, 'props')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [],
		presets: Object.entries(PRESETS).map(([name, p]) => ({ name, what: p.what, format: p.format })),
		fonts: FONTS,
		model: await modelState(),
	};
}

/** The projects, each with its storyboard sheet as a picture when it has one. */
export function projectCards() {
	return projects().map((p) => {
		const sheet = join(p.dir, 'storyboard', 'storyboard.jpg');
		return { ...p, dir: undefined, sheet: existsSync(sheet) ? fileUrl(p.id, p.dir, sheet) : null };
	});
}

/** Replaces the logo with an uploaded SVG or PNG, and points brand.json at it. brand.json's version before is kept, and the old picture goes to history/files/. */
export function setLogo(dir: string, picture: Buffer, fileName: string): { logo: string; was: string } {
	const ext = extname(fileName).toLowerCase();
	// Told by what it is, not by its name: a PNG called logo.svg is a PNG.
	const png = picture.length >= 8 && picture.readUInt32BE(0) === 0x89504e47;
	const head = picture.subarray(0, 4096).toString('utf8');
	const svg = !png && (head.includes('<svg') || (ext === '.svg' && head.trimStart().startsWith('<')));
	if (!svg && !png) throw new SpecError([{ path: fileName, problem: 'is not an SVG or a PNG', fix: 'upload the logo as SVG (best: a 3D end card raises it) or as a PNG with a transparent background' }]);
	const brandFile = join(dir, 'brand.json');
	const brand = parseWith(Brand, JSON.parse(readFileSync(brandFile, 'utf8')));
	keep(dir, 'before uploading a logo');
	const logo = svg ? 'logo.svg' : 'logo.png';
	stash(dir, logo); // the picture itself, which versions don't hold
	writeFileSync(join(dir, logo), picture);
	writeFileSync(brandFile, `${JSON.stringify({ ...JSON.parse(readFileSync(brandFile, 'utf8')), logo }, null, 2)}\n`);
	return { logo, was: brand.logo };
}
