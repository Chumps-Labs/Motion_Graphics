// Sounds nobody has recorded for us yet. `prepareSound` decides what a film plays from what is on this computer and in the project, and never goes
// online: a render depends on the project's files alone, so it sounds the same next year. `findSounds` is the one that searches, when asked to, and
// what it finds is kept in the project (sounds/found) with the record of where it came from.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { Cue, Timeline, Video } from '@mgs/spec';
import { CACHE, sha } from '../env.ts';
import { physicalCues, resolveAction } from './actions.ts';
import { audition, decode } from './audition.ts';
import { archiveEntries, commons, digest, download, list, queryFor, rank, terms, type Candidate, type Read } from './catalogue.ts';
import { writeWav } from './dsp.ts';
import { ACTIONS, spot } from './production.ts';
import type { SoundFile } from './recordings.ts';

export interface Receipt extends Omit<Candidate, 'tags'> {
	retrieved: string;
	originalSHA256: string;
	audioSHA256: string;
	startMs: number;
	endMs: number;
	syncMs: number;
	loop: boolean;
}
type Music = Video['music'];
/** What a film asked for and nothing recorded matches: found earlier and kept in the project, or still missing. */
interface Search { description: string; result: 'project' | 'missing'; reason?: string; receipt?: Receipt }

/** Where a project keeps what was found for it. */
export const foundDir = (project: string) => join(project, 'sounds', 'found');
const shared = join(CACHE, 'found-sounds');
const message = (e: unknown) => e instanceof Error ? e.message.slice(0, 170) : 'Search failed';

// A WAV counts only with its record, an allowed licence, and the very bytes that were saved.
function verified(dir: string, key: string): Receipt | undefined {
	const [file, meta] = [join(dir, `${key}.wav`), join(dir, `${key}.json`)];
	if (!existsSync(meta) || !existsSync(file)) return;
	try {
		const r = JSON.parse(readFileSync(meta, 'utf8')) as Receipt;
		if ((r.licence === 'CC0-1.0' || r.licence === 'Public domain') && digest(readFileSync(file)) === r.audioSHA256) return r;
	} catch { /* partial or damaged: it is found again */ }
}

/** The sounds found for a project, as recordings the mix can play. */
export function foundSounds(project: string): SoundFile[] {
	const dir = foundDir(project);
	if (!existsSync(dir)) return [];
	return readdirSync(dir).filter(f => f.endsWith('.json')).sort().flatMap((f) => {
		const key = f.slice(0, -5);
		const receipt = verified(dir, key);
		return receipt ? [{ action: `found.${key}`, path: join(dir, `${key}.wav`), loop: receipt.loop, syncMs: receipt.syncMs, receipt }] : [];
	});
}

/** The physical actions that no recording matches, each with the name its sound is kept under. */
function missing(tl: Timeline, sounds: SoundFile[]) {
	const own = sounds.filter(s => !s.receipt);
	return physicalCues(tl).flatMap((cue) => {
		const r = cue.recording!;
		if (cue.gain === 0 || r.motion?.every(v => v === 0) || r.take !== undefined || resolveAction(r.action, ACTIONS, own)) return [];
		const query = queryFor(r.action);
		return query ? [{ cue, query, key: sha('discovery-v1', query, String(r.duration ?? 0)), description: r.action, duration: r.duration }] : [];
	});
}

/** What a film plays: every recorded action with its take, and what stays silent. Reads files only. */
export function prepareSound(tl: Timeline, music: Music, sounds: SoundFile[], track = !!music.track) {
	const searches: Search[] = [];
	const own = sounds.filter(s => !s.receipt);
	if (music.score !== 'auto' || track) return { ...spot(tl, music, own, track), searches };
	const found = new Map<Cue, SoundFile>();
	const input = physicalCues(tl);
	const told = new Set<string>();
	for (const { cue, key, description } of missing({ ...tl, cues: input, heard: [] }, sounds)) {
		const take = sounds.find(s => s.receipt && s.action === `found.${key}`);
		if (take) found.set(cue, take);
		if (told.has(key)) continue;
		told.add(key);
		searches.push(take ? { description, result: 'project', receipt: take.receipt }
			: { description, result: 'missing', reason: 'No recording matches. mgs sounds <project> --find looks for one, or name the nearest recording (mgs sounds lists them)' });
	}
	return { ...spot(tl, music, own, track, { input, found }), searches };
}

