import {Fill, Scenery} from 'mgs'
import body from './barrel.png'
import paint from './barrel-enamel.png'
import button from './knock-enamel.png'
import {direction} from './direction'
import post from './knock.png'
import nib from './point.png'
import stock from './paper.png'

export const originalMark=direction.name==='ORLO'
export const energy=direction.intensity
export const sat=x=>Math.max(0,Math.min(1,x))
export const ease=x=>(x=sat(x),x*x*(3-2*x))
export const move=(t,a,b)=>ease((t-a)/(b-a))
export const mix=(a,b,t)=>a+(b-a)*t
// Keep the neutral highlights. Each row specifies the red and green coefficients,
// and the blue coefficient is the remainder to white. Apply only to enamel passes.
const finishes = {
  original: {pigment:[[1,0],[0,1],[0,0]], bevel:'#ff8541', mark:'#601500'},
  ocean:    {pigment:[[.01,.2],[.27,.6],[.54,.42]], bevel:'#7ed9ff', mark:'#031d36'},
  forest:   {pigment:[[.03,.19],[.27,.57],[.16,.46]], bevel:'#b2e6bd', mark:'#03231a'},
  graphite: {pigment:[[.13,.52],[.155,.55],[.2,.55]], bevel:'#dae3e7', mark:'#10141b'},
  plum:     {pigment:[[.38,.46],[.045,.38],[.29,.57]], bevel:'#ffbfec', mark:'#310a2f'},
  copper:   {pigment:[[.57,.49],[.23,.64],[.09,.47]], bevel:'#ffcd94', mark:'#4b1a08'},
}
const finish=finishes[direction.finish]
const coat=direction.finish==='original' ? undefined : 'url(#coat)'
const matrix=finish.pigment.map(([r,g])=>[r,g,1-r-g,0,0].join(' ')).join(' ')+' 0 0 0 1 0'
const swatches = {
  edge:['#17181c','#efe9df','#a6a5a2','#47474b','#fef9ef','#c4c2c3','#676164','#413c35','#fef2df','#29252a'],
  button:['#fe6320','#de400c','#c72b06','#aa2105','#7b1405'],
  collar:['#99908b','#ffffff','#494342','#101011','#6f634e','#271a15','#444442'],
  shade:['#0e0e0f','#111111','#666563','#f8f1dc','#a2a09e','#313035','#151416']
}
function Light({id,colors,across=false}){
 return <linearGradient id={id} x1="0" y1="0" x2={across?1:0} y2={across?0:1}>
    {colors.map((c,i)=><stop key={i} offset={i/(colors.length-1)} stopColor={c}/>)}
 </linearGradient>
}
export function Floor({children,drift=0,texture=1.0,warm=false}) {
 return <Fill color="#f8f5ec"><Scenery>
    <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position:'absolute',inset:0}}>
      <defs>
       <filter id="coat" colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
         <feColorMatrix type="matrix" values={matrix}/>
       </filter>
       <linearGradient id="sheet" x1="0.05" x2=".87" y1="0" y2="1">
        <stop stopColor={warm?'#ac886b':'#b8ab96'}/>
        <stop offset=".27" stopColor={warm?'#e1c3a4':'#f3eddf'}/>
        <stop offset=".68" stopColor={warm?'#f6ead4':'#fffdf4'}/>
        <stop offset=".96" stopColor={warm?'#d7ad86':'#ede5d7'}/>
       </linearGradient>
       <linearGradient id="stripe" x1="0" x2=".9" y1=".9" y2="0" gradientTransform={`translate(${drift*.055} 0)`}>
         <stop stopColor="#5e3d28" stopOpacity=".26"/>
         <stop offset=".22" stopColor="#75594c" stopOpacity=".05"/>
         <stop offset=".30" stopColor="#bf9d7a" stopOpacity=".1"/>
         <stop offset=".42" stopColor="#ffeebf" stopOpacity="0"/>
         <stop offset=".59" stopColor="#ffeebf" stopOpacity="0"/>
         <stop offset=".73" stopColor="#fffdf6" stopOpacity=".58"/>
         <stop offset=".8" stopColor="#fffdf6" stopOpacity=".15"/>
         <stop offset=".88" stopColor="#9f8a74" stopOpacity=".18"/>
         <stop offset="1" stopColor="#9f8a74" stopOpacity=".04"/>
       </linearGradient>
       <pattern id="stock" width="768" height="768" patternUnits="userSpaceOnUse" patternTransform={`translate(${drift*12} 0) scale(${texture})`}>
         <image href={stock} width="768" height="768"/>
       </pattern>
       {Object.entries(swatches).map(([id,colors])=><Light key={id} id={id} colors={colors}/>)}
       <radialGradient id="umbra">
        <stop offset="0" stopColor="#22130d" stopOpacity=".95"/><stop offset=".38" stopColor="#271608" stopOpacity=".60"/><stop offset=".77" stopColor="#331b0b" stopOpacity=".13"/><stop offset="1" stopColor="#452207" stopOpacity="0"/>
       </radialGradient>
       <radialGradient id="gloss">
         <stop stopColor="white"/><stop offset=".19" stopColor="#fffaf6" stopOpacity=".62"/><stop offset="1" stopColor="#fff6e7" stopOpacity="0"/>
       </radialGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#sheet)"/>
      <rect width="1920" height="1080" fill="url(#stripe)"/>
      <rect width="1920" height="1080" fill="url(#stock)" opacity={.115+texture*.018} style={{mixBlendMode:'multiply'}}/>
      {children}
    </svg>
  </Scenery></Fill>
}
function Brand({y,fill}){
 if(originalMark)return <g transform={`translate(1076 ${y}) scale(1.03)`} fill="none" stroke={fill} strokeWidth="2.5" strokeLinejoin="round">
   <circle r="10" cx="10"/><path d="M32 10V-10H40C49 -10 49 3 40 3H32 M39 3L47 10 M59 -10V10H72"/><circle r="10" cx="91"/>
 </g>
 const length=Math.min(220,direction.name.length*26)
 return <text x={1127} y={y+10} fill={fill} fontFamily="Inter" fontWeight={465}
    fontSize={28} textAnchor="middle" textLength={length} lengthAdjust="spacingAndGlyphs"
    letterSpacing={direction.name.length>8?3:6}>{direction.name}</text>
}
function Clip({light}){
 return <g>
   <defs>
     <linearGradient id="blade" x1="0" y1=".48" x2="1" y2=".57">
      <stop stopColor="#312d2a"/><stop offset=".013" stopColor="#a79f98"/><stop offset=".036" stopColor="#faf9ef"/><stop offset=".17" stopColor="#d8d5d1"/><stop offset=".32" stopColor="#a6a8a9"/><stop offset=".62" stopColor="#eee9e0"/><stop offset=".86" stopColor="#9f9d9f"/><stop offset=".935" stopColor="#373534"/><stop offset=".994" stopColor="#fcf8f0"/>
     </linearGradient>
     <linearGradient id="wall" x2="0" y2="1"><stop stopColor="#ede7e1"/><stop offset=".18" stopColor="#696567"/><stop offset=".38" stopColor="#1c1b19"/><stop offset=".64" stopColor="#a35426"/><stop offset=".8" stopColor="#ad9881"/><stop offset="1" stopColor="#27262a"/></linearGradient>
     <linearGradient id="pocket" x1="0" x2="0" y1="0" y2=".73"><stop stopColor="#140a03" stopOpacity=".58"/><stop offset="1" stopColor="#400f08" stopOpacity="0"/></linearGradient>
   </defs>
   <path d="M941 -39 Q973 -48 1255 -50V-3L969 -15Q952 -17 941 -39Z" fill="url(#pocket)"/>
   <path d="M1249 -39H1286V-51Q1286 -66 1271 -66H1247Z" fill="url(#shade)"/>
   <path d="M936 -45 Q921 -40 934 -29Q940 -25 948 -33Q957 -38 961 -33Q971 -24 983 -31L1014 -40L1267 -45Q1286 -46 1286 -55V-60Q1286 -66 1273 -66L986 -60Q964 -60 936 -45Z" fill="url(#wall)" stroke="#483a31" strokeWidth=".55"/>
   <path d="M936 -53 Q963 -62 986 -62L1268 -68Q1282 -68 1285 -60Q1285 -50 1273 -50L992 -44Q971 -44 946 -36Q924 -28 928 -42Q928 -50 936 -53Z" fill="url(#blade)" stroke="url(#edge)" strokeWidth="1.35"/>
   <path d="M932 -49Q949 -61 987 -61L1258 -67 M952 -38L983 -44L1269 -50" stroke="#fffff9" strokeWidth=".78" fill="none"/>
   <path d="M1015 -53L1235 -58" stroke="#faf5ef" strokeWidth="5.5" strokeLinecap="round"/>
   <path d="M1015 -53.7L1235 -58.7" stroke="#403a33" strokeWidth="4.7" strokeLinecap="round"/>
   <path d="M1015 -52.8L1235 -57.8" stroke="#a19a93" strokeWidth="1.8" strokeLinecap="round"/>
   <ellipse cx={Math.min(1260,Math.max(975,light))} cy="-57" rx="71" ry="9" fill="url(#gloss)" opacity=".56"/>
 </g>
}
export function Pen({tip=1,down=0,light=960,roll=0,detail='both'}){
 const front=detail!=='rear',rear=detail!=='front'
 return <g>
  {rear && <>
   <ellipse cx="1346.4" cy="0" rx="7.1" ry="45" fill="url(#collar)"/>
   <ellipse cx="1345.4" cy="0" rx="6.8" ry="36.6" fill="#100f10"/>
   <g transform={`translate(${-42*down} 0)`}>
     <image href={post} width="140" height="76" x="1300" y="-38"/>
     <g filter={coat}>
     <image href={button} width="140" height="76" x="1300" y="-38"/>
     <ellipse cx="1430.4" cy="0" rx="7.3" ry="32.2" fill="url(#button)"/>
     <ellipse cx="1431" cy="0" rx="5.75" ry="27" fill="#841f06"/>
     <ellipse cx="1431.7" cy="0" rx="5.42" ry="26" fill="url(#button)"/>
     <ellipse cx="1432" cy="0" rx="2.65" ry="12" fill="none" stroke="#ffbc73" strokeWidth=".92"/>
     </g>
   </g>
   <rect x="1344" y="-30" width="24" height="60" fill="url(#occlusion)" />
   <defs><linearGradient id="occlusion"><stop stopColor="#170f08" stopOpacity=".92"/><stop offset="1" stopColor="#170f08" stopOpacity="0"/></linearGradient></defs>
  </>}
  <image href={body} width="1328" height="120" x="26" y="-60"/>
  <image href={paint} width="1328" height="120" x="26" y="-60" filter={coat}/>
  {front && <>
    <ellipse cx="33.8" cy="0" rx="2.4" ry="14.4" fill="url(#edge)"/>
    <ellipse cx="33.4" cy="0" rx="1.8" ry="10.1" fill="#141313"/>
    <clipPath id="socket"><path d="M-2 -10H32Q35 -10 35 0T32 10H-2Z"/></clipPath>
    <g clipPath="url(#socket)">
            <defs><radialGradient id="ball" cx=".29" cy=".23" r=".81">
          <stop stopColor="#ffffff"/><stop offset=".15" stopColor="#bbb9b8"/>
          <stop offset=".45" stopColor="#434446"/><stop offset=".65" stopColor="#111012"/>
          <stop offset=".84" stopColor="#1b1918"/><stop offset="1" stopColor="#958a7e"/>
      </radialGradient></defs>
      <circle cx={40-37*tip} cy={0} r={2.99} fill="#161314"/>
      <image href={nib} x={36-37*tip} y="-10" width="66" height="20"/><circle cx={39.7-37*tip} cy={0} r={2.82} fill="url(#ball)"/>
      <rect x="24" y="-8.86" width="12" height="17.72" fill="url(#tipShade)" opacity={sat((tip-.42)*4)}/>
    </g>
    <defs><linearGradient id="tipShade"><stop stopColor="#0f0e12" stopOpacity="0"/><stop offset="1" stopColor="#17120f" stopOpacity=".9"/></linearGradient></defs>
  </>}
  {rear && <>
    <Brand y={7.7+roll} fill={finish.bevel}/>
    <Brand y={7.1+roll} fill={finish.mark}/>
    <g transform={`translate(0 ${roll*.55})`}><Clip light={light}/></g>
  </>}
  {light>60&&light<1270&&<>
    <ellipse cx={light} cy={light<152?-12:-28} rx={Math.min(light-40,144,1310-light)} ry={light<152?4:7} opacity={.53*energy} fill="url(#gloss)"/>
    <ellipse cx={light} cy={light<152?-12:-28} rx={Math.min(light-40,230,1310-light)} ry="1.4" opacity={.6*energy} fill="url(#gloss)"/>
  </>}
 </g>
}
