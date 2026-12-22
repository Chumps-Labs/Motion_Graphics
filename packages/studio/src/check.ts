// Finds what a viewer would notice: text that can't be read in time, is too small, runs out of the safe area, sits on
// clutter or lacks contrast. Most rules read the timeline; the rest look at real frames. Every finding says how to fix it.
import { ffmpeg, loudness, probe, prepareSound, withStage, type Gl, type Stage } from '@mgs/engine';
import { brandHues, chroma, COLOUR, filmFor, frameRegion, hue, hueGradients, hueSpread, is3d, lookOf, oklab, ownLook, paletteProblems, plain, resolveLook, toStage, union, type Brand, type Look, type Format, type Run, type Timeline, type TShot } from '@mgs/spec';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { looksOf, sameAgain } from './looks.ts';
import { timelineOf, type Project } from './project.ts';

export interface Finding {
	level: 'error' | 'warning';
	rule: string;
	format: Format;
	shot?: string;
	/** seconds into the video */
	at?: number;
	problem: string;
	fix: string;
}

interface Line { runs: Run[]; from: number; to: number; what: string; /** when it's at rest, for copy that was measured */ rest?: number }

/** The copy of custom shots, by shot id. It can't be read from the timeline, so `watch` measures it. */
type Watched = Record<string, Line[]>;

/** Every piece of copy in a shot, and when it's on screen (video time). */
function copyOf(s: TShot, watched: Watched): Line[] {
	const at = (t: number) => s.start + t;
	switch (s.type) {
		case 'custom': return watched[s.id] ?? [];
		case 'statement': case 'ui-layers': case 'device': case 'prop': if (!s.lines.length) return [];
			return [{ runs: s.lines.flatMap((l, i) => [...(i ? [{ text: ' ', em: false }] : []), ...l.runs]), from: at(s.lines[0].at), to: s.end, what: 'text' }];
		case 'ui': case 'clip': case 'code': return s.captions.map((c, i) => ({ runs: c.runs, from: at(c.at), to: s.captions[i + 1] ? at(s.captions[i + 1].at - 0.2) : s.end, what: 'caption' }));
		case 'metric': return [{ runs: s.label, from: at(s.countAt + 0.15), to: s.end, what: 'label' }];
		case 'end-card': return [{ runs: s.tagline, from: at(s.nameAt + 0.35), to: s.end, what: 'tagline' }, { runs: s.cta, from: at(s.ctaAt), to: s.end, what: 'cta' }].filter((l) => l.runs.length);
	}
}

/** Seconds needed to read text (craft T-5), after a short entrance. A bare number or a time is taken in at a glance. */
export const readingTime = (text: string) => /^\s*\p{L}\s*$/u.test(text) ? 0.1 /* one letter of a word that builds itself is seen, not read */ : /^[\d\s.,:%$€£+-]+([ap]m)?$/.test(text) ? 0.5 : Math.max(0.83, text.trim().split(/\s+/).length * 0.343, text.length / 20) + 0.2;

/**
 * Whether a text is one card of a sentence that runs across cards: a word or two, replaced by the next card or replacing the last. The eye
 * stays where it is and takes a word in at reading speed (craft T-5), with nothing to find first.
 */
function card(lines: Line[], i: number): boolean {
	const short = (l?: Line) => !!l && plain(l.runs).trim().split(/\s+/).length <= 2;
	const meets = (a?: Line, b?: Line) => !!a && !!b && b.from - a.to < 0.25 && b.from - a.to > -0.25;
	return short(lines[i]) && ((meets(lines[i], lines[i + 1]) && short(lines[i + 1])) || (meets(lines[i - 1], lines[i]) && short(lines[i - 1])));
}

