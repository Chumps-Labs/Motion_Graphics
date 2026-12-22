// Every command, defined once. The CLI, the MCP server and the REST API are all made from this list, so they can't drift apart.
// A command has a name, a line on what it does, its input as a schema (whose descriptions are the help), and a handler that
// returns JSON for machines and text for people.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { z } from 'zod';
import { DECISIONS, Format, LOOKS, MEDIA, SpecError, type Decision, type LookId, type MediumId } from '@mgs/spec';
import type { Gl } from '@mgs/engine';
import { captureUrl } from './capture-url.ts';
import type { Finding } from './check.ts';
import { checkProject, inspect, render, schemas, sheet, still } from './commands.ts';
import { hear, soundtrack } from './hear.ts';
import { recordings, sounds } from './sounds.ts';
import { fix } from './fix.ts';
import { blindReview } from './solo-review.ts';
import { geometryGuide, makeGeometry, verifyGeometry } from './geometry.ts';
import { inspectGeometry, validateGeometryFile } from './geometry-check.ts';
import { solo, verifySolo } from './solo.ts';
import { makeProduct, productFields, productList } from './products.ts';
import { guide, TOPICS } from './guide.ts';
import { makeProp, plan } from './plan.ts';
import { guidedPlan } from './guided.ts';
import { outline, writeScene } from './write.ts';
import { brandReport, exportFor, init, PRESETS, preview, storyboard } from './make.ts';
import { keep, KEPT, newId, projectDir, projects, PROJECTS, restore, save, versions } from './store.ts';
import { KINDS, search as searchLibrary } from './library.ts';
import { assetReport, useAsset } from './assets.ts';
import { look, propFrom, templates } from './props.ts';
import { craftFor, craftGuide, holdsFor } from './craft.ts';
import { looksGuide, looksUsed } from './looks.ts';
import { directProject } from './direct.ts';
import { findRegions, importScreenshot, screenFromShot, type ShotRegion } from './screenshot.ts';

export interface Result { data: unknown; text: string; /** 0 done, 1 the project has problems */ code: 0 | 1 }
export interface Context { progress?: (line: string) => void }
export interface Command<S extends z.ZodObject = z.ZodObject> {
	name: string;
	/** one line on what it does */
	summary: string;
	/** input fields that the CLI takes as positional arguments, in order */
	args?: string[];
	input: S;
	/** it changes files, so it takes dryRun */
	edits?: boolean;
	/** it takes minutes: the REST API runs it as a job */
	long?: boolean;
	/** it keeps running and serving, like a preview */
	serves?: boolean;
	run: (input: z.output<S>, ctx: Context) => Promise<Result>;
}
/** A command. One that edits keeps the project's version before it changes anything, so every edit can be undone. */
const command = <S extends z.ZodObject>(c: Command<S>) => {
	// Generators only create projects. They reject occupied folders without touching their history.
	if (!c.edits || c.name === 'product' || c.name === 'solo' || c.name === 'solo-review' || c.name === 'geometry') return c as unknown as Command;
	const run = c.run;
	return { ...c, run: (i, ctx) => {
		const v = i as { project?: string; dryRun?: boolean; file?: string };
		if (v.project && !v.dryRun && existsSync(projectDir(v.project))) keep(projectDir(v.project), `before ${c.name}${v.file ? ` ${v.file}` : ''}`);
		return run(i, ctx);
	} } as Command<S> as unknown as Command;
};

// ---------------------------------------------------------------- shared fields
const project = z.string().min(1).describe('the project: its folder, or its name in the projects folder (mgs projects lists them)');
const formats = z.array(Format).min(1).optional().describe('only these formats; the default is every format in video.json');
const format = Format.optional().describe('the format to draw; the default is the first in video.json');
const software = z.boolean().optional().describe('draw without the GPU: slower, and the same on every machine');
const dryRun = z.boolean().optional().describe('say what would change, and change nothing');
const glOf = (s?: boolean): Gl | undefined => (s ? 'software' : undefined);

/** Regions given as JSON text, checked: a list of {name, group?, x, y, w, h} in the picture's pixels. */
const Region = z.strictObject({ name: z.string().min(1), group: z.string().min(1).optional(), x: z.number().min(0), y: z.number().min(0), w: z.number().positive(), h: z.number().positive() });
function regionsFrom(text: string): ShotRegion[] {
	const fix = 'give a JSON list such as [{"name":"new-button","x":40,"y":20,"w":160,"h":48}], in the picture\'s pixels';
	let raw: unknown;
	try { raw = JSON.parse(text); } catch { throw new SpecError([{ path: 'regions', problem: 'is not JSON', fix }]); }
	const r = z.array(Region).min(1).safeParse(raw);
	if (!r.success) throw new SpecError(r.error.issues.map((x) => ({ path: ['regions', ...x.path].join('.'), problem: x.message, fix })));
	return r.data;
}

const failed = (fs: Finding[]) => fs.some((f) => f.level === 'error');
export const listFindings = (fs: Finding[]) => fs.map((f) => `${f.level === 'error' ? 'ERROR  ' : 'warning'} ${f.format}  ${f.shot ? `${f.shot}${f.at !== undefined ? ` at ${f.at.toFixed(1)} s` : ''}: ` : ''}${f.problem}\n        fix: ${f.fix}`).join('\n');

