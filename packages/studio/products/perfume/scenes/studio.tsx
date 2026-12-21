import { direction } from './direction'
import { dye, pigment } from './finish'
import { Mark, MarkBounds, Scent, rise } from './lettering'
import { scene, foley, Scenery } from 'mgs'
import grain from './grain.png'

type Mode = 'rouge' | 'lift' | 'mist' | 'soir'
const off = .55, land = .72, close = 1.39
const push = [.61, 2.08]
const jetX = 49, jetY = -171

const arr = <T,>(n: number, fn: (i: number) => T) => Array.from({length: n}, (_, i) => fn(i))
const sin=Math.sin, cos=Math.cos
const rand=(i:number)=>{const k=sin(i*412.156+93.298)*13454.626;return k-Math.floor(k)}
const sat=(k:number)=>Math.max(0,Math.min(1,k))
const ease=(t:number,start:number,d:number)=>{const p=sat((t-start)/d);return p*p*(3-2*p)}
const url=(a:string)=>'url(#'+a+')'

// Each stop is a position in percent, a six-digit colour and an optional alpha.
const stops = (id: string, s: string) => s.split(' ').map((entry, i) => {
  const [offset, col, op] = entry.split(':')
  return <stop key={i} offset={offset+'%'} stopColor={pigment(id,col)} stopOpacity={op ?? 1}/>
})
const grad=(id:string,s:string,v=false)=><linearGradient id={id} x2={v?0:1} y2={v?1:0}>{stops(id,s)}</linearGradient>
const rad=(id:string,s:string,cx=.5,cy=.5,r=.5)=><radialGradient id={id} cx={cx} cy={cy} r={r}>{stops(id,s)}</radialGradient>
const oval=(id:string,cx:number,cy:number,rx:number,ry:number,o=1)=><ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={url(id)} opacity={o}/>

const gold='0:321407 1:090200 2:fee6ad 3:9c6743 5:431705 7:fff2be 9:faf2e1 11:eab678 17:965b30 25:4e2209 33:1b0803 35:130500 36:552508 42:986338 56:d89e5d 64:f4d9ad 70:fff8df 75:fffbed 76:fbd6a0 80:d88943 87:692e0a 92:2c0900 95:7c2902 97:ffe2b1 98:fff6dc 99:3f1400 100:130400'
const bevel='0:260901 5:fff4cb 8:e2a96e 15:ac6536 31:fff6c8 50:b07740 65:6d320c 87:200700 92:fcc182 98:fbd99e 100:391304'

