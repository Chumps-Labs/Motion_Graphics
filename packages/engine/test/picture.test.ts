import assert from 'node:assert/strict';
import test from 'node:test';
import { compile, type Heard, type MusicMarks, type Told } from '@mgs/spec';
import { random, SR, type Stereo } from '../src/sound/dsp.ts';
import { harmony, scoreToPicture, tuned } from '../src/sound/picture.ts';
import { convolve, octaveLevels, room } from '../src/sound/space.ts';
import { air, strike } from '../src/sound/voices.ts';
import { brandIn, video } from './helpers.ts';
import { tempDir } from '../src/index.ts';

const level = (x: Stereo, from: number, to: number) => { let e = 0; for (let i = Math.round(from * SR); i < to * SR; i++) e += x.l[i] ** 2 + x.r[i] ** 2; return Math.sqrt(e / (2 * (to - from) * SR)); };
const place = { gain: 1, x: 0.5, z: 0.2 };
const film = (heard: Heard[], music: MusicMarks = {}) => {
	const tmp = tempDir();
	try {
		const { brand } = brandIn(tmp.dir);
		const v = video({ music: { bpm: 120, mood: 'calm', seed: 3, score: 'picture', key: 'D minor' }, shots: [{ id: 'a', type: 'custom', beats: 16, scene: 'a', shows: 'x' }] });
		return { v, tl: compile(v, '16:9', { brand, screens: {}, told: { a: { cues: [], music, heard } as Told } }) };
	} finally { void tmp.clean(); }
};

test('a material is how fast its ring dies: plastic, then wood, then glass, then steel', () => {
	const ring = (of: 'plastic' | 'wood' | 'glass' | 'steel') => { const x = strike(440, { of, size: 0.4, force: 0.6, ring: 1 }, random(1)); const top = level(x, 0, 0.02); let t = 0.02; while ((t + 0.02) * SR < x.l.length && level(x, t, t + 0.02) > top / 100) t += 0.02; return t; };
	const times = (['plastic', 'wood', 'glass', 'steel'] as const).map(ring);
	assert.deepEqual([...times].sort((a, b) => a - b), times, times.join(' '));
});

test('air is as high and as loud as what moves is fast', () => {
	const at = (v: number) => air({ rate: 60, speed: Array(60).fill(v), size: 0.3 }, random(2));
	const [slow, fast] = [at(0.6), at(3)];
	assert.ok(level(fast, 0.2, 0.8) > 4 * level(slow, 0.2, 0.8));
	const middle = (x: Stereo) => { const o = octaveLevels(x).map((d) => 10 ** (d / 10)); return o.reduce((a, v, i) => a + v * i, 0) / o.reduce((a, v) => a + v, 0); };
	assert.ok(middle(fast) > middle(slow) + 1, 'a fast thing should sound at least an octave higher');
});

test('strikes are tuned to the chord, deeper for bigger things', () => {
	const chord = [38, 45, 50, 53];
	for (const size of [0, 0.3, 0.6, 1]) assert.ok(chord.some((n) => (tuned(chord, size) - n) % 12 === 0));
	assert.ok(tuned(chord, 0.9) < tuned(chord, 0.2));
	assert.ok(tuned(chord, 0.5, 1) > tuned(chord, 0.5));
});

test('before a big moment everything holds its breath, the room too; then it lands', () => {
	const { v, tl } = film([{ kind: 'glow', at: 0, rate: 60, level: Array(480).fill(0.8), x: [0.5], gain: 1 }, { kind: 'hit', at: 5, weight: 1, build: 1.5, breath: 0.25, of: 'steel', x: 0.5, gain: 1 }], { energy: [[0, 3]] });
	const { out } = scoreToPicture(tl, v.music);
	const [build, breath, land] = [level(out, 4.3, 4.7), level(out, 4.82, 4.98), level(out, 5, 5.2)];
	assert.ok(breath < build / 15, `build ${build}, breath ${breath}`);
	assert.ok(land > build * 1.3, `build ${build}, landing ${land}`);
});

test('a promise gathers and never lands, and a hush is silent', () => {
	const { v, tl } = film([{ kind: 'hit', at: 3, weight: 1, build: 1.5, breath: 0, of: 'steel', x: 0.5, gain: 1, lands: false }], { energy: [[0, 2]], hush: [[3, 4]] });
	const { out } = scoreToPicture(tl, v.music);
	assert.ok(level(out, 2.6, 2.95) > 0.01);
	assert.equal(level(out, 3.05, 3.95), 0);
});

test('the same film always gets the same score, and changing one sound leaves the others alone', () => {
	const one = (force: number): Heard[] => [{ kind: 'strike', at: 1, of: 'glass', size: 0.3, force: 0.5, ring: 0.5, ...place }, { kind: 'strike', at: 5, of: 'wood', size: 0.6, force, ring: 1, ...place }];
	const near = (force: number) => { const { v, tl } = film(one(force), { energy: [[0, 0]] }); return scoreToPicture(tl, v.music).stems.near; };
	const [a, b, c] = [near(0.5), near(0.5), near(0.9)];
	assert.deepEqual(a.l, b.l);
	assert.deepEqual(a.l.slice(0, 4 * SR), c.l.slice(0, 4 * SR));
	assert.notDeepEqual(a.l.slice(5 * SR, 5.2 * SR), c.l.slice(5 * SR, 5.2 * SR));
});

test('the harmony is home at the end, and turns where a scene says', () => {
	const { v, tl } = film([], { chords: [[0, [0, 7]], [4, [-4, 3, 8]]] });
	const h = harmony(tl, v.music);
	assert.deepEqual([h.key, h.at(1), h.at(5)], [38, [38, 45], [34, 41, 46]]);
});

test('the room answers a click with a tail that dies away, highs first', () => {
	const x: Stereo = { l: new Float32Array(4 * SR), r: new Float32Array(4 * SR) };
	x.l[0] = x.r[0] = 1;
	const y = convolve(x, room(2));
	assert.ok(level(y, 0.1, 0.3) > 5 * level(y, 1.2, 1.4));
	const part = (a: number, b: number) => octaveLevels({ l: y.l.slice(a * SR, b * SR), r: y.r.slice(a * SR, b * SR) });
	const [early, late] = [part(0, 0.5), part(1, 1.5)];
	assert.ok(early[8] - early[3] > late[8] - late[3] + 6, 'the highs should have faded more than the lows');
});
