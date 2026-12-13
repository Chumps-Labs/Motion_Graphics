import assert from 'node:assert/strict';
import { join } from 'node:path';
import test from 'node:test';
import { compile } from '@mgs/spec';
import { ffmpeg, render, tempDir } from '../src/index.ts';
import { brandIn, rawFrames, video } from './helpers.ts';

const spec = (cta = 'Try it') => video({ shots: [{ id: 'a', type: 'statement', beats: 4, lines: ['Same every', '*time*'] }, { id: 'b', type: 'end-card', beats: 4, cta }] });

// Two lossless software renders with motion blur: about 3 minutes on a quiet laptop, over 10 when other apps keep it busy.
test('two software renders match at 60 dB or better, whatever the number of workers', { timeout: 1_200_000 }, async () => {
	const tmp = tempDir();
	try {
		const { brand, assets } = brandIn(tmp.dir);
		const timeline = compile(spec(), '16:9', { brand, screens: {} });
		const files = [1, 3].map((n) => join(tmp.dir, `${n}.mp4`));
		for (const [i, workers] of [1, 3].entries()) await render({ timeline, assets, out: files[i], gl: 'software', quality: 'lossless', workers, cache: false });
		const [a, b] = await Promise.all(files.map((f) => rawFrames(f, 1920, 1080)));
		assert.equal(a.length, timeline.frames);
		let worst = Infinity;
		a.forEach((x, i) => {
			let e = 0;
			for (let k = 0; k < x.length; k++) e += (x[k] - b[i][k]) ** 2;
			worst = Math.min(worst, e ? 10 * Math.log10((255 ** 2 * x.length) / e) : 99);
		});
		assert.ok(worst >= 60, `worst frame: ${worst.toFixed(1)} dB`);

		// The button is a flat brand colour: #FFC62E must survive the encoding.
		const [r, g, bl] = await ffmpeg(['-ss', '3.8', '-i', files[0], '-frames:v', '1', '-vf', 'crop=4:4:868:712,scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
		for (const [got, want] of [[r, 255], [g, 198], [bl, 46]]) assert.ok(Math.abs(got - want) <= 3, `button is ${r},${g},${bl}`);
	} finally {
		await tmp.clean();
	}
});

test('an edit re-renders only the chunks it touches', async () => {
	const tmp = tempDir();
	try {
		const { brand, assets } = brandIn(tmp.dir);
		const cta = `Try ${Math.random().toString(36).slice(2, 7)}`; // not in the cache from an earlier run
		const run = (text: string) => render({ timeline: compile(spec(text), '16:9', { brand, screens: {} }), assets, out: join(tmp.dir, 'x.mp4'), gl: 'software', quality: 'draft' });
		const first = await run(cta);
		assert.ok(first.chunks - first.cached >= 2);
		const second = await run(`${cta}!`);
		assert.equal(second.chunks, 4);
		assert.equal(second.cached, 2, 'the first shot should come from the cache');
	} finally {
		await tmp.clean();
	}
});
