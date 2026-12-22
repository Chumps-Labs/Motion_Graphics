// The kinematics and camera are pure functions of the playhead, including
// subframes for shutter blur. The renderer and inspection tools share them.
import { Box3, Matrix4, Vector3, PerspectiveCamera } from 'three';
import { OBB } from 'three/examples/jsm/math/OBB.js';
import type { Act, Assembly, Piece, Viewpoint } from '@mgs/spec';

export const rad=Math.PI/180;
const I=()=>new Matrix4();
const move=(x:number,y:number,z:number)=>I().makeTranslation(x,y,z);
const rx=(deg:number)=>I().makeRotationX(deg*rad);
const ry=(deg:number)=>I().makeRotationY(deg*rad);
const rz=(deg:number)=>I().makeRotationZ(deg*rad);
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const smooth=(x:number)=>x*x*(3-2*x);
const faces={front:I(),back:ry(180),left:ry(-90),right:ry(90),top:rx(-90),bottom:rx(90),inside:I()};

export function progress(m:Act,t:number){
	const u=clamp((t-m.start)/(m.end-m.start));
	if(u===0||u===1) return u;
	const steps=m.steps??1, s=u*steps, p=s%1;
	const value=m.curve==='linear'?p:m.curve==='smooth'?smooth(p):m.curve==='weighted'?smooth(smooth(p)):
		m.curve==='spring'?1-Math.cos(10*p)*Math.pow(1-p,4):1-Math.pow(1-p,4);
	return (Math.floor(s)+value)/steps;
}

function joint(p:Piece,m:Act,value:number){
	const [w,h,d]=p.size;
	const around=(x:number,y:number,rotation:Matrix4)=>move(x,y,-d/2).multiply(rotation).multiply(move(-x,-y,d/2));
	switch(m.joint){
		case 'spin':return rz(value);
		case 'hinge-left':return around(-w/2,0,ry(-value));
		case 'hinge-right':return around(w/2,0,ry(value));
		case 'hinge-top':return around(0,h/2,rx(-value));
		case 'hinge-bottom':return around(0,-h/2,rx(value));
		case 'tilt-x':return rx(value);
		case 'tilt-y':return ry(value);
		case 'slide-x':return move(value,0,0);
		case 'slide-y':return move(0,value,0);
		case 'slide-z':return move(0,0,value);
		case 'press':return move(0,0,-value);
		case 'screw':return move(0,0,value/360*(m.pitch??0)).multiply(rz(value));
	}
}

export interface Placed { p:Piece; matrix:Matrix4; box:Box3; corners:Vector3[]; centre:Vector3; obb:OBB; index:number }
export function place(a:Assembly,t:number):Placed[]{
	const roots=new Map<string,Placed>(), result:Placed[]=[];
	for(const p of a.design.parts) {
		const parent=roots.get(p.parent), inside=p.face==='inside';
		const axis=p.face==='top'||p.face==='bottom'?1:p.face==='left'||p.face==='right'?0:2;
		const base=parent?parent.matrix.clone().multiply(faces[p.face]):I();
		const distance=parent&&!inside?(parent.p.size[axis]+p.size[2])/2:0;
		base.multiply(move(p.offset[0],p.offset[1],distance-(p.recess??0))).multiply(rz(p.roll??0));
		let value=0, current:Act|undefined;
		for(const m of a.edit.moves) if(m.part===p.id && t>=m.start){
			current=m;
			value+=(m.to-value)*progress(m,t);
		}
		if(current) base.multiply(joint(p,current,value));
		const half=new Vector3(...p.size).multiplyScalar(.5);
		for(let i=0;i<(p.count??1);i++){
			const matrix=base.clone();
			if(p.count && p.radius) matrix.multiply(rz(-360*i/p.count)).multiply(move(0,p.radius,0));
			if(p.count && p.step) matrix.multiply(move(i*p.step[0],i*p.step[1],0));
			const centre=new Vector3().setFromMatrixPosition(matrix);
			const corners=Array.from({length:8},(_,k)=>new Vector3(k&1?half.x:-half.x,k&2?half.y:-half.y,k&4?half.z:-half.z).applyMatrix4(matrix));
			const box=new Box3().setFromPoints(corners);
			const obb=new OBB(new Vector3(),half.clone().multiplyScalar(.989)).applyMatrix4(matrix);
			const node={p,matrix,centre,box,corners,obb,index:i};
			roots.set(p.id,node);
			result.push(node);
		}
	}
	return result;
}
export function bounds(nodes:Placed[]){
	const b=new Box3();
	for(const n of nodes) b.union(n.box);
	return b;
}
export function framing(a:Assembly, nodes:Placed[], t:number, aspect=16/9, preview?:number){
	const shots=a.edit.shots;
	const i=Math.max(0,shots.findLastIndex(s=>s.at<=t));
	const s:Viewpoint=preview===undefined?shots[i]:{at:0,yaw:preview,pitch:14,arc:0,focus:'all',fill:.8,push:0};
	const u=smooth(clamp((t-s.at)/((shots[i+1]?.at??a.seconds)-s.at)));
	const close=preview===undefined && i===shots.length-1;
	const ids=new Set([s.focus,...s.keep??[]]);
	const targets=nodes.filter(n=>ids.has('all')||ids.has(n.p.id));
	const target=bounds(targets).getCenter(new Vector3());
	const pitch=s.pitch*rad, yaw=(s.yaw+u*s.arc)*rad;
	const outward=new Vector3(Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw));
	const right=new Vector3(Math.cos(yaw),0,-Math.sin(yaw)), up=new Vector3().crossVectors(outward,right);
	const fov=27, tan=Math.tan(.5*fov*rad);
	const fill=Math.max(.2, Math.min(.96,s.fill*(1+s.push*u)));
	// Fit *every* corner in perspective, including the near side. Reserve a
	// separate column for type at the end without moving the product's pivot.
	let dist=.001;
	for(const n of targets) for(const point of n.corners){
		const q=point.clone().sub(target);
		dist=Math.max(dist,q.dot(outward)+Math.max(Math.abs(q.dot(up)),Math.abs(q.dot(right))/(aspect*(close?.54:1)))/(tan*fill));
	}
	const camera=new PerspectiveCamera(fov,aspect, Math.max(.0001,dist/10000), Math.max(1e5,dist*8));
	camera.position.copy(target).addScaledVector(outward,dist);
	camera.lookAt(target);
	if(close) camera.setViewOffset(aspect,1,-.213*aspect,0,aspect,1);
	camera.updateMatrixWorld();
	return {camera,shot:s,close,u,dist};
}

