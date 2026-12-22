// Review only the saved, typed design and its rendered depth-tested part IDs.
// The public command can be run again after an external agent changes geometry.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ffmpeg, inspectRig, measureTravel, withStage, type Gl } from '@mgs/engine';
import { readAssembly, type Assembly } from '@mgs/spec';
import { openProject, timelineOf } from './project.ts';
import { readingTime } from './check.ts';

export const closingHold=(design:Assembly['design'])=>Math.ceil((readingTime(design.brand)+readingTime(design.line)+.32)*10)/10;

export const loadGeometry=(dir:string)=>readAssembly(JSON.parse(readFileSync(join(dir,'geometry.json'),'utf8')));
/** File-only front end for incremental editing. Never builds or runs scene code. */
export async function validateGeometryFile(file:string){
	return assess(readAssembly(JSON.parse(readFileSync(file,'utf8'))));
}
async function assess(a:Assembly){
	const audit=await inspectRig(a);
	const travel=await measureTravel(a);
	const subtle=new Set(travel.filter(m=>m.subtle).map(m=>m.part));
	for(const name of subtle)audit.warnings.push(name+' has motion below 6 projected pixels in at least one action. Check its axis and camera.');
	const hold=closingHold(a.design);
	if(a.seconds-a.edit.shots.at(-1)!.at<hold-.01)audit.warnings.push('Final copy needs '+hold+'s. Start the last shot no later than '+(a.seconds-hold).toFixed(1)+'s.');
	return {ok:!audit.errors.length,...audit,travel,shots:a.edit.shots.length,joints:[...new Set(a.edit.moves.map(m=>m.part+'.'+m.joint))]};
}
export type Sample={t:number; px:Record<string,number>};
export function sampleTimes(a:Assembly) {
	const times=new Set([0,a.seconds-1/30]);
	for(const [i,s] of a.edit.shots.entries()){
		const end=a.edit.shots[i+1]?.at??a.seconds;
		for(const t of [s.at,(s.at+end)/2,end-1/30])times.add(t);
	}
	for(const m of a.edit.moves)for(const u of [.05,.25,.5,.75,.95])times.add(m.start+(m.end-m.start)*u);
	return [...new Set([...times].map(t=>Math.round(t*1e5)/1e5))].sort((a,b)=>a-b);
}
export function visibility(a:Assembly, samples:Sample[]){
	const errors:string[]=[], warnings:string[]=[];
	const descendants=(id:string)=>{
		const ids=new Set([id]);
		for(const p of a.design.parts) if(ids.has(p.parent))ids.add(p.id);
		return [...ids];
	};
	const evidence=a.edit.moves.map(m=>{
		const ids=descendants(m.part);
		const pixels=samples.filter(s=>s.t>=m.start && s.t<=m.end).map(s=>ids.reduce((sum,id)=>sum+(s.px[id]??0),0));
		const visible=pixels.filter(n=>n>=10).length;
		if(visible<2) errors.push(m.part+' at '+m.start+'s: moving assembly visible in fewer than two samples, change viewpoint, scale or mount');
		else if(Math.max(...pixels)<100) warnings.push(m.part+' is very small in the action shot');
		return {part:m.part,start:m.start,visible,measured:pixels.length,peak:Math.max(0,...pixels)};
	});
	for(const [i,s] of a.edit.shots.entries()){
		const span=samples.filter(f=>f.t>=s.at && f.t<(a.edit.shots[i+1]?.at??a.seconds));
		for(const id of [s.focus,...s.keep??[]]) {
			if(id==='all')continue;
			const ids=descendants(id);
			if(!span.some(f=>ids.some(key=>(f.px[key]??0)>5))) errors.push(id+' is hidden for the entire shot at '+s.at+'s');
		}
	}
	for(const p of a.design.parts)if(!samples.some(s=>(s.px[p.id]??0)>2))warnings.push(p.id+' never resolved in the sampled views');
	return {errors,warnings,evidence};
}
export async function inspectGeometry(dir:string, gl:Gl='gpu',orbit?:string){
	const a=loadGeometry(dir);
	const geometry=await assess(a);
	const project=await openProject(dir);
	const tl=await timelineOf(project,'16:9');
	const samples:Sample[]=[];
	await withStage(tl,project.assets,gl,async stage=>{
		await stage.page.evaluate("document.body.setAttribute('data-mgs-probe','')");
		for(const t of sampleTimes(a)){
			await stage.seek(t);
			const raw=await stage.page.evaluate("document.querySelector('[data-probe]')?.dataset.probe");
			if(typeof raw!=='string') throw new Error('No part measurements from the assembly scene.');
			const px=JSON.parse(raw) as Record<string,number>;
			if(!Object.values(px).some(n=>n>0))throw new Error('Empty geometry inspection at '+t+' seconds');
			samples.push({t,px});
		}
		if(orbit){
			await stage.page.evaluate("document.body.removeAttribute('data-mgs-probe')");
			const frames=async function*(){
				for(let i=0;i<8;i++){
					await stage.page.evaluate("document.body.dataset.orbit='"+(i*45)+"'");
					await stage.seek(0);
					yield await stage.shoot();
				}
			};
			const jpeg=await ffmpeg(['-f','image2pipe','-c:v','mjpeg','-i','-','-vf','scale=432:244,tile=4x2:padding=4:color=gray','-frames:v','1','-q:v','2','-c:v','mjpeg','-f','image2pipe','pipe:1'],frames());
			writeFileSync(orbit,jpeg);
		}
	});
	const v=visibility(a,samples);
	const errors=[...geometry.errors,...v.errors],warnings=[...new Set([...geometry.warnings,...v.warnings])];
	return {ok:!errors.length,errors,warnings,geometry,evidence:v.evidence,samples};
}
