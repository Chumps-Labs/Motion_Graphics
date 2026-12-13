#!/usr/bin/env node
// mgs: the command line. Thin: it parses arguments, calls the studio package and prints.
// Exit codes: 0 done, 1 the project has problems, 2 wrong usage, 3 something broke.
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { Format, SpecError } from '@mgs/spec';
import { captureUrl, checkProject, fix, inspect, render, schemas, sheet, still, type Finding } from '@mgs/studio';

const HELP = `mgs: launch videos from a JSON file

  mgs capture <url> <project>             a public page becomes a screen (--name home), and a first brand kit
  mgs check <project>                     find problems before rendering
  mgs fix <project>                       repair what the check finds, where it's safe (--dry-run to see)
  mgs render <project>                    check, then render every format
  mgs still <project> --at 4.5 -o a.jpg   one frame as a picture
  mgs sheet <project> -o a.jpg            many moments in one picture (--from 2 --to 4 --every 0.1, or --cuts)
  mgs inspect <project>                   shots, screens and the region names a spec can use
  mgs schema [video|brand]                the JSON Schema of video.json or brand.json

Options
  --format 16:9[,9:16]   only these formats
  --draft                faster and rougher: no motion blur
  --out, -o <path>       output folder (render) or file (still)
  --software             draw without the GPU (slower, the same everywhere)
  --workers <n>          number of browsers to draw with
  --no-cache             draw everything again
  --force                render even if the check finds errors
  --json                 one JSON document on stdout

A project is a folder with video.json, brand.json and, for product shots, screens.json. Custom shots are scenes/*.tsx: see docs/scenes.md.
For an example, see examples/tallyport.`;

