import { scene } from 'mgs'
import { audio, timeline } from './timing'
import { Studio } from './studio'
export default scene({
 cues:audio[3], music:()=>({final:2.6}),
 draw:({t})=><Studio shot={3} t={t+timeline[3]} />
})
