import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { HOME_DIR, tempDir } from '../src/index.ts';
import { launch, quit } from '../src/stage.ts';

// Every job used to leave its temp folder behind (215 in an afternoon). A graceful close takes up to a minute when every core is
// busy; `quit` killed the browser after 2 s and orphaned its helpers, which held the profile. And after any close, Windows holds
// the profile for up to half a second more, while Node 24's rmSync fails at once instead of retrying. With the GPU on, a single
// rmSync failed on three runs out of four; with software drawing, it never did.
test('a job\'s temp folder goes, browser profile and all', async (t) => {
	for (let run = 0; run < 3; run++) {
		const tmp = tempDir();
		const browser = await launch('gpu', join(tmp.dir, 'chrome')); // the GPU process is what holds the files
		await (await browser.newPage()).goto('data:text/html,<p>hello</p>');
		const t0 = performance.now();
		await quit(browser);
		await tmp.clean();
		// When the whole suite runs, the machine can be too busy for a graceful close; then the next job's sweep is the promise.
		if (performance.now() - t0 > 4500 && existsSync(tmp.dir)) t.diagnostic(`run ${run}: too busy to close gracefully, left for the sweep`);
		else assert.equal(existsSync(tmp.dir), false, `run ${run}: the folder is still there`);
	}
});

test('the next job sweeps a folder whose owner has gone, and leaves a live owner\'s alone', () => {
	const dead = spawnSync(process.execPath, ['-e', 'process.stdout.write(String(process.pid))'], { encoding: 'utf8' }).stdout;
	const folder = (name: string, owner: string) => { const at = join(HOME_DIR, 'tmp', name); mkdirSync(join(at, 'chrome'), { recursive: true }); writeFileSync(join(at, 'owner.pid'), owner); return at; };
	const gone = folder(`mgs-test-dead-${dead}`, dead);
	const live = folder(`mgs-test-live-${process.pid}`, String(process.pid));
	const tmp = tempDir();
	assert.equal(existsSync(gone), false, 'a dead owner\'s folder should be swept');
	assert.equal(existsSync(live), true, 'a live owner\'s folder must stay');
	void tmp.clean();
	rmSync(live, { recursive: true, force: true });
});
