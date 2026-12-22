import * as T from 'three';
import type { Assembly, Heard } from '@mgs/spec';
import { air, rub, strike } from './heard.ts';
import { foley, type Scene, type Moment } from './scene.tsx';
import { Studio } from './devices3d.tsx';
import { Three, AreaLight, PerspectiveCamera, memo } from './three.tsx';
import { bounds, place, framing, progress } from './rig.ts';
import { buildSurface } from './surfaces.ts';

// Inspect the actual depth-tested geometry. Render two ID passes when there
// is glazing: a pane and the part behind it can each be visible. No change
// to beauty-pass materials, cameras, or output buffers.
export function visibleParts(gl:T.WebGLRenderer,scene:T.Scene,camera:T.Camera){
	const w=480,h=270;
	const rt=memo('assembly IDs',()=>new T.WebGLRenderTarget(w,h,{depthBuffer:true}));
	const data=new Uint8Array(w*h*4);
	const ids=[''], result:Record<string,number>=Object.create(null);
	const objects:T.Mesh[]=[];
	scene.traverseVisible(o=>{if(o instanceof T.Mesh && o.userData.part)objects.push(o);});
	const save=gl.getRenderTarget(), oldColor=gl.getClearColor(new T.Color()), alpha=gl.getClearAlpha();
	try {
		gl.setRenderTarget(rt);gl.setClearColor(0,1);
		for(const through of objects.some(o=>o.userData.clear)?[false,true]:[false]){
			const pass=new T.Scene();
			for(const o of objects){
				if(through&&o.userData.clear) continue;
				const name=String(o.userData.part);
				if(!ids.includes(name)) ids.push(name);
				const n=ids.indexOf(name);
				const mat=memo('part id '+n,()=>new T.MeshBasicMaterial({color:new T.Color(n/255,0,0),toneMapped:false,side:T.DoubleSide}));
				const m=new T.Mesh(o.geometry,mat);m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);pass.add(m);
			}
			gl.clear();gl.render(pass,camera);gl.readRenderTargetPixels(rt,0,0,w,h,data);
			const counts=new Uint32Array(ids.length);
			for(let i=0;i<data.length;i+=4) counts[data[i]]++;
			for(let i=1;i<ids.length;i++) result[ids[i]]=Math.max(counts[i],result[ids[i]]??0);
		}
	} finally {
		gl.setRenderTarget(save);gl.setClearColor(oldColor,alpha);
	}
	return result;
}

const light={
	soft:[1.03,'#fff6ee','#deebff'],contrast:[.77,'#ffffff','#a0bbec'],bright:[1.21,'#fffffb','#f2faff'],
	warm:[.99,'#ffdab4','#ffece0'],cool:[1,'#daecff','#947fff'],gallery:[.9,'#fff4df','#ffffff'],night:[.61,'#eaf2ff','#838dff'],
} as const;

