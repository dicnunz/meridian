export const contactVertex=`
uniform vec2 pixels;
attribute vec4 flying,drift,facet;
varying vec4 fleck;
flat varying vec4 patina;
void main(){
 vec3 p=flying.xyz;
 float a=p.x/R;
 float radial=R-eye.y-p.y;
 float s=sin(.5*a);
 vec3 location=vec3(radial*sin(a),p.y+2.*radial*s*s,p.z);
 float d=length(location);
 float pixel=max(.000107,-(mat3(viewMatrix)*location).z*2./(projectionMatrix[1][1]*pixels.y));
 vec3 local=mat3(viewMatrix)*drift.xyz;
 float v=length(local.xy);
 float spin=facet.z;
 vec2 ax=drift.w>3.5?vec2(cos(spin),sin(spin)):v>.001?local.xy/v:vec2(.0,1.);
 vec2 crossAxis=vec2(ax.y,-ax.x);
 float r=max(.881*pixel,flying.w);
 float stretch=min(.029,v*.00269);
 float rollAspect=drift.w>3.5?.341+.433*abs(facet.w):1.;
 float gain=facet.x*(1.-smoothstep(4.,8.62,d))*min(1.,flying.w/r);
 vec2 shift=crossAxis*r*rollAspect*position.x+ax*(r+stretch)*position.y;
 vPos=location+transpose(mat3(viewMatrix))*vec3(shift,.0);
 fleck=vec4(position.xy,stretch/r,gain*inversesqrt(1.+stretch/r));
 patina=vec4(drift.w,facet.yzw);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;placeDepth();
}
`
export const contactFragment=`
varying vec4 fleck;
flat varying vec4 patina;
void main(){
 vec2 q=vec2(fleck.x,max(.0,abs(fleck.y)*(1.+fleck.z)-fleck.z));
 float d=dot(q,q);
 if(d>1.)discard;
 float kind=patina.x;
 float seed=patina.y;
 float edge=1.-smoothstep(.561,.998,d);
 float blur=1.-.218*abs(fleck.y);
 float gain=fleck.w*edge*blur;
 vec3 c;
 if(kind<.5){
   float peak=smoothstep(.32,.89,d);
   float shine=exp(-16.*dot(fleck.xy-vec2(-.316,.287),fleck.xy-vec2(-.316,.287)));
   float beam=max(.0,1.-4.91*fleck.x*fleck.x);
   c=vec3(.579,.738,.902)*(.331+.784*peak+1.167*shine+.478*beam);
   gain*=.437+.337*peak;
 }else{
   c=kind<1.5?vec3(.791,.887,.947):kind<2.5?vec3(.521,.382,.213):
     kind<3.5?vec3(.271,.253,.238):kind<4.5?
     mix(vec3(.124,.061,.029),vec3(.442,.201,.069),seed):vec3(.13,.215,.043);
   c*=.678+.312*seed+.19*fleck.y+.131*fleck.x;
   if(kind>3.5){
      float ridge=1.-smoothstep(.0,.14,abs(fleck.x));
      float bevel=.096*sin(31.*fleck.y+patina.z);
      c*=.837+.24*ridge+bevel+.383*patina.w;
      gain*=1.-smoothstep(1.,1.341,abs(fleck.x)+abs(fleck.y)*.817+bevel);
   }
 }
 finish(lit(c),gain);
}
`
