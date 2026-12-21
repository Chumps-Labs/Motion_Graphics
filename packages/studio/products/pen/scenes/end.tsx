import {scene,foley,Fill,wide} from 'mgs'
import {direction} from './direction'
import {Floor,Pen,move,energy,originalMark} from './studio'
import {Ink} from './ink'
const retract=.40,land=1.07
export default scene({
 music:()=>({final:land}),
 cues:()=>[
   foley(retract,'retractable pen clicks shut',{role:'hero',x:.77}),
   foley(land,'pen placed on paper',{x:.52})
 ],
 draw:({t})=>{
   const sink=move(t,-.27,land+.23)
   const rise=move(t,land,land+.065)-move(t,land+.065,land+.14)
   const down=.4+.6*move(t,.26,retract)-move(t,retract,retract+.12)
   const hover=1-move(t,.53,land)
   const z=1.08-.077*move(t,-.25,1.42)+.004*t
   const x=230+153*energy*(1-sink),a=-4*(1-sink)+rise*.27*energy
   const reveal=move(t,.97,1.48)
   const caption=(originalMark?'ORLO 01':direction.name)+'    /    '+direction.line
   const type={fontFamily:'Inter',fontWeight:535,letterSpacing:'0.032em'}
   const size=Math.min(38,100*1560/wide(caption,type))
   return <Fill color="#fbf7ef">
      <Floor drift={-.85+.19*t}>
        <g transform={`translate(960 540) scale(${z}) translate(-960 -540)`}>
          <g transform="translate(546 133) scale(1.04)"><Ink/></g>
          <g transform={`translate(${x} 630) rotate(${a})`}>
            <g transform={`translate(${hover*67} ${58+95*hover})`} fill="url(#umbra)">
              <ellipse cx={762} cy={18} rx={827} ry={92+hover*65} opacity=".42"/>
              <ellipse cx={792} cy={4} rx={758} ry={42+hover*74} opacity={.52-.27*hover}/>
              <ellipse cx={286} cy={0} rx={275} ry={32+hover*72} opacity={.39-.27*hover}/>
              <ellipse cx={1170} cy={-1} rx={285} ry={36+hover*60} opacity={.46-.26*hover}/>
            </g>
            <g transform={`translate(0 ${-86*hover*energy-rise*4*energy})`}>
              <Pen down={down} tip={1-move(t,retract,retract+.087)} light={135+420*t} />
            </g>
          </g>
        </g>
      </Floor>
      <div style={{position:'absolute',left:0,top:813+(1-reveal)*16,width:1920,opacity:reveal,textAlign:'center',...type,fontSize:size,whiteSpace:'pre',color:'#1c1b19'}}>
        {caption}
      </div>
   </Fill>
 }
})
