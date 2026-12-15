// A product's public page becomes a screen of a project: photographed at 3x with its main parts as regions, plus a first guess
// at the brand (name, colours, logo). Everything is saved in the project folder, so the video doesn't change when the site does.
//
// Safety (plan §8): only http and https; no private, local or link-local addresses, neither for the page nor for anything it
// loads or redirects to; nothing from the page is ever treated as an instruction, only as pictures, text and colours.
import { lookup } from 'node:dns/promises';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { isIP } from 'node:net';
import { join, resolve } from 'node:path';
import { launch, quit, tempDir } from '@mgs/engine';
import { photograph } from './capture.ts';

const SCALE = 3;

/** Addresses no capture may reach: this machine, private networks, link-local and the like. */
export function isPrivate(ip: string): boolean {
	if (ip.startsWith('::ffff:')) return isPrivate(ip.slice(7));
	if (isIP(ip) === 4) {
		const [a, b] = ip.split('.').map(Number);
		return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
	}
	const v = ip.toLowerCase();
	return v === '::' || v === '::1' || /^f[cd]/.test(v) || /^fe[89ab]/.test(v);
}

const verdicts = new Map<string, Promise<boolean>>();
/** Whether a URL may be loaded. Each host is resolved once; every address it has must be public. */
async function allowed(url: string, local: boolean): Promise<boolean> {
	let u: URL;
	try { u = new URL(url); } catch { return false; }
	if (u.protocol === 'data:' || u.protocol === 'blob:') return true;
	if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
	if (local) return true;
	const host = u.hostname.replace(/^\[|\]$/g, '');
	if (host === 'localhost' || host.endsWith('.localhost')) return false;
	if (!verdicts.has(host)) verdicts.set(host, (async () => { try { const all = await lookup(host, { all: true }); return all.length > 0 && all.every((a) => !isPrivate(a.address)); } catch { return false; } })());
	return verdicts.get(host)!;
}

export interface BrandGuess { name: string; colours: { primary: string; accent: string; ink: string; paper: string }; fonts: { heading: string; body: string }; logo?: string }
export interface UrlCaptureResult { screen: string; folder: string; regions: string[]; brand: BrandGuess; notes: string[] }

/**
 * Captures `url` into the project at `project`, as the screen `name`. Writes captures/<name>/, adds the screen to screens.json,
 * and writes brand.json and the logo if the project has no brand yet. `allowLocal` is for tests and your own dev server.
 */