function setup(light:number){
  return <defs>
    <linearGradient id="gold" x1={light*.068} x2={1+light*.068} y1="0" y2=".017" spreadMethod="reflect">{stops('gold',gold)}</linearGradient>{grad('bevel',bevel,true)}
    {grad('black','0:080308 2:ffe3c2 3:42322e 5:1e1517 12:3c2e2e 21:0c0709 47:030206 58:1d1517 70:534244 73:21191a 84:080505 91:190708 98:7a3f32 100:090305')}
    {grad('flute','0:030002:.86 7:060203:.55 22:200e11:.23 60:cc9783:.1 71:ffeee1:.28 82:ffffff:.6 86:b78061:.17 92:000000:.26 100:020004:.93')}
    {grad('plate','0:16070a 19:290b0c 24:170507 51:0d0404 85:19080b 100:3e1819')}
    {grad('leaf','0:a46832 12:e1984b 29:ffeab2 36:fffedf 60:f3bc74 81:ffecbb 99:edab69')}
    {grad('dim','0:090003:.65 9:100306:0 69:3a0505:0 91:290501:.12 99:180300:.73 100:130305:.6',true)}
    {grad('cut','0:250204:.82 4:ffeed9:.85 8:ed8c49:.3 14:44080a:.71 29:1e0203:.92 40:420102:.4 53:ff561d:.29 65:ffa84a:.81 71:ffd595:.9 75:ee2711:.6 85:550002:.8 92:250001:.61 96:ffeeaa:.67 99:550004:.78 100:070104:.77')}
    {grad('edge','0:140303 1:ebcaae 2:2b0202 3:fff4ce 6:b34920 8:370001 18:a71706 31:300001 44:5e0501 63:cf2507 82:ff8e30 93:770600 97:ffbb76 98:2a0000 99:fffbcc 100:020101')}
    {grad('foot','0:140102 7:6f0900 21:fa601d 27:4b0100 34:1d0000 47:a22f0d 56:fa9634 62:ffe6a8 66:783511 68:3c0c06 78:290306 83:360200 90:fed890 92:e7813a 98:0a0203 100:310100',true)}
    {rad('liquid','0:ffb028 22:ff5512 44:e41905 72:8b0204 93:3d0107 100:200104',.58+light*.14,.69,.72)}
    {rad('sky','0:ffce88 15:ff7c32 32:b92511 53:630709 76:260307 100:0c0105',.5,.5,.5)}
    {rad('fire','0:fff8d9 9:ffbf64:.89 34:ff6212:.51 100:ec0800:0')}
    {rad('shine','0:ffffff:.99 9:fff8de:.89 32:ffd895:.32 100:ff9149:0')}
    {rad('shadow','0:090000:.94 65:0c0203:.65 100:060000:0')}
    {rad('steam','0:fffde8:.8 31:ffdebd:.53 100:ffc180:0')}
    {grad('floor','0:480506:0 8:4a0607:.35 32:200001:.45 100:0d0102:.96',true)}
    {grad('glint','0:ffffff:0 36:ffefbf:.09 49:fffad6:.46 51:ffffff:.62 55:fff0cd:.08 100:ffb867:0')}
    <clipPath id="form"><rect x="-311" y="0" width="622" height="598" rx="73"/></clipPath>
    <clipPath id="inside"><rect x="-283" y="34" width="566" height="509" rx="55"/></clipPath>
    <clipPath id="lid"><rect x="-154" y="-272" width="308" height="219" rx="26"/></clipPath>
  </defs>
}

function Flower({x=0,y=0,size=1,ink='#ffe4ab'}){
  return <g transform={`translate(${x} ${y}) scale(${size})`} stroke={ink} fill="none">
    {arr(12,(i:number)=><ellipse key={i} cy="-14.7" rx="9.1" ry="19.5" strokeWidth={1.25} transform={'rotate('+i*30+')'}/>)}
    <circle r="6" fill={ink}/><circle r="36.7" strokeWidth=".9" />
  </g>
}

function Plaque(){
  return <g>
    <rect x="-178" y="109" width="356" height="346" rx="5" fill={dye('190002')} opacity=".56"/>
    <rect x="-177" y="106" width="354" height="344" rx="4" fill={url('gold')} stroke={url('leaf')} strokeWidth="1.6"/>
    <rect x="-174" y="109" width="348" height="338" rx="2" fill={url('plate')}/>
    <rect x="-165" y="118" width="330" height="320" fill="none" stroke={url('leaf')} strokeWidth=".95"/>
    <Flower y={187} size={1.01}/>
    <Mark plaque/>
    <Scent plaque/>
    <text x="1.9" y="403" textAnchor="middle" letterSpacing="3.8" fontSize="12" fontFamily="Arial" fill="#f9d395">EAU DE PARFUM</text>
  </g>
}

