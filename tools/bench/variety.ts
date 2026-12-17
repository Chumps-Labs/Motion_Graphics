// Variety (M5.5, after the owner found every film in one look): does the harness let a model make different films?
//
//   node tools/bench/variety.ts looks <project> <out>   the same film drawn in every look: a storyboard strip each
//   node tools/bench/variety.ts plan <round> [brief]    the local model plans each bench brief (guided) and picks its look
//   node tools/bench/variety.ts page <round|out>        index.html: each film's look, the model's reason, and its strip
//
// Pages show what was chosen and how it looks, never a score: the owner is the only judge.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const REPO = join(import.meta.dirname, '..', '..');
const BRIEFS = join(REPO, 'bench', 'briefs');
const ROOT = process.env.MGS_BENCH ?? 'D:/MotionSaaS/bench';
const env = { ...process.env, TEMP: 'D:\\MotionSaaS\\tmp', TMP: 'D:\\MotionSaaS\\tmp' };
const mgs = (args: string[]) => spawnSync(process.execPath, [join(REPO, 'apps', 'cli', 'src', 'main.ts'), ...args, '--json'], { env, encoding: 'utf8', maxBuffer: 64e6 });
const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
const LOOKS = ['gallery', 'night-ui', 'neon', 'gradient-pop', 'colour-block', 'manifesto', 'type-essay', 'hardware-night', 'warm-material', 'signal', 'playful', 'burst'];

function strip(dir: string): string | undefined {
	const r = mgs(['storyboard', dir, '--strip', '4', '--format', '16:9']);
	if (r.status !== 0 && r.status !== 1) console.log(`  storyboard: exit ${r.status} ${r.stderr.slice(-400)}`);
	const sheet = join(dir, 'storyboard', 'storyboard.jpg');
	return existsSync(sheet) ? sheet : undefined;
}

/** The same film in every look. */
function looks(project: string, out: string) {
	mkdirSync(out, { recursive: true });
	const rows: object[] = [];
	for (const look of LOOKS) {
		const dir = join(out, look);
		rmSync(dir, { recursive: true, force: true });
		// The project's own outputs stay behind; a captured screen called storyboard comes along.
		cpSync(project, dir, { recursive: true, filter: (p) => !/^(storyboard|history|out)([\\/]|$)/.test(relative(project, p)) });
		const v = json(join(dir, 'video.json'));
		v.style = { ...v.style, look };
		writeFileSync(join(dir, 'video.json'), JSON.stringify(v, null, 1));
		const t0 = Date.now();
		const sheet = strip(dir);
		console.log(`${look}: ${sheet ? 'drawn' : 'no sheet'} in ${Math.round((Date.now() - t0) / 1000)} s`);
		rows.push({ name: look, look, sheet });
	}
	writeFileSync(join(out, 'variety.json'), JSON.stringify(rows, null, 1));
}

/** The local model plans each brief and chooses its look. */
function plan(round: string, only?: string) {
	const briefs = readdirSync(BRIEFS).filter((b) => statSync(join(BRIEFS, b)).isDirectory() && (!only || b === only)).sort();
	const base = join(ROOT, round);
	mkdirSync(base, { recursive: true });
	const file = join(base, 'variety.json');
	const rows: Record<string, unknown>[] = existsSync(file) ? json(file) : [];
	for (const b of briefs) {
		const dir = join(base, b);
		if (!existsSync(dir)) cpSync(join(BRIEFS, b), dir, { recursive: true });
		// A brief planned again replaces its row.
		for (let i = rows.length - 1; i >= 0; i--) if (rows[i].name === b) rows.splice(i, 1);
		console.log(`== ${b}`);
		const t0 = Date.now();
		const r = mgs(['plan', dir, '--guided']);
		const seconds = Math.round((Date.now() - t0) / 1000);
		const g = existsSync(join(dir, 'guided.json')) ? json(join(dir, 'guided.json')) : { stages: [] };
		const style = g.stages.find((s: { name: string }) => s.name === 'style')?.output ?? {};
		const treatment = g.stages.find((s: { name: string }) => s.name === 'treatment')?.output ?? {};
		console.log(`  plan: exit ${r.status} in ${seconds} s; look ${style.look}${style.mix && Object.keys(style.mix).length ? ` mixed ${JSON.stringify(style.mix)}` : ''}`);
		const sheet = existsSync(join(dir, 'video.json')) ? strip(dir) : undefined;
		rows.push({ name: b, look: style.look, mix: style.mix, why: style.why, through: treatment.through, arc: treatment.arc, sheet, code: r.status, seconds, at: new Date().toISOString(), ...(r.status && r.status > 1 && { error: r.stderr.slice(-800) }) });
		writeFileSync(file, JSON.stringify(rows, null, 1));
	}
}

function page(where: string) {
	const base = existsSync(where) ? where : join(ROOT, where);
	const rows = json(join(base, 'variety.json')) as { name: string; look?: string; mix?: object; why?: string; through?: string; arc?: string; sheet?: string }[];
	const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
	const html = `<!doctype html><meta charset="utf-8"><title>Variety: ${esc(where)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;background:#f4f4f2;color:#16161a}h1{margin:0 0 6px}section{background:#fff;border:1px solid #e4e3df;border-radius:10px;padding:14px;margin:0 0 18px}h2{margin:0 0 4px;font-size:17px}.meta{color:#555;margin:0 0 10px}img{width:100%;border-radius:6px;display:block}</style>
<h1>Variety</h1><p class="meta">${rows.length} films. Each was drawn in the look named; the reason is the model's own where a model chose it. No scores: you are the judge.</p>
${rows.map((r) => `<section><h2>${esc(r.name)}: ${esc(r.look ?? 'no look')}${r.mix && Object.keys(r.mix).length ? ` <small>(mixed ${esc(JSON.stringify(r.mix))})</small>` : ''}</h2>${r.why ? `<p class="meta">${esc(r.why)}${r.through ? `<br>Through-line: ${esc(r.through)}` : ''}${r.arc ? `<br>Arc: ${esc(r.arc)}` : ''}</p>` : ''}${r.sheet ? `<img src="${esc(relative(base, r.sheet).replace(/\\/g, '/'))}">` : '<p class="meta">no storyboard</p>'}</section>`).join('\n')}`;
	writeFileSync(join(base, 'index.html'), html);
	console.log(join(base, 'index.html'));
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === 'looks' && a && b) looks(a, b);
else if (cmd === 'plan' && a) plan(a, b);
else if (cmd === 'page' && a) page(a);
else { console.log('usage: variety.ts looks <project> <out> | plan <round> [brief] | page <round|out>'); process.exit(2); }