export async function captureUrl(url: string, project: string, o: { name?: string; width?: number; height?: number; allowLocal?: boolean; /** take the brand from the page even if the project has one */ replaceBrand?: boolean } = {}): Promise<UrlCaptureResult> {
	const dir = resolve(project);
	const name = o.name ?? 'home';
	if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new Error(`"${name}" can't be a screen name: use lowercase letters, digits and dashes`);
	if (!(await allowed(url, !!o.allowLocal))) throw new Error(`won't capture ${url}: only public http and https addresses can be captured`);
	const [width, height] = [o.width ?? 1440, o.height ?? 900];
	const notes: string[] = [];
	const tmp = tempDir();
	const browser = await launch('software', join(tmp.dir, 'chrome'));
	try {
		const page = await browser.newPage();
		await page.setViewport({ width, height, deviceScaleFactor: SCALE });
		await page.setRequestInterception(true);
		let blocked = 0;
		page.on('request', (r) => { void allowed(r.url(), !!o.allowLocal).then((ok) => (ok ? r.continue() : (blocked++, r.abort('blockedbyclient')))).catch(() => {}); });
		const res = await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
		if (!res || !res.ok()) throw new Error(`${url} answered ${res?.status() ?? 'nothing'}`);
		if (!(await allowed(page.url(), !!o.allowLocal))) throw new Error(`${url} redirected to an address that can't be captured`);
		await page.evaluate('document.fonts.ready.then(() => {})');
		await new Promise((r) => setTimeout(r, 600)); // late fades and lazy pictures
		if (blocked) notes.push(`${blocked} request${blocked > 1 ? 's' : ''} to private or unsupported addresses were blocked`);

		// Find the parts worth moving: buttons, cards and pictures, side by side, never one inside another.
		const found = (await page.evaluate(PICK)) as { regions: string[]; brand: BrandGuess; logo: { x: number; y: number; w: number; h: number } | null };
		if (!found.regions.length) notes.push('no clear buttons, cards or pictures were found; the screen has no regions');

		const folder = join('captures', name);
		const out = join(dir, folder);
		rmSync(out, { recursive: true, force: true });
		mkdirSync(out, { recursive: true });
		// The logo first, while nothing is hidden yet.
		const takeBrand = o.replaceBrand || !existsSync(join(dir, 'brand.json'));
		if (found.logo && takeBrand) {
			const png = Buffer.from(await page.screenshot({ clip: { x: found.logo.x, y: found.logo.y, width: found.logo.w, height: found.logo.h }, omitBackground: true, type: 'png' }));
			writeFileSync(join(dir, 'logo.png'), png);
			found.brand.logo = 'logo.png';
		} else if (!found.logo) notes.push('no logo found; add one to brand.json');
		await photograph(page, name, out, { width, height });

		const screensFile = join(dir, 'screens.json');
		const screens = existsSync(screensFile) ? JSON.parse(readFileSync(screensFile, 'utf8')) : {};
		screens[name] = { capture: folder.replace(/\\/g, '/') };
		writeFileSync(screensFile, `${JSON.stringify(screens, null, 2)}\n`);
		if (takeBrand) {
			const { colours } = found.brand;
			writeFileSync(join(dir, 'brand.json'), `${JSON.stringify({ name: found.brand.name, logo: found.brand.logo ?? 'logo.svg', colours, fonts: { display: 'Instrument Sans', body: 'Inter' } }, null, 2)}\n`);
			notes.push(`brand.json written from the page; its fonts (${found.brand.fonts.heading}, ${found.brand.fonts.body}) map to Instrument Sans and Inter until you hold a licence for them`);
		}
		return { screen: name, folder, regions: found.regions, brand: found.brand, notes };
	} finally {
		await quit(browser);
		await tmp.clean();
	}
}

