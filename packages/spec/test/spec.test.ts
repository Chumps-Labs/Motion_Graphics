import assert from 'node:assert/strict';
import test from 'node:test';
import { Brand, checkReferences, compile, is3d, diffLines, frameRegion, frameFor, Format, mixCamera, parseVideo, parseWith, SpecError, through, toStage, videoJsonSchema, windowRect, type Screen } from '../src/index.ts';

const brand = parseWith(Brand, { name: 'Testly', logo: 'logo.svg', colours: { primary: '#1B34E8', accent: '#FFC62E', ink: '#0D1330', paper: '#F4F6FC' } });
const region = (name: string, x: number, y: number, w: number, h: number) => ({ name, rect: { x, y, w, h }, pic: { x, y, w, h }, layer: `${name}.png` });
const screen: Screen = { name: 'home', width: 1440, height: 900, scale: 3, base: 'base.png', texts: [], regions: [region('menu', 0, 0, 240, 900), region('save-button', 1200, 30, 200, 50), region('chart', 280, 300, 700, 400)] };
const screens = { home: screen, saved: { ...screen, name: 'saved' } };
const raw = {
	spec: 1, title: 'T', formats: ['16:9', '9:16'], music: { bpm: 113 },
	shots: [
		{ id: 'hook', type: 'statement', beats: 4, lines: ['Ship *faster*'] },
		{ id: 'app', type: 'ui', beats: 12, screen: 'home', caption: 'One click', actions: [{ click: 'save-button', to: 'saved' }, { zoom: 'chart' }] },
		{ id: 'end', type: 'end-card', beats: 8, cta: 'Try it' },
	],
};
const problems = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof SpecError) return e.problems; throw e; } assert.fail('expected a SpecError'); };

test('errors say where, what and how to fix it', () => {
	const typo = problems(() => parseVideo({ ...raw, shots: [{ id: 'a', type: 'statement', beats: 4, lines: ['Hi'], colour: 'red' }] }));
	assert.equal(typo[0].path, 'shots[0]');
	assert.match(typo[0].fix!, /remove "colour"/);
	const name = problems(() => parseVideo({ ...raw, shots: [{ id: 'a', type: 'ui', beats: 4, screen: 'home', actions: [{ zoom: 'chrat' }] }] }, screens));
	assert.deepEqual(name, [{ path: 'shots[0].actions[0].zoom', problem: 'screen "home" has no region "chrat"', fix: 'did you mean "chart"?' }]);
	assert.equal(checkReferences(parseVideo({ ...raw, shots: [raw.shots[0], raw.shots[0]] }), screens)[0].path, 'shots[1].id');
});

test('cuts land on the beat, to the frame, without drifting', () => {
	const tl = compile(parseVideo(raw, screens), '16:9', { brand, screens });
	const beat = 60 / 113;
	[0, 4, 16].forEach((b, i) => {
		assert.ok(Math.abs(tl.shots[i].start - b * beat) <= 0.5 / 30 + 1e-9);
		assert.ok(Math.abs(tl.shots[i].start * 30 - Math.round(tl.shots[i].start * 30)) < 1e-6);
	});
	assert.equal(tl.frames, Math.round(24 * beat * 30));
	assert.ok(tl.cues.every((c, i, all) => c.t >= 0 && (!i || c.t >= all[i - 1].t)));
});

test('a click makes a sound and changes the screen just after it', () => {
	const tl = compile(parseVideo(raw, screens), '16:9', { brand, screens });
	const ui = tl.shots[1];
	assert.equal(ui.type, 'ui');
	if (ui.type !== 'ui') return;
	const click = tl.cues.find((c) => c.kind === 'click')!;
	assert.ok(Math.abs(click.t - (ui.start + ui.presses[0].land + 0.1)) < 0.02);
	const swap = ui.start + ui.screens[1].at - click.t;
	assert.ok(swap > 0.05 && swap < 0.2);
});

for (const format of Format.options) {
	test(`${format}: a zoomed region fits the focus area, and buttons are in view when clicked`, () => {
		const f = frameFor(format);
		const win = windowRect(f, 1440, 900, true);
		const r = toStage(win, 1440, screen.regions[2].rect);
		const seen = through(f, frameRegion(f, r, 3), r);
		assert.ok(seen.x >= f.focus.x - 1 && seen.x + seen.w <= f.focus.x + f.focus.w + 1 && seen.y >= f.focus.y - 1 && seen.y + seen.h <= f.focus.y + f.focus.h + 1);
		const tl = compile(parseVideo(raw, screens), format, { brand, screens });
		const ui = tl.shots[1];
		if (ui.type !== 'ui') return assert.fail();
		const press = ui.presses[0];
		const cam = ui.moves.filter((m) => m.at <= press.at).at(-1)?.to ?? { cx: f.w / 2, cy: f.h / 2, z: 1 };
		const at = through(f, cam, { x: press.x, y: press.y, w: 0, h: 0 });
		assert.ok(at.x > 0 && at.x < f.w && at.y > f.caption.y + f.caption.h * 0.8 && at.y < f.h, `cursor at ${Math.round(at.x)},${Math.round(at.y)}`);
	});
}

