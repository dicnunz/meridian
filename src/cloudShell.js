import {breathing} from './valley/accommodation.js'
import { harbourGlass } from './harbourGlass.js'
import { travelResponse, travelResolve, opticalResolve } from './photometry.js'
import { darkAdaptation } from './afterdark.js'
import { movingGlass } from './bell/movingGlass.js'
import { resolveHistory } from './travelLens.js'
import { reconstruction } from './reconstruction.js'
// Reproject a reduced grid of volume rays onto the moving image. Keep
// nearby subjects clear. A sample in a distant patch of fog must never
// spill over a fence, windscreen or the silhouette of a nearby tree.
export const mobileClouds = `
varying vec2 st;
uniform sampler2D colour,depthMap,volumeColor;
uniform vec2 volumeTexel,texel;
uniform float day,storm,volume;
uniform bool motionFilter,motionClouds,underLights;
uniform vec3 eye;
uniform vec4 motionTuning;
${reconstruction}
${resolveHistory}
${movingGlass}
${harbourGlass}
${darkAdaptation}
${travelResponse}
${breathing}
void main(){
 vec2 src=st+motionPhase;
 vec3 sampled=motionFilter?enlarge(src,motionTuning):texture2D(colour,src).rgb;
 vec3 c=sampled;
 float z=decodeZ(texture2D(depthMap,src).r);
 if(movingLens)c=nearImage(c,src,z);
 if(floorEye>.0)c=glimpse(c,src,z);
 else if(movingLens&&motionWater&&motionHarbour&&eye.y>.053&&eye.y<13.)c=lakeImage(c,src,z);
 if(volume>0.&&z>3.){
   vec2 u=(motionClouds?.442:.498)*volumeTexel;
   vec4 fog=.25*(texture2D(volumeColor,st+u)+texture2D(volumeColor,st-u)+
            texture2D(volumeColor,st+vec2(u.x,-u.y))+texture2D(volumeColor,st+vec2(-u.x,u.y)));
   float mask=smoothstep(3.,92.,z);
   if(underLights&&z>412.)mask*=clamp(texture2D(colour,src).a,.0,1.);
   if(motionClouds){
     fog=mix(fog,texture2D(volumeColor,st),.38);
     vec2 slope=(2.*st-1.)*tanHalf;
     float gap=max(803.-eye.y,eye.y-2958.);
     mask*=smoothstep(gap,gap+22.,z*sqrt(dot(slope,slope)+1.));
   }
   c+=mask*(fog.rgb-c*fog.a);
 }
 if(movingLens){
   ${travelResolve}
   ${opticalResolve}
   c=stock(c,st);
 }else{
   c=max(c,vec3(0.));
   c+=c*(1.-c)*(c-.405)*.17*(1.-.54*storm);
   vec2 q=st*(1.-st);
   c*=1.-.048*(1.-smoothstep(.01,.0625,q.x*q.y));
 }
 if(motionFilter)c=stableMotion(c,c-sampled,z);
 gl_FragColor=vec4(c,writeHistory?packDistance(z):1.);
}
`
