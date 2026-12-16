import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { tempDir, withStage, type Stage } from '@mgs/engine';
import { Format } from '@mgs/spec';
import { checkProject, fix, openProject, timelineOf } from '../src/index.ts';

const EXAMPLE = join(import.meta.dirname, '../../../examples/tallyport');

async function rules(shots: object[], scenes: Record<string, string> = {}, sounds?: object[]): Promise<string[]> {
	const tmp = tempDir();
	try {
		const dir = join(tmp.dir, 'p');
		mkdirSync(dir);
		for (const f of ['brand.json', 'logo.svg', 'screens.json', 'ui']) cpSync(join(EXAMPLE, f), join(dir, f), { recursive: true });
		mkdirSync(join(dir, 'scenes'));
		if (sounds) { mkdirSync(join(dir, 'sounds')); writeFileSync(join(dir, 'sounds', 'manifest.json'), JSON.stringify(sounds)); }
		for (const [name, code] of Object.entries(scenes)) writeFileSync(join(dir, 'scenes', `${name}.tsx`), code);
		writeFileSync(join(dir, 'video.json'), JSON.stringify({ spec: 1, title: 'T', shots }));
		return (await checkProject(dir)).map((f) => `${f.level}:${f.rule}:${f.shot ?? ''}`);
	} finally {
		await tmp.clean();
	}
}
const end = { id: 'end', type: 'end-card', beats: 8, cta: 'Try it' };

test('the example has no errors in any format', async () => {
	assert.deepEqual((await checkProject(EXAMPLE, Format.options)).filter((f) => f.level === 'error'), []);
});

test('the logo stays where it lands when the name appears beside it', async () => {
	const p = await openProject(EXAMPLE);
	const tl = await timelineOf(p, '16:9');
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
	const tl = await timelineOf(p, '16:9');
	const ui = tl.shots.find((s) => s.type === 'ui')!;
	const swap = ui.start + (ui as { screens: { at: number }[] }).screens[1].at;
	await withStage(tl, p.assets, 'software', async (stage) => { for (let t = swap - 0.1; t < swap + 1; t += 1 / 30) await stage.measure(Math.round(t * 30) / 30); });
});

test('text in a custom scene is measured as a viewer sees it', async () => {
	const draw = (body: string, top = '') => `import { Fill, scene } from 'mgs';\n${top}\nexport default scene({ draw: ({ t, c }) => <Fill color={c.ink}>${body}</Fill> });\n`;
	const text = (words: string, style: string) => `<div style={{ position: 'absolute', left: 200, top: 300, fontSize: 90, color: '#fff', ${style} }}>${words}</div>`;
	const shot = (scene: string) => ({ id: scene, type: 'custom', beats: 4, scene, shows: 'x' });
	const got = await rules(['good', 'rushed', 'covered', 'small', 'memory'].map(shot).concat(end as never), {
		good: draw(text('Short and clear', '')),
		rushed: draw(`{t > 1 && ${text('Nine words that nobody can read in one second', 'fontSize: 56')}}`),
		covered: draw(`${text('Nine words that nobody will see because they are hidden', 'fontSize: 20')}<Fill color="#123456" />`),
		small: draw(text('Too small', 'fontSize: 18')),
		memory: draw(`<div>{(drawn++, '')}</div><div style={{ width: drawn }} />`, 'let drawn = 0;'),
	});
	assert.deepEqual(got.filter((r) => r.startsWith('error') && !r.includes('colour-flood')).sort(), ['error:reading-time:rushed', 'error:repeatable:memory', 'error:text-size:small']);
});

test('a creeping title, a long standstill, an empty first frame and a missing recording get warnings', async () => {
	const scene = (body: string) => `import { Fill, scene, Title } from 'mgs';\nexport default scene({ draw: ({ t, c }) => <Fill color={c.ink}>${body}</Fill> });\n`;
	const title = (extra = '') => `<div style={{ position: 'absolute', inset: 0, ${extra} }}><Title lines="Short title" x={200} y={300} w={1200} h={300} size={150} t={t} at={0.2} color="#fff" /></div>`;
	const got = await rules([{ id: 'creeps', type: 'custom', beats: 6, scene: 'creeps', shows: 'x' }, { id: 'stands', type: 'custom', beats: 10, scene: 'stands', shows: 'x' }, end], {
		creeps: scene(title('transform: `scale(${1 + t * 0.02})`')),
		stands: scene(title()),
	}, [{ kind: 'pop', file: 'gone.wav', source: 'somewhere', licence: 'CC0' }]);
	assert.deepEqual(got.filter((r) => /title-creeps|still-stretch|first-frame|sound-missing/.test(r)).sort(), ['warning:first-frame:creeps', 'warning:sound-missing:', 'warning:still-stretch:stands', 'warning:title-creeps:creeps']);
});

test('the repair loop adds beats where copy is rushed and moves reveals onto the downbeat, and keeps the old file', async () => {
	const tmp = tempDir();
	try {
		const dir = join(tmp.dir, 'p');
		mkdirSync(dir);
		for (const f of ['brand.json', 'logo.svg', 'screens.json', 'ui']) cpSync(join(EXAMPLE, f), join(dir, f), { recursive: true });
		writeFileSync(join(dir, 'video.json'), JSON.stringify({ spec: 1, title: 'T', shots: [{ id: 'a', type: 'statement', beats: 2, lines: ['Close your books before', 'anyone asks about them'] }, { id: 'm', type: 'metric', beats: 8, value: 5, label: 'good things' }, end] }));
		const r = await fix(dir);
		assert.ok(r.rounds.length >= 1 && r.rounds[0].edits.some((e) => e.shot === 'a' && e.op === 'beats'));
		assert.deepEqual(r.left.filter((f) => f.level === 'error' || f.rule === 'downbeat'), []);
		assert.ok(existsSync(join(dir, 'video.before-fix.json')));
		const beats = (JSON.parse(readFileSync(join(dir, 'video.json'), 'utf8')) as { shots: { beats: number }[] }).shots[0].beats;
		assert.equal(beats % 4, 0, `${beats} beats leave the next reveal off the downbeat`);
	} finally {
		await tmp.clean();
	}
});
