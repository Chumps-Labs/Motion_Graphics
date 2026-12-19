// Custom scenes: code in the project folder that draws one shot. It is only ever run inside the browser that draws the video,
// never here. Each scene is built on its own, so its hash changes only when its code or a file it imports does.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SourceMap, type SourceMapPayload } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { build, type Message, type Plugin } from 'esbuild';
import { SpecError, type SceneCode } from '@mgs/spec';
import { CACHE, sha } from './env.ts';
import type { Assets } from './stage.ts';

/** What a scene may import, and where the page keeps it. */
const GIVEN: Record<string, string> = { mgs: 'mgsKit', 'mgs/3d': 'mgs3d', react: 'mgsReact', 'react/jsx-runtime': 'mgsJsx' };
/** A frame must look the same whenever it's drawn, so these throw an error that says what to use instead. */
const BANNED = ['Math.random', 'Date', 'Date.now', 'performance.now', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage'];

const only = (dir: string): Plugin => ({
	name: 'scene-imports',
	setup(b) {
		b.onResolve({ filter: /.*/ }, (a) => {
			if (a.kind === 'entry-point') return;
			if (GIVEN[a.path]) return { path: a.path, namespace: 'given' };
			const at = resolve(a.resolveDir, a.path);
			if (a.path.startsWith('.') && at.startsWith(dir + sep)) return;
			return { errors: [{ text: `can't import "${a.path}": a scene can import 'mgs', 'mgs/3d', 'react' and files in the project folder` }] };
		});
		b.onLoad({ filter: /.*/, namespace: 'given' }, (a) => ({ contents: `module.exports = window.${GIVEN[a.path]}`, loader: 'js' }));
	},
});

export async function buildScenes(dir: string, names: string[]): Promise<{ scenes: SceneCode; assets: Assets }> {
	const hashes: Record<string, string> = {};
	const parts: string[] = [];
	const maps: { from: number; map: SourceMapPayload }[] = [];
	let line = 0;
	const problems: { path: string; problem: string; fix?: string }[] = [];
	const said = (m: Message, file: string) => ({ path: m.location ? `${relative(dir, resolve(dir, m.location.file)).replace(/\\/g, '/')}:${m.location.line}:${m.location.column + 1}` : file, problem: m.text });
	for (const name of names) {
		const file = join(dir, 'scenes', `${name}.tsx`);
		if (!existsSync(file)) {
			problems.push({ path: `scenes/${name}.tsx`, problem: 'not found', fix: 'write the scene, or change the shot\'s "scene"' });
			continue;
		}
		try {
			const r = await build({
				entryPoints: [file], absWorkingDir: dir, bundle: true, write: false, format: 'iife', globalName: `mgsScenes[${JSON.stringify(name)}]`, jsx: 'automatic', target: 'chrome140', keepNames: true, logLevel: 'silent', sourcemap: 'external', sourcesContent: false, outdir: dir,
				plugins: [only(dir)], define: Object.fromEntries(BANNED.map((x) => [x, `mgsBanned.${x.replace('.', '_')}`])), loader: { '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl' },
			});
			const code = r.outputFiles.find((f) => f.path.endsWith('.js'))!.text;
			hashes[name] = sha(code);
			parts.push(code);
			maps.push({ from: line, map: JSON.parse(r.outputFiles.find((f) => f.path.endsWith('.map'))!.text) as SourceMapPayload });
			line += code.split('\n').length;
		} catch (e) {
			problems.push(...(e as { errors?: Message[] }).errors?.map((m) => said(m, `scenes/${name}.tsx`)) ?? [{ path: `scenes/${name}.tsx`, problem: (e as Error).message }]);
		}
	}
	if (problems.length) throw new SpecError(problems);
	const all = parts.join('\n');
	const key = `scenes-${sha(all)}.js`;
	const path = join(CACHE, 'scenes', key);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, all);
	writeFileSync(`${path}.map.json`, JSON.stringify(maps));
	return { scenes: { key, hashes }, assets: { [key]: path } };
}

/** Where in the scene's own file an error comes from, read from the page's stack: " (scenes/intro.tsx:41)". Nothing when it comes from elsewhere. */
export function whereInScene(stack: string | undefined): string {
	for (const m of (stack ?? '').matchAll(/(scenes-[0-9a-f]+\.js)[^:\s)]*:(\d+):(\d+)/g)) {
		const file = join(CACHE, 'scenes', `${m[1]}.map.json`);
		if (!existsSync(file)) continue;
		const line = Number(m[2]) - 1;
		const part = (JSON.parse(readFileSync(file, 'utf8')) as { from: number; map: SourceMapPayload }[]).findLast((p) => p.from <= line);
		const at = part && new SourceMap(part.map).findEntry(line - part.from, Number(m[3]) - 1);
		if (at && 'originalSource' in at && at.originalSource) return ` (${at.originalSource.replace(/\\/g, '/')}:${at.originalLine + 1})`;
	}
	return '';
}
