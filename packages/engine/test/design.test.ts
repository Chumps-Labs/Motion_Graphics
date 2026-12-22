import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { compile, type Heard, type MusicMarks, type SoundDesign } from '@mgs/spec';
import { brandIn, video } from './helpers.ts';
import { ffmpeg, tempDir } from '../src/env.ts';
import { focusCurve, directionFor, treatments } from '../src/sound/design.ts';
import { SR, silence } from '../src/sound/dsp.ts';
import { compose } from '../src/sound/music.ts';
import { AAC, loudness, mix } from '../src/sound/mix.ts';
import { harmony, overBeat, scoreToPicture } from '../src/sound/picture.ts';

const tap = (at: number): Heard => ({ kind: 'strike', at, gain: 1, of: 'wood', force: 0.85, size: 0.5, ring: 0.5, x: 0.35, z: 0 });
const rms = (a: Float32Array, from = 0, to = a.length / SR) => {
	const part = a.subarray(Math.round(from * SR), Math.round(to * SR));
	return Math.sqrt(part.reduce((v, s) => v + s * s, 0) / part.length);
};
function example(heard: Heard[], opt: { marks?: MusicMarks; design?: SoundDesign | false; style?: object; shot?: object; next?: object } = {}) {
	const tmp = tempDir();
	try {
		const base = { type: 'custom', beats: 4, scene: 'demo', shows: 'A latch closes.' };
		const v = video({ style: opt.style, music: { bpm: 120, design: opt.design === undefined ? {} : opt.design }, shots: [
			{ ...base, id: 'first', style: opt.shot }, ...(opt.next ? [{ ...base, id: 'next', style: opt.next }] : []),
		] });
		const told = { cues: [], music: opt.marks ?? {}, heard };
		return { music: v.music, tl: compile(v, '16:9', { screens: {}, brand: brandIn(tmp.dir).brand, told: { first: told, next: told } }) };
	} finally { void tmp.clean(); }
}

test('sound direction follows a shot; the actual materials inform an unregistered style', () => {
	const { music, tl } = example([{ kind: 'rub', of: 'cloth', x: [0.5], gain: 1, rate: 10, speed: [1, 0], at: 0 }, { ...tap(1), kind: 'strike', of: 'string', size: 0.5, force: 0.5, ring: 1, x: 0.5, z: 0.25 }], {
		style: { mix: { medium: 'own' } }, next: { look: 'machined', design: { body: 1.7 } }, design: { focus: 0.8 },
	});
	const [a, b] = tl.shots.map(s => directionFor(tl, music, s)!);
	assert.equal(a.character, 'thread');
	assert.equal(b.character, 'mechanical');
	assert.equal(b.body, 1.7);
	assert.equal(b.focus, 0.8);
	assert.equal(directionFor(tl, { ...music, design: false }, tl.shots[0]), undefined);
	assert.throws(() => example([], { design: { body: 2.1 } }));
	assert.throws(() => example([], { shot: { design: { focus: -0.1 } } }));
});

test('a film that says nothing about sound design keeps the sound it was made with', () => {
	const { tl, music } = example([tap(0.4), tap(1.2)], { style: { look: 'sketchbook' }, design: false });
	const silent = video({ music: { bpm: 120 }, shots: [{ id: 'a', type: 'statement', beats: 4, lines: ['Hello'] }] }).music;
	assert.equal(silent.design, false);
	assert.equal(directionFor(tl, silent, tl.shots[0]), undefined);
	assert.deepEqual(scoreToPicture(tl, { ...silent, score: 'picture' }).out.l, scoreToPicture(tl, { ...music, score: 'picture' }).out.l);
	assert.notDeepEqual(scoreToPicture(tl, { ...silent, score: 'picture', design: {} }).out.l, scoreToPicture(tl, { ...silent, score: 'picture' }).out.l);
});

test('a custom surface can change its resonance and decay independently of the room and note', () => {
	const { tl, music } = example([tap(0.1)], { style: { mix: { medium: 'own' } }, shot: { palette: 'table' } });
	const render = (decayMs: number) => scoreToPicture(tl, { ...music, design: { character: 'craft', resonanceHz: 110, textureHz: 810, decayMs } });
	const a = render(4), b = render(135);
	assert.equal(a.key, b.key);
	assert.ok(rms(b.stems.near.l, 0.4, 0.55) > 3 * rms(a.stems.near.l, 0.4, 0.55));
	assert.throws(() => example([], { design: { textureHz: 99000 } }));
	assert.throws(() => example([], { design: { decayMs: 0 } }));
});

