import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

// A home of its own, set before anything reads it; and no model, so nothing asks the local one.
const home = mkdtempSync(join(process.env.TEMP ?? tmpdir(), 'mgs-web-'));
process.env.MGS_HOME = home;
process.env.MGS_MODEL_URL = 'http://127.0.0.1:5199/v1';
const { serveWeb } = await import('../src/web.ts');
const { ffmpeg } = await import('@mgs/engine');

const PORT = 5196;
const base = `http://127.0.0.1:${PORT}`;

/** A request sent as written: fetch would tidy away the "..". */
const raw = (path: string, headers: Record<string, string | number> = {}, method = 'GET') => new Promise<{ status: number; headers: Record<string, unknown>; body: Buffer }>((ok, bad) => {
	const req = request({ host: '127.0.0.1', port: PORT, path, method, headers, agent: false }, (res) => {
		const parts: Buffer[] = [];
		res.on('data', (d: Buffer) => parts.push(d)).on('end', () => ok({ status: res.statusCode!, headers: res.headers, body: Buffer.concat(parts) })).on('error', bad);
	});
	req.on('error', bad);
	req.end();
});
const post = (path: string, body: unknown, type = 'application/json') => fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : Buffer.isBuffer(body) ? new Uint8Array(body) : JSON.stringify(body) });
const state = async (id: string) => (await (await fetch(`${base}/web/projects/${id}`)).json()) as Record<string, unknown> & { logo: string | null; screens: { name: string; kind: string; picture: string | null; width: number; height: number; regions: { name: string; group?: string }[] }[] };

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#5b3df5"/></svg>';

