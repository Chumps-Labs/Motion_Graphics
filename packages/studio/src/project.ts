// A project is a folder: video.json, brand.json, screens.json, the files they name, scenes/*.tsx for custom shots, and
// sounds/manifest.json for recordings.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { buildScenes, bundle, CACHE, collection, fileHash, foundSounds, prepareClip, sha, whereInScene, withStage, type Assets, type SoundFile, type Track } from '@mgs/engine';
import { Brand, checkReferences, Prop, type LibraryAsset, clipFrames, compile, parseWith, Screens, Sounds, SpecError, Tracks, Video, type ClipInfo, type Format, type SceneCode, type ScreenMap, type Timeline, type Told } from '@mgs/spec';
import { captureScreens } from './capture.ts';
import { libraryOf } from './assets.ts';

export interface Project { props: Record<string, Prop>; library: Record<string, LibraryAsset>; dir: string; video: Video; brand: Brand; screens: ScreenMap; clips: Record<string, ClipInfo>; scenes?: SceneCode; sounds: SoundFile[]; track?: Track; /** recordings the manifest names that aren't there */ missingSounds: string[]; assets: Assets }

function json(dir: string, name: string, fallback?: unknown): unknown {
	const path = join(dir, name);
	if (!existsSync(path)) {
		if (fallback !== undefined) return fallback;
		throw new SpecError([{ path: name, problem: `not found in ${dir}`, fix: 'a project folder needs video.json and brand.json' }]);
	}
	try {
		return JSON.parse(readFileSync(path, 'utf8'));
	} catch (e) {
		throw new SpecError([{ path: name, problem: `not valid JSON: ${(e as Error).message}` }]);
	}
}

const inFile = <T>(name: string, f: () => T): T => {
	try {
		return f();
	} catch (e) {
		if (e instanceof SpecError) throw new SpecError(e.problems.map((p) => ({ ...p, path: p.path === name ? name : `${name}: ${p.path}` })));
		throw e;
	}
};

/** The project's props: props/<name>.json, each checked. */
export function propsOf(dir: string): Record<string, Prop> {
	const folder = join(dir, 'props');
	if (!existsSync(folder)) return {};
	return Object.fromEntries(readdirSync(folder).filter((f) => /^[a-z0-9][a-z0-9-]*\.json$/.test(f)).map((f) => [f.slice(0, -5), inFile(`props/${f}`, () => parseWith(Prop, json(folder, f)))]));
}

/** Reads and validates everything, captures the screens and prepares the recordings. Results are cached by content. */
export async function openProject(path: string, o: { /** only these shots, as if the film had no others */ only?: string[] } = {}): Promise<Project> {
	const dir = resolve(path);
	const all = inFile('video.json', () => parseWith(Video, json(dir, 'video.json')));
	const video = o.only ? { ...all, shots: all.shots.filter((s) => o.only!.includes(s.id)) } : all;
	const brand = inFile('brand.json', () => parseWith(Brand, json(dir, 'brand.json')));
	const wanted = inFile('screens.json', () => parseWith(Screens, json(dir, 'screens.json', {})));

	const logo = join(dir, brand.logo);
	if (!existsSync(logo)) throw new SpecError([{ path: 'brand.json: logo', problem: `${brand.logo} not found in ${dir}` }]);
	const key = `logo-${await fileHash(logo)}${extname(logo)}`;
	const { screens, assets } = await captureScreens(dir, wanted);
	const props = propsOf(dir);
	const problems = checkReferences(video, screens, Object.keys(props));
	if (problems.length) throw new SpecError(problems.map((p) => ({ ...p, path: `video.json: ${p.path}` })));

	const clips: Project['clips'] = {};
	for (const s of video.shots) {
		if (s.type !== 'clip') continue;
		const r = await prepareClip(join(dir, s.src), s.from, clipFrames(video, s), video.fps);
		clips[s.id] = r.clip;
		assets[r.clip.key] = r.dir;
	}
	// A recording that's missing isn't an error: its licence may keep it out of a shared folder, and our own effect steps in.
	const listed = inFile('sounds/manifest.json', () => parseWith(Sounds, json(dir, 'sounds/manifest.json', []))).map((s) => ({ ...s, path: join(dir, 'sounds', s.file) }));
	const sounds: SoundFile[] = listed.filter((s) => existsSync(s.path)).map(({ kind, action, syncMs, loop, path, gain, length }) => ({ kind, action, syncMs, loop, path, gain, length }));
	if (video.music.score === 'auto') {
		const overrides = new Set(sounds.map(s => s.action));
		for (const sound of collection()) if (!overrides.has(sound.action)) sounds.push(sound);
		sounds.push(...foundSounds(dir));
	}
	const missingSounds = listed.filter((s) => !existsSync(s.path)).map((s) => s.file);
	let track: Track | undefined;
	if (video.music.track) {
		const meta = inFile('music/manifest.json', () => parseWith(Tracks, json(dir, 'music/manifest.json', []))).find((m) => m.file === video.music.track);
		if (!meta) throw new SpecError([{ path: 'video.json: music.track', problem: `"${video.music.track}" isn't in music/manifest.json`, fix: 'add it there, with its tempo, downbeat, key, source and licence' }]);
		const path = join(dir, 'music', meta.file);
		if (!existsSync(path)) throw new SpecError([{ path: 'video.json: music.track', problem: `music/${meta.file} not found`, fix: `get it from ${meta.source}` }]);
		const [, note, sharp, mode] = /^([A-G])([#b]?) (major|minor)$/.exec(meta.key)!;
		const pc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[note as 'C'] + (sharp === '#' ? 1 : sharp === 'b' ? -1 : 0);
		// Effects climb a major scale from the root, so a minor key lends them its relative major.
		track = { path, bpm: meta.bpm, downbeat: meta.downbeat, skip: meta.skip, root: 48 + ((pc + (mode === 'minor' ? 3 : 0) + 12) % 12) };
	}
	const lib = await libraryOf(dir);
	const used = [...new Set(video.shots.flatMap((s) => (s.type === 'custom' ? [s.scene] : [])))];
	const custom = used.length ? await buildScenes(dir, used) : undefined;
	return { dir, video, brand: { ...brand, logo: key }, screens, clips, sounds, track, missingSounds, scenes: custom?.scenes, library: lib.library, props, assets: { ...assets, ...custom?.assets, ...lib.assets, [key]: logo } };
}

/** The exact times of everything. Custom scenes know their own sounds, so a browser asks them first. */
export async function timelineOf(p: Project, format: Format): Promise<Timeline> {
	const src = { brand: p.brand, screens: p.screens, clips: p.clips, scenes: p.scenes, library: p.library, props: p.props };
	const plan = compile(p.video, format, src);
	if (!p.scenes) return plan;
	// The answer depends on nothing but the plan and the code, so it is asked for once: starting a browser costs seconds.
	const file = join(CACHE, 'told', `${sha(JSON.stringify(plan), (await bundle()).hash)}.json`);
	if (!existsSync(file)) {
		const told = await withStage(plan, p.assets, 'software', async (s) => (await s.page.evaluate('mgsTell()').catch((e: Error) => { throw new Error(`${e.message.split('\n')[0]}${whereInScene(`${e.stack}\n${e.message}`)}`); })) as Record<string, Told>);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(`${file}.${process.pid}`, JSON.stringify(told));
		renameSync(`${file}.${process.pid}`, file);
	}
	return compile(p.video, format, { ...src, told: JSON.parse(readFileSync(file, 'utf8')) as Record<string, Told> });
}
