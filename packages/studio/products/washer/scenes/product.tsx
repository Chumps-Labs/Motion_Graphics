import { Shader, Scenery, clamp, keys, spinUp, dialStep, wide } from 'mgs'
import { direction } from './direction'
const enamel = {
  original:[1,.977,.932], ocean:[.57,.73,.83], forest:[.58,.72,.65],
  graphite:[.49,.5,.515], plum:[.73,.58,.67], copper:[.89,.65,.49]
}[direction.finish]
export const rampTime=.59/direction.intensity
import { optics } from './optics'
import { drum } from './drum'
import { studio } from './studio'
const shader=optics+drum+studio

export const stops=[1.57,2.04,2.37,2.69,3.67]
export const travel=[.28,.23,.2,.19,.29]
export const selectedAt=(at:number)=>at-.035
export const latch=5.92
export const motor=7.16
const rad=Math.PI/180
const flow=(x:number)=>clamp(x)**2*(3-2*clamp(x))
const glide=(x:number)=>1-(1-clamp(x))**2.45
function detents(t:number) {
  let a=0
  stops.forEach((at,i)=>{
    const dt=t-at
    const d=travel[i]
    a+=dialStep(dt,d,28,.78)
  })
  return a*rad
}
const logo='M0 1H16L44 63 72 1H87L51 79H36ZM116 1H184V13H130V33H177V45H130V67H184V79H116ZM207 1H224L251 37 278 1H294L258 49V79H244V49ZM324 1H367Q397 1 397 25Q397 44 378 48L402 79H384L361 50H338V79H324ZM338 13V38H368Q382 38 382 25T367 13ZM420 79L457 1H473L510 79H494L465 16 435 79Z'
const original=direction.name==='VEYRA'
const mark={fontFamily:'Instrument Sans',fontWeight:680,letterSpacing:'.045em'}
function BrandMark({x,y,w}:{x:number,y:number,w:number}){
  const size=Math.min(w*.204,100*w/wide(direction.name,mark))
  return <text x={x+w/2} y={y+w*.084+size*.34} textAnchor="middle" style={mark} fontSize={size}>{direction.name}</text>
}
const modes=['Cotton','Eco','Mixed','Linen','Silk','Wool','Rinse','Spin','Quick','Daily','Steam']
const angles=[0,28,56,84,112,140,-140,-112,-84,-56,-28]
function Legends({index,time}:{index:number,time:number}){
  const active=time>=latch
  const delay=flow((time-latch)/.21)
  return <g fontFamily="Inter" fontWeight={510} fill="#282420">
    {original?<path d={logo} fillRule="evenodd" transform="translate(-2740 -3620) scale(1.88)"/>:<BrandMark x={-2740} y={-3620} w={960}/>}
    <text x={-2260} y={-3340} textAnchor="middle" fontSize={60} letterSpacing={11}>W1</text>
    <g transform="translate(-460 -3510)" fontSize={66} fontWeight={490}>
      {modes.map((label,i)=>{
        const theta=angles[i]*rad, x=Math.sin(theta),y=-Math.cos(theta)
        const isOn=index===i
        return <g key={label}>
          <g transform={`rotate(${angles[i]})`}>
            <rect x={-9.2} y={-433} width={18.4} height={49} rx={9} fill="#3B3027" />
            {isOn&&<>
              <rect x={-23} y={-449} width={46} height={84} rx={21} fill="#ff9c26" opacity={.14} />
              <rect x={-13} y={-436} width={26} height={57} rx={12} fill="#ff991f" />
              <rect x={-8} y={-433} width={16} height={50} rx={8} fill="#fff5d1"/>
            </>}
          </g>
          <text x={x*493} y={y*480+(i===0?-15:23)} textAnchor={i===0?'middle':x>0?'start':'end'} fontWeight={isOn?630:460} fill={isOn?'#130f0b':'#302D29'}>{label}</text>
        </g>
      })}
    </g>
    <g transform="translate(1290 -3510)" fill="#F7F6F0">
      <text x={-731} y={-165} fontSize={68} fontWeight={570} letterSpacing={6}>{modes[index]}</text>
      <text x={-745} y={96} fontSize={221} fontWeight={395} letterSpacing={-10}>0:45</text>
      <text x={-723} y={239} fontSize={64} opacity={.74}>30°C</text>
      <text x={-398} y={239} fontSize={64} opacity={.74}>800 rpm</text>
      <path d="M-12 -227V231" stroke="#F7F6F0" strokeWidth={3} opacity={.3}/>
      {['Wash','Rinse','Spin'].map((word,i)=><g key={word} transform={`translate(172 ${(i-1)*164})`}>
          <circle r={17} stroke={i===0&&active?'#ffe1a2':'#bfbdb5'} strokeWidth={4} fill={i===0&&active?'#ffc576':'none'} opacity={i===0&&active?1:.5}/>
          {i===0&&active&&<circle r={25+delay*30} fill="none" stroke="#ffcb6b" opacity={.7*(1-delay)} strokeWidth={7}/>}
          <text x={70} y={25} fontSize={81} fontWeight={450} fill={i===0&&active?'#ffdc9f':'#fcfcf8'} opacity={i===0&&active?1:.52}>{word}</text>
      </g>)}
    </g>
    <text x={2560} y={-3197} textAnchor="middle" fontSize={58} fontWeight={510} letterSpacing={9}>START</text>
  </g>
}

