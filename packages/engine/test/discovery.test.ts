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
import { findSounds, foundSounds, prepareSound } from '../src/sound/discovery.ts';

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

/** Commons answers every search with one sound of that name; the archive is down. */
const wav = readFileSync(join(import.meta.dirname, '../assets/foley/metal-tap-1.wav'));
function web() {
	const calls: string[] = [];
	const read: Read = async link => {
		calls.push(link);
		if (link.startsWith('https://upload.wikimedia.org/')) return wav;
		if (!link.includes('commons.wikimedia.org/w/api.php')) return Buffer.from('unverified');
		const word = new URL(link).searchParams.get('gsrsearch')!.split('intitle:')[1];
		return Buffer.from(JSON.stringify({ query: { pages: [{ ...page({}, `https://upload.wikimedia.org/wikipedia/commons/a/ab/${word}.wav`), title: `File:${word} ${WANTED.find(w => w.startsWith(word))?.split(' ')[1] ?? ''}.wav` }] } }));
	};
	return { calls, read };
}
const WANTED = ['typewriter ding', 'zebra whinny', 'gate squeal', 'cricket chirp', 'marimba plunk', 'harpoon twang', 'accordion wheeze', 'didgeridoo drone'];

test('a render never goes online, and a project sounds the same every time, before and after its sounds are found', async () => {
	const tmp = tempDir();
	const { fetch } = globalThis;
	globalThis.fetch = () => { throw new Error('went online'); };
	try {
		const { tl, music } = make(tmp.dir, [{ at: 0.05, action: 'clock.tick' }, ...WANTED.map((action, i) => ({ at: 0.2 + i * 0.2, action }))]);
		const before = prepareSound(tl, music, []);
		assert.equal(before.unmatched.length, 8);
		assert.ok(before.searches.every(s => s.result === 'missing' && /mgs sounds/.test(s.reason!)));
		// Asked to look, it finds all of them at once, however many there are, and keeps them in the project.
		const { calls, read } = web();
		const cache = join(tmp.dir, 'cache');
		const found = await findSounds([tl], [], tmp.dir, { sources: 'online', read, cache });
		assert.deepEqual(found.map(f => f.result), WANTED.map(() => 'downloaded'));
		assert.equal(found[0].receipt?.originalSHA256, digest(wav));
		const sounds = foundSounds(tmp.dir);
		assert.ok(sounds.length === 8 && sounds.every(s => s.path.includes(join('sounds', 'found'))));
		const [one, two] = [prepareSound(tl, music, sounds), prepareSound(tl, music, sounds)];
		assert.equal(one.unmatched.length, 0);
		assert.equal(one.events.filter(e => e.own?.receipt).length, 8);
		assert.deepEqual(one.events, two.events);
		// Nothing is asked for twice: not by this project, and not by the next one on this computer.
		calls.length = 0;
		assert.ok((await findSounds([tl], sounds, tmp.dir, { sources: 'online', read, cache })).every(f => f.result === 'kept'));
		assert.ok((await findSounds([tl], [], join(tmp.dir, 'other'), { sources: 'offline', read, cache })).every(f => f.result === 'copied'));
		assert.equal(calls.length, 0);
	} finally { globalThis.fetch = fetch; await tmp.clean(); }
});

test('the same sound is looked for once, a damaged one is missing again, and the archive alone is asked unless told more', async () => {
	const tmp = tempDir();
	try {
		const { tl, music } = make(tmp.dir, [cue, { ...cue, at: 1.2 }]);
		const { calls, read } = web();
		const cache = join(tmp.dir, 'cache');
		assert.equal((await findSounds([tl], [], tmp.dir, { read, cache }))[0].result, 'missing');
		assert.ok(calls.length && calls.every(c => c.startsWith('https://pdsounds.tuxfamily.org/')));
		calls.length = 0;
		assert.equal((await findSounds([tl, tl], [], tmp.dir, { sources: 'online', read, cache })).length, 1);
		assert.equal(calls.filter(link => link.startsWith('https://upload.')).length, 1);
		const [sound] = foundSounds(tmp.dir);
		assert.equal(prepareSound(tl, music, [sound]).events.filter(e => e.own?.receipt).length, 2);
		writeFileSync(sound.path, 'corrupt');
		assert.deepEqual(foundSounds(tmp.dir), []);
	} finally { await tmp.clean(); }
});

test('a failed search never substitutes music or an unrelated sample', async () => {
	const tmp = tempDir();
	try {
		const { tl, music } = make(tmp.dir);
		const read: Read = async () => { throw new Error('Source unavailable'); };
		assert.deepEqual(await findSounds([tl], [], tmp.dir, { sources: 'online', read, cache: join(tmp.dir, 'cache') }), [{ description: 'typewriter ding', result: 'missing', reason: 'Source unavailable' }]);
		assert.throws(() => prepareSound(tl, music, foundSounds(tmp.dir)), /No matching recorded actions/);
	} finally { await tmp.clean(); }
});
