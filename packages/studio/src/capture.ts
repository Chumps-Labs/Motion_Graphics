// Product screens. Each page is photographed at 3x: the background without its regions, then every region alone on
// transparency. The video can then move, dim, zoom and pull apart real UI without redrawing it.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { CACHE, FONT_FILES, launch, quit, sha, tempDir, type Assets, type Page } from '@mgs/engine';
import { SpecError, type Screen, type ScreenMap, type Screens } from '@mgs/spec';

const SCALE = 3;
const PAD = 8; // room for a region's own border and shadow
const MIME: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

export async function captureScreens(dir: string, screens: Screens): Promise<{ screens: ScreenMap; assets: Assets }> {
	const out: ScreenMap = {};
	const assets: Assets = {};
	const missing: { name: string; store: string }[] = [];
	for (const [name, s] of Object.entries(screens)) {
		if ('capture' in s) {
			// A capture of a live page, kept in the project: the video stays the same when the site changes.
			const folder = join(dir, s.capture);
			if (!existsSync(join(folder, 'screen.json'))) throw new SpecError([{ path: `screens.json: ${name}`, problem: `no capture in ${s.capture}`, fix: 'run mgs capture again' }]);
			load(name, folder);
			continue;
		}
		const file = join(dir, s.html);
		if (!existsSync(file)) throw new SpecError([{ path: `screens.json: ${name}`, problem: `${s.html} not found in ${dir}` }]);
		const store = join(CACHE, 'screens', sha(readFileSync(file), JSON.stringify(s), readFileSync(import.meta.filename)));
		if (!existsSync(store)) missing.push({ name, store });
		else load(name, store);
	}
	function load(name: string, store: string) {
		out[name] = { ...(JSON.parse(readFileSync(join(store, 'screen.json'), 'utf8')) as Screen), name };
		for (const key of [out[name].base, ...out[name].regions.map((r) => r.layer)]) assets[key] = join(store, key);
	}
	if (missing.length) {
		const tmp = tempDir();
		const server = createServer((req, res) => {
			const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname);
			const font = FONT_FILES.find((f) => path === `/asset/${f.key}`)?.path;
			const file = font ?? normalize(join(dir, path));
			if (!font && !file.startsWith(normalize(dir) + sep)) return res.writeHead(403).end();
			if (!existsSync(file)) return res.writeHead(404).end();
			res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
		});
		await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
		const browser = await launch('software', join(tmp.dir, 'chrome'));
		try {
			for (const { name, store } of missing) {
				const s = screens[name] as Extract<Screens[string], { html: string }>;
				const page = await browser.newPage();
				await page.setViewport({ width: s.width, height: s.height, deviceScaleFactor: SCALE });
				await page.goto(`http://127.0.0.1:${(server.address() as { port: number }).port}/${s.html.split(/[\\/]/).map(encodeURIComponent).join('/')}${s.state ? `#${s.state}` : ''}`, { waitUntil: 'networkidle0' });
				await page.evaluate('document.fonts.ready.then(() => {})');
				const part = `${store}.part`;
				rmSync(part, { recursive: true, force: true });
				mkdirSync(part, { recursive: true });
				await photograph(page, name, part, s);
				renameSync(part, store);
				mkdirSync(dirname(store), { recursive: true });
				await page.close();
				load(name, store);
			}
		} finally {
			await quit(browser);
			server.close();
			await tmp.clean();
		}
	}
	return { screens: out, assets };
}

/**
 * Photographs a loaded page whose regions carry `data-region`: the background without them, then each region alone on
 * transparency, and every text with its size, font and colour. Writes the pictures and screen.json into `dir`.
 */
