import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { MEDIA } from '@mgs/spec';

/** Every name a file hands out, with what it passes on from others. */
function handed(file: string): Set<string> {
	const code = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
	const out = new Set<string>();
	for (const m of code.matchAll(/^export (?:const|function|class|interface|type) (\w+)/gm)) out.add(m[1]);
	for (const m of code.matchAll(/^export const \{([^}]*)\}/gm)) for (const n of m[1].split(',')) out.add(n.trim());
	for (const m of code.matchAll(/^export \{([^}]*)\}/gm)) for (const n of m[1].split(',')) out.add(n.replace(/^\s*type\s+/, '').split(' as ').at(-1)!.trim());
	for (const m of code.matchAll(/^export \* from '\.\/([\w.]+)'/gm)) for (const n of handed(m[1])) out.add(n);
	return out;
}

test('the tools the library names for each medium are in the toolkit', () => {
	const [flat, deep] = [handed('scene.tsx'), handed('kit3d.tsx')];
	for (const [id, m] of Object.entries(MEDIA) as [string, { kit: string[]; kit3d?: string[] }][]) {
		for (const n of m.kit) assert.ok(flat.has(n), `${id}: 'mgs' has no ${n}`);
		for (const n of m.kit3d ?? []) assert.ok(deep.has(n), `${id}: 'mgs/3d' has no ${n}`);
	}
});

test('the guide to any style names only tools that exist', () => {
	const doc = readFileSync(new URL('../../../docs/scenes.md', import.meta.url), 'utf8');
	const chapter = doc.slice(doc.indexOf('## Any style'), doc.indexOf('## Craft rules'));
	const all = new Set([...handed('scene.tsx'), ...handed('kit3d.tsx')]);
	const named = [...chapter.matchAll(/`([A-Z][a-zA-Z]+)`/g)].map((m) => m[1]).filter((n) => !['Three'].includes(n));
	assert.ok(named.length >= 24, `${named.length} tools named`);
	for (const n of named) assert.ok(all.has(n), `the guide names ${n}, which the toolkit does not have`);
});