// Conservative checks on rigid envelopes. Intentional overlaps (recessed
// fittings, parts nested in openings) are not mesh-level collision tests.
export function auditAssembly(a:Assembly) {
	const errors=new Set<string>(), warnings=new Set<string>();
	const rest=place(a,0), floor=bounds(rest).min.y;
	const scale=Math.max(...a.design.parts[0].size), eps=scale*.0001;
	const idMap=new Map(rest.map(r=>[r.p.id,r]));
	for(const n of rest) {
		const {p}=n;
		const parent=idMap.get(p.parent);
		if(!parent) continue;
		if(p.face!=='inside' && (p.recess??0)<-eps) warnings.add(p.id+' has an intentional stand-off or gap');
		if(p.face!=='inside' && (p.recess??0)>=p.size[2] && parent.p.shape==='box') warnings.add(p.id+' may be buried in '+p.parent);
		if(!n.box.clone().expandByScalar(eps).intersectsBox(parent.box) && (p.recess??0)>=0) errors.add(p.id+' misses its mount on '+p.parent+' at rest');
	}
	const times=new Set([0,a.seconds-1/30,...a.edit.shots.map(s=>s.at)]);
	for(const m of a.edit.moves) for(let k=0;k<=8;k++) times.add(m.start+(m.end-m.start)*k/8);
	const active=new Set(a.edit.moves.map(m=>m.part));
	for(const p of a.design.parts) if(active.has(p.parent)) active.add(p.id);
	for(const t of times) {
		const nodes=place(a,t);
		for(const [i,n] of nodes.entries()) {
			if(n.box.min.y<floor-scale*.005) warnings.add(n.p.id+' travels below the rest plane');
			if(!active.has(n.p.id)) continue;
			for(const other of nodes){
				if(n.p.parent!==other.p.parent || n.p.id===other.p.id || n.p.face!==other.p.face ||
					(active.has(other.p.id)&&nodes.indexOf(other)<i) || n.p.face==='inside' || n.index || other.index) continue;
				if(['label','ring','torus','tube','lathe'].includes(n.p.shape)||['label','ring','torus','tube','lathe'].includes(other.p.shape)) continue;
				if(n.box.intersectsBox(other.box)&&n.obb.intersectsOBB(other.obb))
					warnings.add(n.p.id+' and '+other.p.id+' have intersecting envelopes, check clearance');
			}
		}
	}
	return {errors:[...errors],warnings:[...warnings],samples:times.size,floor,parts:rest.length};
}
