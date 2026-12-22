// What a film's recorded actions really play, said plainly: the right recording, the nearest one, one found earlier, or nothing. And, only when
// asked to, a search for the ones that are missing, which keeps what it finds in the project.
import { findSounds, NothingToPlay, prepareSound, recordings, type Found } from '@mgs/engine';
import type { Video } from '@mgs/spec';
import { openProject, timelineOf } from './project.ts';

export interface Heard { at: number; description: string; /** the recording's name, or null when nothing plays */ action: string | null; how: 'right' | 'nearest' | 'found' | 'silent'; note?: string }

/** Every recording that comes with the engine: the name `foley()` takes, and what was recorded. */
export { recordings };

export async function sounds(path: string, o: { find?: boolean; sources?: NonNullable<Video['music']['discovery']>; dryRun?: boolean; onLine?: (line: string) => void } = {}): Promise<{ score: string; heard: Heard[]; found: Found[] }> {
	let p = await openProject(path);
	const score = p.video.music.score;
	let found: Found[] = [];
	const timelines = await Promise.all(p.video.formats.map((f) => timelineOf(p, f)));
	if (o.find && !o.dryRun && score === 'auto') {
		found = await findSounds(timelines, p.sounds, p.dir, { sources: o.sources ?? p.video.music.discovery, onLine: o.onLine });
		p = await openProject(path); // with what it found
	}
	const plan = prepared(() => prepareSound(timelines[0], p.video.music, p.sounds, !!p.track));
	const near = new Map(plan.near.map((n) => [`${n.at}|${n.description}`, n]));
	const heard: Heard[] = [
		...plan.events.filter((e) => e.cue.recording && !(e.key === 'room.quiet' && e.treatment?.role === 'bed')).map((e): Heard => {
			const r = e.cue.recording!;
			const n = near.get(`${e.cue.t}|${r.action}`);
			if (e.own?.receipt) return { at: e.cue.t, description: r.action, action: e.key, how: 'found', note: `${e.own.receipt.title}, ${e.own.receipt.licence}` };
			return { at: e.cue.t, description: r.action, action: e.key, how: n ? 'nearest' : 'right', ...(n && { note: n.plays }) };
		}),
		...plan.unmatched.map((u): Heard => ({ at: u.at, description: u.description, action: null, how: 'silent' })),
	].sort((a, b) => a.at - b.at);
	return { score, heard, found };
}

/** A film none of whose sounds match is an error to a render, and a list of what is missing here. */
function prepared(f: () => ReturnType<typeof prepareSound>): Pick<ReturnType<typeof prepareSound>, 'events' | 'near' | 'unmatched'> {
	try { return f(); } catch (e) {
		if (e instanceof NothingToPlay) return { events: [], near: [], unmatched: e.unmatched };
		throw e;
	}
}
