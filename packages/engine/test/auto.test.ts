import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { compile, Spot, type Heard } from '@mgs/spec';
import { brandIn, video } from './helpers.ts';
import { tempDir } from '../src/env.ts';
import { filter, peakOf, silence, SR, writeWav } from '../src/sound/dsp.ts';
import { ACTIONS, dub, spot } from '../src/sound/production.ts';
import { collection } from '../src/sound/collection.ts';
import { recordings, resolveAction, standIn } from '../src/sound/actions.ts';
import { mix } from '../src/sound/mix.ts';

function film(events: Spot[], heard: Heard[] = []) {
	const tmp = tempDir();
	try {
		const v = video({ music: { score: 'auto', bpm: 120 }, shots: [
			{ type: 'custom', id: 'test', scene: 'test', shows: 'Product closeup', beats: 8, style: { foley: events } },
		] });
		const tl = compile(v, '16:9', { brand: brandIn(tmp.dir).brand, screens: {},
			told: { test: { cues: [], music: {}, heard } } });
		return { tl, music: v.music };
	} finally { void tmp.clean(); }
}

const event = (action: string, at = 0.2) => ({ action, at });
const energy = (a: Float32Array) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);

test('physical action wins over brand or material, decorative changes and unknown IDs stay unmatched', () => {
	const cases: Record<string, string> = {
		'desk fan dial clicks into a notch': 'washer.detent',
		'chef pours rice into a processor': 'grain.pour',
		'ceramic lid settles onto its base': 'glass.clink',
		'cork stopper comes out of a glass oil cruet': 'cap.pop',
		'vacuum bag valve releases trapped air': 'air.jet',
		'watchmaker winds the crown': 'washer.detent',
		'pen tip taps paper': 'surface.tap',
		'pen writing on paper': 'ink.write',
		'electric rotor blades spinning up': 'rotor.whir',
		'cycling helmet buckle clicks shut': 'clasp.latch',
		'light spritz of face toner': 'pump.spray',
		'steam iron button pressed': 'switch.click',
		'mill grinds fresh pepper': 'mill.grind',
		'small clock hand ticks': 'clock.tick',
	};
	for (const [text, action] of Object.entries(cases)) {
		assert.ok(ACTIONS.includes(action));
		assert.equal(resolveAction(text, ACTIONS, []), action, text);
	}
	for (const text of ['noiseless dial turn', 'a drop of serum spreads across a glass slide', 'lens darkens',
		'camera rotates around the bottle', 'logo moves down', 'a glowing ribbon of light', 'flux.cap', 'silicone tray flexes'])
		assert.equal(resolveAction(text, ACTIONS, []), undefined, text);
});

test('a sound that is only the nearest there is says what it really is, and a hopeless one stays silent', () => {
	assert.deepEqual(recordings().map(r => r.action).sort(), [...ACTIONS].sort(), 'every recording says what it is');
	// Asked for by name, or for the very thing that was recorded.
	const right = ['clock.tick', 'small clock hand ticks', 'desk fan spins up', 'coffee pours into a cup', 'dial clicks into a notch', 'pages turn', 'keyboard typing', 'book lands on the table'];
	for (const text of right) assert.equal(standIn(text, resolveAction(text, ACTIONS, [])!), undefined, text);
	// Something else plays: close enough at times, but never without saying so.
	for (const [text, is] of Object.entries({ 'car door slams': 'a washing machine door closing', 'camera shutter clicks': 'a small switch', 'basketball hits the floor': 'a paperback dropped on a floor', 'rocket engine starts': 'an electric hand mixer running' }))
		assert.equal(standIn(text, resolveAction(text, ACTIONS, [])!), is, text);
	for (const text of ['live stream starts', 'fans cheer as the match starts', 'a new type of shoe', 'laptop lid closes', 'rain hits the window', 'burst of confetti'])
		assert.equal(resolveAction(text, ACTIONS, []), undefined, text);
	const { tl, music } = film([event('car door slams'), event('washer.door', 0.8), event('small clock hand ticks', 1.2)]);
	assert.deepEqual(spot(tl, music, []).near, [{ at: 0.2, description: 'car door slams', action: 'washer.door', plays: 'a washing machine door closing' }]);
	// A project's own recording is what it asked for.
	assert.deepEqual(spot(tl, music, [{ action: 'washer.door', path: 'own.wav' }]).near, []);
});

test('unknowns are listed, muted controls stay silent, contact counters are independent', () => {
	const { tl, music } = film([event('focus dial clicks'), event('glass taps', 0.4), event('knob clicks', 0.7), event('ice tray flexes', 1)]);
	const { events, unmatched, cues } = spot(tl, music, []);
	assert.deepEqual(unmatched, [{ at: 1, description: 'ice tray flexes' }]);
	assert.deepEqual(events.map(e => e.take?.file), ['room-quiet-1.wav', 'washer-dial-1.wav', 'glass-clink-1.wav', 'washer-dial-2.wav']);
	assert.equal(cues.length, 0);
	assert.throws(() => spot({ ...tl, cues: tl.cues.slice(-1) }, music, []), /No matching/);
	assert.throws(() => spot(tl, music, [], true), /track/);
	assert.throws(() => spot(tl, { ...music, score: 'foley' }, []), /No recording/);
	assert.throws(() => spot(film([{ ...event('fan spinning'), motion: [0, 1] }]).tl, music, []), /duration/);
	assert.equal(Spot.safeParse({ ...event('cap pops'), motion: [0, 2] }).success, false);
});

