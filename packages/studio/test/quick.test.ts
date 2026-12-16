import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkProject, storyboard } from '../src/index.ts';

const example = new URL('../../../examples/tallyport/', import.meta.url);

test('the quick check reads the plan without a browser, in seconds, and still finds timing problems', async () => {
	const dir = mkdtempSync(join(process.env.TEMP ?? tmpdir(), 'mgs-quick-'));
	try {
		cpSync(example, dir, { recursive: true });
		const t0 = performance.now();
		assert.ok(Array.isArray(await checkProject(dir, undefined, undefined, { quick: true })));
		assert.ok(performance.now() - t0 < 20_000, 'quick means no browser');
		// A long line in a short shot: too little time to read it.
		const v = JSON.parse(readFileSync(join(dir, 'video.json'), 'utf8'));
		const s = v.shots.find((x: { type: string }) => x.type === 'statement');
		Object.assign(s, { beats: 2, lines: ['A line far too long to read in one beat'] });
		writeFileSync(join(dir, 'video.json'), JSON.stringify(v));
		const found = await checkProject(dir, undefined, undefined, { quick: true });
		assert.ok(found.some((f) => f.rule === 'reading-time' && f.shot === s.id), 'the reading-time rule ran');
	} finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a storyboard of named shots says which names do not exist', async () => {
	await assert.rejects(storyboard(example.pathname.replace(/^\/(\w:)/, '$1'), { shots: ['nope'], out: join(process.env.TEMP ?? tmpdir(), 'mgs-sb-none') }), /no shot called nope/);
});
