import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { compile, Sounds, type Spot, type Told } from '@mgs/spec';
import { brandIn, video } from './helpers.ts';
import { tempDir, ffmpeg } from '../src/env.ts';
import { silence, readWav, SR, writeWav, peakOf } from '../src/sound/dsp.ts';
import { ACTIONS, dub, spot } from '../src/sound/production.ts';
import { mix } from '../src/sound/mix.ts';

function film(events: Spot[], marks: Told['music'] = {}, cues: Told['cues'] = [], score = 'foley') {
	const tmp = tempDir();
	try {
		const v = video({ music: { bpm: 120, score }, shots: [
			{ type: 'custom', scene: 'product', id: 'demo', beats: 4, shows: 'A product moves.', style: { foley: events } },
		] });
		const tl = compile(v, '16:9', { brand: brandIn(tmp.dir).brand, screens: {}, told: { demo: { music: marks, cues } } });
		return { tl, music: v.music };
	} finally { void tmp.clean(); }
}
const tick = { at: 0.5, action: 'clock.tick' };

test('recorded cues use the original samples, sync point and speed, without a musical click', async () => {
	const { tl, music } = film([tick], {}, [{ at: 0.1, kind: 'whoosh' }, { at: 1, kind: 'bloom' }]);
	const { cues, events } = spot(tl, music, []);
	assert.equal(cues.length, 0);
	const { file, take } = events[0];
	const input = readWav(file);
	const out = silence(2);
	await dub(out, events, tl, music);
	assert.equal(peakOf({ l: out.l.subarray(0, SR * 0.4), r: out.r.subarray(SR) }), 0);
	for (let i = 0; i < 2500; i++) assert.ok(Math.abs(out.l[SR / 2 + i] - input.l[take!.sync + i] * take!.level) < 1e-6);
});

test('visible contacts keep their order across cuts and clock takes advance independently', () => {
	const { tl, music } = film([tick, { action: 'washer.detent', at: 0.61 }], {}, [
		{ kind: 'click', at: 1.5, recording: { action: 'clock.tick' } },
	]);
	const { events } = spot(tl, music, []);
	assert.deepEqual(events.map(e => e.take?.file), ['clock-tick-1.wav', 'washer-detent-1.wav', 'clock-tick-2.wav']);
	assert.deepEqual(events.map(e => e.cue.t), [0.5, 0.61, 1.5]);
	assert.deepEqual(spot(tl, { ...music, score: 'picture' }, []).cues, []);
	assert.deepEqual(spot(tl, { ...music, score: 'beat' }, []).cues, []);
});

test('a missing mechanism, invalid take and a silent Foley brief cannot produce substitute music', () => {
	for (const events of [[], [{ ...tick, action: 'machine.unavailable' }], [{ ...tick, take: 800 }]]) {
		const { tl, music } = film(events);
		assert.throws(() => spot(tl, music, []), /recording|take/i);
	}
	assert.throws(() => film([{ ...tick, at: 2.1 }]), /outside/);
	assert.throws(() => film([{ ...tick, distance: 1.2 }]));
	const row = { action: 'machine.start', source: 'test', licence: 'own', file: 'a.wav' };
	assert.ok(Sounds.safeParse([row]).success);
	assert.equal(Sounds.safeParse([{ ...row, kind: 'click' }]).success, false);
});

test('looping room tone stays audible across the seam, follows full silence, and stops at duration', async () => {
	const { tl, music } = film([{ at: 0, action: 'room.quiet', duration: 7.25 }], { silence: [[0.7, 1]] });
	const out = silence(8);
	await dub(out, spot(tl, music, []).events, tl, music);
	const range = (a: number, b: number) => out.l.subarray(Math.round(a * SR), Math.round(b * SR));
	assert.ok(range(0.75, 0.92).every(v => v === 0));
	assert.ok(range(6.45, 6.55).some(v => Math.abs(v) > 0.0001));
	assert.ok(range(7.25, 8).every(v => v === 0));
});

test('a project take overrides the library with a sample-accurate contact and works under any score', async () => {
	const tmp = tempDir();
	try {
		const path = join(tmp.dir, 'test.wav');
		const src = silence(0.2);
		src.l[960] = src.r[960] = 0.8;
		writeWav(path, src);
		const custom = [{ action: tick.action, path, syncMs: 20 }];
		for (const score of ['foley', 'picture', 'beat']) {
			const { tl, music } = film([tick], {}, [], score);
			const { events, cues } = spot(tl, music, custom);
			assert.equal(cues.length, 0);
			assert.equal(events[0].file, path);
			const out = silence(2);
			await dub(out, events, tl, music);
			assert.equal(out.l.findIndex(v => Math.abs(v) > 0.4), SR / 2);
			assert.equal(out.l.filter(v => v !== 0).length, 1);
		}
		const { tl, music } = film([], {}, [{ kind: 'tick', at: 0.5 }], 'picture');
		assert.equal(spot(tl, music, [{ kind: 'tick', path }]).events[0].file, path);
	} finally { await tmp.clean(); }
});

test('all library actions decode, survive mastering and produce the exact requested duration', async () => {
	for (const action of ACTIONS) {
		const { tl, music } = film([{ action, at: 0.2 }]);
		const out = silence(2);
		await dub(out, spot(tl, music, []).events, tl, music);
		assert.ok(peakOf(out) > 0.001 && out.l.every(Number.isFinite), action);
	}
	const { tl, music } = film([tick, { ...tick, at: 1.5 }, { at: 0, action: 'room.quiet', duration: 2 }]);
	const m = await mix(tl, music);
	assert.ok(m.peakDb <= -1 && Math.abs(m.lufs + 20) < 1);
	assert.equal((await ffmpeg(['-i', m.path, '-ac', '1', '-f', 'f32le', '-'])).length, 2 * SR * 4);
});
