import { foley, spinUp } from 'mgs'
import { direction } from './direction'

// Quicker acceleration, same terminal RPM and no reversal from 5-blade sampling.
const drive = direction.intensity
// Faster flow also advances the cloth's wave and the peak in its recording.
const wind = 1 + (drive - 1) * .5
export const airTime = (t: number) => t + (wind - 1) * Math.max(0, t - .1)
const flutter = [.1, .22, .57, .88, .7, .8, .62, .1]
const rustle = flutter.map((_, i) => {
  const x = Math.min(flutter.length - 1, i * wind)
  const j = Math.floor(x)
  return i === flutter.length - 1 ? flutter[i] :
    (flutter[j] + (x - j) * ((flutter[j + 1] ?? flutter[j]) - flutter[j])) * Math.sqrt(wind)
})

export const detents=[0.46,1.02,1.66]
export const timeline=[0,2,5,8.5,12]
export const smooth=(x:number)=> (x=Math.min(1,Math.max(0,x)),x*x*(3-2*x))
export const ramp=(t:number,a:number,b:number)=>smooth((t-a)/(b-a))
export const control=(t:number)=>detents.reduce((z,e)=>z+ramp(t,e-.198,e+.018)+.018*Math.sin((t-e)*47)*ramp(t,e-.075,e)*(1-ramp(t,e,e+.104)),0)
export const angular=(t:number)=>detents.reduce((z,e,i)=>{
 const x=Math.max(0,t-e-.02),k=[1.65,1.25,1.04][i] / drive
 return z+spinUp(x,[124,273,595][i],k).angle
},0)
export const speed=(t:number)=>(angular(t+.01)-angular(t))*.1
const motor=detents[0]+.02
export const audio=[
 ()=>[
   foley(0,'quiet room air',{duration:12,role:'bed',distance:.85}),
   ...detents.flatMap((at,i)=>[
     foley(at-.198,'small metal selector knob turning',{duration:.198,role:'detail',x:.5,distance:.12}),
     foley(at,'fan speed dial clicks into a notch',{role:'hero',distance:.08,energy:.5+.11*i,x:.5})]),
   foley(motor,'electric desk fan motor spinning up and running',{duration:12-motor,role:'hero',motion:Array.from({length:60},(_,i)=>Math.min(1,Math.sqrt(speed(motor+(12-motor)*i/59))*(i>41?.65:1))),distance:.39,x:.61})
 ],
 ()=>[],
 ()=>[foley(.1,'silk ribbon flutters in the breeze',{duration:3.4,role:'detail',motion:rustle,x:.35})],
 ()=>[]
]
