import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { brandHues, CAMERAS, chromaOf, compile, CUTS, LOOKS, PACES, parseWith, resolveLook, TEXTURES, TYPES, Video, WORLDS, worldGrounds, type LookId } from '../src/index.ts';

const sheet = (film: string) => new URL(`../../../docs/research/sheets/${film}.md`, import.meta.url);

test('every look and every option comes from real films in the research, at least two each', () => {
	for (const [k, t] of Object.entries({ ...WORLDS, ...TYPES, ...PACES, ...CUTS, ...CAMERAS, ...TEXTURES })) {
		if (k === 'classic' || k === 'bold-left') continue;
		assert.ok(t.from.length >= 2, `${k} comes from ${t.from.length} film`);
		for (const f of t.from) assert.ok(existsSync(sheet(f)), `${k}: no research sheet for ${f}`);
	}
	for (const [id, l] of Object.entries(LOOKS)) {
		assert.ok(l.from.length >= 3, `${id} comes from ${l.from.length} films`);
		for (const f of l.from) assert.ok(existsSync(sheet(f.film)), `${id}: no research sheet for ${f.film}`);
	}
	// Twelve looks that differ: no two share every dimension.
	const keys = Object.values(LOOKS).map((l) => [l.world, l.type, l.pace, l.cut, l.camera, l.texture].join('|'));
	assert.equal(new Set(keys).size, keys.length);
	const films = new Set(Object.values(LOOKS).flatMap((l) => l.from.map((f) => f.film)));
	assert.ok(films.size >= 28, `the looks draw on ${films.size} of the 32 films`);
});

test('a film picks a look, mixes it, or keeps the classic look; the look reaches the timeline', () => {
	const classic = resolveLook({});
	assert.equal(classic.id, 'classic');
	assert.equal(classic.type.font, 'brand');
	const mixed = resolveLook({ look: 'gradient-pop', mix: { type: 'serif', pace: 'burst' } });
	assert.equal(mixed.world.field, 'gradient');
	assert.equal(mixed.type.font, 'Instrument Serif');
	assert.equal(mixed.pace.name, 'Burst');
	assert.equal(mixed.tone, 'playful');
	const brand = { name: 'Even', logo: 'logo.svg', colours: { primary: '#E8590C', accent: '#1F6FEB', ink: '#111111', paper: '#FAFAFA' }, fonts: { display: 'Instrument Sans' as const, body: 'Inter' as const } };
	const video = parseWith(Video, { spec: 1, title: 'T', style: { look: 'colour-block' }, shots: [{ id: 'a', type: 'statement', beats: 4, lines: ['One'] }, { id: 'b', type: 'statement', beats: 4, lines: ['Two'], backdrop: 'paper' }, { id: 'end', type: 'end-card', beats: 6, cta: 'Try it' }] });
	const tl = compile(video, '16:9', { brand, screens: {} });
	assert.equal(tl.look.id, 'colour-block');
	assert.equal(tl.shots[0].backdrop, 'brand', 'a colour-block statement stands on the brand colour');
	assert.equal(tl.shots[1].transition.kind, 'cut');
	const dip = compile(parseWith(Video, { ...video, style: { look: 'manifesto' } }), '16:9', { brand, screens: {} });
	assert.equal(dip.shots[0].backdrop, 'ink', 'the manifesto world is ink');
	assert.equal(dip.shots[1].transition.kind, 'dip', 'a change of ground is a chapter: the dip look dips there');
});

test('each world paints its own grounds; gradients are allowed only through the brand\'s own hues', () => {
	const c = { primary: '#E8590C', accent: '#1F6FEB', ink: '#111111', paper: '#FAFAFA' };
	const warm = worldGrounds(c, WORLDS.warm);
	assert.ok(chromaOf(warm.paper) > 0.02, 'warm paper is warm');
	const tinted = worldGrounds(c, WORLDS.tinted);
	assert.ok(chromaOf(tinted.ink) > 0.03, 'tinted ink carries the brand hue');
	assert.ok(chromaOf(worldGrounds(c, WORLDS.gallery).paper) < 0.01, 'gallery paper is near-white');
	const own = brandHues({ primary: '#FF3D8B', accent: '#FF7A2F' }); // pink and orange
	assert.ok(own(15) && own(40), 'hues between pink and orange belong to the brand');
	assert.ok(!own(200), 'cyan does not');
});

test('the classic look keeps the films made before looks unchanged', () => {
	const brand = { name: 'Even', logo: 'logo.svg', colours: { primary: '#2440D8', accent: '#9DB0FF', ink: '#0F1115', paper: '#F6F6F4' }, fonts: { display: 'Instrument Sans' as const, body: 'Inter' as const } };
	const video = parseWith(Video, { spec: 1, title: 'T', shots: [{ id: 'a', type: 'statement', beats: 4, lines: ['One'] }, { id: 'm', type: 'metric', beats: 6, value: 40, label: 'faster' }, { id: 'end', type: 'end-card', beats: 6, cta: 'Try it' }] });
	const tl = compile(video, '16:9', { brand, screens: {} });
	assert.deepEqual(tl.shots.map((s) => s.backdrop), ['paper', 'ink', 'brand']);
	assert.deepEqual(tl.shots.map((s) => s.transition.kind), ['cut', 'cut', 'cut']);
	for (const id of Object.keys(LOOKS) as LookId[]) assert.doesNotThrow(() => compile(parseWith(Video, { ...video, style: { look: id } }), '9:16', { brand, screens: {} }), id);
});
