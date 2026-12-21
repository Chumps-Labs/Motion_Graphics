// Projection in mm. The film back is perpendicular to an orthographic long lens.
// A positive z runs from the face of the appliance towards its back.
export const optics = `
uniform vec2 origin, slope;
uniform vec4 lens;
uniform vec3 light, enamel;
uniform float mm, angle, turn, push, live, lit, blink;
const float TAU=6.283185307, PI=3.14159265;
const vec3 tungsten=vec3(1.,.82,.56);
const vec3 sky=vec3(.77,.90,1.);
const vec3 pearl=vec3(1.,.977,.932);
float px;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float stepsoft(float a,float b,float v){float m=sat((v-a)/(b-a));return m*m*(3.-2.*m);}
float edge(float d){return 1.-smoothstep(-px*.62,px*.62,d);}
float bell(float d){return exp(-d*d);}
float stripe(float d,float w){return edge(abs(d)-w);}
float hash21(vec2 v){
  vec3 p=fract(v.xyx*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float grain(vec2 p){return hash21(floor(p))-.5;}
float box(vec2 p,vec2 b,float r){
  vec2 q=abs(p)-(b-r);
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
vec2 rot(vec2 p,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
vec2 projected(vec2 s){float x=(s.x-origin.x)/lens.x/mm;return vec2(x,((s.y-origin.y)/mm+x*lens.y*lens.w)/lens.z);}
// Bright and negative cards reflected around a polished radius.
vec3 chrome(float a,float z){
  float h=a+light.x+.13*z;
  float k=.49-.29*cos(h*2.+.5)-.07*sin(h*5.-1.)+.13*sin(h*7.+2.);
  vec3 c=vec3(.96,.934,.88)*k;
  c+=pearl*(.48*bell(10.*(sin(h-1.23)))+.36*bell(26.*sin(h+.64)));
  c+=sky*.75*bell(26.*sin(h+1.13));
  c+=tungsten*.33*bell(12.*sin(h+1.75));
  c*=1.-.64*bell(8.*sin(h+1.47));
  return max(c,vec3(.036));
}
vec3 satin(vec2 p,float a){
  float h=a-light.x;
  float s=.49+.27*cos(2.*h-.54)+.09*sin(4.*h-1.2);
  s+=.33*bell(2.9*sin(h-.26))+.13*bell(5.*sin(h+1.23));
  return pearl*s+sky*.12*bell(2.3*sin(h+1.6));
}
float brush(vec2 p){
  float r=length(p);
  return (.036*grain(vec2(r*15.,0.))+.03*grain(p*9.))*(1.-stepsoft(.05,.36,px));
}
float barrel(vec2 p,float r) {
  float b=dot(p,slope),a=dot(slope,slope)+.000001;
  float d=b*b-a*(dot(p,p)-r*r);
  if(d<0.)return 1000.;
  return (-b-sqrt(d))/a;
}
// Side walls catch the light at their true cylindrical intersection.
// Each flute rolls with the shaft. Distinct microrings turn on the face.
vec3 dial(vec3 c,vec2 p) {
  float r=length(p),a=atan(p.y,p.x);
  float radius=33.6,depth=17.4;
  vec2 q=p-slope*depth;
  float rr=length(q),aa=atan(q.y,q.x);
  c*=1.-.38*bell(length((p-vec2(3.,10.))*vec2(.90,.86))/36.);
  c*=1.-.46*bell(max(0.,length(p-vec2(1.3,4.))-34.)/4.2);
  c*=1.-.61*bell(max(0.,r-34.)/1.8);
  c=mix(c,chrome(a,.8)*.8,edge(r-35.5));
  c=mix(c,vec3(.032,.029,.027),edge(r-34.86));
  float d=barrel(p,radius);
  if(d>=-depth && d<=-.72){
    vec2 u=p+slope*d;
    float phi=atan(u.y,u.x);
    vec3 m=chrome(phi,-.6);
    float glint=.41+.54*bell(4.2*sin(phi+.66+light.x))+.35*bell(3.9*sin(phi-.25+light.x));
    vec3 wall=m*.42+pearl*glint*.40;
    float facet=fract((phi-angle)*136./TAU);
    float ramp=stepsoft(.04,.29,facet)*stepsoft(.93,.64,facet);
    float h=bell((facet-.22)*10.);
    float fa=1.-stepsoft(.2,.82,px/(.17+abs(dot(slope,u/radius))));
    vec3 flute=wall*(.36+.94*ramp)+pearl*(.44*h);
    wall=mix(wall,flute,fa*stepsoft(-2.6,-3.,d)*stepsoft(-16.55,-16.22,d));
    wall=mix(wall,m,stepsoft(-16.37,-16.66,d));
    wall*=stepsoft(0.,-6.,d)*.65+.35;
    wall+=.16*bell((d+16.62)/.1);
    c=wall;
  }
  if(rr<radius+px){
    vec3 rim=chrome(aa,2.);
    vec3 face=satin(q,aa)+brush(q);
    float rings=sin(rr*88.)*.012+sin(rr*30.)*.012;
    face+=rings*(1.-stepsoft(.045,.14,px));
    face=mix(face,face*.56,stepsoft(31.24,31.62,rr));
    face=mix(face,vec3(.098,.088,.069),edge(31.61-rr));
    face=mix(face,rim,edge(31.94-rr));
    face=mix(face,chrome(aa,6.),edge(33.1-rr));
    face+=.33*stripe(rr-32.03,.055);
    face+=.28*stripe(rr-33.07,.052);
    vec2 n=rot(q,-angle);
    float slot=box(n+vec2(0.,25.9),vec2(1.03,5.35),.85);
    face=mix(face,vec3(.057,.046,.035),edge(slot-.31));
    face=mix(face,tungsten*vec3(1.,.79,.42),edge(slot));
    face=mix(face,vec3(1.17,1.05,.78),edge(slot+.32));
    face+=tungsten*.16*bell(max(0.,slot)/1.8);
    c=mix(c,face,edge(rr-radius));
  }
  return c;
}
vec3 startKey(vec3 c,vec2 p){
  float r=length(p),a=atan(p.y,p.x);
  float depth=4.1-push*3.6;
  vec2 q=p-slope*depth;
  float rr=length(q),aa=atan(q.y,q.x);
  c*=1.-.65*bell(max(0.,length(p-vec2(.2,2.))-19.)/1.56)*(1.-push*.66);
  c=mix(c,chrome(a,2.)*.58,edge(r-20.75));
  c=mix(c,vec3(.014),edge(r-20.4));
  c=mix(c,chrome(a,0.)*.38+.018,edge(r-19.6));
  float d=barrel(p,18.89);
  if(d>=-depth && d<0.) c=chrome(a,1.)*.6*stepsoft(.15,-2.2,d);
  vec3 f=satin(q,aa)*.91+brush(q);
  f=mix(f,chrome(aa,1.),edge(18.13-rr));
  f+=.32*stripe(rr-18.34,.058);
  f*=1.-.21*push;
  float tri=max(abs(q.y)-3.21+.65*q.x,-q.x-3.9);
  float icon=min(tri,box(vec2(abs(q.x-6.45)-1.69,q.y),vec2(.84,5.64),.17));
  // Triangle and two pause bars on the physical switch.
  icon=min(max(abs(q.y)-.70+.63*q.x,-q.x-7.33),box(vec2(abs(q.x-6.45)-1.69,q.y),vec2(.84,5.64),.14));
  f=mix(f,mix(vec3(.094),vec3(1.14,1.03,.77),live),edge(icon));
  f+=.12*tungsten*live*bell(max(0.,icon)/1.5);
  c=mix(c,f,edge(rr-18.89));
  c+=live*tungsten*(.72*stripe(r-20.08,.34)+.23*bell((r-20.08)/1.56));
  return c;
}
`
