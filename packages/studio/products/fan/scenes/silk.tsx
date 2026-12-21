import { scene } from 'mgs'
import { audio, timeline } from './timing'
import { Studio } from './studio'
export default scene({
 cues:audio[2],
 draw:({t})=><Studio shot={2} t={t+timeline[2]} />
})
