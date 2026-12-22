import type { Assembly } from '@mgs/spec';
import { framing, place } from './rig.ts';

// Isolate each moving joint under the camera that actually sees it. Compare
// equivalent points at the active and rest value with all other joints fixed.
// This measures projected travel, not camera motion or object recognition.
export function screenTravel(a:Assembly){
	const last=new Map<string,number>();
	return a.edit.moves.map((m,index)=>{
		const from=last.get(m.part)??0;
		last.set(m.part,m.to);
		const locked={...a,edit:{...a.edit,moves:a.edit.moves.map((v,i)=>i===index?{...v,to:from}:v)}};
		const family=new Set([m.part]);
		for(const p of a.design.parts) if(family.has(p.parent)) family.add(p.id);
		let maximum=0, bestTime=m.start, pixels=0;
		const samples=Math.min(48,Math.max(8,Math.ceil(Math.abs(m.to-from)/42)));
		for(let step=1;step<=samples;step++){
			const t=m.start+(m.end-m.start)*step/samples;
			const moving=place(a,t),still=place(locked,t);
			const {camera}=framing(a,moving,t);
			let distance2=0,n=0;
			for(const [i,part] of moving.entries()){
				if(!family.has(part.p.id)) continue;
				for(const [k,corner] of part.corners.entries()){
					const p=corner.clone().project(camera);
					const q=still[i].corners[k].clone().project(camera);
					if(Math.abs(p.z)>=1||Math.abs(q.z)>=1||Math.abs(p.x)>1.05||Math.abs(p.y)>1.05)continue;
					const dist=Math.hypot(960*(p.x-q.x),540*(p.y-q.y));
					maximum=Math.max(maximum,dist);distance2+=dist*dist;n++;
				}
			}
			const rms=Math.sqrt(distance2/Math.max(n,1));
			if(rms>pixels){pixels=rms;bestTime=t;}
		}
		const round=(n:number)=>Math.round(n*100)/100;
		return {part:m.part,joint:m.joint,start:m.start,end:m.end,peakAt:round(bestTime),rmsPixels:round(pixels),maxPixels:round(maximum),subtle:pixels<6};
	});
}
