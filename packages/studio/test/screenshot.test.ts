import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { ffmpeg, tempDir } from '@mgs/engine';
import { parseWith, Screens } from '@mgs/spec';
import { captureScreens, importScreenshot, screenFromShot, tidyRegions } from '../src/index.ts';

/** A test picture made by FFmpeg, as PNG bytes. */
const picture = (w: number, h: number) => ffmpeg(['-f', 'lavfi', '-i', `testsrc=size=${w}x${h}:rate=1`, '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', '-']);
const box = (name: string, x: number, y: number, w: number, h: number, group?: string) => ({ name, x, y, w, h, ...(group ? { group } : {}) });

test('regions are tidied: containers, overlaps and slivers go, the rest is clamped and named once each', () => {
	const W = 1600, H = 1000;
	// A card holding a button and a title gives way to them.
	assert.deepEqual(tidyRegions([box('card', 100, 100, 400, 300), box('button', 120, 120, 100, 40), box('title', 250, 120, 200, 40)], W, H).map((r) => r.name), ['button', 'title']);
	// A region over most of the picture is no part of it.
	assert.deepEqual(tidyRegions([box('everything', 0, 0, 1500, 900), box('chip', 10, 10, 50, 20)], W, H).map((r) => r.name), ['chip']);
	// Of two that overlap, the first stays.
	assert.deepEqual(tidyRegions([box('a', 0, 0, 100, 100), box('b', 50, 50, 100, 100), box('c', 300, 0, 100, 100)], W, H).map((r) => r.name), ['a', 'c']);
	// Only the part on the picture counts, and a box drawn backwards is the same box.
	assert.deepEqual(tidyRegions([box('edge', -50, 900, 200, 300), box('back', 600, 500, -100, -50)], W, H), [box('edge', 0, 900, 150, 100), box('back', 500, 450, 100, 50)]);
	// Too small, off the picture, or not numbers: dropped.
	assert.deepEqual(tidyRegions([box('thin', 10, 10, 10, 50), box('flat', 10, 100, 50, 5), box('off', 1700, 100, 100, 100), { name: 'junk', x: 'a', y: 0, w: 50, h: 50 } as never, null as never], W, H), []);
	// Names and groups become slugs; a name used twice is numbered, never onto a name already taken.
	const named = tidyRegions([box('New Invoice!', 0, 0, 100, 40, 'Top Bar'), box('button', 200, 0, 100, 40), box('button', 400, 0, 100, 40), box('button-2', 600, 0, 100, 40), box('', 800, 0, 100, 40, '!!!')], W, H);
	assert.deepEqual(named.map((r) => r.name), ['new-invoice', 'button', 'button-2', 'button-2-2', 'region']);
	assert.equal(named[0].group, 'top-bar');
	assert.equal('group' in named[4], false);
});

test('an uploaded screenshot becomes a screen the usual capture photographs, regions and all', async () => {
	const tmp = tempDir();
	try {
		const dir = tmp.dir;
		const up = await importScreenshot(dir, await picture(1600, 1000), 'My Shot.PNG');
		assert.deepEqual(up, { path: 'uploads/my-shot.png', name: 'my-shot', width: 1600, height: 1000 });
		assert.ok(existsSync(join(dir, up.path)));
		await assert.rejects(importScreenshot(dir, Buffer.from('not a picture'), 'x.png'), /not a PNG, JPEG or WebP picture/);
		await assert.rejects(importScreenshot(dir, await picture(400, 250), 'small.png'), /too small/);

		const r = screenFromShot(dir, { name: 'Dashboard', upload: up.path, regions: [box('Revenue Chart', 100, 100, 600, 400), box('new button', 800, 100, 200, 60, 'actions'), box('gone', 2000, 100, 100, 100)] });
		assert.equal(r.screen, 'dashboard');
		assert.deepEqual(r.regions, ['revenue-chart', 'new-button']);
		assert.deepEqual([r.width, r.height], [1600, 1000]);
		assert.match(r.notes.join(), /1 regions were dropped/);
		const screens = parseWith(Screens, JSON.parse(readFileSync(join(dir, 'screens.json'), 'utf8')));
		assert.deepEqual(screens, { dashboard: { html: 'screens/dashboard.html', width: 1600, height: 1000 } });
		const html = readFileSync(join(dir, 'screens', 'dashboard.html'), 'utf8');
		assert.equal((html.match(/class="hole"/g) ?? []).length, 2);
		assert.match(html, /data-region="new-button" data-group="actions"/);

		const { screens: out, assets } = await captureScreens(dir, screens);
		const shot = out.dashboard;
		assert.deepEqual(shot.regions.map((x) => x.name), ['revenue-chart', 'new-button']);
		assert.equal(shot.regions[1].group, 'actions');
		assert.deepEqual(shot.regions[0].rect, { x: 100, y: 100, w: 600, h: 400 });
		assert.deepEqual([shot.width, shot.height], [1600, 1000]);
		assert.ok([shot.base, ...shot.regions.map((x) => x.layer)].every((k) => existsSync(assets[k])));
	} finally {
		await tmp.clean();
	}
});

test('a tall 2x screenshot is cropped to 2560 points, its regions with it; a screen written by hand is not replaced', async () => {
	const tmp = tempDir();
	try {
		const dir = tmp.dir;
		const up = await importScreenshot(dir, await picture(2400, 6000), 'long page.png');
		const r = screenFromShot(dir, { name: 'long', upload: up.path, regions: [box('top', 100, 100, 400, 200), box('cut', 100, 5000, 400, 300), box('below', 100, 5500, 400, 200)] });
		assert.deepEqual([r.width, r.height], [1200, 2560]);
		assert.deepEqual(r.regions, ['top', 'cut']);
		assert.match(r.notes.join(), /taller than a screen/);
		const html = readFileSync(join(dir, r.file), 'utf8');
		assert.match(html, /width:1200px;height:2560px/);
		// In CSS pixels, and the cut region ends where the screen does.
		assert.match(html, /data-region="cut" style="left:50px;top:2500px;width:200px;height:60px;/);
		parseWith(Screens, JSON.parse(readFileSync(join(dir, 'screens.json'), 'utf8')));

		mkdirSync(join(dir, 'screens'), { recursive: true });
		writeFileSync(join(dir, 'screens', 'home.html'), '<!doctype html><div data-region="cta">Go</div>');
		assert.throws(() => screenFromShot(dir, { name: 'Home', upload: up.path, regions: [] }), /written by hand/);
		assert.equal(readFileSync(join(dir, 'screens', 'home.html'), 'utf8'), '<!doctype html><div data-region="cta">Go</div>');
	} finally {
		await tmp.clean();
	}
});