// Clip the moving liquid first. The back, shoulders, ribs and front highlights
// each have distinct reflection profiles, so a single moving light reveals depth.
function Body({light,now}:{light:number,now:number}){
  const age=Math.max(0,now-8.5-land)
  const slosh=Math.sin(age*17)*Math.exp(-age*3.4)*2.7
  return <g>
    <g clipPath={url('form')}>
      <rect x={-311} width="622" height="600" fill={url('edge')}/>
      <rect x={-310} y={470} width="620" height="130" fill={url('foot')}/>
      <rect x={-302} y={-32} width="604" height="113" rx="39" fill={url('foot')}/>
      <rect x={-299} y={11} width="598" height="573" rx="68" fill={url('edge')} opacity=".61" stroke="#ffefd4" strokeWidth={1.5}/>
      <rect x={-292} y={15} width="584" height="558" rx="62" fill={dye('260103')} opacity=".57"/>
      <path d="M-292 110Q-304 31 -239 20Q0 10 239 20Q304 31 292 110Q285 42 222 46L-222 46Q-289 41 -292 110Z" fill={url("bevel")} opacity=".78"/>
      <path d="M-249 25Q-86 33 0 21Q124 33 238 25L221 47H-216Z" fill={url("gold")} opacity=".7"/>
      <g clipPath={url('inside')}>
        <rect x="-285" y="28" width="570" height="526" fill={url("liquid")}/>
        {oval("fire",light*80+55,483,306,213,.67)}
        <g transform={'rotate('+slosh+' 0 55)'}>
          <path d="M-286 38 Q-273 58 -211 55 Q0 56 210 55 Q272 58 286 38L286 65Q271 57 200 59 L-200 59 Q-275 57 -286 63Z" fill={dye('ffcc80')}/>
          <path d="M-286 58C-236 58 -204 61 17 61 Q196 61 286 58" stroke={dye('410000')} strokeWidth="2.7" opacity=".66" fill="none"/>
        </g>
        <path d="M-11 22Q-2 470 -118 522" strokeWidth="11" fill="none" stroke={dye('740003')} opacity=".21"/>
        <path d="M-6 22Q3 470 -113 522" strokeWidth="2" fill="none" stroke={dye('ffb255')} opacity=".26"/>
        <rect x={-283} y={34} width="566" height="509" rx="55" fill="none" stroke={url('edge')} opacity=".76" strokeWidth={16}/>
        {arr(60,(i:number)=>{
          const x=(rand(i)*2-1)*253,y=60+(rand(i+1001)*443+443-now*(2+rand(100+i)*6))%443,r=.5+rand(i+300)**3*3.3
          return <g key={i} opacity={.17+rand(i+400)*.5}><circle r={r} cx={x} cy={y} stroke={dye('ffb259')} strokeWidth={r*.28} fill={dye('570303')}/><circle r={r*.41} cx={x-.19*r} cy={y-.34*r} fill="#ffeaaa"/></g>
        })}
      </g>
      <path d="M-279 495Q-254 544 -218 543Q0 520 227 543Q263 546 280 493Q272 555 232 559Q0 539 -230 559Q-271 555 -279 495Z" fill={url('foot')}/>
      {/* Project an equal-angle array onto the two curved shoulders. */}
      {[-1,1].map(sign=><g key={sign} transform={'scale('+sign+' 1)'}>
        {arr(14,(i:number)=>{
          const x=95+223*Math.sin((i*.069)*1.51)
          const w=223*Math.sin(((i+1)*.069)*1.51)+95-x
          const top=10+88*(i/14)**7,bottom=583-74*(i/14)**8
          const p=`M${x} ${top+19}Q${x} ${top-7} ${x+w*.42} ${top}Q${x+w} ${top+3} ${x+w} ${top+24}V${bottom-17}Q${x+w*.55} ${bottom+12} ${x} ${bottom-8}Z`
          const op=.18+.65*sat((i-1)/6)+.12*cos(i*1.35+sign*light)
          return <g key={i}>
            <path d={p} fill={url('cut')} opacity={op}/>
            <path d={p} fill={url('dim')} opacity=".7"/>
            <path d={p} fill="none" stroke="#fff6cf" strokeWidth={.65} opacity={.43+.4*cos(i*1.06+sign*light)}/>
            <path d={`M${x+w*.5} ${top+3} Q${x+1} ${top+4} ${x+1} ${top+83} V${bottom-105}`} opacity={.18+.15*sin(i+light*3)} fill="none" stroke="#fff" strokeWidth={w*.13}/>
          </g>
        })}
        <path d="M302 88Q302 6 195 6H146Q191 13 236 16Q296 26 302 88Z" fill="#fff3bf" opacity=".86"/>
        <path d="M306 91V495Q302 586 216 595Q309 592 309 512V91Z" fill="#ffdcaf" opacity=".84"/>
        {oval("shine",287,80+155*(light*sign+1),25,265,.69)}
      </g>)}
      <rect x="-311" width="622" height="598" fill={url('dim')} opacity=".46"/>
      {oval('shadow',0,-1,224,98,.94)}
      {oval('shine',-189,561,180,23,.72)}
      {oval('shine',226,44,50,28,.8)}
      {oval('shine',89+144*light,573,113,14,.93)}
      <rect x="-305" y="6" width="610" height="585" rx="68" fill="none" stroke={url('leaf')} strokeWidth="2.2" opacity=".8"/>
      <Plaque/>
      <rect x={-205+light*430} y="-160" width={407} height="992" transform="skewX(-12)" fill={url('glint')} opacity=".14"/>
    </g>
    <rect x="-311" width="622" height="598" fill="none" stroke={url('edge')} strokeWidth="3" rx="73"/>
  </g>
}

