// Builds the seekable page into D:/MotionSaaS/tmp/engine-test/html (10 s) and html30 (the scene looped to 30 s).
// HyperFrames and our own capture loop both render these pages.
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
mkdirSync('public', { recursive: true });
for (const font of ['@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2']) cpSync(`node_modules/${font}`, `public/${font.split('/').pop()}`);
for (const [dir, loops] of [['html', 1], ['html30', 3]]) {
	const out = `D:/MotionSaaS/tmp/engine-test/${dir}`;
	mkdirSync(`${out}/assets`, { recursive: true });
	await build({ entryPoints: ['hosts/html/main.tsx'], bundle: true, minify: true, format: 'iife', outfile: `${out}/scene.js`, define: { 'process.env.NODE_ENV': '"production"', LOOPS: String(loops) }, jsx: 'transform' });
	writeFileSync(`${out}/index.html`, readFileSync('hosts/html/index.html', 'utf8').replaceAll('data-duration="10"', `data-duration="${loops * 10}"`));
	cpSync('public', `${out}/assets`, { recursive: true });
}
