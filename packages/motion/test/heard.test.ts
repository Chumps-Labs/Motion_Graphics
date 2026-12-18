import assert from 'node:assert/strict';
import test from 'node:test';
import { air, gather, hit, notches, strike } from '../src/heard.ts';

test('air hears the speed of the path it is given, and where it goes', () => {
	// Half a frame width in half a second, at an even pace, from left to right.
	const h = air(1, 1.5, (t) => [0.25 + (t - 1), 0.5, 0.2]);
	assert.ok(h.kind === 'air' && h.at === 1);
	assert.ok(h.speed.every((v) => Math.abs(v - 1) < 0.01), h.speed.slice(0, 5).join(' '));
	assert.ok(Math.abs(h.x[0] - 0.25) < 1e-3 && Math.abs(h.x.at(-1)! - 0.75) < 1e-3);
	// A path that starts slowly starts quietly.
	const eased = air(0, 1, (t) => t ** 3);
	assert.ok(eased.kind === 'air' && eased.speed[6] < 0.05 && eased.speed.at(-1)! > 2.5);
});

test('notches click once for each one passed, at the moment it is passed', () => {
	const angle = (t: number) => 90 * t; // a quarter turn a second
	const clicks = notches(0, 2, angle, 30, 'steel');
	assert.equal(clicks.length, 6);
	clicks.forEach((c, i) => assert.ok(Math.abs(angle(c.at) - 30 * (i + 1)) < 0.2, `click ${i} at ${c.at}`));
	assert.equal(notches(0, 1, () => 5, 30, 'steel').length, 0);
	assert.equal(notches(0, 2, angle, 30, 'steel', { each: (n) => (n % 2 ? null : {}) }).length, 3);
});

test('a promise never lands, a hit does, and a strike knows its place', () => {
	const [g, h, s] = [gather(3, 1), hit(5, 0.8, { breath: 0.2 }), strike(1, 'glass', { x: 0.8 })];
	assert.ok(g.kind === 'hit' && g.lands === false);
	assert.ok(h.kind === 'hit' && h.lands === undefined && h.breath === 0.2);
	assert.ok(s.kind === 'strike' && s.x === 0.8 && s.of === 'glass');
});
