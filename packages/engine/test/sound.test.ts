import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { compile, type CueKind } from '@mgs/spec';
import { compose, effect, mix, random, SR } from './audio.ts';
import { brandIn, video } from './helpers.ts';
import { tempDir } from '../src/index.ts';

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
