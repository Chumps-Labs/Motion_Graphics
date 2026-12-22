// `mgs write`: a model writes the scene of one custom shot, in any medium. It gets the film's direction, this shot's rows of it, the medium's kit
// (the exact functions, and a finished example on another subject), and whatever files the film has already. What it writes is type-checked, built,
// run and drawn; what is wrong goes back to it in plain words; and when nothing is wrong it sees its own frames, each beside the line of the
// direction it should show. The harness never writes a line of the scene: a small model can do this if it is told exactly what is the matter.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ffmpeg, PALETTES, rubbed, STRUCK, withStage, type Gl } from '@mgs/engine';
import { LOOKS, MEDIA, parseWith, SpecError, Video, type Heard, type MediumId, type Timeline } from '@mgs/spec';
import { check } from './check.ts';
import { kitCard, typeProblems, withImports } from './kits.ts';
import { chat, chatWithin, jsonIn, modelAt, withDesign, type PlanOpts } from './plan.ts';
import { openProject, timelineOf } from './project.ts';

export interface WriteOpts extends PlanOpts {
	/** No demonstrations, human notes, prewritten scene files or automatic import repairs. Keep a record of each model exchange. */
	independent?: boolean;
	/** how many times it may answer, first draft included */
	rounds?: number;
	/** how many of those may be spent improving a scene that already works, after seeing its frames */
	looks?: number;
	/** what the director says about the last version; with it the scene is revised, not begun again */
	notes?: string;
	/** the media whose kits it gets; the default is the shot's own */
	kits?: MediumId[];
	gl?: Gl;
	onLine?: (line: string) => void;
}
export interface WriteRound { kind: 'draft' | 'fix' | 'look' | 'notes'; seconds: number; lines: number; problems: string[]; said?: string; /** how much it thought before it answered, in characters */ thought?: number; /** names of the toolkit it used and forgot to import, put in for it */ imported?: string[] }
export interface WriteResult { file: string; ok: boolean; rounds: WriteRound[]; sheet?: string; seconds: number; model: string; /** in a dry run: everything the model would be told, and nothing else happens */ told?: string }