function view(t:number,shot:number) {
  if(shot===0){
    const b=glide(t/3.4),p=flow(t/4.9)
    return {yaw:51-42*b-8*p,pitch:11-9*b,mm:17.7-8.75*b-.98*p,x:-46+11*p,y:-351-12*(1-b),sx:705+225*b-96*p,sy:525+21*p}
  }
  if(shot===1){
    const p=(t-5)/2
    return {yaw:-28+17*glide(p),pitch:6-2*p,mm:7.95+1.3*p,x:172+9*p,y:-351,sx:967,sy:545}
  }
  if(shot===2){
    const p=(t-7)/2.5
    return {yaw:11-15*p,pitch:6-5*p,mm:3.75-1.47*glide(p),x:15+36*(1-p),y:3-54*(1-p),sx:957,sy:531}
  }
  const p=(t-9.5)/3.5, b=glide(p)
  return {yaw:-18+6*b,pitch:6.4-2.8*b,mm:.994-.05*b,x:0,y:0,sx:1278+39*b,sy:554-5*b}
}

function Lockup({t}:{t:number}){
  const caption={fontFamily:'Instrument Sans',fontWeight:430,letterSpacing:'-.03em'}
  const p=flow((t-.20)/.84),q=flow((t-.57)/.86)
  return <>
    <Scenery style={{position:'absolute',left:202,top:398+18*(1-p),opacity:p,width:632,height:86}}>
      <svg width={632} height={86} viewBox="0 0 660 90">
        {original?<path d={logo} fill="#211F1D" fillRule="evenodd" transform="translate(0 8) scale(.9)"/>:<g fill="#211F1D"><BrandMark x={2} y={7} w={454}/></g>}
        <path d="M512 8V80" stroke="#211F1D" strokeWidth={2} opacity={.42}/>
        <text x={545} y={78} fill="#211F1D" fontSize={84} fontWeight={430} letterSpacing={-3} fontFamily="Instrument Sans">W1</text>
      </svg>
    </Scenery>
    <div style={{position:'absolute',left:201,top:526+15*(1-q),opacity:q,color:'#312e29',...caption,fontSize:Math.min(64,65000/wide(direction.line,caption)),width:665,overflowWrap:'anywhere',lineHeight:1.1}}>{direction.line}</div>
  </>
}

export function Product({time:t,still,shot}:{time:number,still:number,shot:number}){
  const cam=view(t,shot)
  const {mm}=cam,yaw=cam.yaw*rad,pitch=cam.pitch*rad
  const [cy,sy,cp,sp]=[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch)]
  const ox=cam.sx-cam.x*cy*mm,oy=cam.sy-(cam.y*cp-cam.x*sy*sp)*mm
  const push=keys(t,[[latch-.20,0],[latch,1],[latch+.07,1],[latch+.31,.23]])
  const u=Math.max(t-motor,0)
  const turn=spinUp(u,2.07,rampTime).angle
  const light=[yaw*.63-.24+.23*Math.sin(.84*t),.13*Math.sin(.91*t)+.22*yaw,70*Math.sin(t*.63-.41)]
  const uniforms={
    origin:[ox,oy],slope:[sy/cy,sp/cp/cy],lens:[cy,sy,cp,sp],mm,
    angle:detents(t),turn,push,light,enamel,live:flow((t-latch+.02)/.11),lit:flow((t-motor+.2)/.8)
  }
  const index=stops.filter(a=>selectedAt(a)<=still).length
  return <>
    <Shader w={1920} h={1080} code={shader} u={uniforms} t={t}/>
    <Scenery style={{position:'absolute',inset:0}}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080">
        <g transform={`matrix(${cy*mm/10} ${-sy*sp*mm/10} 0 ${cp*mm/10} ${ox} ${oy})`}>
          <Legends time={still} index={index}/>
        </g>
      </svg>
    </Scenery>
    {shot===3&&<Lockup t={t-9.5}/>}
  </>
}
