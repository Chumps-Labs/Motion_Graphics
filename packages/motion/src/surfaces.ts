// All surfaces use the same envelope and outward +Z convention as the rig.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Piece } from '@mgs/spec';

const materials:Record<Piece['finish'],[number,number,number]> = {
	paint:[.28,.16,.6], satin:[.44,.12,.15], rubber:[.86,0,0], polymer:[.36,0,.25], enamel:[.2,.14,.85],
	ceramic:[.18,0,.76], aluminium:[.37,.81,.23],steel:[.23,.9,.34],copper:[.29,.86,.28],chrome:[.12,.96,.3],
	glass:[.08,.12,1],tinted:[.14,.21,1],frosted:[.54,0,.2],light:[.24,0,.44],paper:[.8,0,0],wood:[.55,.08,.25],
	carbon:[.38,.32,.32],clay:[.92,0,0],velvet:[.87,0,0],brass:[.34,.84,.42],
};
export const clear=(p:Piece)=>['glass','tinted','frosted'].includes(p.finish);

function finish(p:Piece) {
	const [roughness,metalness,clearcoat]=materials[p.finish];
	const mat=new T.MeshPhysicalMaterial({color:p.color,roughness,metalness,clearcoat,clearcoatRoughness:.16});
	if(clear(p)){
		// Real-time reflection proxy. Keep the mechanism behind the cover visible.
		mat.transparent=true;
		mat.opacity=p.finish==='glass'?.28:p.finish==='tinted'?.54:.7;
		mat.depthWrite=false;
	}
	if(p.finish==='light'){mat.emissive.set(p.color);mat.emissiveIntensity=1.7;}
	if(p.finish==='velvet'||p.finish==='rubber'){mat.sheen=.45;mat.sheenColor.set(p.color);}
	if(p.detail==='brushed'||p.finish==='wood'||p.finish==='carbon'){
		const w=256, data=new Uint8Array(w*w*4);
		for(let i=0;i<w*w;i++){
			const x=i%w,y=Math.floor(i/w);
			const noise=Math.sin(y*217+x*.06)*.5+Math.sin(y*273+x*.009)*.5;
			const f=p.finish==='carbon' ? Math.cos(x*.63)*Math.sin(y*.63) : p.finish==='wood' ? Math.cos(y*.52+Math.sin(x*.06+y*.02)*3)*.57+noise*.43:noise;
			const c=Math.round(215+f*37);
			data.set([c,c,c,255],4*i);
		}
		mat.map=new T.DataTexture(data,w,w);
		mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping;
		mat.map.minFilter=T.LinearMipmapLinearFilter;
		mat.map.magFilter=T.LinearFilter;
		mat.map.generateMipmaps=true;mat.map.needsUpdate=true;
	}
	return mat;
}
const v=(r:number,y:number)=>new T.Vector2(r,y);
function turn(points:number[][]){
	return new T.LatheGeometry(points.map(([r,y])=>v(r,y)),96).rotateX(Math.PI/2);
}
function fit(g:T.BufferGeometry,dimensions:number[]){
	g.center();g.computeBoundingBox();
	const b=g.boundingBox!.getSize(new T.Vector3());
	const k=(n:number,i:number)=>n>1e-8?dimensions[i]/n:1;
	return g.scale(k(b.x,0),k(b.y,1),k(b.z,2));
}
export function surface(p:Piece):T.BufferGeometry {
	const [w,h,d]=p.size,small=Math.min(...p.size);
	const r=Math.min((p.edge??small*.095),small*.495), hole=p.bore??.72;
	switch(p.shape){
		case 'panel':
			if(p.bore||p.opening){
				const [ow,oh]=p.opening??[Math.min(w,h)*p.bore!,Math.min(w,h)*p.bore!];
				const e=Math.min(r,(w-ow)/6,(h-oh)/6);
				const sh=new T.Shape(), hole=new T.Path();
				const x=w/2-e,y=h/2-e,f=Math.min(x,y)*.06;
				sh.moveTo(-x+f,-y);sh.lineTo(x-f,-y);sh.quadraticCurveTo(x,-y,x,-y+f);
				sh.lineTo(x,y-f);sh.quadraticCurveTo(x,y,x-f,y);sh.lineTo(-x+f,y);sh.quadraticCurveTo(-x,y,-x,y-f);
				sh.lineTo(-x,-y+f);sh.quadraticCurveTo(-x,-y,-x+f,-y);
				if(p.opening){
					const a=ow/2+e,b=oh/2+e;
					hole.moveTo(-a,-b);hole.lineTo(-a,b);hole.lineTo(a,b);hole.lineTo(a,-b);hole.closePath();
				}else hole.absarc(0,0,ow/2+e,0,Math.PI*2,true);
				sh.holes.push(hole);
				return new T.ExtrudeGeometry(sh,{depth:d-2*e,bevelEnabled:e>0,bevelThickness:e,bevelSize:e,bevelSegments:4,curveSegments:42}).center();
			}
			return new RoundedBoxGeometry(w,h,d,r?4:1,r);
		case 'box':return new RoundedBoxGeometry(w,h,d,r?4:1,r);
		case 'sphere':return fit(new T.SphereGeometry(1,64,36),p.size);
		case 'label':return new T.PlaneGeometry(w,h);
		case 'disc': case 'ring': case 'cone': {
			const b=p.shape==='ring'?hole:0, outer=p.shape==='cone'?hole:1;
			const e=Math.min(2*r/Math.min(w,h), (1-b)*.35,outer*.4);
			const z=r/d;
			// Split the bore wall normals from the planar face. Closing a solid
			// profile down the axis otherwise makes a flat face look concave.
			const points=[[b,0],[1-e-.003,0],[1-e,0],[1-e*.26,z*.26],[1,z],[outer,1-z],
				[outer-e*.26,1-z*.26],[outer-e,1],[outer-e-.003,1],[b,1]];
			if(b)points.push([b,1],[b,0]);
			return fit(turn(points),p.size);
		}
		case 'cap':{
			const ratio=Math.min(1,d/(Math.min(w,h)*.5));
			const angle=2*Math.atan(ratio);
			const profile=Array.from({length:32},(_,i)=>[Math.sin(angle*(1-i/31)),Math.cos(angle*(1-i/31))]);
			return fit(turn([[0,Math.cos(angle)],...profile]),p.size);
		}
		case 'lathe':return fit(turn(p.points!),p.size);
		case 'torus':return fit(new T.TorusGeometry((1+hole)/2,(1-hole)/2,24,96),p.size);
		case 'loft':case 'hex':return fit(new T.CylinderGeometry(p.shape==='loft'?hole:1,1,1,p.shape==='loft'?4:6).rotateY(p.shape==='loft'?Math.PI/4:0).rotateX(Math.PI/2),p.size);
		case 'capsule': {
			const g=new T.CapsuleGeometry(small/2,Math.max(w,h)-small,10,40);
			return fit(w>h?g.rotateZ(Math.PI/2):g,p.size);
		}
		case 'tube':{
			const pts=p.points!.map(([x,y])=>new T.Vector3(x,y,0));
			return fit(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(64,pts.length*10),d/2,16),p.size);
		}
		case 'path':case 'wedge': {
			const profile=p.shape==='wedge'?[[0,0],[w,0],[0,h]]:p.points!;
			const shape=new T.Shape(profile.map(([x,y])=>v(x,y)));
			return fit(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:r>0,bevelSegments:4,bevelThickness:r,bevelSize:r}),p.size);
		}
	}
}

