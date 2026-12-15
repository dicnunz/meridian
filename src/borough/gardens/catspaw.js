// Cat's paws, the small patches of rippled water beneath a gust.
// Each stern leaves a curved trail through the last second and a half
// of actual sailing. The only render target is the shared lake mirror.
import { streetProjection } from '../bitumen.js'
import { lux } from '../gleam.js'
import { racingUniforms } from './rig.js'
const vary = `
centroid varying vec3 localPool,waterWorld;
`
export const wetFace =
  streetProjection +
  vary +
  `
attribute vec4 siting;
void main(){
   localPool=position;
   waterWorld=position+siting.xyz;
   streetscape((modelMatrix[3].xyz-eye)+waterWorld);
}
`
export const wetLight =
  vary +
  lux +
  racingUniforms +
  `
uniform vec4 clubWake[16];
uniform sampler2D mirrorMap;
uniform vec2 pixels;
// Splayed wake, pale foam on the wave fronts and an alternating
// transverse train. Return height gradient and foam coverage.
vec3 wakeOf(int i,vec2 p,float t,float ripple){
   vec4 pose=clubFleet[2*i];
   vec2 v=p-pose.xy;
   if(dot(v,v)>98.0)return vec3(0.);
   vec2 steer=vec2(sin(pose.z),-cos(pose.z));
   vec2 prev=pose.xy+.811*steer;
   vec2 closest=prev;
   vec2 drift=steer;
   float dist=200.,age=.0;
   for(int j=0;j<4;j++){
     vec4 path=clubWake[i*4+j];
     vec2 a=path.xy-prev;
     float f=clamp(dot(a,p-prev)/max(.00001,dot(a,a)),.0,1.);
     vec2 q=prev+a*f;
     vec2 offset=q-p;
     float h=dot(offset,offset);
     if(h<dist){
       closest=q;drift=path.zw;age=(float(j)+f)*.25;dist=h;
     }
     prev=path.xy;
   }
   vec2 line=p-closest;
   float span=length(line);
   float taper=1.-smoothstep(.18,1.,age);
   float speed=clamp(.258*clubFleet[2*i+1].y,0.,1.);
   float behind=clamp(age*8.,0.,1.);
   float wave=span-.097-age*(1.297+.871*speed);
   float phase=cos(26.*wave-4.*ripple-t*1.433);
   float trail=(1.-smoothstep(.013,.566,abs(wave)))*taper;
   float crest=(1.-smoothstep(.0,.161,abs(wave)))*(.47+.53*phase);
   float churn=(1.-smoothstep(.141,.421,span))*(1.-smoothstep(.19,.584,age));
   float foam=(.74*crest*taper+.46*churn)*behind;
   float q=sin(78.*age-t*4.17+2.*ripple);
   vec2 normal=line/max(.1,span)*trail*phase+drift*q*taper*(1.-smoothstep(.2,.898,span));
   return vec3(normal*.066,foam)*speed;
}
vec2 rainRing(vec2 p,float t){
  vec2 grid=p*1.815;
  float seed=hash(floor(grid));
  float cycle=t*2.7+seed*9.3;
  vec2 point=fract(grid)-.5+.19*(vec2(seed,fract(seed*3.743))-.5);
  float l=length(point);
  float phase=fract(cycle);
  float d=l-.398*phase;
  float h=(1.-smoothstep(.031,.167,abs(d)))*sin(93.*d)*(1.-phase);
  return h*point/max(.016,l);
}
void main(){
  if(mirroring)discard;
  vec2 p=localPool.xz;
  float d=length(vPos);
  vec3 ray=vPos/d;
  float t=clock;
  float r=noise(.737*p+vec2(.667,.252)*t);
  float gust=noise(p*vec2(.282,.677)+vec2(-.411,.678)*t);
  float fleck=noise(12.177*p+1.62*t);
  float chop=1.-smoothstep(9.,54.,d);
  // Two nearly perpendicular systems of capillary ripples.
  vec2 f=vec2(sin(dot(p,vec2(8.331,1.968))-4.967*t+3.977*r),cos(dot(p,vec2(3.462,10.177))+3.882*t+5.21*gust));
  f+=.571*vec2(cos(24.931*p.y+7.42*t+3.*r+4.*fleck),sin(27.947*p.x-8.812*t+3.*gust+r));
  f+=.336*vec2(sin(p.x*42.317-9.382*t+7.*r),cos(p.y*38.741+8.743*t-5.617*r))*chop;
  vec2 slope=f*(.014+.019*gust+.008*storm);
  if(storm>.037&&d<49.)slope+=.178*storm*rainRing(p,t);
  float night=1.-smoothstep(.07,.741,day);
  float glint=.0,assist=.0;
  float under=.0,scum=.0;
  vec3 wake=vec3(0.);
  if(d<76.){
    for(int i=0;i<4;i++){
      vec4 pose=clubFleet[i*2];
      vec2 delta=p-pose.xy;
      if(dot(delta,delta)<3.){
         float a=pose.z;
         vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*delta;
         under=max(under,1.-smoothstep(.784,1.521,length(q*vec2(3.793,1.091))));
      }
      wake+=wakeOf(i,p,t,fleck);
    }
    for(int i=0;i<9;i++){
      vec4 mark=courseBuoys[i];
      if(mark.w<-.5)break;
      vec2 delta=p-mark.xy;
      float l2=dot(delta,delta);
      if(l2>28.)continue;
      float r=sqrt(l2);
      float s=sin(25.733*r-8.017*t+float(i));
      float height=1.-smoothstep(.221,1.534,r);
      slope+=.063*s*delta/max(.01,r)*height;
      under=max(under,1.-smoothstep(.258,.493,r));
      glint+=1./(1.+l2*5.76);
      if(mark.z>.5){
         float target=1.-smoothstep(.031,.086,abs(r-.953-.067*sin(t*4.)));
         assist=max(assist,(.066+.189*night)*target+.071/(.21+l2));
      }
    }
  }
  slope+=wake.xy;
  vec3 N=normalize(vec3(slope.x,1.,slope.y));
  vec3 reflected=reflect(ray,N);
  float f0=pow(1.-clamp(-dot(N,ray),.0,1.),3.619);
  float rough=.491+.508*f0;
  vec2 floorP=p+.509*ray.xz-1.21*slope;
  vec2 wall=max(abs(p)-vec2(5.663,30.732),.0);
  float dist=6.291-length(wall);
  // The tile mosaic and refracted finish stripe can be seen from
  // above the basin. Surface caustics intersect at oblique angles.
  vec2 q=floorP*6.52;
  float joint=max(abs(fract(q.x)-.5),abs(fract(q.y)-.5));
  float tile=hash(floor(q));
  float line=smoothstep(.426,.497,joint);
  vec2 a=floorP;
  float caustic=sin(dot(a,vec2(7.42,4.14))+1.48*t+3.*r);
  caustic+=cos(dot(a,vec2(-6.14,7.97))-t*1.159+2.2*gust);
  float net=.32*pow(max(.0,1.-abs(caustic)),5.);
  float margin=abs(dist-.973);
  float trace=1.-smoothstep(.034,.151,margin);
  float checker=(1.-smoothstep(.241,.316,abs(a.y-26.62)))*(1.-smoothstep(8.21,8.314,abs(a.x)));
  float stripe=mod(floor(a.x*3.41)+step(26.62,a.y),2.);
  vec3 floorTile=mix(vec3(.024,.216,.223),vec3(.074,.354,.295),tile);
  floorTile=mix(floorTile,vec3(.781,.713,.534),trace);
  floorTile=mix(floorTile,mix(vec3(.06,.097,.116),vec3(.916,.837,.642),stripe),checker);
  floorTile=mix(floorTile,vec3(.041,.285,.291),.63*(1.-chop));
  floorTile*=(.924+net+.131*r-.168*line*chop)*(.512+.488*smoothstep(.051,.723,dist));
  float shade=streetShade(waterWorld,vec3(0.,1.,0.),d);
  vec3 pool=lit(floorTile)*(.214+.786*shade)+night*(.221*floorTile+vec3(.14,.531,.574)*exp(-2.8*dist)*.681);
  pool+=vec3(.944,.416,.033)*(glint*.227+assist)*(.451+.988*night);
  pool*=1.-.833*under;
  vec3 sky=air(reflected);
  vec3 img=sky;
  if(pondMirror>.01){
    vec2 st=gl_FragCoord.xy/pixels;
    st.y=1.-st.y;
    vec3 drift=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
    st+=vec2(-.123*drift.x,.336*dot(slope,ray.xz)+.152*drift.y);
    vec2 border=min(st,1.-st);
    float bounds=smoothstep(.0,.034,min(border.x,border.y));
    vec3 reflection=texture2D(mirrorMap,clamp(st,.001,.999)).rgb;
    img=mix(sky,reflection,bounds);
  }else rough*=.673;
  vec3 c=mix(pool,img*vec3(.864,.929,.943),rough*(.591+.342*f0));
  float foam=wake.z*(.39+1.33*fleck);
  vec3 crest=mix(vec3(.332,.728,.811),vec3(1.,.996,.947),day);
  c=mix(c,crest,.79*clamp(foam,.0,1.));
  c+=vec3(1.,.926,.791)*pow(max(.0,dot(sun,reflected)),382.)*day*shade*(.743+fleck*3.572);
  finish(atmos(c,vPos),1.);
}
`
