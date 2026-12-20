// Only the archive catalogue and fixed audio directory, plus the Commons API
// and verified upload host. Project text is never a URL or a filesystem path.
import { createHash } from 'node:crypto';

export interface Candidate {
	provider: 'PDSounds' | 'Wikimedia Commons';
	title: string;
	creator: string;
	page: string;
	licence: 'Public domain' | 'CC0-1.0';
	terms: string;
	url: string;
	tags: string;
}
export const archive = 'https://pdsounds.tuxfamily.org/';
export const terms = archive + 'license.txt';
export const list = archive + 'list.html';
const audioDir = 'https://downloads.tuxfamily.org/pdsounds/sounds/';
const api = 'https://commons.wikimedia.org/w/api.php';
const notice = '12165617e371c4788f03c2f95b17b13e90a3304e653f110d084bd2b8481b642f';
export const digest = (b: Buffer) => createHash('sha256').update(b).digest('hex');
export type Read = (url: string, limit: number) => Promise<Buffer>;

export async function download(url: string, max: number, signal: AbortSignal): Promise<Buffer> {
	const u = new URL(url);
	if (u.protocol !== 'https:' || u.username || u.password || u.port ||
		!(url === terms || url === list || url.startsWith(api + '?') || url.startsWith(audioDir) ||
			(u.hostname === 'upload.wikimedia.org' && u.pathname.startsWith('/wikipedia/commons/'))))
		throw new Error('Untrusted sound source');
	const r = await fetch(url, {
		redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(14000)]),
		headers: { 'User-Agent': 'ChumpsMotion/0.1 (https://github.com/ParthVarekar/Motion_Graphics)' },
	});
	if (!r.ok || !r.body || Number(r.headers.get('content-length')) > max) {
		await r.body?.cancel();
		throw new Error(!r.ok ? 'Sound source returned HTTP ' + r.status : 'Empty or oversized response');
	}
	const chunks: Buffer[] = [];
	let size = 0;
	for await (const part of r.body) {
		size += part.length;
		if (size > max) throw new Error('Sound download exceeded limit');
		chunks.push(Buffer.from(part));
	}
	return Buffer.concat(chunks);
}

const plain = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim().slice(0, 280);
const unsuitable = /\b(pronunciation|speech|speaking|spoken|song|music|remix|interview|narration|vocal|instrumental|talking|poem|dialogue|audiobook|lyrics|voice|disputed|deletion|unverified|license review needed|synthesized|piano|symphony|melody|singer|opera|singing)\b/i;

export function archiveEntries(licence: Buffer, html: string): Candidate[] {
	// Only the reviewed March 2009 archive. A change to the notice requires review.
	if (digest(licence) !== notice) throw new Error('Archive licence notice changed');
	const entries: Candidate[] = [];
	for (const block of html.split('<div class="item">').slice(1)) {
		const field = (k: string) => plain(new RegExp('<div class="' + k + '">([\\s\\S]*?)</div>').exec(block)?.[1] ?? '');
		const title = field('title'), tags = field('tags'), creator = field('author');
		if (!title || !creator || unsuitable.test([title, tags, field('info')].join(' '))) continue;
		let name: string;
		try { name = decodeURIComponent(field('download-link')); } catch { continue; }
		if (!/\.(mp3|ogg|wav|flac)$/i.test(name) || /[\\/\x00-\x1f]/.test(name)) continue;
		entries.push({ provider: 'PDSounds', title, creator, page: list, licence: 'Public domain', terms,
			url: audioDir + encodeURIComponent(name), tags });
	}
	return entries;
}

interface CommonsInfo {
	url: string; size: number; mime: string; extmetadata?: Record<string, { value?: string }>;
}
interface CommonsPage { title: string; pageid: number; imageinfo?: CommonsInfo[] }

