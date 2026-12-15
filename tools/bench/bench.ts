// The taste bench (M5.5): the same five briefs made by each model or agent, side by side, round after round.
//
//   node tools/bench/bench.ts new <round>             copy the briefs into D:\MotionSaaS\bench\<round>\<agent>\<brief>
//   node tools/bench/bench.ts qwen <round> [brief]    the local model plans each, then it is rendered
//   node tools/bench/bench.ts render <round> <agent>  render what an agent left unrendered
//   node tools/bench/bench.ts page <round>            index.html: every brief, every agent, with numbers
//
// Numbers on the page are counts, never scores: the owner is the only judge.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const REPO = join(import.meta.dirname, '..', '..');
const BRIEFS = join(REPO, 'bench', 'briefs');
const ROOT = process.env.MGS_BENCH ?? 'D:/MotionSaaS/bench';
export const AGENTS = ['qwen', 'sonnet'];
const briefs = () => readdirSync(BRIEFS).filter((b) => statSync(join(BRIEFS, b)).isDirectory()).sort();
const env = { ...process.env, TEMP: 'D:\\MotionSaaS\\tmp', TMP: 'D:\\MotionSaaS\\tmp' };
const mgs = (args: string[]) => spawnSync(process.execPath, [join(REPO, 'apps', 'cli', 'src', 'main.ts'), ...args, '--json'], { env, encoding: 'utf8', maxBuffer: 64e6 });
const log = (dir: string, entry: object) => {
	const f = join(dir, 'bench.json');
	const all = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [];
	writeFileSync(f, JSON.stringify([...all, { at: new Date().toISOString(), ...entry }], null, 1));
};
const data = (out: string) => { try { return JSON.parse(out); } catch { return { text: out.slice(-2000) }; } };

function newRound(round: string) {
	for (const agent of AGENTS) for (const b of briefs()) {
		const dir = join(ROOT, round, agent, b);
		if (existsSync(dir)) { console.log(`kept ${dir}`); continue; }
		mkdirSync(dir, { recursive: true });
		cpSync(join(BRIEFS, b), dir, { recursive: true });
		console.log(`made ${dir}`);
	}
}

function render(dir: string) {
	const t0 = Date.now();
	const r = mgs(['render', dir, '--format', '16:9', '--out', join(dir, 'out'), '--force']);
	const d = data(r.stdout);
	log(dir, { step: 'render', code: r.status, seconds: Math.round((Date.now() - t0) / 1000), errors: (d.findings ?? []).filter((f: { level: string }) => f.level === 'error').length, warnings: (d.findings ?? []).filter((f: { level: string }) => f.level === 'warning').length, stderr: r.stderr.slice(-1500) });
	console.log(`  render: exit ${r.status} in ${Math.round((Date.now() - t0) / 1000)} s`);
}

function qwen(round: string, only?: string) {
	for (const b of briefs().filter((x) => !only || x === only)) {
		const dir = join(ROOT, round, 'qwen', b);
		console.log(`== ${b}`);
		const t0 = Date.now();
		const r = mgs(['plan', dir]);
		const d = data(r.stdout);
		log(dir, { step: 'plan', code: r.status, seconds: Math.round((Date.now() - t0) / 1000), rounds: d.rounds?.length, left: d.rounds?.at(-1)?.problems ?? [], stderr: r.stderr.slice(-1500) });
		console.log(`  plan: exit ${r.status} in ${Math.round((Date.now() - t0) / 1000)} s`);
		if (existsSync(join(dir, 'video.json'))) render(dir);
	}
}

/** What a film is made of, counted: never a verdict. */
function counts(dir: string) {
	const f = join(dir, 'video.json');
	if (!existsSync(f)) return null;
	const v = JSON.parse(readFileSync(f, 'utf8')) as { music?: { bpm?: number }; shots: { type: string; beats: number; look?: string; scene?: string }[] };
	const bpm = v.music?.bpm ?? 120;
	const types: Record<string, number> = {};
	for (const s of v.shots) types[s.type] = (types[s.type] ?? 0) + 1;
	const three = v.shots.filter((s) => ['device', 'prop', 'ui-layers'].includes(s.type) || s.look === '3d').length;
	const seconds = v.shots.reduce((n, s) => n + s.beats, 0) * 60 / bpm;
	const lengths = [...new Set(v.shots.map((s) => s.beats))].length;
	return { shots: v.shots.length, seconds: Math.round(seconds * 10) / 10, types, three, custom: v.shots.filter((s) => s.type === 'custom').length, lengths, list: v.shots.map((s) => `${s.type}${s.scene ? `:${s.scene}` : ''} ${s.beats}`) };
}

