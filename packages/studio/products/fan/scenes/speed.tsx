import { scene } from 'mgs'
import { audio, timeline } from './timing'
import { Studio } from './studio'
export default scene({
 cues:audio[0],
 draw:({t})=><Studio shot={0} t={t+timeline[0]} />
})