/** Checks that need no browser. */
export function checkTimeline(tl: Timeline, watched: Watched = {}): Finding[] {
	const out: Finding[] = [];
	const { format } = tl.frame;
	const beat = 60 / tl.bpm;
	const say = (f: Omit<Finding, 'format'>) => out.push({ ...f, format });

	// 3D is for the moments that need depth: everywhere, it stops being special and renders three to five times slower.
	const total = tl.shots.at(-1)?.end ?? 0;
	const deep = tl.shots.filter(is3d).reduce((sum, s) => sum + (s.end - s.start), 0);
	if (total && deep / total > 0.5) say({ level: 'warning', rule: 'mostly-3d', problem: `${Math.round((deep / total) * 100)}% of the film is built-in 3D shots`, fix: 'keep 3D for the product\'s hero look and the logo; tell the rest in 2D' });

	for (const s of tl.shots) {
		// Lines that share the screen are read one after another.
		let busy = 0;
		const copy = copyOf(s, watched);
		for (const [i, l] of copy.entries()) {
			const text = plain(l.runs);
			const start = Math.max(busy, l.from);
			busy = start + (card(copy, i) ? text.trim().split(/\s+/).length * 0.343 : readingTime(text));
			const short = busy - l.to;
			if (short > 0.05) say({ level: short > 0.6 ? 'error' : 'warning', rule: 'reading-time', shot: s.id, at: l.from, problem: `${l.what} "${text}" needs ${(Math.ceil((busy - start) * 10) / 10).toFixed(1)} s to read but gets ${(Math.floor((l.to - start) * 10) / 10).toFixed(1)} s`, fix: s.type === 'ui' ? `add ${Math.ceil(short / beat)} beats: to the shot for its opening caption, else to the action whose caption it is; or use fewer words` : `add ${Math.ceil(short / beat)} beats to the shot, or use fewer words` });
		}
		if (['ui', 'metric', 'end-card'].includes(s.type) && s.start > 0 && Math.abs(s.start / beat / 4 - Math.round(s.start / beat / 4)) > 0.02) {
			say({ level: 'warning', rule: 'downbeat', shot: s.id, at: s.start, problem: 'this reveal starts off the downbeat', fix: 'make the beats of the shots before it add up to a multiple of 4' });
		}
		if (s.type === 'ui') {
			for (const m of s.moves) {
				if (!m.spot) continue;
				const name = s.screens.findLast((x) => x.at <= m.at + m.dur)!.name;
				const screen = tl.screens[name];
				const r = union(screen.regions.filter((x) => m.spot!.includes(x.name)).map((x) => x.rect));
				const what = m.spot.length > 3 ? `${m.spot[0]} and ${m.spot.length - 1} more` : m.spot.join(' and ');
				const inside = screen.texts.filter((t) => t.rect.x >= r.x - 1 && t.rect.y >= r.y - 1 && t.rect.x + t.rect.w <= r.x + r.w + 1 && t.rect.y + t.rect.h <= r.y + r.h + 1);
				const scale = (s.window.w / screen.width) * m.to.z;
				const sizes = inside.map((t) => t.px * scale).sort((a, b) => a - b);
				const typical = sizes[Math.floor(sizes.length / 2)];
				const least = 22 * tl.frame.u;
				if (typical < least) say({ level: 'warning', rule: 'ui-text-size', shot: s.id, at: s.start + m.at + m.dur, problem: `text in "${what}" is about ${Math.round(typical)} px tall when zoomed in; under ${Math.round(least)} px is hard to read`, fix: 'zoom into a smaller region' });
				const sharp = frameRegion(tl.frame, toStage(s.window, screen.width, r), Infinity).z;
				if (sharp > m.to.z * 1.25) say({ level: 'warning', rule: 'capture-resolution', shot: s.id, at: s.start + m.at, problem: `"${what}" can't fill the frame without blurring`, fix: 'zoom into a larger region' });
			}
		}
	}
	const last = tl.shots[tl.shots.length - 1];
	if (last.type !== 'end-card' && !(last.type === 'custom' && last.music.final !== undefined)) say({ level: 'warning', rule: 'ending', shot: last.id, at: last.start, problem: 'the video has no ending', fix: 'finish with an end-card shot that names one next step, or a custom shot whose music has a `final` time' });
	if (!tl.shots.some((s) => ['ui', 'ui-layers', 'clip', 'device', 'custom'].includes(s.type))) say({ level: 'warning', rule: 'product-shown', problem: 'the product is never shown', fix: 'add a ui, device or clip shot' });
	return out;
}

const channel = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (r: number, g: number, b: number) => 0.2126 * channel(r / 255) + 0.7152 * channel(g / 255) + 0.0722 * channel(b / 255);
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

interface SeenText { shot: string; text: string; size: number; opacity: number; colours: string[]; svg?: boolean; either?: boolean; rect: { x: number; y: number; w: number; h: number } }

