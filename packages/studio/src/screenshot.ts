// A screenshot becomes a screen. The picture is laid out as an HTML page whose regions are pieces of it, so the usual capture
// photographs it like any other screen: the camera can click, zoom and lift out its buttons and cards. A model that can see finds
// the regions; a person (or an agent) corrects them.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { ffmpeg, tempDir } from '@mgs/engine';
import { Screens, parseWith, SpecError } from '@mgs/spec';
import { chat, jsonIn, modelAt } from './plan.ts';
import { stash } from './store.ts';

/** A region on a screenshot, in the picture's pixels. */
export interface ShotRegion { name: string; group?: string; x: number; y: number; w: number; h: number }

const slug = (s: string, or = 'screen') => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || or;
/** Width and height of a PNG, from its header. */
function pngSize(png: Buffer): { width: number; height: number } {
	if (png.length < 24 || png.readUInt32BE(12) !== 0x49484452) throw new SpecError([{ path: 'picture', problem: 'is not a PNG' }]);
	return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

/**
 * The size a screenshot is shown at, in CSS pixels: one wider than 2000 pixels is taken as a 2x (retina) screenshot, and no screen
 * is wider than 2560. A taller one is cropped to its top 2560.
 */
function cssOf(width: number, height: number): { dpr: number; W: number; H: number; cropped: boolean } {
	let dpr = width > 2000 ? 2 : 1;
	if (width / dpr > 2560) dpr = width / 2560;
	const full = Math.round(height / dpr);
	return { dpr, W: Math.round(width / dpr), H: Math.min(2560, full), cropped: full > 2560 };
}

/**
 * Keeps an uploaded picture in the project's uploads folder, as PNG whatever it came as, and says its size. `name` defaults to
 * the file's name, made into a screen name.
 */
export async function importScreenshot(dir: string, picture: Buffer, fileName: string, o: { name?: string } = {}): Promise<{ path: string; name: string; width: number; height: number }> {
	const name = slug(o.name ?? basename(fileName, extname(fileName)));
	const tmp = tempDir();
	try {
		// Only pictures, told apart by their first bytes and read as that format: a file FFmpeg would read as anything else
		// (a playlist, say) could make it open other files.
		const kind = picture.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png_pipe'
			: picture[0] === 0xff && picture[1] === 0xd8 && picture[2] === 0xff ? 'jpeg_pipe'
			: picture.subarray(0, 4).toString('latin1') === 'RIFF' && picture.subarray(8, 12).toString('latin1') === 'WEBP' ? 'webp_pipe' : null;
		if (!kind) throw new SpecError([{ path: fileName, problem: 'is not a PNG, JPEG or WebP picture', fix: 'upload a PNG, JPEG or WebP screenshot' }]);
		const src = join(tmp.dir, `in.${kind.split('_')[0]}`);
		writeFileSync(src, picture);
		const png = join(tmp.dir, 'out.png');
		await ffmpeg(['-f', kind, '-i', src, '-frames:v', '1', '-update', '1', png]).catch(() => { throw new SpecError([{ path: fileName, problem: 'is not a picture that can be read', fix: 'upload a PNG, JPEG or WebP screenshot' }]); });
		const { width, height } = pngSize(readFileSync(png));
		// A screen is at least 320 by 320 CSS pixels (a 2x screenshot has two pixels to each).
		if (width < 320 || cssOf(width, height).H < 320) throw new SpecError([{ path: fileName, problem: `is ${width}x${height}, too small to show`, fix: `use a screenshot at least 320 pixels wide and ${width > 2000 ? 640 : 320} tall` }]);
		mkdirSync(join(dir, 'uploads'), { recursive: true });
		const path = `uploads/${name}.png`;
		copyFileSync(png, join(dir, path));
		return { path, name, width, height };
	} finally { await tmp.clean(); }
}

/** Regions may not overlap or sit inside one another: a container gives way to what is in it, and a later overlap to an earlier one. */
export function tidyRegions(rs: ShotRegion[], width: number, height: number): ShotRegion[] {
	const area = (r: ShotRegion) => r.w * r.h;
	const shared = (a: ShotRegion, b: ShotRegion) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
	const clamp = (v: number, hi: number) => Math.max(0, Math.min(hi, Math.round(v)));
	// Only the part of a box on the picture counts; a box drawn backwards (a negative width) is the same box. Not numbers: dropped.
	const clamped = rs.filter((r) => r && typeof r === 'object').map((r) => {
		const [x, y, w, h] = [r.x, r.y, r.w, r.h].map(Number);
		const x1 = clamp(Math.min(x, x + w), width), x2 = clamp(Math.max(x, x + w), width);
		const y1 = clamp(Math.min(y, y + h), height), y2 = clamp(Math.max(y, y + h), height);
		return { ...r, x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
	}).filter((r) => r.w >= 16 && r.h >= 12 && area(r) < width * height * 0.6);
	// A region holding most of another is a container: drop it, keep the parts.
	const parts = clamped.filter((a) => !clamped.some((b) => b !== a && area(b) < area(a) && shared(a, b) > area(b) * 0.8));
	const kept: ShotRegion[] = [];
	for (const r of parts) if (!kept.some((k) => shared(k, r) > 0)) kept.push(r);
	// Names are slugs, each used once: a second "button" is "button-2".
	const used = new Set<string>();
	return kept.map((r) => {
		const base = slug(String(r.name ?? ''), 'region');
		let name = base;
		for (let n = 2; used.has(name); n++) name = `${base}-${n}`;
		used.add(name);
		const group = r.group ? slug(String(r.group), '') : '';
		return { name, ...(group ? { group } : {}), x: r.x, y: r.y, w: r.w, h: r.h };
	});
}

/** Asks a model that can see where the parts worth showing are. Coordinates come back on a 0-1000 scale of the picture. */
export async function findRegions(dir: string, upload: string, o: { url?: string; model?: string } = {}): Promise<{ regions: ShotRegion[]; notes: string[]; model: string }> {
	const m = await modelAt(o);
	if (!m.vision) throw new Error(`the model at ${m.url} can't see pictures: mark the regions by hand`);
	const file = join(dir, upload);
	const { width, height } = pngSize(readFileSync(file));
	// A smaller copy is quicker to read and plenty to find buttons on.
	const jpg = await ffmpeg(['-i', file, '-vf', `scale=1280:-2`, '-frames:v', '1', '-q:v', '4', '-f', 'mjpeg', '-']);
	const ask = [
		'This is a screenshot of a software product. A launch video will show it: the camera clicks buttons, zooms into parts and lifts parts out.',
		'Mark the parts worth showing: buttons, cards, charts, stat tiles, inputs, list or table rows, menus, panels, images.',
		'Answer with JSON only: {"regions":[{"name":"kebab-case-name","group":"optional","box":[x1,y1,x2,y2]}]}.',
		'box is the part\'s top-left and bottom-right corner on a 0-1000 scale of the picture\'s width and height.',
		'Between 4 and 12 regions. They sit side by side: never one inside another, never overlapping. Rows of one list or table share a group, like "rows".',
		'Names say what each part is: "new-invoice-button", "revenue-chart", "search-input", "row-1".',
	].join('\n');
	const schema = { type: 'object', properties: { regions: { type: 'array', maxItems: 16, items: { type: 'object', properties: { name: { type: 'string' }, group: { type: 'string' }, box: { type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4 } }, required: ['name', 'box'] } } }, required: ['regions'] };
	const messages = [{ role: 'user', content: [{ type: 'text', text: ask }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${jpg.toString('base64')}` } }] }];
	let answer: string;
	try { answer = await chat(m.url, m.key, m.model, messages, false, schema); } catch { answer = await chat(m.url, m.key, m.model, messages, false); }
	const raw = (jsonIn(answer) as { regions?: { name?: string; group?: string; box?: number[] }[] }).regions ?? [];
	const boxes = raw.filter((r) => Array.isArray(r.box) && r.box.length === 4 && r.box.every(Number.isFinite));
	// Some models answer in pixels of the picture they were sent, whatever they are asked.
	// Always 1280 wide, so an answer in pixels runs past 1000 for anything in the right fifth: few screens have nothing there.
	const sent = { w: 1280, h: Math.round(1280 * height / width) };
	const pixels = boxes.some((r) => r.box!.some((v) => v > 1000));
	const sx = pixels ? width / sent.w : width / 1000, sy = pixels ? height / sent.h : height / 1000;
	const found = boxes.map((r) => {
		const [x1, y1, x2, y2] = r.box!;
		return { name: r.name ?? 'region', ...(r.group ? { group: r.group } : {}), x: Math.min(x1, x2) * sx, y: Math.min(y1, y2) * sy, w: Math.abs(x2 - x1) * sx, h: Math.abs(y2 - y1) * sy };
	});
	const regions = tidyRegions(found, width, height);
	const notes = [found.length > regions.length ? `${found.length - regions.length} of the ${found.length} parts it marked were dropped: too small, overlapping, or holding others` : '', regions.length ? '' : 'it found nothing usable: draw the regions by hand'].filter(Boolean);
	return { regions, notes, model: m.model };
}

/**
 * Writes the screen: the picture in screens/, an HTML page laying it out with each region as a piece of it, and its entry in
 * screens.json. Regions are in the picture's pixels; a picture wider than 2000 pixels is taken as a 2x (retina) screenshot, and
 * one taller than 2560 CSS pixels is cropped, its regions with it.
 */
export function screenFromShot(dir: string, s: { name: string; upload: string; regions: ShotRegion[]; /** replace a screen of that name */ replace?: boolean }): { screen: string; file: string; width: number; height: number; regions: string[]; notes: string[] } {
	const name = slug(String(s.name ?? ''));
	const src = join(dir, s.upload);
	if (!existsSync(src)) throw new SpecError([{ path: s.upload, problem: 'not found in the project' }]);
	// A screen written by hand (an HTML page with no picture of the same name) is not replaced by a screenshot.
	if (existsSync(join(dir, 'screens', `${name}.html`)) && !existsSync(join(dir, 'screens', `${name}.png`))) throw new SpecError([{ path: `screens/${name}.html`, problem: 'is a screen written by hand', fix: 'give the screenshot another name' }]);
	// A screen of that name already in use is replaced only when asked, and its picture and page are kept in history/files/.
	const taken = existsSync(join(dir, 'screens.json')) && (() => { try { return name in JSON.parse(readFileSync(join(dir, 'screens.json'), 'utf8')); } catch { return false; } })();
	if (taken && !s.replace) throw new SpecError([{ path: `screens.json: ${name}`, problem: 'there is already a screen of that name', fix: 'give the screenshot another name, or replace it (--replace)' }]);
	if (taken) for (const f of [`screens/${name}.png`, `screens/${name}.html`]) stash(dir, f);
	const { width, height } = pngSize(readFileSync(src));
	const notes: string[] = [];
	const { dpr, W, H, cropped } = cssOf(width, height);
	if (cropped) notes.push('the screenshot is taller than a screen can be: only its top 2560 points are used');
	// Regions are kept to the part of the picture that is shown.
	const regions = tidyRegions(s.regions, width, Math.min(height, Math.round(H * dpr))).map((r) => ({ ...r, x: r.x / dpr, y: r.y / dpr, w: r.w / dpr, h: r.h / dpr }));
	if (regions.length < s.regions.length) notes.push(`${s.regions.length - regions.length} regions were dropped: off the picture, too small, or overlapping another`);
	const screensFile = join(dir, 'screens.json');
	let screens: Record<string, unknown> = {};
	if (existsSync(screensFile)) try { screens = JSON.parse(readFileSync(screensFile, 'utf8')) ?? {}; } catch (e) { throw new SpecError([{ path: 'screens.json', problem: `not valid JSON: ${(e as Error).message}` }]); }
	const file = `screens/${name}.html`;
	screens[name] = { html: file, width: W, height: H };
	// Checked before anything is written.
	parseWith(Screens, screens);
	mkdirSync(join(dir, 'screens'), { recursive: true });
	const picture = `${name}.png`;
	copyFileSync(src, join(dir, 'screens', picture));
	const px = (v: number) => `${Math.round(v * 100) / 100}px`;
	const esc = (v: string) => v.replace(/[&"<>]/g, (c) => `&#${c.charCodeAt(0)};`);
	// Under each region, a blurred hole: when a region lifts out of the screen, what stays behind is a soft shadow of it, not a copy.
	const html = `<!doctype html><meta charset="utf-8"><title>${esc(name)}</title>
<style>html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}body{background:url("${picture}") 0 0/${W}px auto no-repeat;position:relative}[data-region]{position:absolute;background-image:url("${picture}");background-size:${W}px auto;background-repeat:no-repeat}.hole{position:absolute;display:none;backdrop-filter:blur(14px);border-radius:6px}html.mgs-base .hole{display:block}</style>
${regions.map((r) => `<i class="hole" style="left:${px(r.x)};top:${px(r.y)};width:${px(r.w)};height:${px(r.h)}"></i>`).join('\n')}
${regions.map((r) => `<div data-region="${esc(r.name)}"${r.group ? ` data-group="${esc(r.group)}"` : ''} style="left:${px(r.x)};top:${px(r.y)};width:${px(r.w)};height:${px(r.h)};background-position:${px(-r.x)} ${px(-r.y)}"></div>`).join('\n')}
`;
	writeFileSync(join(dir, file), html);
	writeFileSync(screensFile, `${JSON.stringify(screens, null, 2)}\n`);
	return { screen: name, file, width: W, height: H, regions: regions.map((r) => r.name), notes };
}

/** The upload a screen was made from, if it was made from one. */
export const shotOf = (dir: string, html: string) => {
	const name = basename(html, '.html');
	return html.startsWith('screens/') && existsSync(join(dir, 'screens', `${name}.png`)) ? `screens/${name}.png` : null;
};