// ---------------------------------------------------------------- looking for them, on request
async function extract(c: Candidate, read: Read, dir: string, key: string, duration?: number): Promise<Receipt> {
	const original = await read(c.url, 16_000_000);
	const { y, ...cut } = audition(await decode(original), duration);
	const [file, meta, tmp] = [join(dir, `${key}.wav`), join(dir, `${key}.json`), `.${randomUUID()}.part`];
	writeWav(file + tmp, { l: y, r: y });
	const receipt: Receipt = {
		provider: c.provider, title: c.title, creator: c.creator, page: c.page, terms: c.terms,
		licence: c.licence, url: c.url, retrieved: new Date().toISOString(), ...cut,
		originalSHA256: digest(original), audioSHA256: digest(readFileSync(file + tmp)),
	};
	writeFileSync(meta + tmp, JSON.stringify(receipt, null, 2) + '\n');
	renameSync(file + tmp, file);
	renameSync(meta + tmp, meta);
	return receipt;
}

export interface Found { description: string; result: 'kept' | 'copied' | 'downloaded' | 'missing'; reason?: string; receipt?: Receipt }
/**
 * Looks for the sounds a film is missing and keeps them in the project. `sources` is how far it may look: `offline` only among those this computer
 * found before, `archive` also in the public-domain PDSounds archive, `online` also for CC0 sounds on Wikimedia Commons.
 */
export async function findSounds(timelines: Timeline[], sounds: SoundFile[], project: string, o: { sources?: NonNullable<Music['discovery']>; read?: Read; cache?: string; onLine?: (line: string) => void } = {}): Promise<Found[]> {
	const sources = !o.read && process.env.MGS_SOUND_DISCOVERY === 'offline' ? 'offline' : o.sources ?? 'archive';
	const dir = foundDir(project);
	const cache = o.cache ?? shared;
	const deadline = AbortSignal.timeout(300_000);
	const read = o.read ?? ((url, limit) => download(url, limit, deadline));
	let archive: Promise<Candidate[]> | undefined;
	const catalogue = async () => {
		const [licence, html] = await Promise.all([read(terms, 4096), read(list, 1_200_000)]);
		return archiveEntries(licence, html.toString('utf8'));
	};
	const wanted = new Map(timelines.flatMap(tl => missing(tl, sounds)).map(m => [m.key, m]));
	const out: Found[] = [];
	for (const { key, query, description, duration } of wanted.values()) {
		const kept = verified(dir, key);
		if (kept) { out.push({ description, result: 'kept', receipt: kept }); continue; }
		mkdirSync(dir, { recursive: true });
		if (verified(cache, key)) {
			for (const x of ['wav', 'json']) copyFileSync(join(cache, `${key}.${x}`), join(dir, `${key}.${x}`));
			out.push({ description, result: 'copied', receipt: verified(dir, key) });
			continue;
		}
		let reason = sources === 'offline' ? 'Offline, and never found on this computer' : 'No close match with a verified licence';
		let receipt: Receipt | undefined;
		const attempt = async (candidates: Candidate[]) => {
			for (const c of candidates.slice(0, 2)) {
				if (receipt || deadline.aborted) return;
				try { receipt = await extract(c, read, dir, key, duration); } catch (e) { reason = message(e); }
			}
		};
		if (sources !== 'offline' && !deadline.aborted) {
			o.onLine?.(`looking for "${description}"`);
			try { await attempt(rank(query, await (archive ??= catalogue()))); } catch (e) { reason = message(e); }
			if (!receipt && sources === 'online') try { await attempt(await commons(query, read)); } catch (e) { reason = message(e); }
		}
		// Another project on this computer may want it too, and need not download it again.
		if (receipt) { mkdirSync(cache, { recursive: true }); for (const x of ['wav', 'json']) copyFileSync(join(dir, `${key}.${x}`), join(cache, `${key}.${x}`)); }
		out.push(receipt ? { description, result: 'downloaded', receipt } : { description, result: 'missing', reason });
	}
	return out;
}