/** Goes through the custom shots ten times a second and notes when each text can be read: in the frame, opaque and almost still. */
async function watch(tl: Timeline, stage: Stage): Promise<{ watched: Watched; findings: Finding[] }> {
	const { w, h, format } = tl.frame;
	const watched: Watched = {};
	const findings: Finding[] = [];
	for (const s of tl.shots) {
		if (s.type !== 'custom') continue;
		const lines: Line[] = [];
		const open = new Map<string, { line: Line; rect: SeenText['rect']; calm: number[]; creep: number }>();
		let [stood, since] = ['', s.start];
		const times = Array.from({ length: Math.ceil((s.end - s.start) * 10) }, (_, i) => Math.round((s.start + i / 10) * tl.fps) / tl.fps);
		for (const t of times) {
			await stage.seek(t);
			// Rules from HyperFrames' review guide (Apache-2.0): a still stretch over 3 s loses the viewer, and a title that keeps
			// creeping after it has landed looks generated.
			const stands = (await stage.page.evaluate(`mgsStand('${s.id}')`)) as string;
			if (stands !== stood) [stood, since] = [stands, t];
			const final = s === tl.shots.at(-1);
			if (t - since > (final ? 4 : 3) && !findings.some((f) => f.rule === 'still-stretch' && f.shot === s.id)) findings.push({ level: 'warning', rule: 'still-stretch', format, shot: s.id, at: since, problem: `nothing changes for ${final ? 4 : 3} seconds`, fix: 'shorten the shot, or let something happen: the product works, a result arrives, the camera goes somewhere' });
			const now = ((await stage.page.evaluate('mgsTexts()')) as SeenText[]).filter((x) => x.shot === s.id && x.opacity > 0.6 && x.rect.x < w * 0.98 && x.rect.y < h * 0.98 && x.rect.x + x.rect.w > w * 0.02 && x.rect.y + x.rect.h > h * 0.02);
			const here = new Set(now.map((x) => x.text));
			for (const k of open.keys()) if (!here.has(k)) open.delete(k);
			for (const x of now) {
				const was = open.get(x.text);
				const line = was?.line ?? { runs: [{ text: x.text, em: false }], from: t, to: t, what: 'text' };
				if (!was) lines.push(line);
				const moved = was ? Math.hypot(x.rect.x - was.rect.x, x.rect.y - was.rect.y) : Infinity;
				// Reading starts once the text has stopped travelling.
				if (was && moved > w * 0.03 && line.to - line.from < 0.5) line.from = t;
				const calm = [...(was?.calm ?? []), ...(moved < 4 ? [t] : [])];
				line.to = t + 0.1;
				line.rest = calm[Math.floor(calm.length / 2)];
				// Slow enough to be no move, but never still: up to 4 px in a tenth of a second.
				const slow = was ? Math.max(Math.abs(x.rect.x - was.rect.x), Math.abs(x.rect.y - was.rect.y), Math.abs(x.rect.w - was.rect.w)) : 0;
				const creep = slow > 0.2 && slow < 4 ? (was?.creep ?? 0) + 1 : 0;
				if (creep === 9 && x.size > 60 && !lookOf(tl, s).medium.alive) findings.push({ level: 'warning', rule: 'title-creeps', format, shot: s.id, at: t - 0.9, problem: `"${x.text}" keeps creeping after it has arrived`, fix: 'let it stand still until it leaves; move something else instead' });
				open.set(x.text, { line, rect: x.rect, calm, creep });
			}
		}
		watched[s.id] = lines.sort((a, b) => a.from - b.from);

		// A scene must not remember anything: coming back to a moment has to give the same picture.
		const looks = `mgsLooks('${s.id}')`;
		const [mid, end] = [times[Math.floor(times.length / 2)], times[times.length - 1]];
		await stage.seek(mid);
		const first = await stage.page.evaluate(looks);
		await stage.seek(end);
		await stage.seek(times[0]);
		await stage.seek(mid);
		if ((await stage.page.evaluate(looks)) !== first) findings.push({ level: 'error', rule: 'repeatable', format, shot: s.id, at: mid, problem: 'the same moment looks different the second time it is drawn', fix: 'draw only from the time the scene is given, and keep nothing between calls' });
	}
	return { watched, findings };
}

