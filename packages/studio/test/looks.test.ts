import assert from 'node:assert/strict';
import test from 'node:test';
import { compile, LOOKS, MEDIA, parseWith, Video } from '@mgs/spec';
import { builtInLooks, checkTimeline, cleanMix, codex, craftGuide, followsPlan, guide, guidedPlan, holdsFor, lookMenu, looksGuide, looksOf, sameAgain, shuffledLooks } from '../src/index.ts';

test('the look menu has no fixed order, and a mix keeps only real options', () => {
	let seed = 1;
	const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const orders = new Set(Array.from({ length: 6 }, () => shuffledLooks(random).join(',')));
	assert.ok(orders.size > 1, 'the looks come in different orders');
	for (const o of orders) assert.equal(o.split(',').length, Object.keys(LOOKS).length);
	assert.deepEqual(cleanMix({ type: 'serif', pace: 'nonsense', world: 'classic', colour: 'red' }), { type: 'serif' });
	assert.equal(cleanMix({}), undefined);
	assert.match(looksGuide(), /gradient-pop/);
});

test('the codex holds a film to its own look: one style\'s habits reach only the films in that style', () => {
	const neutral = codex().find((e) => e.id === 'neutral-world')!;
	assert.ok(neutral.looks && !neutral.looks.includes('gradient-pop'), 'a neutral world is not the law for gradient pop');
	assert.ok(holdsFor(neutral, 'gallery') && !holdsFor(neutral, 'gradient-pop'));
	assert.doesNotMatch(craftGuide(['colour'], { look: 'gradient-pop' }), /### neutral-world/);
	assert.match(craftGuide(['colour'], { look: 'gradient-pop' }), /### gradient-field/);
	assert.match(craftGuide(['colour'], { look: 'gallery' }), /### neutral-world/);
	// Every look is guided by some entries of its own, from the films it comes from.
	for (const id of Object.keys(LOOKS)) assert.ok(codex().some((e) => e.looks?.includes(id as keyof typeof LOOKS)), `nothing in the codex is for ${id}`);
	assert.ok(!codex().some((e) => e.id === 'one-thing-travels'), 'a travelling motif is one through-line among several, not a rule');
});

test('a guided film must be the one its shot list planned, not a valid but empty one', () => {
	const video = parseWith(Video, { spec: 1, title: 'T', shots: [{ id: 'a', type: 'statement', beats: 6, lines: ['git push'] }, { id: 'b', type: 'code', beats: 6, before: 'x', after: 'x' }] });
	const problems = followsPlan(video, 9);
	assert.ok(problems.some((p) => /2 shots but your shot list has 9/.test(p)));
	assert.ok(problems.some((p) => /is 6 s long/.test(p)));
	assert.ok(problems.some((p) => /end-card/.test(p)));
	assert.ok(problems.some((p) => /before and after are the same/.test(p)));
});

test('a film that went well does not become the way films are made', () => {
	// What the launch film did is in the codex for films like it, and for them only; what made it good is for all.
	const entry = (id: string) => codex().find((e) => e.id === id)!;
	assert.deepEqual(entry('one-object-one-take').looks, ['machined', 'hardware-night']);
	for (const id of ['example-not-template', 'a-reason-for-each', 'sound-of-the-material', 'medium-first']) assert.equal(entry(id).looks, undefined, `${id} holds for every film`);
	assert.doesNotMatch(craftGuide(undefined, { look: 'sketchbook' }), /### one-object-one-take/);
	// Two films in a row in one look and medium are noticed; a third is asked about. Other projects only, and only when they match.
	const was = (look: string, project: string, medium?: string) => ({ look, project, ...(medium && { mix: { medium } as never }) });
	const twice = [was('machined', 'D:/b'), was('machined', 'D:/a')];
	assert.match(sameAgain('D:/c', 'machined', MEDIA.object.name, twice)!, /the last 2 films were made in this look too/);
	assert.equal(sameAgain('D:/c', 'sketchbook', MEDIA.ink.name, twice), undefined);
	assert.equal(sameAgain('D:/c', 'machined', MEDIA.ink.name, twice), undefined, 'the same look made of something else is another film');
	assert.equal(sameAgain('D:/b', 'machined', MEDIA.object.name, twice), undefined, 'a film is not compared with itself');
	assert.equal(sameAgain('D:/c', 'machined', MEDIA.object.name, [was('machined', 'D:/b'), was('gallery', 'D:/a')]), undefined);
});

test('a film of several styles counts as all of them, in the order they come', () => {
	const shot = (id: string, style?: object) => ({ id, type: 'statement', beats: 4, lines: ['One'], ...(style && { style }) });
	const film = (style: object, ...shots: object[]) => looksOf(parseWith(Video, { spec: 1, title: 'T', style, shots }));
	assert.deepEqual(film({ look: 'gallery', mix: { pace: 'burst' } }, shot('a')), { look: 'gallery', mix: { pace: 'burst' } });
	assert.equal(film({}, shot('a', { look: 'sketchbook' }), shot('b', { look: 'needlework' }), shot('c', { look: 'sketchbook' })).look, 'sketchbook + needlework');
	assert.equal(film({ look: 'gallery' }, shot('a'), shot('b', { look: 'needlework' })).look, 'gallery + needlework');
	const many = 'sketchbook + needlework', twice = [{ look: many, project: 'D:/b' }, { look: many, project: 'D:/a' }];
	assert.match(sameAgain('D:/c', many, MEDIA.screen.name, twice)!, /made in these looks too \(sketchbook \+ needlework\)/);
	assert.equal(sameAgain('D:/c', 'sketchbook', MEDIA.ink.name, twice), undefined);
});

test('any style can be made: the guide says how, and says what no plan without scenes can draw', async () => {
	const text = guide('style');
	for (const q of ['What is it made of', 'close up', 'What hand moves it', 'What lights it', 'How is type made in it', 'What does it sound like', 'laugh at']) assert.ok(text.includes(q), `the method asks "${q}"`);
	for (const id of Object.keys(MEDIA)) assert.ok(text.includes(`**${id}**`), `${id} is in the guide`);
	const able = builtInLooks();
	assert.ok(able.includes('gallery') && able.includes('gradient-pop') && !able.includes('sketchbook') && !able.includes('print-shop') && !able.includes('handmade'));
	assert.doesNotMatch(lookMenu(undefined, able), /^- sketchbook/m);
	assert.match(lookMenu(), /^- sketchbook/m);
	await assert.rejects(guidedPlan('nowhere', { style: 'sketchbook' }), /takes custom scenes/, 'it says so, rather than faking it');
});

test('a word that builds itself letter by letter is not six texts to read', () => {
	const tl = compile(parseWith(Video, { spec: 1, title: 'T', shots: [{ id: 'a', type: 'custom', beats: 8, scene: 'a', shows: 'x' }] }), '16:9', { brand: { name: 'Even', logo: 'logo.svg', colours: { primary: '#1B34E8', accent: '#1B34E8', ink: '#111111', paper: '#FAFAFA' }, fonts: { display: 'Instrument Sans', body: 'Inter' } }, screens: {}, scenes: { key: 'k', hashes: { a: 'h' } }, told: { a: { cues: [], music: {} } } } as never);
	const line = (text: string, from: number, to: number) => ({ runs: [{ text, em: false }], from, to, what: 'text', rest: from + 0.2 });
	const wrong = (lines: object[]) => checkTimeline(tl, { a: lines } as never).filter((f) => f.rule === 'reading-time').length;
	assert.equal(wrong([...'LAUNCH'].map((ch, i) => line(ch, i * 0.25, 3 - i * 0.2))), 0);
	assert.equal(wrong([line('Nine words that nobody can read in half a second', 1, 1.5)]), 1);
});

test('a sentence across one-word cards is read as one; a rushed line is still an error', () => {
	const brand = { name: 'Even', logo: 'logo.svg', colours: { primary: '#E8590C', accent: '#1F6FEB', ink: '#111111', paper: '#FAFAFA' }, fonts: { display: 'Instrument Sans' as const, body: 'Inter' as const } };
	const tl = compile(parseWith(Video, { spec: 1, title: 'T', style: { look: 'gradient-pop' }, shots: [{ id: 'a', type: 'custom', beats: 8, scene: 'a', shows: 'x' }] }), '16:9', { brand, screens: {} });
	const lines = (...l: [string, number, number][]) => ({ a: l.map(([text, from, to]) => ({ runs: [{ text, em: false }], from, to, what: 'text' })) });
	const reading = (w: ReturnType<typeof lines>) => checkTimeline(tl, w).filter((f) => f.rule === 'reading-time').length;
	assert.equal(reading(lines(['THIS', 0.5, 0.95], ['ONE', 1, 1.45], ['DOES', 1.5, 1.95], ['NOT.', 2, 2.5])), 0);
	assert.equal(reading(lines(['THIS', 0.5, 0.7], ['ONE', 0.75, 0.95], ['DOES', 1, 1.2], ['NOT.', 1.25, 1.45])) > 0, true, 'a fifth of a second is too short even for one word');
	assert.equal(reading(lines(['one long line nobody can read', 0.5, 1])), 1);
	assert.equal(reading(lines(['Alone', 0.5, 0.9])), 1, 'a word on its own has to be found first');
});