// ---------------------------------------------------------------- the direction
export interface Row { /** the moment that shows it, in seconds into the shot */ at: number; when: string; seen: string; heard: string }
export interface Directed { /** what holds for the whole film */ film: string; /** this shot's part */ shot: string; before?: string; after?: string; rows: Row[] }
/** Reads direction.md: what comes before the first shot's heading, and the part under the heading that names this shot in `backticks`. */
export function directionFor(text: string, id: string): Directed {
	const parts = text.split(/\n(?=### )/);
	const heads = parts.map((p) => /^### .*?`([a-z0-9-]+)`/.exec(p)?.[1]);
	const i = heads.indexOf(id);
	const first = heads.findIndex(Boolean);
	const film = (first < 0 ? text : parts.slice(0, first).join('\n')).replace(/\n## [^\n]*\s*$/, '').trim();
	if (i < 0) return { film, shot: '', rows: [] };
	const rows = parts[i].split('\n').filter((l) => /^\|\s*[\d.]/.test(l)).map((l): Row => {
		const [when, seen = '', heard = ''] = l.split('|').slice(1, -1).map((c) => c.trim());
		const n = (when.match(/\d+(\.\d+)?/g) ?? []).map(Number);
		return { when, seen, heard, at: / to /.test(when) && n.length > 1 ? n[0] + (n[1] - n[0]) * 0.75 : n.at(-1)! + 0.2 };
	});
	const side = (k: number) => (heads[k] ? parts[k].trim() : undefined);
	return { film, shot: parts[i].trim(), before: side(i - 1), after: side(i + 1), rows };
}

const RULES = `You are a motion designer. You write scenes for mgs, a film engine, in TypeScript with React. A scene draws one shot of a film as a pure function of time.

How to answer: first your plan, in ten short lines at most. Then the whole file in one \`\`\`tsx block. Nothing after it.

Rules
1. The file ends with \`export default scene({ sound, music, draw })\`. Import only from 'mgs', from 'mgs/3d' if it is listed below, and from the film's own files. Use only what is listed here: anything else does not exist.
2. \`draw({ t, now, f })\` is called for any moment in any order, and the same moment must always give the same picture. No state, no hooks, no Math.random, no Date. For variety use rand(n).
3. The frame is 1920 by 1080 px, (0, 0) at the top left, y down. Place everything absolutely. Keep words inside x 96 to 1824, y 54 to 1026, at least 40 px tall, and never two on top of each other.
4. Write each moment once, as a constant at the top (seconds into the shot), and use that name in both \`sound\` and \`draw\`. Put motion into small functions of time, and give the same functions to the sounds. \`sound\` and \`music\` are called once, before anything is drawn: they get \`len\` and \`f\`, never \`t\`.
5. Things must exist before they appear: if a thing arrives at 2.4, draw nothing of it before. Things that leave must be gone. Nothing pops in without a move.
6. Paint your own ground over the whole frame first.
7. Write the complete file, finished: no "...", no TODO, no left-out parts. 80 to 260 lines. Prefer simple shapes placed exactly over clever code.`;

/** Only for a scene made of real objects: how an object keeps its shape, its light and its contact. Which shots, which order and which angles is the film's own. */
const OBJECT_RULES = `

If the thing on screen is a physical product
- Keep the same geometry in every view of it, and the same light: broad and diffuse, with one narrow glint on an edge.
- Its shadows, a tight one where it touches and a softer one it casts, start from the same base.
- The moment of contact also drives what it changes: a lamp, a digit, the sound.
- StudioLight and TurnedPart go inside an SVG. spinUp is for motors, dialStep for selectors.`;

/** What a file of the film offers the others: whole if it is short, else its exported lines. */
function offered(dir: string, skip: string): string {
	const scenes = join(dir, 'scenes');
	if (!existsSync(scenes)) return '';
	const files = readdirSync(scenes).filter((f) => /\.tsx?$/.test(f) && f !== skip);
	return files.map((f) => {
		const text = readFileSync(join(scenes, f), 'utf8');
		const whole = text.length < 2600;
		const shown = whole ? text.trim() : text.split('\n').filter((l, i, all) => /^export (?!default)/.test(l) || (/^\s*(\/\*\*|\/\/)/.test(l) && /^export (?!default)/.test(all[i + 1] ?? ''))).join('\n');
		return shown ? `### ./${f.replace(/\.tsx$/, '.tsx')}${whole ? '' : ' (only what it exports)'}\n\n\`\`\`tsx\n${shown}\n\`\`\`` : '';
	}).filter(Boolean).join('\n\n');
}

/** The last whole code block in an answer. */
export function codeIn(answer: string): string | null {
	const body = answer.replace(/<think>[\s\S]*?<\/think>/g, '');
	const blocks = [...body.matchAll(/```(?:tsx|ts|jsx|typescript|javascript|js)?\s*\n([\s\S]*?)```/g)].map((m) => m[1]);
	const open = /```(?:tsx|ts|jsx|typescript)\s*\n([\s\S]*)$/.exec(body)?.[1];
	const code = blocks.filter((b) => /export /.test(b)).at(-1) ?? (open && /export default/.test(open) ? open : undefined);
	return code ? `${code.trim()}\n` : null;
}

/** Corrections a model gives as pieces to find and what to put there, instead of the whole file again. */
export const editsIn = (answer: string): { find: string; put: string }[] => [...answer.replace(/<think>[\s\S]*?<\/think>/g, '').matchAll(/^<{4,} ?FIND[^\n]*\n([\s\S]*?)^={4,}[^\n]*\n([\s\S]*?)^>{4,} ?PUT/gm)].map((m) => ({ find: m[1].replace(/\n$/, ''), put: m[2].replace(/\n$/, '') })).filter((e) => e.find.trim());
/** How alike two lines are, 0 to 1: the pairs of letters they share. */
function alike(a: string, b: string): number {
	const pairs = (s: string) => { const t = s.replace(/\s+/g, ''); return Array.from({ length: Math.max(0, t.length - 1) }, (_, i) => t.slice(i, i + 2)); };
	const [p, q] = [pairs(a), pairs(b)];
	const left = [...q];
	const same = p.filter((x) => { const i = left.indexOf(x); if (i >= 0) left.splice(i, 1); return i >= 0; }).length;
	return (2 * same) / Math.max(1, p.length + q.length);
}
/** The code with those corrections in it, and the pieces that could not be placed: each must fit in exactly one place. Spaces do not count. */
export function corrected(code: string, edits: { find: string; put: string }[]): { code: string; lost: string[] } {
	const lost: string[] = [];
	for (const { find, put } of edits) {
		const bare = (l: string | undefined) => l?.replace(/\s+/g, '');
		const [lines, want] = [code.split('\n'), find.split('\n').map(bare)];
		const at = lines.flatMap((_, i) => (want.every((l, k) => bare(lines[i + k]) === l) ? [i] : []));
		if (at.length === 1) code = [...lines.slice(0, at[0]), ...(put ? put.split('\n') : []), ...lines.slice(at[0] + want.length)].join('\n');
		else if (!at.length && code.split(find.trim()).length === 2) code = code.replace(find.trim(), () => put.trim()); // part of a line
		else if (at.length) lost.push(`this is in your file ${at.length} times, so it is not clear which one you mean:\n${find}`);
		else {
			const first = find.split('\n').find((l) => l.trim().length > 3) ?? find;
			const near = lines.map((l, i) => [alike(l, first), i]).sort((a, b) => b[0] - a[0])[0];
			lost.push(`this is not in your file:\n${find}${near && near[0] > 0.4 ? `\nThe nearest lines in your file are:\n${lines.slice(near[1], near[1] + want.length).join('\n')}` : ''}`);
		}
	}
	return { code, lost };
}
const HOW = `Answer in one of two ways. If a few places change, answer with the corrections only, each like this:

<<<<<<< FIND
the lines as they are in your file now
=======
the lines as they should be
>>>>>>> PUT

Copy the old lines exactly, and enough of them to be found in one place only. If most of the file changes, answer with the whole file in one \`\`\`tsx block.`;

// ---------------------------------------------------------------- is it right?
const RELEVANT = new Set(['reading-time', 'text-size', 'safe-area', 'contrast', 'overlap', 'repeatable', 'gradient']); // how much colour a film may spend is a question for the whole film, not for one shot of it
/** Everything that is wrong with a scene, worst first and in words: it stops at the first kind, because one mistake causes the next. `draws` is set once there are frames to look at. */
export async function problemsOf(dir: string, id: string, scene: string, gl: Gl): Promise<{ problems: string[]; advice: string[]; tl?: Timeline; draws?: boolean }> {
	const types = await typeProblems(dir, [`scenes/${scene}.tsx`]);
	if (types.length) return { problems: types.slice(0, 12), advice: [] };
	let p: Awaited<ReturnType<typeof openProject>>;
	let tl: Timeline;
	try {
		p = await openProject(dir, { only: [id] });
		tl = await timelineOf(p, p.video.formats[0]);
	} catch (e) {
		if (e instanceof SpecError) return { problems: e.problems.map((x) => `${x.path}: ${x.problem}${x.fix ? ` (${x.fix})` : ''}`), advice: [] };
		return { problems: [shown(dir, `running the scene's sound or music failed: ${said(e)}`)], advice: [] };
	}
	const shot = tl.shots[0];
	const len = shot.end - shot.start;
	const out: string[] = [];
	if (!tl.heard.length && !tl.cues.length) out.push('no foreground sound: if the quiet is unintentional, choose the important action and follow it with a strike, rub, air or glow from `sound`. Leave secondary motion quiet.');
	const late = tl.heard.filter((h) => h.at < -0.01 || h.at > len + 0.01);
	if (late.length) out.push(`${late.length} sounds are outside the shot, which runs from 0 to ${len.toFixed(1)} s (the first is at ${late[0].at.toFixed(2)} s)`);
	const wrong = [...new Set(tl.heard.flatMap((h) => [...(h.kind === 'strike' && !STRUCK.includes(h.of) ? [`there is no matter '${h.of}' to strike: ${STRUCK.join(', ')}`] : []), ...(h.kind === 'rub' && !rubbed().includes(h.of) ? [`nothing is rubbed with '${h.of}': ${rubbed().join(', ')}`] : []), ...(h.room && !(h.room in PALETTES) ? [`there is no room '${h.room}': ${Object.keys(PALETTES).join(', ')}`] : [])]))];
	out.push(...wrong);
	const bad = tl.heard.filter((h) => JSON.stringify(h).includes('null'));
	if (bad.length) out.push(`${bad.length} sounds have a value that is not a number (the first is a ${bad[0].kind} at ${bad[0].at?.toFixed?.(2)} s): check the function you gave it at both ends of its time`);
	try {
		const found = await check(p, [p.video.formats[0]], gl);
		const say = (f: (typeof found)[number]) => `${f.at !== undefined ? `at ${f.at.toFixed(1)} s: ` : ''}${f.problem} (${f.fix})`;
		out.push(...found.filter((f) => f.level === 'error' && RELEVANT.has(f.rule)).map(say));
		const music = shot.type === 'custom' ? offKey(p.video.music.key, shot.music.chords, tl.heard) : [];
		return { problems: out, advice: [...music, ...found.filter((f) => f.level === 'warning' && ['still-stretch', 'title-creeps', 'clutter', 'reading-time'].includes(f.rule)).map(say)], tl, draws: true };
	} catch (e) {
		return { problems: [...out, shown(dir, `drawing the scene failed: ${said(e)}`)], advice: [], tl };
	}
}
/**
 * Notes that don't belong to the film's key, in words: a model writes music it can't hear, and a minor chord under a major tune is the mistake it makes most.
 * Advice, not an error: a wrong note can be meant.
 */
export function offKey(key: string | undefined, chords: [number, number[]][] = [], heard: Heard[] = []): string[] {
	const m = /^([A-G][b#]?) (major|minor)$/.exec(key ?? '');
	if (!m) return [];
	const scale = m[2] === 'major' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10];
	const out = (n: number) => !scale.includes(((Math.round(n) % 12) + 12) % 12);
	const said: string[] = [];
	const wrong = chords.filter(([, c]) => c.some(out));
	if (wrong.length) said.push(`${wrong.length === 1 ? 'one chord is' : `${wrong.length} chords are`} outside the film's key, ${key}: the one at ${wrong[0][0]} s is [${wrong[0][1].join(', ')}], and ${wrong[0][1].filter(out).join(' and ')} ${wrong[0][1].filter(out).length > 1 ? 'are' : 'is'} not in it. It will clash with the tune. The notes of ${key} are ${scale.join(' ')}, and those plus or minus 12`);
	const notes = heard.filter((h) => h.kind === 'strike' && h.semi !== undefined && ['string', 'glass', 'steel', 'tine', 'bubble'].includes(h.of) && out(h.semi)) as Extract<Heard, { kind: 'strike' }>[];
	if (notes.length > 1) said.push(`${notes.length} notes are outside ${key}: ${notes.slice(0, 6).map((h) => `${h.semi} at ${h.at.toFixed(2)} s`).join(', ')}`);
	return said;
}
const said = (e: unknown) => String((e as Error).message ?? e).split('\n').filter((l) => !/node_modules|node:internal|http:\/\/127/.test(l)).slice(0, 4).join(' ').slice(0, 500);
/** What went wrong, with the line of the scene it happened in written out: a model can't count lines well. */
const shown = (dir: string, text: string) => { const m = /\((scenes\/[\w.-]+):(\d+)\)/.exec(text); const line = m && existsSync(join(dir, m[1])) ? readFileSync(join(dir, m[1]), 'utf8').split('\n')[Number(m[2]) - 1]?.trim() : undefined; return line ? `${text}. That line is: ${line.slice(0, 300)}` : text; };

/** Why a 3D picture is empty, from where its parts land on the screen: [x, y, w, h] of each, in px. A model can't tell "too large" from "no light" by looking at black. */
export function whereParts(parts: number[][], f: { w: number; h: number }): string {
	if (!parts.length) return '';
	const seen = parts.filter(([x, y, w, h]) => x < f.w && y < f.h && x + w > 0 && y + h > 0 && w > 0);
	const px = (v: number) => Math.round(v).toLocaleString('en-US');
	const big = parts.reduce((a, b) => (b[2] * b[3] > a[2] * a[3] ? b : a));
	if (big[2] > f.w * 6 || big[3] > f.h * 6) return `the largest of its ${parts.length} 3D parts is ${px(big[2])} by ${px(big[3])} px on the screen, and the frame is ${f.w} by ${f.h}: it is far too large, or the camera stands inside it. Compare your sizes: are some in px and others in units, or is a scale applied twice?`;
	if (!seen.length) return `none of its ${parts.length} 3D parts lands in the frame: the nearest lies at x ${px(parts[0][0])}, y ${px(parts[0][1])} px. The camera looks past them`;
	if (seen.every(([, , w, h]) => w < 6 && h < 6)) return `its ${parts.length} 3D parts are all smaller than 6 px on the screen: too small, or the camera is too far away`;
	return `${seen.length} of its ${parts.length} 3D parts land in the frame, so they are there and not seen: no light reaches them, or something lies over them`;
}
/** Draws the moments that show each row of the direction, four across, and says which of them are one flat colour, and which are all but black. */
async function frames(dir: string, id: string, at: number[], out: string, gl: Gl): Promise<{ flat: boolean[]; dark: boolean[]; parts: string[]; png: string }> {
	const p = await openProject(dir, { only: [id] });
	const tl = await timelineOf(p, p.video.formats[0]);
	const last = tl.frames / tl.fps - 1 / tl.fps;
	const shots: Buffer[] = [];
	const parts: string[] = [];
	await withStage(tl, p.assets, gl, async (s) => { for (const t of at) { await s.seek(Math.min(last, Math.max(0, t))); shots.push(await s.shoot()); parts.push(whereParts((await s.page.evaluate('[...document.querySelectorAll("[data-m]")].filter((e) => e.style.visibility === "hidden").map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })')) as number[][], tl.frame)); } });
	const tones = await Promise.all(shots.map(async (b) => { const g = await ffmpeg(['-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=48:27', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], [b]); const mean = g.reduce((a, v) => a + v, 0) / g.length; return { mean, spread: Math.sqrt(g.reduce((a, v) => a + (v - mean) ** 2, 0) / g.length) }; }));
	const cols = Math.min(4, at.length);
	await ffmpeg(['-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=480:-2,tile=${cols}x${Math.ceil(at.length / cols)}:padding=8:color=gray`, '-frames:v', '1', '-q:v', '3', out], shots);
	return { flat: tones.map((t) => t.spread < 1.5), dark: tones.map((t) => t.mean < 6), parts, png: out };
}

/** Why a picture comes out black, for a model that can see that it is but not what did it. */
const BLACK = `Most of these frames are black or nearly so. The usual reasons, likeliest first:
- A 3D layer with a lens or effects in it (Macro, EffectComposer) lies over the others. Such a layer is not see-through and hides everything under it. Put the whole set into one <Three>, with the lens once, at its end.
- No light reaches what should be seen: the lamps are behind it, turned away, or too weak. Metal and glass show only what they reflect, so they need an Environment with Lightformers.
- The camera does not look at it: compare where the camera is and looks with where the things are.
- Something dark and opaque is drawn last, over everything.`;

// ---------------------------------------------------------------- the loop
/** How long a model may think about one answer, in characters: a few minutes for a small local one. */
const THINK = 16_000;
/** Has a model write (or, with notes, revise) the scene of one custom shot. The last version without errors stays; every version is kept in written/. */
export async function writeScene(dir: string, id: string, o: WriteOpts = {}): Promise<WriteResult> {
	const t0 = performance.now();
	const raw = JSON.parse(readFileSync(join(dir, 'video.json'), 'utf8')) as { shots: { id: string; type: string; scene?: string; beats: number; shows?: string }[]; music?: { bpm?: number; key?: string } };
	const shot = raw.shots.find((s) => s.id === id);
	if (!shot || shot.type !== 'custom') throw new SpecError([{ path: 'video.json', problem: `no custom shot called "${id}"`, fix: `the custom shots are: ${raw.shots.filter((s) => s.type === 'custom').map((s) => s.id).join(', ') || 'none'}` }]);
	const scene = shot.scene ?? id;
	const file = join(dir, 'scenes', `${scene}.tsx`);
	const gl = o.gl ?? 'gpu';
	const say = o.onLine ?? (() => {});
	const directed = existsSync(join(dir, 'direction.md')) ? directionFor(readFileSync(join(dir, 'direction.md'), 'utf8'), id) : { film: '', shot: shot.shows ?? '', rows: [] as Row[] };
	const seconds = (shot.beats * 60) / (raw.music?.bpm ?? 120);
	const rows = directed.rows.filter((r) => r.at < seconds);
	const moments = rows.length ? rows.map((r) => r.at) : Array.from({ length: 8 }, (_, i) => seconds * (0.06 + (0.88 * i) / 7));

	const kits = o.kits ?? [mediumOf(dir, id)];
	if (o.independent && (o.notes || existsSync(join(dir,'workshop.md')) || (existsSync(join(dir,'scenes')) && readdirSync(join(dir,'scenes')).length)))
		throw new Error('Independent writing requires an empty scene directory and no manual notes.');
	const system = `${RULES}${kits.includes('object') ? OBJECT_RULES : ''}\n\n${await kitCard(kits, { examples: !o.independent })}`;
	const files = offered(dir, `${scene}.tsx`);
	const ask = [
		'# The film', '', directed.film, '',
		...(existsSync(join(dir, 'workshop.md')) ? ['# How this film\'s files fit together', '', readFileSync(join(dir, 'workshop.md'), 'utf8').trim(), ''] : []),
		...(directed.before ? ['# The shot before yours, so yours can begin where it ends', '', directed.before, ''] : []),
		...(directed.after ? ['# The shot after yours, so yours can end where it begins', '', directed.after, ''] : []),
		...(files ? ['# The film\'s own files, which you can import', '', files, ''] : []),
		'# Your shot', '', directed.shot || shot.shows || '', '',
		`Write scenes/${scene}.tsx: ${shot.beats} beats, ${seconds} seconds, from 0 to ${seconds}. ${raw.music?.key ? `The key is ${raw.music.key}; \`semi\` counts from its root.` : ''} Show every row of the table, at its time.`,
	].join('\n');

	if (o.dryRun) return { file, ok: false, rounds: [], seconds: 0, model: o.model ?? '', told: [system, ask, ...(o.notes ? [`# What the director says\n\n${o.notes.trim()}`] : [])].join('\n\n') };
	const m = await modelAt(o);
	const kept = join(dir, 'written', scene);
	const audit = join(dir, 'authorship');
	if (o.independent) mkdirSync(audit, { recursive:true });
	mkdirSync(kept, { recursive: true });
	mkdirSync(join(dir, 'scenes'), { recursive: true });
	const rounds: WriteRound[] = [];
	const number = () => readdirSync(kept).filter((f) => /^\d+\.tsx$/.test(f)).length + 1;
	const log = () => writeFileSync(join(kept, 'rounds.json'), `${JSON.stringify([...earlier, ...rounds], null, 1)}\n`);
	const earlier = existsSync(join(kept, 'rounds.json')) ? (JSON.parse(readFileSync(join(kept, 'rounds.json'), 'utf8')) as WriteRound[]) : [];
	const base = [{ role: 'system', content: system as unknown }, { role: 'user', content: ask as unknown }];
	const sheet = join(kept, 'sheet.jpg');
	const now = existsSync(file) ? readFileSync(file, 'utf8') : undefined;
	/** The last version that worked. */
	let good: string | undefined;
	let code = now;
	let kind: WriteRound['kind'] = 'draft';
	let turn: unknown;

	/** The question that goes with a version that works: its frames beside the direction, and any notes. */
	const look = async (notes?: string, advice: string[] = [], wrong: string[] = []): Promise<unknown> => {
		const { flat, dark, parts } = await frames(dir, id, moments, sheet, gl);
		const list = moments.map((t, i) => `${i + 1}. at ${t.toFixed(2)} s${rows[i] ? `, where the direction says (${rows[i].when}): "${rows[i].seen}"` : ''}${flat[i] ? ` [this frame is one flat colour: nothing is to be seen in it${parts[i] ? `; ${parts[i]}` : ''}]` : ''}`);
		const text = [
			`Your scene runs. These are ${moments.length} of its frames, left to right, then down:`, ...list, '',
			...(dark.filter(Boolean).length > dark.length / 2 ? [BLACK, ''] : []),
			...(wrong.length ? ['The checks found mistakes, which must be put right:', ...wrong.map((p) => `- ${p}`), ''] : []),
			...(notes ? ['The director has looked at it and says:', '', notes.trim(), '', 'Do all of that, and keep what already works.'] : wrong.length ? ['Find the cause of each, and while you are there put right whatever else the frames show to be missing, cut off, too small or in the wrong place.'] : ['Look at every frame as a stranger would. Is each line of the direction really there to be seen? Look for things that are missing, cut off by the edge, too small, in the wrong place, on top of each other, the wrong colour, or not what they should look like. Choose the three worst and put those right, without breaking the rest.']),
			...(advice.length ? ['', 'The checks add:', ...advice.map((a) => `- ${a}`)] : []), '',
			notes || wrong.length ? 'Say in a few lines what you will change. Then answer.' : 'If every frame shows what it should, and well, answer only the word DONE. Otherwise say in a few lines what you will change, then answer.', '', HOW,
		].join('\n');
		return m.vision ? [{ type: 'text', text }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${readFileSync(sheet).toString('base64')}` } }] : text;
	};

	if (now && o.notes) {
		// A revision: the version that stands, its frames, and what the director wants.
		const was = await problemsOf(dir, id, scene, gl);
		if (!was.problems.length) good = now;
		if (was.draws) turn = await look(o.notes, was.advice, was.problems); else turn = `Your file has these problems:\n${was.problems.map((p) => `- ${p}`).join('\n')}\n\nThe director also says:\n\n${o.notes.trim()}\n\n${HOW}`;
		kind = 'notes';
	} else code = undefined;

	let looks = o.looks ?? 2;
	for (let n = 0; n < (o.rounds ?? 6); n++) {
		const start = performance.now();
		const messages = code && turn ? [...base, { role: 'assistant', content: `\`\`\`tsx\n${code}\`\`\`` }, { role: 'user', content: turn }] : base;
		say(`${scene}: ${kind}, round ${n + 1}, asking`);
		if (o.independent) {
			// The JSON points at the exact JPEG sent, without duplicating it as base64.
			const request = JSON.stringify(messages, (_key, value) => {
				if (typeof value !== 'string' || !value.startsWith('data:image/jpeg;base64,')) return value;
				const frame = 'scene-' + n + '-input.jpg';
				writeFileSync(join(audit,frame),Buffer.from(value.slice(value.indexOf(',')+1),'base64'),{flag:'wx'});
				return frame;
			},2);
			writeFileSync(join(audit,'scene-' + n + '-request.json'),request+'\n',{flag:'wx'});
		}
		const { answer, ...how } = await chatWithin(m, messages, kind === 'fix' ? THINK / 3 : THINK, { maxTokens: 18_000, temperature: o.independent ? .4 : 0.7, minutes: 45, effort: o.independent ? 'off' : 'low' });
		if(o.independent) writeFileSync(join(audit,'scene-' + n + '-answer.txt'),answer.replace(/<think>[\s\S]*?<\/think>/g,''),{flag:'wx'});
		const took = () => Math.round((performance.now() - start) / 1000);
		const edits = code ? editsIn(answer) : [];
		const placed = edits.length ? corrected(code!, edits) : undefined;
		if (placed?.lost.length) {
			// What fits goes in; only the rest is asked for again.
			code = placed.code;
			rounds.push({ kind, seconds: took(), lines: 0, problems: [`${placed.lost.length} of ${edits.length} corrections could not be placed`], thought: how.thought }); log();
			say(`${scene}: ${placed.lost.length} of ${edits.length} corrections could not be placed (${took()} s)`);
			turn = `${edits.length - placed.lost.length} of your ${edits.length} corrections are in your file now. The others could not be placed:\n\n${placed.lost.join('\n\n')}\n\nSend only those again, each old piece copied exactly as it stands in your file now. ${HOW}`;
			kind = 'fix';
			continue;
		}
		const next = placed?.code ?? codeIn(answer);
		const words = answer.replace(/<{4,} ?FIND[\s\S]*?>{4,} ?PUT/g, '').replace(/```[\s\S]*?(```|$)/g, '').trim().slice(0, 900);
		if (!next) {
			if (good && /\bDONE\b/.test(answer)) { rounds.push({ kind, seconds: took(), lines: 0, problems: [], said: 'DONE' }); log(); say(`${scene}: it says it is done`); break; }
			rounds.push({ kind, seconds: took(), lines: 0, problems: [how.cut ? `the answer ran out before the code was finished (${how.thought} characters of thinking)` : 'the answer had no finished code in it'], said: words, thought: how.thought }); log();
			say(`${scene}: no finished code in the answer (${took()} s, ${how.cut ? `cut off after ${how.thought} characters of thinking` : 'not cut off'})`);
			if (!code) continue; // ask again from the start
			turn = 'Your answer had no complete ```tsx block. Answer with the whole file, from its first import to the end of `export default scene({ ... })`.';
			kind = 'fix';
			continue;
		}
		code = next;
		const no = number();
		writeFileSync(join(kept, `${String(no).padStart(2, '0')}.tsx`), code);
		writeFileSync(file, code);
		const thought = took();
		const imported = o.independent ? [] : await withImports(dir, `scenes/${scene}.tsx`);
		if (imported.length) { code = readFileSync(file, 'utf8'); say(`${scene}: put in the import of ${imported.join(', ')}, which it had forgotten`); }
		const { problems, advice, draws } = await problemsOf(dir, id, scene, gl);
		if (!problems.length && draws) {
			// It runs, and the checks find nothing wrong with what can't be seen.
			const empty = (await frames(dir, id, moments, sheet, gl)).flat.filter(Boolean).length;
			if (empty > moments.length / 2) problems.push(`${empty} of these ${moments.length} frames are one flat colour: there is nothing to be seen in them`);
		}
		rounds.push({ kind, seconds: thought, lines: code.split('\n').length, problems, said: words, thought: how.thought, ...(imported.length && { imported }) }); log();
		say(`${scene}: version ${no}, ${code.split('\n').length} lines in ${thought} s, ${problems.length ? `${problems.length} problems: ${problems[0].slice(0, 160)}` : 'it runs'}`);
		if (problems.length) {
			turn = draws ? await look(undefined, advice, problems) : `Your file has these problems:\n${problems.map((p) => `- ${p}`).join('\n')}\n\nFind the cause of each, and say it in a line. ${HOW}`;
			kind = 'fix';
			continue;
		}
		good = code;
		copyFileSync(file, join(kept, 'good.tsx'));
		if (looks-- <= 0) break;
		turn = await look(undefined, advice);
		kind = 'look';
	}
	if (good) { writeFileSync(file, good); await frames(dir, id, moments, sheet, gl); } else if (now) writeFileSync(file, now); else if (code) rmSync(file, { force: true });
	return { file, ok: !!good, rounds, ...(good && { sheet }), seconds: Math.round((performance.now() - t0) / 1000), model: m.model };
}

// ---------------------------------------------------------------- from a direction to a shot list
/** The shots a direction names, in order: "### 2. `sew`, 18 beats (9 s). Thread on cloth". */
export const shotsIn = (text: string): { id: string; beats: number; about: string }[] => [...text.matchAll(/^### .*?`([a-z0-9-]+)`\s*,\s*(\d+) beats[^.]*\.\s*(.*)$/gm)].map((m) => ({ id: m[1], beats: Number(m[2]), about: m[3].trim() }));

/**
 * Has a model turn direction.md into video.json: every shot a custom one, as long as the direction says, each with the look that suits it. A film whose
 * shots are all in one style has one look for all of them; one that changes style has a look for each.
 */
export async function outline(dir: string, o: PlanOpts & { onLine?: (line: string) => void } = {}): Promise<{ written: string | null; problems: string[]; rounds: number; model: string; seconds: number }> {
	const t0 = performance.now();
	const text = readFileSync(join(dir, 'direction.md'), 'utf8');
	const shots = shotsIn(text);
	if (!shots.length) throw new SpecError([{ path: 'direction.md', problem: 'names no shots', fix: 'give each shot a heading such as: ### 1. `hook`, 12 beats (6 s). What it is' }]);
	const m = await modelAt(o);
	const messages: { role: string; content: unknown }[] = [
		{ role: 'system', content: ['You plan films for mgs. You turn a written direction into video.json and answer with that JSON and nothing else.',
			'Every shot is {"id", "type": "custom", "beats", "scene", "shows", "style"}: id and beats exactly as the direction gives them, scene the same as the id, shows one sentence on what the viewer sees (240 characters at most).',
			'If the film changes style from shot to shot, give each shot its own "style": {"look": "<look id>"} with the look whose medium the shot is made of, and leave the film\'s own "style" as {}. A shot made of something that has no look, or of several things at once, takes {"mix": {"medium": "own", "world": "block"}}.',
			'music: {"bpm", "mood", "score", "key"}: "score" is "picture" when the sounds come from what is seen, "beat" when the film is cut to a groove. "key" is the one the direction names; if it only gives notes, as steps above a root, the key they belong to (a 4 among them is major, a 3 is minor). formats: only what the direction asks for.', '', '# The looks', '', looksForOutline()].join('\n') },
		{ role: 'user', content: text },
	];
	let problems: string[] = ['no answer yet'];
	for (let n = 1; n <= (o.rounds ?? 4); n++) {
		o.onLine?.(`outline: round ${n}, asking`);
		const answer = await chat(m.url, m.key, m.model, messages, true, undefined, { maxTokens: 16_000 });
		let raw: unknown;
		try {
			raw = jsonIn(answer);
			const v = parseWith(Video, raw);
			problems = shots.flatMap((s, i) => {
				const x = v.shots[i];
				if (!x || x.id !== s.id) return [`shot ${i + 1} must be "${s.id}", and is ${x ? `"${x.id}"` : 'missing'}`];
				return [...(x.type !== 'custom' ? [`shot "${s.id}" must be of type custom`] : []), ...(x.beats !== s.beats ? [`shot "${s.id}" must have ${s.beats} beats, not ${x.beats}`] : []), ...(x.type === 'custom' && x.scene !== s.id ? [`shot "${s.id}" must have "scene": "${s.id}"`] : [])];
			});
			if (v.shots.length > shots.length) problems.push(`the film has ${shots.length} shots, and this has ${v.shots.length}`);
		} catch (e) { problems = e instanceof SpecError ? e.problems.map((p) => `${p.path}: ${p.problem}`) : [(e as Error).message]; }
		o.onLine?.(`outline: ${problems.length ? problems.slice(0, 3).join('; ') : 'done'}`);
		if (!problems.length) {
			const file = join(dir, 'video.json');
			if (!o.dryRun) writeFileSync(file, `${JSON.stringify(withDesign(raw), null, 2)}\n`);
			return { written: o.dryRun ? null : file, problems, rounds: n, model: m.model, seconds: Math.round((performance.now() - t0) / 1000) };
		}
		messages.push({ role: 'assistant', content: answer }, { role: 'user', content: `That has these problems:\n${problems.map((p) => `- ${p}`).join('\n')}\n\nAnswer with the whole corrected video.json, and nothing else.` });
	}
	return { written: null, problems, rounds: o.rounds ?? 4, model: m.model, seconds: Math.round((performance.now() - t0) / 1000) };
}
/** Each look in a line: what it is made of and what it is for, without the films behind it. */
const looksForOutline = () => (Object.entries(LOOKS) as [string, { name: string; feel: string; suits: string; medium: MediumId }][]).map(([id, l]) => `- ${id}: ${l.feel}. Made of: ${MEDIA[l.medium].about}. Suits ${l.suits}.`).join('\n');

/** What a shot is made of: its own look's medium, else the film's. */
function mediumOf(dir: string, id: string): MediumId {
	const v = JSON.parse(readFileSync(join(dir, 'video.json'), 'utf8')) as { style?: { look?: string; mix?: { medium?: MediumId } }; shots: { id: string; style?: { look?: string; mix?: { medium?: MediumId } } }[] };
	const s = v.shots.find((x) => x.id === id)?.style ?? v.style ?? {};
	return s.mix?.medium ?? (s.look ? mediumOfLook(s.look) : 'screen');
}
const mediumOfLook = (id: string): MediumId => (LOOKS as Record<string, { medium: MediumId }>)[id]?.medium ?? 'screen';