function page(round: string) {
	const base = join(ROOT, round);
	const agents = AGENTS.filter((a) => existsSync(join(base, a)));
	const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
	const cell = (agent: string, b: string) => {
		const dir = join(base, agent, b);
		const out = join(dir, 'out');
		const video = existsSync(out) ? readdirSync(out).find((f) => f.endsWith('.mp4')) : undefined;
		const c = counts(dir);
		const runs = existsSync(join(dir, 'bench.json')) ? JSON.parse(readFileSync(join(dir, 'bench.json'), 'utf8')) as { step: string; seconds: number; code: number; errors?: number; warnings?: number; rounds?: number }[] : [];
		const plan = runs.filter((r) => r.step === 'plan').at(-1), rend = runs.filter((r) => r.step === 'render').at(-1);
		return `<td>${video ? `<video src="${esc(relative(base, join(out, video)).replace(/\\/g, '/'))}" controls preload="metadata"></video>` : '<div class="none">no film yet</div>'}
${c ? `<p><b>${c.shots} shots, ${c.seconds} s</b> · ${Object.entries(c.types).map(([k, n]) => `${k} ${n}`).join(', ')} · 3D ${c.three} · custom ${c.custom} · ${c.lengths} different lengths</p><p class="list">${c.list.map(esc).join(' → ')}</p>` : ''}
<p class="faint">${plan ? `planned in ${plan.seconds} s, ${plan.rounds ?? '?'} rounds; ` : ''}${rend ? `check: ${rend.errors ?? '?'} errors, ${rend.warnings ?? '?'} warnings` : ''}${existsSync(join(dir, 'REPORT.md')) ? ` · <a href="${esc(relative(base, join(dir, 'REPORT.md')).replace(/\\/g, '/'))}">its report</a>` : ''}</p></td>`;
	};
	const html = `<!doctype html><meta charset="utf-8"><title>Taste bench, ${esc(round)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;background:#f6f5f9;color:#17161c}table{border-collapse:separate;border-spacing:12px;width:100%}th{text-align:left;font-size:16px}td{background:#fff;border:1px solid #e6e4ec;border-radius:10px;padding:10px;vertical-align:top;width:${Math.floor(90 / Math.max(1, agents.length))}%}video{width:100%;border-radius:6px;background:#000}.none{aspect-ratio:16/9;display:grid;place-items:center;background:#ecebf1;color:#999;border-radius:6px}.list{font:12px ui-monospace,monospace;color:#555}.faint{color:#888;font-size:12px}h1{margin:0 0 4px}</style>
<h1>Taste bench, ${esc(round)}</h1><p>The same brief for each. Counts, not scores: you are the judge.</p>
<table><tr><th></th>${agents.map((a) => `<th>${esc(a)}</th>`).join('')}</tr>
${briefs().map((b) => `<tr><th>${esc(b)}</th>${agents.map((a) => cell(a, b)).join('')}</tr>`).join('\n')}</table>`;
	writeFileSync(join(base, 'index.html'), html);
	console.log(join(base, 'index.html'));
}

const [cmd, round, arg] = process.argv.slice(2);
if (!round) { console.log('node tools/bench/bench.ts new|qwen|render|page <round> [brief|agent]'); process.exit(2); }
if (cmd === 'new') newRound(round);
else if (cmd === 'qwen') qwen(round, arg);
else if (cmd === 'render') { for (const b of briefs()) { const dir = join(ROOT, round, arg, b); if (existsSync(join(dir, 'video.json')) && !existsSync(join(dir, 'out'))) { console.log(`== ${b}`); render(dir); } } }
else if (cmd === 'page') page(round);
