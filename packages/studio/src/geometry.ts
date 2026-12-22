// The model supplies data, never executable rendering or filesystem code.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { type Gl } from '@mgs/engine';
import { Assembly, Design, Edit, Piece, designIssues, readAssembly } from '@mgs/spec';
import { chat, jsonIn, modelAt } from './plan.ts';
import { projectFiles, type Treatment } from './self-direct.ts';
import { inspectGeometry,closingHold } from './geometry-check.ts';
import { render, sheet, checkProject } from './commands.ts';

const json=(x:unknown)=>JSON.stringify(x,null,2)+'\n';
const output=(dir:string,file:string,body:string)=>writeFileSync(join(dir,file),body);
const input=(dir:string,file:string)=>readFileSync(join(dir,file),'utf8');
// llama.cpp cannot compile draft-2020 tuple "items:false". All vectors in
// this vocabulary are homogeneous. Keep the exact arity as min/maxItems.
export function modelSchema(s:z.ZodType){
	return JSON.parse(JSON.stringify(z.toJSONSchema(s,{io:'input'}),(_,node)=>{
		if(node && Array.isArray(node.prefixItems) && node.items===false){
			const {prefixItems,...rest}=node;
			if(!prefixItems.every((p:unknown)=>JSON.stringify(p)===JSON.stringify(prefixItems[0])))throw new Error('Expected homogeneous vector');
			return {...rest,items:prefixItems[0],minItems:prefixItems.length,maxItems:prefixItems.length};
		}
		return node;
	}));
}
const schema=modelSchema;
const scene="import { assemblyScene } from 'mgs/3d';\nimport assembly from '../geometry.json';\nexport default assemblyScene(assembly);\n";
// Give the model named local dimensions instead of three anonymous lengths.
// External clients and archived films retain the compact canonical vector.
const length=z.number().min(.01).max(5000);
const Mount=Piece.omit({size:true}).extend({faceWidth:length,faceHeight:length,thickness:length});
const Drawing=Design.extend({parts:z.array(Mount).min(2).max(64)});
export function unpackDrawing(raw:unknown):Design {
	const drawing=Drawing.parse(raw);
	return Design.parse({...drawing,parts:drawing.parts.map(({faceWidth,faceHeight,thickness,...part})=>({
		...part,size:[faceWidth,faceHeight,thickness],
	}))});
}
export const modellingGuide=[
	'Design one original, recognizable, mechanically credible product. Choose your own fictional brand, brief tagline, industrial design, palette, lighting and materials. Describe the object and its visible action in description. All colours are #RRGGBB.',
	'Build an assembly in millimetres. Start with one body, parent world face front offset [0,0]. Use simple unique lower-case ids. Every other part must mount to an earlier parent id. Attached children move with their parent. Use around 10 to 23 purposeful parts. Distinctive silhouette first, then functional parts, joints, surface transitions and small details. Do not rely on text for identity.',
	'Size = [width,height,depth]. +X right, +Y up, +Z toward the viewer. Each shape is centred. Pick the parent face to orient a part automatically. Offset [right,up] is in mm from the centre of THAT face as seen from outside, not from the world origin. Front points toward viewer. Top points up and its second offset points toward the back. Inside uses parent centre. Mounts are flush by default. Recess sinks into the parent in mm. Roll turns in degrees within the face. Never guess world coordinates. Omit unused optional keys.',
	'Disc, ring, cap (shallow convex), torus, cone and hex all point out of the chosen face, diameter is width and height. Bore is hole/outer diameter ratio, or top/base ratio for cone or loft. Box and panel have rounded edges, edge is mm. A panel can have one centred through-hole: either bore (circular diameter as a fraction of its smaller side) or opening [width,height] mm for a rectangular cutout. Omit both for a solid panel. Capsule runs along the longer face dimension. Label needs text. Glass is transparent. Shape path extrudes a planar outline of signed [x,y] points along local Z. Shape lathe revolves [nonnegative radius,height] points about the face normal. Tube follows a planar line. Only these three need points, which are scaled to size.',
	'Detail is an optional finish operation. For copies choose count and either radius (radial array) OR step [dx,dy] starting at offset. Do not attach children to repeated parts. Keep all dimensions and attachment points physically plausible. Use only the features needed for the design.',
].join('\n');
export const directingGuide=[
	'Direct the original ad for the supplied design. You choose the edit, mechanical performance, audio, views and music. Use seconds. Move components, and show their visible effect. Only use the provided ids. An attached component carries its children. All parts start at rest.',
	'Each move drives a part from its previous value (initially zero) TO an absolute target. Joint type must stay the same per part. Use ordered, nonoverlapping intervals per part. Use more moves for return travel. Motion holds after each move. slide-x/y/z are local mm right/up/out. press is positive mm in. spin rotates degrees about face normal. hinge-left/right/top/bottom swings OUT in positive degrees around that edge. tilt-x/y rotates about centre. Screw uses pitch in mm per revolution. Optional steps splits a move into detents. Do not animate an invisible axis on a featureless symmetric part.',
	'Shots start at at=0 and cut at each subsequent at. Focus all for full object or a specific id for close-up. Keep optionally includes more ids in frame. Front yaw 0, positive yaw sees right, pitch positive looks from above, arc adds yaw degrees over shot. Fill is framing fraction, push is relative zoom. Choose viewpoints that expose the actual motion. Vary shot scales. Avoid cuts during a key movement. End with focus all at least 1.8s before the end. The engine places the end typography automatically. Keep it grounded. No camera or light code.',
].join('\n');
export function geometryGuide() {return {modellingGuide,directingGuide,schema:schema(Assembly)};}

