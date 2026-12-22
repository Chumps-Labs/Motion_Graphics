// Editable hard-surface assemblies. Sizes are millimetres in a part's local
// frame. Its +Z axis is the outward normal of the selected mounting face.
import { z } from 'zod';

const name = z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const mm = z.number().min(.01).max(5000);
const distance = z.number().min(-5000).max(5000);
const time = z.number().min(0).max(15);
export const Piece = z.strictObject({
	id: name,
	shape: z.enum(['box','disc','ring','cap','sphere','cone','panel','label','capsule','hex','torus','lathe','tube','path','loft','wedge']),
	size: z.tuple([mm,mm,mm]),
	parent: name, face: z.enum(['front','back','left','right','top','bottom','inside']),
	offset: z.tuple([distance,distance]),
	finish: z.enum(['paint','satin','rubber','polymer','enamel','ceramic','aluminium','steel','copper','chrome','glass','tinted','frosted','light','paper','wood','carbon','clay','velvet','brass']),
	color,
	recess: distance.optional(), roll: z.number().min(-360).max(360).optional(),
	edge: z.number().min(0).max(1000).optional(),
	bore: z.number().min(.02).max(.98).optional(), opening:z.tuple([mm,mm]).optional(),
	text: z.string().min(1).max(50).optional(),
	detail: z.enum(['none','seam','rim','flutes','knurl','vents','dots','grooves','ticks','thread','brushed']).optional(),
	count: z.int().min(2).max(90).optional(), radius: mm.optional(),
	step: z.tuple([distance,distance]).optional(),
	points: z.array(z.tuple([distance,distance])).min(2).max(32).optional(),
});
export const Design = z.strictObject({
	brand:z.string().trim().min(1).max(26), line:z.string().trim().min(1).max(45),
	description:z.string().trim().min(4).max(210),
	lighting:z.enum(['soft','contrast','bright','warm','cool','gallery','night']),
	background:color, accent:color, parts:z.array(Piece).min(2).max(64),
});
export const Act = z.strictObject({
	part:name, joint:z.enum(['slide-x','slide-y','slide-z','spin','hinge-left','hinge-right','hinge-top','hinge-bottom','tilt-x','tilt-y','screw','press']),
	start:time,end:time,to:z.number().min(-36000).max(36000),
	curve:z.enum(['smooth','linear','spring','weighted','snap']),
	sound:z.enum(['silent','click','thunk','metal','paper','slide','motor','ratchet','glass','wood','plastic','air']),
	steps:z.int().min(1).max(60).optional(), pitch:distance.optional(),
});
export const Viewpoint = z.strictObject({
	at:time, focus:name,
	yaw:z.number().min(-180).max(180), pitch:z.number().min(-75).max(85),
	arc:z.number().min(-100).max(100), fill:z.number().min(.25).max(.96),
	push:z.number().min(-.4).max(.45),
	keep:z.array(name).max(5).optional(),
});
export const Edit = z.strictObject({
	mood:z.enum(['calm','driving','bright']), key:z.string().regex(/^[A-G][#b]? (major|minor)$/),
	moves:z.array(Act).min(1).max(32), shots:z.array(Viewpoint).min(2).max(12),
});
export const Assembly = z.strictObject({version:z.literal(1),seconds:z.int().min(10).max(15),design:Design,edit:Edit});
export type Assembly = z.infer<typeof Assembly>;
export type Piece = z.infer<typeof Piece>;
export type Act = z.infer<typeof Act>;
export type Viewpoint = z.infer<typeof Viewpoint>;
export type Design = z.infer<typeof Design>;
export type Edit = z.infer<typeof Edit>;

/** References are intentionally sequential so every mount is unambiguous.
 * The only free object is the root. Repeated parts share a single identity. */
export function designIssues(d: Design) {
	const errors:string[] = [], ids = new Map<string,Piece>();
	let pieces=0;
	for(const [i,p] of d.parts.entries()){
		const bad=(msg:string)=>errors.push(p.id+': '+msg);
		if(['world','all'].includes(p.id)||ids.has(p.id)) bad('use a unique id other than world or all');
		if(i===0 ? p.parent!=='world' : !ids.has(p.parent)) bad(i?'attach to an earlier part':'set parent to world on the first part');
		if(ids.get(p.parent)?.count) bad('mount to a single part, not a repeated detail');
		if(p.opening && (p.shape!=='panel'||p.bore||p.opening[0]>=p.size[0]||p.opening[1]>=p.size[1])) bad('opening '+p.opening.join(' x ')+' must be strictly smaller in BOTH dimensions than face '+p.size[0]+' x '+p.size[1]+'. Select panel, omit bore and adjust or omit opening.');
		if(p.shape==='label' && !p.text) bad('provide text');
		if(p.count && !p.step && !p.radius) bad('give step or radius for copies');
		if(p.step && p.radius) bad('choose step or radius, not both');
		if(!i && p.count) bad('use a single root');
		if(['path','lathe','tube'].includes(p.shape) && !p.points) bad('provide points');
		if(p.points && (p.shape==='lathe' && p.points.some(([r])=>r<0))) bad('lathe uses [nonnegative radius, height]. For a planar outline with signed coordinates change shape to path. For a turned solid fix radius values.');
		if(p.points && ['lathe','tube','path'].includes(p.shape)){
			const pts=new Set(p.points.map(v=>v.join(',')));
			if(pts.size < (p.shape==='path'?3:2) || (p.shape==='lathe' && !p.points.some(([r])=>r>0))) bad('degenerate profile or path');
		}
		pieces+=p.count??1;
		ids.set(p.id,p);
	}
	if(pieces>360) errors.push('limit the assembly to 360 pieces including copies');
	return errors;
}

export function editIssues(a:Assembly) {
	const ids=new Set(a.design.parts.map(p=>p.id));
	const errors:string[]=[];
	const prev=new Map<string,Act>();
	for(const m of a.edit.moves){
		if(!ids.has(m.part)) errors.push('unknown moving part '+m.part);
		if(m.end>a.seconds || m.end-m.start<.05) errors.push(m.part+': interval must last at least .05s and fit the movie');
		const last=prev.get(m.part);
		if(last && (last.end>m.start || last.joint!==m.joint)) errors.push(m.part+': use one joint, in chronological order without overlap');
		if((last?.to??0)===m.to) errors.push(m.part+': movement must change the previous value');
		if((m.joint.startsWith('slide')||m.joint==='press') && Math.abs(m.to)>5000) errors.push(m.part+': travel exceeds 5000 mm');
		if(m.joint==='screw' && !m.pitch) errors.push(m.part+': screw needs pitch in mm per turn');
		prev.set(m.part,m);
	}
	if(!a.edit.moves.some(m=>m.part!==a.design.parts[0].id)) errors.push('move at least one component relative to the body');
	for(const [i,s] of a.edit.shots.entries()){
		if((!i && s.at!==0) || (i && s.at-a.edit.shots[i-1].at<.35) || s.at>=a.seconds) errors.push('start at zero, then list cuts at least 0.35s apart before the end');
		for(const id of [s.focus,...s.keep??[]]) if(id!=='all'&&!ids.has(id)) errors.push('unknown shot target '+id);
	}
	const end=a.edit.shots.at(-1)!;
	if(end.focus!=='all'||end.at>a.seconds-1.8) errors.push('finish on all for at least 1.8 seconds of readable branding');
	return errors;
}
export function readAssembly(raw:unknown):Assembly {
	const a=Assembly.parse(raw);
	const errors=[...designIssues(a.design),...editIssues(a)];
	if(errors.length) throw new Error(errors.join('\n'));
	return a;
}
