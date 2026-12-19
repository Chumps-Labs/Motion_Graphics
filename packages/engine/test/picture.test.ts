import assert from 'node:assert/strict';
import test from 'node:test';
import { compile, type Heard, type MusicMarks, type Told } from '@mgs/spec';
import { random, SR, type Stereo } from '../src/sound/dsp.ts';
import { harmony, paletteOf, scoreToPicture, tuned } from '../src/sound/picture.ts';
import { convolve, octaveLevels, room } from '../src/sound/space.ts';
import { air, hit, rub, strike } from '../src/sound/voices.ts';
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

test('a film sounds like what it is made of, unless it asks for something else', () => {
	const of = (style: object, music = {}) => { const v = video({ style, music: { score: 'picture', ...music }, shots: [{ id: 'a', type: 'statement', beats: 4, lines: ['x'] }] }); const tmp = tempDir(); try { return paletteOf(compile(v, '16:9', { brand: brandIn(tmp.dir).brand, screens: {} }), v.music); } finally { void tmp.clean(); } };
	assert.equal(of({}), 'studio');
	assert.equal(of({ look: 'sketchbook' }), 'table');
	assert.equal(of({ look: 'print-shop' }), 'tape');
	assert.equal(of({ look: 'gradient-pop' }), 'glow');
	assert.equal(of({ look: 'sketchbook' }, { palette: 'hall' }), 'hall');
});

test('a table-top set has no strings under it and a small room; worn tape loses the top, leans to the middle and hisses', () => {
	const heard: Heard[] = [{ kind: 'strike', at: 0.5, of: 'steel', size: 0.1, force: 0.8, ring: 0.4, gain: 1, x: 0.95, z: 0 }, { kind: 'rub', at: 2, of: 'paper', rate: 120, speed: Array(120).fill(1), x: [0.5], gain: 2 }, { kind: 'strike', at: 7, of: 'steel', size: 0.1, force: 0.8, ring: 0.4, ...place }];
	const play = (palette: 'studio' | 'table' | 'tape') => { const { v, tl } = film(heard, { energy: [[0, 2]] }); return scoreToPicture(tl, { ...v.music, palette }).out; };
	const [studio, table, tape] = [play('studio'), play('table'), play('tape')];
	assert.ok(level(table, 4.5, 6.5) < level(studio, 4.5, 6.5) / 20, 'between its sounds a table is quiet');
	const top = (x: Stereo) => { const o = octaveLevels({ l: x.l.slice(2.1 * SR, 2.95 * SR), r: x.r.slice(2.1 * SR, 2.95 * SR) }); return o[9] - o[6]; };
	assert.ok(top(tape) < top(table) - 8, `16 kHz against 2 kHz on tape ${top(tape)}, on a table ${top(table)}`);
	const side = (x: Stereo) => level({ l: x.r, r: x.r }, 0.5, 0.7) / level({ l: x.l, r: x.l }, 0.5, 0.7);
	assert.ok(side(tape) < side(table) / 1.5, `right over left on tape ${side(tape)}, on a table ${side(table)}`);
	assert.ok(level(tape, 4.5, 6.5) > level(table, 4.5, 6.5), 'tape is never quite silent');
});

test('a pen scratches as fast as it is drawn, and is silent when it stops', () => {
	const line = (v: number) => rub({ rate: 120, speed: [...Array(60).fill(v), ...Array(60).fill(0)], of: 'marker' }, random(4));
	const [slow, fast] = [line(0.3), line(1.4)];
	assert.ok(level(fast, 0.1, 0.4) > 1.8 * level(slow, 0.1, 0.4));
	assert.ok(level(fast, 0.65, 0.95) < level(fast, 0.1, 0.4) / 30, 'a pen that stands still makes no sound');
});

