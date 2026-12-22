import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import test from 'node:test';
import { tempDir } from '@mgs/engine';
import { MEDIA, type MediumId } from '@mgs/spec';
import { chatWithin, checkProject, codeIn, corrected, directionFor, editsIn, kitCard, kitExample, kitsWithExamples, offKey, shotsIn, typeProblems, whereParts, withImports, writeScene } from '../src/index.ts';

const DIRECTION = `# A film

What holds for all of it.

## The shots

### 0. \`hook\`, 6 beats (3 s). Ink on paper

| s | seen | heard |
|---|---|---|
| 0.0 | a blank page | silence |
| 0.5 to 2.5 | **a line** is drawn | a pen |

### 1. \`turn\`, 12 beats (6 s). Steel

| s | seen | heard |
|---|---|---|
| 1.0, 1.4, 1.8 | three bolts | three clicks |

### 2. \`end\`, 8 beats (4 s). The name

It stays.
`;

test('a direction is read shot by shot: its rows, and the moment that shows each', () => {
	assert.deepEqual(shotsIn(DIRECTION), [{ id: 'hook', beats: 6, about: 'Ink on paper' }, { id: 'turn', beats: 12, about: 'Steel' }, { id: 'end', beats: 8, about: 'The name' }]);
	const d = directionFor(DIRECTION, 'hook');
	assert.match(d.film, /What holds for all of it\.$/);
	assert.deepEqual(d.rows.map((r) => [r.when, r.at, r.seen]), [['0.0', 0.2, 'a blank page'], ['0.5 to 2.5', 2, '**a line** is drawn']]);
	assert.equal(d.before, undefined);
	assert.match(d.after!, /^### 1\. `turn`/);
	const t = directionFor(DIRECTION, 'turn');
	assert.deepEqual(t.rows.map((r) => r.at), [2], 'a list of moments is shown just after its last');
	assert.ok(t.before && t.after);
	assert.deepEqual(directionFor(DIRECTION, 'nowhere').rows, []);
});

test('the code is taken out of an answer, the last whole file in it, however the model wraps it', () => {
	const file = "import { scene } from 'mgs';\nexport default scene({ draw: () => null });";
	assert.equal(codeIn(`My plan.\n\`\`\`ts\nconst a = 1;\n\`\`\`\nNow the file:\n\`\`\`tsx\n${file}\n\`\`\``), `${file}\n`);
	assert.equal(codeIn(`<think>\`\`\`tsx\nexport default nothing;\n\`\`\`</think>\n\`\`\`tsx\n${file}\n\`\`\`\nDone.`), `${file}\n`);
	assert.equal(codeIn(`\`\`\`tsx\n${file}`), `${file}\n`, 'the closing fence may be missing');
	assert.equal(codeIn('DONE'), null);
	assert.equal(codeIn('```tsx\nimport { scene } from \'mgs\';\nconst half ='), null, 'a file cut off before its end is no file');
});

test('an empty 3D picture is explained from where its parts are', () => {
	const f = { w: 1920, h: 1080 };
	assert.match(whereParts([[-60000, -36000, 120000, 72000], [10, 10, 50, 50]], f), /largest of its 2 3D parts is 120,000 by 72,000 px .*far too large, or the camera stands inside it/);
	assert.match(whereParts([[4000, 200, 300, 300], [-900, 0, 100, 100]], f), /none of its 2 3D parts lands in the frame/);
	assert.match(whereParts([[900, 500, 2, 3]], f), /smaller than 6 px/);
	assert.match(whereParts([[900, 500, 200, 300], [5000, 0, 10, 10]], f), /1 of its 2 3D parts land in the frame, so they are there and not seen/);
	assert.equal(whereParts([], f), '', 'a flat picture without 3D has other reasons');
});

test('a model may answer with corrections: each goes in exactly one place, or is sent back', () => {
	const code = "import { clamp } from 'mgs';\nconst A = 1;\n\tconst b = A * 2;\nexport default scene({\n\tdraw: () => null,\n});\n";
	const answer = `The constant was wrong.\n\n\`\`\`tsx\n<<<<<<< FIND\nconst A = 1;\n  const b = A * 2;\n=======\nconst A = 3;\nconst b = A * 2;\nconst c = 4;\n>>>>>>> PUT\n\`\`\`\n\n<<<<<<< FIND\n() => null\n=======\n() => <i />\n>>>>>>> PUT\n`;
	const edits = editsIn(answer);
	assert.equal(edits.length, 2);
	assert.deepEqual(corrected(code, edits), { code: "import { clamp } from 'mgs';\nconst A = 3;\nconst b = A * 2;\nconst c = 4;\nexport default scene({\n\tdraw: () => <i />,\n});\n", lost: [] });
	// A line taken out; one that is not there; and one that is there twice.
	assert.equal(corrected('a\nb\nc\n', editsIn('<<<<<<< FIND\nb\n=======\n>>>>>>> PUT')).code, 'a\nc\n');
	assert.match(corrected('a\nb\n', [{ find: 'z', put: 'y' }]).lost[0], /not in your file/);
	// Spaces inside a line do not count; and what is nearly right is shown as it really is.
	assert.equal(corrected('const a = [1, 2];\n', [{ find: 'const a=[1,2];', put: 'const a = 3;' }]).code, 'const a = 3;\n');
	assert.match(corrected('const glow = lit * 0.5;\nconst x = 1;\n', [{ find: 'const glow = lit * 0.6;', put: '' }]).lost[0], /nearest lines in your file are:\nconst glow = lit \* 0\.5;$/);
	assert.match(corrected('a\na\n', [{ find: 'a', put: 'b' }]).lost[0], /2 times/);
	assert.deepEqual(editsIn('```tsx\nexport default scene({});\n```'), []);
});

test('a model that thinks and thinks is stopped, gets its own notes back, and has to answer', async () => {
	const asked: { messages: { role: string; content: unknown }[]; reasoning_effort?: string }[] = [];
	let hungUp = false;
	const server = createServer((req, res) => {
		let body = '';
		req.on('data', (d) => { body += d; }).on('end', () => {
			const b = JSON.parse(body) as (typeof asked)[number];
			asked.push(b);
			res.writeHead(200, { 'content-type': 'text/event-stream' });
			const say = (delta: object, finish?: string) => res.write(`data: ${JSON.stringify({ choices: [{ delta, ...(finish && { finish_reason: finish }) }] })}\n\n`);
			if (b.reasoning_effort === 'off') { say({ content: 'the ' }); say({ content: 'answer' }, 'stop'); res.end('data: [DONE]\n\n'); return; }
			const t = setInterval(() => say({ reasoning_content: 'a red ball, or a blue one? ' }), 1); // for ever, if nobody stops it
			res.on('close', () => { hungUp = true; clearInterval(t); });
		});
	});
	await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
	try {
		const m = { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, model: 'x' };
		const a = await chatWithin(m, [{ role: 'system', content: 'You draw.' }, { role: 'user', content: 'Draw a ball.' }], 300, { effort: 'low' });
		assert.deepEqual([a.answer, a.cut, a.stopped], ['the answer', false, true]);
		assert.ok(a.thought > 300 && a.thought < 3000, `${a.thought} characters of thinking`);
		assert.equal(asked.length, 2);
		assert.match(asked[1].messages.at(-1)!.content as string, /^Draw a ball\.[\s\S]*a red ball, or a blue one\?[\s\S]*That is enough thinking\./);
		assert.equal(asked[1].messages.length, 2, 'still one question');
		// With a picture in the question, the notes are one more part of it.
		await chatWithin(m, [{ role: 'user', content: [{ type: 'text', text: 'Look.' }, { type: 'image_url', image_url: { url: 'data:,' } }] }], 300, { effort: 'low' });
		assert.deepEqual((asked[3].messages[0].content as { type: string }[]).map((p) => p.type), ['text', 'image_url', 'text']);
		await new Promise((done) => setTimeout(done, 50));
		assert.ok(hungUp, 'the line is closed, so the model stops working on it');
	} finally { server.closeAllConnections(); server.close(); }
});

test('a model that cannot hear is told which of its notes are not in the key', () => {
	assert.deepEqual(offKey('F major', [[0, [0, 4, 7, 12, 16]], [2, [-5, 2, 7, 11]], [4, [-3, 4, 9]]]), []);
	const [chord] = offKey('F major', [[0, [0, 4, 7]], [5.3, [0, 3, 7, 10]]]);
	assert.match(chord, /one chord is outside the film's key, F major: the one at 5\.3 s is \[0, 3, 7, 10\], and 3 and 10 are not in it/);
	assert.deepEqual(offKey('F minor', [[0, [0, 3, 7, 10]]]), []);
	assert.deepEqual(offKey(undefined, [[0, [0, 1]]]), []);
	const note = (of: string, semi: number) => ({ kind: 'strike', at: 1, of, semi, size: 0.5, force: 0.5, ring: 1, gain: 1, x: 0.5, z: 0.2 }) as never;
	assert.match(offKey('F major', [], [note('string', 3), note('string', 8), note('skin', 1)])[0], /^2 notes are outside F major: 3 at 1\.00 s, 8 at 1\.00 s$/);
});

test('a kit card gives the exact tools of its medium, with their defaults, and a finished example', async () => {
	const ink = await kitCard(['ink']);
	for (const n of ['function Stroke(', 'function Figure(', 'const strike:', 'function rub(', 'interface Pose', 'type Matter', 'export default scene(']) assert.ok(ink.includes(n), `the ink card has ${n}`);
	assert.match(ink, /tool = 'pen'/, 'defaults come with the parameters');
	assert.doesNotMatch(ink, /function Silk|const Lamp/, 'and nothing of other media');
	const craft = await kitCard(['craft']);
	for (const n of ['function Lamp(', 'const Cut:', 'function Three(', 'meshPhysicalMaterial']) assert.ok(craft.includes(n), `the craft card has ${n}`);
	const both = await kitCard(['ink', 'thread'], { examples: false });
	assert.equal(both.split('function stitch(').length, 2, 'what two media share is there once');
	assert.doesNotMatch(both, /export default scene/);
});

test('every medium made of custom scenes has an example, and every example is free of type errors', async () => {
	const have = kitsWithExamples();
	for (const [id, m] of Object.entries(MEDIA)) if (!m.builtIn && id !== 'own') assert.ok(have.includes(id as MediumId), `no example for ${id}`);
	const tmp = tempDir();
	try {
		mkdirSync(join(tmp.dir, 'scenes'));
		for (const id of have) writeFileSync(join(tmp.dir, 'scenes', `${id}.tsx`), kitExample(id)!);
		assert.deepEqual(await typeProblems(tmp.dir, have.map((id) => `scenes/${id}.tsx`)), []);
	} finally { await tmp.clean(); }
});

test('the example films are free of type errors, in the terms their scenes are written in', async () => {
	const examples = join(import.meta.dirname, '../../../examples');
	const files = readdirSync(examples).flatMap((film) => { const dir = join(examples, film, 'scenes'); return existsSync(dir) ? readdirSync(dir).filter((f) => /\.tsx?$/.test(f)).map((f) => `${film}/scenes/${f}`) : []; });
	assert.ok(files.length > 30 && files.some((f) => f.startsWith('six-ways-qwen/')), 'the film a small model wrote is checked here, as it is not in tsconfig.json');
	assert.deepEqual(await typeProblems(examples, files), []);
});

test('advice on filming a product goes to scenes of real objects, and to no others', async () => {
	const tmp = tempDir();
	const told = async (medium: string) => {
		writeFileSync(join(tmp.dir, 'video.json'), JSON.stringify({ spec: 1, title: 'T', style: { mix: { medium } }, shots: [{ id: 'a', type: 'custom', beats: 8, scene: 'a', shows: 'x' }] }));
		return (await writeScene(tmp.dir, 'a', { dryRun: true })).told!;
	};
	try {
		writeFileSync(join(tmp.dir, 'direction.md'), '# T\n\n### 1. `a`, 8 beats (4 s). x\n\n| s | seen | heard |\n|---|---|---|\n| 1 | a line | a scratch |\n');
		const object = await told('object');
		assert.match(object, /physical product/);
		assert.match(object, /function StudioLight|StudioLight\(/);
		for (const medium of ['ink', 'print', 'thread', 'craft', 'gloss']) {
			const text = await told(medium);
			assert.doesNotMatch(text, /physical product|StudioLight|TurnedPart|spinUp|dialStep/, medium);
			assert.match(text, /`clock\.tick` a clock ticking/, 'the recordings a scene may name are listed');
		}
	} finally { await tmp.clean(); }
});

test('every example keeps the rules it teaches: nothing the checks call an error', async () => {
	const look: Record<string, string> = { ink: 'sketchbook', print: 'print-shop', gloss: 'gradient-pop', craft: 'handmade', object: 'machined', thread: 'needlework' };
	const tmp = tempDir();
	try {
		mkdirSync(join(tmp.dir, 'scenes'));
		const have = kitsWithExamples();
		for (const id of have) writeFileSync(join(tmp.dir, 'scenes', `${id}.tsx`), kitExample(id)!);
		writeFileSync(join(tmp.dir, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="10" height="10"><circle cx="5" cy="5" r="5" fill="#1B34E8"/></svg>');
		writeFileSync(join(tmp.dir, 'brand.json'), JSON.stringify({ name: 'Testly', logo: 'logo.svg', colours: { primary: '#1B34E8', accent: '#1B34E8', ink: '#101114', paper: '#F7F7F5' } }));
		writeFileSync(join(tmp.dir, 'screens.json'), '{}');
		writeFileSync(join(tmp.dir, 'video.json'), JSON.stringify({ spec: 1, title: 'Examples', music: { bpm: 120, score: 'picture', key: 'F major' }, shots: have.map((id) => ({ id, type: 'custom', beats: 10, scene: id, shows: 'x', style: { look: look[id] } })) }));
		// The gloss example has colours of its own, which no brand here owns.
		assert.deepEqual((await checkProject(tmp.dir)).filter((f) => f.level === 'error' && f.rule !== 'gradient').map((f) => `${f.shot}: ${f.problem}`), []);
	} finally { await tmp.clean(); }
});

test('an import a scene forgot is put in for it, if the toolkit has it, and nothing is made up', async () => {
	const tmp = tempDir();
	try {
		mkdirSync(join(tmp.dir, 'scenes'));
		writeFileSync(join(tmp.dir, 'scenes/a.tsx'), "import { scene,\n\tclamp } from 'mgs';\nexport default scene({ draw: ({ t, f }) => <div style={{ opacity: clamp(snap(t, 1, 0.3)) * rand(2) * sparkle }}><Three f={f} t={t}><mesh /></Three></div> });\n");
		assert.deepEqual((await withImports(tmp.dir, 'scenes/a.tsx')).sort(), ['Three', 'rand', 'snap']);
		const code = readFileSync(join(tmp.dir, 'scenes/a.tsx'), 'utf8');
		assert.match(code, /^import \{ Three \} from 'mgs\/3d';\nimport \{ scene, clamp, snap, rand \} from 'mgs';$/m);
		assert.deepEqual((await typeProblems(tmp.dir, ['scenes/a.tsx'])).map((p) => p.replace(/^.*?: /, '')), ["Cannot find name 'sparkle'."]);
		assert.deepEqual(await withImports(tmp.dir, 'scenes/a.tsx'), [], 'and once is enough');
		writeFileSync(join(tmp.dir, 'scenes/b.tsx'), "import { scene } from 'mgs';\nconst wrap = (x: ReactNode) => <div>{x}</div>;\nexport default scene({ draw: () => wrap('a') });\n");
		assert.deepEqual([await withImports(tmp.dir, 'scenes/b.tsx'), await typeProblems(tmp.dir, ['scenes/b.tsx'])], [['ReactNode'], []]);
	} finally { await tmp.clean(); }
});

test('what is wrong with a scene\'s names and properties is said, and harmless looseness is not', async () => {
	const tmp = tempDir();
	try {
		mkdirSync(join(tmp.dir, 'scenes'));
		writeFileSync(join(tmp.dir, 'scenes/a.tsx'), "import { scene, Sketch, Stroke, sparkle } from 'mgs';\nexport default scene({ draw: ({ t, f }) => <Sketch w={f.w} h={f.h}><Stroke t={t} colour=\"#000\" pts={[[0, 0], [1, 1]]} /></Sketch> });\nvoid sparkle;\n");
		writeFileSync(join(tmp.dir, 'scenes/b.tsx'), "import { scene, Sketch, Stroke } from 'mgs';\nconst line = [[0, 0], [9, 9]];\nexport default scene({ draw: ({ t, f }) => <Sketch w={f.w} h={f.h}><Stroke t={t} pts={line} /></Sketch> });\n");
		const a = await typeProblems(tmp.dir, ['scenes/a.tsx']);
		assert.ok(a.some((p) => /^scenes\/a\.tsx:1: .*sparkle/.test(p)) && a.some((p) => /^scenes\/a\.tsx:2: .*colour/.test(p)), a.join('\n'));
		assert.deepEqual(await typeProblems(tmp.dir, ['scenes/b.tsx']), [], 'a list of pairs runs as it should, whatever its type');
		writeFileSync(join(tmp.dir, 'scenes/c.tsx'), "import { scene, strike } from 'mgs';\nconst of = ['wood', 'glass'];\nexport default scene({ sound: () => of.map((m, i) => strike(i, m)), draw: () => null });\n");
		assert.deepEqual(await typeProblems(tmp.dir, ['scenes/c.tsx']), [], 'so does a list of names');
	} finally { await tmp.clean(); }
});
