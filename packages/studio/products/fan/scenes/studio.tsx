import { paint, enamel } from './finish'
import { Wordmark } from './wordmark'
import {airTime, control, angular, ramp, speed} from './timing'
import {Scenery, StudioLight, TurnedPart} from 'mgs'
const TAU=Math.PI*2
const indices=(n:number)=>Array.from({length:n},(_,i)=>i)
const stops=(data:string)=>data.split(' ').map((token,i,list)=>{
 const [col,at]=token.split(':')
 return <stop key={i} offset={at||i/(list.length-1)} stopColor={'#'+col}/>
})
const grad=(id:string,data:string,angle=0)=><linearGradient id={id} x1="0" y1=".5" x2="1" y2=".5" gradientTransform={'rotate('+angle+' .5 .5)'}>{stops(data)}</linearGradient>
const spot=(id:string,data:string,x=.5,y=.5,r=.5)=><radialGradient id={id} cx={x} cy={y} r={r}>{stops(data)}</radialGradient>
const u=(id:string)=>'url(#'+id+')'
function Materials({t}:{t:number}) {
 const shine=Math.sin(1.17*t)
 return <defs>
 <StudioLight id="cylinder" material="enamel" paint={enamel}/>
 <StudioLight id="shell" material="gloss" angle={90} paint={enamel}/>
 <StudioLight id="trimm" material="chrome" angle={90}/>
 <StudioLight id="steel" material="chrome"/>
 {grad('top','F7EBDA F8EBDE D5C7BA 9E9082 B5AFA5 EEE3D3 B7A79A',59+shine*8)}
 {grad('lacquer',paint('C16B58 AD4E3F 8F2A22 74231C 471719 350E0D 481614'),59+shine*7)}
 <StudioLight id="nickel" material="nickel" angle={49+shine*20}/>
 {grad('rim',paint('FFE5CE 936351 69281F 51120B 320F0D 210908 7E3023 D68977'),53+shine*13)}
 <StudioLight id="blade" material="copper" angle={27}/>
 {spot('inner',paint('241519:0 463030:.22 1B1010:.75 070606:.97 301713:1'))}
 {spot('floor','ECE7DD DFDAD2 B5AAA2',.25,.36,.95)}
 {spot('cap',paint('F9D2B1:0 983A29:.24 7F1E18:.48 621714:.71 2D0C0D:.98 1B080A:1'),.24,.02,.97)}
 <radialGradient id="fade"><stop stopColor="#1C0804" offset="0"/><stop stopColor="#2D0B04" stopOpacity=".63" offset=".45"/><stop stopColor="#300A06" stopOpacity=".15" offset=".78"/><stop stopColor="#290400" stopOpacity="0" offset="1"/></radialGradient>
 <radialGradient id="gleam"><stop stopColor="#FFF6E1" offset="0"/><stop stopColor="#FFF8EC" stopOpacity=".3" offset=".43"/><stop stopColor="#FFFAEE" stopOpacity="0" offset="1"/></radialGradient>
 <radialGradient id="shade"><stop stopColor="#1B0A07" stopOpacity="0" offset=".44"/><stop stopColor="#150703" stopOpacity=".34" offset=".86"/><stop stopColor="#0B0302" stopOpacity=".94" offset="1"/></radialGradient>
 <linearGradient id="cast" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#140805" stopOpacity=".63" offset="0"/><stop stopColor="#200907" stopOpacity="0" offset="1"/></linearGradient>
 <clipPath id="grille"><circle r={288}/></clipPath>
 <clipPath id="chamber"><circle r={281}/></clipPath>
 <filter id="bokeh" x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="12"/></filter>
 </defs>
}
function Glint({x=0,y=0,rx=100,ry=30,a=0,o=.5}:{x?:number,y?:number,rx?:number,ry?:number,a?:number,o?:number}){
 return <ellipse transform={'translate('+x+' '+y+') rotate('+a+')'} rx={rx} ry={ry} fill={u('gleam')} opacity={o}/>
}
function Ao({x=0,y=0,rx=100,ry=30,a=0,o=.5}:{x?:number,y?:number,rx?:number,ry?:number,a?:number,o?:number}){
 return <ellipse transform={'translate('+x+' '+y+') rotate('+a+')'} rx={rx} ry={ry} fill={u('fade')} opacity={o}/>
}
function Round({x=0,y=0,r=100,h=30,p=.2,side='cylinder',top='lacquer'}){
 return <TurnedPart x={x} y={y} radius={r} height={h} view={p} side={side} top={top}/>
}
function Dial({p,t,macro=false}:{p:number,t:number,macro?:boolean}){
 const turn=control(t),angle=-72+48*turn
 const r=38,h=18*Math.sqrt(1-p*p),length=64
 return <g>
  <Ao x={5} y={3} rx={r*1.64} ry={r*1.66*p} o={.95}/>
  <Ao x={2} y={1} rx={r*1.34} ry={r*1.35*p} o={1}/>
  <g transform={'scale(1 '+p+')'}>
   {macro&&indices(49).map(i=><g key={i} transform={'rotate('+(-72+3*i)+')'}><path stroke={i%16===0?'#FFF9ED':'#E5BB9C'} opacity={i%16===0?1:.68} strokeWidth={i%16===0?.83:.31} d={'M0 -47v-'+(i%16===0?6.5:i%4===0?3.8:2.4)}/></g>)}
   {indices(4).map(i=><g key={i} transform={'rotate('+(-72+48*i)+') translate(0 -'+length+')'}>
    {i===0?<circle r={3.1} fill="none" stroke="#F7E4CE" strokeWidth=".94"/>:
    indices(i).map(j=><path key={j} stroke={i<=turn+.08?'#FFFADE':'#F5DCCA'} strokeWidth={1.5} d={'M'+(3.7*(j-(i-1)/2))+' -3.8v7.6'}/>)}
   </g>)}
   <circle r={42} fill={u('nickel')}/>
   <circle r={41.25} fill={'#'+enamel('18090A')}/>
   <circle r={40} fill="#070404"/>
  </g>
  <Round y={-h} r={r} h={h} p={p} side="steel" top="nickel"/>
  {indices(macro?92:46).map(i=>{
    const w=Math.PI/(macro?92:46),a=(i+((angle/180*Math.PI/w+46)%1)+.5)*w
    const x=r*Math.cos(a),y=r*p*Math.sin(a)
    return <g key={i} transform={'translate('+x+','+y+')'}><path d={'M0 -1v-'+(h-1.8)} strokeOpacity={.67} stroke="#1C1010" strokeWidth={.52*Math.sin(a)}/>
    <path d={'M'+(-.38*Math.sin(a))+' -1v-'+(h-1.8)} strokeOpacity={.52} stroke="#FFFFF5" strokeWidth={.25*Math.sin(a)}/></g>
  })}
  <g transform={'translate(0 '+(-h)+') scale(1 '+p+')'}>
   <circle r={38} fill={u('nickel')} stroke="#F9EBD5" strokeWidth=".17"/>
   <circle r={36.8} fill={u('top')} stroke="#544D4B" strokeWidth=".22"/>
   {macro&&indices(103).map(i=><circle key={i} r={1+i*.345} fill="none" strokeWidth={.09} stroke={i%2?'#6F605C':'#FFFFF8'} opacity={.16+.17*Math.sin(i*21)}/>)}
   <Glint x={-17} y={-17} rx={16} ry={8} a={33} o={.68}/>
   <g transform={'rotate('+angle+')'}>
   <path d="M0 -34v9" strokeLinecap="round" stroke="#FFFBEC" strokeWidth={3.15}/>
   <path d="M0 -34.32v9" strokeLinecap="round" stroke="#4E170F" strokeWidth={2.87}/>
   <path d="M0 -34.06v8.7" strokeLinecap="round" stroke="#F04522" strokeWidth={2.19}/>
   </g>
  </g>
 </g>
}
function Stand({t,a,macro=false}:{t:number,a:number,macro?:boolean}){
 const p=macro?.78:.176
 const h=macro?16:28, pole=Math.sin(a)*52, dy=105*p*Math.cos(a),dx=-105*Math.sin(a)
 return <g>
   <Ao x={72} y={h+13} rx={360} ry={52} o={.44}/>
   <Ao y={h+9} rx={262} ry={48} o={.7}/>
   <Ao y={h+8} rx={209} ry={36} o={1}/>
   <Round r={171} p={p} h={7} y={h+2} side="#1B100F"/>
   <Round r={181} p={p} h={7} y={h-4} side="steel"/>
   <Round r={183} p={p} h={h} side="cylinder"/>
   <ellipse rx={183} ry={183*p} fill={u('rim')}/><ellipse rx={179} ry={179*p} fill={u('lacquer')}/>
   <Glint x={-99} y={-34*p} rx={70} ry={55*p} o={.12}/>
   <g transform={'translate('+pole+','+(-52*p*Math.cos(a))+')'}>
    <Ao x={11} y={5} rx={104} ry={74*p} o={.65}/>
    <Ao rx={62} ry={56*p} o={1}/>
    <Round y={-6} r={41} h={7} p={p} side="cylinder" top="rim"/>
    <Round y={-11} r={34} h={6} p={p} side="steel" top="nickel"/>
    <Round y={-434} r={32} h={424} p={p} side="cylinder"/>
    <rect x={-32} y={-129} width={64} height={103} fill="url(#cast)"/>
   </g>
   <g transform={'translate('+dx+','+dy+')'}><Dial p={p} t={t} macro={macro}/></g>
 </g>
}

