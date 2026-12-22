// The commands that start, describe and finish a project: init, brand, brief, storyboard, preview and export.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ffmpeg, HOME_DIR, mix, probe, serve, withStage, type Gl } from '@mgs/engine';
import { Brand, is3d, paletteProblems, parseWith, SpecError, type Format, type Timeline } from '@mgs/spec';
import { render } from './commands.ts';
import { openProject, timelineOf } from './project.ts';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const write = (path: string, text: string) => { mkdirSync(join(path, '..'), { recursive: true }); writeFileSync(path, text); };

// ---------------------------------------------------------------- init
/** A starter project: a brief to fill in, a brand kit, a placeholder logo, and a short video that renders as it is. */
export function init(dir: string, o: { name?: string; dryRun?: boolean } = {}): { dir: string; written: string[]; kept: string[] } {
	const name = o.name ?? 'Acme';
	const files: Record<string, string> = {
		'brief.md': `# Brief: ${name}\n\nWhat ${name} is, who it's for, and the one thing it does better than anything else. The facts a video may use\n(numbers, names, claims), and what it must not say. The tone. Where the video will be posted.\n\n- **Make:** a launch video, 20 to 35 seconds, in 16:9 and 9:16, with music and sound effects, no voiceover.\n- **End with:** the logo and one next step, such as "Try it at ${slug(name)}.example".\n`,
		'brand.json': `${JSON.stringify({ name, logo: 'logo.svg', colours: { primary: '#2440D8', accent: '#9DB0FF', ink: '#0F1115', paper: '#F6F6F4' }, fonts: { display: 'Instrument Sans', body: 'Inter' } }, null, 2)}\n`,
		'logo.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="400" height="400"><rect x="3" y="3" width="34" height="34" rx="9" fill="#2440D8"/><circle cx="20" cy="20" r="8" fill="#F6F6F4"/></svg>\n',
		'video.json': `${JSON.stringify({
			spec: 1, title: `${name} launch`, formats: ['16:9', '9:16'], music: { bpm: 120, mood: 'bright', design: {} },
			shots: [
				{ id: 'hook', type: 'statement', beats: 6, lines: ['The old way', 'is *slow*.'] },
				{ id: 'promise', type: 'statement', beats: 6, backdrop: 'ink', lines: [`${name} makes it`, '*one step.*'] },
				{ id: 'end', type: 'end-card', beats: 8, cta: `Try it at ${slug(name)}.example`, look: '3d' },
			],
		}, null, 2)}\n`,
	};
	const [written, kept] = [[] as string[], [] as string[]];
	for (const [file, text] of Object.entries(files)) {
		if (existsSync(join(dir, file))) { kept.push(file); continue; }
		if (!o.dryRun) write(join(dir, file), text);
		written.push(file);
	}
	return { dir, written, kept };
}