test('a group works as a target, and a change ripples out from the click, card before rows', () => {
	const row = (i: number, v: string) => ({ ...region(`row-${i}`, 300, 400 + i * 60, 600, 60), group: 'rows', layer: `row-${i}-${v}.png` });
	const list = (v: string) => [region('save-button', 1200, 30, 200, 50), { ...region('list', 300, 340, 600, 400), group: 'rows', layer: `list-${v}.png` }, row(1, v), row(2, v), row(3, v), region('menu', 0, 0, 240, 900)];
	const both = { home: { ...screen, regions: list('a') }, saved: { ...screen, name: 'saved', regions: list('b') } };
	const v = parseVideo({ ...raw, shots: [{ id: 'app', type: 'ui', beats: 12, screen: 'home', actions: [{ click: 'save-button', to: 'saved' }, { zoom: 'rows' }] }] }, both);
	const ui = compile(v, '16:9', { brand, screens: both }).shots[0];
	if (ui.type !== 'ui') return assert.fail();
	assert.deepEqual(ui.screens[1].order, ['list', 'row-1', 'row-2', 'row-3'], 'unchanged regions stay out of it');
	assert.deepEqual(ui.moves.at(-1)!.spot, ['list', 'row-1', 'row-2', 'row-3']);
});

test('a camera move starts and ends exactly where it should', () => {
	const [a, b] = [{ cx: 960, cy: 540, z: 1 }, { cx: 400, cy: 800, z: 2.4 }];
	for (const [p, want] of [[0, a], [1, b]] as const) for (const k of ['cx', 'cy', 'z'] as const) assert.ok(Math.abs(mixCamera(a, b, p)[k] - want[k]) < 1e-6);
});

test('the JSON Schema covers every shot type', () => {
	const text = JSON.stringify(videoJsonSchema());
	for (const t of ['statement', 'ui', 'ui-layers', 'metric', 'clip', 'code', 'device', 'end-card']) assert.ok(text.includes(`"${t}"`));
});

test('a custom shot brings its own sounds and music, at the right time, and any shot can choose its transition', () => {
	const v = parseVideo({ ...raw, shots: [raw.shots[0], { id: 'own', type: 'custom', beats: 4, scene: 'own', shows: 'A ball drops.', transition: 'cut' }, raw.shots[2]] }, screens);
	const tl = compile(v, '16:9', { brand, screens, scenes: { key: 'scenes-x.js', hashes: { own: 'abc' } }, told: { own: { cues: [{ kind: 'drop', at: 0.5, x: 1 }], music: { hush: [[0, 1]] } } } });
	const own = tl.shots[1];
	assert.ok(own.type === 'custom' && own.code === 'abc' && own.music.hush?.length === 1);
	assert.deepEqual([own.transition, tl.shots[2].transition.kind], [{ kind: 'cut', dur: 0 }, 'push']);
	const drop = tl.cues.find((c) => c.kind === 'drop')!;
	assert.equal(drop.t, own.start + 0.5);
	assert.equal(drop.pan, 0.4);
	assert.equal(tl.code, 'scenes-x.js');
});

test('a code change is shown line by line, with each removed line just above the line that replaces it', () => {
	assert.deepEqual(diffLines('a\nb\nc\nd', 'a\nB\nc\nd\ne').map((l) => `${l.kind === 'same' ? ' ' : l.kind === 'del' ? '-' : '+'}${l.text}`), [' a', '-b', '+B', ' c', ' d', '+e']);
	const tl = compile(parseVideo({ ...raw, shots: [{ id: 'c', type: 'code', beats: 8, before: 'x = 1', after: 'x = 2' }] }), '16:9', { brand, screens: {} });
	assert.ok(tl.cues.some((c) => c.kind === 'drop') && tl.cues.some((c) => c.kind === 'confirm'));
});

test('a film mixes 2D and 3D shot by shot: the device fits the screen, and the checks know what 3D can\'t do', () => {
	const phone: Screen = { ...screen, name: 'app', width: 390, height: 844 };
	const all = { ...screens, app: phone };
	const mixed = { ...raw, shots: [raw.shots[0], { id: 'hero', type: 'device', beats: 8, screen: 'home', move: 'open', lines: ['All in *one place*'] }, { id: 'mobile', type: 'device', beats: 6, screen: 'app' }, { id: 'end', type: 'end-card', beats: 8, cta: 'Try it', look: '3d' }] };
	const tl = compile(parseVideo(mixed, all), '16:9', { brand, screens: all });
	const [, hero, mobile, end] = tl.shots;
	assert.ok(hero.type === 'device' && hero.device === 'laptop' && hero.move === 'open', 'a desktop screen goes on a laptop');
	assert.ok(mobile.type === 'device' && mobile.device === 'phone' && mobile.move === 'rise', 'a mobile screen goes on a phone');
	assert.deepEqual(tl.shots.map(is3d), [false, true, true, true], 'the page loads the 3D kit for these');
	assert.ok(end.type === 'end-card' && end.look === '3d');
	assert.deepEqual(problems(() => parseVideo({ ...mixed, shots: [{ id: 'p', type: 'device', beats: 6, screen: 'app', move: 'open' }] }, all)).map((x) => x.path), ['shots[0].move']);
	assert.deepEqual(problems(() => parseVideo({ ...mixed, shots: [{ id: 'e', type: 'end-card', beats: 8, cta: 'Go', look: '3d', gather: 'home' }] }, all)).map((x) => x.path), ['shots[0].look']);
});

test('a number never shows rounded: 3.5 needs a decimal', () => {
	const shots = [{ id: 'm', type: 'metric', beats: 8, value: 3.5, from: 72, label: 'hours to close a month' }];
	assert.deepEqual(problems(() => parseVideo({ ...raw, shots }, screens)).map((p) => [p.path, p.fix]), [['shots[0].value', 'set decimals to 1']]);
	assert.doesNotThrow(() => parseVideo({ ...raw, shots: [{ ...shots[0], decimals: 1 }] }, screens));
});