export function commonsEntries(pages: CommonsPage[]): Candidate[] {
	const out: Candidate[] = [];
	for (const p of pages) {
		const file = p.imageinfo?.[0];
		if (!file || !Number.isSafeInteger(p.pageid) || !(file.size > 0 && file.size <= 16_000_000)
			|| !/^(audio\/(mpeg|ogg|x-wav|wav|x-flac|flac)|application\/ogg)$/.test(file.mime)) continue;
		const meta = (k: string) => String(file.extmetadata?.[k]?.value ?? '');
		if (meta('License') !== 'cc0' || meta('LicenseShortName') !== 'CC0' ||
			!/^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/(?:deed(?:\.[a-z-]+)?)?$/i.test(meta('LicenseUrl')) ||
			meta('AttributionRequired') !== 'false' || meta('Restrictions').trim()) continue;
		const url = file.url.split('?')[0];
		if (!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[a-f0-9]\/[a-f0-9]{2}\/[^/?#\\]+\.(ogg|oga|mp3|wav|flac)$/i.test(url) || /%2f|%5c|%00/i.test(url)) continue;
		const title = p.title.replace(/^File:/, '').replace(/\.\w+$/, '').replaceAll('_', ' ');
		const creator = plain(meta('Artist'));
		if (!creator || /^[a-z]{2,3}(-[a-z]{2})?[-_]/i.test(title) ||
			unsuitable.test(title + ' ' + plain(meta('Categories')) + ' ' + plain(meta('ImageDescription')))) continue;
		out.push({ provider: 'Wikimedia Commons', title, creator, page: 'https://commons.wikimedia.org/?curid=' + p.pageid,
			licence: 'CC0-1.0', terms: 'https://creativecommons.org/publicdomain/zero/1.0/', url, tags: '' });
	}
	return out;
}

const ignored = new Set('a the this that of to is an on for at into it out from again with as its their his her over in and through onto under small tiny heavy light hard soft slow fast gently softly gently distant near sharp quietly quiet crisp tightly fine low high loud closeup macro background foreground quick slowly sound sounds action makes made runs running starts stops back new appears'.split(' '));
const tokens = (s: string) => [...new Set((s.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter(w => !ignored.has(w)))];
const stem = (s: string) => s.replace(/(ing|ed|ers?|s)$/, '').replace(/e$/, '').replace(/([ptn])\1$/, '$1');

export function queryFor(text: string) {
	if (!/^[a-zA-Z ,'-]+$/.test(text) || unsuitable.test(text) ||
		/\b(no|never|without|silent|silently|noiseless\w*|inaudible|logo|camera (move|pan|zoom|rotate|dolly)\w*|fade\w*|glow\w*|darken\w*|lighten\w*|text|graphic|caption)\b/i.test(text)) return '';
	return tokens(text).slice(0, 6).join(' ');
}

// Weight titles more than tags. Generic material and action words alone
// are poor evidence, especially for a catalogue of household objects.
const weak = new Set('metal plastic glass wood paper water electric machine motor air turn move push pull press hit tap slide drop fall run open clos spin hand box tool noise off top click snap lid surface floor'.split(' '));
export function rank(query: string, candidates: Candidate[]) {
	const words = [...new Set(tokens(query).map(stem))];
	if (!words.length) return [];
	return candidates.map(c => {
		const title = new Set(tokens(c.title).map(stem)), tags = new Set(tokens(c.tags).map(stem));
		const hits = words.filter(w => title.has(w));
		const extra = words.filter(w => !title.has(w) && tags.has(w)).length;
		if (words.includes('ring') && title.has('tick') && !title.has('ring')) return { ...c, score: 0 };
		const distinctive = hits.filter(w => !weak.has(w) && w.length >= 3);
		const good = hits.length && (distinctive.length && (hits.length >= 2 || title.size === 1 || (hits.length + extra) / words.length >= 0.6) ||
			hits.length >= 2 && hits.length >= words.length * 0.75);
		const score = good ? (2 * hits.length + 0.5 * extra + distinctive.length) / Math.sqrt(Math.max(1, title.size)) : 0;
		return { ...c, score };
	}).filter(c => c.score > 0).sort((a, b) => b.score - a.score);
}

export async function commons(query: string, read: Read) {
	const params = new URLSearchParams({
		action: 'query', format: 'json', formatversion: '2', generator: 'search', gsrnamespace: '6', gsrlimit: '12',
		gsrsearch: 'filetype:audio hastemplate:CC-zero intitle:' + query.split(' ')[0],
		prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size',
		iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|AttributionRequired|Restrictions|License|Categories|ImageDescription',
	});
	const response = JSON.parse((await read(api + '?' + params, 512000)).toString());
	if (response.error) throw new Error('Commons search unavailable');
	return rank(query, commonsEntries(response.query?.pages ?? []));
}
