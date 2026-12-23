// Direct observation of a patch of water on a pane. The argument ray
// runs from the eye to the surface, gradient is taken in its tangent
// plane. Both windward and leeward paths include the flat interface.
export const capKernel=`vec3 readCap(vec2 p,float footprint){
 float spacing=paneLevel.y;
 float lod=clamp(log2(max(1.,footprint/spacing))-.531,.0,3.4);
 float r=spacing*exp2(lod)*.731;
 vec2 d=vec2(r,.0);
 float h=textureLod(rainFilm,p,lod).r;
 float left=textureLod(rainFilm,p-d,lod).r,right=textureLod(rainFilm,p+d,lod).r;
 float bottom=textureLod(rainFilm,p-d.yx,lod).r,top=textureLod(rainFilm,p+d.yx,lod).r;
 vec2 slope=vec2(right-left,top-bottom)*(.5*.0059765625/r);
 float fill=h+.126*(left+right+top+bottom);
 return vec3(slope,fill);
}
`
export const paneOptics=`
uniform sampler2D rainFilm,paneCopy;
uniform vec4 paneLevel;
uniform vec2 paneAxis;
${capKernel}
vec3 throughBead(vec3 I,vec3 normal,vec3 grad,bool inside,out vec3 reflected){
 vec3 result;
 if(inside){
   vec3 within=refract(I,normal,1./1.3333);
   vec3 exitFace=normalize(normal+grad);
   reflected=reflect(within,exitFace);
   result=refract(within,exitFace,1.3333);
 }else{
   vec3 entry=normalize(normal-grad);
   reflected=reflect(I,entry);
   vec3 within=refract(I,entry,1./1.3333);
   result=refract(within,normal,1.3333);
 }
 return result;
}
vec2 projectDeflection(vec3 I,vec3 ray){
 vec3 eye=mat3(viewMatrix)*I,outgoing=mat3(viewMatrix)*ray;
 vec2 a=eye.xy/max(.19,-eye.z),b=outgoing.xy/max(.19,-outgoing.z);
 return (b-a)*paneAxis;
}
// Reduce a bend as its far end approaches a glazing bar or the edge
// of the screen. Black clamp streaks are especially visible at sunset.
float safeReach(vec2 coord,vec2 shift){
 vec2 limit=mix(coord,1.-coord,step(.0,shift));
 vec2 fraction=max(vec2(.0),limit)/(abs(shift)+.00001);
 return min(fraction.x,fraction.y);
}
vec3 underPane(vec2 bend,vec2 coord,vec2 a,vec2 b){
 vec2 tap=gl_FragCoord.xy*paneLevel.zw;
 vec2 offset=bend/paneLevel.zw;
 float edge=.887*min(safeReach(coord,a*offset.x+b*offset.y),safeReach(tap,bend));
 vec2 target=tap+bend*(edge*inversesqrt(1.+edge*edge));
 return textureLod(paneCopy,target,.0).rgb;
}
// Composite a resolved ray into straight-alpha glass. Where the film
// is broken the framebuffer is still blended once by the normal draw.
vec4 beadLayer(vec4 pane,vec3 bead,float coverage){
 float alpha=mix(pane.a,1.,coverage);
 vec3 rgb=mix(pane.rgb*pane.a,bead,coverage);
 return vec4(rgb/max(.00001,alpha),alpha);
}
`