export function assemblyFiles(a:Assembly,brief:string){
	const {design:d,edit:e}=a;
	const plan:Treatment={
		name:d.brand,title:d.brand+' '+d.line, primary:d.accent,accent:d.background,ink:'#151619',paper:'#F9F8F4',
		mood:e.mood,key:e.key,medium:'object',score:'picture',summary:d.description,
		direction:d.lighting+' studio. '+d.description+' '+d.line,
		timeline:[...e.shots.map(s=>({at:s.at,seen:'Focus '+s.focus+', yaw '+s.yaw+'°, pitch '+s.pitch+'°',heard:'Score'})),
			...e.moves.map(m=>({at:m.start,seen:m.part+' '+m.joint+' to '+m.to+' by '+m.end+'s',heard:m.sound}))].sort((a,b)=>a.at-b.at)
			.reduce<Treatment['timeline']>((out,r)=>{
				if(out.at(-1)?.at===r.at){out.at(-1)!.seen+=', '+r.seen;out.at(-1)!.heard+=', '+r.heard;}
				else out.push(r);
				return out;
			},[]).slice(0,14),
	};
	// A treatment is for human review. The full timing is always kept in geometry.json.
	for(const r of plan.timeline){r.seen=r.seen.slice(0,450);r.heard=r.heard.slice(0,180);}
	if(plan.timeline.length<3) plan.timeline.push({at:a.seconds-.1,seen:'Brand',heard:'Resolve'});
	return {...projectFiles(plan,brief,a.seconds),'authorship/treatment.json':json(plan),'geometry.json':json(a),'scenes/film.tsx':scene};
}

const agentGuide=modellingGuide.replace('Size = [width,height,depth].',
	'Specify faceWidth and faceHeight in the part’s own flat surface, and thickness perpendicular to that surface. A circular part has faceWidth = faceHeight = diameter. The engine rotates a part onto the mounting face, so never swap these dimensions to rotate it. A top or bottom mount uses the parent width and depth as its face. A left or right mount uses the parent depth and height. A front or back mount uses the parent width and height. Use one part for each patterned surface and use count only for a physical array of separate pieces.');
