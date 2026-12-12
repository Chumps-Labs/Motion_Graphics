import assert from 'node:assert/strict';
import test from 'node:test';
import { arrive, land, leave, nudge, press, spring, travel } from '../src/moves.ts';

const px = (s: { transform?: unknown }) => Number(/translate\((-?[\d.e-]+)px/.exec(String(s.transform))![1]);

test('easings start at 0, end at 1 and never jump or turn back', () => {
	for (const e of [nudge, land]) {
		assert.deepEqual([e(0), e(1)], [0, 1]);
		for (let i = 1; i <= 200; i++) { const step = e(i / 200) - e((i - 1) / 200); assert.ok(step >= -1e-9 && step < 0.05, `a step of ${step} at ${i / 200}`); }
	}
});

test('a spring overshoots by what its damping says, and comes to rest', () => {
	const top = (zeta: number) => Math.max(...Array.from({ length: 200 }, (_, i) => spring(i / 100, zeta)));
	assert.ok(Math.abs(top(0.74) - 1.032) < 0.005, `${top(0.74)}`);
	assert.ok(top(1) <= 1);
	assert.ok(Math.abs(spring(1.5) - 1) < 1e-3);
	assert.equal(spring(-1), 0);
});

test('what leaves and what arrives move the same way at the same speed around the cut', () => {
	const d = 1 / 60;
	const out = px(leave(1 - d, 1, 'left')) - px(leave(1 - 2 * d, 1, 'left'));
	const into = px(arrive(1 + 2 * d, 1, 'left')) - px(arrive(1 + d, 1, 'left'));
	assert.ok(out < 0 && into < 0);
	assert.ok(out / into > 0.7 && out / into < 1.5, `${out} and ${into}`);
});

test('the pointer comes from outside, is exactly there for the click, and leaves', () => {
	const stops = [{ x: 500, y: 300, at: 1 }];
	const exit = { x: 2100, y: 1200, at: 3 };
	assert.deepEqual(travel(0, { x: 2000, y: 1200 }, stops, exit), { x: 2000, y: 1200 });
	for (const t of [1, 1.5, 2.4]) { const p = travel(t, { x: 2000, y: 1200 }, stops, exit); assert.deepEqual([p.x, p.y], [500, 300]); }
	assert.ok(Math.abs(travel(3, { x: 2000, y: 1200 }, stops, exit).x - 2100) < 1);
	assert.equal(press(1, 1), 1);
	assert.ok(press(0.8, 1) === 0 && press(1.3, 1) === 0);
});
