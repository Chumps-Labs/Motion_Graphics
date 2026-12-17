// The director (M5.5): a pass with no model that edits a plan's timing the way top editors would, from the craft codex.
// Every model gets it for free; each change says which entry it comes from. It never changes words, shot types or order.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compile, groundFor, resolveLook, WORLDS, type Format, type Sources, type Video, type World } from '@mgs/spec';
import { checkTimeline } from './check.ts';
import { openProject } from './project.ts';

export interface Direction { shot: string; from: number; to: number; why: string; craft: string }

const FLAT = new Set(['statement', 'metric', 'code', 'ui-layers']);
const HERO = new Set(['device', 'prop']);
const even = (n: number) => Math.ceil(n / 2) * 2;

/** The fewest beats at which shot i's words can still be read, in every format; its own beats if it is timed by code. */
function need(video: Video, i: number, formats: Format[], src: Sources): number {
	const shot = video.shots[i];
	if (shot.type === 'custom' || shot.type === 'clip') return shot.beats;
	const fits = (beats: number) => formats.every((f) => {
		const v = { ...video, shots: video.shots.map((s, n) => (n === i ? { ...s, beats } : s)) } as Video;
		return !checkTimeline(compile(v, f, src)).some((x) => x.shot === shot.id && x.rule === 'reading-time');
	});
	const floor = shot.type === 'metric' ? 4 : shot.type === 'end-card' ? 4 : 2; // a count needs a few beats to land
	for (let b = floor; b <= 48; b++) if (fits(b)) return b;
	return Math.max(floor, shot.beats);
}

/**
 * Edits the plan's shot lengths (in beats) to the pace of the film's look (looks.ts: the films it comes from, not an average
 * of all of them): flat shots within the look's range and never under what their words need, heroes held as long as the
 * look holds them, the end given room, never three equal lengths in a row, lengths even so cuts land on the beat, and the
 * film kept near its planned length, spare time going to the product.
 */
