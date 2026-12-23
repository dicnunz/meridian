// The reflector, suspended dust and the mists see the same physical lens.
// The inner spot images the emitter. The eccentric ring is the aperture
// reflecting off a finer, colder metal near the lip of the cup.
export const torchHousing=`
vec3 inspectionColour(vec2 plane){
   vec2 square=plane*plane;
   float radius2=dot(square,vec2(.984,1.024));
   float r=sqrt(radius2);
   float m2=square.x*square.y;
   float facet=m2/max(.0000001,radius2*radius2)-.125;
   float cup=r*(1.+.053*facet)+dot(plane,vec2(.007,-.004));
   float spill=1.-smoothstep(.392,.643,r);
   float face=1.-smoothstep(.327,.431,cup);
   float centre=1.-smoothstep(.068,.247,cup);
   float pin=1.-smoothstep(.019,.115,r);
   float cone=1.-smoothstep(.261,.338,cup);
   float prism=1.-smoothstep(.002,.023,abs(cup-.371));
   float wire=1.-smoothstep(.0,.011,abs(cup-.417));
   float notch=1.-smoothstep(.0,.016,abs(cup-.298));
   float cold=.104*spill+.673*face+.172*prism+.091*wire-.103*notch;
   float achromatic=.861*centre+.217*cone+.144*pin;
   return vec3(.554,.813,1.21)*cold+vec3(.904,.992,1.029)*achromatic;
}
float inspectionFalloff(float r2){
   // Facing a close, pale surface should not obscure its lettering.
   float current=.362+.638*smoothstep(1.7,47.,r2);
   return current*(1.-smoothstep(1083.,3600.,r2))/(.804+.00589*r2);
}
`
export const lampData=`
uniform mat4 lampFrame;
uniform vec4 lampPower,lampShape,lampMap;
uniform vec2 lampDepth;
`
export const suspended=lampData+`
uniform sampler2D detailShade;
float inCup(vec3 p){
 if(p.z<.052)return 0.;
 vec2 q=p.xy/p.z;
 if(dot(q,q)>.429)return 0.;
 float cover=1.;
 if(lampMap.z>.5){
   vec2 uv=.5+.5*q*lampShape.xy;
   float illuminated=textureLod(detailShade,uv,.0).r;
   float d=.5+.5*(lampDepth.x+lampDepth.y/p.z);
   cover=smoothstep(d-.000066,d,illuminated);
 }
 // The receiving surface resolves the fine rings. A suspended speck
 // sees an area emitter at much shorter range.
 float a=dot(q,q);
 return (.132*(1.-smoothstep(.161,.397,a))+.53*(1.-smoothstep(.106,.174,a))+
   .834*(1.-smoothstep(.004,.068,a)))*lampPower.x*cover;
}
`
// Integrate to the first visible surface with denser sampling close to
// the eye. The occlusion is tested from the lamp at every step. Only
// run where a handheld light is active and where a cone can reach.
export const pencilOfLight=suspended+`
uniform float inspectionMist;
vec3 handAir(vec3 cameraRay,float jitter){
 if(lampPower.w<.5||lampPower.x<.001||inspectionMist<.0001)return vec3(.0);
 float reach=length(cameraRay);
 if(reach<.271)return vec3(.0);
 vec3 dir=mat3(lampFrame)*(viewToWorld*(cameraRay/reach));
 vec3 start=lampFrame[3].xyz;
 float span=min(reach,21.);
 vec3 centre=start+dir*span;
 if(centre.z<=.0||max(abs(centre.x),abs(centre.y))>.689*centre.z+.512)return vec3(.0);
 int count=compactDepth?5:reduced?7:10;
 float sum=.0;
 for(int i=0;i<10;i++){
   if(i>=count)break;
   float t=(float(i)+jitter)/float(count);
   float distance=span*t*t;
   vec3 pos=start+dir*distance;
   float beam=inCup(pos);
   sum+=beam*2.*t/(1.681+.0168*dot(pos,pos));
 }
 float scatter=inspectionMist*sum*span/float(count);
 return vec3(.426,.723,1.163)*min(.171,scatter);
}
`