test('the web server serves the app, its projects, uploads and files, and nothing outside a project', async () => {
	const web = await serveWeb(PORT);
	try {
		// The app.
		const page = await fetch(`${base}/`);
		assert.match(page.headers.get('content-type') ?? '', /text\/html/);
		assert.match(await page.text(), /<div id="app"><\/div>/);
		const js = await fetch(`${base}/app.js`);
		assert.match(js.headers.get('content-type') ?? '', /javascript/);
		assert.ok((await js.text()).length > 1000);

		// A project, made with the same command agents use.
		const made = await post('/v1/new', { name: 'Test Co' });
		assert.equal(made.status, 200);
		const id = ((await made.json()) as { data: { id: string } }).data.id;
		assert.equal(id, 'test-co');
		const list = (await (await fetch(`${base}/web/projects`)).json()) as { projects: { id: string }[] };
		assert.ok(list.projects.some((p) => p.id === id));
		const s = await state(id);
		assert.match(String(s.brief), /# Brief: Test Co/);
		assert.equal((s.brand as { name: string }).name, 'Test Co');
		assert.ok(Array.isArray(s.presets) && s.presets.length > 0);
		assert.ok(Array.isArray(s.fonts) && s.fonts.length > 0);
		assert.ok(Array.isArray(s.versions));
		assert.deepEqual(s.model, { url: 'http://127.0.0.1:5199/v1', up: false, vision: false });

		// A logo upload, served back from the URL the state gives.
		const logo = await post(`/web/projects/${id}/upload?kind=logo&file=logo.svg`, SVG, 'image/svg+xml');
		assert.equal(logo.status, 200);
		assert.equal(((await logo.json()) as { logo: string }).logo, 'logo.svg');
		const logoUrl = (await state(id)).logo!;
		assert.match(logoUrl, new RegExp(`^/files/${id}/logo\\.svg\\?v=\\d+$`));
		const served = await fetch(`${base}${logoUrl}`);
		assert.equal(served.status, 200);
		assert.equal(served.headers.get('content-type'), 'image/svg+xml');
		assert.equal(served.headers.get('content-security-policy'), 'sandbox');
		assert.equal(await served.text(), SVG);
		assert.equal((await post(`/web/projects/${id}/upload?kind=logo&file=x.svg`, 'hello')).status, 422);

		// Byte ranges.
		const size = Buffer.byteLength(SVG);
		const part = await raw(`/files/${id}/logo.svg`, { range: 'bytes=0-9' });
		assert.equal(part.status, 206);
		assert.equal(part.headers['content-range'], `bytes 0-9/${size}`);
		assert.equal(part.body.toString(), SVG.slice(0, 10));
		const tail = await raw(`/files/${id}/logo.svg`, { range: 'bytes=-6' });
		assert.equal(tail.status, 206);
		assert.equal(tail.headers['content-range'], `bytes ${size - 6}-${size - 1}/${size}`);
		assert.equal(tail.body.toString(), '</svg>');
		assert.equal((await raw(`/files/${id}/logo.svg`, { range: `bytes=-${size * 2}` })).headers['content-range'], `bytes 0-${size - 1}/${size}`);
		assert.equal((await raw(`/files/${id}/logo.svg`, { range: `bytes=${size}-` })).status, 416);
		assert.equal((await raw(`/files/${id}/logo.svg`, { range: 'bytes=-' })).status, 200);

		// A screenshot becomes a screen with the regions given (the model is not asked).
		const png = await ffmpeg(['-f', 'lavfi', '-i', 'testsrc=size=1600x1000:rate=1', '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', '-']);
		const up = await post(`/web/projects/${id}/upload?kind=screenshot&file=Shot.png`, png, 'image/png');
		assert.equal(up.status, 200);
		const shot = (await up.json()) as { path: string; name: string; width: number; height: number };
		assert.deepEqual(shot, { path: 'uploads/shot.png', name: 'shot', width: 1600, height: 1000 });
		const screen = await post(`/web/projects/${id}/screen`, { name: 'Home', upload: shot.path, regions: [{ name: 'Sign up', x: 100, y: 100, w: 300, h: 80 }, { name: 'chart', group: 'Stats', x: 500, y: 300, w: 600, h: 400 }] });
		assert.equal(screen.status, 200);
		assert.deepEqual(((await screen.json()) as { regions: string[] }).regions, ['sign-up', 'chart']);
		const home = (await state(id)).screens.find((x) => x.name === 'home')!;
		assert.equal(home.kind, 'upload');
		assert.deepEqual([home.width, home.height], [1600, 1000]);
		assert.deepEqual(home.regions, [{ name: 'sign-up' }, { name: 'chart', group: 'stats' }]);
		assert.equal((await fetch(`${base}${home.picture}`)).headers.get('content-type'), 'image/png');

		// Calls that are wrong say so.
		assert.equal((await post(`/web/projects/${id}/upload?kind=clip&file=a.mp4`, 'x')).status, 400);
		assert.equal((await post(`/web/projects/${id}/upload?kind=screenshot&file=a.png`, '')).status, 400);
		assert.equal((await post(`/web/projects/${id}/screen`, '{not json')).status, 400);
		assert.equal((await post(`/web/projects/${id}/screen`, { upload: shot.path, regions: [] })).status, 400);
		assert.equal((await post(`/web/projects/${id}/screen`, { name: 'x', upload: 'uploads/none.png', regions: [] })).status, 422);
		assert.equal((await post(`/web/projects/${id}/regions`, { upload: '../brand.json' })).status, 400);
		assert.equal((await post(`/web/projects/${id}/regions`, { upload: 'uploads/none.png' })).status, 404);
		assert.equal((await raw(`/web/projects/${id}/upload?kind=screenshot&file=a.png`, { 'content-length': 50e6 }, 'POST')).status, 413);

		// Nothing outside a project's folder, however the path is written.
		assert.equal((await raw(`/files/${id}/brand.json`)).status, 200);
		for (const path of [`/files/${id}/../..`, `/files/${id}/../../package.json`, `/files/${id}/..%2F..%2Fpackage.json`, `/files/${id}/%2e%2e/%2e%2e/package.json`, `/files/${id}/..%5C..%5Cpackage.json`, '/files/..%2F..%2Fpackage.json/x', '/files/apps/server/package.json', '/files/packages/studio/package.json', `/files/${id}/C:%5CWindows%5Cwin.ini`, '/files/C:%5CWindows/win.ini', `/files/${id}/history`]) {
			assert.equal((await raw(path)).status, 404, path);
		}
		assert.equal((await raw(`/files/${id}/%E0%A4%A`)).status, 400);

		// No such project.
		assert.equal((await fetch(`${base}/web/projects/nope`)).status, 404);
		assert.equal((await fetch(`${base}/web/projects/apps`)).status, 404);
		assert.equal((await fetch(`${base}/files/nope/brand.json`)).status, 404);
		assert.equal((await post('/web/projects/nope/upload?kind=logo&file=l.svg', SVG)).status, 404);
	} finally {
		web.close();
		rmSync(home, { recursive: true, force: true });
	}
});

test('only pages of this server, addressed by its own name, may call it', async () => {
	const web = await serveWeb(PORT);
	try {
		const other = await raw('/v1', { origin: 'https://evil.example' }, 'POST');
		assert.equal(other.status, 403, 'a page on another site');
		assert.equal((await raw('/web/projects', { host: 'rebound.example:5196' })).status, 403, 'a name rebound to this machine');
		assert.equal((await raw('/web/projects', { origin: base })).status, 200, 'the app itself');
		assert.equal((await raw('/web/projects')).status, 200, 'a program, which sends no Origin');
	} finally { web.close(); }
});
