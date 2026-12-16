// The page the engine loads. It exposes these to the host:
//   mgsReady      a promise: fonts and pictures are loaded
//   mgsSeek(t)    shows time t; resolves when everything on that frame is decoded. mgsSeek(t, true) keeps the background
//                 as it was, for the sub-frames of motion blur
//   mgsTell()     what the custom scenes say about themselves: their sounds and what they ask of the music
//   mgsMeasure(t) shows time t and returns the fastest visible movement around it, in pixels per frame (for motion blur)
// and for the checker: mgsTexts() lists the text on screen, mgsLooks(id) and
// mgsStand(id) describe a shot, mgsInk(false) hides the letters but keeps what's behind them.
import * as React from 'react';
import type { CSSProperties } from 'react';
import * as jsx from 'react/jsx-runtime';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { TCustom, Timeline, TShot } from '@mgs/spec';
import { assetUrl, library, libraryUrl, settle, track } from './assets.tsx';
import { Backdrop, paint, tint } from './backdrop.tsx';
import * as toolkit from './scene.tsx';
import { Shot } from './shots.tsx';
import { ease, prog } from './time.ts';
import { arrive, leave } from './moves.ts';

const { timeline: tl, fonts } = JSON.parse(document.getElementById('data')!.textContent!) as { timeline: Timeline; fonts: { family: string; weight: string; key: string }[] };
const { w, h } = tl.frame;

// Custom scenes arrive in a script of their own, loaded after this one, and find the toolkit and React here.
const scenes: Record<string, { default: toolkit.Scene }> = {};
Object.assign(window, {
	// The 3D kit is a script of its own, loaded only for films that use it; it finds React and the picture tracking here.
	mgsScenes: scenes, mgsKit: toolkit, mgsReact: toolkit.react, mgsJsx: jsx, mgsAssets: { assetUrl, track, library, libraryUrl }, mgsReactAll: React,
	// The scene builder points clocks, random numbers and the network here.
	mgsBanned: new Proxy({}, { get: (_, what) => function banned() { throw new Error(`a scene can't use ${String(what).replace('_', '.')}: its picture may depend only on the time it's given. For fixed variety use rand(n) from 'mgs'`); } }),
});
function setting(shot: TCustom): toolkit.Setting {
	const b = (n: number) => Math.round((shot.start + (n * 60) / tl.bpm) * tl.fps) / tl.fps - shot.start;
	return { b, len: shot.end - shot.start, f: tl.frame, wide: tl.frame.format === '16:9', brand: tl.brand, c: tl.brand.colours, screens: tl.screens };
}
const sceneOf = (shot: TCustom) => {
	const s = scenes[shot.scene]?.default;
	if (!s?.draw) throw new Error(`scenes/${shot.scene}.tsx has no scene: end it with "export default scene({ draw: ... })"`);
	return s;
};
// The engine watches everything in here for movement and text, so a scene needs no markers of its own.
const Custom = ({ shot, t }: { shot: TCustom; t: number }) => <div data-free="" style={{ position: 'absolute', inset: 0 }}>{sceneOf(shot).draw({ ...setting(shot), t, now: Math.round(t * tl.fps) / tl.fps })}</div>;

/**
 * At a cut, the shot's content (not its backdrop) carries motion across: it leaves along the seam in its last third of a second,
 * speeding up, and the next shot's content arrives the same way. A custom scene that moves its own content across the cut
 * (with leave and arrive) is left alone.
 */
function seamStyle(shot: TShot, local: number): CSSProperties {
	const len = shot.end - shot.start;
	// A held 2D shot keeps breathing: the camera pushes in slowly, as in top films (measured: about 1% of the frame a second).
	// Shots with a camera of their own (ui, devices, props, 3D, custom scenes) are left to it.
	const flat = shot.type === 'statement' || shot.type === 'metric' || shot.type === 'code' || (shot.type === 'end-card' && shot.look !== '3d');
	// It grows to its laid-out size, never past it, so text stays inside the safe area.
	const push = flat ? `scale(${(1 - PUSH * len * (1 - ease.camera(Math.min(1, local / len)))).toFixed(5)})` : '';
	let s: CSSProperties = {};
	// A custom scene paints its own ground and moves its own content; the engine carries it across a cut only if it asks.
	if (shot.type !== 'custom' || sceneOf(shot).seams === 'engine') {
		if (shot.seam?.out && local > len - 0.33) s = leave(local, len, shot.seam.out, true);
		else if (shot.seam?.in && local < 0.45) s = arrive(local, 0, shot.seam.in, true);
	}
	const transform = [s.transform, push].filter(Boolean).join(' ');
	return { ...s, ...(transform ? { transform, transformOrigin: '50% 50%' } : {}) };
}
/** The slow push on a held flat shot, in scale a second. */
const PUSH = 0.012;

