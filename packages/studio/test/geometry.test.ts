import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@mgs/engine';
import { Design,readAssembly } from '@mgs/spec';
import { assemblyFiles,commandNamed,makeGeometry,modelSchema,sampleTimes,verifyGeometry,visibility,unpackDrawing,validateGeometryFile,closingHold } from '../src/index.ts';
import { readTreatment } from '../src/self-direct.ts';

const fixture=()=>readAssembly({
	version:1,seconds:12,
	design:{brand:'Test & Co',line:'An assembly',description:'Testing movement',background:'#efddcf',accent:'#a83220',lighting:'bright',
		parts:[
			{id:'a',shape:'box',parent:'world',face:'front',size:[120,60,42],offset:[0,0],finish:'satin',color:'#987755'},
			{id:'b',shape:'disc',parent:'a',face:'front',size:[30,30,3],offset:[20,0],finish:'satin',color:'#aabbcc'},
		]},
	edit:{mood:'calm',key:'C major',moves:[{part:'b',joint:'slide-x',start:.5,end:4,to:16,curve:'smooth',sound:'slide'}],
	shots:[{at:0,focus:'b',yaw:15,pitch:24,fill:.82,arc:-20,push:.08},{at:8,focus:'all',yaw:15,pitch:4,fill:.82,arc:-20,push:.08}]},
});

test('local decoder gets fixed-size vectors, without unsupported tuple constraints',()=>{
	const schema=modelSchema(Design);
	assert.ok(!JSON.stringify(schema).includes('"items":false'));
	const size=schema.properties.parts.items.properties.size;
	assert.equal(size.maxItems,3);assert.equal(size.minItems,3);
	assert.equal(size.items.minimum,.01);
});
test('closing copy reserves enough time for both lines and the reveal',()=>{
	const d=fixture().design;
	const short=closingHold(d);
	assert.ok(short>=2.3);
	d.line='A longer line of copy with many words';
	assert.ok(closingHold(d)>short);
});
test('named model dimensions transfer exactly to the renderer in local face coordinates',()=>{
	const a=fixture();
	a.design.parts[1].face='top';
	const wire={...a.design,parts:a.design.parts.map(({size:[faceWidth,faceHeight,thickness],...part})=>({...part,faceWidth,faceHeight,thickness}))};
	assert.deepEqual(unpackDrawing(wire),a.design);
	wire.parts[1].thickness=-1;assert.throws(()=>unpackDrawing(wire));
});
test('external agents can create a film with a file, dry runs never contact a model or overwrite a project',async()=>{
	const tmp=tempDir();
	try{
		const dir=join(tmp.dir,'film'),file=join(tmp.dir,'in.json');
		writeFileSync(file,JSON.stringify(fixture()));
		assert.equal((await validateGeometryFile(file)).ok,true);
		const cmd=commandNamed('geometry')!;
		const r=await cmd.run(cmd.input.parse({file,project:dir,dryRun:true}),{});
		assert.equal(r.code,0);
		assert.ok(!existsSync(dir));
		await assert.rejects(makeGeometry(dir,{file,about:'ambiguous'}),/either/);
		mkdirSync(dir);writeFileSync(join(dir,'keep'),'test');
		await assert.rejects(makeGeometry(dir,{about:'test'}),/empty/);
	}finally{await tmp.clean();}
});
test('visibility requires the named moving part to appear in several measured frames',()=>{
	const a=fixture();
	const samples=sampleTimes(a).map(t=>({t,px:{a:34,b:0}}));
	assert.ok(visibility(a,samples).errors.length>=2);
	for(const s of samples)if(s.t<5)s.px.b=250;
	assert.deepEqual(visibility(a,samples).errors,[]);
	assert.ok(!sampleTimes(a).some(t=>t>=a.seconds));
});
test('replay from recorded model outputs catches changes to geometry and the generated scene',async()=>{
	const tmp=tempDir();
	try{
		const a=fixture(),dir=tmp.dir,brief='Test a two-part assembly';
		const record={model:'test',source:'model',seconds:12,brief,design:'design-1-answer.txt',edit:'edit-1-answer.txt',revision:'revision-1-answer.txt'};
		mkdirSync(join(dir,'authorship'));mkdirSync(join(dir,'scenes'));
		for(const [name,val] of Object.entries({'model.json':record,[record.design]:a.design,[record.edit]:a.edit,[record.revision]:{observation:'Test edit',replace:[{...a.design.parts[1],offset:[19,0]}]}}))
			writeFileSync(join(dir,'authorship',name),JSON.stringify(val));
		a.design.parts[1].offset=[19,0];
		const files=assemblyFiles(a,brief);
		for(const [file,data] of Object.entries(files))writeFileSync(join(dir,file),data);
		readTreatment(JSON.parse(files['authorship/treatment.json']),12);
		assert.ok(verifyGeometry(dir).ok);
		for(const file of ['geometry.json','scenes/film.tsx'])writeFileSync(join(dir,file),'different');
		assert.deepEqual(verifyGeometry(dir).changes,['geometry.json','scenes/film.tsx']);
	}finally{await tmp.clean();}
});
