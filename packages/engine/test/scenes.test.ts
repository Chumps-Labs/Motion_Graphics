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

test('an empty place in the list of sounds is no sound, as in a list of elements', () => project({ 'gaps.tsx': "import { Fill, scene, strike } from 'mgs';\nexport default scene({ sound: ({ len }) => [strike(0.5, 'wood'), len > 99 && strike(1, 'wood'), [0, 1].map((i) => (i ? strike(1.5, 'glass') : null))], draw: ({ c }) => <Fill color={c.ink} /> });\n" }, (dir) => stage(dir, 'gaps', async (s) => {
	const told = (await s.page.evaluate('mgsTell()')) as Record<string, Told>;
	assert.deepEqual(told.s.heard!.map((h) => h.at), [0.5, 1.5]);
})));

test('a scene can only import the toolkit and its own project, and the error says where', () => project({ 'bad.tsx': "import { readFileSync } from 'node:fs';\nexport default readFileSync;\n", 'up.tsx': "import x from '../../secret.ts';\nexport default x;\n" }, async (dir) => {
	for (const name of ['bad', 'up']) await assert.rejects(buildScenes(dir, [name]), (e: unknown) => e instanceof SpecError && e.problems[0].path.startsWith(`scenes/${name}.tsx:1:`) && /can't import/.test(e.problems[0].problem));
	await assert.rejects(buildScenes(dir, ['gone']), /not found/);
}));

test('a scene that rolls dice fails with advice', () => project({ 'dice.tsx': BOX.replace('t * 600', 'Math.random() * 600') }, async (dir) => {
	await assert.rejects(stage(dir, 'dice', (s) => s.seek(0.5)), /can't use Math\.random.*rand\(n\)/s);
}));

test('when a scene breaks, the error names the file and the line it broke in, also in a file it brings in', () => project({
	'ok.tsx': BOX,
	'breaks.tsx': "import { Fill, scene } from 'mgs';\nimport { place } from './help.ts';\n\nexport default scene({\n\tdraw: ({ t }) => {\n\t\tconst list: number[][] = [[1, 2]];\n\t\tconst [x] = list[t > 0.5 ? 3 : 0];\n\t\treturn <Fill color=\"#fff\"><div style={{ left: place(t, x) }} /></Fill>;\n\t},\n});\n",
	'help.ts': "export const place = (t: number, x: number) => {\n\tif (t > 0.2 && t < 0.4) throw new Error('no place');\n\treturn x;\n};\n",
}, async (dir) => {
	const { brand, assets } = brandIn(dir);
	const built = await buildScenes(dir, ['ok', 'breaks']);
	const tl = compile(video({ shots: [{ id: 'a', type: 'custom', beats: 4, scene: 'ok', shows: 'x' }, { id: 'b', type: 'custom', beats: 4, scene: 'breaks', shows: 'x' }] }), '16:9', { brand, screens: {}, scenes: built.scenes });
	const at = (t: number) => withStage(tl, { ...assets, ...built.assets }, 'software', (s) => s.seek(t));
	await at(2.1);
	await assert.rejects(at(3), /\(scenes\/breaks\.tsx:7\)/);
	await assert.rejects(at(2.3), /no place.*\(scenes\/help\.ts:2\)/);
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

/** One small scene in each medium that has a kit. Software drawing is slow, so they are small. */
const MADE: Record<string, string> = {
	ink: `import { act, Figure, Hatch, held, POSES, scene, Sketch, Stroke, Wash, Write } from 'mgs';
export default scene({ draw: ({ now, f }) => { const t = held(now); return <div style={{ position: 'absolute', inset: 0, background: '#fff' }}><Sketch w={f.w} h={f.h}><Wash t={t} d="M300 400h600v300h-600Z" color="#E2452F" /><Hatch t={t} d="M1200 400h200v200h-200Z" /><Stroke t={t} tool="pencil" pts={[[100, 800], [900, 790], [1700, 805]]} drawn={Math.min(1, t)} /><Figure t={t} x={960} y={790} h={380} pose={act(t, [[0, POSES.stand], [0.6, POSES.cheer]])} /></Sketch><Write t={t} text="hello there" at={0} x={960} y={100} size={110} align="center" /></div>; } });`,
	gloss: `import { Balls, CutOut, Flare, Leak, Rush, scene, Silk, Smear, Split, wide } from 'mgs';
const BIG = { fontFamily: 'Archivo', fontWeight: 850, fontStretch: '118%', letterSpacing: '-0.04em' };
export default scene({ draw: ({ t, f }) => <div style={{ position: 'absolute', inset: 0 }}><Split by={6}><Smear by={10}><Silk w={f.w} h={f.h} t={t} colours={['#FF0F86', '#FF8A3D']} /></Smear><Rush by={0.1} n={3}><CutOut fill={<Balls w={f.w} h={f.h} t={t} balls={[{ x: 900, y: 500, r: 300 }]} colours={['#FF0F86']} />}><div style={{ position: 'absolute', top: 300, left: 0, width: f.w, textAlign: 'center', whiteSpace: 'pre', fontSize: (1200 / wide('SHINE', BIG)) * 100, ...BIG }} data-size={200} id="word">SHINE</div></CutOut></Rush></Split><Flare w={f.w} h={f.h} x={400 + t * 100} y={200} k={0.8} /><Leak w={f.w} h={f.h} t={t} colours={['#FF7A2F']} k={0.4} /></div> });`,
	print: `import { bones, Dots, held, misprint, Pass, POSES, Roller, scene, Stock, taper } from 'mgs';
export default scene({ draw: ({ now, t, f }) => { const n = Math.round(held(now) * 12); const b = bones(POSES.cheer); return <Stock w={f.w} h={f.h} seed={n % 3}><Pass ink="#FFC400" off={misprint(n, 0)} to={[0, 0.8]}><svg width={f.w} height={f.h}><circle cx={900} cy={500} r={300} /><path d={taper([900, 400], [900 + b.handR[0] * 400, 300], 30, 12)} fill="#fff" /></svg></Pass><Pass ink="#FF4B70" off={misprint(n, 1)}><Dots w={f.w} h={f.h} pitch={40} tone={(x, y) => y} /></Pass><Roller x={300 + t * 400} h={f.h} ink="#1A37B4" /></Stock>; } });`.replace('b.handR[0]', 'b.armR[2][0]'),
	craft: `import { held, scene } from 'mgs';
import { Cut, Flap, Letters, Made, Printed, Puff, Rod, Thread, Three, touch, View } from 'mgs/3d';
export default scene({ draw: ({ now, t, f }) => { const n = Math.round(held(now) * 12); return <div style={{ position: 'absolute', inset: 0, background: '#223' }}><Three f={f} t={t}><View f={f} at={[0, 2, 9]} to={[0, 1, 0]} /><directionalLight position={[3, 5, 6]} intensity={2} /><mesh rotation={[-1.57, 0, 0]}><planeGeometry args={[12, 8]} /><Made of="wood" over={[12, 8]} /></mesh><Flap up={Math.min(1, t)}><Cut shape={[[-1, 0], [1, 0], [0, 1.6]]} color="#E4573D" /></Flap><Letters text="ok" size={1} each={() => touch(n, 1)} position={[2, 0.2, 0]} /><Printed lines={['paper']} w={2} h={0.6} size={0.4} position={[-2.4, 0.5, 0]} /><Puff size={0.8} seed={n} position={[-2, 1.8, 0]} /><Rod a={[2, 0, 1]} b={[2, 1, 1]} round of="clay" /><Thread through={[[-2, 2, 0], [-2, 5, 0]]} /></Three></div>; } });`,
};
test('a scene in every medium draws, moves, and comes back to the same picture', { timeout: 300_000 }, async () => {
	for (const [name, code] of Object.entries(MADE)) await project({ [`${name}.tsx`]: code }, (dir) => stage(dir, name, async (s) => {
		await s.seek(0.5);
		const [first, as] = [await s.shoot('png'), await s.page.evaluate("mgsLooks('s')")];
		await s.seek(1.5);
		assert.ok(!first.equals(await s.shoot('png')), `${name}: another time, another picture`);
		await s.seek(0.5);
		assert.ok(first.equals(await s.shoot('png')), `${name}: the same time, the same picture`);
		assert.equal(await s.page.evaluate("mgsLooks('s')"), as, `${name}: the checker sees the same picture too`);
		if (name === 'gloss') assert.ok(Math.abs(((await s.page.evaluate("(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('word')); return r.getBoundingClientRect().width; })()")) as number) - 1200) < 12, 'a word set with wide() is as wide as it was asked to be');
	}));
});
