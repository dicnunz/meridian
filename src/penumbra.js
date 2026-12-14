// A contact-hardening kernel for the fine shadow volume. All lengths are
// converted to metres before applying the angular size of the daylight
// source. A hand on a countertop leaves a much sharper edge than a truss.
export const softLight = `
uniform float lightRadius;
float closeSun(vec3 q,vec2 slope){
 #ifdef ECONOMY
 return 1.;
 #else
 if(lightRadius<.00001||mirroring)return filteredSun(detailShade,q,1152.,.000016,slope);
 vec2 location=q.xy*1152.;
 ivec2 base=ivec2(floor(location));
 vec2 offset=.5-fract(location);
 // A coplanar receiver does not contribute to the blocker estimate.
 vec2 plane=slope*(1./1152.);
 float visibility=0.,blocked=0.,lengthSum=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   ivec2 cell=ivec2(i,j);
   vec2 off=offset+vec2(cell);
   float difference=q.z+dot(off,plane)-texelFetch(detailShade,base+cell,0).x;
   vec2 k=abs(off);
   vec2 side=1.5-k;
   vec2 kernel=mix(.75-k*k,.5*side*side,step(vec2(.5),k));
   visibility+=kernel.x*kernel.y*step(difference,.000016);
   float valid=step(.00013,difference);
   blocked+=valid;
   lengthSum+=min(.059,max(.0,difference))*valid;
 }
 // Cover a little of the lit side of a broad penumbra as well.
 for(int i=0;i<4;i++){
   ivec2 cell=ivec2((i&1)==0?-2:2,(i&2)==0?-2:2);
   float difference=q.z+dot(offset+vec2(cell),plane)-texelFetch(detailShade,base+cell,0).x;
   float valid=step(.0011,difference);
   blocked+=valid;
   lengthSum+=min(.059,max(.0,difference))*valid;
 }
 float radius=clamp(lightRadius*lengthSum*32000./max(1.,blocked),.0,5.65);
 if(radius<.774||blocked>12.9&&radius<2.06)return visibility;
 // Fixed light-space spiral prevents swimming during a slow pan.
 float wide=0.;
 vec2 a=vec2(.934234,.356663);
 for(int i=0;i<18;i++){
    vec2 v=radius*sqrt((float(i)+.5)/18.)*a;
    ivec2 stepValue=ivec2(floor(v-offset+.5));
    float sampleDepth=texelFetch(detailShade,clamp(base+stepValue,ivec2(0),ivec2(1151)),0).x;
    float dif=q.z+dot(offset+vec2(stepValue),plane)-sampleDepth;
    wide+=step(dif,.000016);
    a=mat2(-.737369,.67549,-.67549,-.737369)*a;
 }
 return mix(visibility,wide/18.,smoothstep(.774,2.56,radius)*.862);
 #endif
}
`
