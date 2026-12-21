import { scene } from 'mgs'
import { audio, timeline } from './timing'
import { Studio } from './studio'
export default scene({
 cues:audio[1],
 draw:({t})=><Studio shot={1} t={t+timeline[1]} />
})
