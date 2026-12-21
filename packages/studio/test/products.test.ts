import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { buildScenes, ffmpeg, tempDir } from '@mgs/engine';
import { commandNamed, kitCard, makeProduct, openProject, productList, typeProblems } from '../src/index.ts';
import { dialStep, spinUp } from '../../motion/src/product.ts';

test('selector travel and motor speed follow the actual motion even when seeking backwards', () => {
	assert.equal(dialStep(-.25, .25, 28),0);
	assert.equal(dialStep(0,.25,28,.78),28.78);
	assert.equal(dialStep(.12,.25,28,.78),28);
	assert.equal(spinUp(-1,3,.5).angle,0);
	for (const t of [4,.1,.5,2]) {
		const derivative = (spinUp(t+.00001,3,.5).angle-spinUp(t-.00001,3,.5).angle)/.00002;
		assert.ok(Math.abs(derivative-spinUp(t,3,.5).speed) < .00001);
	}
});

test('direct product creation is dry-runnable and preserves existing files and history', async () => {
	const tmp = tempDir();
	try {
		const project = join(tmp.dir,'film');
		const cmd = commandNamed('product')!;
		const options = {project, kind:'fan', name:'Vela', finish:'ocean', intensity:1.1, line:'A "quiet" turn'};
		await cmd.run(cmd.input.parse({...options,dryRun:true}), {});
		assert.ok(!existsSync(project));
		assert.ok(!cmd.input.safeParse({...options,intensity:1.5}).success);
		assert.ok(!cmd.input.safeParse({...options,name:'<svg>'}).success);
		await assert.rejects(makeProduct(project,{}));
		await assert.rejects(makeProduct(project,{kind:'packshot'}));
		await assert.rejects(makeProduct(project,{kind:'pen', image:'not-a-photo'}));
		assert.ok(!existsSync(project));
		mkdirSync(project);
		await cmd.run(cmd.input.parse(options), {});
		const read = (s:string) => readFileSync(join(project,s),'utf8');
		assert.equal(JSON.parse(read('brand.json')).name,'VELA');
		assert.equal(JSON.parse(read('product.json')).line,options.line);
		assert.ok(read('scenes/direction.ts').includes(JSON.stringify(options.line)));
		writeFileSync(join(project,'brief.md'),'owner edits');
		await assert.rejects(cmd.run(cmd.input.parse(options), {}));
		assert.equal(read('brief.md'),'owner edits');
		assert.ok(!existsSync(join(project,'history')));
	} finally { await tmp.clean(); }
});

test('every film ships all its scene code and compiles in the same environment as a custom scene', async () => {
	const tmp = tempDir();
	try {
		const image = join(tmp.dir,'padded.png');
		const pixels = Buffer.alloc(64 * 48 * 4);
		for (let y=10; y<38; y++) for (let x=9; x<45; x++) pixels[4*(64*y+x)+3]=255;
		const png = await ffmpeg(['-f','rawvideo','-pix_fmt','rgba','-s','64x48','-i','pipe:0','-frames:v','1','-f','image2pipe','-c:v','png','pipe:1'],[pixels]);
		writeFileSync(image,png);
		const files:string[] = [];
		for (const {kind} of productList) {
			const dir = join(tmp.dir,kind);
			const r = await makeProduct(dir, {kind, name:'NOVA 2', finish:'plum', intensity:.8, line:'After dark', ...(kind === 'packshot' && {image})});
			const p = await openProject(dir);
			const names = p.video.shots.flatMap(s => s.type === 'custom' ? [s.scene] : []);
			assert.equal(names.length,r.shots);
			const { scenes } = await buildScenes(dir,names);
			assert.equal(Object.keys(scenes.hashes).length, r.shots);
			files.push(...readdirSync(join(dir,'scenes')).filter(f=>/\.tsx?$/.test(f)).map(f => join(kind,'scenes',f)));
			if (kind === 'packshot') {
				assert.deepEqual(readFileSync(join(dir,'scenes/subject.png')),png);
				const bounds = readFileSync(join(dir,'scenes/bounds.ts'),'utf8').split('=')[1];
				assert.deepEqual(JSON.parse(bounds), {x:9,y:10,w:36,h:28,width:64,height:48});
				assert.deepEqual(r.formats,['16:9','9:16']);
			} else assert.deepEqual(r.formats,['16:9']);
		}
		assert.deepEqual(await typeProblems(tmp.dir,files),[]);
		const kit = await kitCard(['own'],{examples:false});
		for (const name of ['spinUp','dialStep','StudioLight','TurnedPart']) assert.ok(kit.includes(name),name);
		writeFileSync(image,'bad data');
		await assert.rejects(makeProduct(join(tmp.dir,'bad'),{image}));
		assert.ok(!existsSync(join(tmp.dir,'bad')));
	} finally { await tmp.clean(); }
});

test('a brief uses validated fields, retries a malformed answer and honours explicit controls', async () => {
	const tmp = tempDir();
	const fetch = globalThis.fetch;
	const model = 'mock';
	let calls=0;
	globalThis.fetch = async (url) => {
		if (String(url).endsWith('/models')) return Response.json({data:[{id:model}]});
		calls++;
		const content = calls === 1 ? 'not JSON' : JSON.stringify({kind:'pen',name:'NOIR',line:'Fine liner',finish:'forest',intensity:1});
		return new Response('data: '+JSON.stringify({choices:[{delta:{content}}]})+'\n\ndata: [DONE]\n');
	};
	try {
		const r = await makeProduct(join(tmp.dir,'brief'),{about:'a pen named NoIR', finish:'graphite'});
		assert.equal(calls,2);
		assert.equal(r.model,model);
		assert.equal(r.recipe.finish,'graphite');
		assert.equal(r.recipe.kind,'pen');
		await assert.rejects(makeProduct(join(tmp.dir,'bad'),{about:'a pen in green',name:'BAD!'}));
	} finally { globalThis.fetch = fetch; await tmp.clean(); }
});
