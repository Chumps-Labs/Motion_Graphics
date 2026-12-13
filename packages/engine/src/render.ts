// timeline -> MP4. Video is drawn in fixed chunks of one second, each on a freshly loaded page and encoded to its own file.
// That makes the output independent of the worker count, and an edit re-renders only the chunks it touches.
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { cpus, freemem } from 'node:os';
import { dirname, join } from 'node:path';
import type { Timeline } from '@mgs/spec';
import { CACHE, FFMPEG, ffmpeg, h264Args, sha, tempDir } from './env.ts';
import { AAC } from './sound/mix.ts';
import { bundle, launch, quit, serve, Stage, type Assets, type Gl } from './stage.ts';

export interface RenderOptions {
	timeline: Timeline;
	assets: Assets;
	out: string;
	/** 48 kHz stereo WAV */
	audio?: string;
	/** 'lossless' is for comparing renders: the encoder would turn a one-level difference into visible noise. */
	quality?: 'draft' | 'final' | 'lossless';
	gl?: Gl;
	workers?: number;
	cache?: boolean;
	onProgress?: (done: number, total: number) => void;
}
export interface RenderResult { out: string; frames: number; seconds: number; chunks: number; cached: number; blurred: number }

const SHUTTER = 0.5; // 180 degrees
/** Sub-frames per frame, as [a, b] with a * b samples, averaged in two steps. */
const STEPS: [number, number][] = [[2, 2], [3, 2], [4, 2], [4, 3], [4, 4], [5, 4], [6, 4], [8, 4]];
/** Enough samples that a moving edge never shows steps (about one per 4 px), or none for slow frames. */
const samplesFor = (pxPerFrame: number): [number, number] | null => {
	const smear = pxPerFrame * SHUTTER;
	return smear < 6 ? null : (STEPS.find(([a, b]) => a * b >= smear / 4) ?? STEPS[STEPS.length - 1]);
};

/** Chrome's JPEGs are full-range BT.601. Convert, don't just tag, or brand colours shift. */
const TO_BT709 = 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p';

/**
 * Averages sub-frames for one worker. Starting FFmpeg for every blurred frame would cost more than the averaging, so one
 * process per sample count stays open. Pictures go in and out as multipart JPEG, whose headers say how long each one is:
 * FFmpeg never has to wait for the next picture to know that this one is complete.
 */
class Averager {
	private lanes = new Map<string, { p: ChildProcess; buf: Buffer; err: string; take: ((b: Buffer) => void) | null; fail: ((e: Error) => void) | null }>();

	private lane([a, b]: [number, number]) {
		const key = `${a}x${b}`;
		const open = this.lanes.get(key);
		if (open) return open;
		// tmix redoes its whole sum for every input, so two short passes cost far less than one long one.
		const last = (n: number) => `tmix=frames=${n},select=eq(mod(n\\,${n})\\,${n - 1})`;
		const p = spawn(FFMPEG, ['-hide_banner', '-v', 'error', '-threads', '1', '-f', 'mpjpeg', '-i', '-', '-vf', `${last(a)},${last(b)}`, '-fps_mode', 'passthrough', '-threads', '1', '-c:v', 'mjpeg', '-q:v', '1', '-flush_packets', '1', '-f', 'mpjpeg', '-'], { windowsHide: true });
		const lane = { p, buf: Buffer.alloc(0), err: '', take: null as ((b: Buffer) => void) | null, fail: null as ((e: Error) => void) | null };
		p.stderr.on('data', (d) => { lane.err += d; });
		p.stdin.on('error', () => {});
		p.on('close', () => lane.fail?.(new Error(`Motion blur failed: ${lane.err.slice(-500) || 'FFmpeg stopped'}`)));
		p.stdout.on('data', (d: Buffer) => {
			lane.buf = Buffer.concat([lane.buf, d]);
			const head = lane.buf.indexOf('\r\n\r\n');
			const size = head < 0 ? 0 : Number(/content-length: *(\d+)/i.exec(lane.buf.toString('latin1', 0, head))?.[1]);
			if (!size || lane.buf.length < head + 4 + size) return;
			const picture = lane.buf.subarray(head + 4, head + 4 + size);
			lane.buf = lane.buf.subarray(head + 4 + size);
			lane.take?.(picture);
		});
		this.lanes.set(key, lane);
		return lane;
	}

	/** Send sub-frames as they are made; the last one completes the picture. */
	start(steps: [number, number]): { push: (jpeg: Buffer) => void; result: Promise<Buffer> } {
		const lane = this.lane(steps);
		const result = new Promise<Buffer>((take, fail) => { lane.take = take; lane.fail = fail; });
		return {
			result,
			push: (jpeg) => { lane.p.stdin!.write(`--ffmpeg\r\nContent-type: image/jpeg\r\nContent-length: ${jpeg.length}\r\n\r\n`); lane.p.stdin!.write(jpeg); lane.p.stdin!.write('\r\n'); },
		};
	}

