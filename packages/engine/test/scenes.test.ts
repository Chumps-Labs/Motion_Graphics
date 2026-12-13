import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { compile, SpecError, type Told } from '@mgs/spec';
import { buildScenes, tempDir, withStage } from '../src/index.ts';
import { brandIn, video } from './helpers.ts';

const BOX = "import { Fill, scene } from 'mgs';\nexport default scene({ cues: ({ b }) => [{ kind: 'pop', at: b(1) }], draw: ({ t, c }) => <Fill color={c.ink}><div style={{ position: 'absolute', left: t * 600, top: 100, width: 50, height: 50, background: c.accent }} /></Fill> });\n";
async function project<T>(files: Record<string, string>, use: (dir: string) => Promise<T>): Promise<T> {
	const tmp = tempDir();
	try {
		mkdirSync(join(tmp.dir, 'scenes'));
		for (const [name, code] of Object.entries(files)) writeFileSync(join(tmp.dir, 'scenes', name), code);
		return await use(tmp.dir);
	} finally {
		await tmp.clean();
	}
}
const stage = async <T>(dir: string, scene: string, use: Parameters<typeof withStage<T>>[3]) => {
	const { brand, assets } = brandIn(dir);
	const built = await buildScenes(dir, [scene]);
	return withStage(compile(video({ shots: [{ id: 's', type: 'custom', beats: 4, scene, shows: 'x' }] }), '16:9', { brand, screens: {}, scenes: built.scenes }), { ...assets, ...built.assets }, 'software', use);
};

test('a scene runs in the page: it tells its sounds, and its movement is measured without any markers', () => project({ 'box.tsx': BOX }, (dir) => stage(dir, 'box', async (s) => {
	assert.deepEqual((await s.page.evaluate('mgsTell()')) as Record<string, Told>, { s: { cues: [{ kind: 'pop', at: 0.5 }], music: {} } });
	assert.ok(Math.abs((await s.measure(0.5)) - 20) < 0.5, '600 px a second is 20 px a frame');
})));

test('a scene can only import the toolkit and its own project, and the error says where', () => project({ 'bad.tsx': "import { readFileSync } from 'node:fs';\nexport default readFileSync;\n", 'up.tsx': "import x from '../../secret.ts';\nexport default x;\n" }, async (dir) => {
	for (const name of ['bad', 'up']) await assert.rejects(buildScenes(dir, [name]), (e: unknown) => e instanceof SpecError && e.problems[0].path.startsWith(`scenes/${name}.tsx:1:`) && /can't import/.test(e.problems[0].problem));
	await assert.rejects(buildScenes(dir, ['gone']), /not found/);
}));

test('a scene that rolls dice fails with advice', () => project({ 'dice.tsx': BOX.replace('t * 600', 'Math.random() * 600') }, async (dir) => {
	await assert.rejects(stage(dir, 'dice', (s) => s.seek(0.5)), /can't use Math\.random.*rand\(n\)/s);
}));

test('editing one scene changes only its own hash', () => project({ 'a.tsx': BOX, 'b.tsx': BOX.replace('600', '300') }, async (dir) => {
	const before = (await buildScenes(dir, ['a', 'b'])).scenes;
	writeFileSync(join(dir, 'scenes', 'b.tsx'), BOX.replace('600', '200'));
	const after = (await buildScenes(dir, ['a', 'b'])).scenes;
	assert.equal(before.hashes.a, after.hashes.a);
	assert.notEqual(before.hashes.b, after.hashes.b);
	assert.notEqual(before.key, after.key);
}));

// A turning box in 3D, lit from a light of its own: no effects, so software drawing stays quick.
const CUBE = "import { Fill, scene } from 'mgs';\nimport { Three } from 'mgs/3d';\nexport default scene({ draw: ({ t, f }) => <Fill color=\"#eef\"><Three f={f} t={t}><perspectiveCamera position={[0, 0, 5]} /><directionalLight position={[2, 3, 4]} /><mesh rotation={[0.4, t * 2, 0]}><boxGeometry /><meshStandardMaterial color=\"#6B4EFF\" /></mesh></Three></Fill> });\n";

test('a 3D scene draws the same frame whenever it is drawn, and its movement is seen through the canvas', () => project({ 'cube.tsx': CUBE }, (dir) => stage(dir, 'cube', async (s) => {
	await s.seek(0.5);
	const first = await s.shoot('png');
	await s.seek(1.5);
	const other = await s.shoot('png');
	await s.seek(0.5);
	assert.ok(first.equals(await s.shoot('png')), 'the same time, the same picture');
	assert.ok(!first.equals(other), 'another time, another picture');
	assert.ok((await s.page.evaluate("document.querySelectorAll('[data-m]').length")) as number >= 1, 'the cube has a marker the checks can read');
	assert.ok((await s.measure(0.5)) > 1, 'a turning cube counts as movement, so it gets motion blur');
})));
