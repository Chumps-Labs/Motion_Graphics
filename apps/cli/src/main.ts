#!/usr/bin/env node
// mgs: the command line, made from the studio's list of commands, so it says and takes exactly what the MCP server and the REST
// API do. Exit codes: 0 done, 1 the project has problems, 2 wrong usage, 3 something broke.
import { parseArgs } from 'node:util';
import { SpecError } from '@mgs/spec';
import { COMMANDS, commandNamed, fieldsOf, inputProblems, type Command, type Field } from '@mgs/studio';

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const usage = (c: Command) => `mgs ${c.name}${(c.args ?? []).map((a) => ` <${a}>`).join('')}`;

function help(c?: Command): string {
	if (!c) {
		const width = Math.max(...COMMANDS.map((x) => usage(x).length));
		return ['mgs: launch videos, motion graphics in 2D and 3D, from a JSON file', '', ...COMMANDS.map((x) => `  ${usage(x).padEnd(width)}   ${x.summary}`),
			`  ${'mgs mcp'.padEnd(width)}   every command as a tool for MCP clients, over stdio`, `  ${'mgs serve [--port 5110]'.padEnd(width)}   every command over HTTP on 127.0.0.1, for programs`, `  ${'mgs web [--port 5100]'.padEnd(width)}   the web app, from a brief to a downloaded video, on 127.0.0.1`, '',
			'Every command takes --json (one JSON document on stdout) and --help. Start with: mgs guide',
			'Exit codes: 0 done, 1 the project has problems, 2 wrong usage, 3 something broke.'].join('\n');
	}
	const flags = fieldsOf(c).filter((f) => !(c.args ?? []).includes(f.name));
	const flag = (f: Field) => `${f.name === 'out' ? '-o, ' : ''}--${kebab(f.name)}${f.kind === 'boolean' ? '' : f.kind === 'list' ? ' a,b' : f.kind === 'number' ? ' <n>' : ` <${f.choices?.join('|') ?? 'text'}>`}`;
	const width = Math.max(0, ...flags.map((f) => flag(f).length));
	return [usage(c), `  ${c.summary}`, '', ...fieldsOf(c).filter((f) => (c.args ?? []).includes(f.name)).map((f) => `  <${f.name}>  ${f.description}`), ...(flags.length ? ['', 'Options', ...flags.map((f) => `  ${flag(f).padEnd(width)}   ${f.description}${f.choices ? ` (${f.choices.join(', ')})` : ''}${f.required ? ' (required)' : ''}`)] : []), '  --json   one JSON document on stdout'].join('\n');
}

class Usage extends Error {}
const [name, ...rest] = process.argv.slice(2);
const c = name && !name.startsWith('-') ? commandNamed(name) : undefined;
const json = process.argv.includes('--json');

async function main(): Promise<number | 'serving'> {
	if (!name || name === '--help' || name === '-h') { process.stdout.write(`${help()}\n`); return name ? 0 : 2; }
	// These two serve the commands rather than being one; they keep running until stopped.
	if (name === 'mcp') { const { serveMcp } = await import('@mgs/server/mcp'); await serveMcp(); return 'serving'; }
	if (name === 'serve') {
		const at = rest.indexOf('--port');
		const port = at >= 0 ? Number(rest[at + 1]) : 5110;
		if (!(port >= 5100 && port <= 5199)) throw new Usage('--port: a port from 5100 to 5199');
		const { serveRest } = await import('@mgs/server/rest');
		process.stdout.write(`${(await serveRest(port)).url}\n  GET it for the commands; POST /v1/<command> to run one. Stop with Ctrl+C.\n`);
		return 'serving';
	}
	if (name === 'web') {
		const at = rest.indexOf('--port');
		const port = at >= 0 ? Number(rest[at + 1]) : 5100;
		if (!(port >= 5100 && port <= 5199)) throw new Usage('--port: a port from 5100 to 5199');
		const { serveWeb } = await import('@mgs/server/web');
		process.stdout.write(`${(await serveWeb(port)).url}\n  The web app: open it in a browser. Its API is under /v1, as with mgs serve. Stop with Ctrl+C.\n`);
		return 'serving';
	}
	if (!c) throw new Usage(`Unknown command "${name}"`);
	const fields = fieldsOf(c);
	let parsed: ReturnType<typeof parseArgs>;
	try {
		parsed = parseArgs({
			args: rest, allowPositionals: true,
			options: Object.fromEntries([['json', { type: 'boolean' }], ['help', { type: 'boolean', short: 'h' }], ...fields.map((f) => [kebab(f.name), { type: f.kind === 'boolean' ? 'boolean' : 'string', ...(f.name === 'out' ? { short: 'o' } : {}) }])]) as never,
		});
	} catch (e) { throw new Usage((e as Error).message); }
	if (parsed.values.help) { process.stdout.write(`${help(c)}\n`); return 0; }
	const input: Record<string, unknown> = {};
	(c.args ?? []).forEach((a, i) => { if (parsed.positionals[i] !== undefined) input[a] = parsed.positionals[i]; });
	if (parsed.positionals.length > (c.args ?? []).length) throw new Usage(`Too many arguments: ${usage(c)}`);
	for (const f of fields) {
		const v = parsed.values[kebab(f.name)];
		if (v === undefined) continue;
		input[f.name] = f.kind === 'number' ? Number(v) : f.kind === 'list' ? String(v).split(',') : v;
	}
	const ok = c.input.safeParse(input);
	if (!ok.success) throw new Usage(`${inputProblems(ok.error).join('\n')}\n\n${help(c)}`);
	const r = await c.run(ok.data, { progress: (line) => { if (process.stderr.isTTY) process.stderr.write(`\r${line} \x1b[K`); } });
	if (process.stderr.isTTY) process.stderr.write('\r\x1b[K');
	process.stdout.write(`${json ? JSON.stringify(r.data, null, 1) : r.text}\n`);
	return r.code;
}

main().then((code) => { if (code !== 'serving' && !c?.serves) process.exitCode = code; }, (e: unknown) => {
	const say = (data: unknown, text: string) => process.stdout.write(`${json ? JSON.stringify(data, null, 1) : text}\n`);
	if (e instanceof SpecError) {
		say({ ok: false, problems: e.problems }, e.problems.map((p) => `${p.path}: ${p.problem}${p.fix ? `\n  fix: ${p.fix}` : ''}`).join('\n'));
		process.exitCode = 1;
	} else if (e instanceof Usage) {
		if (json) say({ ok: false, usage: e.message }, '');
		process.stderr.write(`${e.message}\nRun mgs --help.\n`);
		process.exitCode = 2;
	} else {
		if (json) say({ ok: false, error: (e as Error).message }, '');
		process.stderr.write(`${(e as Error).stack ?? e}\n`);
		process.exitCode = 3;
	}
});
