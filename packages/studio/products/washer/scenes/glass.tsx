import { scene, foley, spinUp } from 'mgs'
import { Product, motor, rampTime } from './product'
export default scene({
  cues: () => [foley(motor-7,'washing machine drum spins up',{x:.58,distance:.26,duration:13-motor,motion:Array.from({length:90},(_,i)=>spinUp((13-motor)*i/89,1,rampTime).ratio)})],
  draw: ({t,now})=><Product time={7+t} still={7+now} shot={2}/>
})