/** One shot on its own full-screen panel. The next shot's transition decides how it leaves. */
function Panel({ shot, next, t }: { shot: TShot; next?: TShot; t: number }) {
	const local = t - shot.start;
	const { kind, dur } = shot.transition;
	const p = dur ? prog(t, shot.start, dur, ease.push) : 1;
	const gone = next && next.transition.dur ? prog(t, next.start, next.transition.dur, ease.push) : 0;
	const pushed = next?.transition.kind === 'push' ? gone : 0;
	return (
		<div data-m="" data-shot={shot.id} style={{
			position: 'absolute', inset: 0, overflow: 'hidden',
			transform: kind === 'push' && p < 1 ? `translateY(${(1 - p) * h}px)` : pushed ? `translateY(${pushed * -0.3 * h}px)` : undefined,
			clipPath: kind === 'wipe' && p < 1 ? `inset(${(1 - p) * 100}% 0 0 0)` : undefined,
		}}>
			{shot.backdrop !== 'none' && <Backdrop frame={tl.frame} brand={tl.brand} kind={shot.backdrop} t={t} fps={tl.fps} />}
			<div style={{ position: 'absolute', inset: 0, ...seamStyle(shot, local) }}>
				{shot.type === 'custom' ? <Custom shot={shot} t={local} /> : <Shot tl={tl} shot={shot} t={local} />}
			</div>
			{gone > 0 && <div style={{ position: 'absolute', inset: 0, background: tl.brand.colours.ink, opacity: gone * 0.45 }} />}
		</div>
	);
}

function Scene({ t }: { t: number }) {
	return (
		<div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', background: tint(tl.brand.colours.ink, '#000000', 0) }}>
			{tl.shots.map((s, i) => (t >= s.start && t < s.until ? <Panel key={s.id} shot={s} next={tl.shots[i + 1]} t={t} /> : null))}
		</div>
	);
}

const style = document.createElement('style');
style.textContent = '*{box-sizing:border-box;margin:0;padding:0}html,body{overflow:hidden;background:#000}img{max-width:none}';
document.head.append(style);

const root = createRoot(document.getElementById('stage')!);
const last = tl.frames / tl.fps - 1e-4;
const draw = (t: number) => flushSync(() => root.render(<Scene t={Math.min(last, Math.max(0, t))} />));

library.index = tl.library ?? {};
async function load() {
	// The project's library assets: open fonts under their own names, icons warmed, shader code read.
	const lib = Object.entries(library.index);
	await Promise.all(lib.flatMap(([name, a]) => [
		...(a.kind === 'font' ? (a.weights ?? []).map(async (w) => document.fonts.add(await new FontFace(a.family!, `url(${libraryUrl(name, `${w}.woff2`)})`, { weight: String(w) }).load())) : []),
		...(a.kind === 'icon' ? [(() => { const i = new Image(); i.src = libraryUrl(name); return i.decode(); })()] : []),
		...(a.kind === 'glsl' ? [fetch(libraryUrl(name)).then((r) => r.text()).then((t) => { library.glsl[name] = t; })] : []),
	]));
	await Promise.all(fonts.map(async (f) => document.fonts.add(await new FontFace(f.family, `url(${assetUrl(f.key)})`, { weight: f.weight }).load())));
	// Warm the cache, so no frame waits for a first download.
	const keys = new Set([tl.brand.logo, ...Object.values(tl.screens).flatMap((s) => [s.base, ...s.regions.map((r) => r.layer)])]);
	await Promise.all([...keys].map((k) => { const i = new Image(); i.src = assetUrl(k); return i.decode(); }));
}

const corners = () => [...document.querySelectorAll<HTMLElement>('[data-m],[data-free] *')].map((el) => [el, el.getBoundingClientRect()] as const);
const inView = (x: number, y: number) => x > -40 && y > -40 && x < w + 40 && y < h + 40;

function speed(t: number): number {
	const d = 0.25 / tl.fps;
	paint.off = true;
	draw(t - d);
	const a = new Map(corners());
	draw(t + d);
	paint.off = false;
	let fastest = 0;
	for (const [el, q] of corners()) {
		const p = a.get(el);
		if (!p || !q.width || !p.width) continue;
		for (const [ax, ay, bx, by] of [[p.left, p.top, q.left, q.top], [p.right, p.top, q.right, q.top], [p.left, p.bottom, q.left, q.bottom], [p.right, p.bottom, q.right, q.bottom]]) {
			if (inView(ax, ay) || inView(bx, by)) fastest = Math.max(fastest, Math.hypot(bx - ax, by - ay));
		}
	}
	return fastest * 2; // the two samples are half a frame apart
}

/** How see-through an element is, counting everything it lies in. */
function opacityOf(el: Element): number {
	let o = 1;
	for (let e: Element | null = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
	return o;
}
/** Whether something opaque lies over a text. */
function covered(el: Element, r: { x0: number; y0: number; x1: number; y1: number }): boolean {
	return [0.15, 0.5, 0.85].every((p) => {
		for (const over of document.elementsFromPoint(r.x0 + (r.x1 - r.x0) * p, (r.y0 + r.y1) / 2)) {
			if (el.contains(over) || over.contains(el)) return false;
			const { backgroundColor, opacity } = getComputedStyle(over);
			if (Number(opacity) > 0.9 && !/^rgba\(.*, 0(\.\d+)?\)$|transparent/.test(backgroundColor)) return true;
		}
		return false;
	});
}
/** What a shot looks like, as text. The order in which styles were set doesn't matter. */
const looks = (shot: string) => document.querySelector(`[data-shot="${shot}"]`)!.innerHTML.replace(/style="([^"]*)"/g, (_, s: string) => s.split(/; ?/).filter(Boolean).sort().join(';'));