export async function photograph(page: Page, name: string, dir: string, s: { width: number; height: number }): Promise<Screen> {
	const part = dir;
	const found = (await page.evaluate(() => {
		const rect = (r: DOMRect) => ({ x: r.x, y: r.y, w: r.width, h: r.height });
		// What isn't drawn (display:none, or hidden) belongs to another state of the page: it's no region and no text of this one.
		const shown = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
		const regions = [...document.querySelectorAll<HTMLElement>('[data-region]')].filter(shown).map((el) => ({ name: el.dataset.region!, group: el.dataset.group, rect: rect(el.getBoundingClientRect()), nested: !!el.parentElement?.closest('[data-region]') }));
		const texts: Screen['texts'] = [];
		const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (walk.nextNode()) {
			const el = walk.currentNode.parentElement!;
			const text = walk.currentNode.textContent!.trim();
			if (!text || ['SCRIPT', 'STYLE'].includes(el.tagName) || !shown(el)) continue;
			const r = document.createRange();
			r.selectNodeContents(walk.currentNode);
			const s = getComputedStyle(el);
			texts.push({ text, px: parseFloat(s.fontSize), rect: rect(r.getBoundingClientRect()), font: s.fontFamily.split(',')[0].replace(/["']/g, '').trim(), weight: Number(s.fontWeight), color: s.color, track: s.letterSpacing === 'normal' ? 0 : parseFloat(s.letterSpacing) / parseFloat(s.fontSize) });
		}
		const css = document.createElement('style');
		css.textContent = 'html.mgs-solo,html.mgs-solo body{background:transparent!important}html.mgs-solo *{visibility:hidden!important}html.mgs-solo .mgs-on,html.mgs-solo .mgs-on *{visibility:visible!important}html.mgs-base [data-region]{visibility:hidden!important}html.mgs-base [data-region] *{visibility:hidden!important}';
		document.head.append(css);
		return { regions, texts };
	})) as { regions: { name: string; group?: string; rect: Screen['regions'][number]['rect']; nested: boolean }[]; texts: Screen['texts'] };
	const bad = found.regions.find((r) => r.nested) ?? found.regions.find((r, i) => found.regions.findIndex((q) => q.name === r.name) !== i);
	if (bad) throw new SpecError([{ path: `screens.json: ${name}`, problem: `region "${bad.name}" is ${bad.nested ? 'inside another region' : 'used twice'}`, fix: bad.nested ? 'make regions siblings, each placed on its own (a card and the rows on it are two regions side by side, not one inside the other); use data-group to join them' : 'give every region its own name; use data-group for regions that belong together' }]);

	const save = async (clip: { x: number; y: number; width: number; height: number }, transparent: boolean) => {
		const png = Buffer.from(await page.screenshot({ clip, omitBackground: transparent, type: 'png' }));
		const key = `ui-${sha(png)}.png`; // named by content, so an unchanged region has the same key in every state
		writeFileSync(join(part, key), png);
		return key;
	};
	await page.evaluate(() => document.documentElement.classList.add('mgs-base'));
	const base = await save({ x: 0, y: 0, width: s.width, height: s.height }, false);
	await page.evaluate(() => document.documentElement.classList.replace('mgs-base', 'mgs-solo'));
	const regions: Screen['regions'] = [];
	for (const [i, r] of found.regions.entries()) {
		await page.evaluate((n) => document.querySelectorAll('[data-region]').forEach((el, k) => el.classList.toggle('mgs-on', k === n)), i);
		// Chrome shifts a photo that starts outside the page, so the margin stops at the page's edges.
		const x = Math.max(0, Math.floor(r.rect.x - PAD));
		const y = Math.max(0, Math.floor(r.rect.y - PAD));
		const pic = { x, y, w: Math.min(s.width, Math.ceil(r.rect.x + r.rect.w + PAD)) - x, h: Math.min(s.height, Math.ceil(r.rect.y + r.rect.h + PAD)) - y };
		regions.push({ name: r.name, group: r.group, rect: r.rect, pic, layer: await save({ x, y, width: pic.w, height: pic.h }, true) });
	}
	writeFileSync(join(part, 'screen.json'), JSON.stringify({ name, width: s.width, height: s.height, scale: SCALE, base, regions, texts: found.texts } satisfies Screen));
	return JSON.parse(readFileSync(join(part, 'screen.json'), 'utf8')) as Screen;
}