function Logo(){
 return <path fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" d="M-29 -3c16 0 26-20 42-20M-32 12c24 0 40-25 64-25M-13 23c16 0 26-20 42-20"/>
}
const backWire = '#' + enamel('AB7369')
const blade='M-41 -43C-88 -118 -70 -229 50 -259C127 -272 191 -225 215 -149C227 -112 199 -88 157 -82Q72 -70 42 -18L0 0Z'
function Rotor({t,a}:{t:number,a:number}){
 const baseAngle=angular(t),steps=Math.floor(4*speed(t))+1,sw=Math.sin(a)
 return <g clipPath="url(#chamber)">
  <circle r={281} fill={u('inner')}/>
  {indices(42).map(i=><path key={i} transform={'rotate('+i*360/42+')'} stroke={backWire} strokeOpacity=".29" strokeWidth="3.2" d="M0 -192l-12 -100"/>)}
  <g transform={'translate('+(sw*48/Math.cos(a))+' 0)'}>
   {indices(steps).map(i=><g key={i} transform={'rotate('+(baseAngle-(steps===1?0:(i/(steps-1)-.5)*speed(t)*18))+')'} opacity={i===0?1:1/(i+1)}>
    {indices(5).map(j=><g key={j} transform={'rotate('+(72*j)+')'}>
     <path d={blade} transform="translate(0 6)" fill="#57241B" stroke="#B65041" strokeWidth="2"/>
     <path d={blade} fill={u('blade')} stroke="#FFD7AC" strokeWidth="1.3"/>
     <path d="M14 -56Q42 -181 164 -230Q194 -208 214 -149C227 -112 199 -88 157 -82Q72 -70 42 -18Z" fill="#FFD499" opacity=".16"/>
    </g>)}
    <circle r={90} fill={u('cap')}/>
    <circle r={85} fill={u('lacquer')} stroke={u('rim')} strokeWidth="5"/>
   </g>)}
  </g>
  <circle r={282} fill={u('shade')}/>
 </g>
}
function Grille({a,t}:{a:number,t:number}){
 const n=64
 const tana=Math.tan(a),dx=-14*tana
 return <g>
 <circle r={307} fill={u('rim')}/>
 <circle r={302} fill={u('lacquer')} stroke={u('nickel')} strokeWidth="1.3"/>
 <circle r={292} fill={'#'+enamel('35100D')} stroke={u('rim')} strokeWidth="1.8"/>
 <circle r={287.5} fill={u('nickel')}/>
 <circle r={284} fill={'#'+enamel('2A0B09')}/>
 <Rotor a={a} t={t}/>
 <g clipPath="url(#grille)">
  {indices(n).map(i=>{
   const ang=i*TAU/n,co=Math.cos(ang),si=Math.sin(ang)
   const x=(u:number,v:number)=>u*co-v*si
   const y=(u:number,v:number)=>u*si+v*co
   const curve='M'+(x(55,0)+dx)+' '+y(55,0)+' C'+(x(135,0)+dx)+' '+y(135,0)+' '+(x(244,-29)+dx*.7)+' '+y(244,-29)+' '+x(282,-80)+' '+y(282,-80)
   const intensity=.26+.47*(.5+.5*Math.sin(ang*2-.6))+.1*(1+Math.cos(ang*3+.6+t*.64))
   return <g key={i} fill="none">
     <path d={curve} transform={'translate('+(1+5*tana)+',1.5)'} stroke="#201615" strokeWidth={6.7} opacity=".82"/>
     <path d={curve} transform={'translate('+(1+1.9*tana)+',.7)'} stroke="#593E37" strokeWidth={5.1}/>
     <path d={curve} stroke="#E2C7AF" strokeOpacity={intensity} strokeWidth={4.5}/>
     <path d={curve} transform="translate(-.73,-1.05)" stroke="#FFF1DA" strokeWidth={1.57} opacity={Math.min(1,intensity+.08)}/>
   </g>
  })}
 </g>
 <circle r={288} fill="none" stroke={u('trimm')} strokeWidth={4}/>
 <circle r={283} fill="none" stroke={u('nickel')} strokeWidth={1.8}/>
 <g transform={'translate('+(dx*.75)+' 0)'}>
  <circle r={198} fill="none" stroke="#34221A" strokeWidth="5"/>
  <circle r={198} cy={-1} cx={-.5} fill="none" stroke={u('nickel')} strokeWidth="4"/>
  <circle r={198} cy={-1.8} cx={-1.2} fill="none" stroke="#FFFFE8" strokeWidth="1.4" opacity=".59"/>
 </g>
 <g transform={'translate('+dx+' 0)'}>
  <circle r={72} cx={tana*11} fill={'#'+enamel('30100E')}/>
  <circle r={72} cx={tana*5} fill={u('trimm')}/>
  <circle r={72} fill={u('nickel')}/>
  <circle r={68} fill={u('rim')}/>
  <circle r={65} fill={u('cap')} stroke={'#'+enamel('1A0D0A')} strokeWidth=".85"/>
  <Glint x={-8+Math.sin(t)*12} y={-46} rx={31} ry={12} a={-13} o={.28}/>
  <g color={'#'+enamel('441710')} transform="translate(0 1.6)"><Logo/></g>
  <g color="#FFEAD3"><Logo/></g>
 </g>
 <Glint x={-169} y={-250} rx={132} ry={9} a={-34} o={.5}/>
 </g>
}
function Head({a,t}:{a:number,t:number}){
 const ss=Math.sin(a),cc=Math.cos(a),R=309
 const front=-110*ss
 const band=(offset:number,l:number,r:number,fill:string)=><path transform={'translate('+(offset*ss)+' 0)'} fill={u(fill)}
  d={'M0 '+(-r)+' h'+l*ss+'a'+(r*cc)+' '+r+' 0 0 1 0 '+2*r+'h'+(-l*ss)+'a'+r*cc+' '+r+' 0 0 0 0 '+(-2*r)}/>
 return <g>
  <ellipse cx={front+ss*2} rx={R*cc} ry={R} fill={u('shell')}/>
  {band(-106,215,292,'shell')}
  {band(-106,211,302,'rim')}
  {band(-106,208,307,'shell')}
  {band(-106,197,309,'shell')}
  {band(77,3,309.5,'trimm')}
  {band(-110,170,R,'shell')}
  {band(-110,32,R+.3,'rim')}
  {band(-110,30,R+.36,'shell')}
  {band(-110,6,R,'trimm')}
  <g transform={'translate('+front+',0) scale('+cc+' 1)'}>
    <Grille a={a} t={t}/>
  </g>
  {<g transform={'translate('+(R*cc+23*ss)+' 0) scale('+ss+' 1)'}>
    <circle r={43} fill={u('rim')}/>
    <circle r={40} fill={u('nickel')}/>
    <circle r={38} fill={u('lacquer')}/>
    <circle r={11} fill={u('rim')}/>
    <circle r={9} fill={u('top')}/>
    <path d="M-2 5L2 -5" stroke="#442921" strokeWidth={3}/>
   </g>}
 </g>
}

