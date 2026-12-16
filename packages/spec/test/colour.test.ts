import assert from 'node:assert/strict';
import test from 'node:test';
import { chromaOf, COLOUR, grounds, hueGradients, paletteProblems } from '../src/index.ts';

test('the violet-and-neon pair and coloured inks are refused; an owned brand only gets warnings', () => {
	const slop = { primary: '#7C5CFF', accent: '#3DF5C4', ink: '#1B1230', paper: '#F5F3FF' };
	const found = paletteProblems(slop);
	assert.ok(found.some((p) => p.colour === 'accent' && p.level === 'error'), 'violet with neon mint');
	assert.ok(found.some((p) => p.colour === 'ink' && p.level === 'error'), 'a purple ink');
	const fix = found.find((p) => p.colour === 'ink')!.fix.match(/#[0-9A-F]{6}/)![0];
	assert.ok(chromaOf(fix) <= COLOUR.inkChroma + 0.005, 'the suggested ink is neutral');
	assert.ok(paletteProblems(slop, true).every((p) => p.level === 'warning'), 'owned colours only warn');
	assert.deepEqual(paletteProblems({ primary: '#2440D8', accent: '#9DB0FF', ink: '#0F1115', paper: '#F6F6F4' }), [], 'one hue, its tint and neutrals');
});

test('grounds are neutral paper and ink, and the brand colour as it is', () => {
	const g = grounds({ primary: '#FF5A5F', ink: '#1B1230', paper: '#F5F3FF' });
	assert.ok(chromaOf(g.ink) <= COLOUR.inkChroma + 0.005 && chromaOf(g.paper) <= COLOUR.paperChroma + 0.005);
	assert.equal(g.brand, '#FF5A5F');
});

test('a CSS gradient through several hues is found; light to dark in one hue is not', () => {
	assert.equal(hueGradients('background: linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)').length, 1);
	assert.equal(hueGradients("style={{ background: `radial-gradient(circle, rgba(99,102,241,0.6), rgb(6, 182, 212))` }}").length, 1);
	assert.equal(hueGradients('linear-gradient(180deg, #2440D8, #101A5C)').length, 0, 'one hue, light to dark');
	assert.equal(hueGradients('linear-gradient(#ffffff, #f2f2f2)').length, 0, 'neutrals');
});
