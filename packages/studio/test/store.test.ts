import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { SpecError } from '@mgs/spec';
import { init, keep, Queue, restore, save, versions } from '../src/index.ts';

test('every edit keeps the version before it, and any version comes back', () => {
	const dir = mkdtempSync(join(process.env.TEMP ?? '.', 'store-'));
	try {
		init(dir, { name: 'Testly' });
		const before = readFileSync(join(dir, 'video.json'), 'utf8');
		const v = JSON.parse(before);
		save(dir, 'video.json', JSON.stringify({ ...v, title: 'Edited' }));
		assert.equal(JSON.parse(readFileSync(join(dir, 'video.json'), 'utf8')).title, 'Edited');
		assert.throws(() => save(dir, 'video.json', '{"spec":1}'), SpecError, 'a file that is not a video is refused');
		assert.equal(keep(dir, 'again')?.id, '0002', 'the same files twice make no new version');
		assert.deepEqual(versions(dir).map((x) => x.id), ['0002', '0001']);
		restore(dir, '0001');
		assert.equal(readFileSync(join(dir, 'video.json'), 'utf8'), before);
		assert.equal(versions(dir)[0].id, '0002', 'what was there was already kept');
		writeFileSync(join(dir, 'brief.md'), 'changed by hand');
		restore(dir, '0001');
		assert.equal(versions(dir)[0].id, '0003', 'a hand edit is kept before a restore replaces it');
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('the queue runs jobs one at a time, in order, and keeps their outcome', async () => {
	const ran: string[] = [];
	let running = 0;
	const dir = mkdtempSync(join(process.env.TEMP ?? '.', 'queue-'));
	const q = new Queue(async (command, input) => {
		running++;
		assert.equal(running, 1, 'one at a time');
		await new Promise((r) => setTimeout(r, 30));
		ran.push(`${command} ${(input as { n: number }).n}`);
		running--;
		return { done: (input as { n: number }).n };
	}, join(dir, 'jobs.db'));
	const jobs = [1, 2, 3].map((n) => q.add('test-job', { n }));
	for (let i = 0; i < 100 && jobs.some((j) => q.get(j.id)?.status !== 'finished'); i++) await new Promise((r) => setTimeout(r, 20));
	assert.deepEqual(ran, ['test-job 1', 'test-job 2', 'test-job 3']);
	assert.deepEqual(q.get(jobs[2].id)?.outcome, { done: 3 });
	assert.equal(q.list().length, 3);
});
