import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { z } from 'zod';
import { brandReport, COMMANDS, fieldsOf, init } from '../src/index.ts';

test('every command can be offered to an agent: a unique name, a summary, and an input with a JSON Schema', () => {
	const names = COMMANDS.map((c) => c.name);
	assert.equal(new Set(names).size, names.length);
	for (const c of COMMANDS) {
		assert.ok(c.summary.length > 10, `${c.name} says what it does`);
		const schema = z.toJSONSchema(c.input, { io: 'input' }) as { type: string; properties: Record<string, unknown> };
		assert.equal(schema.type, 'object', `${c.name} takes an object`);
		for (const a of c.args ?? []) assert.ok(a in schema.properties, `${c.name}: its argument ${a} is an input field`);
		if (c.edits) assert.ok('dryRun' in schema.properties || c.name === 'capture', `${c.name} edits, so it takes dryRun`);
	}
	for (const name of ['init', 'brand', 'brief', 'storyboard', 'preview', 'export', 'check', 'render']) assert.ok(names.includes(name), `has ${name}`);
});

test('the command line reads flags of the right kind from each schema', () => {
	const kinds = Object.fromEntries(fieldsOf(COMMANDS.find((c) => c.name === 'render')!).map((f) => [f.name, [f.kind, f.required]]));
	assert.deepEqual(kinds.project, ['string', true]);
	assert.deepEqual(kinds.format, ['list', false]);
	assert.deepEqual(kinds.workers, ['number', false]);
	assert.deepEqual(kinds.draft, ['boolean', false]);
	assert.deepEqual(fieldsOf(COMMANDS.find((c) => c.name === 'export')!).find((f) => f.name === 'preset')!.choices!.slice(0, 2), ['youtube', 'x']);
});

test('a new film writes its sound design down, and the recordings can be listed without a project', async () => {
	const dir = mkdtempSync(join(tmpdir(), 'mgs-new-'));
	try {
		init(dir, { name: 'Halo' });
		assert.deepEqual(JSON.parse(readFileSync(join(dir, 'video.json'), 'utf8')).music.design, {});
		const list = COMMANDS.find((c) => c.name === 'sounds')!;
		assert.match((await list.run(list.input.parse({}), {})).text, /clock\.tick +a clock ticking/);
		// This film has no recorded actions, so there is nothing to look for and nothing goes online.
		const { data } = await list.run(list.input.parse({ project: dir, find: true }), {});
		assert.deepEqual(data, { score: 'beat', heard: [], found: [] });
	} finally { rmSync(dir, { recursive: true, force: true }); }
});

test('init never overwrites, and the brand report says when emphasis would get lost', () => {
	const dir = mkdtempSync(join(process.env.TEMP ?? '.', 'init-'));
	try {
		assert.deepEqual(init(dir, { name: 'Brightly', dryRun: true }).written.sort(), ['brand.json', 'brief.md', 'logo.svg', 'video.json']);
		assert.equal(init(dir, { name: 'Brightly' }).written.length, 4);
		writeFileSync(join(dir, 'brief.md'), 'mine');
		assert.deepEqual(init(dir).kept.sort(), ['brand.json', 'brief.md', 'logo.svg', 'video.json']);
		assert.equal(readFileSync(join(dir, 'brief.md'), 'utf8'), 'mine');
		assert.deepEqual(brandReport(dir).notes, [], 'the starter brand passes');
		const brand = JSON.parse(readFileSync(join(dir, 'brand.json'), 'utf8'));
		writeFileSync(join(dir, 'brand.json'), JSON.stringify({ ...brand, colours: { ...brand.colours, accent: '#5B6EF0' } }));
		assert.match(brandReport(dir).notes.join(), /accent on the primary colour/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
