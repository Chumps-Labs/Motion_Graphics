import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { tempDir } from '@mgs/engine';
import { commandNamed, directionFor, verifySolo, writeScene, reviewable } from '../src/index.ts';
import { reviewStatus } from '../src/solo-review.ts';
import { applyLines, linePrompt } from '../src/solo-lines.ts';
import { projectFiles, readTreatment } from '../src/self-direct.ts';

const sample = {
	name:'One & Two', title:'A sample film', primary:'#ad693a', accent:'#e6e4d9', ink:'#111111', paper:'#fafafa',
	medium:'own', mood:'bright', score:'auto', key:'F major', summary:'Sample', direction:'A studio without a horizon.',
	timeline:[{at:0,seen:'a | b',heard:'silence'},{at:3,seen:'two',heard:'chime'},{at:9.5,seen:'logo',heard:'echo'}],
};
const brief='Test without supplied scenes';
const json=(x: unknown)=>JSON.stringify(x,null,2)+'\n';

test('solo rejects occupied destinations, bad durations and manual directions, including before model access', async()=>{
	const tmp=tempDir();
	try{
		const cmd=commandNamed('solo')!;
		const project=join(tmp.dir,'film');
		const input={project,about:brief,seconds:10,dryRun:true};
		assert.ok(!cmd.input.safeParse({...input,seconds:9}).success);
		assert.ok(!cmd.input.safeParse({...input,seconds:16}).success);
		assert.ok(!cmd.input.safeParse({...input,notes:'external notes'}).success);
		assert.equal((await cmd.run(cmd.input.parse(input),{})).code,0);
		assert.ok(!existsSync(project));
		mkdirSync(project);
		const files=projectFiles(readTreatment(sample,10),brief,10);
		for(const [name,body] of Object.entries(files)) writeFileSync(join(project,name),body);
		await assert.rejects(cmd.run(cmd.input.parse({...input,dryRun:false}),{}));
		assert.ok(!existsSync(join(project,'history')));
		await assert.rejects(writeScene(project,'film',{independent:true,dryRun:true,notes:'directions'}));
		const w=await writeScene(project,'film',{independent:true,dryRun:true});
		assert.ok(w.told?.includes(brief));
		assert.ok(!w.told?.includes('A finished example'));
		mkdirSync(join(project,'scenes'));
		writeFileSync(join(project,'scenes','test.ts'),'');
		await assert.rejects(writeScene(project,'film',{independent:true,dryRun:true}));
	}finally{await tmp.clean();}
});

test('model timeline must fit the film and the direction survives punctuation',()=>{
	assert.throws(()=>readTreatment(sample,9));
	assert.throws(()=>readTreatment({...sample,timeline:[...sample.timeline].reverse()},12));
	assert.throws(()=>readTreatment({...sample,unknown:'ignore'},12));
	const files=projectFiles(readTreatment(sample,12),brief,12);
	assert.match(files['logo.svg'],/One &amp; Two/);
	assert.equal(JSON.parse(files['video.json']).shots[0].beats,24);
	const d=directionFor(files['direction.md'],'film');
	assert.equal(d.rows[0].heard,'silence');
	assert.equal(d.rows.length,3);
});

test('review exports are limited to rendered films with only style or copy timing errors',()=>{
	assert.ok(reviewable(['reading-time','gradient']));
	assert.ok(!reviewable([]));
	assert.ok(!reviewable(['gradient','recording']));
	assert.ok(!reviewable(['repeatable']));
	assert.ok(!reviewable(['flashing']));
});
test('a verdict needs direct action evidence and flags missing proof or framing issues',()=>{
	const positive={subjectRecognised:true,mechanismClear:true,brandLegible:true,visibleEvidence:['part rotated'],unconfirmed:[]};
	const seen={subject:'object',visibleWords:['name'],actions:[{fromFrame:1,toFrame:4,observed:'part turned'}],framingIssues:[]};
	assert.equal(reviewStatus(positive,seen),'supported');
	assert.equal(reviewStatus(positive,{...seen,actions:[]}),'review');
	assert.equal(reviewStatus(positive,{...seen,framingIssues:['cropped']}),'review');
	assert.equal(reviewStatus({...positive,unconfirmed:['final result']},seen),'review');
});
test('numbered repairs use original line ranges, accept deletions and reject overlaps or bad bounds',()=>{
	const original='one\ntwo\nthree\nfour\n';
	const first={first:1,last:2,replacement:'A'};
	const last={first:4,last:4,replacement:''};
	assert.equal(applyLines(original,{changes:[first,last]}),'A\nthree\n');
	assert.throws(()=>applyLines(original,{changes:[first,first]}));
	assert.throws(()=>applyLines(original,{changes:[{...last,last:5}]}));
	assert.throws(()=>applyLines(original,{changes:[{...last,first:5}]}));
	assert.match(linePrompt(original,['film.tsx:3: problem']),/3 \| three/);
});

test('a full answer and a later patch reconstruct the source, subsequent manual changes are visible',async()=>{
	const tmp=tempDir();
	try{
		const put=(p:string,value:string)=>writeFileSync(join(tmp.dir,p),value);
		mkdirSync(join(tmp.dir,'authorship'));
		mkdirSync(join(tmp.dir,'scenes'));
		const plan=readTreatment(sample,12);
		for(const [name,text] of Object.entries(projectFiles(plan,brief,12)))put(name,text);
		put('authorship/model.json',json({model:'mock',seconds:12,brief}));
		put('authorship/treatment.json',json(plan));
		put('authorship/direction-1-answer.txt',json(plan));
		put('authorship/direction-1-request.json','[]');
		put('authorship/scene-0-request.json','[]');
		put('authorship/scene-0-answer.txt','```tsx\nexport default 1;\n```');
		put('authorship/scene-1-request.json','[]');
		put('authorship/scene-1-answer.txt','<<<< FIND\nexport default 1;\n====\nexport default 2;\n>>>> PUT');
		put('scenes/film.tsx','export default 2;\n');
		assert.ok(verifySolo(tmp.dir).ok);
		assert.equal(verifySolo(tmp.dir).matchedRound,2);
		put('authorship/repair-0-request.json','[]');
		put('authorship/repair-0-answer.txt',json({changes:[{first:1,last:1,replacement:'export default 7;'}]}));
		put('scenes/film.tsx','export default 7;\n');
		assert.equal(verifySolo(tmp.dir).matchedRound,3);
		assert.ok(verifySolo(tmp.dir).ok);
		const video=projectFiles(plan,brief,12)['video.json'];
		assert.match(video,/"design": \{\}/);
		put('video.json',video.replace(/,\n\s*"design": \{\}/,''));
		assert.ok(verifySolo(tmp.dir).ok,'a film recorded before the setting was written down still matches its record');
		put('scenes/film.tsx','export default 3;\n');
		assert.ok(!verifySolo(tmp.dir).ok);
		put('video.json','{}');
		assert.deepEqual(verifySolo(tmp.dir).changed,['video.json','scenes/film.tsx']);
	}finally{await tmp.clean();}
});
