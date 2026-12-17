// The repair loop (plan §7): typed edits to video.json for what the checker finds, at most three rounds. Each edit says what it
// changed and why, and the file before the first edit is kept, so every repair can be undone. Only safe edits are made: more
// beats, or another backdrop. Words, custom scenes and anything else needing judgement are reported instead.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Gl } from '@mgs/engine';
import { parseWith, resolveLook, Video, type Brand } from '@mgs/spec';
import { check, type Finding } from './check.ts';
import { openProject } from './project.ts';
import { groundOf } from './direct.ts';

export type Edit =
	| { op: 'beats'; shot: string; from: number; to: number; why: string }
	| { op: 'backdrop'; shot: string; from: string; to: string; why: string };
export interface FixReport { rounds: { edits: Edit[]; found: number }[]; left: Finding[]; backup?: string }

const luminance = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** The backdrop whose best text colour stands out most. */
function clearest(brand: Brand, not: string): 'brand' | 'paper' | 'ink' {
	const ground = { brand: brand.colours.primary, paper: brand.colours.paper, ink: brand.colours.ink };
	const score = (g: string) => Math.max(contrast('#FFFFFF', g), contrast(brand.colours.ink, g));
	return (['ink', 'paper', 'brand'] as const).filter((k) => k !== not).sort((a, b) => score(ground[b]) - score(ground[a]))[0];
}

/** The edits for one round of findings. A shot is edited once per round; the next round checks again. */
function plan(video: Video, findings: Finding[], brand: Brand): Edit[] {
	const edits: Edit[] = [];
	const done = new Set<string>();
	const shot = (id?: string) => video.shots.find((s) => s.id === id);
	// Colour floods the frame: brand-colour grounds move to paper or ink (the end card keeps it) until they fit the budget.
	if (findings.some((f) => f.rule === 'colour-flood')) {
		const rest = video.shots.filter((s) => s.type !== 'end-card');
		const total = rest.reduce((n, s) => n + s.beats, 0);
		const { world } = resolveLook(video.style);
		let brand = rest.reduce((n, s) => n + (groundOf(s as { type: string; backdrop?: string }, world) === 'brand' ? s.beats : 0), 0);
		video.shots.forEach((s, i) => {
			if (brand / total <= world.flood || s.type === 'end-card' || s.type === 'custom' || groundOf(s as { type: string; backdrop?: string }, world) !== 'brand') return;
			const before = i ? groundOf(video.shots[i - 1] as { type: string; backdrop?: string }, world) : 'ink';
			edits.push({ op: 'backdrop', shot: s.id, from: 'brand', to: before === 'paper' ? 'ink' : 'paper', why: 'vivid colour floods the frame for too much of the film: grounds go neutral, the brand colour stays an accent' });
			done.add(s.id);
			brand -= s.beats;
		});
	}
	for (const f of findings) {
		const s = shot(f.shot);
		if (!s || s.type === 'custom' || done.has(s.id)) continue;
		if (f.rule === 'reading-time') {
			const need = Number(/add (\d+) beats/.exec(f.fix)?.[1] ?? 1);
			// Round up so that a reveal after it still lands on a downbeat.
			const i = video.shots.indexOf(s);
			const next = video.shots[i + 1];
			const end = video.shots.slice(0, i).reduce((n, x) => n + x.beats, 0) + s.beats + need;
			const round = next && ['ui', 'metric', 'end-card'].includes(next.type) ? (4 - (end % 4)) % 4 : 0;
			const to = Math.min(48, s.beats + need + round);
			if (to > s.beats) { edits.push({ op: 'beats', shot: s.id, from: s.beats, to, why: f.problem }); done.add(s.id); }
		} else if (f.rule === 'contrast' && 'backdrop' in s) {
			const from = s.backdrop ?? 'default';
			const to = clearest(brand, from);
			edits.push({ op: 'backdrop', shot: s.id, from, to, why: f.problem });
			done.add(s.id);
		} else if (f.rule === 'downbeat') {
			const i = video.shots.indexOf(s);
			const before = video.shots[i - 1];
			const start = video.shots.slice(0, i).reduce((n, x) => n + x.beats, 0);
			const add = (4 - (start % 4)) % 4;
			if (before && add && !done.has(before.id) && before.type !== 'custom') { edits.push({ op: 'beats', shot: before.id, from: before.beats, to: Math.min(48, before.beats + add), why: `so that "${s.id}" starts on a downbeat` }); done.add(before.id); }
		}
	}
	return edits;
}

/** Checks, repairs and checks again, up to three rounds. With `dryRun` nothing is written; the first round's edits are shown. */
export async function fix(path: string, o: { dryRun?: boolean; gl?: Gl } = {}): Promise<FixReport> {
	const dir = resolve(path);
	const file = join(dir, 'video.json');
	const report: FixReport = { rounds: [], left: [] };
	for (let round = 0; round < 3; round++) {
		const p = await openProject(dir);
		const findings = await check(p, p.video.formats, o.gl);
		const edits = plan(p.video, findings.filter((f) => f.level === 'error' || f.rule === 'downbeat'), p.brand);
		report.left = findings;
		if (!edits.length) break;
		report.rounds.push({ edits, found: findings.length });
		if (o.dryRun) break;
		// Edit the file as written, so the agent's own layout and fields stay as they were.
		const raw = JSON.parse(readFileSync(file, 'utf8')) as { shots: { id: string; beats?: number; backdrop?: string }[] };
		for (const e of edits) {
			const s = raw.shots.find((x) => x.id === e.shot)!;
			if (e.op === 'beats') s.beats = e.to;
			else s.backdrop = e.to;
		}
		parseWith(Video, raw); // an edit must never break the spec
		if (!report.backup) {
			report.backup = join(dir, 'video.before-fix.json');
			if (!existsSync(report.backup)) copyFileSync(file, report.backup);
		}
		writeFileSync(file, `${JSON.stringify(raw, null, 2)}\n`);
	}
	return report;
}