/**
 * How well drawn letters stand out, from the frame with them and without them: the contrast of every pixel they change against what it covers.
 * Most of them must stand out; where the letters have an outline, it is enough that the outline does.
 */
export function drawnContrast(front: Uint8Array, behind: Uint8Array, box: { x0: number; y0: number; x1: number; y1: number; w: number }, either = false): number {
	const all: number[] = [];
	for (let y = box.y0; y < box.y1; y += 2) for (let x = box.x0; x < box.x1; x += 2) {
		const i = (y * box.w + x) * 3;
		if (Math.max(Math.abs(front[i] - behind[i]), Math.abs(front[i + 1] - behind[i + 1]), Math.abs(front[i + 2] - behind[i + 2])) < 14) continue;
		all.push(ratio(luminance(front[i], front[i + 1], front[i + 2]), luminance(behind[i], behind[i + 1], behind[i + 2])));
	}
	all.sort((a, b) => a - b);
	return all[Math.floor(all.length * (either ? 0.93 : 0.25))] ?? 1;
}

/** Looks at real frames: once each piece of copy has arrived, and again just before it leaves. */
/** How long before its end a shot is last at rest: a shot that leaves along a seam is moving in its last third of a second. */
const before = (s: TShot) => (s.seam?.out ? 0.4 : 0.1);

