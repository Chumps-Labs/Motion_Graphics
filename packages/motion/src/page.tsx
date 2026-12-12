// The page the engine loads. It exposes these to the host:
//   mgsReady      a promise: fonts and pictures are loaded
//   mgsSeek(t)    shows time t; resolves when everything on that frame is decoded. mgsSeek(t, true) keeps the background
//                 as it was, for the sub-frames of motion blur
//   mgsMeasure(t) shows time t and returns the fastest visible movement around it, in pixels per frame (for motion blur)
// and for the checker: mgsTexts() lists the text on screen, mgsInk(false) hides the letters but keeps what's behind them.
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { Timeline, TShot } from '@mgs/spec';
import { assetUrl, settle } from './assets.tsx';
import { Backdrop, paint, tint } from './backdrop.tsx';
import { Shot } from './shots.tsx';
import { ease, prog } from './time.ts';

const { timeline: tl, fonts } = JSON.parse(document.getElementById('data')!.textContent!) as { timeline: Timeline; fonts: { family: string; weight: string; key: string }[] };
const { w, h } = tl.frame;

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
			<Backdrop frame={tl.frame} brand={tl.brand} kind={shot.backdrop} t={t} fps={tl.fps} />
			<Shot tl={tl} shot={shot} t={local} />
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

async function load() {
	await Promise.all(fonts.map(async (f) => document.fonts.add(await new FontFace(f.family, `url(${assetUrl(f.key)})`, { weight: f.weight }).load())));
	// Warm the cache, so no frame waits for a first download.
	const keys = new Set([tl.brand.logo, ...Object.values(tl.screens).flatMap((s) => [s.base, ...s.regions.map((r) => r.layer)])]);
	await Promise.all([...keys].map((k) => { const i = new Image(); i.src = assetUrl(k); return i.decode(); }));
}

const corners = () => [...document.querySelectorAll<HTMLElement>('[data-m]')].map((el) => [el, el.getBoundingClientRect()] as const);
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

export interface SeenText { shot: string; text: string; size: number; colours: string[]; rect: { x: number; y: number; w: number; h: number } }
function texts(): SeenText[] {
	return [...document.querySelectorAll<HTMLElement>('[data-text]')].map((el) => {
		const leaves = [el, ...el.querySelectorAll<HTMLElement>('*')].filter((x) => [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()));
		// Measure the letters, not the boxes around them.
		const r = leaves.reduce((a, x) => {
			const range = document.createRange();
			range.selectNodeContents(x);
			const b = range.getBoundingClientRect();
			return { x0: Math.min(a.x0, b.left), y0: Math.min(a.y0, b.top), x1: Math.max(a.x1, b.right), y1: Math.max(a.y1, b.bottom) };
		}, { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
		return {
			shot: el.closest<HTMLElement>('[data-shot]')!.dataset.shot!, text: el.dataset.text!, size: Number(el.dataset.size),
			colours: [...new Set(leaves.map((x) => getComputedStyle(x).color))], rect: { x: r.x0, y: r.y0, w: r.x1 - r.x0, h: r.y1 - r.y0 },
		};
	});
}
const noInk = document.createElement('style');
noInk.textContent = '[data-text],[data-text] *{color:transparent!important}';

Object.assign(window, {
	mgsTexts: texts,
	mgsInk: (on: boolean) => { if (on) noInk.remove(); else document.head.append(noInk); },
	mgsReady: load(),
	mgsSeek: async (t: number, hold = false) => { paint.off = hold; draw(t); paint.off = false; await settle(); },
	// Measuring draws two neighbouring times first. All three draws happen in one go, so Chrome never shows the other two.
	mgsMeasure: async (t: number) => { const px = speed(t); draw(t); await settle(); return px; },
});
