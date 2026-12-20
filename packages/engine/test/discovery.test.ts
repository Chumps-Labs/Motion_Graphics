import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compile, type Spot } from '@mgs/spec';
import { tempDir } from '../src/env.ts';
import { brandIn, video } from './helpers.ts';
import { SR } from '../src/sound/dsp.ts';
import { archiveEntries, commonsEntries, digest, download, queryFor, rank, type Read } from '../src/sound/catalogue.ts';
import { audition, decode } from '../src/sound/audition.ts';
import { prepareSound } from '../src/sound/discovery.ts';

const url = 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Typewriter_ding.wav';
function page(overrides: Record<string, string> = {}, src = url) {
	const fields = {
		Artist: 'Field team', License: 'cc0', LicenseShortName: 'CC0',
		LicenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
		AttributionRequired: 'false', Restrictions: '', ...overrides,
	};
	return { pageid: 12, title: 'File:Typewriter ding.wav', imageinfo: [{
		mime: 'audio/wav', size: 64000, url: src,
		extmetadata: Object.fromEntries(Object.entries(fields).map(([k, value]) => [k, { value }])),
	}] };
}
const cue = { at: 0.4, action: 'typewriter ding' };
const make = (dir: string, rows: Spot[] = [cue], discovery = 'online') => {
	const v = video({ music: { score: 'auto', discovery }, shots: [
		{ type: 'statement', id: 'test', beats: 4, lines: ['Test'], style: { foley: rows } },
	] });
	const tl = compile(v, '16:9', { brand: brandIn(dir).brand, screens: {} });
	return { tl, music: v.music };
};
test('only explicitly verified audio from the source provider is eligible', async () => {
	const src = commonsEntries([page({}, url + '?utm_source=commons.wikimedia.org')]);
	assert.equal(src[0].url, url);
	assert.equal(src[0].licence, 'CC0-1.0');
	const invalid: Record<string, string>[] = [{ License: 'cc-by' }, { LicenseShortName: 'CC BY-SA' }, { AttributionRequired: 'true' },
		{ Restrictions: 'Personality rights' }, { LicenseUrl: 'https://example.org/cc0' }, { Categories: 'Pronunciation' }];
	for (const field of invalid) {
		assert.equal(commonsEntries([page(field)]).length, 0);
	}
	assert.equal(commonsEntries([page({}, url.replace('org/', 'org.invalid/'))]).length, 0);
	assert.throws(() => archiveEntries(Buffer.from('Unknown notice'), ''), /licence/);
	await assert.rejects(download('https://example.org/clip.wav', 1024, AbortSignal.timeout(1000)), /Untrusted/);
	await assert.rejects(decode(Buffer.from('<html>error</html>')), /Unrecognised/);
	assert.equal(rank('rubber squeaks', src).length, 0);
	assert.equal(rank('typewriter ding', src)[0].title, 'Typewriter ding');
	for (const text of ['silent shot', 'logo fades in', 'voice speaking', 'https://site.com', 'other.action'])
		assert.equal(queryFor(text), '');
});

test('transient selection isolates the loud event, continuous selection avoids quiet gaps', () => {
	const x = new Float32Array(3 * SR);
	x[12000] = 0.25;
	x[72000] = 0.93;
	const hit = audition(x, undefined);
	assert.ok(hit.startMs > 1000);
	assert.ok(Math.abs(hit.startMs + hit.syncMs - 1500) <= 5);
	assert.equal(hit.loop, false);
	assert.throws(() => audition(x, 1.5), /continuous/);
	for (let i = SR; i < x.length; i++) x[i] = 0.13 * Math.sin(2 * Math.PI * 320 * i / SR);
	const bed = audition(x, 1.3);
	assert.ok(bed.loop && bed.startMs >= 995 && bed.endMs <= 3000);
	assert.throws(() => audition(new Float32Array(SR).fill(1), 1), /clipping/);
	assert.throws(() => audition(new Float32Array(SR), 1), /Inaudible/);
});

test('search only on misses, deduplicate an action, replay cached audio offline and detect corruption', async () => {
	const tmp = tempDir();
	try {
		const calls: string[] = [];
		const wav = readFileSync(join(import.meta.dirname, '../assets/foley/metal-tap-1.wav'));
		const read: Read = async link => {
			calls.push(link);
			if (link.includes('commons.wikimedia.org/w/api.php')) return Buffer.from(JSON.stringify({ query: { pages: [page()] } }));
			if (link === url) return wav;
			return Buffer.from('unverified');
		};
		const settings = { dir: tmp.dir, read };
		const tick = { at: 0.05, action: 'clock.tick' };
		const original = make(tmp.dir, [tick]);
		await prepareSound(original.tl, original.music, [], false, settings);
		assert.equal(calls.length, 0);
		const { tl, music } = make(tmp.dir, [tick, cue, { ...cue, at: 1.2 }]);
		const first = await prepareSound(tl, music, [], false, settings);
		assert.equal(first.searches[0].result, 'download');
		assert.equal(first.searches[0].receipt?.originalSHA256, digest(wav));
		assert.equal(calls.filter(link => link === url).length, 1);
		const downloaded = first.events.filter(e => e.own?.receipt);
		assert.equal(downloaded.length, 2);
		assert.equal(downloaded[0].file, downloaded[1].file);
		calls.length = 0;
		const offline = await prepareSound(tl, { ...music, discovery: 'offline' }, [], false, settings);
		assert.equal(offline.searches[0].result, 'cache');
		writeFileSync(downloaded[0].file, 'corrupt');
		const broken = await prepareSound(tl, { ...music, discovery: 'offline' }, [], false, settings);
		assert.equal(broken.unmatched.length, 2);
		assert.equal(calls.length, 0);
		const archive = await prepareSound(tl, { ...music, discovery: 'archive' }, [], false, settings);
		assert.equal(archive.unmatched.length, 2);
		assert.ok(calls.every(c => c.startsWith('https://pdsounds.tuxfamily.org/')));
	} finally { await tmp.clean(); }
});

test('a failed search never substitutes music or an unrelated sample', async () => {
	const tmp = tempDir();
	try {
		const { tl, music } = make(tmp.dir);
		await assert.rejects(prepareSound(tl, music, [], false, {
			dir: tmp.dir, read: async () => { throw new Error('Source unavailable'); },
		}), /No matching recorded actions/);
	} finally { await tmp.clean(); }
});
