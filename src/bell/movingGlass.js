import { skyLight } from '../skyLight.js'
// Use the moving view as a source for small reflections in the Exchange.
// Only the opaque stone writes this reflectance mask. The map still contains
// the unreflected image so a mirror never reflects itself. The full lens
// has its own actual camera below the deck and doesn't use this path.
export const movingGlass = `
uniform float floorEye,gold;
uniform vec4 stormPulse;
uniform vec3 sun;
${skyLight}
uniform mat3 viewToWorld;
float edgeRoom(float p,float dx){
   return abs(dx)<.0001?1000.:((dx>.0?.999:.001)-p)/dx;
}
float hitDepth(vec2 q){
   return decodeZ(texture2D(depthMap,q).r);
}
vec3 glimpse(vec3 base,vec2 src,float z) {
   if(floorEye<=.0||z<.43||z>73.)return base;
   float mask=texture2D(colour,src).a;
   if(mask>.992)return base;
   vec3 dir=vec3((st*2.-1.)*tanHalf,-1.);
   vec3 world=viewToWorld*dir;
   vec3 point=world*z;
   float height=point.y+floorEye-point.x*point.x/30000.;
   float foot=max(.008,z*tanHalf.y*texel.y);
   float ground=1.-smoothstep(.017+foot,.064+foot*2.,abs(height));
   if(ground<=.0||world.y>=-.003)return base;
   // Rotate the deck normal back into eye space. The restoration stage
   // knows the shift of the source sample and never marches the display.
   vec3 normal=normalize(vec3(-point.x/15000.,1.,.0));
   vec3 up=normal*viewToWorld;
   vec3 r=reflect(dir,up);
   vec2 stepUV=.5*(r.xy+dir.xy*r.z)/tanHalf;
   // If Q = P + t*r, lambda = t/(z - t*r.z) gives a straight segment
   // in image space. The corresponding depth is z/(1 + lambda*r.z).
   float bound=min(edgeRoom(src.x,stepUV.x),edgeRoom(src.y,stepUV.y));
   bound=min(bound,96./max(.064,z-96.*r.z));
   if(bound<.034||dot(stepUV,stepUV)<.00021)return base;
   float best=-1.,nearer=.001;
   // A distant feature may cover little of the ray. When there is a
   // nearby depth plane, try its projected intersection before stepping
   // straight past it. A handrail need not be as thick as one ray step.
   float hint=-1.;
   for(int i=0;i<10;i++){
     float t=(float(i)+1.)*.1;
     float w=bound*t*(1.38-.38*t);
     if(hint>nearer&&hint<w){
       float test=hitDepth(src+hint*stepUV);
       if(abs(test*(1.+hint*r.z)-z)<.022*z){
          best=hint;
          nearer=hint;
          break;
       }
     }
     float depth=hitDepth(src+w*stepUV);
     if(depth*(1.+w*r.z)<z*.997){
        best=w;
        break;
     }
     hint=r.z<-.19?(z/max(.012,depth)-1.)/r.z:-1.;
     nearer=w;
   }
   if(best<.0)return base;
   for(int i=0;i<3;i++){
     if(nearer==best)break;
     float mid=(nearer+best)*.5;
     float depth=hitDepth(src+mid*stepUV);
     if(depth*(1.+mid*r.z)<z*.997)best=mid;
     else nearer=mid;
   }
   vec2 target=src+best*stepUV;
   float depth=hitDepth(target);
   float scale=depth*(1.+best*r.z);
   float trust=1.-smoothstep(.054,.379,abs(z-scale)/z);
   vec2 rim=min(target,1.-target);
   trust*=smoothstep(.006,.058,min(rim.x,rim.y));
   float separation=length((target-src)/texel);
   trust*=smoothstep(1.1,4.2,separation);
   float energy=(1.-mask)/1.489;
   float fresnel=pow(clamp(1.+world.y/length(world),.0,1.),4.);
   float rough=clamp((1.07-energy/(.049+.393*fresnel))/.859,.144,.669);
   float width=(.0029+.017*rough)*(1.29-.58*trust);
   vec2 k=vec2(.79,1.44)*max(texel*1.04,vec2(width)/tanHalf);
   vec3 image=texture2D(colour,target).rgb*.34;
   image+=texture2D(colour,target+vec2(.96,.312)*k).rgb*.165;
   image+=texture2D(colour,target-vec2(.96,.312)*k).rgb*.165;
   image+=texture2D(colour,target+vec2(.373,-.939)*k).rgb*.165;
   image+=texture2D(colour,target-vec2(.373,-.939)*k).rgb*.165;
   float visible=trust*ground*(1.-smoothstep(.944,.992,mask));
   vec3 lightRay=normalize(viewToWorld*r);
   vec3 sky=air(lightRay)*(.309+.19*clamp(lightRay.y,.0,1.))+.044;
   // Replace the sky term, never the albedo of the stone. The
   // reflected view has already passed through the moving negative.
   vec3 difference=(image-sky)*(image+sky);
   difference=max(-base*base*.86,energy*difference);
   return sqrt(max(vec3(.0),base*base+visible*difference));
}
`