function label(p:Piece){
	const c=document.createElement('canvas');
	const [w,h]=p.size;
	c.width=Math.min(2048,Math.max(128,Math.round(160*w/h)));c.height=160;
	const g=c.getContext('2d')!;
	g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
	g.font='650 127px "Instrument Sans",sans-serif';
	g.fillText(p.text!,c.width*.5,84,c.width*.99);
	const map=new T.CanvasTexture(c);map.anisotropy=8;
	return new T.MeshBasicMaterial({map,color:p.color,transparent:true,depthWrite:false,alphaTest:.1});
}
function detailing(p:Piece,group:T.Group){
	const [w,h,d]=p.size,r=Math.min(w,h)/2;
	const mode=p.detail;
	if(!mode||mode==='none'||mode==='brushed'||p.shape==='label') return;
	const mat=new T.MeshStandardMaterial({color:new T.Color(p.color).multiplyScalar(.3),roughness:.55,metalness:.32});
	const strokes:T.BufferGeometry[]=[];
	const add=(g:T.BufferGeometry)=>strokes.push(g.index?g.toNonIndexed():g);
	if(mode==='rim'||mode==='seam'){
		const wire=Math.min(r*.018,d*.045);
		if(mode==='rim') mat.color.set('#b8b9bc');
		if(p.shape==='panel'||p.shape==='box'){
			const outline=new T.Shape();
			const a=w*.48,b=h*.48,k=Math.min(a,b)*.09;
			outline.moveTo(-a+k,-b);
			outline.lineTo(a-k,-b);outline.quadraticCurveTo(a,-b,a,-b+k);outline.lineTo(a,b-k);outline.quadraticCurveTo(a,b,a-k,b);
			outline.lineTo(-a+k,b);outline.quadraticCurveTo(-a,b,-a,b-k);outline.lineTo(-a,-b+k);outline.quadraticCurveTo(-a,-b,-a+k,-b);
			const path=new T.CurvePath<T.Vector3>();
			const pts=outline.getPoints(10).map(v=>new T.Vector3(v.x,v.y,d/2));
			for(let i=1;i<pts.length;i++) path.add(new T.LineCurve3(pts[i-1],pts[i]));
			add(new T.TubeGeometry(path,160,wire,6,true));
		} else add(new T.TorusGeometry(r*.94,wire,8,96).scale(w/(2*r),h/(2*r),1).translate(0,0,d/2));
	} else if(mode==='dots'||mode==='vents'){
		for(let i=-5;i<=5;i++)for(let j=-3;j<=3;j++){
			if(mode==='vents' && j!==0)continue;
			if(!['panel','box'].includes(p.shape) && Math.hypot(i/6,j/4)>.88)continue;
			if(mode==='dots') add(new T.CircleGeometry(r*.048,10).translate(i*w*.077,j*h*.116,d*.501));
			else add(new T.PlaneGeometry(w*.032,h*.49).translate(i*w*.068,0,d*.501));
		}
	} else if(mode==='thread'){
		const points=Array.from({length:385},(_,i)=>new T.Vector3(Math.cos(i*.131)*w*.5,Math.sin(i*.131)*h*.5,d*(i/480-.4)));
		add(new T.TubeGeometry(new T.CatmullRomCurve3(points),384,Math.min(d,r)*.014,6));
	} else if(mode==='grooves'){
		for(let j=-2;j<=2;j++) add(new T.TorusGeometry(r,Math.min(d,r)*.012,6,88).scale(w/(2*r),h/(2*r),1).translate(0,0,j*d*.14));
	} else {
		const n=mode==='ticks'?60:80;
		for(let i=0;i<n;i++){
			const a=Math.PI*2*i/n;
			if(mode==='ticks'){
				const length=r*(i%5===0?.135:.07);
				add(new T.BoxGeometry(r*.017,length,d*.013).translate(0,r*.933-length/2,d/2).rotateZ(a));
			}else for(const tilt of mode==='knurl'?[-.34,.34]:[0]){
				add(new T.BoxGeometry(r*.021,r*.023,d*.69).rotateY(tilt).translate(0,r,0).rotateZ(a).scale(w/(2*r),h/(2*r),1));
			}
		}
	}
	if(strokes.length) group.add(new T.Mesh(mergeGeometries(strokes),mat));
}
export function buildSurface(p:Piece) {
	const g=new T.Group();
	const m=new T.Mesh(surface(p),p.shape==='label'?label(p):finish(p));
	m.castShadow=!clear(p)&&p.shape!=='label';
	m.receiveShadow=true;
	g.add(m);detailing(p,g);
	g.traverse(o=>{o.userData.part=p.id;o.userData.clear=clear(p);});
	return g;
}