/** Where everything in a shot stands, to 2 px. Two moments with the same answer look the same to a viewer. */
const stand = (shot: string) => [...document.querySelectorAll<HTMLElement>(`[data-shot="${shot}"] *`)].map((el) => {
	const r = el.getBoundingClientRect();
	if (r.right < 0 || r.bottom < 0 || r.left > w || r.top > h) return '';
	const s = getComputedStyle(el);
	return [...[r.x, r.y, r.width, r.height].map((v) => Math.round(v / 2)), Math.round(Number(s.opacity) * 10), s.backgroundColor, s.color, s.stroke, s.filter, el.childElementCount ? '' : el.textContent].join();
}).join('|');

/** Scenes may draw text without the toolkit's components. Every element with letters of its own counts as one text. */
const loose = () => [...document.querySelectorAll<HTMLElement>('[data-free] *')].filter((el) => !el.closest('[data-text],[data-scenery]') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()));

export interface SeenText { shot: string; text: string; size: number; opacity: number; colours: string[]; rect: { x: number; y: number; w: number; h: number } }
function texts(): SeenText[] {
	return [...document.querySelectorAll<HTMLElement>('[data-text]')].filter((el) => !el.closest('[data-scenery]')).concat(loose()).flatMap((el) => {
		const free = !!el.closest('[data-free]');
		const leaves = [el, ...el.querySelectorAll<HTMLElement>('*')].filter((x) => !x.closest('[data-scenery]') && [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()));
		// Measure the letters, not the boxes around them.
		const r = leaves.reduce((a, x) => {
			const range = document.createRange();
			range.selectNodeContents(x);
			const q = range.getBoundingClientRect();
			// In a scene, parts of a text can wait behind a mask, like the next digit of a counter. Only what shows counts. A line's
			// box is also taller than its letters.
			const trim = free ? q.height * 0.1 : 0;
			const b = { left: q.left, top: q.top + trim, right: q.right, bottom: q.bottom - trim };
			for (let e = free ? x.parentElement : null; e && !e.dataset.free; e = e.parentElement) if (getComputedStyle(e).overflow === 'hidden') {
				const m = e.getBoundingClientRect();
				[b.left, b.top, b.right, b.bottom] = [Math.max(b.left, m.left), Math.max(b.top, m.top), Math.min(b.right, m.right), Math.min(b.bottom, m.bottom)];
			}
			if (b.right - b.left < 1 || b.bottom - b.top < 1) return a;
			return { x0: Math.min(a.x0, b.left), y0: Math.min(a.y0, b.top), x1: Math.max(a.x1, b.right), y1: Math.max(a.y1, b.bottom) };
		}, { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
		if (r.x1 <= r.x0) return []; // all of it is behind a mask
		return [{
			shot: el.closest<HTMLElement>('[data-shot]')!.dataset.shot!, text: el.dataset.text ?? el.textContent!.trim(),
			// A scene can scale its text, so there the size on screen counts.
			size: (el.dataset.size ? Number(el.dataset.size) : parseFloat(getComputedStyle(el).fontSize)) * (free ? scaleOf(el) : 1), opacity: free && covered(el, r) ? 0 : opacityOf(el),
			colours: [...new Set(leaves.map((x) => getComputedStyle(x).color))], rect: { x: r.x0, y: r.y0, w: r.x1 - r.x0, h: r.y1 - r.y0 },
		}];
	});
}
/** How much larger an element appears than it was laid out: the scale of everything it lies in. */
function scaleOf(el: HTMLElement): number {
	let m = new DOMMatrix();
	for (let e: HTMLElement | null = el; e; e = e.parentElement) { const { transform } = getComputedStyle(e); if (transform !== 'none') m = new DOMMatrix(transform).multiply(m); }
	return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
}
const noInk = document.createElement('style');
noInk.textContent = '[data-text],[data-text] *{color:transparent!important}[data-free] :not([data-scenery],[data-scenery] *){-webkit-text-fill-color:transparent!important}';

Object.assign(window, {
	mgsTexts: texts,
	mgsLooks: looks,
	mgsStand: stand,
	mgsInk: (on: boolean) => { if (on) noInk.remove(); else document.head.append(noInk); },
	mgsReady: load().then(settle), // and whatever the 3D script began loading as it started
	mgsTell: () => Object.fromEntries(tl.shots.flatMap((s) => (s.type === 'custom' ? [[s.id, toolkit.tell(sceneOf(s), setting(s))]] : []))),
	mgsSeek: async (t: number, hold = false) => { paint.off = hold; draw(t); paint.off = false; await settle(); },
	// Measuring draws two neighbouring times first. All three draws happen in one go, so Chrome never shows the other two.
	mgsMeasure: async (t: number) => { const px = speed(t); draw(t); await settle(); return px; },
});
