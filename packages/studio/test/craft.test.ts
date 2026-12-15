import assert from 'node:assert/strict';
import test from 'node:test';
import { DECISIONS, type Decision } from '@mgs/spec';
import { codex, craftFor, craftGuide } from '../src/index.ts';

test('the craft codex is valid, covers every decision, and says where each entry comes from', () => {
	const all = codex();
	assert.ok(all.length >= 40, `${all.length} entries`);
	for (const d of Object.keys(DECISIONS) as Decision[]) assert.ok(craftFor(d).length > 0, `nothing guides "${d}"`);
	for (const e of all) assert.ok(e.sources.length && e.why.length > 20 && e.avoid.length > 10, e.id);
	const text = craftGuide(['transition']);
	assert.match(text, /### cut-on-action/);
	assert.doesNotMatch(text, /### loudness/, 'only the entries for the decision asked');
});