function band(w:number,y:number,h:number,rx:number,paint='gold',shine=0){
  return <g>
    <rect x={-w/2} y={y} width={w} height={h} rx={rx} fill={url(paint)} stroke="#180501" strokeWidth=".65"/>
    <rect x={-w/2} y={y} width={w} height={h} rx={rx} fill={url('dim')} opacity=".49"/>
    {shine>0&&<rect x={-w/2} y={y} width={w} height={h} rx={rx} fill={url("bevel")} opacity={shine}/>}
    <path d={`M${-w*.5+rx} ${y+1} h${w-2*rx}`} stroke={url('leaf')} strokeWidth={.92} opacity=".9" />
    <path d={`M${-w*.5+rx} ${y+h-2} h${w-2*rx}`} stroke={url('leaf')} strokeWidth={.54} opacity=".67" />
  </g>
}

const press=(t:number)=>push.reduce((sum,s)=>sum+ease(t,s-.05,.215)-ease(t,s+.28,.23),0)

function Neck({lift,light,down}:{lift:number,light:number,down:number}){
  return <g>
    {band(110,-124,81,4,"black")}
    {band(54,-170,109,3)}
    {band(220,-88,66,6)}
    {band(236,-54,53,3)}
    {band(221,-51,38,1,'black')}
    {band(242,-13,17,5,'gold',.21)}
    {band(207,-95,9,3,'gold',.3)}
    {band(226,-57,8,3,'gold',.21)}
    {band(229,-22,8,2,'gold',.15)}
    {oval('shine',52+light*33,-14,40,13,.71)}
    <g transform={'translate(0 '+down*22+')'}>
      {band(132,-225,103,7)}
      <ellipse cy="-222" rx="63" ry="4.7" fill={url('leaf')} stroke={url("gold")} strokeWidth={.74}/>
      <ellipse cy="-222.6" rx="59" ry="3.78" fill={url("bevel")} opacity=".22"/>
      <rect x="-63" y="-220" width="126" height="95" fill={url("glint")} opacity=".33" transform={'translate('+light*7+' 0)'}/>
      <g transform={`translate(${jetX} ${jetY}) scale(.57 1)`}>
        {arr(7,(i:number)=><circle key={i} r={[26,24.9,23.3,19,13,6,3.3][i]} fill={[url('bevel'),'#1c0c05',url('gold'),'#110907','#332221',url('leaf'),'#030000'][i]}/>)}
        <ellipse cy="-14" rx="7" ry="2" fill="#fff" opacity=".44"/>
      </g>
    </g>
    <g transform={`translate(0 ${-lift})`}>
      <g clipPath={url('lid')}>
        <rect x="-154" y="-272" width="308" height="219" fill={url("black")}/>
        {arr(57,(i:number)=>{
          const a=154*sin((i/57-.5)*Math.PI),b=154*sin(((i+1)/57-.5)*Math.PI)
          const amp=.22+.43*Math.pow(cos(i*.081+light*.53),6)
          return <rect key={i} x={a} y="-272" width={b-a} height={221} fill={url("flute")} opacity={amp} rx={(b-a)*.46}/>
        })}
        <rect x="-154" y="-272" width="308" height="219" fill={url("dim")}/>
        {oval("shine",light*60+40,-253,44,184,.32)}
        <rect x="-154" y="-272" width="308" height="219" rx="26" fill="none" stroke={url('bevel')} strokeWidth="3"/>
      </g>
      {band(287,-275,8,4,'gold',.25)}
      {band(303,-83,20,4,'gold',.04)}
      {band(282,-64,11,3,'black')}
      {oval('shine',50+light*82,-82,83,5,.87)}
    </g>
  </g>
}

