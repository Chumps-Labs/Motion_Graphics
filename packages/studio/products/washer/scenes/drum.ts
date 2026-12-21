export const drum=`
// Pressed stainless back plate with three lobes, rolled seams and vents.
vec3 basket(vec2 p){
  vec2 u=rot(p,-turn);
  float phase=atan(u.y,u.x), a=atan(p.y,p.x);
  float r=length(u);
  float lobe=r*(1.+.155*cos(phase*3.+.3*sin(phase*3.)));
  float ridges=sin(lobe*.14);
  vec3 m=satin(p,a)*.33+chrome(a+turn*.1,.3)*.11;
  m+=.15*bell((lobe-98.)/10.)-.17*bell((lobe-84.)/10.);
  m+=.064*ridges+.041*cos(3.*phase);
  m+=.08*bell((lobe-75.)/2.)-.09*bell((lobe-68.)/4.);
  m+=.24*bell((r-124.)/3.)-.13*bell((r-130.)/6.);
  m+=.16*bell((r-21.)/4.)-.13*bell((r-16.)/5.);
  m+=.12*bell((r-44.)/3.)-.06*bell((r-41.)/3.);
  m*=.77+.23*bell((r-80.)/62.);
  m+=.15*bell((cos(a*2.-light.y)+.24)/.27);
  vec2 cell=u/vec2(7.4,6.5);
  cell.x+=.5*mod(floor(cell.y),2.);
  vec2 g=fract(cell)-.5;
  float hole=length(g)*7.;
  float region=stepsoft(31.,48.,r)*stepsoft(125.,112.,r);
  m+=region*(.105*bell((hole-1.81)/.86)*g.y*4.-.12*bell((hole-1.66)/.8));
  m=mix(m,vec3(.032,.04,.054),region*edge(hole-1.28));
  return max(m,vec3(.02));
}
// Punched stainless cylinder behind the rubber lip. View through the curved door.
vec3 cavity(vec2 q,float r,float a) {
  vec2 p=(q+slope*70.)*(1.-.035*sq(r/175.));
  vec2 u=rot(p,-turn);
  vec3 c=basket(p*.89+slope*38.);
  float radius=length(p), phi=atan(u.y,u.x);
  float k=atan(p.y,p.x);
  float height=radius-105.;
  float z=132.*log(max(radius/104.,.11));
  vec2 cell=vec2(phi*130./TAU,z/5.45);
  cell.x+=.5*mod(floor(cell.y),2.);
  vec2 g=fract(cell)-.5;
  float hole=length(g)*6.8;
  float facet=sin(cell.y*PI)*sin(cell.x*TAU);
  vec3 s=chrome(k,.0)*.66+.12;
  s+=pearl*(.13*sin(k*3.-.4)+.085*facet+.12*bell(sin(k+.3)*5.));
  s+=.19*bell((hole-2.06)/.39)*g.y*4.-.17*bell((hole-1.4)/.7);
  s=mix(s,vec3(.025,.025,.032),edge(hole-1.22));
  s+=.18*bell((radius-117.)/1.8)-.24*bell((radius-112.)/3.);
  s*=.52+.48*stepsoft(104.,126.,radius);
  s*=.28+.7*stepsoft(200.,151.,radius);
  c=mix(c,s,stepsoft(101.,110.,radius));
  // Three drum lifters, with rolled edges and rows of drain holes.
  float a3=mod(phi+PI/3.,TAU/3.)-PI/3.;
  vec2 q3=radius*vec2(cos(a3),sin(a3));
  float w=17.+.08*(q3.x-115.);
  float board=box(q3-vec2(147.,0.),vec2(52.,w),11.);
  c*=1.-.82*bell(max(0.,board)/11.);
  vec3 b=sky*(.19+.1*q3.y/w+.24*bell((q3.y-w*.44)/4.)+.08*bell((q3.y+5.)/7.));
  b+=.19*bell((board+3.)/1.25)-.13*bell((board+.8)/1.);
  float dh=length(vec2(mod(q3.x,8.)-4.,abs(q3.y)-4.));
  b=mix(b,vec3(.059),edge(dh-1.3)*stepsoft(105.,112.,q3.x));
  b*=.63+.32*cos(k+2.);
  b*=stepsoft(213.,148.,radius);
  c=mix(c,b,edge(board));
  c*=.33+.67*stepsoft(177.,121.,length(q+vec2(-5.,5.)));
  c=mix(c,sky*(.06+.06*bell((r-155.)/4.)+.026*sin(a*2.)),stepsoft(160.,167.,r));
  c+=sky*(.045*bell((r-168.)/2.)+.1*bell((r-173.)/1.));
  c*=vec3(.73,.81,.87)*(.77+.23*lit);
  return c;
}
vec3 glaze(vec2 q,float r,float a){
  vec2 n=q/212.;
  vec2 uv=n*(.8+.62*dot(n,n))+.38*slope+vec2(light.y,.06);
  float z=uv.x-.42*uv.y;
  vec3 window=sky*(.12*stepsoft(.42,-.89,uv.y)+.041);
  window+=pearl*(.19*stepsoft(-.53,-.56,z)*stepsoft(.07,-.76,uv.y)*stepsoft(-1.,-.84,z));
  window+=pearl*.084*bell((z+.51)/.065)*stepsoft(.3,-.64,uv.y);
  window+=sky*.24*bell((z-.81)/.04)*stepsoft(-.35,.55,uv.y);
  window+=tungsten*.08*bell((z-.89)/.1)*stepsoft(-.35,.55,uv.y);
  window+=pearl*.083*bell((z-.42)/.23)*stepsoft(.1,.83,uv.y);
  window+=sky*.10*bell((uv.y-.76-.07*uv.x)/.24);
  float edgeLight=bell(3.*sin(a+.75+light.x));
  window+=pearl*edgeLight*(.21*bell((r-184.)/2.2)+.16*bell((r-178.)/6.));
  window+=sky*(.18*bell((r-193.)/1.)+.07*bell((r-199.)/7.))*bell(2.3*sin(a-1.3));
  return window;
}
vec3 door(vec3 c,vec2 p){
  float dep=35.,rad=238.;
  vec2 q=p-slope*dep;
  float r=length(p),a=atan(p.y,p.x);
  float rr=length(q),aa=atan(q.y,q.x);
  c*=1.-.41*bell(max(0.,length(p-vec2(8.,21.))-231.)/25.);
  c*=1.-.57*bell(max(0.,length(p-vec2(2.,6.))-236.)/10.);
  c*=1.-.37*bell(max(0.,r-239.)/3.);
  c+=pearl*.145*bell((r-246.)/3.)*(-sin(a+.65));
  c=mix(c,chrome(a,1.)*.45,edge(r-240.));
  c=mix(c,vec3(.021),edge(r-237.));
  float d=barrel(p,rad);
  if(d>=-dep&&d<-.92){
    vec2 u=p+slope*d;
    float phi=atan(u.y,u.x);
    c=vec3(.055,.052,.049)+chrome(phi,2.)*.35;
    c*=.25+.75*stepsoft(-.6,-12.,d);
    c+=.13*bell((d+27.)/2.1)-.06*bell((d+26.)/.9);
    c=mix(c,chrome(phi,1.)*.86,stepsoft(-27.,-30.,d));
  }
  if(rr<rad+px){
    vec3 m=chrome(aa,.8)*.88;
    m+=.28*bell((rr-235.)/1.)-.24*bell((rr-229.)/1.1);
    m=mix(m,satin(q,aa+.13)*.82,stepsoft(234.,232.,rr));
    m=mix(m,chrome(aa,-.6)*.7,stepsoft(229.7,228.9,rr));
    m+=.2*bell((rr-229.6)/.79);
    vec3 ring=vec3(.014,.015,.019)+chrome(aa,-.6)*.047;
    ring+=.072*bell((rr-223.)/2.)+.032*bell((rr-213.)/9.);
    ring+=.17*bell((rr-189.)/2.)*bell(2.*sin(aa+.2));
    // Slightly tinted optics. The interior is behind the bezel, the highlights in front.
    if(rr<181.)ring=mix(ring,cavity(q,rr,aa),stepsoft(180.,174.,rr));
    ring+=glaze(q,rr,aa);
    ring+=chrome(aa,1.7)*(.48*bell((rr-224.)/1.7)+.23*bell((rr-226.)/.9));
    m=mix(m,ring,edge(rr-227.));
    c=mix(c,m,edge(rr-rad));
  }
  return c;
}
`