	close() {
		for (const l of this.lanes.values()) { l.fail = null; l.p.stdin!.end(); l.p.kill(); }
	}
}

export async function render(o: RenderOptions): Promise<RenderResult> {
	const t0 = performance.now();
	const { timeline: tl } = o;
	const { w, h } = tl.frame;
	const draft = o.quality === 'draft';
	const { hash } = await bundle();
	const size = tl.fps;
	const total = Math.ceil(tl.frames / size);
	const enc = { width: w, height: h, fps: tl.fps, crf: draft ? 23 : o.quality === 'lossless' ? 0 : 16, preset: draft ? 'veryfast' : 'medium' };
	const gl = o.gl ?? 'gpu';
	const store = join(CACHE, 'chunks');
	mkdirSync(store, { recursive: true });
	mkdirSync(dirname(o.out), { recursive: true });

	// A chunk depends on the code, the look, and only the shots on screen during it. Screens and recordings have
	// content-hashed names, so a new capture changes the key by itself.
	const keyOf = (i: number) => {
		const [a, b] = [(i * size) / tl.fps, ((i + 1) * size) / tl.fps];
		const shots = tl.shots.filter((s) => s.start < b && s.until > a);
		const { shots: _s, cues: _c, code: _k, frames, ...look } = tl; // a custom shot carries the hash of its own scene
		return sha(hash, gl, JSON.stringify({ look, shots, enc, i, n: Math.min(size, frames - i * size) }));
	};
	const chunks = Array.from({ length: total }, (_, i) => join(store, `${keyOf(i)}.mp4`));
	const todo = chunks.map((_, i) => i).filter((i) => o.cache === false || !existsSync(chunks[i]));
	const cached = total - todo.length;
	let done = cached;
	let blurred = 0;
	o.onProgress?.(done, total);

	const tmp = tempDir();
	const server = await serve(tl, o.assets);
	try {
		const roomFor = Math.max(1, Math.floor(freemem() / 1.2e9));
		const workers = Math.min(o.workers ?? Math.min(6, Math.max(1, Math.floor(cpus().length / 2.5)), roomFor), todo.length);
		let next = 0;
		await Promise.all(Array.from({ length: workers }, async (_, n) => {
			const browser = await launch(gl, join(tmp.dir, `chrome-${n}`));
			const averager = new Averager();
			try {
				let stage: Stage | undefined;
				while (next < todo.length) {
					const i = todo[next++];
					if (stage) await stage.reset();
					else stage = await Stage.open(browser, server.url, w, h);
					const s = stage;
					const frames = async function* () {
						for (let f = i * size; f < Math.min(tl.frames, (i + 1) * size); f++) {
							const steps = samplesFor(draft ? (await s.seek(f / tl.fps), 0) : await s.measure(f / tl.fps));
							if (!steps) {
								yield await s.shoot();
								continue;
							}
							const k = steps[0] * steps[1];
							blurred++;
							const mix = averager.start(steps);
							for (let j = 0; j < k; j++) {
								// Never blur across a hard edge in time: stay inside the video.
								await s.seek(Math.max(0, (f + ((j + 0.5) / k - 0.5) * SHUTTER) / tl.fps), true);
								mix.push(await s.shoot());
							}
							yield await mix.result;
						}
					};
					const part = join(tmp.dir, `${i}.mp4`);
					await ffmpeg(['-f', 'image2pipe', '-framerate', String(tl.fps), '-c:v', 'mjpeg', '-i', '-', '-vf', TO_BT709, '-r', String(tl.fps), ...h264Args(enc), '-an', part], frames());
					renameSync(part, chunks[i]);
					o.onProgress?.(++done, total);
				}
			} finally {
				averager.close();
				await quit(browser);
			}
		}));
		const list = join(tmp.dir, 'list.txt');
		writeFileSync(list, chunks.map((c) => `file '${c.replace(/\\/g, '/')}'`).join('\n'));
		const audio = o.audio ? ['-i', o.audio, '-map', '0:v', '-map', '1:a', ...AAC] : [];
		await ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, ...audio, '-c:v', 'copy', '-t', String(tl.frames / tl.fps), '-movflags', '+faststart', o.out]);
	} finally {
		server.close();
		await tmp.clean();
	}
	return { out: o.out, frames: tl.frames, seconds: Math.round((performance.now() - t0) / 100) / 10, chunks: total, cached, blurred };
}

/** Calls `use` with a stage for this timeline, then cleans everything up. For stills and checks. */
export async function withStage<T>(tl: Timeline, assets: Assets, gl: Gl, use: (s: Stage) => Promise<T>): Promise<T> {
	const tmp = tempDir();
	const server = await serve(tl, assets);
	const browser = await launch(gl, join(tmp.dir, 'chrome'));
	try {
		return await use(await Stage.open(browser, server.url, tl.frame.w, tl.frame.h));
	} finally {
		await quit(browser);
		server.close();
		await tmp.clean();
	}
}
