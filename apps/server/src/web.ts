// `mgs web`: the web app and its API on one port, 5100, on this machine only. The app's buttons call the same commands as
// agents (under /v1); the few things a browser needs besides (a project's state in one answer, uploads, files, a preview) live
// under /web and /files. Auth is the REST API's interface, switched off until the owner approves it.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { SpecError, type Format } from '@mgs/spec';
import { findRegions, importScreenshot, keep, preview, PROJECTS, projectCards, projectState, screenFromShot, setLogo, type ShotRegion } from '@mgs/studio';
import { AUTH, fromHere, handleApi, send } from './rest.ts';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.wav': 'audio/wav', '.md': 'text/markdown; charset=utf-8' };

const PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>mgs studio</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='4' fill='%235b3df5'/%3E%3C/svg%3E"><body><div id="app"></div><script src="/app.js"></script></body></html>`;

/** The app's script, bundled once per server start (every start, so a changed app shows after a restart). A failed build is tried again. */
let script: Promise<string> | undefined;
const app = () => (script ??= build({ entryPoints: [fileURLToPath(import.meta.resolve('@mgs/web'))], bundle: true, minify: true, write: false, format: 'iife', jsx: 'automatic', target: 'chrome120', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent' }).then((r) => r.outputFiles[0].text, (e) => { script = undefined; throw e; }));

/** One preview server per project; a new one replaces the old, so the preview ports (5101-5119) don't run out. */
const previews = new Map<string, { url: string; close: () => void }>();
const starting = new Map<string, Promise<void>>();

/** An error with the HTTP status to answer with. */
const httpError = (status: number, message: string) => Object.assign(new Error(message), { status });

const body = (req: IncomingMessage, limit: number) => new Promise<Buffer>((ok, bad) => {
	const tooBig = () => httpError(413, `too big: at most ${limit / 1e6} MB`);
	// Said up front, it is refused before a byte is read.
	if (Number(req.headers['content-length'] ?? 0) > limit) return bad(tooBig());
	const parts: Buffer[] = [];
	let n = 0;
	const data = (d: Buffer) => { n += d.length; if (n > limit) { req.off('data', data); req.pause(); bad(tooBig()); } else parts.push(d); };
	req.on('data', data).on('end', () => ok(Buffer.concat(parts))).on('error', bad);
});
const json = async (req: IncomingMessage) => {
	const b = await body(req, 1e6);
	try { return b.length ? JSON.parse(b.toString('utf8')) : {}; } catch { throw httpError(400, 'the body is not JSON'); }
};

/** A project's folder from its id, only ever inside the projects folder; undefined when there is no such project. */
const projectAt = (id: string | undefined) => (id && /^[a-z0-9][a-z0-9-]*$/.test(id) && existsSync(join(PROJECTS, id)) ? join(PROJECTS, id) : undefined);

/** A file of a project, with byte ranges, so a video can be scrubbed. Only files inside the project's folder. */
function sendFile(req: IncomingMessage, res: ServerResponse, id: string, rel: string) {
	const at = projectAt(id);
	if (!at) return send(res, 404, { error: 'no such file' });
	const dir = normalize(at);
	const file = normalize(join(dir, rel));
	if (!file.startsWith(dir + sep) || !existsSync(file) || !statSync(file).isFile()) return send(res, 404, { error: 'no such file' });
	const size = statSync(file).size;
	const type = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream';
	// A page or a drawing opened on its own runs no script on this origin, which can run commands.
	const headers = { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', ...(/\.(svg|html)$/i.test(file) ? { 'content-security-policy': 'sandbox' } : {}) };
	const stream = (o?: { start: number; end: number }) => createReadStream(file, o).on('error', () => res.destroy()).pipe(res);
	// One range only (a video player asks for one); "bytes=-n" is the last n bytes. Anything else gets the whole file.
	const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
	if (range && (range[1] || range[2])) {
		const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
		const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
		if (start > end) return res.writeHead(416, { 'content-range': `bytes */${size}` }).end();
		res.writeHead(206, { ...headers, 'content-length': end - start + 1, 'content-range': `bytes ${start}-${end}/${size}` });
		return stream({ start, end });
	}
	res.writeHead(200, { ...headers, 'content-length': size });
	stream();
}

async function handleWeb(req: IncomingMessage, res: ServerResponse, parts: string[], url: URL) {
	const [, what, id, action] = parts;
	if (what !== 'projects') return send(res, 404, { error: 'not found' });
	if (req.method === 'GET' && !id) return send(res, 200, { projects: projectCards() });
	const dir = projectAt(id);
	if (!id || !dir) return send(res, 404, { error: 'no such project' });
	if (req.method === 'GET' && !action) return send(res, 200, await projectState(id));
	if (req.method !== 'POST') return send(res, 405, { error: 'POST' });
	if (action === 'upload') {
		const kind = url.searchParams.get('kind');
		const fileName = url.searchParams.get('file') ?? 'upload';
		if (kind !== 'logo' && kind !== 'screenshot') return send(res, 400, { error: 'kind is logo or screenshot' });
		const data = await body(req, 40e6);
		if (!data.length) return send(res, 400, { error: 'the upload is empty' });
		if (kind === 'logo') return send(res, 200, { ...setLogo(dir, data, fileName), path: 'logo' });
		return send(res, 200, await importScreenshot(dir, data, fileName, { name: url.searchParams.get('name') ?? undefined }));
	}
	if (action === 'regions') {
		const { upload } = await json(req) as { upload: string };
		if (typeof upload !== 'string' || !/^uploads\/[a-z0-9-]+\.png$/.test(upload)) return send(res, 400, { error: 'upload is a picture in uploads/' });
		if (!existsSync(join(dir, upload))) return send(res, 404, { error: `${upload} not found in the project` });
		return send(res, 200, await findRegions(dir, upload));
	}
	if (action === 'screen') {
		const s = await json(req) as { name: string; upload: string; regions: ShotRegion[] };
		if (typeof s.name !== 'string' || !s.name.trim() || typeof s.upload !== 'string' || !/^uploads\/[a-z0-9-]+\.png$/.test(s.upload) || !Array.isArray(s.regions)) return send(res, 400, { error: 'name, upload (a picture in uploads/) and regions' });
		keep(dir, `before adding the screen ${s.name}`);
		return send(res, 200, screenFromShot(dir, { ...s, replace: !!(s as { replace?: unknown }).replace }));
	}
	if (action === 'preview') {
		const { format } = await json(req) as { format?: Format };
		// One at a time per project, so two quick clicks can't both start a server and leave one running.
		const before = starting.get(id) ?? Promise.resolve();
		const mine = before.then(async () => {
			previews.get(id)?.close();
			previews.delete(id);
			const p = await preview(dir, { format, port: 5101 }); // the first free preview port from 5101
			previews.set(id, p);
			return p;
		});
		starting.set(id, mine.then(() => {}, () => {}));
		const p = await mine;
		return send(res, 200, { url: p.url, format: p.format, seconds: p.seconds });
	}
	return send(res, 404, { error: 'not found' });
}

async function handle(req: IncomingMessage, res: ServerResponse) {
	if (!fromHere(req)) return send(res, 403, { error: 'only pages of this server, on this machine, may call it' });
	if (AUTH.enabled && !AUTH.allows(req)) return send(res, 401, { error: 'not allowed' });
	// A browser never sends ".." in a path; the URL parser would quietly climb out of /files/<project>/ with it.
	if (/(^|[/\\])(\.|%2e){2}([/\\]|$)/i.test((req.url ?? '/').split('?')[0])) return send(res, 404, { error: 'not found' });
	const url = new URL(req.url ?? '/', 'http://127.0.0.1');
	let parts: string[];
	try { parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent); } catch { return send(res, 400, { error: 'the address is not valid' }); }
	if (parts[0] === 'v1') return handleApi(req, res);
	if (parts[0] === 'web') return handleWeb(req, res, parts, url);
	if (parts[0] === 'files' && parts.length > 2) return sendFile(req, res, parts[1], parts.slice(2).join('/'));
	if (url.pathname === '/app.js') return res.writeHead(200, { 'content-type': TYPES['.js'], 'cache-control': 'no-cache' }).end(await app());
	if (req.method === 'GET' && !parts.length) return res.writeHead(200, { 'content-type': TYPES['.html'] }).end(PAGE);
	return send(res, 404, { error: 'not found' });
}

/** Serves the web app on 127.0.0.1 only. */
export function serveWeb(port = 5100): Promise<{ url: string; close: () => void }> {
	const server = createServer((req, res) => {
		handle(req, res).catch((e) => {
			// Answered already (a file half sent): closing the connection is all that is left.
			if (res.headersSent) return res.destroy();
			const status = e instanceof SpecError ? 422 : (e as { status?: number }).status ?? 500;
			// A body refused part way is not read to its end: the connection closes after the answer.
			if (status === 413) res.setHeader('connection', 'close');
			send(res, status, { error: e instanceof SpecError ? e.problems.map((p) => `${p.path}: ${p.problem}${p.fix ? ` (${p.fix})` : ''}`).join('\n') : (e as Error).message });
		});
	});
	return new Promise((ok, bad) => {
		server.once('error', bad);
		server.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${port}/`, close: () => { for (const p of previews.values()) p.close(); previews.clear(); server.close(); server.closeAllConnections(); } }));
	});
}