// ---------------------------------------------------------------- brand
const luminance = (hex: string) => {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrastOf = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

/** The brand kit, checked: is it valid, is the logo there, and do the colours stand apart where the shots put them together. */
export function brandReport(dir: string): { brand: Brand; notes: string[] } {
	const brand = parseWith(Brand, JSON.parse(readFileSync(join(dir, 'brand.json'), 'utf8')));
	const { primary, accent, ink, paper } = brand.colours;
	const notes: string[] = [];
	if (!existsSync(join(dir, brand.logo))) notes.push(`the logo file ${brand.logo} is missing`);
	for (const x of paletteProblems(brand.colours, brand.owned)) notes.push(`${x.colour}: ${x.problem}; ${x.fix}`);
	if (!brand.logo.endsWith('.svg')) notes.push('the logo is a picture: a 3D end card prints it on the tile; an SVG logo would be raised in 3D');
	const pairs: [string, string, string, number][] = [['ink text on paper', ink, paper, 7], ['white text on the primary colour', '#FFFFFF', primary, 3], ['the accent on the primary colour (emphasised words on brand backdrops, whose light corner needs headroom)', accent, primary, 3.5], ['the primary colour on paper', primary, paper, 3]];
	for (const [what, a, b, need] of pairs) {
		const c = contrastOf(a, b);
		if (c < need) notes.push(`${what}: contrast ${c.toFixed(1)}:1, under ${need}:1, so the shots will fall back to another colour`);
	}
	return { brand, notes };
}

// ---------------------------------------------------------------- storyboard
/** The moment that shows a shot best: once its type and pictures have landed. */
const keyMoment = (s: Timeline['shots'][number]) => s.start + (s.end - s.start) * (s.type === 'end-card' ? 0.85 : s.type === 'device' ? 0.6 : 0.7);

/**
 * One real frame per shot, and all of them on one sheet: what to approve before rendering. With `strip`, several frames across
 * each shot, a row a shot, to see its motion; with `shots`, only those shots are drawn again (the others keep their frames).
 */
export async function storyboard(path: string, o: { format?: Format; out?: string; gl?: Gl; strip?: number; shots?: string[] }) {
	const p = await openProject(path);
	const tl = await timelineOf(p, o.format ?? p.video.formats[0]);
	const unknown = (o.shots ?? []).filter((id) => !tl.shots.some((s) => s.id === id));
	if (unknown.length) throw new SpecError([{ path: 'shots', problem: `no shot called ${unknown.join(', ')}`, fix: `the shots are: ${tl.shots.map((s) => s.id).join(', ')}` }]);
	const dir = o.out ? resolve(o.out) : join(p.dir, 'storyboard');
	mkdirSync(dir, { recursive: true });
	const name = (i: number, id: string) => `${String(i + 1).padStart(2, '0')}-${id}`;
	const wanted = (id: string) => !o.shots?.length || o.shots.includes(id);
	// Frames of an earlier order would be read as this one's: all go when every shot is drawn, only the redrawn ones otherwise.
	for (const f of readdirSync(dir)) {
		const m = /^\d{2}-(.+?)(-strip)?\.jpg$/.exec(f);
		if (m && (!o.shots?.length || o.shots.includes(m[1]))) rmSync(join(dir, f), { force: true });
	}
	const n = o.strip ?? 1;
	// Across a shot: just after it lands to just before it hands over, avoiding the transitions at either end.
	const momentsOf = (s: Timeline['shots'][number]) => n === 1 ? [keyMoment(s)] : Array.from({ length: n }, (_, k) => s.start + (s.end - s.start) * (0.1 + (0.8 * k) / (n - 1)));
	const shots: { index: number; id: string; type: string; look: '2d' | '3d' | 'code'; at: number; picture: string; strip?: { at: number[]; picture: string } }[] = [];
	await withStage(tl, p.assets, o.gl ?? 'gpu', async (s) => {
		for (const [i, shot] of tl.shots.entries()) {
			const picture = join(dir, `${name(i, shot.id)}.jpg`);
			const look = shot.type === 'custom' ? 'code' : is3d(shot) ? '3d' : '2d';
			if (!wanted(shot.id)) { if (existsSync(picture)) shots.push({ index: i + 1, id: shot.id, type: shot.type, look, at: keyMoment(shot), picture }); continue; }
			const at = momentsOf(shot).map((t) => Math.round(t * tl.fps) / tl.fps);
			const frames: Buffer[] = [];
			for (const t of at) { await s.seek(t); frames.push(await s.shoot()); }
			const main = n === 1 ? 0 : Math.round((n - 1) * 0.75); // the settled frame stands for the shot
			writeFileSync(picture, frames[main]);
			let strip: { at: number[]; picture: string } | undefined;
			if (n > 1) {
				strip = { at, picture: join(dir, `${name(i, shot.id)}-strip.jpg`) };
				await ffmpeg(['-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${tl.frame.w > tl.frame.h ? 480 : 270}:-2,tile=${n}x1:padding=6:color=gray`, '-frames:v', '1', '-q:v', '3', strip.picture], frames);
			}
			shots.push({ index: i + 1, id: shot.id, type: shot.type, look, at: at[main], picture, strip });
		}
	});
	const sheet = join(dir, 'storyboard.jpg');
	const strips = shots.filter((x) => x.strip);
	if (n > 1 && strips.length) {
		// One row a shot, entrance to exit, left to right.
		await ffmpeg(['-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=1800:-2,tile=1x${strips.length}:padding=8:color=gray`, '-frames:v', '1', '-q:v', '3', sheet], strips.map((x) => readFileSync(x.strip!.picture)));
	} else {
		const columns = Math.min(tl.frame.w > tl.frame.h ? 4 : 6, shots.length);
		const width = Math.round(1800 / columns / 2) * 2;
		await ffmpeg(['-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${width}:-2,tile=${columns}x${Math.ceil(shots.length / columns)}:padding=8:color=gray`, '-frames:v', '1', '-q:v', '3', sheet], shots.map((x) => readFileSync(x.picture)));
	}
	return { format: tl.frame.format, sheet, shots };
}

// ---------------------------------------------------------------- preview
/** A player page on a local port: the film plays live, with its sound, as it would render. Space plays and pauses. */
export async function preview(path: string, o: { format?: Format; port?: number }) {
	const p = await openProject(path);
	const tl = await timelineOf(p, o.format ?? p.video.formats[0]);
	const audio = await mix(tl, p.video.music, p.sounds, p.track);
	const { w, h } = tl.frame;
	const seconds = tl.frames / tl.fps;
	const html = `<style>html,body{margin:0;background:#101014;overflow:hidden;font:14px system-ui;color:#ccc}#stage{position:absolute;width:${w}px;height:${h}px;overflow:hidden;transform-origin:0 0}#bar{position:fixed;left:0;right:0;bottom:0;height:36px;display:flex;gap:12px;align-items:center;padding:0 14px;background:#000c}#bar input{flex:1}</style>
<div id="bar"><button id="play">Play</button><input id="seek" type="range" min="0" max="${seconds}" step="0.01" value="0"><span id="time">0.00 s</span></div><audio id="audio" src="/audio.wav" preload="auto"></audio>
<script>
const stage = document.getElementById('stage'), audio = document.getElementById('audio'), seek = document.getElementById('seek'), time = document.getElementById('time'), play = document.getElementById('play');
const fit = () => { const k = Math.min(innerWidth / ${w}, (innerHeight - 36) / ${h}); stage.style.transform = 'scale(' + k + ')'; stage.style.left = (innerWidth - ${w} * k) / 2 + 'px'; stage.style.top = (innerHeight - 36 - ${h} * k) / 2 + 'px'; };
addEventListener('resize', fit); fit();
const toggle = () => { if (audio.paused) audio.play(); else audio.pause(); };
play.onclick = toggle; addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); toggle(); } });
seek.oninput = () => { audio.currentTime = Number(seek.value); };
audio.onplay = () => { play.textContent = 'Pause'; }; audio.onpause = () => { play.textContent = 'Play'; };
let drawn = -1;
(async () => { await mgsReady; for (;;) { const t = audio.currentTime; if (t !== drawn) { drawn = t; await mgsSeek(Math.min(t, ${seconds - 1 / tl.fps})); seek.value = t; time.textContent = t.toFixed(2) + ' s'; } await new Promise(requestAnimationFrame); } })();
</script>`;
	const server = await serve(tl, p.assets, { html, files: { '/audio.wav': audio.path }, port: o.port ?? 5101 });
	return { url: server.url, format: tl.frame.format, seconds, close: server.close };
}

// ---------------------------------------------------------------- export
interface Preset { what: string; format: Format; size?: [number, number]; audio: boolean; limits?: [min: number, max: number]; webm?: boolean; thumbnail?: [number, number] }
/** Where a video goes, and what that place asks for. Sizes and limits as the platforms publish them. */
export const PRESETS: Record<string, Preset> = {
	youtube: { what: 'YouTube, 1080p', format: '16:9', audio: true },
	x: { what: 'X (Twitter) posts, up to 2 min 20 s', format: '16:9', audio: true, limits: [0.5, 140] },
	linkedin: { what: 'LinkedIn posts, up to 10 min', format: '16:9', audio: true, limits: [3, 600] },
	reels: { what: 'Instagram Reels, TikTok and YouTube Shorts: vertical, up to 90 s (Shorts up to 60 s)', format: '9:16', audio: true, limits: [3, 90] },
	'product-hunt': { what: 'Product Hunt: the video, and a gallery picture 1270x760', format: '16:9', audio: true, thumbnail: [1270, 760] },
	'app-store': { what: 'App Store app previews: 886x1920 portrait, 15 to 30 s', format: '9:16', size: [886, 1920], audio: true, limits: [15, 30] },
	'hero-loop': { what: 'a landing page hero: silent, looping, as MP4 and WebM', format: '16:9', audio: false, webm: true },
};

/** Renders (reusing what's cached) and makes the files a platform wants. */
export async function exportFor(path: string, preset: string, o: { out?: string; gl?: Gl; force?: boolean } = {}) {
	const pr = PRESETS[preset];
	const p = await openProject(path);
	if (!p.video.formats.includes(pr.format)) throw new SpecError([{ path: 'video.json: formats', problem: `${preset} needs the ${pr.format} format`, fix: `add "${pr.format}" to formats` }]);
	const seconds = (await timelineOf(p, pr.format)).frames / p.video.fps;
	const notes: string[] = [];
	if (pr.limits && (seconds < pr.limits[0] || seconds > pr.limits[1])) {
		const say = `${pr.what}: the video is ${seconds.toFixed(1)} s, outside ${pr.limits[0]}-${pr.limits[1]} s`;
		if (!o.force) throw new SpecError([{ path: 'video.json: shots', problem: say, fix: 'change the beats, or use --force' }]);
		notes.push(say);
	}
	if (preset === 'reels' && seconds > 60) notes.push('over 60 s: too long for YouTube Shorts');
	const r = await render(path, { formats: [pr.format], gl: o.gl, force: o.force });
	const video = r.videos[0];
	if (!video) return { preset, files: [] as string[], findings: r.findings, notes };
	const dir = o.out ? resolve(o.out) : join(HOME_DIR, 'exports', slug(p.video.title));
	mkdirSync(dir, { recursive: true });
	const base = join(dir, `${slug(p.video.title)}-${preset}`);
	const files: string[] = [];
	const scale = pr.size ? ['-vf', `scale=${pr.size[0]}:${pr.size[1]}:flags=lanczos,setsar=1`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p'] : ['-c:v', 'copy'];
	await ffmpeg(['-y', '-i', video.out, ...scale, ...(pr.audio ? ['-c:a', pr.size ? 'aac' : 'copy', ...(pr.size ? ['-b:a', '256k'] : [])] : ['-an']), '-movflags', '+faststart', `${base}.mp4`]);
	files.push(`${base}.mp4`);
	if (pr.webm) { await ffmpeg(['-y', '-i', video.out, '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '34', '-row-mt', '1', `${base}.webm`]); files.push(`${base}.webm`); }
	if (pr.thumbnail) {
		const [tw, th] = pr.thumbnail;
		await ffmpeg(['-y', '-ss', String(seconds * 0.45), '-i', video.out, '-frames:v', '1', '-vf', `scale=${tw}:${th}:force_original_aspect_ratio=increase,crop=${tw}:${th}`, '-q:v', '2', `${base}-gallery.jpg`]);
		files.push(`${base}-gallery.jpg`);
	}
	const size = probe(`${base}.mp4`).format;
	return { preset, what: pr.what, files, seconds: Number(size.duration), findings: r.findings, notes };
}