/** Runs in the page: marks regions with data-region, and guesses the brand. Plain JS, as it's sent as a string. */
const PICK = `(() => {
	const W = innerWidth, H = innerHeight;
	const visible = (el) => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.5; };
	const box = (el) => el.getBoundingClientRect();
	const inside = (r) => r.left >= 0 && r.top >= 0 && r.right <= W && r.bottom <= H;
	const rgb = (c) => { const m = c.match(/[\\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
	const solid = (c) => { const [, , , a = 1] = rgb(c); return a > 0.9; };
	const words = (el) => (el.getAttribute('aria-label') || el.getAttribute('alt') || el.innerText || '').trim().replace(/\\s+/g, ' ');
	const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(0, 3).join('-');
	const cands = [];
	for (const el of document.querySelectorAll('a, button, [role=button], input[type=submit], div, section, article, li, figure, form, img, video, canvas, svg, aside, header, nav')) {
		if (!visible(el)) continue;
		const r = box(el);
		if (!inside(r) || r.width < 60 || r.height < 28 || r.width * r.height < 2500) continue;
		const s = getComputedStyle(el);
		const tag = el.tagName.toLowerCase();
		const text = words(el);
		const buttony = /^(a|button|input)$/.test(tag) || el.getAttribute('role') === 'button';
		const filled = solid(s.backgroundColor) && s.backgroundColor !== getComputedStyle(el.parentElement || document.body).backgroundColor;
		const edged = s.boxShadow !== 'none' || (parseFloat(s.borderWidth) > 0 && solid(s.borderColor));
		let kind = null, score = 0;
		if (buttony && (filled || edged) && text && text.length < 40 && r.height < 90) { kind = 'button'; score = 3; }
		else if (/^(img|video|canvas|svg)$/.test(tag) && r.width >= 100 && r.height >= 60) { kind = 'picture'; score = 2; }
		else if ((filled || edged) && parseFloat(s.borderRadius) > 0 && r.width >= 120 && r.height >= 60 && r.width <= W * 0.95 && r.height <= H * 0.9) { kind = 'card'; score = 1.5 + Math.min(1, (r.width * r.height) / (W * H * 0.2)); }
		if (kind) cands.push({ el, r, kind, score, text });
	}
	cands.sort((a, b) => b.score - a.score);
	const taken = [];
	const overlaps = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
	for (const c of cands) {
		if (taken.length >= 16) break;
		if (taken.some((t) => overlaps(t.r, c.r))) continue;
		taken.push(c);
	}
	const names = new Set();
	const regions = taken.map((c) => {
		let base = slug(c.text) || c.kind, n = base, i = 2;
		if (/^[0-9]/.test(n)) n = base = c.kind + '-' + n;
		while (names.has(n)) n = base + '-' + i++;
		names.add(n);
		c.el.setAttribute('data-region', n);
		return n;
	});
	// Colours, weighted by the area they cover. Saturated ones are brand colours; the darkest text is the ink.
	const area = new Map(), text = new Map(), btn = new Map();
	const hex = (c) => '#' + rgb(c).slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
	for (const el of document.querySelectorAll('body *')) {
		if (!visible(el)) continue;
		const r = box(el); const a = Math.max(0, Math.min(r.right, W) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
		if (!a) continue;
		const s = getComputedStyle(el);
		if (solid(s.backgroundColor)) { const k = hex(s.backgroundColor); area.set(k, (area.get(k) || 0) + a); if (el.closest('a, button')) btn.set(k, (btn.get(k) || 0) + a * 4); }
		if (el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) { const k = hex(s.color); text.set(k, (text.get(k) || 0) + el.innerText.length); }
	}
	const hsl = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2, d = mx - mn; const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; let hue = 0; if (d) hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (hue * 60 + 360) % 360, s, l }; };
	const rank = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
	const brandy = (h) => { const c = hsl(h); return c.s > 0.35 && c.l > 0.2 && c.l < 0.8; };
	const colourful = [...new Set([...rank(btn), ...rank(area), ...rank(text)])].filter(brandy);
	const primary = colourful[0] || '#2F5BEA';
	const accent = colourful.find((c) => Math.min(Math.abs(hsl(c).h - hsl(primary).h), 360 - Math.abs(hsl(c).h - hsl(primary).h)) > 35) || '#FFB020';
	const ink = rank(text).filter((c) => hsl(c).l < 0.3)[0] || '#111418';
	const paper = rank(area).filter((c) => hsl(c).l > 0.88)[0] || '#F4F5F7';
	// The logo: a picture in the header or a link home that says it's a logo, or the first picture in the header.
	const header = document.querySelector('header, nav, [role=banner]') || document.body;
	const logos = [...header.querySelectorAll('img, svg')].filter((el) => visible(el) && inside(box(el)) && box(el).width >= 16 && box(el).width < W * 0.4);
	const named = logos.find((el) => /logo|brand/i.test([el.getAttribute('alt'), el.getAttribute('class'), el.id, el.getAttribute('src'), el.closest('a')?.getAttribute('class')].join(' '))) || logos.find((el) => el.closest('a[href="/"], a[href="./"]')) || logos[0];
	const lr = named && box(named);
	const site = document.querySelector('meta[property="og:site_name"]')?.content || document.title.split(/[|\\-–—:·]/)[0].trim() || location.hostname;
	const font = (el) => (el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim() : 'unknown');
	return { regions, logo: lr ? { x: lr.x, y: lr.y, w: lr.width, h: lr.height } : null,
		brand: { name: site.slice(0, 40), colours: { primary, accent, ink, paper }, fonts: { heading: font(document.querySelector('h1, h2')), body: font(document.querySelector('p') || document.body) } } };
})()`;
