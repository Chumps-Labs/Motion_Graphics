import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import test from 'node:test';
import { judge, parseRef } from '../src/index.ts';

test('only licences that allow selling pass, and CC-BY asks for a credit', () => {
	for (const l of ['CC0-1.0', 'MIT', 'Apache-2.0', 'OFL-1.1', 'ISC', 'BSD-3-Clause']) assert.deepEqual(judge(l), { ok: true, credit: false }, l);
	assert.deepEqual(judge('CC-BY-4.0'), { ok: true, credit: true });
	for (const [l, why] of [['CC-BY-NC-4.0', /commercial/], ['CC-BY-ND-4.0', /changes/], ['CC-BY-SA-4.0', /terms on the video/], ['GPL-3.0-or-later', /terms on the video/], ['', /not stated/], ['SCEA', /not on the list/]] as const) {
		const v = judge(l);
		assert.ok(!v.ok && why.test(v.why), `${l || 'nothing'} is refused because ${why}`);
	}
});

test('a library reference names a source, a kind and an asset, with an optional resolution', () => {
	assert.deepEqual((({ source, ...r }) => ({ source: source.id, ...r }))(parseRef('polyhaven:model/ArmChair_01@2k')), { source: 'polyhaven', kind: 'model', id: 'ArmChair_01', res: '2k' });
	assert.equal(parseRef('iconify:icon/lucide:rocket').id, 'lucide:rocket');
	for (const bad of ['polyhaven:icon/x', 'nowhere:model/x', 'chair']) assert.throws(() => parseRef(bad), /not a library reference/);
	assert.ok(deflateRawSync); // the zip reader uses Node's own inflate
});
