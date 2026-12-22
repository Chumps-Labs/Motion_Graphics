import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, Box3 } from 'three';
import { Piece,readAssembly, type Assembly } from '@mgs/spec';
import { auditAssembly, framing, place, progress } from '../src/rig.ts';
import { surface,buildSurface } from '../src/surfaces.ts';
import { screenTravel } from '../src/travel.ts';

const fixture=():Assembly=>readAssembly({
	version:1,seconds:10,
	design:{brand:'Geometry',line:'A study',description:'A test assembly',background:'#444444',accent:'#dddddd',lighting:'soft',
		parts:[
			{id:'base',shape:'box',parent:'world',face:'front',size:[100,80,30],offset:[0,0],finish:'paint',color:'#cc7733'},
			{id:'flap',shape:'box',parent:'base',face:'front',size:[20,20,4],offset:[0,0],finish:'steel',color:'#bbbbbb'},
			{id:'mark',shape:'cap',parent:'flap',face:'front',size:[5,5,2],offset:[2,0],finish:'ceramic',color:'#ffffff'},
		]},
	edit:{mood:'calm',key:'C major',moves:[{part:'flap',start:1,end:3,joint:'hinge-left',to:90,curve:'smooth',sound:'click'}],
		shots:[{focus:'all',yaw:30,pitch:10,fill:.9,at:0,arc:-60,push:.12},{focus:'all',yaw:10,pitch:20,fill:.83,at:7,arc:-8,push:.1}]},
});
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-5,a+' should be '+b);
test('mount on any face with the correct axis and no hand rotation',()=>{
	const a=fixture();
	for(const [name,axis] of Object.entries({top:[0,1,0],bottom:[0,-1,0],left:[-1,0,0],right:[1,0,0],front:[0,0,1],back:[0,0,-1]})){
		a.design.parts[1].face=name as Piece['face'];
		const [,child]=place(a,0);
		const normal=new Vector3(0,0,1).transformDirection(child.matrix);
		near(normal.distanceTo(new Vector3(...axis)),0);
		near(child.centre.length(),a.design.parts[0].size[axis.findIndex(Boolean)]/2+2);
	}
	a.design.parts[0].size[2]=70;
	near(place(a,0)[1].centre.z,-37);
});
test('hinge holds the rear edge, children follow, seeks are order-independent',()=>{
	const a=fixture();
	const check=(t:number)=>{
		const [,flap,mark]=place(a,t);
		near(new Vector3(-10,0,-2).applyMatrix4(flap.matrix).distanceTo(new Vector3(-10,0,15)),0);
		near(mark.centre.distanceTo(flap.centre),Math.sqrt(13));
		return flap.matrix.toArray();
	};
	const first=check(2);check(3);check(0);
	assert.deepEqual(first,check(2));near(place(a,3)[1].centre.z,25);
});
test('absolute slides hold, return and interpolate. Screw pitch and press directions are local',()=>{
	const a=fixture(),m=a.edit.moves[0];
	m.joint='slide-z';m.to=10;
	a.edit.moves.push({...m,start:5,end:6,to:0});
	for(const [t,z] of [[0,17],[2,22],[4,27],[6,17]])near(place(a,t)[1].centre.z,z);
	m.joint='screw';m.pitch=4;m.to=720;near(place(a,3)[1].centre.z,25);
	m.joint='press';m.to=1;near(place(a,3)[1].centre.z,16);
	m.steps=4;near(progress(m,1.5),.25);near(progress(m,3),1);
});
test('fit all eight corners across an orbit, motion and final title reserve',()=>{
	const a=fixture();
	for(let i=0;i<40;i++){
		const t=i/4,nodes=place(a,t),{camera,close}=framing(a,nodes,t);
		for(const n of nodes)for(const corner of n.corners){
			const p=corner.clone().project(camera);
			assert.ok(Math.abs(p.y)<1&&Math.abs(p.x)<1&&p.z<1&&p.z>-1);
			if(close)assert.ok(p.x>-.14);
		}
	}
});
test('bad references, detached fittings, penetrating motion and overlapping tracks are caught',()=>{
	const a=fixture();
	assert.deepEqual(auditAssembly(a).errors,[]);
	a.design.parts[2].offset=[180,0];assert.ok(auditAssembly(a).errors.some(e=>e.startsWith('mark')));
	a.edit.moves[0].joint='slide-y';a.edit.moves[0].to=-110;
	assert.ok(auditAssembly(a).warnings.some(w=>w.includes('rest plane')));
	a.edit.moves.push({...a.edit.moves[0]});assert.throws(()=>readAssembly(a),/overlap/);
	a.design.parts[2].id='flap';assert.throws(()=>readAssembly(a),/unique/);
});
test('primitives have finite positions and normals, with a planar optical disc',()=>{
	const p=fixture().design.parts[1];
	for(const shape of Piece.shape.shape.options){
		const g=surface({...p,shape,points:[[1,0],[3,1],[2,2],[1,3]]});
		for(const attr of ['position','normal'])assert.ok(g.attributes[attr].array.every(Number.isFinite),shape);
		g.computeBoundingBox();assert.ok(!g.boundingBox!.isEmpty());
	}
	const disc=surface({...p,shape:'disc'}), pos=disc.attributes.position;
	for(let i=0;i<pos.count;i++)if(pos.getZ(i)>1.99&&Math.hypot(pos.getX(i),pos.getY(i))<1)near(disc.attributes.normal.getZ(i),1);
	for(const detail of Piece.shape.detail.unwrap().options){
		const obj=buildSurface({...p,detail});
		assert.ok(!new Box3().setFromObject(obj).isEmpty(),detail);
	}
});
test('projected travel distinguishes a long-axis twist from a swing under the same moving camera',()=>{
	const a=fixture();
	a.design.parts.pop();a.design.parts[1].size=[1,60,1];
	const m=a.edit.moves[0];m.to=25;
	m.joint='tilt-y';
	const twist=screenTravel(a)[0];
	m.joint='spin';
	const swing=screenTravel(a)[0];
	assert.ok(twist.subtle && !swing.subtle && swing.rmsPixels>twist.rmsPixels*20);
});
test('through holes stay clear, solid faces occlude',async()=>{
	const {Mesh,Raycaster}=await import('three');
	const p=fixture().design.parts[1];
	const ray=new Raycaster(new Vector3(0,0,15),new Vector3(0,0,-1));
	for(const q of [{bore:.5},{opening:[6,4] as [number,number]},{}]){
		const g=surface({...p,shape:'panel',...q});
		assert.equal(ray.intersectObject(new Mesh(g)).length===0,!!Object.keys(q).length);
	}
});