export interface GroundChange { shot: string; from: string; to: string; why: string; craft: string }
export function direct(video: Video, src: Sources, o: { formats?: Format[] } = {}): { video: Video; changes: Direction[]; grounds: GroundChange[] } {
	const formats = o.formats ?? video.formats;
	const beat = 60 / video.music.bpm;
	const shots = video.shots.map((s) => ({ ...s }));
	const changes: Direction[] = [];
	const grounds: GroundChange[] = [];
	const set = (i: number, to: number, why: string, craft: string) => {
		const s = shots[i];
		if (to === s.beats) return;
		const at = changes.findIndex((c) => c.shot === s.id);
		const first = at >= 0 ? changes[at].from : s.beats;
		if (at >= 0) changes.splice(at, 1);
		s.beats = to;
		if (to !== first) changes.push({ shot: s.id, from: first, to, why, craft });
	};
	const current = () => ({ ...video, shots } as Video);
	const needs = shots.map((_, i) => need(current(), i, formats, src));
	const look = resolveLook(video.style);
	const { pace, world } = look;
	const heroMin = even(pace.hero[0] / beat), heroMax = even(pace.hero[1] / beat);
	const flatMin = even(pace.flat[0] / beat), flatMax = Math.max(2, even(pace.flat[1] / beat));

	// 1. Each shot its length: flat ones to what they need plus half a second to breathe; heroes held; the end resolved.
	shots.forEach((s, i) => {
		const n = needs[i];
		if (s.type === 'custom' || s.type === 'clip') return;
		if (s.beats < n) return set(i, even(n), `its words need ${n} beats to read`, 'reading-time');
		if (FLAT.has(s.type) && s.beats > Math.max(even(n), flatMax)) return set(i, Math.max(even(n), flatMax), `tightened to the look's pace (${pace.name.toLowerCase()}: held shots of ${pace.flat[0]} to ${pace.flat[1]} s)`, 'pace-by-look');
		if (FLAT.has(s.type) && s.beats < flatMin) return set(i, flatMin, `held longer, to the look's pace (${pace.name.toLowerCase()}: held shots of ${pace.flat[0]} to ${pace.flat[1]} s)`, 'pace-by-look');
		if (HERO.has(s.type) && (s.beats < heroMin || s.beats > heroMax)) return set(i, Math.min(heroMax, Math.max(heroMin, even(s.beats))), `a hero shot holds ${pace.hero[0]} to ${pace.hero[1]} s at this pace`, 'hero-hold');
		if (s.type === 'end-card' && s.beats < even(n + 2)) return set(i, even(n + 2), 'the end holds long enough to read twice', 'end-resolves');
		if (s.beats % 2) set(i, even(s.beats), 'an even length lands the next cut on the beat', 'vary-lengths');
	});

	// 2. Never three equal lengths in a row: the third grows a little if it can use it, else the second shrinks.
	const vary = () => { for (let i = 2; i < shots.length; i++) {
		const [a, b, c] = [shots[i - 2], shots[i - 1], shots[i]];
		if (a.beats !== b.beats || b.beats !== c.beats) continue;
		if (c.type !== 'custom' && c.type !== 'clip') set(i, c.beats + 2, 'three shots of one length make a metronome; lengths vary in top films', 'vary-lengths');
		else if (b.type !== 'custom' && b.type !== 'clip' && b.beats - 2 >= needs[i - 1]) set(i - 1, b.beats - 2, 'three shots of one length make a metronome; lengths vary in top films', 'vary-lengths');
	} };
	vary();

	// 3. Keep the film near its planned length (at least 85%): spare beats go to the product, then the end.
	const total = (ss: { beats: number }[]) => ss.reduce((n, s) => n + s.beats, 0);
	const planned = total(video.shots);
	const order = [...shots.keys()].sort((x, y) => rank(shots[x].type) - rank(shots[y].type));
	for (let guard = 0; total(shots) < planned * 0.85 && guard < 40; guard++) {
		const i = order[guard % order.length];
		const s = shots[i];
		if (s.type === 'custom' || s.type === 'clip' || (HERO.has(s.type) && s.beats >= heroMax)) continue;
		set(i, s.beats + 2, 'the film keeps near its planned length; the time goes to showing the product', 'show-the-product');
	}
	vary();

	// 4. Grounds: the brand colour fills the frame for no more of the film than the look's world allows (a gallery 10%, colour
	// blocks 60%, a gradient field 75%); the end card keeps it, other shots on it move to paper or ink, away from the ground of
	// the shot before.
	const rest = () => shots.filter((s) => s.type !== 'end-card');
	const brandTime = () => rest().reduce((n, s) => n + (groundOf(s, world) === 'brand' ? s.beats : 0), 0) / Math.max(1, total(rest()));
	for (let i = 0; i < shots.length && brandTime() > world.flood; i++) {
		const s = shots[i] as Video['shots'][number] & { backdrop?: string };
		if (s.type === 'end-card' || s.type === 'custom' || groundOf(s, world) !== 'brand') continue;
		const before = i > 0 ? groundOf(shots[i - 1], world) : 'ink';
		const to = before === 'paper' ? 'ink' : 'paper';
		(s as { backdrop?: string }).backdrop = to;
		grounds.push({ shot: s.id, from: 'brand', to, why: `the brand colour filled the frame for more of the film than the ${world.name.toLowerCase()} world allows (${Math.round(world.flood * 100)}%)`, craft: 'flat-grounds' });
	}
	return { video: current(), changes, grounds };
}

/** A shot's ground: its own backdrop, or its world's default for its type. */
export const groundOf = (s: { type: string; backdrop?: string }, world: World = WORLDS.classic) => s.backdrop ?? groundFor(world, s.type);

/** Which shots get spare time first: the product, then the end, then the rest. */
const rank = (type: string) => (type === 'ui' ? 0 : type === 'device' || type === 'prop' || type === 'ui-layers' ? 1 : type === 'end-card' ? 2 : 3);

/** Directs a project's video.json in place (the command layer keeps the version before). */
export async function directProject(dir: string, o: { dryRun?: boolean } = {}): Promise<{ file: string; changes: Direction[]; grounds: GroundChange[] }> {
	const p = await openProject(dir);
	const src: Sources = { brand: p.brand, screens: p.screens, clips: p.clips, scenes: p.scenes, library: p.library, props: p.props };
	const r = direct(p.video, src);
	const file = join(p.dir, 'video.json');
	if ((r.changes.length || r.grounds.length) && !o.dryRun) {
		// Only the beats change; everything else is written back as the author wrote it.
		const raw = JSON.parse(readFileSync(file, 'utf8')) as { shots: { id: string; beats: number; backdrop?: string }[] };
		for (const s of raw.shots) { const d = r.video.shots.find((x) => x.id === s.id) as { beats: number; backdrop?: string } | undefined; if (d) { s.beats = d.beats; if (r.grounds.some((g) => g.shot === s.id)) s.backdrop = d.backdrop; } }
		writeFileSync(file, `${JSON.stringify(raw, null, 2)}\n`);
	}
	return { file, changes: r.changes, grounds: r.grounds };
}