test('contacts are stable across unrelated edits, share headroom, and release the music', () => {
	const { tl, music } = example([tap(0.5), tap(0.51), tap(1.6)]);
	const plans = treatments(tl, music, tl.heard)!;
	const curve = focusCurve(tl.heard, plans, SR * 2)!;
	assert.ok(plans[1].trim < plans[0].trim && plans[2].trim > 0.999);
	assert.ok(curve[SR / 2] < 0.9);
	assert.equal(curve[SR], 1);
	const edited = treatments(tl, music, [tap(0.25), ...tl.heard])!;
	assert.equal(edited[3].seed, plans[2].seed);
	const off = treatments(tl, { ...music, design: { focus: 0 } }, tl.heard)!;
	assert.ok(focusCurve(tl.heard, off, 2 * SR)!.every(v => v === 1));
});

test('material changes the attack, but preserves contact time and a silent stationary path', () => {
	const { tl, music } = example([tap(0.5), { at: 1.2, kind: 'rub', of: 'cloth', speed: [0, 0, 0], rate: 6, gain: 1, x: [0.5] }], { style: { look: 'sketchbook' } });
	const xs = ['ink', 'thread', 'craft', 'print', 'mechanical', 'liquid', 'interface'].map(character => {
		const { near } = scoreToPicture(tl, { ...music, design: { character: character as SoundDesign['character'] } }).stems;
		assert.ok(near.l.every(Number.isFinite));
		assert.equal(rms(near.l, 0, 0.5), 0);
		assert.ok(rms(near.l, 0.5, 0.51) > 0.01);
		assert.equal(rms(near.l, 1.25, 1.65), 0);
		return rms(near.l, 0.5, 0.57);
	});
	assert.equal(new Set(xs).size, xs.length);
});

test('a supplied beat ducks for a contact; dry room setting and the next room stay independent', () => {
	const { tl, music } = example([tap(0.5)], { shot: { palette: 'cloth', design: { space: 0 } }, next: { palette: 'hall' } });
	const track = silence(4);
	track.l.fill(1); track.r.fill(1);
	const bus = overBeat(tl, track, harmony(tl, music), music);
	assert.ok(track.l[SR / 2] < 0.88);
	assert.equal(track.l[SR / 2], track.r[SR / 2]);
	assert.ok(rms(bus.l, 1, 1.25) < 1e-7);
	assert.ok(rms(bus.l, 3, 3.25) > 1e-6);
});

test('the beat arrangement follows the selected material with identical key and repeatable samples', () => {
	const { tl, music } = example([]);
	const play = (character: SoundDesign['character']) => compose(tl, { ...music, design: { character } });
	const a = play('thread'), b = play('mechanical');
	assert.equal(a.key, b.key);
	assert.deepEqual(a.music.l, play('thread').music.l);
	assert.notDeepEqual(a.music.l, b.music.l);
});

test('a silent master has no residue and concurrent auditions share the finished WAV', async () => {
	const { tl, music } = example([], { marks: { silence: [[0, 2]] } });
	const [a, b] = await Promise.all([mix(tl, music), mix(tl, music)]);
	assert.equal(a.path, b.path);
	assert.equal(a.peakDb, -Infinity);
});

test('beat hush keeps featured notes, silence mutes even dry alerts, and the AAC master stays safe', async () => {
	const tmp = tempDir();
	try {
		const { tl, music } = example([tap(0.2), tap(1.25)], { marks: { hush: [[0, 0.7]], silence: [[1, 1.7]] } });
		tl.cues.push({ kind: 'alert', t: 1.12, gain: 1, pan: 0 });
		const m = await mix(tl, music);
		const raw = await ffmpeg(['-i', m.path, '-f', 'f32le', '-ac', '1', '-']);
		const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
		assert.equal(x.length, 2 * SR);
		assert.ok(rms(x, 0.2, 0.3) > 0.002);
		assert.equal(rms(x, 1.1, 1.6), 0);
		const out = join(tmp.dir, 'test.m4a');
		await ffmpeg(['-i', m.path, ...AAC, out]);
		assert.ok(loudness(out).peakDb <= -1);
		const changed = { ...tl, shots: tl.shots.map(s => ({ ...s, design: { detail: 0 } })) };
		assert.notEqual((await mix(changed, music)).path, m.path);
	} finally { await tmp.clean(); }
});