/** A film of several custom shots, 8 beats (4 s) each, with a style, sounds and marks for each. */
const styled = (shots: { style?: object; heard?: Heard[]; music?: MusicMarks }[], style: object = {}) => {
	const tmp = tempDir();
	try {
		const { brand } = brandIn(tmp.dir);
		const id = (i: number) => `s${i}`;
		const v = video({ style, music: { bpm: 120, mood: 'calm', seed: 3, score: 'picture', key: 'F major' }, shots: shots.map((s, i) => ({ id: id(i), type: 'custom', beats: 8, scene: id(i), shows: 'x', ...(s.style && { style: s.style }) })) });
		return { v, tl: compile(v, '16:9', { brand, screens: {}, told: Object.fromEntries(shots.map((s, i) => [id(i), { cues: [], music: s.music ?? { energy: [[0, 0]] }, heard: s.heard ?? [] } as Told])) }) };
	} finally { void tmp.clean(); }
};
const ding = (at: number, o: object = {}): Heard => ({ kind: 'strike', at, of: 'glass', size: 0.3, force: 0.8, ring: 0.15, ...place, ...o });

test('every style is played in a room of its own, and a cut to another style is a cut to another room', () => {
	const { v, tl } = styled([{ style: { look: 'needlework' }, heard: [ding(1)] }, { style: { look: 'machined', palette: 'hall' }, heard: [ding(1), ding(3.9)] }, { style: { look: 'sketchbook' } }]);
	assert.deepEqual(tl.shots.map((s) => paletteOf(tl, v.music, s)), ['cloth', 'hall', 'table']);
	const { out } = scoreToPicture(tl, v.music);
	const after = (t: number) => level(out, t + 0.5, t + 1.2) / level(out, t, t + 0.1);
	assert.ok(after(1) < after(5) / 8, `cloth has next to no room (${after(1)}), a hall has a great one (${after(5)})`);
	assert.ok(level(out, 8.5, 9) < level(out, 5.5, 6) / 20, 'the hall is gone soon after the film has left it');
});

test('one sound can be played in another room than its shot\'s, for a picture made of several styles at once', () => {
	const tail = (room?: string) => { const { v, tl } = styled([{ style: { look: 'needlework' }, heard: [ding(1, room ? { room } : {})] }]); const { out } = scoreToPicture(tl, v.music); return level(out, 1.5, 2.2) / level(out, 1, 1.1); };
	assert.ok(tail('hall') > 5 * tail(), `${tail('hall')} in a hall, ${tail()} on cloth`);
});

test('giving every shot the film\'s own style changes nothing', () => {
	const heard = [ding(0.5), ding(2, { of: 'wood' })];
	const [a, b] = [styled([{ heard }, { heard }], { look: 'sketchbook' }), styled([{ heard, style: { look: 'sketchbook' } }, { heard, style: { look: 'sketchbook' } }])];
	assert.deepEqual(scoreToPicture(a.tl, a.v.music).out.l, scoreToPicture(b.tl, b.v.music).out.l);
});

test('a pulse plays only under the shot that asks for it, in the film\'s key, and stops dead where it says', () => {
	const { v, tl } = styled([{}, { music: { beat: 'driving', energy: [[0, 4]], chords: [[0, [0, 7, 12, 16]]], beatTo: 3 } }, {}], { look: 'sketchbook' });
	const { out } = scoreToPicture(tl, v.music);
	const [before, under, past, next] = [level(out, 1, 3.9), level(out, 4, 6.9), level(out, 7.1, 7.9), level(out, 8.5, 11)];
	assert.ok(under > 0.05 && before < under / 200 && past < under / 200 && next < under / 200, [before, under, past, next].join(' '));
});

test('a fader sets one shot against the others, and a hit out of nowhere is still a number', () => {
	const heard = [ding(1), ding(2)];
	const { v, tl } = styled([{ heard }, { heard, music: { energy: [[0, 0]], fader: [[0, 0.5]] } }], { look: 'sketchbook' });
	const { out } = scoreToPicture(tl, v.music);
	const ratio = level(out, 5, 5.3) / level(out, 1, 1.3);
	assert.ok(ratio > 0.4 && ratio < 0.62, `half as loud: ${ratio}`);
	const h = hit({ weight: 1, build: 0, of: 'glass' }, [41, 48, 53], random(1));
	assert.ok([h.before.l, h.x.l, h.low].every((x) => x.every(Number.isFinite)));
});
