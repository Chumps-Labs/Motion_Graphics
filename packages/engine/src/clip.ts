// Screen recordings. Seeking a <video> tag isn't frame-exact, so FFmpeg first resamples the recording to the video's frame
// rate and writes one JPEG per frame. The page then shows picture n on frame n. Recordings often have a variable frame
// rate; resampling by timestamp handles that too.
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { ClipInfo } from '@mgs/spec';
import { CACHE, ffmpeg, fileHash, probe, sha } from './env.ts';

export async function prepareClip(path: string, from: number, frames: number, fps: number): Promise<{ clip: ClipInfo; dir: string }> {
	if (!existsSync(path)) throw new Error(`Recording not found: ${path}`);
	const v = probe(path).streams.find((s) => s.codec_type === 'video');
	if (!v) throw new Error(`${path} has no picture`);
	const scale = Math.min(1, 2560 / Number(v.width));
	const [width, height] = [v.width, v.height].map((n) => Math.round((Number(n) * scale) / 2) * 2);
	const key = `clip-${sha(await fileHash(path), `${from}|${frames}|${fps}|${width}|2`)}`;
	const dir = join(CACHE, 'clips', key);
	if (!existsSync(dir)) {
		const part = `${dir}.part`;
		rmSync(part, { recursive: true, force: true });
		mkdirSync(part, { recursive: true });
		// round=near picks the source frame nearest to each output frame's time.
		await ffmpeg(['-ss', String(from), '-i', path, '-an', '-vf', `fps=${fps}:start_time=0:round=near,scale=${width}:${height}:flags=lanczos:out_range=pc:out_color_matrix=bt601`,
			'-frames:v', String(frames), '-q:v', '2', '-start_number', '0', join(part, '%d.jpg')]);
		if (!readdirSync(part).length) throw new Error(`${path} has no pictures after ${from} s`);
		renameSync(part, dir);
	}
	return { clip: { key, width, height, frames: readdirSync(dir).length }, dir };
}
