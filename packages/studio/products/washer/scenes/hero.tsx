import { scene } from 'mgs'
import { Product } from './product'
export default scene({
  music: () => ({ final: 1.43 }),
  draw: ({t,now})=><Product time={9.5+t} still={9.5+now} shot={3}/>
})
