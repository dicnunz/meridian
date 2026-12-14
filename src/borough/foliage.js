import { farBranch } from '../overstory.js'
import { streetProjection } from './bitumen.js'
import { lux } from './gleam.js'
// The same bound and cut planes as the two culling lists. Bring high
// foliage into the shot for the longer focal lengths of the field camera.
const stems =
  streetProjection +
  `
attribute vec4 siting,stretch,detail;
varying vec4 twig;
float blendTree(vec3 root){
  float lens=clamp(.4428*projectionMatrix[1][1]+.075,1.,2.3);
  float d=(length(root+vec3(0.,stretch.y*.5,0.))-length(stretch.xyz*vec3(.52,.514,.52)))/lens;
  return fast?smoothstep(10.,16.,d):smoothstep(31.,41.,d);
}
float crownHeight(float y){
   return y*stretch.y+detail.z*(1.-clamp(y,0.,1.))*smoothstep(.0,.126,y);
}
`
const leaves = `
uniform sampler2D boughs;
varying vec4 twig;
centroid varying vec3 spray;
centroid varying vec2 st;
flat varying float kind;
vec4 foliageSample(){
   vec2 cell=vec2(mod(kind,4.),1.-floor(kind*.25));
   vec4 plume=texture2D(boughs,(cell+st)*vec2(.25,.5));
   if(plume.a<.218)discard;
   return plume;
}
`
export const canopyVertex =
  stems +
  `
attribute vec2 info;
centroid varying vec3 spray;
centroid varying vec2 st;
flat varying float kind;
void main(){
   vec3 root=modelMatrix[3].xyz-eye+siting.xyz;
   vec3 p=position*stretch.xyz;
   p.y=crownHeight(position.y);
   float ss=sin(siting.w),cc=cos(siting.w);
   mat2 spin=mat2(cc,-ss,ss,cc);
   p.x*=detail.y;
   p.xz=spin*p.xz;
   kind=floor(info.x+.5);
   st=uv;
   if(kind>=0.){
     vec3 loc=p+siting.xyz;
     float f=loc.x*.362+loc.z*.267+clock*(1.718+storm*.552);
     float shear=.94+1.28*storm;
     float gust=(.072*sin(f)+.049*cos(f*.731-clock*.551))*position.y;
     p.x+=shear*(gust+.032*st.y*sin(f*3.32+loc.y*1.47));
     p.z+=shear*(.043*position.y*sin(f*.72)+.024*st.y*cos(f*2.36));
   }else{
     p.y-=.071*(1.-smoothstep(.0,.016,position.y));
   }
   if(!casting){
     vec3 norm=normal/stretch.xyz;
     norm.x*=detail.y;
     norm.xz=spin*norm.xz;
     norm=normalize(norm);
     float light=dot(norm,sun);
     if(kind>=0.){
       float radius=length(position.xz);
       float exposure=clamp(.431+position.y*.616+radius*.662,.35,1.168);
       float away=dot(sun,normalize(position-vec3(0.,.458,.0)));
       float lobe=.722+.235*abs(light)+.24*max(.0,away);
       float shade=info.y*lobe*exposure;
       spray=vec3(detail.x,.537+detail.x*.469,.927+detail.w*.116)*shade;
     }else{
       float occl=mix(.452,1.,smoothstep(.0,.681,p.y));
       st=uv*stretch.xy;
       spray=vec3(1.09,1.026,.987)*(.618+.49*max(.0,light)+.096*norm.y)*occl;
     }
     twig=vec4(siting.xz+p.xz,p.y,blendTree(root));
   }
   streetscape(root+p);
}
`
const leafLight =
  lux +
  `
uniform bool coverage;
float leafDither(){
 return fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
}
vec3 cityCanopy(vec3 c,vec4 stem){
 float d=length(vPos);
 float directLight=streetShade(streetPoint(stem.xy),vec3(.0,1.,.0),d);
 float fade=smoothstep(.0,1.2,stem.z);
 vec3 light=lit(c)*directLight+streetBounce(c)*(.258+.742*(1.-fade));
 if(day<.891 && d<396.){
    vec4 field=districtLight(stem.xy);
    float warm=(1.-smoothstep(4.,14.,stem.z))*.75+.18;
    light+=lampColour(field,c,warm);
 }
 return atmos(light,vPos);
}
`
export const canopySurface =
  leaves +
  leafLight +
  `
uniform sampler2D bark_brown_02;
void main(){
 if(twig.w>=1.||twig.w>leafDither())discard;
 float a=1.;
 vec3 c;
 if(kind>=0.){
   vec4 tex=foliageSample();
   if(fast||!coverage){
      if(tex.a<.364)discard;
   }else a=smoothstep(.225,.52,tex.a);
   c=foliage(tex.rgb*spray/max(.885,tex.a),eye+vPos);
   c+=vec3(.009,.021,.012);
   float sunWard=max(.0,dot(normalize(vPos),sun));
   c+=c*vec3(.343,.272,.161)*sunWard*sunWard*day;
 }else{
   c=texture2D(bark_brown_02,st*.561).rgb*spray;
   float lichen=1.-smoothstep(.157,.81,noise(st*vec2(7.,2.13)+twig.z*.17));
   c+=vec3(.042,.061,.029)*lichen*(1.-smoothstep(.0,1.78,twig.z));
 }
 finish(cityCanopy(c,twig),a);
}
`
export const canopyMask =
  leaves +
  `
void main(){
 if(kind>=.0&&foliageSample().a<.353)discard;
 gl_FragColor=vec4(1.);
}
`
// A hinged stem and canopy panel, with a fixed top projection over
// the pivot. The hinge preserves the long clear stem of a street tree.
export const profileVertex =
  stems +
  `
varying vec4 above;
varying vec3 leaf;
varying float elevationView,fade;
void main(){
  vec3 root=modelMatrix[3].xyz-eye+siting.xyz;
  vec3 rel=root+vec3(0.,stretch.y*.5,0.);
  vec3 sight=casting?-sun:rel;
  vec2 dir=normalize(sight.xz+vec2(.00001,.0));
  vec2 side=vec2(-dir.y,dir.x);
  elevationView=clamp(-sight.y/max(.0001,length(sight)),.0,1.);
  float slope=elevationView*smoothstep(.05,.31,elevationView);
  float across=uv.x-.5,vertical=uv.y-.5;
  vec2 sweep=side*across+dir*vertical;
  vec3 p;
  p.xz=(side*across+dir*slope*vertical)*stretch.x;
  p.y=mix(stretch.y*.5,crownHeight(uv.y),sqrt(max(.0,1.-slope*slope)));
  p.x+=sin(siting.z*.76+clock*1.58)*uv.y*stretch.x*(.005+storm*.005);
  vec2 tile=vec2(mod(stretch.w,4.),2.-floor(stretch.w*.25));
  vec2 panel=vec2(detail.y<.0?1.-uv.x:uv.x,uv.y);
  leaf=vec3((panel+tile)/vec2(4.,3.),detail.x);
  float s=sin(siting.w),c=cos(siting.w);
  sweep=mat2(c,s,-s,c)*sweep;
  vec2 crown=vec2(detail.y*sweep.x,-sweep.y)+.5;
  above=vec4((tile+panel+vec2(0.,3.))/vec2(4.,6.),(tile+crown)/vec2(4.,6.));
  if(!casting){
    twig=vec4(siting.xz+p.xz,p.y,blendTree(root));
    fade=1.-smoothstep(fast?539.:1069.,fast?653.:1313.,length(root));
  }
  streetscape(root+p);
}
`
export const profileSurface =
  farBranch +
  leafLight +
  `
varying vec4 twig;
void main(){
 float gate=leafDither();
 if(twig.w<=gate||fade<=gate)discard;
 vec4 c=canopySample();
 if(c.a<.218)discard;
 float a=1.;
 if(fast||!coverage){
   if(c.a<.36)discard;
 }else a=smoothstep(.227,.513,c.a);
 float top=fract(leaf.y*3.);
 vec3 col=c.rgb/max(c.a,.954);
 col*=vec3(.884*leaf.z,.921*(leaf.z*.435+.565),.978);
 col*=.754+.296*top+.154*dot(normalize(vPos),sun);
 col+=vec3(.011,.021,.014);
 col=foliage(col,vPos+eye);
 finish(cityCanopy(col,twig),a);
}
`
export const profileMask =
  farBranch +
  `
void main(){
 if(canopySample().a<.348)discard;
 gl_FragColor=vec4(1.);
}
`
