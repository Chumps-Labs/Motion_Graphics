import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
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
interface Options { dir?: string; read?: Read }
interface Search { description: string; result: 'cache' | 'download' | 'missing'; reason?: string; receipt?: Receipt }
const here = join(CACHE, 'found-sounds');
const inflight = new Map<string, Promise<Buffer>>();
const message = (e: unknown) => e instanceof Error ? e.message.slice(0, 170) : 'Search failed';

function getOnce(url: string, limit: number, deadline: AbortSignal) {
	let pending = inflight.get(url);
	if (!pending) {
		pending = download(url, limit, deadline).finally(() => inflight.delete(url));
		inflight.set(url, pending);
	}
	return pending;
}

// A verified local receipt and its WAV survive offline edits. The raw HTML,
// directory names and filenames supplied by remote hosts are never executed.
function cached(file: string, meta: string) {
	if (!existsSync(meta) || !existsSync(file)) return;
	try {
		const r = JSON.parse(readFileSync(meta, 'utf8')) as Receipt;
		if ((r.licence === 'CC0-1.0' || r.licence === 'Public domain') &&
			digest(readFileSync(file)) === r.audioSHA256) return r;
	} catch { /* partial or damaged entry, find a clean copy */ }
}

async function extract(c: Candidate, read: Read, file: string, meta: string, duration?: number): Promise<Receipt> {
	const original = await read(c.url, 16_000_000);
	const { y, ...cut } = audition(await decode(original), duration);
	const tmp = '.' + randomUUID() + '.part';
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

let recent: { expires: number; entries: Candidate[] } | undefined;
async function catalogue(read: Read, temporary: boolean) {
	if (!temporary && recent && recent.expires > Date.now()) return recent.entries;
	const [licence, html] = await Promise.all([read(terms, 4096), read(list, 1200000)]);
	const entries = archiveEntries(licence, html.toString('utf8'));
	if (!temporary) recent = { expires: Date.now() + 3600000, entries };
	return entries;
}

export async function prepareSound(tl: Timeline, music: Video['music'], sounds: SoundFile[], track = !!music.track, options: Options = {}) {
	const searches: Search[] = [];
	if (music.score !== 'auto' || track) return { ...spot(tl, music, sounds, track), searches };
	const mode = !options.read && process.env.MGS_SOUND_DISCOVERY === 'offline' ? 'offline' : music.discovery ?? 'archive';
	const dir = options.dir ?? here;
	const deadline = AbortSignal.timeout(42000);
	const read = options.read ?? ((url, limit) => getOnce(url, limit, deadline));
	let cataloguePromise: Promise<Candidate[]> | undefined;
	const results = new Map<string, SoundFile | undefined>();
	const input = physicalCues(tl);
	const found = new Map<Cue, SoundFile>();
	let requests = 0;
	for (const cue of input) {
		const r = cue.recording!;
		if (cue.gain === 0 || r.motion?.every(v => v === 0) || r.take !== undefined || resolveAction(r.action, ACTIONS, sounds)) continue;
		const query = queryFor(r.action);
		if (!query) continue;
		const key = sha('discovery-v1', query, String(r.duration ?? 0));
		if (!results.has(key)) {
			results.set(key, undefined);
			const file = join(dir, key + '.wav'), meta = join(dir, key + '.json');
			const description = r.action;
			let receipt = cached(file, meta);
			const fromCache = !!receipt;
			let reason = mode === 'offline' ? 'Offline, no cached take' : 'No close match with a verified licence';
			if (!receipt && mode !== 'offline') {
				if (requests >= 6 || deadline.aborted) reason = 'Search budget exhausted';
				else {
					requests++;
					const attempt = async (candidates: Candidate[]) => {
						for (const c of candidates.slice(0, 2)) {
							if (deadline.aborted) break;
							try {
								mkdirSync(dir, { recursive: true });
								return await extract(c, read, file, meta, r.duration);
							} catch (e) { reason = message(e); }
						}
					};
					try {
						cataloguePromise ??= catalogue(read, !!options.read);
						receipt = await attempt(rank(query, await cataloguePromise));
					} catch (e) { reason = message(e); }
					if (!receipt && mode === 'online' && !deadline.aborted) {
						try { receipt = await attempt(await commons(query, read)); }
						catch (e) { reason = message(e); }
					}
				}
			}
			if (receipt) {
				results.set(key, { action: 'found.' + key, path: file, loop: receipt.loop, syncMs: receipt.syncMs, receipt });
				searches.push({ description, result: fromCache ? 'cache' : 'download', receipt });
			} else searches.push({ description, result: 'missing', reason });
		}
		const take = results.get(key);
		if (take) found.set(cue, take);
	}
	try {
		return { ...spot(tl, music, sounds, track, { input, found }), searches };
	} catch (error) {
		const issues = searches.filter(s => s.result === 'missing').map(s => s.reason);
		if (!issues.length) throw error;
		throw new Error(message(error) + ' ' + [...new Set(issues)].join('. '));
	}
}