async function checkFrames(tl: Timeline, stage: Stage, watched: Watched): Promise<Finding[]> {
	const { w, h, safe, minText, format } = tl.frame;
	const out = new Map<string, Finding>();
	const times = new Set<number>();
	for (const s of tl.shots) {
		for (const l of copyOf(s, watched)) {
			const settled = l.rest ?? l.from + 1.15;
			if (settled < l.to && (s.type !== 'custom' || l.rest !== undefined)) times.add(Math.round(settled * tl.fps) / tl.fps);
			if (s.type !== 'custom') times.add(Math.round((l.to - before(s)) * tl.fps) / tl.fps);
		}
		if (s.type === 'metric') times.add(s.end - before(s));
	}
	// The first frame is the thumbnail.
	await stage.seek(0);
	const first = await ffmpeg(['-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-vf', 'scale=64:36', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], [await stage.shoot('png')]);
	const mean = first.reduce((a, b) => a + b, 0) / first.length;
	if (Math.sqrt(first.reduce((a, b) => a + (b - mean) ** 2, 0) / first.length) < 3) out.set('first', { level: 'warning', rule: 'first-frame', format, shot: tl.shots[0].id, at: 0, problem: 'the first frame is empty, and players show it as the thumbnail', fix: 'start with the picture already there' });
	for (const t of [...times].sort((a, b) => a - b)) {
		const shot = tl.shots.findLast((s) => t >= s.start)!;
		const say = (f: Pick<Finding, 'level' | 'rule' | 'problem' | 'fix'>, text: string) => {
			const key = `${shot.id}|${f.rule}|${text}`;
			if (!out.has(key)) out.set(key, { ...f, format, shot: shot.id, at: Math.round(t * 100) / 100 });
		};
		await stage.seek(t);
		const seen = ((await stage.page.evaluate('mgsTexts()')) as SeenText[]).filter((x) => x.shot === shot.id && x.opacity > 0.6 && (shot.type !== 'custom' || watched[shot.id].some((l) => l.runs[0].text === x.text && l.rest !== undefined && Math.abs(Math.round(l.rest * tl.fps) / tl.fps - t) < 1e-3 && l.to - l.from > 0.35)));
		await stage.page.evaluate('mgsInk(false)');
		const behind = await ffmpeg(['-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], [await stage.shoot('png')]);
		await stage.page.evaluate('mgsInk(true)');
		const front = seen.some((x) => x.svg) ? await ffmpeg(['-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], [await stage.shoot('png')]) : undefined;
		for (const x of seen) {
			const r = x.rect;
			const quote = `"${x.text}"`;
			const over = Math.max(safe.x - r.x, safe.y - r.y, r.x + r.w - safe.x - safe.w, r.y + r.h - safe.y - safe.h);
			if (over > 8) say({ level: 'error', rule: 'safe-area', problem: `${quote} runs ${Math.round(over)} px outside the safe area`, fix: 'use fewer words' }, x.text);
			if (x.size < minText - 0.5) say({ level: 'error', rule: 'text-size', problem: `${quote} is ${Math.round(x.size)} px; the minimum for ${format} is ${minText} px`, fix: 'use fewer words, so the type can be larger' }, x.text);
			for (const o of seen) {
				if (o === x || o.text < x.text) continue;
				// The same words twice in one place are one text: a shadow, a gleam, a second ink.
				if (o.text === x.text && Math.hypot(o.rect.x + o.rect.w / 2 - r.x - r.w / 2, o.rect.y + o.rect.h / 2 - r.y - r.h / 2) < x.size * 0.3) continue;
				const ix = Math.min(r.x + r.w, o.rect.x + o.rect.w) - Math.max(r.x, o.rect.x);
				const iy = Math.min(r.y + r.h, o.rect.y + o.rect.h) - Math.max(r.y, o.rect.y);
				if (ix > 4 && iy > Math.min(x.size, o.size) * 0.3) say({ level: 'error', rule: 'overlap', problem: `${quote} overlaps "${o.text}"`, fix: 'use fewer words in one of them' }, x.text);
			}
			// The pixels behind the letters, trimmed to the band the letters actually cover.
			const [x0, x1] = [Math.max(0, Math.floor(r.x)), Math.min(w, Math.ceil(r.x + r.w))];
			const [y0, y1] = [Math.max(0, Math.floor(r.y + x.size * 0.12)), Math.min(h, Math.ceil(r.y + r.h - x.size * 0.12))];
			const lum: number[] = [];
			for (let y = y0; y < y1; y += 3) for (let px = x0; px < x1; px += 3) { const i = (y * w + px) * 3; lum.push(luminance(behind[i], behind[i + 1], behind[i + 2])); }
			if (!lum.length) continue;
			lum.sort((a, b) => a - b);
			const [dark, light] = [lum[Math.floor(lum.length * 0.02)], lum[Math.floor(lum.length * 0.98)]];
			// Words that are drawn stand in the picture themselves: there it is the letters against their own ground.
			const worst = x.svg && front ? drawnContrast(front, behind, { x0, y0, x1, y1, w }, x.either) : !x.colours.length ? ratio(dark, light) : Math[x.either ? 'max' : 'min'](...x.colours.map((c) => { const [cr, cg, cb] = c.match(/[\d.]+/g)!.map(Number); const l = luminance(cr, cg, cb); return Math.min(ratio(l, dark), ratio(l, light)); }));
			const need = x.size >= 48 * tl.frame.u ? 3 : 4.5;
			if (worst < need) say({ level: 'error', rule: 'contrast', problem: `${quote} has a contrast of ${(Math.floor(worst * 10) / 10).toFixed(1)}:1 against its background; it needs ${need}:1`, fix: 'change the shot\'s backdrop, or pick a brand colour that stands out more' }, x.text);
			else if (x.colours.length && !x.svg && ratio(dark, light) > 1.9) say({ level: 'warning', rule: 'clutter', problem: `${quote} sits on top of other content`, fix: 'use fewer words, or give the shot another layout' }, x.text);
		}
	}
	return [...out.values()];
}

/**
 * Colour rules that need no browser (docs/research/colour.md, docs/research/looks.md): the palette is not the violet-and-neon
 * slop pair, ink and paper are neutral, and no custom scene draws a gradient through several hues, unless the film's look is
 * one whose films spend colour that way (a gradient field, neon light), and then only through the brand's own hues. A film drawn,
 * printed or built by hand has no gradients to judge. In a film that changes style, each shot is judged by its own look and colours.
 * And one style must not become the only one: see `sameAgain`.
 */
export function colourRules(p: Project): Finding[] {
	const format = p.video.formats[0];
	const film = resolveLook(p.video.style);
	const out: Finding[] = paletteProblems(p.brand.colours, p.brand.owned).map((x) => ({ level: x.level, rule: 'palette', format, problem: `brand.json: ${x.colour}: ${x.problem}`, fix: x.fix }));
	for (const s of p.video.shots) {
		const own = s.style?.colours;
		// What the shot's own colours do wrong. Two or three loud inks side by side are what a poster is, so there only the slop pair counts.
		if (own) for (const x of paletteProblems({ ...p.brand.colours, ...own })) if ((x.colour in own || (x.colour === 'accent' && own.primary)) && (x.level === 'error' || (ownLook(p.video.style, s.style) ?? film).medium.tones !== 'any')) out.push({ level: x.level, rule: 'palette', format, shot: s.id, problem: `style.colours: ${x.colour}: ${x.problem}`, fix: x.fix });
	}
	if (!p.video.style.look && !p.video.shots.every((s) => ownLook(p.video.style, s.style))) out.push({ level: 'warning', rule: 'no-look', format, problem: 'the film has no look, so it is made in the plain classic look', fix: 'choose a look for this brief (mgs looks) and set "style": {"look": "<id>"}; mix it with "mix" if you like' });
	const scenes = join(p.dir, 'scenes');
	const code = new Map(existsSync(scenes) ? readdirSync(scenes).filter((x) => /\.(tsx|ts|jsx|js|css)$/.test(x)).map((f) => [f, readFileSync(join(scenes, f), 'utf8')]) : []);
	const fileOf = (name: string) => [...code.keys()].find((f) => f === name || f.replace(/\.\w+$/, '') === name);
	/** A scene's file and every file it brings in. */
	const drawnWith = (f: string | undefined, seen = new Set<string>()): Set<string> => { if (f && !seen.has(f)) { seen.add(f); for (const m of code.get(f)!.matchAll(/from '\.\/([\w.-]+)'/g)) drawnWith(fileOf(m[1]), seen); } return seen; };
	const customs = p.video.shots.flatMap((s) => (s.type === 'custom' ? [{ files: drawnWith(fileOf(s.scene)), file: fileOf(s.scene), look: ownLook(p.video.style, s.style) ?? film, colours: { ...p.brand.colours, ...s.style?.colours } }] : []));
	for (const [f, text] of code) {
		// A file is judged by the shot whose scene it is, or if it is only helping, by the shots it helps.
		const mine = customs.filter((s) => s.file === f), helped = customs.filter((s) => s.files.has(f));
		const judges: { look: Look; colours: Brand['colours'] }[] = mine.length ? mine : helped.length ? helped : [{ look: film, colours: p.brand.colours }];
		if (judges.some((j) => j.look.medium.tones === 'any')) continue;
		const world = { gradients: judges.some((j) => fields(j.look)) };
		for (const g of hueGradients(text)) {
			if (judges.some((j) => fields(j.look) && g.hues.every(brandHues(j.colours)))) continue;
			out.push({ level: 'error', rule: 'gradient', format, problem: `scenes/${f}: ${g.gradient} runs through ${g.spread} degrees of hue: a multi-colour gradient${world.gradients ? ' through colours the brand does not own' : ''}`, fix: world.gradients ? 'keep the gradient to the brand\'s own colours (its primary and accent and the hues between them)' : 'a flat colour, or one hue from light to dark (mix a brand colour with c.ink or c.paper); in this look\'s films grounds are flat and colour is spent in small accents. Gradient fields belong to the gradient and neon worlds (mgs looks)' });
		}
	}
	const again = sameAgain(p.dir, looksOf(p.video).look, film.medium.name);
	if (again) out.push({ level: 'warning', rule: 'same-again', format, problem: again, fix: 'if this brief calls for it, keep it; if it was only the nearest to hand, choose again (mgs looks)' });
	return out;
}

/** Whether a look's films have fields of several hues: a gradient or neon world, or shiny silk. */
const fields = (l: Look) => l.world.gradients || l.medium.tones === 'own';

/**
 * How the film spends colour, read from real frames twice a second: vivid colour must not flood the frame for long, and no
 * smooth area may sweep through several hues (a multi-colour gradient). The bar: 32 craft films, 977 frames.
 */
async function checkColour(tl: Timeline, stage: Stage): Promise<Finding[]> {
	const { format } = tl.frame;
	const end = tl.shots.at(-1)?.end ?? 0;
	const times: number[] = [];
	for (let t = 0.25; t < end; t += 0.5) times.push(Math.round(t * tl.fps) / tl.fps);
	const shots: Buffer[] = [];
	for (const t of times) { await stage.seek(t); shots.push(await stage.shoot()); }
	const [W, H] = [96, 54];
	const raw = await ffmpeg(['-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], shots);
	const out: Finding[] = [];
	// Each moment is judged by the look of its own shot, and spends from that look's budget.
	let flooded = 0, counted = 0, allowed = 0;
	const worlds = new Set<string>();
	const rules = new Map(tl.shots.map((s) => { const { look, brand } = filmFor(tl, s); return [s.id, { look, own: brandHues(brand.colours) }]; }));
	const gradients = new Map<string, number>();
	times.forEach((t, k) => {
		const px = raw.subarray(k * W * H * 3, (k + 1) * W * H * 3);
		const L: number[] = [], C: number[] = [], Hh: number[] = [];
		for (let i = 0; i < W * H; i++) { const lab = oklab([px[i * 3], px[i * 3 + 1], px[i * 3 + 2]]); L.push(lab.L); C.push(chroma(lab)); Hh.push(hue(lab)); }
		// The end card is the film's one brand moment: its ground is the brand colour, and it doesn't count against the budget.
		const shot = tl.shots.find((s) => t >= s.start && t < s.end) ?? tl.shots.at(-1)!;
		const { look, own } = rules.get(shot.id)!;
		if (shot.type !== 'end-card') { counted++; allowed += look.world.flood; worlds.add(look.world.name.toLowerCase()); if (C.filter((c) => c > COLOUR.vivid).length / C.length > COLOUR.flood) flooded++; }
		// Smooth, coloured pixels: where a gradient would be.
		const hs: number[] = [], ws: number[] = [];
		for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
			const i = y * W + x;
			const g = Math.hypot(L[i + 1] - L[i - 1], L[i + W] - L[i - W]) / 2;
			if (g < 0.016 && C[i] > 0.04) { hs.push(Hh[i]); ws.push(C[i]); }
		}
		// A world with gradient fields may sweep through the brand's own hues, never through others.
		const theirs = fields(look) ? hs.reduce((n, h, j) => n + (own(h) ? 0 : ws[j]), 0) / Math.max(1e-9, ws.reduce((a, b) => a + b, 0)) : 1;
		// What sweeps through hues in ink, print or a lit set is dots and light, not a gradient; shiny silk is one, in the brand's own.
		if (look.medium.tones !== 'any' && hs.length > 0.2 * W * H && hueSpread(hs, ws) > COLOUR.sweep && theirs > 0.15 && !gradients.has(shot.id)) gradients.set(shot.id, t);
	});
	for (const [shot, at] of gradients) { const { look } = rules.get(shot)!; out.push({ level: 'error', rule: 'gradient', format, shot, at, problem: fields(look) ? 'a gradient through colours the brand does not own fills the frame' : 'a gradient through several colours fills the frame', fix: fields(look) ? 'keep gradients to the brand\'s own colours and the hues between them' : `a flat ground, or one hue from light to dark; the ${look.world.name.toLowerCase()} world has flat grounds (gradient fields belong to the gradient and neon worlds)` }); }
	const [share, budget] = counted ? [flooded / counted, allowed / counted] : [0, 1];
	if (share > budget) out.push({ level: 'error', rule: 'colour-flood', format, problem: `vivid colour fills the frame for ${Math.round(share * 100)}% of the film, outside the end card; ${worlds.size > 1 ? `its worlds together allow` : `the ${[...worlds][0]} world allows`} ${Math.round(budget * 100)}%`, fix: `move some brand-colour grounds to paper or ink and spend the colour on accents, or choose a look whose world spends colour boldly (colour block, gradient field)` });
	return out;
}

export async function check(p: Project, formats: Format[] = p.video.formats, gl: Gl = 'gpu'): Promise<Finding[]> {
	const all = await Promise.all(formats.map(async (f) => {
		const tl = await timelineOf(p, f);
		const sound: Finding[] = [];
		try {
			const plan = prepareSound(tl, p.video.music, p.sounds);
			for (const n of plan.near) sound.push({
				level: 'warning', rule: 'recording', format: f, at: n.at, problem: `"${n.description}" plays ${n.plays}: the nearest recording there is, not the thing itself`,
				fix: `listen to it (mgs soundtrack). If it passes, name it "${n.action}"; if not, add your own recording to sounds/, or leave it silent`,
			});
			for (const u of plan.unmatched) sound.push({
				level: 'warning', rule: 'recording', format: f, at: u.at, problem: `No match for "${u.description}", left silent`,
				fix: plan.searches.find(s => s.description === u.description)?.reason ?? 'Describe the physical action or load a licensed collection.',
			});
		}
		catch (error) {
			sound.push({ level: 'error', rule: 'recording', format: f, problem: (error as Error).message,
				fix: 'Check the action, take and project recordings. See Recorded sounds in mgs guide scenes.' });
		}
		return withStage(tl, p.assets, gl, async (s) => {
			const { watched, findings } = await watch(tl, s);
			// Colour is the same in every format: read it once, in the first.
			return [...sound, ...checkTimeline(tl, watched), ...findings, ...(await checkFrames(tl, s, watched)), ...(f === formats[0] ? await checkColour(tl, s) : [])];
		});
	}));
	all.push(colourRules(p));
	if (p.missingSounds.length) all.push([{ level: 'warning', rule: 'sound-missing', format: formats[0], problem: `not in the sounds folder: ${p.missingSounds.join(', ')}. Our own effects play instead`, fix: 'get the files from the sources in sounds/manifest.json, or remove them from it' }]);
	// The same timing problem in every format is one problem.
	const seen = new Set<string>();
	return all.flat().filter((f) => { const k = `${f.rule}|${f.shot}|${f.problem}`; return !seen.has(k) && seen.add(k); }).sort((a, b) => Number(b.level === 'error') - Number(a.level === 'error') || (a.at ?? 0) - (b.at ?? 0));
}

/** Checks a finished file: format, length, colour tags, loudness, and flashing. */
export async function verifyFile(path: string, tl: Timeline, aim = -14): Promise<Finding[]> {
	const { format, w, h } = tl.frame;
	const out: Finding[] = [];
	const bad = (rule: string, problem: string) => out.push({ level: 'error', rule, format, problem, fix: 'this is an engine fault; please report it' });
	const { streams } = probe(path);
	const v = streams.find((s) => s.codec_type === 'video');
	if (!v || v.codec_name !== 'h264' || Number(v.width) !== w || Number(v.height) !== h) bad('file', `expected ${w}x${h} H.264, got ${v?.width}x${v?.height} ${v?.codec_name}`);
	else {
		if (v.color_space !== 'bt709' || v.color_range !== 'tv') bad('colour', `tagged ${v.color_space}/${v.color_range}, not bt709/tv`);
		if (Number(v.nb_frames) !== tl.frames) bad('file', `has ${v.nb_frames} frames instead of ${tl.frames}`);
	}
	if (!streams.some((s) => s.codec_type === 'audio')) bad('audio', 'has no sound');
	else {
		const { lufs, peakDb } = loudness(path);
		if (Math.abs(lufs - aim) > 1) bad('loudness', `is ${lufs} LUFS instead of ${aim}`);
		if (peakDb > -0.9) bad('loudness', `peaks at ${peakDb} dBTP; the limit is -1`);
	}
	// WCAG 2.3.1: no more than three flashes in any second. A flash is a pair of opposite brightness jumps over 10%.
	const raw = await ffmpeg(['-i', path, '-vf', 'scale=32:18', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']);
	const light = Array.from({ length: raw.length / 576 }, (_, i) => raw.subarray(i * 576, i * 576 + 576).reduce((a, b) => a + b, 0) / 576 / 255);
	const jumps: { at: number; up: boolean }[] = [];
	let from = light[0];
	for (let i = 1; i < light.length; i++) {
		const up = light[i] > light[i - 1];
		const prev = i > 1 ? light[i - 1] > light[i - 2] : up;
		if (up !== prev) from = light[i - 1];
		if (Math.abs(light[i] - from) > 0.1 && jumps.at(-1)?.up !== up) jumps.push({ at: i, up });
	}
	for (let i = 0; i + 6 < jumps.length; i++) {
		if (jumps[i + 6].at - jumps[i].at <= tl.fps) { out.push({ level: 'error', rule: 'flashing', format, at: jumps[i].at / tl.fps, problem: 'the picture flashes more than three times in a second, which can trigger seizures', fix: 'use longer shots here, or the same backdrop for neighbouring shots' }); break; }
	}
	return out;
}
