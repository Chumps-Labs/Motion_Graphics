import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import test from 'node:test';
import { tempDir } from '@mgs/engine';
import { captureUrl, isPrivate, openProject } from '../src/index.ts';

const PAGE = `<!doctype html><html><head><title>Brightlog | Logs that explain themselves</title>
<style>body{margin:0;font:16px/1.4 sans-serif;background:#F6F7FB;color:#14161C}header{display:flex;align-items:center;gap:12px;padding:20px 40px}
.cta{display:inline-block;padding:14px 26px;border-radius:10px;background:#6C3BF4;color:#fff;text-decoration:none;font-weight:600}
.card{display:inline-block;vertical-align:top;width:380px;height:220px;margin:20px 0 0 40px;padding:20px;border-radius:16px;background:#fff;box-shadow:0 4px 18px rgb(0 0 0/.12)}</style></head>
<body><header><a href="/" class="logo"><svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#6C3BF4"/></svg></a><b>Brightlog</b></header>
<main style="padding:20px 40px"><h1>Logs that explain themselves</h1><a class="cta" href="#start">Start free</a></main>
<div class="card"><h2>Search</h2><p>Every line, in a second.</p></div><div class="card"><h2>Alerts</h2><p>Only when it matters.</p></div></body></html>`;

test('private and local addresses are recognised', () => {
	for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.0.9', '172.20.0.1', '169.254.1.1', '100.64.0.1', '::1', 'fd12::1', 'fe80::1', '::ffff:127.0.0.1', '0.0.0.0']) assert.ok(isPrivate(ip), ip);
	for (const ip of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700::1111']) assert.ok(!isPrivate(ip), ip);
});

test('a page becomes a screen with regions, a brand kit and a logo, and a local page needs leave', async () => {
	const server = createServer((_, res) => res.writeHead(200, { 'content-type': 'text/html' }).end(PAGE));
	await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
	const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/`;
	const tmp = tempDir();
	try {
		await assert.rejects(captureUrl(url, tmp.dir), /only public http and https/);
		await assert.rejects(captureUrl('file:///C:/Windows/win.ini', tmp.dir, { allowLocal: true }), /only public/);
		const r = await captureUrl(url, tmp.dir, { allowLocal: true });
		assert.ok(r.regions.includes('start-free'), r.regions.join());
		assert.ok(r.regions.filter((n) => n.startsWith('search') || n.startsWith('alerts')).length === 2, r.regions.join());
		assert.equal(r.brand.name, 'Brightlog');
		assert.equal(r.brand.colours.primary, '#6C3BF4');
		assert.ok(existsSync(join(tmp.dir, 'logo.png')) && existsSync(join(tmp.dir, r.folder, 'screen.json')));
		assert.deepEqual(JSON.parse(readFileSync(join(tmp.dir, 'screens.json'), 'utf8')), { home: { capture: 'captures/home' } });
		// The project opens with it, with no browser needed for the screen.
		writeFileSync(join(tmp.dir, 'video.json'), JSON.stringify({ spec: 1, title: 'T', shots: [{ id: 'u', type: 'ui', beats: 8, screen: 'home', actions: [{ click: 'start-free' }] }] }));
		const p = await openProject(tmp.dir);
		assert.ok(p.screens.home.regions.some((x) => x.name === 'start-free'));
	} finally {
		server.close();
		await tmp.clean();
	}
});
