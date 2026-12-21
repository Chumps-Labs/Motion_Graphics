// Procedural lathe, soft-box reflections, turned metal, enamel and cotton stock.
// Run once with node build-materials.mjs. All dimensions are tenths of a millimetre.
import {deflateSync,crc32} from 'node:zlib'
import {writeFileSync} from 'node:fs'
function int(x){const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
function chunk(type,b){const q=Buffer.concat([Buffer.from(type),b]);return Buffer.concat([int(b.length),q,int(crc32(q))])}
function render(file,w,h,pixel,split=false){
 const width=w*4+1,raw=Buffer.alloc(width*h)
 // Store paint separately so that colour changes leave the machined parts untouched.
 const paint=split ? Buffer.alloc(width*h) : null
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const c=pixel(i,j)
   if(!c)continue
   const offset=j*width+i*4+1
   const dst=c[4] ? paint : raw
   for(let k=0;k<4;k++)dst[offset+k]=Math.max(0,Math.min(255,Math.round(c[k]??255)))
 }
 const save=(key,pixels)=>writeFileSync("scenes/"+key+".png",Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
  chunk("IHDR",Buffer.concat([int(w),int(h),Buffer.from([8,6,0,0,0])])),chunk("IDAT",deflateSync(pixels)),chunk("IEND",Buffer.alloc(0))]))
 save(file,raw)
 if(paint)save(file+"-enamel",paint)
}
let seed=34848
const n=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296)-.5
const {sin,cos,sqrt,abs,exp,asin,PI,max,min,pow}=Math, g=x=>exp(-x*x),near=(x,p,w)=>g((x-p)/w)
const clamp=x=>Math.max(0,Math.min(1,x))
const lerp=(a,b,v)=>a*(1-v)+b*v
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
const add=(a,n)=>[a[0]+n,a[1]+n,a[2]+n]
const lum=(a,n)=>[a[0]*n,a[1]*n,a[2]*n]
const soft=(x,v,w)=>clamp(.5+(x-v)/w)
function ramp(s){
 const table=s.map(([x,v])=>[x,[v>>16,v>>8&255,v&255]])
 return x=>{for(let i=1;i<table.length;i++){
    const a=table[i-1],b=table[i]
    if(x<=b[0])return mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])))
 }return table.at(-1)[1]}
}
const steel=ramp([[-1,0x4a423e],[-.995,0xeee5d5],[-.975,0xfffcf2],[-.936,0x67605c],[-.83,0x363039],[-.78,0x5d5856],[-.66,0xf5eee4],[-.58,0xfffef6],[-.45,0xe9e7e4],[-.24,0xa6a4a6],[-.075,0x5e6169],[.01,0x38383d],[.052,0x26262a],[.13,0x2e2e35],[.14,0x49484a],[.35,0xabaaa7],[.55,0xfff8ed],[.68,0xcdc4b9],[.85,0x696460],[.938,0x403f43],[.97,0x8f857d],[.99,0xfff9ea],[1,0x5a5450]])
const enamel=ramp([[-1,0x66230d],[-.978,0xffb175],[-.92,0xee4a15],[-.825,0xff5415],[-.68,0xff6c26],[-.56,0xff7a2c],[-.4,0xff5d16],[-.14,0xf54107],[.18,0xcf2203],[.45,0xaa1003],[.69,0x7c1303],[.83,0x8e1a04],[.954,0xda3900],[.976,0xff6e22],[1,0x7d1703]])
function metal(x,y,w=0){
 const u=clamp((y+1)/2)*2-1
 const v=sin(asin(u)+w+.051*sin(x/72)+.03*cos(x/34))
 const k=(.89+.12*cos(x/55))*(1-.27*near(x,243,22))
 const line=3*sin(14*x)+3*sin(x*8.5)+2*sin(x*25)+2.4*cos(x*3.25)+1.5*sin(33*x)
 let c=steel(v)
 return add(lum(c,k),line*(.34+.32*cos(y*5))+(n()+n())*15+18*near(x,66,26))
}
function lacquer(x,u,w){
 const v=sin(asin(u)+w)
 const box=near(v,-.6+.05*sin(x/154),.06)*.19+near(v,-.648+.05*sin(x/154),.027)*.23+near(v,.75,.025)*.08
 const l=1+.032*cos(x/100)
 return add(mix(lum(enamel(v),l),[255,255,250],box), (n()+n())*5)
}
function black(x,u,w){
 return add(lum(metal(x,u,w),.17),3)
}
function knurl(x,u,w,r){
 // Two banks of opposing 45 degree diamond cuts.
 const d=asin(u)*r,spacing=5.6
 const a=(x+d)/spacing,b=(x-d)/spacing
 const a1=a-Math.floor(a)-.5,b1=b-Math.floor(b)-.5
 const toEdge=min(abs(a1),abs(b1))
 const side=abs(a1)<abs(b1)?Math.sign(a1):Math.sign(-b1)
 const rough=((n()+n())*.08)
 const inclination=toEdge>.335?0:side*.285*(.83+rough+near(toEdge,.16,.036)*.19)
 const col=metal(x,u,w+inclination+rough*.38)
 return lum(mix(col,[169,165,162],.32),.98-.53*near(toEdge,0,.056)-.1*near(toEdge,.27,.044)+.12*near(toEdge,.333,.021))
}
// Profile at a given station. A small front projection brings out the end faces.
function body(x){
 if(x<33)return null
 if(x<35)return [13.8+(x-33)*.82,metal,.64]
 if(x<45)return [15.5,metal,0,.91]
 if(x<48)return [15.5+(x-45)*.32,metal,.24]
 if(x<147)return [16.46+(x-48)*.355,metal,.2+.08*cos(x/34)]
 if(x<154)return [51.6+2*(1-((154-x)/7)**2),metal,(154-x)/16]
 if(x<163.5)return [53.6,metal,.04]
 if(x<165)return [53.6-(x-163.5),metal,-.8]
 if(x<167)return [52,black,0]
 if(x<170)return [52.3+(x-167)*.57,metal,.5]
 if(x<183)return [54,metal,0,1-.4*near(x,181,.5)]
 if(x<383)return [54,knurl,0]
 if(x<398)return [54,metal,0,1-.35*near(x,384.5,.6)]
 if(x<399)return [54-(x-398),metal,-.7]
 if(x<402)return [52.8,black,.2]
 if(x<405)return [53.4+(x-402)*.32,metal,.2]
 if(x<411)return [54.36,metal,0]
 if(x<413)return [54.36-(x-411)*.55,metal,-.5]
 if(x<415)return [53,black,.1]
 if(x<1251)return [53+1.8*clamp(min(x-415,1251-x)/3),lacquer,.55*(near(x,415,2)-near(x,1251,2)),1-.17*near(x,1250,5)-.1*near(x,416,4)]
 if(x<1253)return [53,black,.1]
 if(x<1256)return [53+1*(x-1253),metal,.5]
 if(x<1283)return [56,metal,.01]
 if(x<1286)return [56-1*(x-1283),metal,-.67]
 if(x<1288)return [53,black,0]
 if(x<1319)return [53+1.8*clamp(min(x-1288,1319-x)/4),lacquer,.62*(near(x,1288,3)-near(x,1319,3)),1-.17*near(x,1288,5)]
 if(x<1321)return [53,black,0]
 if(x<1323)return [53+(x-1321)*.6,metal,.52]
 if(x<1335)return [54.2,metal,0]
 if(x<1339)return [54.2-3*((x-1335)/4)**2,metal,-.25-(x-1335)*.35]
 if(x<1344)return [51.2-(x-1339)*.58,black,-.4]
 if(x<1347)return [48.3-(x-1344)*1.1,metal,-.85,.64]
 return null
}
function crown(x){
 if(x<1305)return null
 if(x<1395)return [30,metal,.04,.85+.12*cos((x-1370)/31)]
 if(x<1398)return [30+(x-1395)*1.75,metal,.7]
 if(x<1403)return [35.25,metal,0]
 if(x<1405)return [35.25-(x-1403)*.75,metal,-.45]
 if(x<1407)return [33.5,black,0]
 if(x<1431)return [34.7+min(0,-3*((max(x-1425,0)/6)**2)),lacquer,-.98*near(x,1431,4)]
 return null
}
function nib(x){
 if(x<0)return null
 if(x<5)return [sqrt(6.25-(x-2.5)**2),metal,.74*(2.5-x),.8]
 if(x<7)return [3.2+(x-5)*.55,metal,.5]
 if(x<11)return [4.3+(x-7)*.25,metal,.25]
 if(x<19)return [5.3+(x-11)*.156,metal,.15, .97-.27*near(x,13,.14)]
 if(x<21)return [6.55+(x-19)*1.16,metal,.5]
 if(x<66)return [8.87,metal,0,1-.4*near(x,24,.37)-.4*near(x,26,.37)]
 return null
}
function part(file,start,end,R,s,fn,cam){
 render(file,(end-start)*s,2*R*s,(i,j)=>{
    const y=(j+.5)/s-R,x=start+(i+.5)/s
    let p=x,spec
    for(let k=0;k<=3;k++){
      spec=fn(p)
      const r=spec?.[0]??(fn(p+4)?.[0]??0)
      p=x-cam*sqrt(max(0,r*r-y*y))
    }
    if(!spec)return
    let [r,m,w,a=1]=spec
    if(abs(y)>r)return
    const c=m(p,y/r,w,r)
    return [...lum(c,a),255*clamp(.5+(r-abs(y))*s),m===lacquer]
 },fn===body||fn===crown)
}
part('barrel',26,1354,60,5,body,.12)
part('knock',1300,1440,38,6,crown,-.21)
part('point',-1,65,10,12,nib,.04)
const size=768
const noise = Array.from({length:6},(_,i)=>({k:size>>i,v:Float32Array.from({length:(size>>i)**2},()=>n()+n())}))
function N(i,x,y){
 const {v,k}=noise[i]
 const xx=x/(1<<i),yy=y/(1<<i),u=Math.floor(xx),m=Math.floor(yy)
 function at(c,d){return v[(d%k)*k+(c%k)]}
 return lerp(lerp(at(u,m),at(u+1,m),xx-u),lerp(at(u,m+1),at(u+1,m+1),xx-u),yy-m)
}
render('paper',size,size,(x,y)=>{
 const v=128+[56,39,16,8,4,9].reduce((s,w,i)=>s+w*N(i,x,y),0)+12*(N(3,x,y)-N(3,x+1,y+2))
 return [v,v,v]
})