export function AssemblyView({assembly:a,t,f,orbit}:{assembly:Assembly;t:number;f:{w:number;h:number};orbit?:number}){
	const d=a.design;
	const nodes=place(a,t),rest=memo('rest '+JSON.stringify(d.parts),()=>bounds(place(a,0)));
	const k=2/Math.max(...rest.getSize(new T.Vector3()).toArray());
	const {camera,close,u}=framing(a,nodes,t,f.w/f.h,orbit);
	const x=close?.713:.5;
	const [power,key,fill]=light[d.lighting];
	const ambient=new T.Color(d.background);
	const bg=(scale:number)=>'#'+ambient.clone().multiplyScalar(scale).getHexString();
	const dark=ambient.r*.2126+ambient.g*.7152+ambient.b*.0722<.28;
	const main=dark?'#fcfcfb':'#171819';
	const end=a.edit.shots.at(-1)!.at;
	const reveal=Math.min(1,Math.max(0,(t-end)*3.5));
	const logoWidth=Math.min(1,10/d.brand.length);
	const angle=orbit===undefined?u:.5;
	return <div style={{position:'absolute',inset:0,overflow:'hidden',background:'radial-gradient(ellipse 76% 92% at '+x*100+'% 40%, '+bg(1.36)+', '+bg(.97)+' 58%, '+bg(.68)+')'}}>
		<div style={{position:'absolute',inset:0,background:'linear-gradient(116deg,rgba(255,255,255,.09),transparent 36%,rgba(0,0,0,.045))'}}/>
		<Three f={f} t={t} exposure={1.1} probe={visibleParts}>
			<PerspectiveCamera makeDefault manual fov={camera.fov} aspect={camera.aspect} near={Math.max(.00005,camera.near*k)} far={Math.max(90,camera.far*k)}
				position={camera.position.clone().multiplyScalar(k)} quaternion={camera.quaternion}
				onUpdate={c=>{if(close)c.setViewOffset(camera.aspect,1,-.213*camera.aspect,0,camera.aspect,1);else c.clearViewOffset();c.updateProjectionMatrix();}}/>
			<Studio k={power} sweep={angle*1.35-.72} rim={d.accent}/>
			<AreaLight at={[-2,3,3]} w={3} h={4} power={power*2.6} color={key}/>
			<AreaLight at={[3,1,-1]} w={1} h={4} power={4.5} color={fill}/>
			<group scale={k} dispose={null}>
				{nodes.map(n=>{
					const id='surface '+JSON.stringify(n.p);
					const object=memo(id+' '+n.index,()=>memo(id,()=>buildSurface(n.p)).clone(true));
					return <primitive key={n.p.id+' '+n.index} object={object} matrixAutoUpdate={false} matrix={n.matrix} onUpdate={(o:T.Group)=>{o.matrixWorldNeedsUpdate=true;}}/>;
				})}
			</group>
			{orbit===undefined && <mesh position={[0,rest.min.y*k-.001,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
				<planeGeometry args={[24,24]}/><shadowMaterial transparent opacity={dark?.55:.21} depthWrite={false}/>
			</mesh>}
		</Three>
		{close && <div style={{position:'absolute',left:'7%',top:'50%',transform:'translateY(-50%) translateX('+(-24*(1-reveal)**3)+'px)',opacity:reveal,
			width:'36%',color:main,fontFamily:'"Instrument Sans", sans-serif'}}>
			<div style={{width:74,height:6,background:d.accent,marginBottom:30}}/>
			<div data-text={d.brand} style={{fontSize:Math.min(128*logoWidth,690/Math.max(1,d.brand.length)*1.35),letterSpacing:'-.044em',fontWeight:700,lineHeight:1.05,whiteSpace:'nowrap'}}>{d.brand}</div>
			<div data-text={d.line} style={{fontSize:42,fontWeight:500,marginTop:23,lineHeight:1.12,letterSpacing:'-.02em',textWrap:'balance'}}>{d.line}</div>
		</div>}
	</div>;
}

function sound(a:Assembly):Heard[]{
	const heard:Heard[]=[];
	for(const m of a.edit.moves){
		if(m.sound==='silent')continue;
		const path=(t:number)=>.5*progress(m,t);
		if(m.sound==='paper'||m.sound==='slide') heard.push(rub(m.start,m.end,m.sound==='paper'?'paper':'cloth',path,{gain:.68}));
		if(m.sound==='air'||m.sound==='motor'||m.sound==='slide')heard.push(air(m.start,m.end,path,{gain:.46}));
		if(['air','paper','motor'].includes(m.sound))continue;
		const count=m.steps??1;
		const of=m.sound==='wood'||m.sound==='glass'?m.sound:m.sound==='metal'||m.sound==='ratchet'?'steel':'plastic';
		for(let i=1;i<=count;i++){
			const at=m.start+(m.end-m.start)*i/count;
			heard.push(strike(at,of,{size:m.sound==='thunk'?.77:.2,force:.51,ring:.28,gain:(count>1?.26:.57)}));
		}
	}
	return heard;
}
export function assemblyScene(a:Assembly):Scene {
	return {
		draw:({f,t}:Moment)=>{
			const preview=document.body.dataset.orbit;
			return <AssemblyView assembly={a} f={f} t={t} orbit={preview===undefined?undefined:Number(preview)}/>;
		},
		sound:()=>sound(a),
		cues:()=>a.edit.moves.flatMap(m=>{
			if(m.sound==='motor')return [foley(m.start,'motor.rotate',{duration:m.end-m.start,gain:.45})];
			if(m.sound==='paper')return [foley(m.start,'paper.turn',{gain:.35})];
			if(m.sound==='click'||m.sound==='ratchet')return Array.from({length:m.steps??1},(_,i)=>
				foley(m.start+(m.end-m.start)*(i+1)/(m.steps??1),m.sound==='click'?'switch.click':'washer.detent',{gain:.43}));
			return [];
		}),
		music:()=>({final:a.edit.shots.at(-1)!.at}),
	};
}
