import { lux } from './gleam.js'
import { streetProjection } from './bitumen.js'
export const S = Object.freeze({
  red: 80,
  amber: 81,
  green: 82,
  pedestrian: 83,
  tens: 84,
  units: 85,
  stopA: 86,
  stopB: 87,
  cross: 88,
  name: 89,
  limit: 90,
  banner: 91,
  push: 92,
  tram: 93,
  foundry: 94,
  species: 95,
  request: 96,
})

export const civicVaryings = `
centroid varying vec4 brush,profile;
centroid varying vec2 tex;
centroid varying vec3 castNormal,plot;
flat varying vec4 signals,choice;
`
export const outdoorVertex =
  streetProjection +
  civicVaryings +
  `
attribute vec4 tint,facet,siting,stretch,detail;
attribute vec3 roundNormal;
uniform sampler2D trafficPhase;
void main(){
   float sn=sin(siting.w),cs=cos(siting.w);
   mat2 turn=mat2(cs,-sn,sn,cs);
   vec3 at=position*stretch.xyz;
   if(stretch.w==-1.)at.y+=dot(at.xz,detail.xy);
   if(tint.w==91.){
      float breeze=1.+.91*storm;
      float swell=sin(at.y*4.28+siting.x*.351+siting.z*1.2+clock*2.62);
      float flutter=sin(at.x*19.21+at.y*3.271+clock*3.131);
      at.x+=breeze*(.056*swell+.011*flutter)*smoothstep(.0,.51,5.23-at.y)*smoothstep(.0,.56,at.y-3.28);
   }
   at.xz=turn*at.xz;
   plot=at+siting.xyz;
   if(!casting){
     brush=tint;
     tex=uv;
     profile=facet*vec4(1./1024.,1./1024.,1./4096.,1.);
     castNormal=roundNormal/stretch.xyz;
     castNormal.xz=turn*castNormal.xz;
     signals=vec4(0.);
     if((tint.w>=80.&&tint.w<88.)||tint.w==96.)signals=floor(texture2D(trafficPhase,vec2((stretch.w+.5)/1024.,.5))*255.+.5);
     choice=detail;
   }
   vec3 delta=(modelMatrix[3].xyz-eye)+plot;
   streetscape(delta);
}
`
export const enamelSampling = `
${lux}
uniform sampler2D streetAtlas;
vec3 namePlate(float id,vec2 u) {
   vec2 base=vec2(mod(id,4.)*512.,floor(id*.25)*128.);
   vec2 coord=(base+vec2(7.)+vec2(498.,114.)*vec2(u.x,1.-u.y))*(1./2048.);
   return texture2D(streetAtlas,vec2(coord.x,1.-coord.y)).rgb;
}
vec3 signTile(float id,vec2 u) {
   vec2 base=vec2(mod(id,8.)*256.,1152.+floor(id*.125)*256.);
   vec2 coord=(base+vec2(7.)+242.*vec2(u.x,1.-u.y))*(1./2048.);
   if(id>=24.)coord.y=(1920.+(coord.y*2048.-1920.)*.5)/2048.;
   return texture2D(streetAtlas,vec2(coord.x,1.-coord.y)).rgb;
}
vec3 lamps(float m,vec2 uv,vec3 n,vec3 I,float d){
   bool warn=m>=86.;
   bool on=warn ? (mod(signals.w,2.)>.5 && (fract(clock*1.12)<.5)==(m==86.)):signals.x==m-80.;
   vec3 pigment=(warn||m==80.)?vec3(1.,.041,.008):m==81.?vec3(1.,.485,.011):vec3(.018,.993,.629);
   float r=length(uv-.5)*2.;
   float facing=max(0.,-dot(n,I));
   vec2 led=fract(uv*vec2(17.,19.))-.5;
   float comb=(.28-smoothstep(.241,.416,length(led)))*(1.-smoothstep(7.,19.,d));
   float ridge=1.-smoothstep(.794,.97,r);
   float sunDot=max(.0,dot(sun,reflect(I,n)));
   if(on){
     float energy=.737+ridge*.424+comb*.72+.321*facing;
     return pigment*energy+(1.-r)*vec3(.267,.186,.107)*facing;
   }
   return lit((vec3(.072,.073,.068)+pigment*.074)*(.683+.254*ridge-.32*comb)+pow(sunDot,56.)*.185);
}
vec3 crossNow(float m,vec2 uv,float d){
  vec3 c=vec3(.031,.041,.036);
  float left=signals.z;
  float icon=0.;
  if(m==83.){
    float walk=signals.y;
    if(walk==1.&&fract(clock*1.52)>.54)return c;
    icon=signTile(walk>1.?0.:1.,uv).x;
    if(walk>1.)return c+vec3(.887,1.093,1.05)*icon;
  }else if(left>0.){
    float digit=m==84.?floor(left*.1):mod(left,10.);
    if(m==84.&&digit<1.)return c;
    icon=signTile(2.+digit,uv).x;
  }
  return c+vec3(1.183,.324,.025)*icon;
}
`

