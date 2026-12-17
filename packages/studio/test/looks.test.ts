import assert from 'node:assert/strict';
import test from 'node:test';
import { LOOKS } from '@mgs/spec';
import { cleanMix, codex, craftGuide, holdsFor, looksGuide, shuffledLooks } from '../src/index.ts';

test('the look menu has no fixed order, and a mix keeps only real options', () => {
	let seed = 1;
	const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const orders = new Set(Array.from({ length: 6 }, () => shuffledLooks(random).join(',')));
	assert.ok(orders.size > 1, 'the looks come in different orders');
	for (const o of orders) assert.equal(o.split(',').length, Object.keys(LOOKS).length);
	assert.deepEqual(cleanMix({ type: 'serif', pace: 'nonsense', world: 'classic', colour: 'red' }), { type: 'serif' });
	assert.equal(cleanMix({}), undefined);
	assert.match(looksGuide(), /gradient-pop/);
});

test('the codex holds a film to its own look: one style\'s habits reach only the films in that style', () => {
	const neutral = codex().find((e) => e.id === 'neutral-world')!;
	assert.ok(neutral.looks && !neutral.looks.includes('gradient-pop'), 'a neutral world is not the law for gradient pop');
	assert.ok(holdsFor(neutral, 'gallery') && !holdsFor(neutral, 'gradient-pop'));
	assert.doesNotMatch(craftGuide(['colour'], { look: 'gradient-pop' }), /### neutral-world/);
	assert.match(craftGuide(['colour'], { look: 'gradient-pop' }), /### gradient-field/);
	assert.match(craftGuide(['colour'], { look: 'gallery' }), /### neutral-world/);
	// Every look is guided by some entries of its own, from the films it comes from.
	for (const id of Object.keys(LOOKS)) assert.ok(codex().some((e) => e.looks?.includes(id as keyof typeof LOOKS)), `nothing in the codex is for ${id}`);
	assert.ok(!codex().some((e) => e.id === 'one-thing-travels'), 'a travelling motif is one through-line among several, not a rule');
});
