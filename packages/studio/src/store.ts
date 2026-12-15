// Where projects live, every version of their files, and the queue that runs long jobs. The web app and the API use these;
// agents get them as commands too.
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { HOME_DIR } from '@mgs/engine';
import { Brand, parseWith, Screens, SpecError, Video } from '@mgs/spec';

/** The projects made in the web app; agents may keep theirs anywhere. */
export const PROJECTS = join(HOME_DIR, 'projects');

// ---------------------------------------------------------------- versions
/** The files a version keeps: what a person or an agent writes. Pictures and renders are made again from these. */
export const KEPT = ['video.json', 'brand.json', 'brief.md', 'screens.json'] as const;
export type Kept = (typeof KEPT)[number];

export interface Version { id: string; at: string; what: string; files: string[] }

/** Keeps the project's files as they are now, before something changes them. Returns the version, or null if there was nothing. */
export function keep(dir: string, what: string): Version | null {
	const files = Object.fromEntries(KEPT.filter((f) => existsSync(join(dir, f))).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
	if (!Object.keys(files).length) return null;
	const history = join(dir, 'history');
	mkdirSync(history, { recursive: true });
	const last = versions(dir)[0];
	// The same files twice in a row make no new version.
	if (last && JSON.stringify(JSON.parse(readFileSync(join(history, `${last.id}.json`), 'utf8')).files) === JSON.stringify(files)) return last;
	const n = String(readdirSync(history).filter((x) => x.endsWith('.json')).length + 1).padStart(4, '0');
	const v: Version = { id: n, at: new Date().toISOString(), what, files: Object.keys(files) };
	writeFileSync(join(history, `${n}.json`), JSON.stringify({ ...v, files }, null, 1));
	return v;
}

/**
 * Keeps a copy of a file that is about to be replaced and that versions don't hold (a logo, a screenshot, a prop), in
 * history/files/, named by when. Returns where it went, or null if there was nothing to keep.
 */
export function stash(dir: string, file: string): string | null {
	const from = join(dir, file);
	if (!existsSync(from)) return null;
	const to = join(dir, 'history', 'files', `${new Date().toISOString().replace(/[:.]/g, '-')}-${file.replace(/[\\/]/g, '_')}`);
	mkdirSync(join(to, '..'), { recursive: true });
	copyFileSync(from, to);
	return to;
}

/** The project's versions, newest first. */
export function versions(dir: string): Version[] {
	const history = join(dir, 'history');
	if (!existsSync(history)) return [];
	return readdirSync(history).filter((x) => /^\d{4}\.json$/.test(x)).sort().reverse().map((x) => {
		const v = JSON.parse(readFileSync(join(history, x), 'utf8')) as Version & { files: Record<string, string> };
		return { id: v.id, at: v.at, what: v.what, files: Object.keys(v.files) };
	});
}

/** Brings a version back. What was there is kept first, so bringing a version back can itself be undone. */
export function restore(dir: string, id: string): { restored: Version; kept: Version | null } {
	const file = join(dir, 'history', `${id}.json`);
	if (!existsSync(file)) throw new SpecError([{ path: 'history', problem: `no version ${id}`, fix: 'mgs history <project> lists them' }]);
	const v = JSON.parse(readFileSync(file, 'utf8')) as Version & { files: Record<string, string> };
	const kept = keep(dir, `before bringing back version ${id}`);
	for (const [f, text] of Object.entries(v.files)) writeFileSync(join(dir, f), text);
	return { restored: { id: v.id, at: v.at, what: v.what, files: Object.keys(v.files) }, kept };
}

/** Writes one of the project's files, after checking it, and keeps the version before. */
export function save(dir: string, file: Kept, text: string, o: { dryRun?: boolean; what?: string } = {}): { file: string; kept: Version | null } {
	const json = () => { try { return JSON.parse(text); } catch (e) { throw new SpecError([{ path: file, problem: `not valid JSON: ${(e as Error).message}` }]); } };
	if (file === 'video.json') parseWith(Video, json());
	if (file === 'brand.json') parseWith(Brand, json());
	if (file === 'screens.json') parseWith(Screens, json());
	if (o.dryRun) return { file: join(dir, file), kept: null };
	const kept = keep(dir, o.what ?? `before saving ${file}`);
	writeFileSync(join(dir, file), file.endsWith('.json') ? `${JSON.stringify(json(), null, 2)}\n` : text);
	return { file: join(dir, file), kept };
}

// ---------------------------------------------------------------- projects
export interface ProjectCard { id: string; dir: string; title: string; updated: string; shots: number; versions: number }

/** The projects in the home folder, most recently changed first. */
export function projects(): ProjectCard[] {
	if (!existsSync(PROJECTS)) return [];
	// Only folders whose names can be project ids; a broken video.json still lists the project, by its id.
	return readdirSync(PROJECTS, { withFileTypes: true }).filter((d) => d.isDirectory() && /^[a-z0-9][a-z0-9-]*$/.test(d.name)).map((d) => {
		const dir = join(PROJECTS, d.name);
		let video: { title?: string; shots?: unknown[] } = {};
		try { if (existsSync(join(dir, 'video.json'))) video = JSON.parse(readFileSync(join(dir, 'video.json'), 'utf8')); } catch { /* listed, without a title */ }
		const updated = Math.max(...KEPT.map((f) => join(dir, f)).filter(existsSync).map((f) => statSync(f).mtimeMs), statSync(dir).mtimeMs);
		return { id: d.name, dir, title: video.title ?? d.name, updated: new Date(updated).toISOString(), shots: video.shots?.length ?? 0, versions: versions(dir).length };
	}).sort((a, b) => b.updated.localeCompare(a.updated));
}

/** A project's folder from its id in the home folder, or from a path. */
export const projectDir = (idOrPath: string) => (/^[a-z0-9][a-z0-9-]*$/.test(idOrPath) && existsSync(join(PROJECTS, idOrPath)) ? join(PROJECTS, idOrPath) : resolve(idOrPath));

/** A free id for a new project, from its name. */
export function newId(name: string): string {
	const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'video';
	let id = base;
	for (let n = 2; existsSync(join(PROJECTS, id)); n++) id = `${base}-${n}`;
	return id;
}

// ---------------------------------------------------------------- the queue
export interface Job { id: string; command: string; input: unknown; status: 'queued' | 'running' | 'finished'; progress: string | null; outcome: unknown; created: string; started: string | null; finished: string | null }
type Row = Omit<Job, 'input' | 'outcome'> & { input: string; outcome: string | null };

/** Opens the jobs database. A job that was running when the last server stopped starts again. */
function openJobs(file: string): DatabaseSync {
	mkdirSync(join(file, '..'), { recursive: true });
	const db = new DatabaseSync(file);
	db.exec(`create table if not exists jobs (id text primary key, command text not null, input text not null, status text not null, progress text, outcome text, created text not null, started text, finished text)`);
	if (!(db.prepare('select name from pragma_table_info(?)').all('jobs') as { name: string }[]).some((c) => c.name === 'owner')) db.exec('alter table jobs add column owner integer');
	// Jobs whose process is gone start again; one that another live server is running stays its own.
	const alive = (pid: number | null) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };
	for (const r of db.prepare(`select id, owner from jobs where status = 'running'`).all() as { id: string; owner: number | null }[]) {
		if (r.owner !== process.pid && !alive(r.owner)) db.prepare(`update jobs set status = 'queued', started = null, progress = null, owner = null where id = ?`).run(r.id);
	}
	return db;
}
const asJob = (r: Row): Job => ({ ...r, input: JSON.parse(r.input), outcome: r.outcome === null ? null : JSON.parse(r.outcome) });