export const outdoorSurface =
  civicVaryings +
  enamelSampling +
  `
void main(){
   float m=floor(brush.w+.5);
   float d=length(vPos);
   vec3 I=vPos/max(d,.00001);
   vec3 N=cross(dFdx(vPos),dFdy(vPos));
   if(dot(castNormal,castNormal)>.033)N=castNormal;
   N=normalize(N);
   if(dot(I,N)>.0)N=-N;
   vec2 scale=max(vec2(.0006),profile.xy);
   vec2 coords=clamp(m==91.?tex:tex/scale,vec2(.001),vec2(.999));
   if(m==96.){
     float status=floor(signals.w*.5);
     vec3 colour=status>1.5?vec3(.01,1.16,.652):status>.5?vec3(1.22,.438,.01):lit(vec3(.103,.078,.049));
     finish(atmos(colour,vPos),1.);
     return;
   }
   if(m>=80.&&m<=87.){
      vec3 em=m>=83.&&m<=85.?crossNow(m,coords,d):lamps(m,tex,N,I,d);
      finish(atmos(max(em,vec3(.008)),vPos),1.);
      return;
   }
   float incidence=clamp(dot(N,sun),.0,1.);
   float brow=clamp(1.1+.51*N.y,.0,1.217);
   float fresnel=pow(1.-clamp(-dot(N,I),.0,1.),3.);
   float shade=d>215.?1.:direct(vPos);
   float dark=1.-smoothstep(.17,.813,day);
   vec3 base=brush.rgb*(.48+.52/max(.32,profile.z));
   vec3 emission=vec3(.0);
   float fleck=0.;
   if(d<36.){
      vec2 spot=tex*62.+plot.y*.339;
      fleck=(noise(spot)-.5)*(1.-smoothstep(6.,36.,d));
      // Dirt at seams and a fine polished edge on manufactured parts.
      if(profile.w==2.){
        vec2 margin=.5*scale-abs(tex-scale*.5);
        float dist=min(margin.x,margin.y);
        float line=(1.-smoothstep(.0007,.006,dist))*(1.-smoothstep(8.,31.,d));
        base*=1.+.172*line-.216*exp(-dist*59.);
        base+=.047*line;
      }
   }
   float spec=.023;
   vec3 baseHue=vec3(1.);
   if(m==1.||m==2.||m==3.||m==18.||m==15.){
      bool copper=m==2.||m==3.;
      base*=.927+.174*noise(plot.xz*1.213+plot.y*.795)+.137*fleck;
      if(copper)baseHue=vec3(1.,.757,.423);
      spec=(m==18.? .379:copper?.334:.141)+.079*storm;
   }
   if(m==95.){base=signTile(24.+mod(choice.w,4.),coords);spec=.129;}
   if(m>=88.&&m<=94.){
      if(m==88.||m==89.)base=namePlate(m==88.?choice.x:choice.y,coords);
      else{
        float board=m==90.?12.+choice.y:m==91.?19.+mod(choice.x,4.):m==92.?18.:m==93.?17.:23.;
        base=signTile(board,coords);
      }
      if(m==91.){
         float weave=.925+.083*sin(tex.x*22.37+tex.y*4.131)+.129*fleck;
         base*=weave;
      }else{
         spec=.158;
         emission=base*(.216+max(0.,base.g-.61)*.72)*dark;
         shade=mix(shade,1.,.634);
         emission+=base*day*.137;
      }
   }
   if(m==7.||m==31.||m==42.){
      emission=base*(m==42.?1.1:.967*dark)*vec3(1.583,1.24,.779);
      spec=.271;
   }
   if(m==13.)base*=.887+.155*noise(tex*vec2(59.,.71))+.094*fleck;
   if(m==4.||m==8.||m==14.)base*=.936+.115*noise(plot.xz*1.172+plot.y*.213)+fleck*.259;
   float diffuse=.319+.238*brow+.581*incidence;
   vec3 c=lit(base*diffuse)*shade+emission;
   if(day<.86)c+=lampColour(districtLight(plot.xz),base,.611);
   if(spec>.027&&d<219.){
      vec3 r=reflect(I,N);
      float flash=pow(max(0.,dot(sun,r)),39.+116.*spec);
      vec3 sky=air(r);
      sky*=mix(.248,.963,smoothstep(-.031,.753,r.y));
      c+=spec*baseHue*(sky*(.278+fresnel)+flash*shade*day*(1.-storm*.812));
   }
   finish(atmos(max(c,vec3(.005)),vPos),1.);
}
`
// A traffic mast, for example, can occlude a large area of a close
// dynamic shadow map, but none of the bulbs need per-pixel light there.
export const castSolid = 'void main(){gl_FragColor=vec4(1.);}'
