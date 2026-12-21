import {scene,foley} from 'mgs'
import {Floor,Pen,move,mix,sat,energy,originalMark} from './studio'
import {Ink,touch,endStroke,dotTime,pointAt,dot,width} from './ink'
// Follow the general writing direction without chasing individual loops.
function tracking(t:number){
 let x=0
 for(let i=-12;i<=12;i++)x+=pointAt(t+i*.054).x*(13-Math.abs(i))
 return x/(13*13)
}
export default scene({
 cues:()=>[
    foley(touch,'pen writing on paper',{duration:endStroke-touch,role:'hero',motion:[.08,.85,.93,.48,.75,.46,.69,.5,.95,.64,.92,.54,1,0]}),
    foley(dotTime,'pen tip taps paper',{x:.70,energy:.34})
 ],
 draw:({t})=>{
   const p=pointAt(t),take=move(t,endStroke,dotTime)
   const lift=p.lift+(1-move(t,-.08,touch))*46+Math.sin(take*Math.PI)*53+move(t,dotTime+.07,5.31)*405
   const retreat=move(t,dotTime+.1,5.35)*651
   const x=mix(p.x,dot[0],take)+retreat
   const y=mix(p.y,dot[1],take)
   const slide=move(t,1.21,3.45),back=move(t,3.19,5)
   const settle=move(t,3.25,4.92)
   const cx=originalMark?136+434*slide-169*back:mix(tracking(t),400,settle)
   const cy=originalMark?174-35*slide+13*back:154
   const z=originalMark?3.54-slide*.98-back*1.11:mix(3.02-.58*slide,Math.min(2.1,1475/width),settle)
   const a=-55+Math.sin(4*t)*3*energy+move(t,3.47,4.9)*16
   return <Floor drift={-slide} texture={z*.77}>
      <g transform={`translate(960 540) scale(${z}) translate(${-cx} ${-cy})`}>
        <Ink t={t}/>
        <g transform={`translate(${x+lift*.63} ${y+lift*.22}) rotate(13)`} fill="url(#umbra)">
          <ellipse cx="290" rx="337" ry="56" opacity=".29"/>
          <ellipse cx="104" rx="122" ry="18" opacity={.31-.21*sat(lift/15)}/>
          <ellipse cx="14" rx="28" ry="8" opacity={.74*(1-sat(lift/24))}/>
        </g>
        <g transform={`translate(${x+lift*.38} ${y-lift}) rotate(${a}) scale(1.82)`}>
           <Pen detail="front" light={74+t*66}/>
        </g>
      </g>
   </Floor>
 }
})