export const COMMANDS: Command[] = [
	command({
		name:'geometry',summary:'design, inspect and film an original mechanical product in a new folder, from a brief or a complete JSON assembly',args:['project'],edits:true,long:true,
		input:z.strictObject({project,about:z.string().trim().min(5).max(2000).optional().describe('product brief for the configured model'),file:z.string().min(1).optional().describe('instead use a local assembly file with no model calls'),seconds:z.int().min(10).max(15).optional(),model:z.string().min(1).optional(),software,draft:z.boolean().optional(),workers:z.int().min(1).max(12).optional(),dryRun}),
		run:async(i,ctx)=>{
			const r=await makeGeometry(projectDir(i.project),{...i,gl:glOf(i.software),onLine:ctx.progress});
			const text='videos' in r?[...r.errors,...r.warnings,listFindings(r.findings),...r.videos.map(v=>v.out)].filter(Boolean).join('\n'):'Would make a '+r.seconds+' s assembly film in '+r.dir;
			return {data:r,text,code:r.ok?0:1};
		},
	}),
	command({
		name:'geometry-guide',summary:'modelling rules, joints, shot controls and complete geometry.json schema for agents',
		input:z.strictObject({}),run:async()=>{const data=geometryGuide();return {data,text:JSON.stringify(data,null,2),code:0};},
	}),
	command({
		name:'geometry-validate',summary:'check a geometry.json file and its animated joints offline without running a scene',args:['file'],
		input:z.strictObject({file:z.string().min(1)}),run:async i=>{
			const data=await validateGeometryFile(i.file);return {data,text:JSON.stringify(data,null,2),code:data.ok?0:1};
		},
	}),
	command({
		name:'geometry-inspect',summary:'check attachment, joint poses and visible pixels in a geometry film',args:['project'],long:true,
		input:z.strictObject({project,software}),run:async i=>{
			const data=await inspectGeometry(projectDir(i.project),glOf(i.software));
			return {data,text:[...data.errors,...data.warnings,...data.evidence.map(e=>e.part+' at '+e.start+'s visible in '+e.visible+'/'+e.measured+' samples')].join('\n'),code:data.ok?0:1};
		},
	}),
	command({
		name:'geometry-verify',summary:'replay an assembly and its saved design replies without running a model',args:['project'],
		input:z.strictObject({project}),run:async i=>{const data=verifyGeometry(projectDir(i.project));return {data,text:JSON.stringify(data,null,2),code:data.ok?0:1};},
	}),
	command({
		name:'solo-review',summary:'let a vision model describe the finished film without its brief, then check the observations against its intended actions',args:['project'],edits:true,long:true,
		input:z.strictObject({project,dryRun}),
		run:async i=>{
			const r=await blindReview(projectDir(i.project),i.dryRun);
			return {data:r,text:JSON.stringify(r,null,2),code:r.status==='review'?1:0};
		},
	}),
	command({
		name:'solo', summary:'let one model direct, code, review and render an original 10 to 15 second ad from a brief in a new folder. No product template', args:['project'], edits:true, long:true,
		input:z.strictObject({project,about:z.string().trim().min(5).max(2000).describe('the creative brief'),seconds:z.int().min(10).max(15).optional().describe('duration in seconds, default 12'),model:z.string().min(1).optional().describe('model at the configured endpoint'),software,draft:z.boolean().optional().describe('render without motion blur'),workers:z.int().min(1).max(12).optional().describe('render workers, default 2'),dryRun}),
		run:async(i,ctx)=>{
			const r=await solo(projectDir(i.project),{about:i.about,seconds:i.seconds,draft:i.draft,workers:i.workers,model:i.model,gl:glOf(i.software),dryRun:i.dryRun,onLine:ctx.progress});
			const text='videos' in r ? [listFindings(r.findings),...r.videos.map(v=>v.out),r.contact].filter(Boolean).join('\n') :
				r.problems ? ['No accepted scene',...r.problems].join('\n') : 'Would create an original '+r.seconds+' s film in '+r.dir;
			return {data:r,text,code:r.ok?0:1};
		},
	}),
	command({
		name:'solo-verify',summary:'rebuild scene text from recorded model answers and compare against the saved film, offline',args:['project'],
		input:z.strictObject({project}),
		run:async i=>{
			const r=verifySolo(projectDir(i.project));
			return {data:r,text:JSON.stringify(r,null,2),code:r.ok?0:1};
		},
	}),
	command({
		name: 'products', summary: 'list editable product films, supported mechanisms, finishes and default copy',
		input: z.strictObject({}),
		run: async () => ({ data: productList, text: productList.map(p => p.kind + '  ' + p.description).join('\n') + '\nFinishes  ' + productList[0].finishes.join(', ') + '\nSee mgs guide products for examples.', code: 0 }),
	}),
	command({
		name: 'product', summary: 'a ready-made film of a fan, washer, perfume, pen or product photo in an empty folder: the same shots for every film of its kind, with your name, line, colour and energy', args: ['project'], edits: true, long: true,
		input: z.strictObject({ project, ...productFields, dryRun }),
		run: async (i) => {
			const { project, ...options } = i;
			const r = await makeProduct(projectDir(project), options);
			return { data: r, text: [(r.written ? 'Created ' : 'Would create ') + r.dir, JSON.stringify(r.recipe), r.model && 'Directed by ' + r.model, r.written && `Every ${r.recipe.kind} film has these shots, cameras and timing. For one of its own, start with mgs init.`, r.written && 'Review with mgs sheet "' + r.dir + '" -o review.jpg'].filter(Boolean).join('\n'), code: 0 };
		},
	}),
	command({
		name: 'init', summary: 'a starter project: a brief to fill in, a brand kit, a logo and a short video that renders as it is', args: ['project'], edits: true,
		input: z.strictObject({ project, name: z.string().min(1).max(40).optional().describe('the product\'s name'), dryRun }),
		run: async (i) => {
			const r = init(projectDir(i.project), { name: i.name, dryRun: i.dryRun });
			return { data: r, text: [`${i.dryRun ? 'would write' : 'wrote'}: ${r.written.join(', ') || 'nothing'}`, r.kept.length ? `kept, as they were already there: ${r.kept.join(', ')}` : '', 'Next: write the brief (mgs brief), then the video (mgs guide spec, or mgs plan).'].filter(Boolean).join('\n'), code: 0 };
		},
	}),
	command({
		name: 'brand', summary: 'show and check the brand kit; --from a public page captures it', args: ['project'], edits: true,
		input: z.strictObject({ project, from: z.url().optional().describe('a public page to take the name, colours and logo from'), allowLocal: z.boolean().optional().describe('allow local addresses (for tests only)'), dryRun }),
		run: async (i) => {
			const dir = projectDir(i.project);
			const notes: string[] = [];
			if (i.from && !i.dryRun) notes.push(...(await captureUrl(i.from, dir, { allowLocal: i.allowLocal, replaceBrand: true })).notes);
			else if (i.from) notes.push(`would capture ${i.from} into ${dir}`);
			if (!existsSync(join(dir, 'brand.json'))) return { data: { ok: false, notes }, text: [...notes, 'no brand.json yet: run mgs init, or mgs brand --from <url>'].join('\n'), code: 1 };
			const r = brandReport(dir);
			const { brand: b } = r;
			return { data: { ok: true, ...r, notes: [...notes, ...r.notes] }, text: [`${b.name}: logo ${b.logo}`, `colours: ${Object.entries(b.colours).map(([k, v]) => `${k} ${v}`).join(', ')}`, `fonts: ${b.fonts.display} for headlines, ${b.fonts.body} for the rest`, ...[...notes, ...r.notes].map((n) => `note: ${n}`)].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'brief', summary: 'write the brief, or show it: what the product is, who it is for, the facts a video may use', args: ['project'], edits: true,
		input: z.strictObject({ project, text: z.string().min(20).optional().describe('the brief, as plain text or Markdown; without it, the brief is shown'), dryRun }),
		run: async (i) => {
			const file = join(projectDir(i.project), 'brief.md');
			if (i.text) { if (!i.dryRun) writeFileSync(file, `${i.text.trim()}\n`); return { data: { file, written: !i.dryRun }, text: `${i.dryRun ? 'would write' : 'wrote'} ${file}`, code: 0 }; }
			if (!existsSync(file)) return { data: { file, brief: null }, text: 'no brief yet: mgs brief <project> --text "..."', code: 1 };
			const brief = readFileSync(file, 'utf8');
			return { data: { file, brief }, text: brief, code: 0 };
		},
	}),
	command({
		name: 'outline', summary: 'a model turns a written direction (direction.md) into video.json: custom shots, each as long as it says and in the look that suits it', args: ['project'], edits: true, long: true,
		input: z.strictObject({ project, rounds: z.int().min(1).max(8).optional().describe('how many tries it has; the default is 4'), url: z.string().optional().describe('an OpenAI-compatible endpoint; the default is MGS_MODEL_URL, else the local model'), model: z.string().optional().describe('the model\'s name, if the server has several'), dryRun }),
		run: async (i, ctx) => {
			const r = await outline(projectDir(i.project), { rounds: i.rounds, url: i.url, model: i.model, dryRun: i.dryRun, onLine: ctx.progress });
			return { data: r, text: r.problems.length ? `not written: ${r.problems.join('; ')}` : `${r.written ?? 'would write video.json'}\n  by ${r.model} in ${r.seconds} s, ${r.rounds} round${r.rounds > 1 ? 's' : ''}`, code: r.problems.length ? 1 : 0 };
		},
	}),
	command({
		name: 'write', summary: 'a model writes the scene of a custom shot, in any medium: checked, drawn, and shown its own frames until it is right', args: ['project', 'shot'], edits: true, long: true,
		input: z.strictObject({
			project, shot: z.string().min(1).describe('the custom shot, by id'),
			notes: z.string().optional().describe('what you think of its last version, in words: it is revised, not begun again'),
			rounds: z.int().min(1).max(20).optional().describe('how many times it may answer; the default is 6'), looks: z.int().min(0).max(10).optional().describe('how many of those may improve a scene that already works, after it has seen its frames; the default is 2'),
			kits: z.string().optional().describe(`the media whose tools it gets, joined by commas; the default is the shot's own (${Object.keys(MEDIA).join(', ')})`),
			url: z.string().optional().describe('an OpenAI-compatible endpoint; the default is MGS_MODEL_URL, else the local model'), model: z.string().optional().describe('the model\'s name, if the server has several'), software,
			dryRun: z.boolean().optional().describe('show everything the model would be told, and ask it nothing'),
		}),
		run: async (i, ctx) => {
			const kits = i.kits?.split(/[\s,]+/).filter(Boolean);
			const wrong = kits?.filter((k) => !(k in MEDIA));
			if (wrong?.length) throw new SpecError([{ path: 'kits', problem: `no medium called ${wrong.join(', ')}`, fix: `choose from: ${Object.keys(MEDIA).join(', ')}` }]);
			const r = await writeScene(projectDir(i.project), i.shot, { notes: i.notes, rounds: i.rounds, looks: i.looks, kits: kits as MediumId[] | undefined, url: i.url, model: i.model, gl: glOf(i.software), dryRun: i.dryRun, onLine: ctx.progress });
			if (r.told) return { data: r, text: r.told, code: 0 };
			return { data: r, text: [r.ok ? r.file : `not finished: ${r.rounds.at(-1)?.problems.join('; ')}`, ...r.rounds.map((x, n) => `  ${n + 1}. ${x.kind}: ${x.said === 'DONE' ? 'it says it is done' : `${x.lines} lines in ${x.seconds} s, ${x.problems.length ? `${x.problems.length} problems` : 'runs'}`}`), r.sheet ? `  its frames: ${r.sheet}` : '', `  by ${r.model} in ${r.seconds} s`].filter(Boolean).join('\n'), code: r.ok ? 0 : 1 };
		},
	}),
	command({
		name: 'storyboard', summary: 'one real frame per shot, and a sheet of them all: approve the plan before rendering', args: ['project'],
		input: z.strictObject({
			project, format, out: z.string().optional().describe('folder for the frames; the default is storyboard/ in the project'), software,
			strip: z.int().min(2).max(8).optional().describe('several frames across each shot, one row per shot, to see its motion: entrance, hold and exit'),
			shots: z.string().optional().describe('only these shots, by id, joined by commas: quicker after changing one or two'),
		}),
		run: async (i) => {
			const r = await storyboard(projectDir(i.project), { format: i.format, out: i.out, gl: glOf(i.software), strip: i.strip, shots: i.shots?.split(/[\s,]+/).filter(Boolean) });
			return { data: r, text: [r.sheet, ...r.shots.map((s) => `  ${String(s.index).padStart(2)}  ${s.id.padEnd(14)} ${s.type.padEnd(10)} ${s.look.padEnd(4)} ${s.strip ? `${s.strip.at.map((t) => t.toFixed(2)).join(' ')} s  ${s.strip.picture}` : `at ${s.at.toFixed(2)} s`}`)].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'preview', summary: 'a player page on a local port: the film plays live, with sound, as it will render', args: ['project'], serves: true,
		input: z.strictObject({ project, format, port: z.int().min(5101).max(5119).optional().describe('the port; the default is the first free one from 5101') }),
		run: async (i) => {
			const r = await preview(projectDir(i.project), { format: i.format, port: i.port });
			return { data: { url: r.url, format: r.format, seconds: r.seconds }, text: `${r.url}\n  ${r.format}, ${r.seconds.toFixed(1)} s. Open it in a browser; space plays and pauses. Stop with Ctrl+C.`, code: 0 };
		},
	}),
	command({
		name: 'export', summary: 'the files a platform wants: YouTube, X, LinkedIn, Reels and TikTok, Product Hunt, App Store, web hero loop', args: ['project'], long: true,
		input: z.strictObject({
			project, preset: z.enum(Object.keys(PRESETS) as [string, ...string[]]).describe(Object.entries(PRESETS).map(([k, v]) => `${k}: ${v.what}`).join('; ')),
			out: z.string().optional().describe('output folder; the default is the exports folder'), software,
			force: z.boolean().optional().describe('export even if the check finds errors or the length is outside the platform\'s limits'),
		}),
		run: async (i) => {
			const r = await exportFor(projectDir(i.project), i.preset, { out: i.out, gl: glOf(i.software), force: i.force });
			return { data: { ok: r.files.length > 0, ...r }, text: [listFindings(r.findings), ...r.files, ...r.notes.map((n) => `note: ${n}`), r.files.length ? '' : 'Not exported: fix the errors above, or use --force.'].filter(Boolean).join('\n'), code: failed(r.findings) ? 1 : 0 };
		},
	}),
	command({
		name: 'check', summary: 'find problems before rendering: reading time, contrast, safe areas, timing, sound', args: ['project'],
		input: z.strictObject({ project, format: formats, software, quick: z.boolean().optional().describe('seconds instead of a minute, while you write: timing, reading time and structure only, read from the plan; contrast, safe areas, clutter and the words in custom scenes need the full check, before you finish') }),
		run: async (i) => {
			const findings = await checkProject(projectDir(i.project), i.format, glOf(i.software), { quick: i.quick });
			const note = i.quick ? 'Quick check: timing, reading time, structure, the palette and gradients in scene code only. Run the full check (without --quick) before you finish: it also looks at contrast, safe areas, clutter, the words in custom scenes, and how the frames spend colour.' : '';
			return { data: { ok: !failed(findings), quick: !!i.quick, findings }, text: [findings.length ? listFindings(findings) : 'No problems found.', note].filter(Boolean).join('\n'), code: failed(findings) ? 1 : 0 };
		},
	}),
	command({
		name: 'fix', summary: 'repair the check\'s errors where it is safe (reading time, contrast) and reveals off the downbeat; other warnings are left to you', args: ['project'], edits: true,
		input: z.strictObject({ project, dryRun, software }),
		run: async (i) => {
			const r = await fix(projectDir(i.project), { dryRun: i.dryRun, gl: glOf(i.software) });
			const edits = r.rounds.flatMap((x, n) => x.edits.map((e) => `round ${n + 1}: ${e.shot}: ${e.op} ${e.from} -> ${e.to}, because ${e.why}`));
			return { data: r, text: [edits.length ? edits.join('\n') : 'Nothing to repair.', r.backup ? `the file before: ${r.backup}` : '', r.left.length ? `still found:\n${listFindings(r.left)}` : 'No problems left.'].filter(Boolean).join('\n'), code: failed(r.left) ? 1 : 0 };
		},
	}),
	command({
		name: 'render', summary: 'check, then render every format to MP4 with music and sound', args: ['project'], long: true,
		input: z.strictObject({
			project, format: formats, software,
			out: z.string().optional().describe('output folder; the default is renders/<title> in the mgs home folder (MGS_HOME), not the project'),
			draft: z.boolean().optional().describe('faster and rougher: no motion blur'),
			workers: z.int().min(1).max(12).optional().describe('number of browsers to draw with'),
			noCache: z.boolean().optional().describe('draw everything again'),
			force: z.boolean().optional().describe('render even if the check finds errors'),
		}),
		run: async (i, ctx) => {
			const r = await render(projectDir(i.project), {
				formats: i.format, gl: glOf(i.software), quality: i.draft ? 'draft' : 'final', out: i.out && resolve(i.out), workers: i.workers, cache: !i.noCache, force: i.force,
				onProgress: (f, d, t) => ctx.progress?.(`${f}  ${d}/${t} chunks`),
			});
			const done = r.videos.map((v) => `${v.out}\n  ${v.format}, ${v.seconds} s to render, ${v.cached} of ${v.chunks} chunks from the cache, ${v.lufs} LUFS`).join('\n');
			return { data: { ok: !failed(r.findings) && r.videos.length > 0, ...r }, text: [listFindings(r.findings), done || 'Not rendered: fix the errors above, or use --force.'].filter(Boolean).join('\n'), code: failed(r.findings) ? 1 : 0 };
		},
	}),
	command({
		name: 'still', summary: 'one frame as a picture', args: ['project'],
		input: z.strictObject({ project, at: z.number().min(0).default(0).describe('seconds into the video'), out: z.string().describe('the picture to write, .jpg'), format, software }),
		run: async (i) => {
			const r = await still(projectDir(i.project), i.at, { format: i.format, out: resolve(i.out), gl: glOf(i.software) });
			return { data: r, text: `${r.out} (shot "${r.shot}" at ${r.at.toFixed(2)} s)`, code: 0 };
		},
	}),
	command({
		name: 'soundtrack', summary: 'export a 48 kHz stereo WAV and inspect the sound direction of each shot', args: ['project'], long: true,
		input: z.strictObject({
			project, format, out: z.string().regex(/\.wav$/i).describe('where to write the 24-bit master WAV'),
			original: z.boolean().optional().describe('hear it without music.design, without editing the project'),
			designed: z.boolean().optional().describe('hear it with music.design on, without editing the project'),
		}),
		run: async i => {
			const r = await soundtrack(projectDir(i.project), { ...i, out: resolve(i.out) });
			return { data: r, text: [
				`${r.out} (${r.lufs} LUFS, ${r.peakDb} dBTP)`,
				...r.shots.map(s => `  ${s.from.toFixed(2)}-${s.to.toFixed(2)} s  ${s.id}  ${s.room === null ? 'recorded sound' : (s.design ? s.design.character : 'original') + ' / ' + s.room}`),
				...r.recordings.map(e => `  ${e.at.toFixed(3)} s  ${e.action}  ${e.file}`),
				...r.searches.map(s => s.receipt ? `  ${s.result}  ${s.receipt.title}  ${s.receipt.licence}  ${s.receipt.page}` : `  ${s.description}  ${s.reason}`),
				...r.near.map(e => `  ${e.at.toFixed(3)} s  "${e.description}" plays ${e.plays}: the nearest there is`),
				...r.unmatched.map(e => `  ${e.at.toFixed(3)} s  No match for "${e.description}", left silent`),
				...r.missingSounds.map(file => `Missing recording: ${file}`),
			].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'sounds', summary: 'what each recorded action of a film really plays; --find looks for the missing ones and keeps them in the project. Without a project: every recording there is', args: ['project'], edits: true, long: true,
		input: z.strictObject({
			project: project.optional().describe('the project; leave it out to list every recording'), dryRun,
			find: z.boolean().optional().describe('look online for the sounds nothing matches, public domain and CC0 only, and keep them in sounds/found with their licence. The only step that goes online'),
			sources: z.enum(['archive', 'online', 'offline']).optional().describe('how far to look: the PDSounds archive, also Wikimedia Commons, or only what this computer found before. The default is the film\'s music.discovery, else archive'),
		}),
		run: async (i, ctx) => {
			if (!i.project) { const all = recordings(); return { data: { recordings: all }, text: [...all.map((r) => `${r.action.padEnd(18)} ${r.is}`), '', 'Use one by name: foley(at, \'clock.tick\'). In a film with "score": "auto", plain English works too: mgs sounds <project> says what it plays.'].join('\n'), code: 0 }; }
			const r = await sounds(projectDir(i.project), { find: i.find, sources: i.sources, dryRun: i.dryRun, onLine: ctx.progress });
			const says = { right: 'plays', nearest: 'NEAREST', found: 'found', silent: 'SILENT' };
			return { data: r, text: [
				...r.heard.map((h) => `${h.at.toFixed(2).padStart(7)} s  ${says[h.how].padEnd(8)} "${h.description}"${h.action ? `  ${h.action}` : ''}${h.note ? `, really ${h.note}` : ''}`),
				...(r.heard.length ? [] : ['This film plays no recorded actions.']),
				...r.found.filter((f) => f.result === 'missing').map((f) => `not found: "${f.description}" (${f.reason})`),
				...(!i.find && r.heard.some((h) => h.how === 'silent') ? ['', 'mgs sounds <project> --find looks for the silent ones.'] : []),
			].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'hear', summary: 'the film\'s sound as a picture: its spectrogram, loudness and causes under its own frames, and the mistakes numbers can find', args: ['project'],
		input: z.strictObject({ project, out: z.string().describe('the picture to write, .png'), format, software }),
		run: async (i) => {
			const r = await hear(projectDir(i.project), { format: i.format, out: resolve(i.out), gl: glOf(i.software) });
			return { data: r, text: [
				r.out, '  top: the film; then low notes at the bottom, high at the top; loudness; and what made each sound (strikes, air, light, tones, big moments, cues)',
				`${r.lufs} LUFS, ${r.range} LU between quiet and loud, steady beat ${r.beat} (0 none, 1 a machine)`,
				...r.shots.map((s) => `  ${s.from.toFixed(1).padStart(5)}-${s.to.toFixed(1).padEnd(5)} ${s.id.padEnd(12)} ${String(s.level).padStart(4)} dB  ${s.sounds}`),
				...(r.notes.length ? r.notes.map((n) => `look at: ${n}`) : ['nothing numbers can find. How it feels is for a person to judge.']),
			].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'sheet', summary: 'many moments in one picture: the quickest way to look at motion', args: ['project'],
		input: z.strictObject({
			project, out: z.string().describe('the picture to write, .jpg'), format, software,
			from: z.number().min(0).optional().describe('first second'), to: z.number().min(0).optional().describe('last second'),
			every: z.number().positive().optional().describe('seconds between pictures'), columns: z.int().min(1).max(12).optional(),
			cuts: z.boolean().optional().describe('one row per cut, from just before it to just after'),
		}),
		run: async (i) => {
			const r = await sheet(projectDir(i.project), { ...i, out: resolve(i.out), gl: glOf(i.software) });
			return { data: r, text: [r.out, ...r.rows.map((x, n) => `  row ${n + 1}  ${x.at.map((t) => t.toFixed(2)).join('  ')}  ${x.shot}`)].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'capture', summary: 'a public web page becomes a screen with named regions, and a first brand kit', args: ['url', 'project'], edits: true,
		input: z.strictObject({
			url: z.url().describe('a public http(s) page'), project,
			name: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).optional().describe('name for the screen; the default comes from the page'),
			allowLocal: z.boolean().optional().describe('allow local addresses (for tests only)'),
		}),
		run: async (i) => {
			const r = await captureUrl(i.url, projectDir(i.project), { name: i.name, allowLocal: i.allowLocal });
			return { data: r, text: [`captured ${i.url} as screen "${r.screen}" in ${r.folder}`, `regions: ${r.regions.join(', ') || 'none'}`, `brand: ${r.brand.name}, ${Object.entries(r.brand.colours).map(([k, v]) => `${k} ${v}`).join(', ')}`, ...r.notes.map((n) => `note: ${n}`)].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'screenshot', summary: 'a screenshot of the product becomes a screen; a model that can see finds its regions, or you give them', args: ['project', 'image'], edits: true, long: true,
		input: z.strictObject({
			project, image: z.string().min(1).describe('a PNG, JPEG or WebP screenshot of the product'),
			name: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).optional().describe('name for the screen; the default comes from the file\'s name'),
			regions: z.string().optional().describe('the regions as a JSON list of {name, group?, x, y, w, h} in the picture\'s pixels; when given, no model is asked'),
			url: z.url().optional().describe('an OpenAI-compatible endpoint whose model can see pictures; the default is MGS_MODEL_URL, else the local model'),
			model: z.string().optional().describe('the model\'s name, for servers that serve several'),
			replace: z.boolean().optional().describe('replace a screen of that name (its picture and page are kept in history/files/)'),
			dryRun,
		}),
		run: async (i) => {
			const dir = projectDir(i.project);
			const image = resolve(i.image);
			if (!existsSync(image)) throw new SpecError([{ path: 'image', problem: `${image} not found`, fix: 'give the path to a PNG, JPEG or WebP screenshot' }]);
			const given = i.regions === undefined ? undefined : regionsFrom(i.regions);
			if (i.dryRun) return { data: { ok: true, image, regions: given ?? null, written: false }, text: `would make a screen from ${image}${given ? ` with ${given.length} regions` : ', its regions found by a model that can see'}`, code: 0 };
			const shot = await importScreenshot(dir, readFileSync(image), basename(image), { name: i.name });
			const found = given ? undefined : await findRegions(dir, shot.path, { url: i.url, model: i.model });
			const r = screenFromShot(dir, { name: shot.name, upload: shot.path, regions: given ?? found!.regions, replace: i.replace });
			const notes = [...(found?.notes ?? []), ...r.notes];
			return { data: { ok: true, ...r, upload: shot.path, model: found?.model ?? null, notes }, text: [`screen "${r.screen}" (${r.width}x${r.height}) from ${image}${found ? `, regions found by ${found.model}` : ''}`, `regions: ${r.regions.join(', ') || 'none'}`, ...notes.map((n) => `note: ${n}`), `Next: mgs inspect ${i.project}`].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'inspect', summary: 'the shots, and the screens and region names a spec can use', args: ['project'],
		input: z.strictObject({ project }),
		run: async (i) => {
			const r = await inspect(projectDir(i.project));
			return { data: r, text: [`${r.title}: ${r.seconds} s at ${r.bpm} BPM, ${r.formats.join(' and ')}`, ...r.shots.map((s) => `  ${s.start.toFixed(2).padStart(6)} - ${s.end.toFixed(2).padStart(6)} s  ${s.type.padEnd(10)} ${s.id}`), ...Object.entries(r.screens).map(([n, s]) => `screen "${n}" (${s.size}): ${s.regions.join(', ')}`)].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'schema', summary: 'the JSON Schema of video.json or brand.json', args: ['of'],
		input: z.strictObject({ of: z.enum(['video', 'brand']).default('video').describe('which file') }),
		run: async (i) => { const s = schemas[i.of](); return { data: s, text: JSON.stringify(s, null, 1), code: 0 }; },
	}),
];

COMMANDS.splice(COMMANDS.findIndex((c) => c.name === 'storyboard'), 0, command({
	name: 'plan', summary: 'turn brief.md into video.json with a model: the local one, or any OpenAI-compatible endpoint', args: ['project'], edits: true, long: true,
	input: z.strictObject({
		project, dryRun,
		url: z.url().optional().describe('an OpenAI-compatible endpoint, such as http://127.0.0.1:8081/v1; the default is MGS_MODEL_URL, else the local model. A key, if needed, comes from MGS_MODEL_KEY'),
		model: z.string().optional().describe('the model\'s name, for servers that serve several'),
		rounds: z.int().min(1).max(6).optional().describe('how many times problems go back to the model; the default is 3'),
		guided: z.boolean().optional().describe('lead the model through the film in stages (the look, treatment, shot list, the film, a look at its storyboard), each with only the craft it needs: best for small models'),
		look: z.enum(Object.keys(LOOKS) as [LookId, ...LookId[]]).optional().describe('make the film in this look (mgs looks) instead of letting the model choose; with --guided'),
	}),
	run: async (i, ctx) => {
		if (i.guided) {
			const g = await guidedPlan(projectDir(i.project), { url: i.url, model: i.model, rounds: i.rounds, dryRun: i.dryRun, style: i.look, onStage: (n, l) => ctx.progress?.(`${n}: ${l}`) });
			return { data: { ok: !!g.written, ...g }, text: [`${g.model}, guided`, ...g.stages.map((st) => `${st.name} (${st.seconds} s)${st.notes.length ? `: ${st.notes.join('; ')}` : ''}`), g.written ? `wrote ${g.written}` : 'nothing written'].join('\n'), code: g.written ? 0 : 1 };
		}
		const r = await plan(projectDir(i.project), { url: i.url, model: i.model, rounds: i.rounds, dryRun: i.dryRun, onRound: (n, ps) => ctx.progress?.(`round ${n}: ${ps.length} problems`) });
		const left = r.rounds.at(-1)?.problems ?? [];
		const shots = r.video ? r.video.shots.map((s) => `  ${s.id.padEnd(14)} ${s.type.padEnd(10)} ${s.beats} beats`).join('\n') : '';
		return { data: { ok: !left.length && !!r.video, ...r }, text: [`${r.model}, ${r.rounds.length} round${r.rounds.length > 1 ? 's' : ''}, ${r.seconds} s`, shots, ...r.rounds.flatMap((x) => x.repaired).map((x) => `repaired: ${x}`), r.written ? `wrote ${r.written}${r.backup ? ` (the file before: ${r.backup})` : ''}` : r.video ? 'not written (--dry-run)' : 'nothing usable came back', ...(left.length ? ['still found:', ...left.map((p) => `  ${p}`)] : ['No problems found. Next: mgs storyboard, then mgs render.'])].filter(Boolean).join('\n'), code: left.length || !r.video ? 1 : 0 };
	},
}));

COMMANDS.unshift(command({
	name: 'guide', summary: 'how to make a video with mgs: start here (topics: spec, 3d, scenes, assets, props, craft, checks, all)', args: ['topic'],
	input: z.strictObject({ topic: z.enum(TOPICS).optional().describe('one chapter; without it, the overview') }),
	run: async (i) => { const text = guide(i.topic); return { data: { topic: i.topic ?? 'overview', markdown: text }, text, code: 0 }; },
}));

COMMANDS.splice(1, 0,
	command({
		name: 'projects', summary: 'the projects in the projects folder, most recently changed first',
		input: z.strictObject({}),
		run: async () => { const ps = projects(); return { data: { folder: PROJECTS, projects: ps }, text: ps.length ? ps.map((x) => `${x.id.padEnd(24)} ${x.title} (${x.shots} shots, ${x.versions} versions, changed ${x.updated.slice(0, 16).replace('T', ' ')})`).join('\n') : `no projects yet in ${PROJECTS}: mgs new "<name>"`, code: 0 }; },
	}),
	command({
		name: 'new', summary: 'a new project in the projects folder, started like init', args: ['name'],
		input: z.strictObject({ name: z.string().min(1).max(40).describe('the product\'s name') }),
		run: async (i) => {
			const id = newId(i.name);
			const r = init(join(PROJECTS, id), { name: i.name });
			return { data: { id, ...r }, text: `${id}: ${r.dir}\nNext: mgs brief ${id} --text "..."`, code: 0 };
		},
	}),
);
COMMANDS.push(
	command({
		name: 'library', summary: 'search free assets on the internet: 3D models, HDRIs, materials, icons, fonts, shader code (only what may be sold)', args: ['words'],
		input: z.strictObject({ words: z.string().min(1).describe('what you are looking for, such as "office chair" or "rocket"'), kind: z.enum(KINDS).optional().describe('only this kind'), limit: z.int().min(1).max(100).optional().describe('how many; the default is 30') }),
		run: async (i) => {
			const r = await searchLibrary(i.words, { kind: i.kind, limit: i.limit });
			const lines = r.hits.map((h) => `${h.ref.padEnd(44)} ${h.kind.padEnd(8)} ${h.name}  [${h.source}, ${h.licence}]`);
			return { data: r, text: [...(lines.length ? lines : ['nothing found; try other words, or another kind']), ...(r.failed.length ? [`(not answering now: ${r.failed.join(', ')})`] : []), lines.length ? 'Use one: mgs use <project> <ref> --as <name>' : ''].filter(Boolean).join('\n'), code: 0 };
		},
	}),
	command({
		name: 'use', summary: 'add a library asset to a project under a name, fetched now and its licence checked', args: ['project', 'ref'], edits: true,
		input: z.strictObject({ project, ref: z.string().min(3).describe('the asset, as mgs library shows it, such as polyhaven:model/ArmChair_01 (add @2k for more detail)'), as: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).describe('the name scenes use for it'), dryRun }),
		run: async (i) => {
			const r = await useAsset(projectDir(i.project), i.ref, i.as, { dryRun: i.dryRun });
			return { data: r, text: [`${i.dryRun ? 'would add' : 'added'} "${i.as}": ${r.name}, from ${r.source} (${r.licence})`, r.credit && !/CC0|MIT|OFL|Apache|ISC|BSD/i.test(r.licence) ? `credit owed: ${r.credit}` : '', `use it in a scene: ${{ model: `<Model name="${i.as}" size={2} />`, hdri: `<Hdri name="${i.as}" />`, material: `<mesh><boxGeometry /><Material name="${i.as}" /></mesh>`, icon: `<Icon name="${i.as}" size={96} color={c.accent} />`, font: `<Title font="${r.family}" ... />`, glsl: `\${glsl('${i.as}')} in a shader` }[r.kind]}`].filter(Boolean).join('\n'), code: 0 };
		},
	}),
	command({
		name: 'assets', summary: 'the library assets a project uses, their licences, and the credits a video owes', args: ['project'],
		input: z.strictObject({ project }),
		run: async (i) => {
			const r = assetReport(projectDir(i.project));
			return { data: r, text: [...(r.assets.length ? r.assets.map((a) => `${a.name.padEnd(16)} ${a.ref}  [${a.source ?? '?'}, ${a.licence}]`) : ['no library assets: mgs library <words>, then mgs use']), ...(r.credits.length ? ['', 'Credits the video owes (put them in the post or the description):', ...r.credits.map((x) => `  ${x}`)] : [])].join('\n'), code: 0 };
		},
	}),
	command({
		name: 'direct', summary: 'the director: edits the plan\'s timing as top editors would (lengths that vary, no dead holds, heroes held, the end resolved) and says why', args: ['project'], edits: true,
		input: z.strictObject({ project, dryRun }),
		run: async (i) => {
			const dir = projectDir(i.project);
			const r = await directProject(dir, { dryRun: i.dryRun });
			const lines = [...r.changes.map((c) => `${c.shot}: ${c.from} -> ${c.to} beats: ${c.why} (craft: ${c.craft})`), ...r.grounds.map((g) => `${g.shot}: ground ${g.from} -> ${g.to}: ${g.why} (craft: ${g.craft})`)];
			return { data: r, text: lines.length ? [...lines, i.dryRun ? '(nothing written: --dry-run)' : `wrote ${r.file}`].join('\n') : 'Nothing to change.', code: 0 };
		},
	}),
	command({
		name: 'craft', summary: 'what top editors and motion designers do at one decision, and why: transition, pace, entrance, camera, light...', args: ['decisions'],
		input: z.strictObject({ decisions: z.string().optional().describe(`one decision, or several joined by commas: ${Object.entries(DECISIONS).map(([k, v]) => `${k} (${v})`).join('; ')}`), sources: z.boolean().optional().describe('say where each entry comes from'), look: z.enum(Object.keys(LOOKS) as [LookId, ...LookId[]]).optional().describe('only what holds for a film in this look (mgs looks); some entries are true of some looks only') }),
		run: async (i) => {
			const asked = (i.decisions ?? '').split(/[\s,]+/).filter(Boolean);
			const unknown = asked.filter((d) => !(d in DECISIONS));
			if (unknown.length) throw new SpecError([{ path: 'decisions', problem: `no decision called ${unknown.join(', ')}`, fix: `use: ${Object.keys(DECISIONS).join(', ')}` }]);
			const decisions = (asked.length ? asked : Object.keys(DECISIONS)) as Decision[];
			const entries = craftFor(...decisions).filter((e) => holdsFor(e, i.look));
			return { data: { decisions, entries }, text: craftGuide(decisions, { sources: i.sources, look: i.look }), code: 0 };
		},
	}),
	command({
		name: 'looks', summary: 'the style library: the looks, and the options to mix your own (medium, world, type, pace, cut, camera, texture)',
		input: z.strictObject({}),
		run: async () => {
			const used = looksUsed();
			const text = [looksGuide(), '', used.length ? `Used lately: ${used.map((u) => u.look).join(', ')}. Choose for the brief, not by habit.` : '', 'Set it in video.json: "style": {"look": "<id>"}; mix with "mix": {"type": "serif", "pace": "burst"}. For a style that is not here: mgs guide style.'].filter(Boolean).join('\n');
			return { data: { looks: LOOKS, used }, text, code: 0 };
		},
	}),
	command({
		name: 'props', summary: 'the prop templates: everyday 3D objects to start from (trophy, gift, lock, rocket, chart...)',
		input: z.strictObject({}),
		run: async () => { const ts = templates(); return { data: { templates: ts }, text: [...ts.map((t) => `${t.name.padEnd(12)} ${t.about}`), '', 'Copy one: mgs prop <project> <name> --from <template>; then change its colours, text and sizes, and mgs look at it.'].join('\n'), code: 0 }; },
	}),
	command({
		name: 'prop', summary: 'start a 3D prop in the project from a template (props/<name>.json)', args: ['project', 'name'], edits: true,
		input: z.strictObject({ project, name: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).describe('the prop\'s name, used by prop shots and <Prop name>'), from: z.string().describe('a template, as mgs props lists them'), force: z.boolean().optional().describe('replace a prop of that name'), dryRun }),
		run: async (i) => { const r = propFrom(projectDir(i.project), i.name, i.from, { dryRun: i.dryRun, force: i.force }); return { data: r, text: `${i.dryRun ? 'would write' : 'wrote'} ${r.file}\nNext: edit it (mgs guide props), then mgs look ${i.project} ${i.name}`, code: 0 }; },
	}),
	command({
		name: 'make', summary: 'make a 3D prop with a model from a line about what it should be (the local one, or any OpenAI-compatible endpoint)', args: ['project', 'name'], edits: true, long: true,
		input: z.strictObject({ project, name: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).describe('the prop\'s name'), about: z.string().min(3).max(300).describe('what it should be, such as "a steaming coffee cup"'), url: z.url().optional().describe('an OpenAI-compatible endpoint; the default is MGS_MODEL_URL, else the local model'), model: z.string().optional(), rounds: z.int().min(1).max(6).optional(), force: z.boolean().optional().describe('replace a prop of that name (the old one is kept in history/files/)'), dryRun }),
		run: async (i, ctx) => {
			const r = await makeProp(projectDir(i.project), i.name, i.about, { url: i.url, model: i.model, rounds: i.rounds, dryRun: i.dryRun, force: i.force, onRound: (n, ps) => ctx.progress?.(`round ${n}: ${ps.length} problems`) });
			const left = r.rounds.at(-1)?.problems ?? [];
			return { data: { ok: !!r.written && !left.length, ...r }, text: [`${r.model}, ${r.rounds.length} round${r.rounds.length > 1 ? 's' : ''}, ${r.seconds} s`, r.written ? `wrote ${r.written}\nNext: mgs look ${i.project} ${i.name}` : 'nothing usable came back', ...left.map((p) => `  ${p}`)].join('\n'), code: r.written ? 0 : 1 };
		},
	}),
	command({
		name: 'look', summary: 'see a prop from eight sides in the studio, in the brand\'s colours: look before you use it', args: ['project', 'name'],
		input: z.strictObject({ project, name: z.string().describe('the prop'), out: z.string().optional().describe('the picture to write; the default is props/<name>-look.jpg'), backdrop: z.enum(['brand', 'paper', 'ink']).optional().describe('the studio wall; the default is paper'), software }),
		run: async (i) => { const r = await look(projectDir(i.project), i.name, { out: i.out && resolve(i.out), backdrop: i.backdrop, gl: glOf(i.software) }); return { data: r, text: `${r.sheet}\n  ${r.views} views, one whole turn. Open it and check: parts that float or cut into each other, sizes, colours, anything that reads wrong.`, code: 0 }; },
	}),
	command({
		name: 'history', summary: 'every version of a project\'s files, newest first: each edit keeps the one before', args: ['project'],
		input: z.strictObject({ project }),
		run: async (i) => { const vs = versions(projectDir(i.project)); return { data: { versions: vs }, text: vs.length ? vs.map((v) => `${v.id}  ${v.at.slice(0, 19).replace('T', ' ')}  ${v.what}  (${v.files.join(', ')})`).join('\n') : 'no versions yet: they are kept before each edit', code: 0 }; },
	}),
	command({
		name: 'restore', summary: 'bring back a version of the project\'s files (what is there now is kept first)', args: ['project', 'version'],
		input: z.strictObject({ project, version: z.string().regex(/^\d{4}$/).describe('the version, as mgs history lists it') }),
		run: async (i) => { const r = restore(projectDir(i.project), i.version); return { data: r, text: `brought back version ${r.restored.id} (${r.restored.what}); what was there is version ${r.kept?.id ?? 'none'}`, code: 0 }; },
	}),
	command({
		name: 'save', summary: 'write one of the project\'s files after checking it: video.json, brand.json, brief.md or screens.json', args: ['project'], edits: true,
		input: z.strictObject({ project, file: z.enum(KEPT).describe('which file'), text: z.string().min(1).describe('its whole new content'), dryRun }),
		run: async (i) => { const r = save(projectDir(i.project), i.file, i.text, { dryRun: i.dryRun }); return { data: r, text: `${i.dryRun ? 'would write' : 'wrote'} ${r.file}`, code: 0 }; },
	}),
);

export const commandNamed = (name: string) => COMMANDS.find((c) => c.name === name);

// ---------------------------------------------------------------- describing inputs
export interface Field { name: string; kind: 'string' | 'number' | 'boolean' | 'list' | 'choice'; required: boolean; description: string; choices?: string[] }
type Def = { type: string; innerType?: z.ZodType; element?: z.ZodType; entries?: Record<string, string> };
const defOf = (t: z.ZodType) => (t as unknown as { _zod: { def: Def } })._zod.def;
/** A command's input as plain fields, for the CLI's flags and help. */
export function fieldsOf(c: Command): Field[] {
	return Object.entries(c.input.shape).map(([name, t]) => {
		let type = t as z.ZodType;
		let required = true;
		const description = type.description ?? '';
		while (['optional', 'default', 'nullable'].includes(defOf(type).type)) { required = false; type = defOf(type).innerType!; }
		const d = defOf(type);
		const enumOf = (x: Def) => (x.type === 'enum' ? Object.values(x.entries!) : undefined);
		if (d.type === 'array') return { name, kind: 'list', required, description: description || (type.description ?? ''), choices: enumOf(defOf(d.element!)) };
		if (d.type === 'enum') return { name, kind: 'choice', required, description, choices: enumOf(d) };
		return { name, kind: d.type === 'number' || d.type === 'int' ? 'number' : d.type === 'boolean' ? 'boolean' : 'string', required, description };
	});
}

/** Problems with an input, one line each, saying which field and why. */
export const inputProblems = (e: z.ZodError) => e.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`);