class Usage extends Error {}
const { values: o, positionals } = (() => {
	try {
		return parseArgs({
			allowPositionals: true,
			options: {
				format: { type: 'string' }, draft: { type: 'boolean' }, out: { type: 'string', short: 'o' }, at: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' }, every: { type: 'string' }, columns: { type: 'string' }, software: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, name: { type: 'string' }, 'allow-local': { type: 'boolean' }, cuts: { type: 'boolean' },
				workers: { type: 'string' }, 'no-cache': { type: 'boolean' }, force: { type: 'boolean' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
			},
		});
	} catch (e) {
		process.stderr.write(`${(e as Error).message}\nRun mgs --help.\n`);
		process.exit(2);
	}
})();

const [command, target] = positionals;
const number = (name: 'at' | 'workers' | 'from' | 'to' | 'every' | 'columns') => {
	const n = Number(o[name]);
	if (o[name] !== undefined && !Number.isFinite(n)) throw new Usage(`--${name} needs a number`);
	return o[name] === undefined ? undefined : n;
};
const project = () => {
	if (!target) throw new Usage(`Which project? For example: mgs ${command} examples/tallyport`);
	return resolve(target);
};
const formats = o.format?.split(',').map((f) => {
	const r = Format.safeParse(f);
	if (!r.success) { process.stderr.write(`Unknown format "${f}". Use one of: ${Format.options.join(', ')}\n`); process.exit(2); }
	return r.data;
});
const gl = o.software ? 'software' : undefined;

const print = (data: unknown, human: string) => process.stdout.write(`${o.json ? JSON.stringify(data, null, 1) : human}\n`);
const list = (fs: Finding[]) => fs.map((f) => `${f.level === 'error' ? 'ERROR  ' : 'warning'} ${f.format}  ${f.shot ? `${f.shot}${f.at !== undefined ? ` at ${f.at.toFixed(1)} s` : ''}: ` : ''}${f.problem}\n        fix: ${f.fix}`).join('\n');
const failed = (fs: Finding[]) => fs.some((f) => f.level === 'error');

async function main(): Promise<number> {
	if (o.help || !command) { process.stdout.write(`${HELP}\n`); return command || o.help ? 0 : 2; }
	switch (command) {
		case 'check': {
			const findings = await checkProject(project(), formats, gl);
			print({ ok: !failed(findings), findings }, findings.length ? list(findings) : 'No problems found.');
			return failed(findings) ? 1 : 0;
		}
		case 'fix': {
			const r = await fix(project(), { dryRun: o['dry-run'], gl });
			const edits = r.rounds.flatMap((x, i) => x.edits.map((e) => `round ${i + 1}: ${e.shot}: ${e.op} ${e.from} -> ${e.to}, because ${e.why}`));
			print(r, [edits.length ? edits.join('\n') : 'Nothing to repair.', r.backup ? `the file before: ${r.backup}` : '', r.left.length ? `still found:\n${list(r.left)}` : 'No problems left.'].filter(Boolean).join('\n'));
			return failed(r.left) ? 1 : 0;
		}
		case 'render': {
			const r = await render(project(), {
				formats, gl, quality: o.draft ? 'draft' : 'final', out: o.out && resolve(o.out), workers: number('workers'), cache: !o['no-cache'], force: o.force,
				onProgress: (f, d, t) => { if (process.stderr.isTTY) process.stderr.write(`\r${f}  ${d}/${t} chunks `); },
			});
			if (process.stderr.isTTY) process.stderr.write('\r\x1b[K');
			const done = r.videos.map((v) => `${v.out}\n  ${v.format}, ${v.seconds} s to render, ${v.cached} of ${v.chunks} chunks from the cache, ${v.lufs} LUFS`).join('\n');
			print({ ok: !failed(r.findings) && r.videos.length > 0, ...r }, [list(r.findings), done || 'Not rendered: fix the errors above, or use --force.'].filter(Boolean).join('\n'));
			return failed(r.findings) ? 1 : 0;
		}
		case 'still': {
			if (!o.out) throw new Usage('Where to? Add -o frame.jpg');
			const r = await still(project(), number('at') ?? 0, { format: formats?.[0], out: resolve(o.out), gl });
			print(r, `${r.out} (shot "${r.shot}" at ${r.at.toFixed(2)} s)`);
			return 0;
		}
		case 'sheet': {
			if (!o.out) throw new Usage('Where to? Add -o sheet.jpg');
			const r = await sheet(project(), { from: number('from'), to: number('to'), every: number('every'), cuts: o.cuts, columns: number('columns'), format: formats?.[0], out: resolve(o.out), gl });
			print(r, [r.out, ...r.rows.map((x, i) => `  row ${i + 1}  ${x.at.map((t) => t.toFixed(2)).join('  ')}  ${x.shot}`)].join('\n'));
			return 0;
		}
		case 'capture': {
			const where = positionals[2];
			if (!target || !where) throw new Usage('Which page, and into which project? For example: mgs capture https://example.com my-project');
			const r = await captureUrl(target, resolve(where), { name: o.name, allowLocal: o['allow-local'] });
			print(r, [`captured ${target} as screen "${r.screen}" in ${r.folder}`, `regions: ${r.regions.join(', ') || 'none'}`, `brand: ${r.brand.name}, ${Object.entries(r.brand.colours).map(([k, v]) => `${k} ${v}`).join(', ')}`, ...r.notes.map((n) => `note: ${n}`)].join('\n'));
			return 0;
		}
		case 'inspect': {
			const r = await inspect(project());
			print(r, [`${r.title}: ${r.seconds} s at ${r.bpm} BPM, ${r.formats.join(' and ')}`, ...r.shots.map((s) => `  ${s.start.toFixed(2).padStart(6)} - ${s.end.toFixed(2).padStart(6)} s  ${s.type.padEnd(10)} ${s.id}`), ...Object.entries(r.screens).map(([n, s]) => `screen "${n}" (${s.size}): ${s.regions.join(', ')}`)].join('\n'));
			return 0;
		}
		case 'schema': {
			const name = (target ?? 'video') as keyof typeof schemas;
			if (!schemas[name]) throw new Usage('Schemas: video, brand');
			process.stdout.write(`${JSON.stringify(schemas[name](), null, 1)}\n`);
			return 0;
		}
		default: throw new Usage(`Unknown command "${command}"`);
	}
}

main().then((code) => { process.exitCode = code; }, (e: unknown) => {
	if (e instanceof SpecError) {
		print({ ok: false, problems: e.problems }, e.problems.map((p) => `${p.path}: ${p.problem}${p.fix ? `\n  fix: ${p.fix}` : ''}`).join('\n'));
		process.exitCode = 1;
	} else if (e instanceof Usage) {
		process.stderr.write(`${e.message}\nRun mgs --help.\n`);
		process.exitCode = 2;
	} else {
		if (o.json) print({ ok: false, error: (e as Error).message }, '');
		process.stderr.write(`${(e as Error).stack ?? e}\n`);
		process.exitCode = 3;
	}
});
