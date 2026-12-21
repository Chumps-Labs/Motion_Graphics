import {scene} from 'mgs'
import {Floor,Pen,move,mix,energy} from './studio'

export default scene({
 draw:({t})=>{
  const u=move(t,-.23,1.79)
  const press=move(t,1.78,2.0)
  const a=mix(-17,-30,u)-t*energy
  const x=mix(1037,1338,u)+t*5
  const z=mix(5.7,4.6,u)+.14*t*energy
  return <Floor warm drift={-u} texture={2}>
   <g transform={`translate(964 ${523-press*8*energy}) rotate(${a}) scale(${z}) translate(${-x} 0)`}>
     <Pen tip={0} down={press} light={745+410*t} detail="rear" roll={(-4+7*u)*energy}/>
   </g>
  </Floor>
 }
})