// More pressure increases the particle load, initial velocity and the intensity
// of the recorded spray. Emission follows the same short pump stroke at every setting.
const pressure = direction.intensity
const velocity = Math.sqrt(pressure)
const droplets = Math.round(3020 * pressure)

// Small droplets brake sooner, then curl into the rolling edge of the cloud.
function Cloud({t,start,seed}:{t:number,start:number,seed:number}){
  const age=t-start
  if(age<=0||age>2.15)return null
  const paths=arr(12,()=>"")
  const sample=(n:number)=>{
    const launch=rand(n+seed)*.243,dt=age-launch
    const v=rand(n+2001),r=rand(n+4003),a=(rand(n+1306)*2-1)*.35
    const drag=2.2-r*.97
    const travel=velocity*(520+v*720)*(1-Math.exp(-drag*dt))/drag
    const x=jetX+travel*cos(a)
    const y=jetY+press(start+launch)*22+travel*sin(a)+dt*dt*(26+55*v)+dt*21*sin(travel*.036+seed*.014+a*12)
    const fade=dt<=0?0:1-ease(dt,.12+v*.2,.83+.69*r)
    return {x,y,fade,dt,r,travel}
  }
  // Batch into three line weights and four alpha levels instead of creating a DOM node per drop.
  for(let i=0;i<droplets;i++){
    const {x,y,fade,dt,r}=sample(i)
    if(fade<.06)continue

    const len=(3.7*Math.exp(-dt*8)+.11)*rand(i+702)
    const j=Math.floor((r**2)*2.99),k=Math.floor(fade*(.25+.74*rand(i+4709))*4)
    paths[j*4+k]+='M'+x.toFixed(1)+' '+y.toFixed(1)+'l'+len.toFixed(1)+' '+(len*.28*sin(i)).toFixed(1)
  }
  return <g>
    {arr(Math.round(155*pressure),(i:number)=>{
      const {x,y,fade,dt,r,travel}=sample(i*13+143)
      const size=.69+Math.max(0,travel)*(.08+.117*r)
      return fade<=0?null:<g key={i} transform={`translate(${x} ${y}) rotate(${22*cos(i)+34*dt})`}>
        {oval('steam',0,0,size*1.51,size*.84,fade*(.065+.11*r))}
      </g>
    })}
    {paths.map((d:string,i:number)=><path key={i} d={d} strokeWidth={[.23,.44,.72][Math.floor(i/4)]} opacity={[.1,.28,.57,.83][i%4]} stroke="#fff6d8" strokeLinecap="round"/>)}
    {arr(Math.round(42*pressure),(i:number)=>{
      const {x,y,fade,r}=sample(i*31+212)
      return fade<=0?null:<g key={i}>{oval('shine',x,y,5+7*r,5+7*r,fade*.63)}</g>
    })}
  </g>
}

