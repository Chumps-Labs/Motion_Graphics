import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { brandHues, CAMERAS, chromaOf, compile, CUTS, filmFor, LOOKS, lookOf, MEDIA, PACES, parseWith, resolveLook, TEXTURES, TYPES, Video, WORLDS, worldGrounds, type LookId, type Practice } from '../src/index.ts';

const sheet = (film: string) => new URL(`../../../docs/research/sheets/${film}.md`, import.meta.url);

/** A craft from outside launch films counts as studied when its chapter says where it was learnt. */
const studied = (p?: Practice) => { const chapter = readFileSync(new URL('../../../docs/research/media.md', import.meta.url), 'utf8').split(/^## /m).find((c) => c.toLowerCase().startsWith(`${p}\n`)); return !!chapter && (p === 'own' || (chapter.match(/\]\(https?:/g) ?? []).length >= 2); };

test('every look and every option comes from real films in the research, at least two each, or from a craft we studied', () => {
	for (const [k, t] of Object.entries({ ...MEDIA, ...WORLDS, ...TYPES, ...PACES, ...CUTS, ...CAMERAS, ...TEXTURES }) as [string, { from: string[]; practice?: Practice }][]) {
		if (k === 'classic' || k === 'bold-left') continue;
		assert.ok(t.from.length >= 2 || studied(t.practice), `${k} comes from ${t.from.length} film and no studied craft`);
		for (const f of t.from) assert.ok(existsSync(sheet(f)), `${k}: no research sheet for ${f}`);
	}
	for (const [id, l] of Object.entries(LOOKS) as [string, { from: { film: string }[]; practice?: Practice }][]) {
		assert.ok(l.from.length >= 3 || studied(l.practice), `${id} comes from ${l.from.length} films and no studied craft`);
		for (const f of l.from) assert.ok(existsSync(sheet(f.film)), `${id}: no research sheet for ${f.film}`);
	}
	// Looks that differ: no two share every dimension, and they are not all made of the same thing.
	const keys = Object.values(LOOKS).map((l) => [l.medium, l.world, l.type, l.pace, l.cut, l.camera, l.texture].join('|'));
	assert.equal(new Set(keys).size, keys.length);
	assert.ok(new Set(Object.values(LOOKS).map((l) => l.medium)).size >= 6, 'the looks are made of at least six different things');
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

test('no look is the house style: a film that asks for nothing gets nothing of the films that went well', () => {
	const plain = resolveLook({});
	assert.equal(plain.ids.medium, 'screen');
	const video = parseWith(Video, { spec: 1, title: 'T', shots: [{ id: 'a', type: 'statement', beats: 4, lines: ['One'] }] });
	assert.equal(video.music.score, 'beat', 'a score written to picture is a choice');
	assert.equal(video.music.palette, undefined, 'the sound belongs to what the film is made of');
	assert.equal(video.style.look, undefined);
	// The look of the launch film the owner liked is one among many, and shares its medium with others.
	assert.ok(Object.keys(LOOKS).length >= 16 && LOOKS.machined.medium === 'object' && LOOKS['warm-material'].medium === 'object');
});

test('what a film is made of can be swapped, or be something the library has never heard of', () => {
	assert.equal(resolveLook({ look: 'playful', mix: { medium: 'ink' } }).medium.hand, 12);
	const own = resolveLook({ look: 'sketchbook', mix: { medium: 'own' } });
	assert.equal(own.medium.tones, 'any', 'the checks judge no style they do not know');
	assert.ok(!own.medium.builtIn, 'its own scenes draw it');
	for (const [id, m] of Object.entries(MEDIA)) assert.ok(m.tells.length > 20 && m.breaks.length > 20 && m.heard.length > 10, `${id} says what makes it believable, what breaks it and how it sounds`);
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

test('a film can change its style from shot to shot: a shot with a look of its own has its own medium, grounds and colours, and the others keep the film\'s', () => {
	const brand = { name: 'Even', logo: 'logo.svg', colours: { primary: '#E8590C', accent: '#1F6FEB', ink: '#111111', paper: '#FAFAFA' }, fonts: { display: 'Instrument Sans' as const, body: 'Inter' as const } };
	const video = parseWith(Video, { spec: 1, title: 'T', style: { look: 'gallery', mix: { pace: 'burst' } }, shots: [
		{ id: 'a', type: 'statement', beats: 4, lines: ['One'] },
		{ id: 'b', type: 'statement', beats: 4, lines: ['Two'], style: { look: 'print-shop', colours: { primary: '#1A37B4' }, palette: 'hall' } },
		{ id: 'c', type: 'statement', beats: 4, lines: ['Three'], style: { mix: { world: 'void' } } },
	] });
	const tl = compile(video, '16:9', { brand, screens: {} });
	const [a, b, c] = tl.shots;
	assert.equal(a.own, undefined, 'a shot that asks for nothing is in the film\'s look');
	assert.equal(lookOf(tl, a).id, 'gallery');
	assert.deepEqual([lookOf(tl, b).id, lookOf(tl, b).ids.medium, lookOf(tl, b).ids.pace], ['print-shop', 'print', 'steady'], 'a look of its own is whole: the film\'s mix does not leak into it');
	assert.deepEqual([lookOf(tl, c).id, lookOf(tl, c).ids.world, lookOf(tl, c).ids.pace], ['gallery', 'void', 'burst'], 'a mix of its own starts from the film\'s');
	assert.equal(c.backdrop, 'ink', 'it stands on its own world\'s ground');
	const seen = filmFor(tl, b);
	assert.deepEqual([seen.brand.colours.primary, seen.brand.colours.accent, seen.look.id], ['#1A37B4', '#1F6FEB', 'print-shop']);
	assert.equal(filmFor(tl, a), tl);
	assert.equal(b.palette, 'hall');
});
