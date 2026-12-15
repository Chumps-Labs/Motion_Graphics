import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkReferences, parseVideo, parseWith, Prop, SpecError } from '@mgs/spec';
import { propFrom, saveProp, templates } from '../src/index.ts';

test('every template is a valid prop, says what it is for, and has a handful of parts', () => {
	const ts = templates();
	assert.ok(ts.length >= 15, `${ts.length} templates`);
	for (const t of ts) {
		assert.ok(t.about.length > 20 && t.about.includes(':'), `${t.name} says what it shows and what it is for`);
		assert.ok(t.parts >= 1 && t.parts <= 30, `${t.name} has ${t.parts} parts`);
	}
});

test('a prop is held to its schema: bad numbers, unknown kinds and missing fields are named', () => {
	const ok = { about: 'a cup', parts: [{ kind: 'lathe', profile: [[0, 0], [0.5, 0.1], [0.6, 1], [0, 1]] }, { kind: 'group', parts: [{ kind: 'torus', radius: 0.3, tube: 0.05, turn: [0, 0, 90] }] }] };
	const p = parseWith(Prop, ok);
	const first = p.parts[0];
	assert.ok(first.kind === 'lathe');
	assert.equal(first.material, 'glossy', 'parts default to glossy');
	assert.equal(first.colour, 'primary', 'and to the brand colour');
	const problems = (raw: unknown) => { try { parseWith(Prop, raw); return []; } catch (e) { return (e as SpecError).problems.map((x) => x.path); } };
	assert.deepEqual(problems({ about: 'a test prop', parts: [{ kind: 'box', size: [1, 1, 99] }] }), ['parts[0].size[2]']);
	assert.ok(problems({ about: 'a test prop', parts: [{ kind: 'pyramid' }] }).length);
	assert.ok(problems({ about: 'a test prop', parts: [{ kind: 'sphere', radius: 1, material: 'velvet' }] }).includes('parts[0].material'));
	assert.ok(problems({ about: 'a test prop', parts: [{ kind: 'sphere', radius: 1, colour: 'purple' }] }).includes('parts[0].colour'));
});

test('a prop shot must name a prop the project has', () => {
	const raw = { spec: 1, title: 't', formats: ['16:9'], shots: [{ id: 'a', type: 'prop', beats: 4, prop: 'trophy' }] };
	assert.deepEqual(checkReferences(parseVideo(raw), {}, ['trophy']), []);
	const [p] = checkReferences(parseVideo(raw), {}, ['trophi', 'gift']);
	assert.equal(p.path, 'shots[0].prop');
	assert.match(p.fix ?? '', /trophi/);
});

test('a template is copied into a project, never over a prop already there unless asked', () => {
	const dir = mkdtempSync(join(tmpdir(), 'mgs-props-'));
	try {
		const { file } = propFrom(dir, 'win', 'trophy');
		assert.equal(parseWith(Prop, JSON.parse(readFileSync(file, 'utf8'))).parts.length > 3, true);
		assert.throws(() => propFrom(dir, 'win', 'gift'), /already there/);
		propFrom(dir, 'win', 'gift', { force: true });
		assert.match(readFileSync(file, 'utf8'), /gift box/);
		assert.throws(() => propFrom(dir, 'x', 'spaceship'), /no template called/);
		assert.throws(() => saveProp(dir, 'y', '{"about": "a test prop", "parts": []}'), SpecError);
	} finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a prop is held to a size a page can draw, and a path shape needs its path', () => {
	const bomb = { about: 'too many copies', parts: [{ kind: 'group', around: { count: 60, radius: 1 }, parts: [{ kind: 'sphere', radius: 0.1, around: { count: 60, radius: 0.5 } }] }] };
	assert.throws(() => parseWith(Prop, bomb), /pieces with its copies/);
	assert.throws(() => parseWith(Prop, { about: 'an empty path', parts: [{ kind: 'shape', shape: 'path', size: 1 }] }), /needs its path/);
});
