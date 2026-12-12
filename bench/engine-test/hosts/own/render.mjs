// The smallest renderer that could work: N headless Chromes seek the page and screenshot it; FFmpeg encodes.
// Frames are rendered in fixed chunks, each on a freshly loaded page: what Chrome drew before a frame can change its
// pixels slightly, so fixed chunks make the output independent of the worker count (and chunks can be cached).
// node hosts/own/render.mjs <out.mp4|dir> [--workers 6] [--chunk 30] [--png] [--blur 1] [--gl angle|swiftshader] [--from 0 --to 300]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = process.env.BENCH_CHROME;
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const out = process.argv[2];
const png = process.argv.includes('--png');
const [workers, blur, from, to] = [Number(arg('workers', 6)), Number(arg('blur', 1)), Number(arg('from', 0)), Number(arg('to', 300))];
const FPS = 30;
const ROOT = `D:/MotionSaaS/tmp/engine-test/${arg('page', 'html')}`;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.wav': 'audio/wav' };

const server = createServer((q, r) => {
	const f = join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
	if (!f.startsWith(join(ROOT)) || !existsSync(f)) return r.writeHead(404).end();
	r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
	createReadStream(f).pipe(r);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const url = `http://127.0.0.1:${server.address().port}/index.html`;

const gl = arg('gl', 'angle') === 'angle' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const open = async () => {
	const b = await puppeteer.launch({ executablePath: CHROME, headless: 'shell', defaultViewport: { width: 1920, height: 1080 }, args: [...gl, '--disable-partial-raster', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none', '--mute-audio'] });
	const p = await b.newPage();
	await p.goto(url, { waitUntil: 'load' });
	await p.evaluate(() => window.__ready);
	const reload = async () => {
		await p.goto(url, { waitUntil: 'load' });
		await p.evaluate(() => window.__ready);
	};
	return { b, reload, cdp: await p.createCDPSession() };
};

const isDir = !/\.\w+$/.test(out);
let ff;
if (isDir) mkdirSync(out, { recursive: true });
else {
	// Chrome's JPEGs are full-range BT.601; its PNGs are RGB. Convert, don't just tag, or brand colours shift.
	const colour = `scale=${png ? '' : 'in_range=pc:in_color_matrix=bt601:'}out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p`;
	const mix = blur > 1 ? `tmix=frames=${blur},select='eq(mod(n\\,${blur})\\,${blur - 1})',setpts=N/(${FPS}*TB),` : '';
	ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS * blur), '-c:v', png ? 'png' : 'mjpeg', '-i', '-', '-stream_loop', '-1', '-i', join(ROOT, 'assets/beat.wav'),
		'-vf', mix + colour, '-r', String(FPS), '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
}

const total = (to - from) * blur;
const done = new Map();
const chunk = Number(arg('chunk', 30)) * blur;
let next = 0;
let written = 0;
let flushing = Promise.resolve();
const flush = () => (flushing = flushing.then(async () => {
	while (done.has(written)) {
		const buf = done.get(written);
		done.delete(written++);
		if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain');
	}
}));

await Promise.all(Array.from({ length: workers }, async () => {
	const { b, cdp, reload } = await open();
	let i = 0;
	let end = 0;
	for (let first = true; ; i++) {
		if (i >= end) {
			if (next >= total) break;
			i = next;
			end = next = Math.min(total, next + chunk);
			if (!first) await reload();
			first = false;
		}
		const f = from + Math.floor(i / blur);
		const sub = blur > 1 ? ((i % blur + 0.5) / blur - 0.5) * 0.5 : 0; // 180 degree shutter, centred
		await cdp.send('Runtime.evaluate', { expression: `__seek(${(f + sub) / FPS})` });
		const { data } = await cdp.send('Page.captureScreenshot', { format: png ? 'png' : 'jpeg', ...(png ? {} : { quality: 95 }), optimizeForSpeed: true });
		const buf = Buffer.from(data, 'base64');
		if (isDir) writeFileSync(join(out, `f${String(f).padStart(4, '0')}.png`), buf);
		else {
			done.set(i, buf);
			void flush();
			while (i - written > workers * chunk * 2) await new Promise((r) => setTimeout(r, 5));
		}
	}
	await b.close();
}));
if (ff) {
	await flush();
	ff.stdin.end();
	await once(ff, 'close');
}
server.close();