const Revision=z.strictObject({
	observation:z.string().max(800),replace:z.array(Piece).max(10),edit:Edit.optional(),
});
function revise(a:Assembly,raw:unknown){
	const r=Revision.parse(raw);
	const updates=new Map(r.replace.map(p=>[p.id,p]));
	if(updates.size!==r.replace.length || r.replace.some(p=>!a.design.parts.some(n=>n.id===p.id)))throw new Error('Replace existing ids once each.');
	return readAssembly({...a,design:{...a.design,parts:a.design.parts.map(p=>updates.get(p.id)??p)},edit:r.edit??a.edit});
}
type Receipt={dimensions?:'named';model:string;seconds:number;brief:string;design:string;edit:string;revision?:string;source:'file'|'model'};
export function verifyGeometry(dir:string){
	const meta:Receipt=JSON.parse(input(dir,'authorship/model.json'));
	const read=(name:string)=>{
		if(!/^(design|edit|revision)-[1-9]-answer\.txt$/.test(name))throw new Error('Invalid recorded reply');
		return jsonIn(input(dir,'authorship/'+name));
	};
	let a=meta.source==='file'?readAssembly(JSON.parse(input(dir,'authorship/input.json'))):
		readAssembly({version:1,seconds:meta.seconds,design:meta.dimensions==='named'?unpackDrawing(read(meta.design)):read(meta.design),edit:read(meta.edit)});
	if(meta.revision) a=revise(a,read(meta.revision));
	const changes=Object.entries(assemblyFiles(a,meta.brief)).filter(([path,data])=>!existsSync(join(dir,path))||input(dir,path)!==data).map(([path])=>path);
	return {ok:!changes.length,changes,...meta,parts:a.design.parts.length,moves:a.edit.moves.length,shots:a.edit.shots.length};
}