test('drawing gestures need no sound file, inherit speed and do not double a directed shot', () => {
	const gestures: Heard[] = [
		{ kind: 'strike', at: 0.1, of: 'glass', x: 0.2, z: 0.8, size: 0.6, force: 0.4, ring: 1, gain: 1 },
		{ kind: 'rub', at: 1, rate: 3, of: 'pencil', x: [0.5, 0.5, 0.8], speed: [0, 3, 0], gain: 1 },
	];
	const { tl, music } = film([], gestures);
	const { events } = spot(tl, music, []);
	assert.deepEqual(events.map(e => e.key), ['room.quiet', 'glass.clink', 'graphite.scratch']);
	assert.deepEqual(events[2].cue.recording?.motion, [0, 1, 0]);
	assert.deepEqual(spot(film([event('click')], gestures).tl, music, []).events.map(e => e.key), ['room.quiet', 'switch.click']);
});

test('automatic rotor layers obey speed, pause and stop, including crossfades across a loop', async () => {
	const speed = [0, 1, 0, 0, 1, 1];
	const { tl, music } = film([{ ...event('desk fan motor starts', 0), duration: 6, motion: speed }]);
	const { events } = spot(tl, music, []);
	const layers = events.filter(e => e.key !== 'room.quiet');
	assert.deepEqual(layers.map(e => e.key), ['rotor.whir', 'air.flow']);
	for (const e of layers) assert.deepEqual(e.cue.recording?.motion, speed);
	const out = silence(7);
	await dub(out, layers, tl, music);
	assert.ok(energy(out.l.slice(SR, SR * 1.2)) > 0.01);
	assert.ok(energy(out.l.slice(2.6 * SR, 3.4 * SR)) < 1e-8);
	assert.ok(energy(out.l.slice(5 * SR, 5.9 * SR)) > 0.01);
	assert.ok(out.l.slice(6 * SR).every(v => v === 0) && out.l.every(Number.isFinite));
	const custom = spot(tl, music, [{ action: 'air.flow', path: 'my-flow.wav', loop: true }]);
	assert.equal(custom.events.find(e => e.key === 'air.flow')?.file, 'my-flow.wav');
	const overlap = film([{ ...event('fan spins up'), duration: 3 }, { ...event('airflow'), duration: 3 }]);
	const plan = spot(overlap.tl, music, []).events;
	assert.equal(plan.filter(e => e.key === 'air.flow').length, 1);
	assert.equal(plan.find(e => e.key === 'rotor.whir')?.cue.recording?.motion?.[0], 0);
});

test('sharpness is independent of prominence, sparse details keep headroom', async () => {
	const sample = async (desc: string, role: 'hero' | 'detail') => {
		const { tl, music } = film([{ ...event(desc), role }]);
		const out = silence(1);
		await dub(out, spot(tl, music, []).events.filter(e => e.key !== 'room.quiet'), tl, music);
		return out;
	};
	const sharp = await sample('sharp metal button clicks', 'detail');
	const soft = await sample('soft padded button clicks', 'detail');
	const hero = await sample('sharp metal button clicks', 'hero');
	const bright = (x: typeof hero) => energy(filter(x.l, 'high', 5500)) / energy(x.l);
	assert.ok(bright(sharp) > bright(soft));
	assert.ok(peakOf(sharp) < 0.45 * peakOf(hero));
	const { tl, music } = film([event('small button clicks')]);
	const rendered = await mix(tl, music);
	assert.ok(rendered.lufs < -23 && rendered.peakDb < -5);
});

test('a shared pack serves previously unknown actions by filename and only decodes selected files', async () => {
	const tmp = tempDir();
	try {
		const dir = join(tmp.dir, 'workshop');
		mkdirSync(dir);
		const noise = silence(0.2);
		noise.l[3600] = noise.r[3600] = 0.8;
		writeWav(join(dir, 'sail_tears_01.wav'), noise);
		writeWav(join(dir, 'sail_tears_02.wav'), noise);
		writeFileSync(join(dir, 'winch_run_loop.flac'), '');
		assert.deepEqual(collection(tmp.dir), []);
		writeFileSync(join(dir, 'collection.json'), JSON.stringify({ source: 'recorded for tests', licence: 'own' }));
		const assets = collection(tmp.dir);
		assert.equal(assets.length, 3);
		assert.equal(resolveAction('sail tearing', ACTIONS, assets), 'sail.tears');
		assert.equal(assets.find(a => a.action === 'winch.run')?.loop, true);
		const { tl, music } = film([event('sail tears'), event('sail tears', 0.8)]);
		const { events } = spot(tl, music, assets);
		assert.equal(events[1].own?.collection?.name, 'workshop');
		assert.notEqual(events[1].file, events[2].file);
		assert.ok((await mix(tl, music, assets)).peakDb <= -1);
	} finally { await tmp.clean(); }
});
