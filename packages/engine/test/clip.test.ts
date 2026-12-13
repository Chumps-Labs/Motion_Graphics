// The main risk of an own engine: is an embedded recording frame-exact? Every source frame carries its number as a
// 10-bit barcode. We render the recording inside a shot and read the numbers back from the finished MP4.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import test from 'node:test';
import { compile } from '@mgs/spec';
import { ffmpeg, prepareClip, render, tempDir } from '../src/index.ts';
import { brandIn, rawFrames, video } from './helpers.ts';

const W = 640;
const H = 400;
const BITS = 10;

function barcode(n: number): Buffer {
	const b = Buffer.alloc(W * H);
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) b[y * W + x] = (n >> Math.floor((x * BITS) / W)) & 1 ? 235 : 20;
	return b;
}
async function record(path: string, count: number, fps: number) {
	await ffmpeg(['-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${W}x${H}`, '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', path], (function* () { for (let i = 0; i < count; i++) yield barcode(i); })());
}

const cases = [
	{ name: '30 fps', fps: 30, from: 0, sourceTime: (n: number) => n / 30 },
	{ name: '60 fps, starting at 0.5 s', fps: 60, from: 0.5, sourceTime: (n: number) => n / 60 },
	{ name: 'variable frame rate', fps: 0, from: 0, sourceTime: (n: number) => vfr[n] },
];
// Gaps of 1/60, 3/60, 2/60 and 1/60 s in turn, like a recorder that skips unchanged frames.
const vfr = Array.from({ length: 120 }, (_, n) => (Math.floor(n / 4) * 7 + [0, 1, 4, 6][n % 4]) / 60);
const VFR_PTS = "settb=1/60000,setpts='1000*(7*floor(N/4)+eq(mod(N,4),1)+4*eq(mod(N,4),2)+6*eq(mod(N,4),3))'";

for (const c of cases) {
	test(`an embedded recording is frame-exact: ${c.name}`, async () => {
		const tmp = tempDir();
		try {
			const src = join(tmp.dir, 'rec.mp4');
			if (c.fps) await record(src, 180, c.fps);
			else {
				// Same pictures, with each frame's own timestamp.
				const cfr = join(tmp.dir, 'cfr.mp4');
				await record(cfr, vfr.length, 60);
				await ffmpeg(['-i', cfr, '-vf', VFR_PTS, '-fps_mode', 'passthrough', '-enc_time_base', '1/60000', '-c:v', 'libx264', '-crf', '12', src]);
			}
			const v = video({ shots: [{ id: 'rec', type: 'clip', beats: 4, src: 'rec.mp4', from: c.from }] });
			const { brand, assets } = brandIn(tmp.dir);
			const { clip, dir } = await prepareClip(src, c.from, 75, 30);
			const tl = compile(v, '16:9', { brand, screens: {}, clips: { rec: clip } });
			const out = join(tmp.dir, 'out.mp4');
			await render({ timeline: tl, assets: { ...assets, [clip.key]: dir }, out, gl: 'software', workers: 3, cache: false });
			const shot = tl.shots[0];
			assert.equal(shot.type, 'clip');
			const win = (shot as { window: { x: number; y: number; w: number; h: number } }).window;
			const frames = await rawFrames(out, 1920, 1080);
			assert.equal(frames.length, 60);
			// The window arrives during the first second; read the second half, where it stands still.
			for (let f = 32; f < 60; f++) {
				let got = 0;
				for (let b = 0; b < BITS; b++) {
					const x = Math.round(win.x + ((b + 0.5) / BITS) * win.w);
					if (frames[f][540 * 1920 + x] > 128) got |= 1 << b;
				}
				const want = c.from + f / 30;
				const times = Array.from({ length: c.fps ? 180 : vfr.length }, (_, n) => c.sourceTime(n));
				const shown = times[got];
				const next = times[got + 1] ?? Infinity;
				// The picture on screen must be the one the recording shows at that moment, to within half an output frame.
				assert.ok(shown <= want + 1 / 60 + 1e-6 && next >= want - 1 / 60 - 1e-6, `frame ${f}: shows source frame ${got} (${shown?.toFixed(4)} s), wanted ${want.toFixed(4)} s`);
			}
		} finally {
			await tmp.clean();
		}
	});
}
