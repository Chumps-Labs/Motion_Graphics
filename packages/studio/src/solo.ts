// All product decisions belong to the model. The harness validates, records and renders.
import { appendFileSync, existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import type { Gl } from '@mgs/engine';
import { SpecError } from '@mgs/spec';
import { checkProject, render, sheet } from './commands.ts';
import { projectFiles, readTreatment, selfDirect } from './self-direct.ts';
import { codeIn, corrected, editsIn, problemsOf, writeScene, type WriteResult } from './write.ts';
import { chat, jsonIn, modelAt } from './plan.ts';
import { applyLines, linePrompt, lineSchema } from './solo-lines.ts';

const json = (data: unknown) => JSON.stringify(data,null,2)+'\n';
const hash = (text:string) => createHash('sha256').update(text).digest('hex');
type Options = { about:string; seconds?:number; dryRun?:boolean; draft?:boolean; model?:string; gl?:Gl; workers?:number; onLine?:(message:string)=>void };

/** Replay model answers as plain text, without executing them or contacting a model.
 * This checks consistency with the recorded replies. It cannot authenticate the server or the logs. */
export function verifySolo(dir:string) {
	const read = (name:string) => readFileSync(join(dir,name),'utf8');
	const audit = (name:string) => read('authorship/'+name);
	const files = readdirSync(join(dir,'authorship'));
	const numbers = (re:RegExp) => files.flatMap(f=>{const m = re.exec(f);return m ? [Number(m[1])] : []}).sort((a,b)=>a-b);
	const meta = JSON.parse(audit('model.json')) as {model:string;seconds:number;brief:string};
	const plans = numbers(/^direction-(\d+)-answer\.txt$/);
	const turns = numbers(/^scene-(\d+)-answer\.txt$/);
	if(!plans.length || !turns.length) throw new Error('Incomplete model record');
	const plan = readTreatment(jsonIn(audit('direction-'+plans.at(-1)+'-answer.txt')),meta.seconds);
	const expected = projectFiles(plan,meta.brief,meta.seconds);
	// Films recorded before the sound design was written into video.json are the same films without it.
	const before = (value:string) => value.replace(/,\n\s*"design": \{\}/,'');
	const changed = Object.entries(expected).filter(([name,value])=>{const saved=read(name);return saved!==value&&!(name==='video.json'&&saved===before(value));}).map(([name])=>name);
	if(audit('treatment.json')!==json(plan)) changed.push('authorship/treatment.json');
	const final = read('scenes/film.tsx');
	const {matched,drafts,repairs,complete:repairsComplete}=replayScene(dir,final);
	if(!matched) changed.push('scenes/film.tsx');
	const extra = readdirSync(join(dir,'scenes')).filter(f=>f!=='film.tsx');
	const requests = numbers(/^scene-(\d+)-request\.json$/);
	const reviews = numbers(/^scene-(\d+)-input\.jpg$/);
	const complete = repairsComplete && requests.length===turns.length && turns.every((n,i)=>n===i && requests[i]===n) &&
		plans.every((n,i)=>n===i+1 && existsSync(join(dir,'authorship','direction-'+n+'-request.json')));
	const ok = complete && !changed.length && !extra.length;
	return {ok,model:meta.model,seconds:meta.seconds,brief:meta.brief,directionCalls:plans.length,sceneCalls:turns.length,repairs,complete,codeRounds:drafts,matchedRound:matched,framesSent:reviews.length,changed,extra,sceneSha256:hash(final)};
}

/** Replay the model's own source before sending any diagnostics. Numbered edits
 * are a fallback when a model cannot reproduce the exact FIND block. */
export function replayScene(dir:string, final?:string) {
	const root=join(dir,'authorship');
	const names=readdirSync(root);
	const read=(name:string)=>readFileSync(join(root,name),'utf8');
	const numbers=(re:RegExp)=>names.flatMap(f=>{const m=re.exec(f);return m?[Number(m[1])]:[]}).sort((a,b)=>a-b);
	const turns=numbers(/^scene-(\d+)-answer\.txt$/);
	const fixes=numbers(/^repair-(\d+)-answer\.txt$/);
	let current='', matched:number|undefined;
	const drafts:number[]=[];
	for(const n of turns) {
		const answer=read('scene-'+n+'-answer.txt');
		const edits=current?editsIn(answer):[];
		const patch=edits.length?corrected(current,edits):undefined;
		const next=patch?.code??codeIn(answer);
		if(!next) continue;
		current=next;
		if(patch?.lost.length) continue;
		drafts.push(n+1);
		if(current===final) matched=n+1;
	}
	for(const n of fixes) {
		try {current=applyLines(current,jsonIn(read('repair-'+n+'-answer.txt')));}
		catch {continue;}
		drafts.push(turns.length+n+1);
		if(current===final) matched=turns.length+n+1;
	}
	const complete=fixes.every((n,i)=>n===i&&names.includes('repair-'+n+'-request.json'));
	return {current,matched,drafts,complete,repairs:fixes.length};
}

export async function recoverSolo(dir:string,model:string,o:Pick<Options,'gl'|'onLine'>={}) {
	const audit=join(dir,'authorship');
	const source=join(dir,'scenes','film.tsx');
	if(existsSync(source)) throw new Error('Refusing to overwrite a saved scene.');
	const replay=replayScene(dir);
	let code=replay.current;
	if(replay.repairs>=5) return {ok:false,problems:['Numbered repair limit reached']};
	if(!code) return {ok:false,problems:['No model-written scene to repair']};
	const m=await modelAt({model});
	let problems:string[]=[];
	let accepted=false;
	let written:string|undefined;
	try {
		for(let n=replay.repairs;n<=5;n++) {
			if (written!==undefined && readFileSync(source,'utf8')!==written) throw new Error('Scene changed during repair');
			writeFileSync(source,code,{flag:written===undefined?'wx':'w'});
			written=code;
			const check=await problemsOf(dir,'film','film',o.gl??'gpu');
			problems=check.problems;
			if(!problems.length && check.draws) {
				const review=await checkProject(dir,['16:9'],o.gl);
				problems=review.filter(f=>f.level==='error').map(f=>f.problem+' '+f.fix);
				if(!problems.length) { accepted=true; return {ok:true,problems}; }
			}
			if(!problems.length) problems=['No frames were drawn.'];
			if(n===5) break;
			const {seconds}=JSON.parse(readFileSync(join(audit,'model.json'),'utf8'));
			const req=[{role:'user',content:'The render duration is fixed at '+seconds+' seconds. The last frame is strictly before that time. All copy shares one cumulative reading budget. Changing local constants does not extend the video.\n'+linePrompt(code,problems)}];
			const save=(name:string,data:string)=>writeFileSync(join(audit,'repair-'+n+'-'+name),data,{flag:'wx'});
			o.onLine?.('numbered repair '+(n+1)+' for '+problems.length+' diagnostic(s)');
			save('request.json',json(req));
			const answer=await chat(m.url,m.key,m.model,req,false,lineSchema,{effort:'off',temperature:.18+n*.06,maxTokens:2800,minutes:8});
			save('answer.txt',answer.replace(/<think>[\s\S]*?<\/think>/g,''));
			try {code=applyLines(code,jsonIn(answer));}
			catch {continue;}
			save('candidate.tsx',code);
		}
		return {ok:false,problems};
	} finally {
		if(!accepted && written!==undefined && existsSync(source) && readFileSync(source,'utf8')===written) unlinkSync(source);
	}
}

export async function finishSolo(dir:string, o:Pick<Options,'gl'|'workers'|'draft'|'onLine'>={}) {
	const record = verifySolo(dir);
	const save = (name:string,data:unknown)=>writeFileSync(join(dir,'authorship',name),json(data));
	save('verification.json',record);
	if(!record.ok) throw new Error('The final project differs from the recorded model work. See authorship/verification.json.');
	const out=join(dir,'final');
	const contact=join(dir,'frames.jpg');
	await sheet(dir,{out:contact,gl:o.gl,columns:4,every:record.seconds/24});
	const result=await render(dir,{gl:o.gl,quality:o.draft?'draft':'final',workers:o.workers??2,out,
		onProgress:(_,n,total)=>o.onLine?.('render '+n+'/'+total)});
	save('render.json',result);
	return { ok:result.videos.length>0 && !result.findings.some(f=>f.level==='error'),dir,record,contact,...result };
}

/** A working scene may miss the style bar. Keep an explicitly labelled draft for
 * inspection. A missing or broken scene never gets replaced with another design. */
export function reviewable(errors: string[]) {
	return errors.length > 0 && errors.every(rule=>['gradient','reading-time','colour-flood'].includes(rule));
}
export async function reviewCandidate(dir:string,o:Pick<Options,'gl'|'workers'|'onLine'> = {}) {
	const source=join(dir,'scenes','film.tsx');
	const replay=replayScene(dir);
	if(!replay.current || existsSync(source)) return;
	writeFileSync(source,replay.current,{flag:'wx'});
	let keep=false;
	try {
		const record=verifySolo(dir);
		if(!record.ok) return;
		const checks=await problemsOf(dir,'film','film',o.gl??'gpu');
		if(!checks.draws) return;
		const findings=await checkProject(dir,['16:9'],o.gl);
		const errors=findings.filter(f=>f.level==='error').map(f=>f.rule);
		if(!reviewable(errors)) return;
		const out=join(dir,'review-only');
		const contact=join(dir,'frames.jpg');
		await sheet(dir,{out:contact,gl:o.gl,columns:4,every:record.seconds/24});
		const result=await render(dir,{gl:o.gl,quality:'draft',workers:o.workers??1,out,force:true,
			onProgress:(_,n,total)=>o.onLine?.('review only '+n+'/'+total)});
		writeFileSync(join(dir,'authorship','verification.json'),json(record));
		writeFileSync(join(dir,'authorship','render.json'),json({...result,reviewOnly:true}));
		keep=true;
		return { ok:false,reviewOnly:true,dir,record,contact,...result };
	} finally {
		if(!keep && existsSync(source) && readFileSync(source,'utf8')===replay.current) unlinkSync(source);
	}
}

export async function solo(dir:string, o:Options) {
	const seconds=o.seconds??12;
	if(!Number.isInteger(seconds) || seconds<10 || seconds>15) throw new Error('Duration must be an integer from 10 to 15 seconds.');
	if(existsSync(dir) && readdirSync(dir).length) throw new SpecError([{path:'project',problem:'destination in use',fix:'choose a new folder'}]);
	if(o.dryRun) return {ok:true,dir,seconds,about:o.about};
	const onLine=(message:string)=>{
		appendFileSync(join(dir,'authorship','progress.log'),new Date().toISOString()+' '+message+'\n');
		o.onLine?.(message);
	};
	o.onLine?.('Asking the configured model for its own treatment');
	const {model}=await selfDirect(dir,o.about,seconds,{model:o.model});
	const result:WriteResult=await writeScene(dir,'film',{model,independent:true,rounds:8,looks:2,gl:o.gl,onLine});
	writeFileSync(join(dir,'authorship','writer.json'),json(result));
	if(!result.ok) {
		const recovery=await recoverSolo(dir,model,{...o,onLine});
		writeFileSync(join(dir,'authorship','recovery.json'),json(recovery));
		if(!recovery.ok) return (await reviewCandidate(dir,{...o,onLine})) ?? {ok:false,dir,model,problems:recovery.problems};
	}
	return finishSolo(dir,{...o,onLine});
}
