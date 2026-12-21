// Blind evidence first. No subject, model code, brief or file name reaches the viewer call.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { ffmpeg } from '@mgs/engine';
import { chat, jsonIn, modelAt } from './plan.ts';
import { readTreatment } from './self-direct.ts';

const Observation = z.strictObject({
	subject: z.string(), visibleWords: z.array(z.string()).max(10),
	actions: z.array(z.strictObject({ fromFrame:z.int().min(1).max(24), toFrame:z.int().min(1).max(24), observed:z.string() })).max(12),
	framingIssues: z.array(z.string()).max(8),
});
const Verdict = z.strictObject({
	subjectRecognised:z.boolean(), mechanismClear:z.boolean(), brandLegible:z.boolean(),
	visibleEvidence:z.array(z.string()).max(12), unconfirmed:z.array(z.string()).max(12),
});
export const viewerQuestion='Look only at these 24 frames, in time order from left to right across four columns, then down. Name the physical object, any readable words, and observable movements of actual parts, giving frame ranges numbered 1 to 24. Distinguish object motion from changes in viewpoint. Report visible cropping, disconnections or occlusion. Do not infer a mechanism or event from advertising words or from what similar objects usually do. If no action can be seen, leave actions empty.';
export function reviewStatus(result:z.infer<typeof Verdict>,observed:z.infer<typeof Observation>) {
	const evidence=observed.actions.some(a=>a.toFrame>a.fromFrame && a.observed.trim().length>0);
	return result.subjectRecognised && result.mechanismClear && result.brandLegible && evidence &&
		observed.subject.trim().length>0 && observed.visibleWords.length>0 && result.visibleEvidence.length>0 && !result.unconfirmed.length && !observed.framingIssues.length ? 'supported' : 'review';
}

export async function blindReview(dir:string, dryRun=false) {
	const root=existsSync(join(dir,'final')) ? join(dir,'final') : join(dir,'review-only');
	if(!existsSync(root)) throw new Error('Render the film into final/ first.');
	const movies=readdirSync(root,{withFileTypes:true}).filter(f=>f.isFile() && f.name.endsWith('.mp4'));
	if(movies.length!==1) throw new Error('Choose a solo project with one MP4 in its output folder.');
	const clip=join(root,movies[0].name);
	const meta=JSON.parse(readFileSync(join(dir,'authorship','model.json'),'utf8'));
	const seconds=z.int().min(10).max(15).parse(meta.seconds);
	const plan=readTreatment(JSON.parse(readFileSync(join(dir,'authorship','treatment.json'),'utf8')),seconds);
	if(dryRun) return {status:'dry run',folder:root,clip};
	const m=await modelAt({model:meta.model});
	if(!m.vision) throw new Error('This review needs a model with vision.');
	const parent=join(dir,'authorship','reviews');
	mkdirSync(parent,{recursive:true});
	const folder=mkdtempSync(join(parent,'view-'));
	const save=(name:string,data:unknown)=>writeFileSync(join(folder,name),JSON.stringify(data,null,2)+'\n');
	const jpeg=await ffmpeg(['-protocol_whitelist','file','-f','mov','-i',clip,'-vf','fps=24/'+seconds+',scale=320:180,tile=4x6:padding=3:color=gray','-frames:v','1','-q:v','2','-c:v','mjpeg','-f','image2pipe','pipe:1']);
	writeFileSync(join(folder,'frames.jpg'),jpeg);
	const options={effort:'off' as const,temperature:.1,maxTokens:1800,minutes:8};
	const question=viewerQuestion+'\n'+JSON.stringify(z.toJSONSchema(Observation));
	save('question.json',{question,model:m.model});
	const reply=await chat(m.url,m.key,m.model,[{role:'user',content:[{type:'text',text:question},{type:'image_url',image_url:{url:'data:image/jpeg;base64,'+jpeg.toString('base64')}}]}],false,z.toJSONSchema(Observation),options);
	const observation=Observation.parse(jsonIn(reply));
	save('observation.json',observation);
	const compare=[
		'Compare a blind viewer report to a film brief. Only the viewer report counts as evidence. Judge whether the product can be recognised, its main mechanical action and result are visible and its brand can be read. List central claims without direct evidence in unconfirmed, even if the plan or text names them. Do not judge audio. Return the requested JSON.',
		JSON.stringify({observation,brief:meta.brief,expectedBrand:plan.name,intendedAction:plan.summary}),
		JSON.stringify(z.toJSONSchema(Verdict)),
	].join('\n');
	save('comparison.json',{compare});
	const answer=await chat(m.url,m.key,m.model,[{role:'user',content:compare}],false,z.toJSONSchema(Verdict),options);
	const verdict=Verdict.parse(jsonIn(answer));
	const result={status:reviewStatus(verdict,observation),folder,clip,model:m.model,observation,verdict};
	save('review.json',result);
	return result;
}
