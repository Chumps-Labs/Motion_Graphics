// Autonomous creative direction. Only the brief, engine vocabulary and file contract are inputs.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { Brand, MEDIA, parseWith, SpecError, Video } from '@mgs/spec';
import type { PlanOpts } from './plan.ts';

const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const Treatment = z.strictObject({
	name: z.string().min(1).max(32),
	title: z.string().min(1).max(82),
	primary: colour, accent: colour, ink: colour, paper: colour,
	medium: z.enum(['own','object','gloss','print','ink','thread','craft']),
	mood: z.enum(['bright','calm','driving']),
	score: z.enum(['auto','picture','beat']),
	key: z.string().regex(/^[A-G][#b]? (major|minor)$/),
	summary: z.string().min(4).max(240),
	direction: z.string().min(20).max(2200),
	timeline: z.array(z.strictObject({ at: z.number().nonnegative(), seen: z.string().min(1).max(450), heard: z.string().min(1).max(180) })).min(3).max(14),
});
export type Treatment = z.infer<typeof Treatment>;
const json = (x: unknown) => JSON.stringify(x, null, 2) + '\n';
const xml = (s: string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function readTreatment(raw: unknown, seconds: number) {
	const plan = Treatment.parse(raw);
	if (plan.timeline.some((row, i, all) => row.at >= seconds || (i > 0 && all[i-1].at >= row.at)))
		throw new Error('Moments must increase strictly within the running time, measured in seconds.');
	return plan;
}

export function directorPrompt(seconds: number) {
	return [
		'You are the sole director and designer of an original commercial. Decide the product design, brand, look, camera, performance, timing, music, sounds, copy and edit yourself. No unsupported factual claims.',
		'Return one JSON treatment. A second call to you will implement this plan in one self-contained Chumps Motion scene with your own cuts. There are no supplied templates, models, photographs or other project assets.',
		'The frame is 1920 by 1080. Duration in seconds is ' + seconds + '. List key visible moments in increasing order, at times in seconds from zero to strictly before the end, including all mechanical actions. Use 3 to 14 rows.',
		'Use six-digit hex colours with #. Keep the summary under 240 characters. Choose score auto for physical event sound, picture for scoring to motion, or beat for a groove. Give the key as a note and major or minor.',
		'Available drawing kits',
		...Treatment.shape.medium.options.map(id => id + ' = ' + MEDIA[id].name + ' (' + MEDIA[id].about + ')'),
		'Return only the object specified by this schema.',
		JSON.stringify(z.toJSONSchema(Treatment)),
	].join('\n');
}

export function projectFiles(plan: Treatment, brief: string, seconds: number) {
	const { name, primary, accent, ink, paper, medium, title, score, key, mood, summary } = plan;
	const brand = parseWith(Brand,{ name, colours:{primary,accent,ink,paper}, logo:'logo.svg' });
	const video = { spec:1, title, formats:['16:9'], fps:30, style:{ mix:{ medium }, transition:'cut' },
		music:{ bpm:120, key, mood, score, discovery:'offline', design:{} },
		shots:[{ id:'film', type:'custom', scene:'film', beats:seconds*2, shows:summary }] };
	parseWith(Video, video);
	const line = (s:string) => s.replace(/[\r\n|]/g, ' ');
	const direction = [
		'# ' + line(title), '', 'Brief', line(brief), '', 'Brand', line(name), JSON.stringify(brand.colours), '', 'Direction', line(plan.direction), '',
		'### 1. `film`, ' + seconds*2 + ' beats (' + seconds + ' s). ' + line(summary), '',
		'| s | seen | heard |', '|---|---|---|',
		...plan.timeline.map(r => '| ' + r.at + ' | ' + line(r.seen) + ' | ' + line(r.heard) + ' |'), '',
	].join('\n');
	return {
		'brief.md': brief + '\n', 'direction.md': direction, 'brand.json': json(brand), 'video.json': json(video),
		'logo.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 120"><text x="400" y="92" text-anchor="middle" fill="' + ink + '" font-size="' + Math.min(98,Math.floor(720/name.length)) + '">' + xml(name) + '</text></svg>\n',
	};
}

export async function selfDirect(dir: string, brief: string, seconds: number, o: PlanOpts = {}) {
	if (existsSync(dir) && readdirSync(dir).length) throw new SpecError([{path:'project',problem:'destination in use',fix:'choose a new folder'}]);
	const { chat, jsonIn, modelAt } = await import('./plan.ts');
	const m = await modelAt(o);
	const messages = [{role:'system',content:directorPrompt(seconds)}, {role:'user',content:brief}];
	const audit = join(dir,'authorship');
	mkdirSync(audit,{recursive:true});
	const save = (name:string,data:string) => writeFileSync(join(audit,name),data,{flag:'wx'});
	save('model.json',json({model:m.model, vision:m.vision, seconds, brief}));
	for (let n=1;n<=3;n++) {
		save('direction-'+n+'-request.json',json(messages));
		const answer = await chat(m.url,m.key,m.model,messages,false,z.toJSONSchema(Treatment),{effort:'off',temperature:.55,maxTokens:3000,minutes:12});
		save('direction-'+n+'-answer.txt',answer.replace(/<think>[\s\S]*?<\/think>/g,''));
		let plan: Treatment;
		try { plan = readTreatment(jsonIn(answer),seconds); }
		catch (e) {
			if(n===3) throw e;
			messages.push({role:'assistant',content:answer},{role:'user',content:'Correct the JSON. ' + (e as Error).message.slice(0,1000)});
			continue;
		}
		const files = projectFiles(plan,brief,seconds);
		for (const [file,data] of Object.entries(files)) writeFileSync(join(dir,file),data,{flag:'wx'});
		save('treatment.json',json(plan));
		return {model:m.model,vision:m.vision,plan};
	}
	throw new Error('No usable treatment');
}
