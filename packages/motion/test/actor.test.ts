import assert from 'node:assert/strict';
import test from 'node:test';
import { act, bones, footfalls, handAt, POSES, reach, STAND, step, taper } from '../src/actor.ts';
import { flow, held } from '../src/moves.ts';

const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('a foot on the ground stays where it is put: one stride a step, and nothing slides', () => {
	for (const run of [0, 1]) {
		const stride = run ? 0.44 : 0.24;
		const planted = Array.from({ length: 9 }, (_, i) => { const phase = 2 + i / 10; const foot = step(phase, { run }).footL; assert.equal(foot[1], 0); return phase * stride + foot[0]; });
		assert.ok(Math.max(...planted) - Math.min(...planted) < 1e-9, `the foot slid ${Math.max(...planted) - Math.min(...planted)}`);
	}
});

test('each step has a moment for its sound', () => {
	const at = footfalls(0, 2.05, (t) => t * 2.5);
	assert.equal(at.length, 5);
	at.forEach((t, i) => assert.ok(Math.abs(t - (i + 1) * 0.4) < 0.01, `step ${i} at ${t}`));
});

test('a change of pose gathers the other way, goes a little too far, and settles', () => {
	const hand = Array.from({ length: 60 }, (_, i) => act(1 + i / 100, [[0, STAND], [1, POSES.cheer]], 0.42).handR[1]);
	const [from, to] = [STAND.handR[1], POSES.cheer.handR[1]];
	assert.ok(Math.min(...hand.slice(0, 12)) < from - 0.02, 'it gathers');
	assert.ok(Math.max(...hand) > to + 0.02, 'it overshoots');
	assert.ok(Math.abs(hand.at(-1)! - to) < 0.01, 'it settles');
});

test('a body keeps its shape: no limb ever stretches, and a hand goes where it is sent', () => {
	const whole = (l: readonly (readonly number[])[], half: number, bent: number) => [far(l[0], l[1]), far(l[1], l[2])].every((d) => (Math.abs(bent) === 1 ? Math.abs(d - half) < 1e-6 : d < half + 1e-6)); // an elbow turned towards us looks shorter
	for (const p of [...Object.values(POSES), step(0.3), step(1.7, { run: 1 })]) {
		const b = bones(p);
		for (const l of [b.armL, b.armR]) assert.ok(whole(l, 0.168, p.elbow), 'an arm changed its length');
		for (const l of [b.legL, b.legR]) assert.ok(whole(l, 0.21, p.knee), 'a leg changed its length');
	}
	const him = { x: 500, y: 800, h: 400, pose: POSES.stand, face: -1 as const };
	assert.ok(far(handAt({ ...him, pose: reach(him, [420, 560]) }), [420, 560]) < 1e-6);
});

test('a limb with flesh on it is one closed shape, whichever end is thicker', () => {
	for (const [ra, rb] of [[20, 8], [8, 20], [12, 12]]) assert.match(taper([0, 0], [100, 40], ra, rb), /^M[\d. -]+L[\d. -]+A[\d. ]+L?[\d. -]*L[\d. -]+A[\d. -]+Z$/);
});

test('what a hand moves is held between two drawings, and never shows one early', () => {
	for (let i = 0; i < 90; i++) { const t = i / 30; const h = held(t); assert.ok(h <= t + 1e-9 && t - h < 1 / 12 + 1e-9); }
	assert.equal(new Set(Array.from({ length: 30 }, (_, i) => held(i / 30))).size, 12, 'twelve drawings a second');
});

test('a camera in one take passes through its stops without halting or overshooting', () => {
	const stops: [number, number][] = [[0, 0], [1, 10], [3, 14], [4, 40]];
	const at = (t: number) => flow(t, stops);
	for (const [t, v] of stops) assert.ok(Math.abs(at(t) - v) < 1e-9);
	for (let t = 0.05; t < 3.95; t += 0.05) { const v = (at(t + 0.01) - at(t)) / 0.01; assert.ok(v > 0.05, `it stops at ${t.toFixed(2)}`); }
	assert.equal(at(9), 40);
});
