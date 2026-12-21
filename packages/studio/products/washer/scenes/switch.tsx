import { scene, foley } from 'mgs'
import { Product, latch } from './product'
export default scene({
  cues: () => [foley(latch-5,'start button clicks in',{x:.74,distance:.12})],
  draw: ({t,now})=><Product time={5+t} still={5+now} shot={1}/>
})
