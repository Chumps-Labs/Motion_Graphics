import {direction} from './direction'
import {capitals,stepsPerCurve} from './letters'

const {sin,cos,hypot}=Math
// One continuous centreline. Cubic control points, end point, and arrival time in seconds.
export const touch=.28, endStroke=3.88, dotTime=4.22
function orlo(){
 const curves=[
  [144,45,39,106,13,210,.64],
  [-28,374,167,342,244,129,1.15],
  [305,-39,118,42,112,128,1.55],
  [107,200,203,206,301,131,1.84],
  [355,90,332,130,272,271,2.04],
  [331,166,389,106,409,120,2.24],
  [421,135,368,196,467,174,2.43],
  [611,142,650,-25,595,14,2.77],
  [531,60,424,253,467,269,3.10],
  [491,278,583,155,647,137,3.30],
  [580,153,536,300,598,267,3.51],
  [647,241,693,122,644,137,3.69],
  [616,147,644,239,805,126,endStroke]
 ]
 const dot=[743,240]
 const points=[{x:128,y:122,t:touch}]
 for(const [a,b,c,d,e,f,t] of curves){
  const prev=points[points.length-1]
  const steps=84
  for(let i=1;i<=steps;i++){
   const u=i/steps,v=1-u
   const curve=(p:number,q:number,r:number,s:number)=>v*v*v*p+3*v*v*u*q+3*v*u*u*r+u*u*u*s
   const x=curve(prev.x,a,c,e),y=curve(prev.y,b,d,f)
   points.push({x,y,t:prev.t+(t-prev.t)*u})
  }
 }
 return {strokes:[points],dot,width:800,weight:1}
}

const lettering=direction.name==='ORLO'?orlo():capitals(direction.name,touch,endStroke)
export const {dot,width}=lettering
const outlines=lettering.strokes.map(points=>points.map(({x,y,t},i)=>{
 const s=points[Math.max(0,i-1)],p=points[Math.min(points.length-1,i+1)]
 const dx=p.x-s.x,dy=p.y-s.y,l=Math.max(.01,hypot(dx,dy))
 const pressure=.74+.27*dy/l+.05*cos(t*11)
 const r=(8.6+.2*sin(i*.29)+.31*sin(i*5.7))*pressure*lettering.weight
 const nx=dy/l*r,ny=-dx/l*r
 return {x:x+.32*sin(t*17)+.12*cos(i*.87),y:y+.26*cos(t*21)+.1*cos(i*.93),t,nx,ny,r,join:i%stepsPerCurve===0}
}))

// A single clock for the point of contact, its shadow and the wet edge.
// Pen-up moves travel on an arc without extending the last written stroke.
export function pointAt(t:number){
 for(let j=0;j<outlines.length;j++){
   const stroke=outlines[j]
   const last=stroke[stroke.length-1]
   const next=outlines[j+1]
   if(t>last.t&&next){
     if(t>=next[0].t)continue
     const f=(t-last.t)/(next[0].t-last.t)
     const v=f*f*(3-2*f)
     return {j,n:stroke.length-1,x:last.x+(next[0].x-last.x)*v,y:last.y+(next[0].y-last.y)*v,
       lift:Math.sin(f*Math.PI)*21}
   }
   let i=1
   while(i<stroke.length-1&&stroke[i].t<t)i++
   const prev=stroke[i-1],p=stroke[i]
   const f=Math.max(0,Math.min(1,(t-prev.t)/(p.t-prev.t)))
   return {j,n:i,x:prev.x+f*(p.x-prev.x),y:prev.y+f*(p.y-prev.y),lift:0}
 }
 throw new Error('The pen needs a name containing at least one letter or number.')
}

const fmt=(x:number,y:number)=>x.toFixed(2)+','+y.toFixed(2)
export function Ink({t=10}){
 if(t<touch)return null
 const p=pointAt(t)
 return <g fill="#191917">
    {outlines.slice(0,p.j+1).map((stroke,j)=>{
       const active=j===p.j&&p.lift===0&&t<endStroke
       const ink=active?stroke.slice(0,p.n+1):stroke
       if(active)ink[p.n]={...stroke[p.n],x:p.x,y:p.y}
       const d='M'+ink.map(a=>fmt(a.x+a.nx,a.y+a.ny)).join(' ')+' L'+
         ink.slice().reverse().map(a=>fmt(a.x-a.nx,a.y-a.ny)).join(' ')+'Z'
       const first=ink[0],last=ink[ink.length-1]
       return <g key={j}>
          <path fillRule="nonzero" d={d}/>
          {direction.name==='ORLO'?<>
             <circle r={4.4} cx={128} cy={122}/>
             {active&&<circle r={4.5} cx={last.x} cy={last.y}/>}
          </>:<>
             <circle r={first.r} cx={first.x} cy={first.y}/>
             <circle r={last.r} cx={last.x} cy={last.y}/>
             {ink.slice(1,-1).filter(a=>a.join).map((a,i)=><circle key={i} r={a.r} cx={a.x} cy={a.y}/>)}
          </>}
       </g>
    })}
    {t>=dotTime&&<circle cx={dot[0]} cy={dot[1]} r={Math.min(12,6+90*(t-dotTime))*lettering.weight}/>}
 </g>
}