function Air({t,power}:{t:number,power:number}){
  return <g opacity={power}>
    {arr(128,(i:number)=>{
      const facet=rand(31+i),x=rand(i+61)*2080-75+35*sin(t*.4+2*i),y=1150-((rand(460+i)*1250+t*(5+facet*25))%1250)
      const r=.7+2*facet**3
      return <g opacity={.08+.36*(sin(i+.92*t)**4)} key={i}>{facet>.87?oval("shine",x,y,r*8,r*8,.73):<circle cx={x} cy={y} r={r} fill="#ffdb9e"/>}</g>
    })}
  </g>
}

function Back({t,mode}:{t:number,mode:Mode}){
  const finale=mode==='soir',spray=mode==='mist'
  const x=finale?1430+sin(t)*89:spray?128+114*t:507+486*t
  const y=finale?663:spray?760:660
  const turn=finale?-26:-35+3*t
  return <g>
    <rect width="1920" height="1080" fill={dye('120205')}/>
    {oval('sky',x,y,finale?1130:1715,finale?1094:1390,spray?.71:.96)}
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      {oval('fire',68,0,2200,208,.56)}
      {oval('fire',408,81,2350,59,.43)}
      {oval('fire',-112,204,2550,104,.41)}
      {oval('shine',151,131,2260,8,.28)}
      {oval('fire',114,175,1900,46,.47)}
      {oval('shadow',43,470,1980,328,.64)}
      {oval('shadow',42,-440,1800,262,.48)}
    </g>
    {finale&&<g>
      <rect x="0" y="785" width="1920" height="295" fill={url('floor')}/>
      {oval('fire',1487,880,1250,65,.53)}
      {oval('shine',1487,886,1020,11,.59)}
      {oval('fire',1275,975,966,50,.43)}
      {oval('shadow',427,450,970,862,.77)}
    </g>}
    <Air t={t} power={spray?.5:.9}/>
  </g>
}

function Product({mode, t, s, light}: {mode: Mode, t: number, s: number, light: number}) {
  if (mode === 'rouge') {
    const scale=4.32-1.71*(1-(1-s)**1.83)
    return <g transform={`translate(${1007-s*136} ${548-20*s}) rotate(${-28+12*s}) scale(${scale}) translate(0 ${-239-s*31})`}>
      <Body now={t} light={light}/><Neck down={0} lift={0} light={light}/>
      {oval('shine',-165,119,88,31,.79)}
    </g>
  }
  if (mode === 'lift') {
    const up=ease(t,off,.99)
    const lift=2.7*ease(t,off-.19,.19)+408*up
    const scale=2.39-.32*ease(t,.35,1.47)
    return <g transform={`translate(${870+159*s} ${803-108*s+78*up}) rotate(${12-11*s}) scale(${scale})`}>
      <Body now={t+2.5} light={light}/><Neck down={0} lift={lift} light={light}/>
      {oval('shine',-135,-81-lift,51,17,.72)}
      {oval('shine',59,-215,102,81,.55*up)}
    </g>
  }
  if (mode === 'mist') {
    const power=press(t)
    const scale=4.35-1.01*s
    return <g transform={`translate(${397-s*112} ${477+67*s}) rotate(${-12+5*s}) scale(${scale}) translate(0 171)`}>
      <Body now={t+4.5} light={light}/><Neck down={power} lift={710} light={light}/>
      {oval('shine',-57,-207+power*22,42,52,.54)}
      {push.map((at,i)=><Cloud key={i} seed={2461*i+7} start={at} t={t}/>)}
    </g>
  }
  const dolly=1-(1-s)**2.8
  const scale=.985+.089*(1-dolly)
  const x=1190+215*dolly
  const drift=+(t>land)*sin((t-land)*24)*Math.exp(-17*(t-land))*8
  const y=949-81*(1-sat(t/land)**2)+drift
  const lid=420*(1-sat((t-close+.68)/.68)**2.18)+2.6*+(t>close)*sin(33*(t-close))*Math.exp(-22*(t-close))
  return <g>
    {oval('shadow',x,955,585,45,.73)}
    {oval('shadow',x,948,397,25,.95)}
    <g opacity=".22" transform={`translate(${x} ${1900-y}) scale(${scale} ${-scale}) translate(0 -598)`}>
      <use href="#flacon"/>
    </g>
    <g transform={`translate(${x} ${y}) scale(${scale}) translate(0 -598)`}>
      <g id="flacon"><Body now={t+8.5} light={light}/></g>
      <Neck lift={lid} light={light} down={0}/>
      {oval('shine',-155,-75-lid,129,60,.9*Math.exp(-(((t-close)*5)**2)))}
      {oval('shine',243,34,151,65,.72)}
      {oval('shine',-240,556,94,22,.65)}
    </g>
  </g>
}

