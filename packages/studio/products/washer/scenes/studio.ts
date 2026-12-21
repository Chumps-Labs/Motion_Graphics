export const studio=`
// Seamless studio sweep, a warm strip of sun and pooled contact shadows.
vec3 cyclorama(vec2 s,vec2 p){
  vec2 uv=s/size;
  float l=.8-.15*uv.y-.13*uv.x;
  l+=.13*stepsoft(.57,.31,uv.x+.33*uv.y)+.21*bell((uv.x+.42*uv.y-.87)/.28);
  l-=.09*bell((uv.x+.43*uv.y-1.07)/.055);
  l+=.17*bell((uv.y-.9)/.21);
  vec3 c=vec3(1.,.971,.918)*l;
  if(slope.y>.001){
    float z=(426.-p.y)/slope.y;
    float x=p.x+slope.x*z;
    vec2 w=vec2(x,z-264.);
    float ao=box(w,vec2(290.,270.),38.);
    float dist=box(w-vec2(139.,124.),vec2(378.,322.),101.);
    c*=1.-.41*stepsoft(762.,-168.,dist);
    c*=1.-.44*bell(max(ao,0.)/103.);
    c*=1.-.75*bell(max(ao,0.)/23.);
    c*=1.-.12*bell(max(ao,0.)/280.);
    c*=1.-.14*stepsoft(353.,300.,abs(x))*bell((w.y+366.)/182.);
  }
  return c;
}
vec3 profile(vec3 c,vec2 p){
  if(abs(slope.x)>.001){
    float z=(sign(slope.x)*-300.-p.x)/slope.x;
    vec2 q=vec2(z,(p.y+slope.y*z));
    // solve for far side wall seen by camera, in millimetres
    z=(300.*sign(slope.x)-p.x)/slope.x;
    q=vec2(z,p.y+slope.y*z);
    if(z>=0.&&z<552.&&q.y>=-417.&&q.y<=414.){
      float l=.41+.17*bell((z-480.)/158.)+.05*bell((q.y-21.)/290.);
      l+=.09*bell((z-12.)/16.);
      float stamp=box(q-vec2(292.,57.),vec2(207.,302.),42.);
      float line=mod(stamp+18.,42.)-21.;
      l+=.065*sin(line*.15)*stepsoft(21.,-1.,stamp);
      l+=.065*bell((line-5.)/2.9)*stepsoft(21.,-1.,stamp);
      l-=.24*bell((q.y+402.)/2.5);
      l-=.26*bell((z-26.)/2.);
      l-=.05*bell((z-34.)/9.);
      l-=.16*stepsoft(390.,405.,q.y);
      l+=.17*bell((q.y+414.)/3.);
      c=enamel*l;
    }
  }
  if(slope.y>.001){
    float z=(-417.-p.y)/slope.y;
    float x=p.x+slope.x*z;
    if(z>0.&&z<552.&&abs(x)<300.){
      float l=.935-.19*stepsoft(0.,552.,z)-.14*(x/600.);
      l+=.094*bell((z-11.)/5.);
      l-=.21*bell((abs(x)-296.)/5.);
      l-=.11*bell((z-548.)/4.);
      c=enamel*l;
    }
  }
  vec2 foot=vec2(abs(p.x+slope.x*29.)-245.,p.y+slope.y*29.-415.);
  float shoe=box(foot,vec2(29.,11.),3.);
  c=mix(c,vec3(.063+.076*bell(foot.x/19.)),edge(shoe));
  return c;
}
vec3 control(vec3 c,vec2 p){
  float h=smoothstep(-282.,276.,p.x);
  float v=p.y+351.;
  float z=p.x-v*.34-light.z;
  float l=.705-.19*h+.21*bell((z+125.)/166.)+.062*bell((z-180.)/87.);
  l+=.088*bell((v+51.)/24.)-.069*bell((v-62.)/7.);
  l+=.013*grain(vec2(p.x*.16,p.y*12.));
  l+=.009*grain(p*7.);
  vec3 k=vec3(1.,.951,.878)*l;
  k+=sky*.038*bell((v-26.)/34.);
  k*=1.-.24*bell((abs(p.x)-299.)/2.);
  k+=pearl*.21*bell((v+64.)/1.36);
  k-=.17*bell((abs(v)-66.)/1.02);
  k-=.31*bell((p.x+153.)/.94);
  k+=.15*bell((p.x+155.)/1.05);
  k-=.27*bell((p.x+151.)/1.5)*stepsoft(45.,63.,v);
  // The detergent drawer has a sculpted pull at the base.
  float handle=box(p-vec2(-226.,-296.5),vec2(63.,8.2),6.);
  k=mix(k,vec3(.066,.058,.049)+.18*stepsoft(50.,66.,v),edge(handle));
  k+=.11*bell((handle-1.3)/1.26);
  // Smoked timer glass and flush mechanical start control.
  float panel=box(p-vec2(129.,-351.),vec2(88.,38.),7.);
  vec3 glass=vec3(.041,.043,.046)+.046*stepsoft(31.,-43.,v)+.075*bell((z-80.)/91.);
  glass+=.026*stepsoft(150.,145.,z);
  glass+=.033*bell((z-187.)/37.);
  k=mix(k,vec3(.033),edge(panel-.64));
  k=mix(k,glass,edge(panel+.38));
  k+=.12*bell((panel-.71)/.39);
  k+=.16*bell((panel+.6)/.37)*stepsoft(0.,-36.,v);
  k+=.054*tungsten*live*bell((p.x-90.)/41.)*bell(v/17.);
  if(abs(p.x-256.)<36.)k=startKey(k,p-vec2(256.,-351.));
  if(abs(p.x+46.)<84.)k=dial(k,p-vec2(-46.,-351.));
  return mix(c,k,edge(abs(v)-66.));
}
vec3 machine(vec2 p){
  float v=.79-.103*(p.x/300.)-.053*p.y/334.;
  float z=p.x-.29*p.y-light.z;
  v+=.105*bell((z+110.)/197.)-.11*bell((z-241.)/154.);
  v+=.05*bell((z-202.)/36.);
  v*=1.-.09*stepsoft(305.,405.,p.y);
  v-=.12*bell((abs(p.x)-300.)/3.);
  v+=.08*bell((abs(p.x)-295.)/3.);
  v-=.061*bell((p.y+292.)/24.);
  v-=.42*bell((p.y+285.)/1.72);
  v+=.16*bell((p.y+281.)/1.8);
  v-=.46*bell((p.y-402.)/1.88);
  v-=.31*stepsoft(400.,412.,p.y);
  vec3 c=enamel*v+max(pearl-enamel,vec3(0.))*.16*bell((z+110.)/110.);
  float hatch=box(p-vec2(213.,330.),vec2(56.,44.),10.);
  c-=.30*bell(hatch/1.29);
  c+=.13*bell((hatch-2.)/1.62);
  c-=.11*bell((hatch+1.8)/1.2);
  if(p.y<-283.)c=control(c,p);
  if(p.y>-279.)c=door(c,p-vec2(0.,11.));
  return c;
}
void main(){
  vec2 s=vec2(at().x,1.-at().y)*size;
  vec2 p=projected(s);
  px=1./mm;
  vec3 c=vec3(0.);
  float d=box(p-vec2(0.,-1.5),vec2(300.,415.5),5.);
  if(d>-px)c=profile(cyclorama(s,p),p);
  if(d<px)c=mix(c,machine(p),edge(d));
  vec2 film=s/size-.5;
  c*=1.-(.13+.26*stepsoft(1.,14.,mm))*dot(film,film);
  c+=grain(s)*.013;
  o=vec4(c,1.);
}
`