function Silk({t}:{t:number}){
 const now=airTime(t-5),v=now*6.35
 const length=159
 let x=0,y=0
 const edge=indices(length+1).map(i=>{
   const s=i/length
   const lift=ramp(now,.10+.87*s,.86+1.02*s)
   const phi=11.5*s-v+.32*Math.sin(s*7-v*.56)
   const twist=1.28*Math.cos(9*s-v*.82+.9)+.44*Math.sin(7*s-.7*v)+.31
   const half=(8+33*ramp(s,0,.21))*Math.cos(twist)*(1+.39*s)
   const a=(1-lift)*(1.22+.08*Math.sin(phi))+lift*(-.04+(.17+.66*s)*Math.cos(phi)+.14*Math.cos(phi*1.66))
   if(i>0){x-=1668*Math.cos(a)/length;y+=1668*Math.sin(a)/length}
   const w=9*s-v*.83+.9
   const luminosity=39+11*Math.sin(w+.57)+9*Math.sin(phi+.8)+22*Math.pow(.5+.5*Math.cos(2*w+1.28),8)+5*Math.sin(s*22+v*.3)
   const shade='hsl('+(8+4*Math.cos(phi))+' 87% '+luminosity+'%)'
   return {x,y,dx:half*Math.sin(a),dy:half*Math.cos(a),shade}
 })
 const point=(i:number,side:number)=>{
   const v=edge[i]
   return [v.x+v.dx*side,v.y+v.dy*side]
 }
 const line=(h:number,start=true)=>indices(length+1).map(i=>((i||!start)?'L':'M')+point(i,h)).join('')
 const strip=(h:number,b:number)=>line(h)+'L'+point(length,b)+indices(length).map(i=>'L'+point(length-i-1,b)).join('')+'Z'
 return <g>
  <defs><linearGradient id="silk" x1="0" x2={x} y1="0" y2="0" gradientUnits="userSpaceOnUse">
   {edge.map((v,i)=><stop key={i} stopColor={v.shade} offset={v.x/x}/>)}
  </linearGradient></defs>
  <path d={strip(-1,1)} fill={u('silk')}/>
  <path d={strip(-.93,-.52)} fill="#FFB494" opacity=".065"/>
  <path d={strip(.72,1)} fill="#770E04" opacity=".12"/>
  <path d={line(-1)} fill="none" stroke="#FFD0B2" strokeOpacity=".63" strokeWidth="1.15"/>
  <path d={line(.96)} fill="none" stroke="#5A0A06" strokeOpacity=".58" strokeWidth="1.24"/>
  <path d="M-15 -10q8 -12 24 -5l3 22q-14 13 -31 2Z" fill="#C62D12" stroke="#651B0E" strokeWidth="1.5"/>
  <path d="M-11 -10l0 19M2 -12l3 18" stroke="#FF734F" strokeWidth="3"/>
 </g>
}
function Set({t,shot}:{t:number,shot:number}){
 const lightX=9*Math.sin(t*.6)
 return <>
  <rect width={1920} height={1080} fill={u('floor')}/>
  <g transform={'translate('+lightX+' 0)'} opacity=".57" filter="url(#bokeh)">
   <path d="M-100 -60H430L-100 650ZM550 -60H844L-110 1090V696ZM960 -60H1190L214 1080H70Z" fill="#FFF6DF" opacity=".78"/>
   <path d="M1880 -60H2120V775H1220Z" opacity=".14" fill="#715849"/>
  </g>
  {shot===3&&<g>
    <path d="M-100 782L2010 770V1160H-100Z" fill="#EBE4D8" opacity=".87"/>
    <path d="M-100 782L2010 770" stroke="#FFFBEE" strokeWidth="4"/>
    <path d="M-100 783L701 779L-100 1050Z" fill="#FBF6EA" opacity=".57"/>
    <Ao x={1807} y={873} rx={631} ry={79} a={-2} o={.36}/>
  </g>}
 </>
}
function Product({t,shot}:{t:number,shot:number}){
 if (shot===0) {
  const sc=11.26-.35*t
  return <g transform={'translate('+(1032-t*78)+' '+(658-8*t)+') rotate('+(-7+6*t)+') scale('+sc+') translate(0 -81.9)'}><Stand t={t} a={0} macro/></g>
 }
 if(shot===1){
   const p=(t-2)/3,a=.81-.58*p,sc=3.79-1.36*p
   return <g transform={'translate('+(693+558*p)+' '+(782-281*p)+') scale('+sc+') rotate('+(-6+p*6)+')'}>
    <Head a={a} t={t}/>
   </g>
 }
 if(shot===2){
   const p=(t-5)/3.5,a=1.19+.092*p,sc=2.44-.49*p
   return <g transform={'translate('+(1822-133*p)+' '+(592-54*p)+') scale('+sc+')'}>
      <Head a={a} t={t}/>
      <g transform={'translate('+(-110*Math.sin(a)-Math.cos(a)*176-10)+' -31) scale('+(1/sc)+')'}><Silk t={t}/></g>
   </g>
 }
 const p=(t-8.5)/3.5,q=1-Math.pow(1-p,2.7),a=.97-.54*q,sc=1.19-.145*q
 return <g transform={'translate('+(1350-6*q)+' '+(877+12*q)+') scale('+sc+')'}>
   <Stand a={a} t={t}/>
   <g transform="translate(0 -428)"><Head a={a} t={t}/></g>
 </g>
}
export function Studio({shot,t}:{shot:number,t:number}){
 return <div style={{position:'absolute',inset:0,background:'#E6DED1'}}>
  <Scenery>
   <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width={1920} height={1080}>
    <Materials t={t}/>
    <Set t={t} shot={shot}/>
    <Product t={t} shot={shot}/>
   </svg>
  </Scenery>
  {shot===3&&<Wordmark t={t}/>}
 </div>
}