interface Options {about?:string;file?:string;seconds?:number;model?:string;draft?:boolean;workers?:number;gl?:Gl;dryRun?:boolean;onLine?:(message:string)=>void}
export async function makeGeometry(dir:string,o:Options){
	if(existsSync(dir)&&readdirSync(dir).length) throw new Error('Choose a new, empty project directory.');
	if(!!o.file===!!o.about) throw new Error('Provide either a brief (--about) or an assembly (--file).');
	const own=o.file?readAssembly(JSON.parse(readFileSync(o.file,'utf8'))):undefined;
	const seconds=own?.seconds??o.seconds??12;
	if(!Number.isInteger(seconds)||seconds<10||seconds>15)throw new Error('Duration is 10 to 15 whole seconds.');
	const brief=o.about??own!.design.description;
	if(o.dryRun)return {ok:true,dir,seconds,source:own?'file':'model'};
	const model=own?undefined:await modelAt({model:o.model});
	const meta:Receipt={source:own?'file':'model',model:model?.model??'external file',seconds,brief,design:'',edit:''};
	mkdirSync(join(dir,'authorship'),{recursive:true});mkdirSync(join(dir,'scenes'));
	const save=(file:string,data:unknown)=>output(dir,'authorship/'+file,json(data));
	const log=(s:string)=>{o.onLine?.(s);writeFileSync(join(dir,'authorship','progress.log'),s+'\n',{flag:'a'});};
	const write=(a:Assembly)=>{
		for(const [file,data] of Object.entries(assemblyFiles(a,brief)))output(dir,file,data);
		save('model.json',meta);
	};
	save('model.json',meta);
	async function ask<T>(stage:'design'|'edit'|'revision',instructions:string,context:unknown,shape:z.ZodType,parse:(v:unknown)=>Promise<T>,images:string[]=[]){
		const contract=schema(shape);
		const prompt=instructions+'\nReturn only JSON matching this schema.\n'+JSON.stringify(contract);
		const text=JSON.stringify({brief,seconds,context});
		const messages:{role:string;content:unknown}[]=[{role:'system',content:prompt},{role:'user',content:images.length?[{type:'text',text},...images.map(f=>({type:'image_url',image_url:{url:'data:image/jpeg;base64,'+readFileSync(join(dir,f)).toString('base64')}}))]:text}];
		const attempts=stage==='design'?5:3;
		for(let i=1;i<=attempts;i++){
			const prefix=stage+'-'+i;
			log(model!.model+' '+stage+' attempt '+i);
			save(prefix+'-request.json',{messages:messages.map(m=>Array.isArray(m.content)?{role:m.role,content:[text,...images]}:m),model:model!.model});
			const answer=await chat(model!.url,model!.key,model!.model,messages,false,contract,{maxTokens:6500,effort:'off',temperature:stage==='revision'?.22:.48,minutes:15});
			const file=prefix+'-answer.txt';
			output(dir,'authorship/'+file,answer.replace(/<think>[\s\S]*?<\/think>/g,''));
			try{
				const result=await parse(jsonIn(answer));meta[stage]=file;return result;
			}catch(e){
				const errors=(e as Error).message.slice(0,1800);
				save(prefix+'-errors.json',{errors});log(errors.slice(0,185));
				if(i===attempts)throw e;
				// Repeated whole drafts encourage the local decoder to copy stale mistakes.
				messages.splice(2,messages.length-2,{role:'assistant',content:answer},{role:'user',content:'Validation failed. Identify the exact fields mentioned below and change those values. Do not repeat a rejected value. '+errors+' Return the corrected '+stage+' JSON.'});
			}
		}
		throw new Error('No valid answer');
	}
	let a:Assembly;
	if(own){
		a=own;save('input.json',own);
	}else{
		meta.dimensions='named';
		const design=await ask('design',agentGuide,{},Drawing,async raw=>{
			const d=unpackDrawing(raw);
			const issues=designIssues(d);
			if(issues.length)throw new Error(issues.join('\n'));
			// Mounting is assessed with all joint poses and rendered evidence.
			// Let the model see detached parts during its visual revision.
			return d;
		});
		const hold=closingHold(design);
		const timing=directingGuide+' For this copy the final shot needs '+hold+' seconds. The last cut should be at or before '+(seconds-hold).toFixed(1)+'s.';
		a=await ask('edit',timing,design,Edit,async raw=>readAssembly({version:1,seconds,design,edit:raw}));
	}
	write(a);
	const evaluate=async(label:string)=>{
		log('Measuring '+label+' geometry and visible movement');
		const orbit=label+'-orbit.jpg',board=label+'-frames.jpg';
		const audit=await inspectGeometry(dir,o.gl,join(dir,orbit));
		save(label+'-inspection.json',audit);
		await sheet(dir,{out:join(dir,board),gl:o.gl,columns:4,every:seconds/12});
		return {audit,images:[orbit,board]};
	};
	let result=await evaluate('original');
	if(model && (model.vision||!result.audit.ok||result.audit.warnings.length)){
		const {errors,warnings,evidence}=result.audit;
		const travel=result.audit.geometry.travel.filter(m=>m.subtle).slice(0,10);
		const prompt=[modellingGuide,directingGuide,
			'Review your own design. The images, if present, are a rest turntable and 12 film frames. Check shape, mounting, identity, clear movement, legibility and staging. Measurements are visible pixel counts in a 480 by 270 depth pass. Travel reports estimated joint movement in 1080p pixels with camera motion removed. If important movement is subtle, check axis, pivot and distance. Keep a clear reading hold. Overlapping envelopes are advisory. Correct only actual problems. Return replace as an empty array if appropriate. Each replacement is a complete existing part with unchanged id. Include edit only if changing cuts or motion, then return it in full.'].join('\n');
		const prior=meta.revision;
		try {
			const candidate=await ask('revision',prompt,{assembly:a,errors,warnings,evidence,travel},Revision,async raw=>revise(a,raw),model.vision?result.images:[]);
			if(json(candidate)!==json(a)){
				write(candidate);
				const next=await evaluate('revised');
				if(next.audit.errors.length<=result.audit.errors.length){
					result=next;a=candidate;
				}else{meta.revision=prior;log('Kept original because correction introduced more errors');}
			}
		}catch(e){
			meta.revision=prior;
			save('revision-error.json',{message:(e as Error).message});log('Revision unavailable, retained original');
		}
		write(a);
	}
	const record=verifyGeometry(dir);save('verification.json',record);
	if(!record.ok)throw new Error('Replay failed: '+record.changes.join(', '));
	save('inspection.json',result.audit);
	const checks=await checkProject(dir,['16:9'],o.gl);
	const reviewOnly=!result.audit.ok||checks.some(f=>f.level==='error');
	const out=join(dir,reviewOnly?'review-only':'final');
	log('Rendering '+(reviewOnly?'review copy':'film'));
	const rendered=await render(dir,{gl:o.gl,workers:o.workers??2,out,quality:o.draft?'draft':'final',force:reviewOnly,
		onProgress:(_,n,total)=>{if(n%30===0||n===total)log('render '+n+'/'+total);}});
	const report={ok:!reviewOnly&&rendered.videos.length>0,dir,reviewOnly,record,images:result.images,errors:result.audit.errors,warnings:result.audit.warnings,...rendered};
	save('render.json',report);
	return report;
}
