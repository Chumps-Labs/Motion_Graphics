// `mgs serve`: the same commands over HTTP, on 127.0.0.1:5110, for the web app and other programs. Long commands (render,
// export, plan) run as jobs. Auth, billing and a hosted queue are interfaces here, switched off until the owner approves them.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { COMMANDS, commandNamed, guide, Queue, TOPICS, type Job, type Topic } from '@mgs/studio';
import { runCommand, schemaOf, type Outcome } from './run.ts';

/** Who may call. Off: anyone on this machine (the server only listens on 127.0.0.1). */
export interface Auth { enabled: boolean; allows: (req: IncomingMessage) => boolean }
export const AUTH: Auth = { enabled: false, allows: () => true };
/** What a call costs. Off: nothing is counted. */
export interface Billing { enabled: boolean; charge: (command: string) => void }
export const BILLING: Billing = { enabled: false, charge: () => {} };

/** Where long commands wait their turn: what the local Queue does, so a hosted one can take its place. */
export interface JobQueue { add: (command: string, input: unknown) => Job; get: (id: string) => Job | null; list: (limit?: number) => Job[] }
/** A hosted queue, switched off until the owner approves. Off: jobs run on this machine. */
export interface Hosted { enabled: boolean; queue?: JobQueue }
export const HOSTED: Hosted = { enabled: false };

/** Long commands wait their turn in the queue: the local one keeps them in SQLite across restarts. */
let queue: Queue | undefined;
const jobs = (): JobQueue => (HOSTED.enabled && HOSTED.queue ? HOSTED.queue : (queue ??= new Queue((name, input, progress) => runCommand(commandNamed(name)!, input, { progress }))));

const HTTP: Record<Outcome['status'], number> = { done: 200, problems: 422, usage: 400, broke: 500 };
export const send = (res: ServerResponse, status: number, body: unknown) => res.writeHead(status, { 'content-type': typeof body === 'string' ? 'text/markdown; charset=utf-8' : 'application/json' }).end(typeof body === 'string' ? body : JSON.stringify(body, null, 1));
const read = (req: IncomingMessage) => new Promise<unknown>((ok, bad) => {
	let s = '';
	req.on('data', (d) => { s += d; if (s.length > 1e6) bad(new Error('too big')); }).on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { bad(new Error('the body is not JSON')); } }).on('error', bad);
});

/**
 * Whether a request may come in: addressed to this server by its own name (a page on another site that rebinds its name to
 * 127.0.0.1 still sends its own), and, from a browser, sent by a page of this server. Any page the user opens can make the
 * browser POST to 127.0.0.1; without this it could run commands.
 */
export function fromHere(req: IncomingMessage): boolean {
	const port = req.socket.localPort;
	const ours = [`127.0.0.1:${port}`, `localhost:${port}`];
	if (!ours.includes((req.headers.host ?? '').toLowerCase())) return false;
	const origin = req.headers.origin;
	return !origin || ours.some((h) => origin.toLowerCase() === `http://${h}`);
}

/** Answers a call under /v1. The web app's server sends its /v1 calls here too. */
export async function handleApi(req: IncomingMessage, res: ServerResponse) {
	if (!fromHere(req)) return send(res, 403, { error: 'only pages of this server, on this machine, may call it' });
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
		if (!id) return send(res, 200, { jobs: jobs().list() });
		const job = jobs().get(id);
		return job ? send(res, 200, job) : send(res, 404, { error: 'no such job' });
	}
	const c = name ? commandNamed(name) : undefined;
	if (req.method !== 'POST' || !c) return send(res, 404, { error: `POST /v1/<command>; the commands are ${COMMANDS.map((x) => x.name).join(', ')}` });
	// A command that keeps serving (a preview) would outlive the call with nothing to stop it; the web app has its own preview.
	if (c.serves) return send(res, 400, { error: `${c.name} keeps running, so it is not offered over HTTP: run mgs ${c.name}, or use the web app's preview` });
	let input: unknown;
	try { input = await read(req); } catch (e) { return send(res, 400, { error: (e as Error).message }); }
	if (BILLING.enabled) BILLING.charge(c.name);
	if (!c.long) {
		const o = await runCommand(c, input);
		return send(res, HTTP[o.status], o);
	}
	// Minutes of work: check the input now, then answer at once with a job to follow.
	const ok = c.input.safeParse(input ?? {});
	if (!ok.success) return send(res, 400, await runCommand(c, input));
	const job = jobs().add(c.name, input);
	return send(res, 202, { job: job.id, follow: `/v1/jobs/${job.id}` });
}

/** Serves the API on 127.0.0.1 only. */
export function serveRest(port = 5110): Promise<{ url: string; close: () => void }> {
	const server = createServer((req, res) => { handleApi(req, res).catch((e) => send(res, 500, { error: (e as Error).message })); });
	return new Promise((ok, bad) => {
		server.once('error', bad);
		server.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${port}/v1`, close: () => server.close() }));
	});
}
