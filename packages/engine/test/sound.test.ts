import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import test from 'node:test';
import { compile, type CueKind } from '@mgs/spec';
import { compose, effect, mix, random, SR } from './audio.ts';
import { brandIn, video } from './helpers.ts';
import { AAC, ffmpeg, loudness, tempDir } from '../src/index.ts';
import { envelope, loadRecording } from '../src/sound/recordings.ts';

const timeline = () => {
	const tmp = tempDir();
	try {
		const { brand } = brandIn(tmp.dir);
		const v = video({ shots: [{ id: 'a', type: 'statement', beats: 4, lines: ['Hello'] }, { id: 'm', type: 'metric', beats: 8, value: 9, label: 'things' }, { id: 'e', type: 'end-card', beats: 8, cta: 'Go' }] });
		return { v, tl: compile(v, '16:9', { brand, screens: {} }) };
	} finally {
		tmp.clean();
	}
};

test('every effect is loudest at the moment it declares, so it lands on its cue', () => {
	for (const kind of ['whoosh', 'swish', 'click', 'pop', 'tick', 'riser', 'impact', 'confirm'] as CueKind[]) {
		const { x, peak } = effect(kind, 0, 50, random(3));
		// Loudness over 10 ms windows, as an ear would judge it.
		const win = Math.round(0.01 * SR);
		let [best, at] = [0, 0];
		for (let i = 0; i + win < x.l.length; i += win / 4) {
			let e = 0;
			for (let k = i; k < i + win; k++) e += x.l[k] ** 2 + x.r[k] ** 2;
			if (e > best) [best, at] = [e, (i + win / 2) / SR];
		}
		assert.ok(Math.abs(at - peak) < 0.05, `${kind}: loudest at ${at.toFixed(3)} s, declared ${peak.toFixed(3)} s`);
	}
});

test('the same video always gets the same music, and another seed gets different music', () => {
	const { v, tl } = timeline();
	const print = (seed: number) => createHash('sha256').update(Buffer.from(compose(tl, { ...v.music, seed }).music.l.buffer)).digest('hex');
	assert.equal(print(1), print(1));
	assert.notEqual(print(1), print(2));
});

test('the mix is -14 LUFS with peaks under -1 dBTP', async () => {
	const { v, tl } = timeline();
	const m = await mix(tl, v.music);
	assert.ok(Math.abs(m.lufs + 14) <= 0.6, `${m.lufs} LUFS`);
	assert.ok(m.peakDb <= -1, `${m.peakDb} dBTP`);
});

test('a recording is trimmed, as loud as the effect it replaces, and its hit is found', async () => {
	const tmp = tempDir();
	try {
		// Half a second of silence, then a very quiet click.
		const path = join(tmp.dir, 'click.wav');
		await ffmpeg(['-f', 'lavfi', '-i', "aevalsrc='if(gt(t,0.5),0.01*exp(-(t-0.5)*40)*sin(2*PI*900*t),0)':d=1:s=48000", path]);
		const own = [await loadRecording({ kind: 'pop', path })];
		const mine = effect('pop', 0, 50, random(3), 0, own);
		const ours = effect('pop', 0, 50, random(3));
		assert.ok(mine.peak < 0.03, `the hit is ${mine.peak} s in`);
		const loud = (s: typeof mine) => Math.max(...envelope(s.x));
		assert.ok(Math.abs(loud(mine) / loud(ours) - 1) < 0.1);
	} finally {
		tmp.clean();
	}
});

test('a scene can stop the music for a moment, and sharp peaks stay under the limit once encoded', async () => {
	const tmp = tempDir();
	try {
		const { brand } = brandIn(tmp.dir);
		const v = video({ shots: [{ id: 'a', type: 'custom', beats: 16, scene: 'a', shows: 'x' }] });
		const cues = Array.from({ length: 12 }, (_, i) => ({ kind: 'impact' as const, at: 4 + i * 0.25, gain: 2 }));
		const tl = compile(v, '16:9', { brand, screens: {}, told: { a: { cues, music: { hush: [[2, 4]] } } } });
		const { music } = compose(tl, v.music);
		const level = (from: number, to: number) => { let e = 0; for (let i = Math.round(from * SR); i < to * SR; i++) e += music.l[i] ** 2; return Math.sqrt(e / ((to - from) * SR)); };
		const [before, hush, after] = [level(0, 1.9), level(2.05, 3.95), level(4.1, 6)];
		assert.ok(hush === 0 && before > 0.01 && after > 0.01, `before ${before}, hush ${hush}, after ${after}`);
		const out = join(tmp.dir, 'a.m4a');
		await ffmpeg(['-i', (await mix(tl, v.music)).path, ...AAC, out]);
		const { peakDb } = loudness(out);
		assert.ok(peakDb <= -1, `${peakDb} dBTP after encoding`);
	} finally {
		tmp.clean();
	}
});
