// The stage: one browser page that shows a timeline and can be moved to any time. Rendering, stills and checks use it.
import { execFile } from 'node:child_process';
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'esbuild';
import puppeteer, { type Browser, type CDPSession, type Page } from 'puppeteer-core';
import { is3d, type Timeline } from '@mgs/spec';
import { chromePath, sha } from './env.ts';
import { whereInScene } from './scenes.ts';

const require = createRequire(import.meta.url);
const MIME: Record<string, string> = { '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.hdr': 'image/vnd.radiance', '.glsl': 'text/plain', '.wav': 'audio/wav', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

// OFL fonts from npm. Every font in the spec's FONTS list needs an entry here. Captured pages use them as /asset/font-0.woff2 and so on.
const FONT_LIST: { family: string; weight: string; file: string; style?: 'italic'; stretch?: string }[] = [
	{ family: 'Instrument Sans', weight: '400 700', file: '@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2' },
	{ family: 'Inter', weight: '100 900', file: '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2' },
	{ family: 'JetBrains Mono', weight: '100 800', file: '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2' },
	// The looks' type (docs/research/looks.md): a serif with its italic, an expressive serif, a grotesk with a width axis for
	// wide heavy caps, condensed caps, dot matrix, rounded and a technical grotesk. All OFL.
	{ family: 'Instrument Serif', weight: '400', file: '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2' },
	{ family: 'Instrument Serif', weight: '400', style: 'italic', file: '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2' },
	// the full file: weight, optical size, and the soft and wonky axes the chumps wordmark uses
	{ family: 'Fraunces', weight: '100 900', file: '@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2' },
	{ family: 'Fraunces', weight: '100 900', style: 'italic', file: '@fontsource-variable/fraunces/files/fraunces-latin-full-italic.woff2' },
	{ family: 'Archivo', weight: '100 900', stretch: '62% 125%', file: '@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2' },
	{ family: 'Anton', weight: '400', file: '@fontsource/anton/files/anton-latin-400-normal.woff2' },
	{ family: 'Doto', weight: '100 900', file: '@fontsource-variable/doto/files/doto-latin-wght-normal.woff2' },
	{ family: 'Nunito', weight: '200 1000', file: '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2' },
	{ family: 'Space Grotesk', weight: '300 700', file: '@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2' },
	// Two hands: a marker whose letters can bounce (axes BNCE, INFM), and a quick pen.
	{ family: 'Shantell Sans', weight: '300 800', file: '@fontsource-variable/shantell-sans/files/shantell-sans-latin-full-normal.woff2' },
	{ family: 'Caveat', weight: '400 700', file: '@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2' },
	{ family: 'Unbounded', weight: '200 900', file: '@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2' },
];
export const FONT_FILES = FONT_LIST.map((f, i) => ({ ...f, key: `font-${i}.woff2`, path: require.resolve(f.file) }));

/** What the 3D script takes from the page instead of bundling its own: one React, and the page's picture tracking. */
const FROM_PAGE: Plugin = {
	name: 'from-page',
	setup(b) {
		// All of React, as its 3D renderer needs the internals; the toolkit, for the built-in 3D shots; and the picture tracking.
		const given = (p: string) => ({ react: 'mgsReactAll', 'react/jsx-runtime': 'mgsJsx' })[p] ?? (p.endsWith('scene.tsx') ? 'mgsKit' : 'mgsAssets');
		b.onResolve({ filter: /^react(\/jsx-runtime)?$|\/(assets|scene)\.tsx$/ }, (a) => ({ path: a.path, namespace: 'page' }));
		b.onLoad({ filter: /.*/, namespace: 'page' }, (a) => ({ contents: `module.exports = window.${given(a.path)}`, loader: 'js' }));
	},
};

let bundled: Promise<{ code: string; three: string; hash: string }> | undefined;
/**
 * The browser code as two scripts: React and the shot types, and the 3D kit (three.js), which only films with 3D load. Their hash
 * is part of every cache key.
 */
export const bundle = () => (bundled ??= (async () => {
	const at = (name: string) => fileURLToPath(import.meta.resolve(name));
	const common = { bundle: true, minify: true, write: false, format: 'iife', jsx: 'automatic', target: 'chrome140', define: { 'process.env.NODE_ENV': '"production"' } } as const;
	const [page, three] = await Promise.all([
		build({ ...common, entryPoints: [at('@mgs/motion/page')] }),
		build({ ...common, entryPoints: [at('@mgs/motion/three')], globalName: 'mgs3d', plugins: [FROM_PAGE] }),
	]);
	const [code, code3] = [page.outputFiles[0].text, three.outputFiles[0].text];
	return { code, three: code3, hash: sha(code, code3) };
})());

/** Whether a film uses the 3D kit: a built-in 3D shot, or scenes whose script reads window.mgs3d. */
const uses3d = (timeline: Timeline, assets: Assets) => timeline.shots.some(is3d) || (!!timeline.code && !!assets[timeline.code] && readFileSync(assets[timeline.code], 'utf8').includes('window.mgs3d'));

export type { Browser, Page } from 'puppeteer-core';

/** Asset key -> file path, or folder path for a recording's frames. */
export type Assets = Record<string, string>;

/** A private web server for one job. The project's dev servers use ports 5100-5119; jobs take 5120-5199. */
/** Extra for a player: markup after the stage, files at fixed paths, and a port of its own (5100-5119 are for people). */
export interface Extra { html?: string; files?: Record<string, string>; port?: number }
export async function serve(timeline: Timeline, assets: Assets, extra: Extra = {}): Promise<{ url: string; close: () => void }> {
	const { code, three } = await bundle();
	const fonts = FONT_FILES.map(({ family, weight, key, style, stretch }) => ({ family, weight, key, ...(style && { style }), ...(stretch && { stretch }) }));
	const data = JSON.stringify({ timeline, fonts }).replace(/</g, '\\u003c');
	const html = `<!doctype html><meta charset="utf-8"><body><div id="stage"></div><script id="data" type="application/json">${data}</script><script src="/page.js"></script>${uses3d(timeline, assets) ? '<script src="/three.js"></script>' : ''}${timeline.code ? `<script src="${`/asset/${timeline.code}`}"></script>` : ''}${extra.html ?? ''}`;
	const files: Assets = { ...assets, ...Object.fromEntries(FONT_FILES.map((f) => [f.key, f.path])) };
	const memory = new Map<string, Promise<Buffer>>(); // every worker loads the same pictures for every chunk
	const server = createServer((req, res) => {
		let path: string;
		try { path = decodeURIComponent(new URL(req.url!, 'http://x').pathname); } catch { return void res.writeHead(400).end(); }
		if (path === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(html);
		if (path === '/page.js') return res.writeHead(200, { 'content-type': 'text/javascript' }).end(code);
		if (path === '/three.js') return res.writeHead(200, { 'content-type': 'text/javascript' }).end(three);
		if (extra.files?.[path]) return void readFile(extra.files[path]).then((b) => res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream' }).end(b), () => res.writeHead(404).end());
		// A folder asset (a recording's frames, a model with its textures) serves the files in it; nothing above it.
		const [, kind, key, sub] = /^\/(asset)\/([\w.-]+)(?:\/((?:[\w-]+\/)*[\w-][\w.-]*))?$/.exec(path) ?? [];
		const file = kind && files[key] ? (sub ? join(files[key], sub) : files[key]) : undefined;
		if (!file || !existsSync(file)) return res.writeHead(404).end();
		res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=3600' });
		if (sub) return void createReadStream(file).pipe(res);
		if (!memory.has(file)) memory.set(file, readFile(file));
		memory.get(file)!.then((b) => res.end(b), () => res.destroy());
	});
	const port = extra.port ? await listenOn(server, extra.port) : await listen(server);
	return { url: `http://127.0.0.1:${port}/`, close: () => { server.closeAllConnections(); server.close(); } };
}

/** The given port, or the next free one up to 5119. */
async function listenOn(server: Server, from: number): Promise<number> {
	for (let port = from; port <= 5119; port++) {
		const ok = await new Promise<boolean>((res, rej) => {
			const fail = (e: NodeJS.ErrnoException) => (e.code === 'EADDRINUSE' || e.code === 'EACCES' ? res(false) : rej(e));
			server.once('error', fail);
			server.listen(port, '127.0.0.1', () => { server.off('error', fail); res(true); });
		});
		if (ok) return port;
	}
	throw new Error(`No free port between ${from} and 5119`);
}

async function listen(server: Server): Promise<number> {
	const offset = Math.floor(Math.random() * 80);
	for (let i = 0; i < 80; i++) {
		const port = 5120 + ((i + offset) % 80);
		const ok = await new Promise<boolean>((res, rej) => {
			const fail = (e: NodeJS.ErrnoException) => (e.code === 'EADDRINUSE' || e.code === 'EACCES' ? res(false) : rej(e));
			server.once('error', fail);
			server.listen(port, '127.0.0.1', () => { server.off('error', fail); res(true); });
		});
		if (ok) return port;
	}
	throw new Error('No free port between 5120 and 5199');
}

export type Gl = 'gpu' | 'software';
// Only Windows has been tested so far.
const GPU = { win32: 'd3d11', darwin: 'metal' }[process.platform as string] ?? 'gl-egl';

export async function launch(gl: Gl, profile: string): Promise<Browser> {
	return puppeteer.launch({
		executablePath: await chromePath(),
		headless: 'shell',
		userDataDir: profile,
		args: [
			// A laptop has two graphics chips, and headless Chrome takes the weak one unless told.
			...(gl === 'gpu' ? [`--use-angle=${GPU}`, '--ignore-gpu-blocklist', '--force_high_performance_gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
			// Without these two, every screenshot waits about five refreshes of a 60 Hz display that doesn't exist.
			'--disable-gpu-vsync', '--disable-frame-rate-limit',
			// Nothing from a job is reused, and every file written gets scanned by Windows Defender.
			'--disable-gpu-shader-disk-cache', '--disk-cache-size=1', '--media-cache-size=1',
			'--disable-partial-raster', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none', '--mute-audio',
		],
	});
}

/**
 * On Windows, the helper processes of a browser we started (GPU, renderers, utilities): a killed browser's helpers live on and
 * hold its profile folder. A process is one only if the browser is its parent *and* it started after the browser. Process ids
 * get reused, so the parent id alone can name a stranger's process, or ours.
 */
function helpersOf(pid: number): Promise<number[]> {
	if (process.platform !== 'win32') return Promise.resolve([]);
	const ps = `$b = Get-CimInstance Win32_Process -Filter "ProcessId=${pid}"; if ($b) { Get-CimInstance Win32_Process -Filter "ParentProcessId=${pid}" | Where-Object { $_.CreationDate -ge $b.CreationDate } | ForEach-Object { $_.ProcessId } }`;
	return new Promise((done) => execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true, timeout: 30000 }, (_, out) => {
		done(String(out ?? '').split(/\s+/).filter(Boolean).map(Number).filter((n) => n > 0 && n !== process.pid));
	}));
}

/**
 * Closes a browser we started. Puppeteer's own close() falls back to `taskkill /T` on Windows, which also kills whatever
 * Windows takes for Chrome's children. Process ids get reused, so that can be us: renders died without a word.
 */
export async function quit(browser: Browser): Promise<void> {
	const p = browser.process();
	if (!p) return browser.close();
	const gone = new Promise<void>((r) => (p.exitCode !== null || p.signalCode !== null ? r() : p.once('exit', () => r())));
	const within = (ms: number) => Promise.race([gone.then(() => true), new Promise<boolean>((r) => setTimeout(r, ms, false))]);
	void browser.target().createCDPSession().then((c) => c.send('Browser.close')).catch(() => {});
	// A graceful close takes up to 3 s on a quiet machine, and a minute when every core is busy. Past 5 s, the browser goes, and
	// its helpers with it: left alone, they hold the profile and the job's temp folder can't be removed. Finding them can take
	// seconds on a busy machine too, so that starts at 2 s, while the browser may still close by itself.
	if (await within(2000)) return;
	const helpers = helpersOf(p.pid!);
	if (await within(3000)) return;
	const ids = await helpers;
	if (await within(0)) return;
	p.kill();
	for (const h of ids) try { process.kill(h); } catch { /* gone already */ }
	await within(2000);
}

export class Stage {
	page: Page;
	private cdp: CDPSession;
	private url: string;
	errors: string[] = [];
	private constructor(page: Page, cdp: CDPSession, url: string) {
		this.page = page;
		this.cdp = cdp;
		this.url = url;
		page.on('pageerror', (e) => this.errors.push(e instanceof Error ? `${e.message}${whereInScene(e.stack)}` : String(e)));
		page.on('requestfailed', (r) => this.errors.push(`could not load ${r.url()}`));
		page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) this.errors.push(`${r.status()} for ${r.url()}`); });
	}

	static async open(browser: Browser, url: string, w: number, h: number): Promise<Stage> {
		const page = await browser.newPage();
		await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
		const stage = new Stage(page, await page.createCDPSession(), url);
		await stage.reset();
		return stage;
	}

	/** Loads the page afresh, so what was drawn before can't affect the next frame. */
	async reset(): Promise<void> {
		// A local page, but a busy machine can take over the default 30 s to load it: the limit only guards against a hang.
		await this.page.goto(this.url, { waitUntil: 'load', timeout: 120_000 });
		await this.page.evaluate('window.mgsReady');
		this.check();
	}

	/** Shows time t. Resolves once every picture that frame needs is decoded. `hold` keeps the background as it was. */
	async seek(t: number, hold = false): Promise<void> {
		await this.call(`mgsSeek(${t},${hold})`, t);
	}

	/** Shows time t, and returns the fastest visible movement around it in pixels per frame. */
	async measure(t: number): Promise<number> {
		return (await this.call(`mgsMeasure(${t})`, t)) as number;
	}

	private async call(expression: string, t: number): Promise<unknown> {
		const r = await this.cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
		if (r.exceptionDetails) { const said = r.exceptionDetails.exception?.description ?? r.exceptionDetails.text; throw new Error(`Drawing ${t.toFixed(3)} s failed: ${said.split('\n')[0]}${whereInScene(said)}\n${said.split('\n').slice(1).join('\n')}`); }
		this.check();
		return r.result.value;
	}

	async shoot(type: 'jpeg' | 'png' = 'jpeg'): Promise<Buffer> {
		const { data } = await this.cdp.send('Page.captureScreenshot', { format: type, ...(type === 'jpeg' ? { quality: 96 } : {}), optimizeForSpeed: true });
		return Buffer.from(data, 'base64');
	}

	private check() {
		if (this.errors.length) throw new Error(`The page reported: ${[...new Set(this.errors)].slice(0, 5).join('; ')}`);
	}
}
