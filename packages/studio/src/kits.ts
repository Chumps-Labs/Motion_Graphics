// One page for each medium with all a model needs to draw in it: what makes the medium believable, the toolkit's own declarations (with their
// comments and defaults, read from the code, so they can't go stale), and one small finished scene that uses them well (kits/<medium>.tsx).
// A weak model invents functions when it only has prose; given the exact ones and a good example, it writes scenes that run.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CACHE, recordings, sha, tempDir } from '@mgs/engine';
import { MEDIA, type Medium, type MediumId } from '@mgs/spec';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url)).replace(/\\/g, '/');
const KITS = fileURLToPath(new URL('../kits/', import.meta.url));
const TSC = join(createRequire(import.meta.url).resolve('typescript/package.json'), '../bin/tsc');

/** What scenes are typed against, for a compiler run outside the repo's own configuration. */
const OPTIONS = {
	target: 'es2024', module: 'nodenext', moduleResolution: 'nodenext', lib: ['es2024', 'dom', 'dom.iterable'], types: [], jsx: 'react-jsx', strict: false, skipLibCheck: true, allowImportingTsExtensions: true, erasableSyntaxOnly: false, verbatimModuleSyntax: false,
	paths: { mgs: [`${ROOT}packages/motion/src/scene.tsx`], 'mgs/3d': [`${ROOT}packages/motion/src/kit3d.tsx`], react: [`${ROOT}node_modules/@types/react`], 'react/jsx-runtime': [`${ROOT}node_modules/@types/react/jsx-runtime`] },
};
/** Runs in the configuration's own folder, which the paths it prints are relative to. */
const tsc = (config: string) => new Promise<string>((done) => execFile(process.execPath, [TSC, '-p', config, '--pretty', 'false'], { cwd: dirname(config), windowsHide: true, maxBuffer: 32e6, timeout: 120_000 }, (_, out, err) => done(`${out}${err}`)));

/**
 * What the compiler finds wrong in some of a project's scene files: names that don't exist, properties a component doesn't take. Lists of numbers
 * given where a pair is wanted are let through: they run as they should.
 */
