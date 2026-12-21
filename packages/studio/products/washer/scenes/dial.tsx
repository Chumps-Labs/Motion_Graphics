import { scene, foley } from 'mgs'
import { Product, stops, travel, selectedAt } from './product'

// The movement has a finite travel, then the index light changes on a frame.
// Keep contact at that frame, even when the spring finishes settling later.
const fps = 30
export default scene({
  cues: () => [
    ...stops.flatMap((at,i) => {
      const duration = travel[i]
      const x = [.436, .424, .405, .393, .386][i]
      const distance = [.09,.105,.119,.13,.16][i]
      return [
        foley(at-duration, 'selector knob turning', { duration, x, distance }),
        foley(Math.ceil(selectedAt(at)*fps)/fps, 'small dial clicks into notch', { x, distance })
      ]
    })
  ],
  draw: ({t,now})=><Product time={t} still={now} shot={0}/>
})