/**
 * Long jobs (plans, renders, exports), one at a time, in the order asked. Stored in SQLite, so a restart loses none. `run` does
 * the work: the server passes the command layer's runner. This is the local queue; a hosted one would replace it, switched off.
 */
export class Queue {
	private busy = false;
	private run: (command: string, input: unknown, progress: (line: string) => void) => Promise<unknown>;
	private db: DatabaseSync;
	/** `file` is the SQLite file; the default is mgs.db in the mgs home folder. */
	constructor(run: (command: string, input: unknown, progress: (line: string) => void) => Promise<unknown>, file = join(HOME_DIR, 'mgs.db')) {
		this.run = run;
		this.db = openJobs(file);
		void this.next(); // what the last server left queued
	}

	add(command: string, input: unknown): Job {
		const row: Row = { id: randomUUID(), command, input: JSON.stringify(input ?? {}), status: 'queued', progress: null, outcome: null, created: new Date().toISOString(), started: null, finished: null };
		this.db.prepare('insert into jobs (id, command, input, status, progress, outcome, created, started, finished) values (:id, :command, :input, :status, :progress, :outcome, :created, :started, :finished)').run(row);
		void this.next();
		return asJob(row);
	}

	get(id: string): Job | null {
		const r = this.db.prepare('select * from jobs where id = ?').get(id) as Row | undefined;
		return r ? asJob(r) : null;
	}

	/** The latest jobs, newest first. */
	list(limit = 50): Job[] {
		return (this.db.prepare('select * from jobs order by created desc limit ?').all(limit) as Row[]).map(asJob);
	}

	/** Starts the next queued job, if nothing is running. */
	async next(): Promise<void> {
		if (this.busy) return;
		const d = this.db;
		const r = d.prepare(`select * from jobs where status = 'queued' order by created limit 1`).get() as Row | undefined;
		if (!r) return;
		// Taken only if still queued: another server sharing the database may have taken it first.
		if (d.prepare(`update jobs set status = 'running', started = ?, owner = ? where id = ? and status = 'queued'`).run(new Date().toISOString(), process.pid, r.id).changes !== 1) return void this.next();
		this.busy = true;
		let outcome: unknown;
		try {
			outcome = await this.run(r.command, JSON.parse(r.input), (line) => d.prepare('update jobs set progress = ? where id = ?').run(line, r.id));
		} catch (e) {
			outcome = { status: 'broke', code: 3, error: (e as Error).message };
		}
		d.prepare(`update jobs set status = 'finished', outcome = ?, finished = ? where id = ?`).run(JSON.stringify(outcome ?? null), new Date().toISOString(), r.id);
		this.busy = false;
		void this.next();
	}
}