export async function typeProblems(dir: string, files: string[]): Promise<string[]> {
	const tmp = tempDir();
	try {
		writeFileSync(join(tmp.dir, 'files.d.ts'), ['svg', 'png', 'jpg'].map((x) => `declare module '*.${x}' { const url: string; export default url; }`).join('\n'));
		// Imports are found as the engine's bundler finds them, whatever folder the film is in: './draw' is as good as './draw.tsx'.
		writeFileSync(join(tmp.dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { ...OPTIONS, module: 'esnext', moduleResolution: 'bundler', noEmit: true }, files: ['files.d.ts', ...files.map((f) => join(dir, f).replace(/\\/g, '/'))] }));
		const out = await tsc(join(tmp.dir, 'tsconfig.json'));
		const found: string[] = [];
		for (const block of out.split(/\r?\n(?=\S)/)) {
			const m = /^(.+?)\((\d+),(\d+)\): error TS(\d+): ([\s\S]*)$/.exec(block.trim());
			if (!m) continue;
			const file = relative(dir, m[1].includes(':') || m[1].startsWith('/') ? m[1] : join(tmp.dir, m[1])).replace(/\\/g, '/');
			if (file.startsWith('..') || isAbsolute(file)) continue; // the engine's own code, or another drive's
			const text = m[5].replace(/\s*\n\s*/g, ' ').trim();
			if (/number\[\](\[\])*' is not assignable to (type|parameter of type) '(P2|V3|Pt|\[|readonly \[|Vector|Euler|\(P2|\(V3)|Target requires \d+ element/.test(text)) continue;
			if (/implicitly has an? '?any/.test(text) || m[4] === '7016') continue;
			if (/^(Argument of type|Type) 'string' is not assignable to (parameter of )?type '/.test(text)) continue; // a name kept in a plain list: whether it is a real one is asked when the scene runs
			found.push(`${file}:${m[2]}: ${text.length > 420 ? `${text.slice(0, 420)}...` : text}`);
		}
		return found;
	} finally { await tmp.clean(); }
}

/** Every name a toolkit file hands out, with what it passes on from others. */
function handed(file: string): Set<string> {
	const path = join(ROOT, 'packages/motion/src', file);
	if (!existsSync(path)) return new Set();
	const code = readFileSync(path, 'utf8');
	const out = new Set([...code.matchAll(/^export (?:const|function|class|interface|type) (\w+)/gm)].map((m) => m[1]));
	for (const m of code.matchAll(/^export (?:const )?\{([^}]*)\}/gm)) for (const n of m[1].split(',')) { const name = n.replace(/^\s*type\s+/, '').split(' as ').at(-1)!.trim(); if (name) out.add(name); }
	for (const m of code.matchAll(/^export \* from '\.\/([\w.]+)'/gm)) for (const n of handed(m[1])) out.add(n);
	return out;
}
/**
 * Adds the imports a scene forgot, as an editor does: names it uses that the toolkit has and it never brought in, and nothing else. It is the
 * commonest slip of a small model, and costs it minutes to put right. Says what it added.
 */
export async function withImports(dir: string, file: string): Promise<string[]> {
	const path = join(dir, file);
	const missing = [...new Set((await typeProblems(dir, [file])).flatMap((p) => /: Cannot find name '(\w+)'/.exec(p)?.[1] ?? []))];
	if (!missing.length) return [];
	const added: string[] = [];
	let code = readFileSync(path, 'utf8');
	for (const [from, names] of [['mgs', handed('scene.tsx')], ['mgs/3d', handed('kit3d.tsx')], ['react', new Set(['ReactNode', 'CSSProperties'])]] as const) {
		const mine = missing.filter((n) => names.has(n) && !added.includes(n));
		if (!mine.length) continue;
		const has = new RegExp(`import \\{([^}]*)\\} from ['"]${from}['"];?`).exec(code);
		code = has ? code.replace(has[0], () => `import { ${[...has[1].split(',').map((n) => n.trim()).filter(Boolean), ...mine].join(', ')} } from '${from}';`) : `import ${from === 'react' ? 'type ' : ''}{ ${mine.join(', ')} } from '${from}';\n${code}`;
		added.push(...mine);
	}
	if (added.length) writeFileSync(path, code);
	return added;
}

// ---------------------------------------------------------------- the declarations
interface Declared { name: string; type: boolean; text: string }
/** A declaration file as separate statements, each with the comment above it. */
function statements(text: string): Declared[] {
	const out: Declared[] = [];
	let [buf, depth, inside] = [[] as string[], 0, false];
	for (const line of text.split(/\r?\n/)) {
		if (!buf.length && !line.trim()) continue;
		buf.push(line);
		const code = line.replace(/\/\*\*?.*?\*\//g, '').replace(/'[^']*'/g, '');
		if (/^\s*\/\*\*(?!.*\*\/)/.test(line)) inside = true;
		if (inside) { if (/\*\//.test(line)) inside = false; continue; }
		depth += (code.match(/[{([]/g) ?? []).length - (code.match(/[})\]]/g) ?? []).length;
		if (depth > 0 || !/[;}]\s*$/.test(code)) continue;
		const all = buf.join('\n');
		const m = /(?:function|const|interface|type|class)\s+(\w+)/.exec(all.replace(/\/\*[\s\S]*?\*\//g, ''));
		if (m && !/^\s*(import|export \*|export \{)/.test(all.replace(/\/\*[\s\S]*?\*\//g, '').trim())) out.push({ name: m[1], type: /(?:interface|type)\s+\w+/.test(all.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').find((l) => l.trim()) ?? ''), text: all });
		[buf, depth] = [[], 0];
	}
	return out;
}
/** The parameters of a component as its source writes them, with their defaults, which a declaration file leaves out. */
function defaults(source: string, name: string): string | undefined {
	const at = new RegExp(`(?:function|const) ${name}\\b[^({]*\\(\\{`).exec(source);
	if (!at) return undefined;
	let depth = 1, i = at.index + at[0].length;
	const from = i;
	for (; i < source.length && depth; i++) { if ('{(['.includes(source[i])) depth++; else if ('})]'.includes(source[i])) depth--; }
	const list = source.slice(from, i - 1).trim();
	return list.includes('=') ? list : undefined;
}

type Library = Record<'mgs' | 'mgs/3d' | 'spec', Declared[]>;
let library: Promise<Library> | undefined;
/** Everything the toolkit declares, by where a scene imports it from. Made once for each version of the code. */
function declared(): Promise<Library> {
	return (library ??= (async () => {
		const src = join(ROOT, 'packages/motion/src');
		const files = readdirSync(src).filter((f) => /\.tsx?$/.test(f));
		const key = sha(readFileSync(fileURLToPath(import.meta.url)), readFileSync(join(ROOT, 'packages/spec/src/timeline.ts')), ...files.map((f) => readFileSync(join(src, f))));
		const kept = join(CACHE, 'kits', `${key}.json`);
		if (existsSync(kept)) return JSON.parse(readFileSync(kept, 'utf8')) as Library;
		const tmp = tempDir();
		const out = join(tmp.dir, 'out');
		writeFileSync(join(tmp.dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { ...OPTIONS, declaration: true, emitDeclarationOnly: true, outDir: out.replace(/\\/g, '/'), rootDir: ROOT }, include: [`${ROOT}packages/motion/src`] }));
		await tsc(join(tmp.dir, 'tsconfig.json'));
		const read = (mod: string, pkg = 'motion'): Declared[] => {
			const path = join(out, `packages/${pkg}/src/${mod}.d.ts`);
			if (!existsSync(path)) return [];
			const code = files.filter((f) => f.startsWith(`${mod}.`)).map((f) => readFileSync(join(src, f), 'utf8')).join('\n');
			return statements(readFileSync(path, 'utf8')).map((d) => {
				const own = d.type ? undefined : defaults(code, d.name);
				const text = d.text.replace(/export (declare )?/g, '').replace(/declare /g, '').replace(/import\("react"\)\.JSX\.Element( \| null)?/g, 'Element').replace(/import\("react"\)\./g, '').replace(/^    /gm, '  ');
				// The type of a component follows its parameters: put the written ones, with their defaults, in their place.
				return { ...d, text: own ? text.replace(/\(\{[^}]*\}/, () => `({ ${own} }`) : text };
			});
		};
		const all: Library = {
			mgs: ['time', 'moves', 'type', 'scene', 'actor', 'hand', 'gloss', 'print', 'thread', 'heard', 'product', 'materials', 'assets'].flatMap((m) => read(m)),
			'mgs/3d': ['three', 'craft3d', 'devices3d'].flatMap((m) => read(m)),
			spec: existsSync(join(out, 'packages/spec/src/timeline.d.ts')) ? read('timeline', 'spec') : statements(readFileSync(join(ROOT, 'packages/spec/src/timeline.ts'), 'utf8')).map((d) => ({ ...d, text: d.text.replace(/export /g, '') })),
		};
		mkdirSync(join(CACHE, 'kits'), { recursive: true });
		writeFileSync(kept, JSON.stringify(all));
		await tmp.clean();
		return all;
	})());
}

/** Tools every scene uses, whatever it is made of. */
const ALWAYS = ['clamp', 'lerp', 'ease', 'prog', 'flow', 'flowTo', 'held', 'spring', 'stroke', 'snap', 'rand', 'wide', 'scene', 'Scene', 'Setting', 'Moment', 'Text'];
const SOUND = ['foley', 'Cue', 'strike', 'air', 'rub', 'passes', 'glow', 'tone', 'notches', 'gather', 'hit', 'Path', 'Matter', 'Rub', 'MusicMarks'];
/** What a medium's kit needs that its list of components doesn't say. */
const ALSO: Partial<Record<MediumId, string[]>> = {
	ink: ['curve', 'walk', 'box', 'circle', 'P2', 'Pose', 'POSES', 'STAND', 'between', 'reach', 'handAt', 'Standing', 'footfalls', 'Tool', 'penAlong', 'written', 'writtenBy', 'Writing', 'Hair'],
	print: ['taper', 'bones', 'act', 'Pose', 'POSES', 'P2'], gloss: ['Shader', 'Ball'],
	craft: ['Three', 'View', 'cut', 'setLine', 'Letter', 'Stuff', 'memo', 'bones', 'Pose', 'POSES', 'P2'], object: ['memo', 'roundedRect', 'gradient', 'EffectComposer', 'Bloom', 'DepthOfField', 'N8AO', 'Vignette', 'ToneMapping', 'TONE'],
	own: ['Shader', 'curve', 'walk', 'P2'],
};
const IN_3D = 'Also from \'mgs/3d\', as in three.js, React Three Fiber and drei: THREE; Environment and Lightformer (soft shapes that glass and metal reflect); RoundedBox; Center; and as elements inside `<Three>`: mesh, group, pointLight, spotLight, directionalLight, hemisphereLight, ambientLight, planeGeometry, boxGeometry, sphereGeometry, cylinderGeometry, circleGeometry, torusGeometry, capsuleGeometry, meshStandardMaterial, meshPhysicalMaterial, meshBasicMaterial. Rotations are in radians.';

/** The declarations with these names, and the types they speak of. */
function pick(from: Declared[], names: string[]): string[] {
	const want = new Set(names);
	for (let grew = true; grew;) {
		grew = false;
		const text = from.filter((d) => want.has(d.name)).map((d) => d.text).join('\n');
		for (const d of from) if (d.type && !want.has(d.name) && new RegExp(`\\b${d.name}\\b`).test(text)) { want.add(d.name); grew = true; }
	}
	const seen = new Set<string>();
	return from.filter((d) => want.has(d.name) && !seen.has(d.name) && seen.add(d.name)).map((d) => d.text);
}
const block = (parts: string[]) => ['```ts', ...parts, '```'].join('\n');

/** The finished example of a medium's kit, if it has one. */
export const kitExample = (id: MediumId): string | undefined => { const f = join(KITS, `${id}.tsx`); return existsSync(f) ? readFileSync(f, 'utf8') : undefined; };
export const kitsWithExamples = (): MediumId[] => readdirSync(KITS).filter((f) => f.endsWith('.tsx')).map((f) => f.slice(0, -4) as MediumId);

/** All a model needs to draw in these media: one page, the declarations once however many share them. */
export async function kitCard(ids: MediumId[], o: { examples?: boolean } = {}): Promise<string> {
	const lib = await declared();
	const of = (id: MediumId): Medium => MEDIA[id];
	const product = ids.some(id => id === 'own' || id === 'object') ? ['StudioLight', 'TurnedPart', 'spinUp', 'dialStep', 'Pic'] : [];
	const names2d = [...ALWAYS, ...product, ...ids.flatMap((id) => [...of(id).kit, ...(ALSO[id] ?? [])])];
	const names3d = ids.flatMap((id) => [...(of(id).kit3d ?? []), ...(ALSO[id] ?? [])]);
	const deep = ids.some((id) => of(id).kit3d);
	return [
		...ids.flatMap((id) => [`# ${of(id).name} (${id})`, '', `${of(id).about}.`, `- Believable when: ${of(id).tells}.`, `- Fake when: ${of(id).breaks}.`, `- What is drawn or moved by hand changes ${of(id).hand} times a second${of(id).hand < 30 ? ': give it held(now)' : ''}.`, `- Heard in: ${of(id).heard}.`, '']),
		'# What you can import from \'mgs\'', '', block(pick(lib.mgs, names2d)), '',
		...(deep ? ['# What you can import from \'mgs/3d\'', '', IN_3D, '', block(pick(lib['mgs/3d'], names3d)), ''] : []),
		'# Sound, from \'mgs\' too', '', 'A scene returns its sounds from `sound`. Give them the functions you draw with. Recorded physical actions go in cues: () => [foley(at, name)], with one of these names and no other. If none of them is the sound you need, leave it out or make it with `sound`.', '', recordings().map((r) => `\`${r.action}\` ${r.is}`).join('; ') + '.', '', block([...pick(lib.mgs, SOUND), ...pick(lib.spec, ['Matter', 'Rub', 'MusicMarks'])]), '',
		...(o.examples === false ? [] : ids.flatMap((id) => { const x = kitExample(id); return x ? [`# A finished example in ${of(id).name.toLowerCase()}, on another subject. Learn how it is built; don't copy what it shows`, '', '```tsx', x.trim(), '```', ''] : []; })),
	].join('\n');
}
