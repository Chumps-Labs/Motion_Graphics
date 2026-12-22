// Where big files live, and finding Chrome and FFmpeg.
import { createHash } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { install, Browser, computeExecutablePath, detectBrowserPlatform } from '@puppeteer/browsers';

/** MGS_HOME, else D:\MotionSaaS on the owner's machine, else ~/.mgs. Holds cache/, tmp/ and renders/. */
export const HOME_DIR = process.env.MGS_HOME ?? (existsSync('D:/MotionSaaS') ? 'D:/MotionSaaS' : join(homedir(), '.mgs'));
export const CACHE = join(HOME_DIR, 'cache', 'mgs');
const TMP = join(HOME_DIR, 'tmp');

export const sha = (...parts: (string | Buffer)[]) => {
	const h = createHash('sha256');
	for (const p of parts) h.update(p).update('\0');
	return h.digest('hex').slice(0, 20);
};
export const fileHash = async (path: string) => sha(await readFile(path));

/** One try at removing a folder; false if something still holds a file in it. */
function removed(dir: string): boolean {
	try {
		rmSync(dir, { recursive: true, force: true });
		return true;
	} catch {
		return false;
	}
}

/**
 * Removes a folder. Windows holds a closed browser's files for up to half a second more, and Node 24's rmSync then fails at once
 * with EPERM, whatever its maxRetries says, so this waits and tries again itself, for up to six seconds.
 */
export async function discard(dir: string): Promise<void> {
	for (let wait = 50; !removed(dir) && wait <= 3200; wait *= 2) await new Promise((r) => setTimeout(r, wait));
}

/** Whether a process is running. A reused id says yes for a stranger, which only keeps a folder a little longer. */
function running(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch (e) {
		return (e as NodeJS.ErrnoException).code === 'EPERM';
	}
}

/**
 * A temp folder for one job, marked with the process that owns it. Killed runs, and folders a busy machine held too long, stay
 * behind; so each new job sweeps folders whose owner has gone, and any over three hours old.
 */
export function tempDir(): { dir: string; clean: () => Promise<void> } {
	mkdirSync(TMP, { recursive: true });
	for (const d of readdirSync(TMP).filter((x) => x.startsWith('mgs-'))) {
		const at = join(TMP, d);
		const age = Date.now() - (statSync(at, { throwIfNoEntry: false })?.mtimeMs ?? Date.now());
		let owner = NaN;
		try { owner = Number(readFileSync(join(at, OWNER), 'utf8')); } catch { /* not marked yet, or its own job is removing it this moment */ }
		if (age > 3 * 36e5 || (owner > 0 && owner !== process.pid && !running(owner))) removed(at);
	}
	const dir = mkdtempSync(join(TMP, 'mgs-'));
	writeFileSync(join(dir, OWNER), String(process.pid));
	return { dir, clean: () => discard(dir) };
}
const OWNER = 'owner.pid';

// The build the Phase 3 renderer test used. Changing it can change pixels, so golden frames must be re-made with it.
const CHROME_BUILD = '158.0.8127.107';

/** Chrome's headless shell: MGS_CHROME, else our own pinned copy, downloaded from Google on first use (about 120 MB). */
export async function chromePath(): Promise<string> {
	if (process.env.MGS_CHROME) return process.env.MGS_CHROME;
	const at = { browser: Browser.CHROMEHEADLESSSHELL, buildId: CHROME_BUILD, cacheDir: join(HOME_DIR, 'cache', 'chrome') };
	const path = computeExecutablePath({ ...at, platform: detectBrowserPlatform()! });
	if (!existsSync(path)) {
		process.stderr.write(`Downloading Chrome headless shell ${CHROME_BUILD} to ${at.cacheDir}\n`);
		await install(at);
	}
	return path;
}

export const FFMPEG = process.env.MGS_FFMPEG ?? 'ffmpeg';
const FFPROBE = process.env.MGS_FFPROBE ?? 'ffprobe';

/** Runs FFmpeg, optionally feeding it buffers, and returns its stdout. */
export async function ffmpeg(args: string[], input?: Iterable<Buffer> | AsyncIterable<Buffer>): Promise<Buffer> {
	const p = spawn(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...args], { windowsHide: true, stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
	const out: Buffer[] = [];
	let err = '';
	p.stdout!.on('data', (d) => out.push(d));
	p.stderr!.on('data', (d) => { err += d; });
	const closed = new Promise<number | null>((res, rej) => { p.on('error', rej); p.on('close', res); });
	if (input) {
		p.stdin!.on('error', () => {}); // a broken pipe means FFmpeg failed; its own message is the useful one
		try {
			for await (const buf of input) if (!p.stdin!.write(buf)) await Promise.race([new Promise((r) => p.stdin!.once('drain', r)), closed]);
			p.stdin!.end();
		} catch (e) {
			p.kill(); // or it would wait for more pictures forever, and keep us alive with it
			throw e;
		}
	}
	const code = await closed;
	if (code !== 0) throw new Error(`FFmpeg failed (${code}): ${err.trim().slice(-1500) || 'no message'}`);
	return Buffer.concat(out);
}

/** FFmpeg's log output, for filters that report there (loudness). */
export function ffmpegLog(args: string[]): string {
	const r = spawnSync(FFMPEG, ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 64e6, windowsHide: true });
	if (r.status !== 0) throw new Error(`FFmpeg failed: ${(r.error?.message ?? r.stderr).trim().slice(-1500)}`);
	return r.stderr;
}

export function probe(path: string): { streams: Record<string, string>[]; format: Record<string, string> } {
	const r = spawnSync(FFPROBE, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', path], { encoding: 'utf8', maxBuffer: 64e6, windowsHide: true });
	if (r.status !== 0) throw new Error(`Can't read ${path}: ${(r.error?.message ?? r.stderr).trim()}`);
	return JSON.parse(r.stdout);
}

// The encoder ladder comes from Chumps Lab Studio (docs/provenance.md): x264 if this FFmpeg has it (a GPL build, never
// shipped), else encoders that an LGPL build may use.
let encoder: string | undefined;
export function h264Args(opt: { width: number; height: number; fps: number; crf: number; preset: string }): string[] {
	if (!encoder) {
		const list = spawnSync(FFMPEG, ['-hide_banner', '-encoders'], { encoding: 'utf8', windowsHide: true }).stdout ?? '';
		encoder = ['libx264', 'h264_mf', 'libopenh264'].find((e) => list.includes(` ${e} `));
		if (!encoder) throw new Error('This FFmpeg has no H.264 encoder we support (libx264, h264_mf, libopenh264). Install one, or set MGS_FFMPEG.');
	}
	const mbps = Math.max(1, Math.round((opt.crf <= 18 ? 20 : 8) * Math.min(4, Math.sqrt((opt.width * opt.height) / (1920 * 1080))) * Math.sqrt(opt.fps / 30)));
	const quality = encoder === 'libx264' ? ['-preset', opt.preset, '-crf', String(opt.crf)]
		: encoder === 'h264_mf' ? ['-hw_encoding', '0', '-rate_control', 'pc_vbr', '-b:v', `${mbps}M`]
		: ['-rc_mode', 'bitrate', '-b:v', `${mbps}M`];
	return ['-c:v', encoder, ...quality, '-pix_fmt', encoder === 'h264_mf' ? 'nv12' : 'yuv420p',
		'-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '90000'];
}
