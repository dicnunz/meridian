import { patch } from '../../craft.js'
import { hash } from '../../land.js'
import { jetCount } from './fountain.js'
import { tau } from '../../bell/iron.js'
import { streetProjection } from '../bitumen.js'
import { lux } from '../gleam.js'
import { silvering } from '../looking.js'
const { sin, cos, sqrt, PI } = Math

function stream(b, i, step, phi, radius, start, finish, h, peak, down, w, k) {
  const at = (t, alpha) => {
    const a = phi + down * t
    const v = start + (finish - start) * t
    const s = sin(a),
      c = cos(a)
    const r = w * (1 - 0.583 * t + 0.223 * t * t)
    const x = sin(alpha) * r,
      z = cos(alpha) * r
    return [
      [s * (v + z) + c * x, h + (radius - h) * t + 4 * peak * t * (1 - t), c * (v + z) - s * x],
      [s * cos(alpha) + c * sin(alpha), 0.037, c * cos(alpha) - s * sin(alpha)],
      alpha / tau,
      t,
    ]
  }
  patch(
    b,
    k === 2 ? 7 : k === 1 ? 5 : 3,
    k === 2 ? 19 : k ? 12 : 7,
    (s, t) => at(t, s * tau),
    0xffffff,
    i + step,
  )
}
function pool(b, r, y, n, kind) {
  const pt = (i) => [sin((i * tau) / n) * r, y, cos((i * tau) / n) * r]
  for (let i = 0; i < n; i++) b.quad([0, y, 0], pt(i), pt(i + 1), [0, y, 0], 0xffffff, kind)
}
// Spray is represented in source space. The vertex stage advances
// individual droplets along ballistic paths at the foot of each arc.
function mist(b, r, y, n, a, k) {
  for (let j = 0; j < n; j++) {
    const col = Math.floor(hash(j, 63 + a * 73) * 16777216)
    const x = r * sin(a),
      z = r * cos(a)
    const p = [x, y, z]
    b.quad(p, p, p, p, col, k, 1, 1)
  }
}
export function runningWater(b, k) {
  pool(b, 5.5, 0.571, k === 2 ? 128 : k ? 72 : 32, 0)
  pool(b, 2.056, 2.151, k ? 72 : 32, 1)
  pool(b, 1.142, 3.753, k ? 72 : 32, 2)
  for (let i = 0; i < jetCount; i++) {
    const a = ((i + 0.5) * tau) / jetCount
    stream(b, i, 10, a, 0.538, 4.735, 3.142, 0.778, 1.105, 0.307, 0.0487, k)
    if (k === 2) stream(b, i, 30, a, 0.548, 4.735, 3.136, 0.778, 1.073, 0.298, 0.012, k)
    if (k) mist(b, 3.142, 0.573, k === 2 ? 31 : 7, a + 0.307, 80)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    stream(b, i, 50, a, 0.534, 2.286, 2.846, 2.192, 0.493, 0, 0.093, k)
    stream(b, i, 65, a, 2.126, 1.264, 1.681, 3.795, 0.482, 0, 0.071, k)
    if (k) {
      mist(b, 2.846, 0.571, k === 2 ? 29 : 7, a, 81)
      mist(b, 1.681, 2.152, k === 2 ? 12 : 4, a, 82)
    }
  }
}
const vary = `
centroid varying vec3 shore,liquid,perp;
centroid varying vec2 wave;
flat varying float part;
flat varying vec2 spoutKey;
`
export const waterCourse =
  streetProjection +
  vary +
  `
attribute vec4 siting,stretch,detail,tint;
attribute vec3 roundNormal;
void main(){
  vec3 w=position;
  part=tint.w;
  spoutKey=detail.xy;
  wave=uv;
  perp=roundNormal;
  float now=clock+detail.x;
  if(part>=10.&&part<80.){
     float t=uv.y;
     float g=4.*t*(1.-t);
     float i=part>=65.?part-65.:part>=50.?part-50.:part>=30.?part-30.:part-10.;
     float water=sin(1.131*now+i*1.1781)+.46*sin(i*.7854-now*2.393);
     float texture1=cos(t*34.31-now*20.67+i*71.23);
     float texture2=sin(t*74.131-now*41.728-i*14.71);
     float f=texture1+.67*texture2;
     if(part<50.){
       float plume=.21+.371*water+.181*cos(now*.507+i*3.14159);
       if(part>=30.)plume+=.015*f-.036;
       w.y+=g*(plume+.009*f);
       w.xz+=vec2(sin(t*58.291+now*11.23),cos(t*34.-now*16.73))*t*(.008+g*.013);
     }else{
       w.y+=g*(.017*water+.018*f);
       w.xz+=.014*vec2(cos(now*15.+t*51.12+i*.56),f)*(.339+t);
     }
     w.xz+=roundNormal.xz*(.005+.006*t)*f;
     w.x+=g*(.022+.196*storm)*sin(1.441*now);
  }else if(part>=80.){
     float t=fract(tint.x+now*(1.87+.859*tint.y));
     vec2 dir=vec2(sin(tint.y*6.283),cos(tint.y*6.283));
     float speed=.131+.338*tint.z;
     w.xz+=dir*t*speed;
     w.y+=4.*t*(1.-t)*(.048+.29*tint.y*tint.z);
     vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
     vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
     w+=((uv.x-.5)*right+(uv.y-.5)*up*1.291)*(.012+.033*tint.y);
     wave=uv-.5;
  }
  liquid=w;
  shore=w*stretch.xyz+siting.xyz;
  streetscape(modelMatrix[3].xyz-eye+shore);
}
`
export const waterLight =
  vary +
  lux +
  silvering +
  `
float bubbles(vec2 p,float r,float theta,float count,float offset){
   float sector=6.28318531/count;
   float a=mod(theta-offset+sector*.5,sector)-sector*.5;
   float d=length(vec2(sin(a),cos(a))*length(p)-vec2(0.,r));
   float cap=clamp(1.-d*1.927,.0,1.);
   float ring=.5+.5*cos(49.34*d-clock*11.714-2.55*sin(theta*17.));
   return cap*cap*(.32+ring*.68);
}
float flicker(vec2 p,float t){
   vec2 q=p*vec2(1.937,2.094);
   float u=sin(3.*q.x+1.38*q.y-t)+cos(q.y*4.329+q.x*.38+.741*t);
   float v=cos(u*2.16+2.29*q.y+sin(q.x*3.212+t));
   return pow(.5+.5*v,6.);
}
vec3 basinView(vec3 I,float d,float shadow,float night) {
   vec2 p=liquid.xz;
   float theta=atan(p.x,p.y);
   float radius=length(p);
   bool lower=part<.5;
   float rim=lower?5.29:part<1.5?1.921:1.093;
   float t=clock+spoutKey.x;
   float foam=.0;
   if(lower){
     foam=bubbles(p,3.142,theta,16.,.50335)+bubbles(p,2.846,theta,12.,.0);
   }else if(part<1.5)foam=bubbles(p,1.681,theta,12.,0.);
   float nearRim=smoothstep(rim-.316,rim+.017,radius);
   float r=noise(p*3.612+t*.324);
   vec2 ripple=vec2(sin(13.162*radius-5.321*t+2.41*r),cos(8.34*p.y+3.26*t-3.83*r));
   ripple+=.426*vec2(sin(44.13*p.y-3.271*t+r*4.),cos(26.98*p.x+2.833*t));
   vec2 tangent=ripple*(.021+.016*storm+.15*foam);
   vec3 N=normalize(vec3(tangent.x,1.,tangent.y));
   vec3 reflected=reflect(I,N);
   float fresnel=pow(1.-clamp(-dot(I,N),.0,1.),3.);
   vec2 bed=p+(I.xz-tangent*3.41)*.32;
   float w=length(bed);
   float angle=atan(bed.x,bed.y);
   float band=cos(angle*12.);
   float spoke=cos(angle*24.);
   float line=abs(w-3.929-.478*band);
   float star=abs(w-2.121-.247*spoke);
   float aa=max(.008,.57*fwidth(w));
   vec2 st=mat2(.707,-.707,.707,.707)*bed*18.24;
   float seed=hash(floor(st));
   float mortar=smoothstep(.391,.49,max(abs(fract(st.x)-.5),abs(fract(st.y)-.5)));
   vec3 c=mix(vec3(.067,.292,.302),vec3(.152,.514,.457),.136+.864*seed);
   float trace=min(min(line,star),abs(w-4.717));
   if(lower){
     c=mix(c,vec3(.071,.144,.153),1.-smoothstep(.11-aa,.11+aa,trace));
     c=mix(c,vec3(.719,.582,.306),1.-smoothstep(.047-aa,.047+aa,trace));
   }
   c*=.91+.139*mortar*(1.-smoothstep(6.,18.,d))+.29*flicker(p,t);
   c*=1.-.44*nearRim;
   vec3 img=air(reflected);
   #ifndef ECONOMY
   if(!fast&&d<38.&&reflected.y<.941){
      img=streetView(shore,reflected,d,img);
   }
   #endif
   // Project the nearest part of the overhanging bowl into the pool.
   if(lower&&reflected.y>.061){
     vec2 v=p+reflected.xz*(1.527/reflected.y);
     float proj=length(v);
     float mask=1.-smoothstep(2.08,2.227,proj);
     float flute=cos(24.*atan(v.x,v.y));
     vec3 dish=lit(mix(vec3(.127,.217,.181),vec3(.786,.604,.271),smoothstep(.74,.972,flute)));
     img=mix(img,dish,mask);
   }
   float lamp=lower?bubbles(p,4.735,theta,16.,.19635):.0;
   vec3 colour=lit(c)*shadow+night*(vec3(.053,.481,.462)+lamp*vec3(.661,1.,.914))*(.51+.29*r);
   colour=mix(colour,img,.223+.717*fresnel);
   float brightness=pow(max(.0,dot(sun,reflected)),173.);
   colour+=brightness*vec3(1.,.914,.781)*day*shadow;
   vec3 crest=mix(vec3(.45,1.21,1.),vec3(.993,1.,.947),day);
   foam*=.791+noise(p*73.+clock*4.32);
   return mix(colour,crest,.89*min(foam,1.));
}
void main(){
   float d=length(vPos);
   vec3 I=vPos/max(.0001,d);
   float night=1.-smoothstep(.076,.682,day);
   float shadow=streetShade(shore,vec3(0.,1.,0.),d);
   vec3 c;
   if(part<9.)c=basinView(I,d,shadow,night);
   else if(part<80.){
     float t=wave.y;
     float phase=clock+spoutKey.x;
     float speck=noise(vec2(wave.x*7.11,t*121.-phase*68.719)+part);
     float stripe=.5+.5*sin(wave.x*27.364+sin(36.371*t-11.*phase+part));
     float broken=smoothstep(.451,.877,t);
     if(broken>.01&&speck<.196*broken)discard;
     if(part>=30.&&part<50.&&speck<.485)discard;
     vec3 N=normalize(perp+.47*vec3(sin(21.*t-phase*5.),speck,cos(part+4.72*phase+t*17.)));
     if(dot(N,I)>.0)N=-N;
     float rim=1.-abs(dot(I,N));
     vec3 refl=reflect(I,N);
     float glitter=pow(max(0.,dot(refl,sun)),43.);
     vec3 sky=air(refl);
     vec3 reflectedLight=mix(vec3(.306,.767,.812),vec3(.461,.639,.689),sin(t*3.14159));
     vec3 bright=mix(reflectedLight,vec3(.837,.923,.947),day);
     c=bright*(.349+.434*rim+.21*stripe+.19*speck+.18*broken)*(.64+.36*shadow);
     c=mix(c,sky,.226+.131*stripe)+vec3(1.,.89,.536)*glitter*day*shadow;
     c+=night*vec3(.366,.391,.348)*pow(1.-t,3.);
   }else{
     float r=dot(wave,wave);
     if(r>.245)discard;
     c=mix(vec3(.378,.956,1.049),vec3(.969,1.176,1.29),day)*(1.37-r*2.74);
   }
   finish(atmos(c,vPos),1.);
}
`