function Type({t}: {t: number}) {
  // Open the title space with the camera. Give each line time to read after the previous one.
  const x = 482 + 81 * ease(t, 0, 1.2)
  const p = ease(t, .125, .45), q = ease(t, .82, .84), r = ease(t, 1.48, .8)
  return <>
    <MarkBounds p={p} x={x}/>
    <svg style={{position:'absolute', inset:0}} width={1920} height={1080} viewBox="0 0 1920 1080">
      <g transform={`translate(${x} 0)`}>
        <g opacity={p} transform={`translate(0 ${rise(p)})`}>
          <Flower y={288} size={1.48}/>
          <Mark/>
        </g>
        <g opacity={q} transform={`translate(-1 ${(1-q)*12})`}><Scent/></g>
        <text x="6" y={799} textAnchor="middle" fontFamily="Arial" fontSize={34} letterSpacing="9" opacity={r} fill="#fff3de">EAU DE PARFUM</text>
      </g>
    </svg>
  </>
}

export const shot = (mode: Mode) => scene({
  music: () => mode === 'soir' ? {final: 3.1} : {},
  cues: () => {
    if (mode === 'lift') return [
      foley(off, 'magnetic perfume cap pops off', {x: .47, energy: .6, role: 'hero'})
    ]
    if (mode === 'mist') return push.flatMap(at => [
      foley(at, 'small metal perfume pump button presses down', {x: .23, energy: .35 * velocity, role: 'detail'}),
      foley(at + .03, 'perfume atomizer sprays a fine mist', {x: .46, energy: Math.min(1, .85 * velocity), role: 'hero'}),
      foley(at + .46, 'small metal pump button springs back', {x: .23, energy: .22, role: 'detail'})
    ])
    if (mode === 'soir') return [
      foley(land, 'glass perfume bottle set down on a hard surface', {x: .68, energy: .51, role: 'hero'}),
      foley(close, 'magnetic perfume cap snaps shut', {x: .7, energy: .66, role: 'hero'})
    ]
    return []
  },
  draw: ({t, now, len}) => {
    const s = sat(t / len)
    const light = sin(s * 2.7 - 1.3)
    const frame = Math.floor(now * 24)
    return <div style={{position:'absolute', inset:0, overflow:'hidden', background:dye('120205')}}>
      <Scenery>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080">
          {setup(light)}
          <Back t={t} mode={mode}/>
          <Product t={t} mode={mode} s={s} light={light}/>
        </svg>
      </Scenery>
      {mode === 'soir' && <Type t={t}/>}
      <div style={{position:'absolute', inset:0, backgroundImage:'url('+grain+')',
        backgroundPosition:`${frame*59}px ${frame*97}px`, opacity:.036}}/>
    </div>
  }
})
