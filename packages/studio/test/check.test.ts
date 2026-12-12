import assert from 'node:assert/strict';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { tempDir, withStage, type Stage } from '@mgs/engine';
import { Format } from '@mgs/spec';
import { checkProject, openProject, timelineOf } from '../src/index.ts';

const EXAMPLE = join(import.meta.dirname, '../../../examples/tallyport');

async function rules(shots: object[]): Promise<string[]> {
	const tmp = tempDir();
	try {
		const dir = join(tmp.dir, 'p');
		mkdirSync(dir);
		for (const f of ['brand.json', 'logo.svg', 'screens.json', 'ui']) cpSync(join(EXAMPLE, f), join(dir, f), { recursive: true });
		writeFileSync(join(dir, 'video.json'), JSON.stringify({ spec: 1, title: 'T', shots }));
		return (await checkProject(dir)).map((f) => `${f.level}:${f.rule}:${f.shot ?? ''}`);
	} finally {
		tmp.clean();
	}
}
const end = { id: 'end', type: 'end-card', beats: 8, cta: 'Try it' };

test('the example has no errors in any format', async () => {
	assert.deepEqual((await checkProject(EXAMPLE, Format.options)).filter((f) => f.level === 'error'), []);
});

test('the logo stays where it lands when the name appears beside it', async () => {
	const p = await openProject(EXAMPLE);
	const tl = timelineOf(p, '16:9');
	const end = tl.shots.at(-1) as { start: number; logoAt: number; nameAt: number };
	const centre = (stage: Stage) => stage.page.evaluate((key) => { const r = document.querySelector(`img[src*="${key}"]`)!.getBoundingClientRect(); return r.x + r.width / 2; }, p.brand.logo);
	await withStage(tl, p.assets, 'software', async (stage) => {
		await stage.seek(end.start + end.nameAt - 1 / 30);
		const before = await centre(stage);
		await stage.seek(end.start + end.nameAt + 0.5);
		assert.ok(Math.abs((await centre(stage)) - before) < 6, 'the logo moved sideways');
	});
});

test('copy that nobody can finish reading is an error', async () => {
	assert.ok((await rules([{ id: 'a', type: 'statement', beats: 2, lines: ['Close your books before', 'anyone asks about them'] }, end])).includes('error:reading-time:a'));
});

test('a video needs the product and an ending, and reveals belong on downbeats', async () => {
	const got = await rules([{ id: 'a', type: 'statement', beats: 5, lines: ['Hello there'] }, { id: 'm', type: 'metric', beats: 8, value: 5, label: 'good things' }]);
	assert.ok(got.includes('warning:downbeat:m'));
	assert.ok(got.includes('warning:ending:m'));
	assert.ok(got.includes('warning:product-shown:'));
});

test('zooming into a region whose text stays tiny gets a warning', async () => {
	assert.ok((await rules([{ id: 'u', type: 'ui', beats: 12, screen: 'closed', actions: [{ zoom: 'invoices' }] }, end])).includes('warning:ui-text-size:u'));
});

test('measuring motion survives a screen change, when pictures come and go between neighbouring moments', async () => {
	const p = await openProject(EXAMPLE);
	const tl = timelineOf(p, '16:9');
	const ui = tl.shots.find((s) => s.type === 'ui')!;
	const swap = ui.start + (ui as { screens: { at: number }[] }).screens[1].at;
	await withStage(tl, p.assets, 'software', async (stage) => { for (let t = swap - 0.1; t < swap + 1; t += 1 / 30) await stage.measure(Math.round(t * 30) / 30); });
});
