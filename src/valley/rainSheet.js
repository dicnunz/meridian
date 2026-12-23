// Ballistic spatter and a thin annulus with a scalloped, collapsing
// free edge. Never add millimetre offsets to a 50-km world position.
// Smaller droplets stretch *along* the camera-plane velocity.
import {shelter as intake} from '../works/rainCover.js'
import {dryArcade} from '../cays/crosshall.js'
import {dripEdge} from '../borough/gardens/umbrellas.js'
import {rainTempo} from './cloudburst.js'
export const hitVertex=`
attribute vec4 impact;
varying vec2 st;
varying vec3 sheetN;
varying vec2 dropGain;
${dripEdge}
${dryArcade}
${intake}
${rainTempo}
uniform vec4 roof;
uniform vec2 roofAngle;
void localDrop(vec3 p){
 vPos=p;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 if(casting){gl_Position=shadowClip(p);depth=1.;return;}
 depth=1.+gl_Position.w;
 placeDepth();
}
void main(){
 st=uv;
 vec2 event=splashTime(impact.w);
 float age=event.x,gate=event.y;
 bool splash=position.x>5.;
 vec3 center=bend(impact.xyz);
 float dist=length(center);
 vec2 du=impact.xz-eye.xz-roof.xy;
 mat2 basis=mat2(roofAngle.x,roofAngle.y,-roofAngle.y,roofAngle.x);
 vec2 covered=abs(basis*du)-roof.zw;
 if((splash&&(age>.094||dist>6.5))||gate<.001||dist>12.53||age>.24||
    max(covered.x,covered.y)<.0||belowPlant(impact.xyz)||underMarket(impact.xyz)||rainCover(impact.xyz)>.38){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
 }
 float phase=impact.w*117.371+fract(clock-age)*37.41;
 float power=fract(impact.w*157.483);
 if(splash){
    float s=clamp(age/.094,.0,1.);
    float shape=position.y;
    float a=shape+phase;
    vec2 dir=vec2(cos(a),sin(a));
    float u=position.z;
    // The leading ridge opens into ligaments, then folds back into
    // the lower ring. Rotate the mode shape per impact, even seen
    // from a moving camera two consecutive impacts have different tips.
    float count=5.+floor(4.*power);
    float wobble=sin(3.*a+phase)+.57*cos(7.*a-phase);
    float finger=.5+.5*sin(shape*count+2.4*power+.423*wobble);
    finger*=finger;
    float height=(.0053+.0134*finger+.0021*wobble)*(.78+.35*power);
    float lift=4.*s*(1.-s);
    float radius=.004+.0297*sqrt(s);
    float r=radius+lift*(.0104*u*u+.0023*wobble+.0031*finger*u);
    float h=-.0023+u*(.0026+height*lift);
    vec2 lateral=r*dir-vec2(.021*age,-.014*age);
    vec3 n=vec3(dir.x,-(.112+1.411*u*u),dir.y);
    n.xz+=vec2(-dir.y,dir.x)*(.38*u*cos(shape*count+.423*wobble));
    sheetN=normalize(n);
    st=vec2(finger+.052*wobble,u);
    float intensity=gate*(1.-smoothstep(.22,1.,s))*(1.-smoothstep(2.98,6.5,dist));
    dropGain=vec2(intensity,1.);
    localDrop(center+vec3(lateral.x,h,lateral.y));
    return;
 }
 float energy=fract(impact.w*57.483+position.x*.61803);
 float angle=phase+position.y+power*1.381;
 float speed=.347+.782*energy;
 float t=age-.009*energy;
 float height=t*(speed-4.905*t);
 if(height<.0){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
 }
 vec2 drift=vec2(cos(angle),sin(angle))*(.202+.327*energy)-vec2(.066,-.019);
 vec2 jump=drift*t;
 vec3 at=center+vec3(jump.x,height+.0035,jump.y);
 float radius=(.00116+.00078*power)*(.683+.521*energy);
 float size=max(.00093*dist,radius);
 vec3 velocity=mat3(viewMatrix)*vec3(drift.x,speed-9.81*t,drift.y);
 float stretch=length(velocity.xy);
 vec2 axis=stretch>.0001?velocity.xy/stretch:vec2(1.,0.);
 vec2 across=vec2(axis.y,-axis.x);
 float span=.0029*stretch+size;
 float strength=gate*(1.-smoothstep(.081,.229,t))*(1.-smoothstep(4.829,12.53,dist));
 dropGain=vec2(strength*min(1.,radius/size)*inversesqrt(span/size),.0);
 vec2 point=(across*size*uv.x+axis*span*uv.y);
 sheetN=vec3(.0,1.,.0);
 localDrop(at+vec3(point,.0)*mat3(viewMatrix));
}
`
export const hitFragment=`
varying vec2 st;
varying vec3 sheetN;
varying vec2 dropGain;
void main(){
 vec3 light=mix(vec3(.086,.127,.174),vec3(.682,.79,.899),day)+stormPulse.w*vec3(.67,.821,1.27);
 if(dropGain.y<.5){
   float r=dot(st,st);
   float beam=1.-smoothstep(.09,.997,r);
   float rim=smoothstep(.012,.77,r);
   finish(light*(.971+.862*rim),beam*dropGain.x*(.436+.187*rim));
   return;
 }
 vec3 normal=normalize(sheetN),V=normalize(-vPos);
 vec3 R=reflect(-V,normal);
 float skim=1.-abs(dot(V,normal));
 float fresnel=skim*skim*skim;
 float meniscus=smoothstep(.713,1.,st.y);
 float foot=1.-smoothstep(.0,.471,st.y);
 float sky=smoothstep(-.13,.72,R.y);
 float sunlit=pow(max(.0,dot(R,sun)),41.);
 vec3 tint=mix(vec3(.072,.096,.127)*(.271+.729*day),light,sky);
 tint*=.641+.262*st.x+.783*meniscus;
 tint+=light*(.437*fresnel+.89*sunlit*day+.173*foot);
 float alpha=.063+.116*st.x+.203*fresnel+.223*meniscus+.063*foot;
 finish(tint,dropGain.x*alpha);
}
`
