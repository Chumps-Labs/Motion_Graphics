// `mgs serve`: the same commands over HTTP, on 127.0.0.1:5110, for the web app and other programs. Long commands (render,
// export, plan) run as jobs. Auth and billing are interfaces here, switched off until the owner approves them.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { COMMANDS, commandNamed, guide, TOPICS, type Topic } from '@mgs/studio';
import { runCommand, schemaOf, type Outcome } from './run.ts';

/** Who may call. Off: anyone on this machine (the server only listens on 127.0.0.1). */
export interface Auth { enabled: boolean; allows: (req: IncomingMessage) => boolean }
export const AUTH: Auth = { enabled: false, allows: () => true };
/** What a call costs. Off: nothing is counted. */
export interface Billing { enabled: boolean; charge: (command: string) => void }
export const BILLING: Billing = { enabled: false, charge: () => {} };

interface Job { id: string; command: string; status: 'running' | 'finished'; progress?: string; started: string; outcome?: Outcome }
const jobs = new Map<string, Job>();

const HTTP: Record<Outcome['status'], number> = { done: 200, problems: 422, usage: 400, broke: 500 };
const send = (res: ServerResponse, status: number, body: unknown) => res.writeHead(status, { 'content-type': typeof body === 'string' ? 'text/markdown; charset=utf-8' : 'application/json' }).end(typeof body === 'string' ? body : JSON.stringify(body, null, 1));
const read = (req: IncomingMessage) => new Promise<unknown>((ok, bad) => {
	let s = '';
	req.on('data', (d) => { s += d; if (s.length > 1e6) bad(new Error('too big')); }).on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { bad(new Error('the body is not JSON')); } }).on('error', bad);
});

async function handle(req: IncomingMessage, res: ServerResponse) {
	if (AUTH.enabled && !AUTH.allows(req)) return send(res, 401, { error: 'not allowed' });
	const url = new URL(req.url ?? '/', 'http://127.0.0.1');
	const [, v1, name, id] = url.pathname.split('/');
	if (v1 !== 'v1') return send(res, 404, { error: 'the API is under /v1' });
	if (req.method === 'GET' && !name) return send(res, 200, { commands: COMMANDS.map((c) => ({ name: c.name, summary: c.summary, edits: !!c.edits, long: !!c.long, input: schemaOf(c), call: `POST /v1/${c.name}` })), guide: 'GET /v1/guide?topic=spec', jobs: 'GET /v1/jobs/<id>' });
	if (req.method === 'GET' && name === 'guide') {
		const topic = url.searchParams.get('topic') ?? undefined;
		if (topic && !TOPICS.includes(topic as Topic)) return send(res, 404, { error: `topics: ${TOPICS.join(', ')}` });
		return send(res, 200, guide(topic as Topic | undefined));
	}
	if (req.method === 'GET' && name === 'jobs') {
		const job = id ? jobs.get(id) : undefined;
		return job ? send(res, 200, job) : send(res, 404, { error: 'no such job' });
	}
	const c = name ? commandNamed(name) : undefined;
	if (req.method !== 'POST' || !c) return send(res, 404, { error: `POST /v1/<command>; the commands are ${COMMANDS.map((x) => x.name).join(', ')}` });
	let input: unknown;
	try { input = await read(req); } catch (e) { return send(res, 400, { error: (e as Error).message }); }
	if (BILLING.enabled) BILLING.charge(c.name);
	if (!c.long) {
		const o = await runCommand(c, input);
		return send(res, HTTP[o.status], o);
	}
	// Minutes of work: answer at once with a job to follow.
	const job: Job = { id: randomUUID(), command: c.name, status: 'running', started: new Date().toISOString() };
	jobs.set(job.id, job);
	void runCommand(c, input, { progress: (line) => { job.progress = line; } }).then((o) => { job.outcome = o; job.status = 'finished'; });
	return send(res, 202, { job: job.id, follow: `/v1/jobs/${job.id}` });
}

/** Serves the API on 127.0.0.1 only. */
export function serveRest(port = 5110): Promise<{ url: string; close: () => void }> {
	const server = createServer((req, res) => { handle(req, res).catch((e) => send(res, 500, { error: (e as Error).message })); });
	return new Promise((ok, bad) => {
		server.once('error', bad);
		server.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${port}/v1`, close: () => server.close() }));
	});
}
