import {scene,foley} from 'mgs'
import {Floor,Pen,move,energy} from './studio'
const lock=.067
export default scene({
 cues:()=>[foley(lock,'retractable pen clicks open',{role:'hero',x:.43})],
 draw:({t})=>{
  const u=move(t,.11,1.84),travel=move(t,-.035,lock)
  const tip=travel+.065*move(t,.04,lock)-.065*move(t,.08,.19)
  return <Floor drift={u} texture={2}>
    <g transform={`translate(${635-178*u*energy} ${779+28*u-82*energy*move(t,1.28,1.6)}) rotate(${-31-7*u-5*t*energy}) scale(${12.8-u*9})`}>
     <Pen tip={tip} light={65+285*t} detail="front"/>
    </g>
  </Floor>
 }
})
