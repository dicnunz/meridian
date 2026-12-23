import {dress,stitches} from './belting.js'
import {valveUniforms} from './admission.js'
import {glazing} from './glassRain.js'
import {glassFeed} from './oilFeed.js'
import {enamelField} from './enamelField.js'
import {rose,waterGlass} from './refraction.js'
import {bedWidth,bedHeight} from './folio.js'
import {stoneProjection} from './arris.js'
import {laidBrick} from './laidBrick.js'
import {fractureField} from './fractureField.js'
import {porous} from './capillary.js'
import {trafficMarks} from './pavement.js'
import {inlaidWalk} from './encaustic.js'
import {stock} from './stock.js'
import {treadShader} from '../soles.js'
import {leafProjector,bladeColour,branchWind} from './leaves.js'
import {flumeVertex,flumeFragment} from './flow.js'
import {blackbody} from './radiometry.js'
import {needles,instrumentResponse} from './readout.js'
import {machineTransform} from './crank.js'
import {pigmentsGL,M} from './material.js'
import {shoreline} from './bounds.js'
import {sampleAir,shopMedium} from './atmosphere.js'
const windSection=`
${branchWind}
void woodMotion(inout vec3 p,vec4 ink,float time){
  if((p.x>11.977||p.z< -26.7)&&p.y>1.89&&(ink.a==${M.betula.id}.||ink.a==${M.timber.id}.))
     p+=lakeBreeze(p,time);
}
`
export const casterVertex=`
${windSection}
attribute vec4 pigment;
attribute vec2 receipt;
uniform float clock;
${machineTransform}
void main(){
 vec3 p=position,n=normal;
 engineTrack(p,n,receipt,clock);
 woodMotion(p,pigment,clock);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
export const pipeVertex=`
#ifdef TEST_PLANT
 uniform float clock;
#endif
#ifdef VINE
${leafProjector}
#else
${machineTransform}
${windSection}
#endif
#ifdef FLUME
${flumeVertex}
#endif
#ifdef STORES
uniform vec4 worksState;
uniform sampler2D foundryBounce,foundryGas,foundryLamp;
varying vec3 skyFill,sunFill,bulbFill;
vec3 stockFlux(sampler2D target,vec2 addr){
   vec3 encoded=textureLod(target,addr,.0).rgb;
   vec3 c=encoded*encoded;
   return .227*c/max(vec3(.023),1.-c);
}
#endif
attribute vec4 pigment;
attribute vec2 receipt;
varying vec3 wPoint,wNormal,occlusionTrack;
varying vec4 wPaint;
varying vec4 wTex;
varying vec4 setbacks;
attribute vec4 underSky,firstLight,lastLight;
void main(){
  occlusionTrack=vec3(1.);
  vec3 p=position;
  wNormal=normal;
  #ifdef VINE
    p=bladePoint(wNormal);
    wPaint=leafTint;
    wTex=vec4(specimenST,leafGuide.w,leafTint.w);
  #else
  vec2 turn;
  engineTrack(p,wNormal,receipt,clock,turn);
  if(receipt.x<-.5&&receipt.x>-6.5&&underSky.y>.5){
    vec2 h=vec2(turn.x*turn.x-turn.y*turn.y,2.*turn.x*turn.y);
    vec4 w=vec4(turn,h)*.005;
    vec2 mean=vec2(mod(underSky.w,16.),floor(underSky.w/16.))*(1./15.);
    vec2 power=mean+vec2(dot(firstLight-128.,w),dot(lastLight-128.,w));
    float ambient=underSky.x*(1./255.)+dot(underSky.yz-128.,w.xy);
    occlusionTrack=clamp(vec3(ambient,power),.0,1.);
  }
  woodMotion(p,pigment,clock);
  wPaint=vec4(pigment.rgb*(1./255.),pigment.a);
  #ifdef FLUME
    flume(p,wNormal,uv,wPaint,clock);
  #endif
  wTex=vec4(uv,receipt);
  ${stoneProjection}
  #if !defined(STORES) && !defined(POLISHED) && !defined(SIDING) && !defined(FLUME)
  ${dress}
  #endif
  #endif
  #ifdef STORES
    vec2 addr=receipt*vec2(1.,worksState.y);
    skyFill=stockFlux(foundryBounce,addr);
    sunFill=stockFlux(foundryGas,addr);
    bulbFill=stockFlux(foundryLamp,addr);
  #endif
  wPoint=p;
  #ifdef TEST_PLANT
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  #else
   vec3 delta=p+(vec3(${shoreline.x}.0,${shoreline.y},${shoreline.z}.0)-eye);
   float a=delta.x/R,si=sin(a*.5),rad=R-eye.y-delta.y;
   vPos=vec3(rad*sin(a),delta.y+2.*rad*si*si,delta.z);
   if(casting){
     gl_Position=shadowClip(vPos);depth=1.;
   }else{
     gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
     depth=1.+gl_Position.w;
     placeDepth();
   }
  #endif
}
`
const site=`
${valveUniforms}
precision highp sampler2DArray;
precision highp sampler2DShadow;
varying vec3 wPoint,wNormal,occlusionTrack;
varying vec4 wPaint,wTex;
varying vec4 setbacks;
uniform vec3 worksEye;
uniform vec4 siteMetric,worksState,arcLight,arcMetric;
uniform mat4 foundryFrame,quayProject;
uniform sampler2DShadow quaySun,toolSun;
uniform mat4 detailFrame;
uniform float closeRadius;
uniform sampler2DArray worksScan;
uniform sampler2D basinImage,foundryBounce,foundryGas,foundryLamp,foundryType,printedStock;
#ifdef WORKS_IMAGE
const bool worksMirror=true;
#else
uniform bool worksMirror;
#endif
uniform float switchTime;
#ifdef TEST_PLANT
#define filmDamp storm
uniform vec3 sun;
uniform float clock,storm,gold,day;
#else
#define filmDamp rainAir.y
#endif
${pigmentsGL()}
const float TAU_SITE=6.2831853;
const float K_PI=3.14159265;
float lim(float a){return clamp(a,0.,1.);}
float grit(vec2 p){
  vec3 c=fract(p.xyx*vec3(.1031,.1030,.0973));
  c+=dot(c,c.yzx+33.33);
  return fract((c.x+c.y)*c.z);
}
float crease(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(grit(i),grit(i+vec2(1.,0.)),f.x),
    mix(grit(i+vec2(0.,1.)),grit(i+1.),f.x),f.y);
}
float luminaire(vec3 col){return dot(col,vec3(.231,.693,.076));}
float pow5w(float v){float k=v*v;return v*k*k;}
float detailSun(vec3 pos,vec3 normal,float grazing,float large){
 if(closeRadius<=.0||large<.001||worksMirror)return large;
 vec3 off=pos-worksEye;
 float d=dot(off,off);
 if(d>=6.15)return large;
 float k=closeRadius;
 float offset=(.23+1.18*grazing)*6.3*k;
 vec3 s=(detailFrame*vec4(pos+normal*offset,1.)).xyz;
 s.z-=.031*k;
 vec2 q=vec2(.474,.217)*k;
 float fine=texture(toolSun,s+vec3(q,.0));
 #ifdef ECONOMY
 fine+=texture(toolSun,s-vec3(q,.0));
 fine*=.5;
 #else
 fine+=texture(toolSun,s-vec3(q,.0));
 fine+=texture(toolSun,s+vec3(-q.y,q.x,.0));
 fine+=texture(toolSun,s-vec3(-q.y,q.x,.0));
 fine*=.25;
 #endif
 return mix(min(fine,large),large,smoothstep(2.259,6.15,d));
}
float directPlant(vec3 pos,vec3 N,float diff){
  if(day<=.0001&&worksState.z<.5)return .0;
  float nl=lim(diff);
  float grazing=sqrt(max(.0,1.-nl*nl));
  float offset=(.414+1.115*grazing)*siteMetric.z;
  vec3 loc=(foundryFrame*vec4(pos+N*offset,1.)).xyz;
  if(any(greaterThan(abs(loc-.5),vec3(.499))))return 1.;
  loc.z-=.000018;
  vec2 delta=siteMetric.xy;
  #ifdef ECONOMY
    return detailSun(pos,N,grazing,texture(quaySun,loc));
  #else
    // A small kernel covers the projected penumbra of the sun. A
    // separate contact solution remains fixed under moving light.
    float vis=texture(quaySun,loc)*.25;
    vec3 k=vec3(delta,0.);
    vis+=texture(quaySun,loc+vec3(k.x*.961,k.y*.331,0.))*.1875;
    vis+=texture(quaySun,loc-vec3(k.x*.961,k.y*.331,0.))*.1875;
    vis+=texture(quaySun,loc+vec3(-k.x*.331,k.y*.961,0.))*.1875;
    vis+=texture(quaySun,loc-vec3(-k.x*.331,k.y*.961,0.))*.1875;
    return detailSun(pos,N,grazing,vis);
  #endif
}
${shopMedium}
float insideWorks(vec3 p){
 float main=(1.-smoothstep(10.407,11.281,abs(p.x)))*(1.-smoothstep(24.81,25.67,abs(p.z)));
 return max(roomAir(p),main*(1.-smoothstep(11.18,12.,p.y-.425*(10.9-abs(p.x)))));
}
float inPorch(vec3 p){
 float main=(1.-smoothstep(10.042,13.086,abs(p.x)))*(1.-smoothstep(24.5,31.211,abs(p.z)));
 return max(roomAir(p),main*(1.-smoothstep(10.83,12.74,p.y-.425*(10.9-abs(p.x)))));
}
vec3 skyWorks(vec3 dir){
 float above=smoothstep(-.09,.87,dir.y);
 vec3 v=mix(vec3(.864,.894,.959),vec3(.334,.554,.886),above);
 float phase=lim(dot(dir,sun));
 v+=vec3(1.,.842,.638)*(.57*pow(phase,6.)+2.03*pow(phase,72.)+33.*pow(phase,1056.));
 v=mix(v,vec3(.081,.109,.094),1.-smoothstep(-.046,.023,dir.y));
 vec3 sky=v*mix(.022,1.,day)*(1.-.68*storm);
 if(arcLight.w>.0){
   float peak=lim(dot(dir,arcLight.xyz));
   sky+=vec3(.617,.753,1.07)*arcLight.w*(.718+1.434*peak*peak+5.371*pow(peak,29.))*smoothstep(-.24,.09,dir.y);
 }
 return sky;
}
vec3 tintedSun(){
 return mix(vec3(1.258,1.006,.729),vec3(1.463,.821,.366),gold*gold);
}
${rose}

// The lightning field borrows the local comparison sampler. Trace the
// true arched lights, sashes, branches and pieces of machinery. The
// channel is broader than the sun and the sky remains luminous outside
// its hard footprint, even on the back of the masonry.
const vec3 arcTint=vec3(.617,.753,1.07);
float arcShade(vec3 p,vec3 n){
  float delta=arcMetric.z;
  float normal=clamp(dot(n,arcLight.xyz),.0,1.);
  vec3 st=(detailFrame*vec4(p+n*(1.371-.988*normal)*delta,1.)).xyz;
  if(any(greaterThan(abs(st-.5),vec3(.499))))return 1.;
  st.z-=.000024;
  vec3 u=vec3(arcMetric.xy*vec2(1.472,.668),.0);
  float v=texture(toolSun,st)*.388;
  v+=.153*(texture(toolSun,st+u)+texture(toolSun,st-u));
  u=vec3(-u.y,u.x,.0);
  v+=.153*(texture(toolSun,st+u)+texture(toolSun,st-u));
  return v;
}
vec3 strikeLight(vec3 p,vec3 n){
  if(arcLight.w<=.0||dot(n,arcLight.xyz)<.0)return vec3(.0);
  return arcTint*(arcLight.w*arcShade(p,n))*litThrough(p,arcLight.xyz,.0137);
}

${sampleAir}
vec3 siteMist(vec3 rgb,vec3 p,vec3 I,float d){
 float envelope=inPorch(worksEye);
 if(d<.154||envelope<.002||worksMirror)return rgb;
 float span=min(d,52.);
 float direction=lim(dot(I,sun));
 float depth=1.-exp(-.01028*span);
 float scatter=(.168+.712*direction+1.091*pow(direction,9.));
 float daylight=day*(1.-.881*storm);
 vec3 energy=tintedSun()*vec3(1.158,1.091,.826)*(daylight*scatter)
    +vec3(1.,.567,.212)*(.216*(1.-daylight));
 vec3 glowIn=mix(vec3(.012,.026,.061),vec3(.056,.069,.097),day);
 if(arcLight.w>.0){
    float toward=lim(dot(I,arcLight.xyz));
    energy+=arcTint*(arcLight.w*(.552+.731*toward+2.741*pow(toward,8.)));
    glowIn+=arcTint*arcLight.w*.17;
 }
 float thickness=densityThrough(I,d);
 float optical=thickness*.01867;
 vec3 halo=(1.-exp(-optical))*energy;
 return rgb*(1.-depth*.803*envelope)+envelope*(glowIn*depth+halo);
}
mat3 plantFrame(vec3 N,vec3 dp,vec3 dq,vec2 dx,vec2 dy) {
 vec3 a=cross(dq,N),b=cross(N,dp);
 vec3 t=a*dx.x+b*dy.x,v=a*dx.y+b*dy.y;
 return mat3(t*inversesqrt(max(dot(t,t),1.e-23)),v*inversesqrt(max(dot(v,v),1.e-23)),N);
}
`
const film=`
vec3 testPrint(vec3 c){
 c=clamp(c,vec3(0.),vec3(19.));
 vec3 m=c*(2.491*c+.112)/(c*(2.343*c+.694)+.157);
 return pow(clamp(m,vec3(.0),vec3(1.)),vec3(.474));
}
void exposePlant(vec3 c,float alpha,vec3 eyeRay,float d){
 vec3 col=siteMist(max(vec3(.0),c),wPoint,eyeRay,d)*worksState.x*(1.+.553*day*inPorch(worksEye));
 #ifdef TEST_PLANT
    gl_FragColor=vec4(worksMirror?col:testPrint(col),alpha);
 #else
    col=sqrt(col);
    finish(atmos(col,vPos),alpha);
 #endif
}
`
const material=`
#ifdef POLISHED
uniform sampler2D millPond,displacementField,leafCast;
uniform vec4 driftBox;
uniform vec4 waterWindow;
uniform vec4 capillary[12],capillaryBox;
uniform int capillaryCount;
vec2 surfaceTension(vec2 xz,float aa){
  // The shortest capillary ripples are finer than the 31 mm bed.
  // Track their first crests analytically, above the slower solver.
  if(aa>.043||capillaryCount==0||any(lessThan(xz,capillaryBox.xy))||any(greaterThan(xz,capillaryBox.zw)))return vec2(.0);
  vec2 tilt=vec2(.0);
  for(int j=0;j<12;j++){
    if(j>=capillaryCount)break;
    vec4 centre=capillary[j];
    vec2 offset=xz-centre.xy;
    float r=length(offset),age=centre.z;
    float pulse=r-.018-.429*age;
    if(pulse>.071||pulse<-.158)continue;
    float sigma=pulse/(.017+.063*age);
    float crest=cos(pulse*(186.+39.*pulse)-1.427-6.85*age);
    float fall=exp(-sigma*sigma*.56-3.21*age);
    float slope=.147*crest*fall*smoothstep(.0,.011,r)*centre.w;
    tilt+=offset*(slope/max(.001,r));
  }
  return tilt*(1.-smoothstep(.012,.042,aa));
}
vec2 slopeOfFilm(vec2 xz,float wetness,float aa){
  if(waterWindow.z<=.0||wetness<.01)return vec2(0.);
  vec2 uv=(xz-waterWindow.xy)*waterWindow.z;
  vec2 margin=min(uv,1.-uv);
  float edge=smoothstep(.012,.143,min(margin.x,margin.y));
  if(edge<.001)return vec2(.0);
  vec4 field=textureLod(displacementField,uv,.0)*255.-128.;
  // 31 codes per mm across two cells spaced 31.25 mm apart.
  vec2 slopes=mix(field.ba,field.rg,waterWindow.w)*.000516129;
  return (slopes+surfaceTension(xz,aa))*edge*wetness;
}
#define PUMP_TREAD 1
${treadShader.replaceAll("hash(","grit(").replaceAll("noise(","crease(")}
#undef PUMP_TREAD
#endif
${needles}
${instrumentResponse}
const vec3 neutral[12]=vec3[](
 vec3(.528,.427,.338),vec3(.281,.262,.221),vec3(.647,.575,.488),vec3(.514,.494,.447),
 vec3(.232,.284,.191),vec3(.240,.221,.189),vec3(.481,.460,.421),vec3(.374,.221,.122),
 vec3(.428,.402,.359),vec3(.308,.267,.209),vec3(.388,.334,.234),vec3(.549,.400,.344));
struct Skin{
 vec3 base;
 vec3 normal;
 float rough;
 float metal;
 float water;
 float cavity;
};
#ifdef STORES
uniform sampler2DArray kitPaint,kitSkin;
varying vec3 skyFill,sunFill,bulbFill;
#endif
${inlaidWalk}
${trafficMarks}
${fractureField}
${laidBrick}
${porous}
Skin siteSample(vec3 p,vec3 normW,vec3 V,float distance,int code){
 #ifdef STORES
   vec3 texcoord=vec3(wTex.xy,floor(wPaint.a+.5));
   vec4 paint=texture(kitPaint,texcoord);
   vec4 bumps=texture(kitSkin,texcoord);
   mat3 frame=plantFrame(normW,dFdx(p),dFdy(p),dFdx(wTex.xy),dFdy(wTex.xy));
   vec2 xy=(bumps.xy-.50196)*1.758;
   vec3 shadeN=normalize(frame*vec3(xy,sqrt(max(.033,1.-dot(xy,xy)))));
   vec3 dye=paint.rgb*wPaint.rgb;
   float rough=clamp(bumps.z*.961+.027,.086,.968);
   float metal=lim(bumps.a*.967);
   float cavity=mix(.272,1.,paint.a);
   return Skin(max(vec3(.002),dye*dye),shadeN,rough,metal,.0,cavity);
 #else
 vec4 ink=inks[code];
 int layer=clamp(int(ink.x+.5),0,11);
 vec2 uv=wTex.xy;
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 mat3 frame=plantFrame(normW,dFdx(p),dFdy(p),dx,dy);
 // An engraved plate has a dedicated sheet. Its -1 layer must be
 // handled before clamping to the masonry and randomising each brick's
 // coordinates. The clock hands use these same unmodified addresses.
 if(code==${M.chart.id}){
   vec2 local=vec2(p.x+.279*p.z,p.y-.321*p.x+.592*p.z);
   float age=luminaire(texture(worksScan,vec3(local*vec2(.173,.191),3.)).rgb);
   vec2 worn=texture(worksScan,vec3(local*1.563,18.)).rg-.5;
   vec3 base=vec3(1.),surface=normalize(frame*vec3(worn*.117,1.));
   float r=.356;
   printChart(base,surface,r,frame,uv,dx,dy,p,age);
   return Skin(max(vec3(.003),base*base),surface,r,.04,.0,.982);
 }
 #ifndef POLISHED
 #ifndef SIDING
 ${stitches}
 if(code==${M.potting.id})return bedSoil(frame,V,uv,dx,dy);
 if(code==${M.twill.id}){
   // Faded herringbone across the yoke and sleeves. The little wales
   // are tilted so light grazes them from opposite directions.
   vec2 cm=uv*142.;
   float angle=sign(sin(3.1*cm.x));
   vec2 warp=vec2(cm.x*.832-angle*.54*cm.y,cm.y*.633);
   vec2 fp=(abs(dx)+abs(dy))*142.;
   float thread=1.-smoothstep(.033,.167,max(fp.x,fp.y));
   float cord=1.-smoothstep(.19,.53,max(fp.x,fp.y));
   vec2 weft=sin(warp*vec2(13.49,27.131));
   float stitch=sin(6.29*(1.773*cm.x-cm.y*.61*angle))*cord;
   vec2 u=uv*2.919;
   vec3 rough=textureGrad(worksScan,vec3(u,6.),dx*2.919,dy*2.919).rgb;
   vec2 roughN=textureGrad(worksScan,vec3(u,18.),dx*2.919,dy*2.919).xy-.5;
   float salt=crease(cm*1.172);
   float mottled=crease(cm*.17+.131*salt);
   float stain=smoothstep(.566,.83,.75*mottled+.25*salt);
   float fibres=.048*stitch+(.106*weft.x+.117*weft.y)*thread;
   float glint=pow5w(1.-lim(dot(normW,V)));
   vec3 dye=wPaint.rgb*clamp(.663+.486*luminaire(rough)+.179*salt+fibres,.527,1.401);
   dye*=1.-.321*stain;
   dye+=vec3(.147,.146,.139)*glint;
   vec2 n=roughN*.413+vec2(.1,-.099)*stitch+weft*.154*thread;
   return Skin(dye*dye,normalize(frame*vec3(n,1.)),.794-.262*stain,.0,.0,.917+.063*mottled);
 }
 if(code==${M.tuft.id}){
   // Residual knots, low-pile tracks, one-way grazing sheen and a finer
   // crossed thread. Fade each thread independently across a pixel.
   vec2 knot=vec2(${5.65*bedWidth/2048},11.17);
   vec2 p=uv*knot;
   vec2 seams=vec2(281.,312.)*6.283185*p;
   vec2 footprint=fwidth(seams);
   vec2 warp=cos(seams)*(1.-smoothstep(vec2(1.1),vec2(3.1),footprint));
   vec2 fibre=p*1.47;
   vec2 selvedge=knot*1.47;
   vec3 wool=textureGrad(worksScan,vec3(fibre,6.),dx*selvedge,dy*selvedge).rgb;
   vec2 bend=textureGrad(worksScan,vec3(fibre,18.),dx*selvedge,dy*selvedge).rg-.5;
   float f=crease(p*4.671);
   float grain=crease(p*81.);
   float fleck=crease(p*151.);
   float fade=smoothstep(.27,.81,.37*f+.43*grain+.31*luminaire(wool));
   vec3 dye=textureGrad(printedStock,uv+.000285*(bend+vec2(grain,fleck)-.5),dx,dy).rgb;
   float stain=smoothstep(.619,.821,.52*f+.63*crease(p*8.318));
   dye=mix(dye,vec3(.57,.476,.378),.084+.21*fade);
   float thread=.123*warp.x+.159*warp.y+.21*grain+.13*fleck;
   dye*=clamp(.507+.433*luminaire(wool)+thread,.531,1.234);
   float shine=pow5w(1.-lim(dot(normW,V)));
   dye*=1.-.382*stain;
   dye+=shine*vec3(.112,.088,.063);
   vec3 n=normalize(frame*vec3(.491*bend+warp*.211,1.));
   return Skin(dye*dye,n,.876,.0,.0,.873+.12*fade);
 }
 if(code==${M.braid.id}){
   // Three laid cords, finer fibres counter-twisted around each cord.
   float course=uv.x*3.+uv.y*4.71;
   float fine=uv.x*19.-uv.y*13.47;
   float aa=length(dx)+length(dy);
   float detail=1.-smoothstep(.035,.127,aa);
   float nap=1.-smoothstep(.005,.029,aa);
   float dip=cos(6.2831853*course);
   float edge=sin(6.2831853*course);
   float grooves=pow(lim(dip*.5+.5),3.)*detail;
   float fuzz=sin(6.2831853*fine+1.64*edge)*nap;
   vec2 b=vec2(-.538,-.438)*detail*edge+vec2(.127,-.079)*fuzz;
   vec3 n=normalize(frame*vec3(b,.915));
   float dirt=textureGrad(worksScan,vec3(uv*.091,6.),dx*.091,dy*.091).r;
   float dry=clamp(.791+.426*dirt-.264*grooves+.061*fuzz,.381,1.19);
   vec3 pigment=wPaint.rgb*dry;
   return Skin(pigment*pigment,n,.729,.0,.0,.959-.346*grooves);
 }
 if(code==${M.ringSkin.id}){
   vec3 ink=textureGrad(printedStock,uv,dx,dy).rgb*wPaint.rgb;
   vec2 co=uv*vec2(${bedWidth*.001},${bedHeight*.001});
   float t=abs(fract(uv.x*${bedWidth/512})-.5);
   float tape=1.-smoothstep(.086,.096,t);
   vec4 worn=textureGrad(worksScan,vec3(co*2.087,6.),dx*6.,dy*6.);
   vec2 rub=textureGrad(worksScan,vec3(co*2.087,18.),dx*6.,dy*6.).rg-.5;
   float grain=crease(co*158.);
   float ck=crease(co*vec2(37.,114.));
   float line=crease(co*vec2(13.,534.));
   float d=luminaire(worn.rgb);
   float edge=1.-smoothstep(.004,.017,abs(t-.093));
   float cuts=crease(co*vec2(176.,29.));
   float scrape=smoothstep(.653,.784,.337*d+.214*ck+.36*line+.131*grain+.073*edge);
   float tar=smoothstep(.698,.806,.374*cuts+.303*(1.-d)+.198*grain+.272*ck);
   ink=mix(ink,vec3(.803,.598,.391),scrape*.727);
   ink*=.731+.295*d+.172*grain-.147*edge-.581*tar;
   ink-=min(ink,vec3(.018,.031,.038)*tape*(.547+.39*grain));
   vec2 grainy=rub*(.161+.476*scrape)+vec2(.067,.089)*(ck-.5);
   float rough=.478+.174*worn.a-.324*tape-.128*filmDamp;
   return Skin(ink*ink,normalize(frame*vec3(grainy,1.)),rough,.028+.074*tape,.026,.98-.22*edge);
 }
 #endif
 if(code==${M.bract.id}){
   float t=uv.y;
   float aa=length(dx)+length(dy);
   vec3 dye=wPaint.rgb;
   // Tight spirals in the inflorescence with yellow tips and cooler
   // green at the base. Each cell throws its own tiny penumbra.
   if(uv.x>1.5&&uv.x<3.5){
      vec2 k=vec2(uv.x*13.+t*9.,t*16.-uv.x*8.);
      vec2 g=fract(k)-.5;
      float lod=1.-smoothstep(.018,.068,aa);
      float fringe=lod*smoothstep(.264,.519,length(g));
      vec3 h=normalize(frame*vec3(g*.897*lod,1.));
      vec3 c=mix(vec3(.817,.839,.434),dye,smoothstep(.0,.29,t));
      c=mix(c,vec3(.982,.913,.694),.457*smoothstep(.314,.983,t));
      return Skin(c*c*(1.-.258*fringe),h,.564,.0,.0,.9-fringe*.333);
   }
   bool small=uv.x>3.5;
   float u=uv.x-(small?4.5:.5);
   float edge=abs(u)*2.;
   float feather=1.-smoothstep(.009,.036,aa);
   float vein=1.-smoothstep(.006,.019+aa,abs(u));
   float zone=(t-edge*(.227+.138*t))*10.+.158*sin(21.*t)+.19*sin(7.*u+2.4*t);
   float thread=sin(zone*13.7+.48*sin(19.28*u));
   float side=(1.-smoothstep(.011,.051+aa*3.,abs(fract(zone)-.5)))*feather*(1.-edge*edge);
   float f=crease(uv*126.);
   float stria=thread*feather*(1.-vein);
   float mid=vein*(1.-smoothstep(.614,.942,t));
   vec2 warp=vec2(sign(u)*(mid*.286+side*.104),stria*.067+side*.093);
   vec3 h=normalize(frame*vec3(warp+(f-.5)*feather*.091,1.));
   vec3 base=small?vec3(.693,.17,.263):vec3(.64,.704,.261);
   float collar=1.-smoothstep(-.217,.453,t);
   vec3 lip=mix(dye,vec3(1.,.956,.867),.226*smoothstep(.79,1.,edge)+.174*mid);
   lip=mix(lip,base,collar);
   float grain=.913+.136*f+.043*stria+.095*side;
   return Skin(lip*lip*grain,h,small?.49:.301+.123*f,.0,.0,1.-.335*collar);
 }
 if(code==${M.canvas.id}||code==${M.drill.id}){
   bool heavy=code==${M.canvas.id};
   bool travel=!heavy&&wPoint.z< -25.7;
   vec2 dims=heavy?vec2(2.39,1.91):(travel?vec2(.873,1.131):vec2(.626,.361));
   vec2 s=uv*dims;
   vec2 rim=min(uv,1.-uv)*dims;
   float edge=min(rim.x,rim.y);
   float aa=max(.00019,.38*(length(dx*dims)+length(dy*dims)));
   float hem=heavy?.038:.017;
   float selvedge=1.-smoothstep(hem-aa,hem+aa,edge);
   float welt=1.-smoothstep(.0012,.0041+aa,abs(edge-hem));
   float along=(rim.x<rim.y?s.y:s.x);
   float line=1.-smoothstep(.00051,.00127+aa,abs(edge-.74*hem));
   float stitches=smoothstep(-.21,.112,sin(along*676.))*line*(1.-smoothstep(.0016,.0058,aa));
   float water=crease(s*vec2(2.83,2.372)+.314*crease(s*11.1));
   float stain=smoothstep(.541,.856,water+.12*crease(s*27.81));
   float salt=crease(s*63.3);
   vec2 weave=s*(heavy?vec2(448.,511.):vec2(693.,711.));
   vec2 threads=sin(weave*6.2831853);
   vec2 footprint=fwidth(weave);
   float fine=1.-smoothstep(.183,.486,max(footprint.x,footprint.y));
   float nap=dot(threads,vec2(.093,.131))*fine;
   vec3 canvas=textureGrad(worksScan,vec3(s*1.326,6.),dx*dims*1.326,dy*dims*1.326).rgb;
   vec2 twist=textureGrad(worksScan,vec3(s*1.326,18.),dx*dims*1.326,dy*dims*1.326).rg-.5;
   float stripe=(1.-smoothstep(.013-aa,.017+aa,abs(rim.y-.141)))+
      (1.-smoothstep(.0026,.0048+aa,abs(rim.y-.173)));
   float band=1.-smoothstep(.004-aa,.0063+aa,abs(rim.x-.064));
   if(travel){
     vec2 rule=abs(fract(s*7.43+.5)-.5)/7.43;
     float check=min(rule.x,rule.y);
     float pinstripe=1.-smoothstep(.0009,.002+aa,abs(check-.018));
     float sett=1.-smoothstep(.007,.011+aa,check);
     float rib=smoothstep(.002,.005+aa,abs(check-.006));
     stripe=pinstripe+sett;
     band=.341*sett*rib+.214*pinstripe;
     stripe*=.517;
   }
   vec3 marking=heavy?vec3(.096,.196,.208):vec3(.81,.721,.569);
   float uniformity=.762+.214*salt-.52*stain;
   vec3 cloth=mix(wPaint.rgb,marking,uniformity*lim(heavy?stripe:band+.491*stripe));
   float bleach=.044+.086*(1.-smoothstep(.06,.33,edge));
   cloth=mix(cloth,vec3(.856,.76,.601),bleach);
   cloth*=clamp(.672+.624*luminaire(canvas)+.091*salt+nap*.77,.672,1.22);
   cloth*=1.-.374*stain-.134*selvedge-.093*welt;
   cloth+=.154*stitches;
   float fuzz=pow5w(1.-lim(dot(normW,V)));
   cloth+=vec3(.089,.086,.078)*fuzz;
   vec2 push=twist*.321+threads*.124*fine;
   vec3 shadeN=normalize(frame*vec3(push,1.));
   return Skin(cloth*cloth,shadeN,.814-.189*stain,.004,.0,.916+.073*salt);
 }
 if(code==${M.faience.id}||code==${M.letterpress.id}||code==${M.porcelain.id}){
   vec3 pigment=textureGrad(printedStock,uv,dx,dy).rgb*wPaint.rgb;
   vec2 local=vec2(p.x+p.z*.511,p.y+p.x*.177);
   vec3 salt=texture(worksScan,vec3(local*.978,6.)).rgb;
   vec3 brown=texture(worksScan,vec3(local*.362,3.)).rgb;
   float patina=luminaire(salt);
   vec2 brush=(texture(worksScan,vec3(local*.47,18.)).xy-.5);
   if(code==${M.faience.id}){
     // A turned lip in the fired glaze, worn edges and flecks where
     // salt in the bedding has lifted the colour down to the clay.
     vec2 tile=fract((vec2(-p.x,p.y)-vec2(6.588,3.773))/.1825);
     vec2 edge=min(tile,1.-tile);
     float dt=min(.537,max(length(dx),length(dy))*37.88);
     float t=min(edge.x,edge.y);
     float wear=(1.-smoothstep(.012,.034+dt*.7,t))*(1.-dt);
     float chip=smoothstep(.67,.77,patina*.363+.83*luminaire(brown)+.287*wear);
     vec3 raw=mix(vec3(.34,.234,.162),salt,.47);
     vec3 colour=mix(pigment,raw,chip*.848);
     colour*=.787+patina*.317+.093*luminaire(brown);
     vec2 rim=sign(tile-.5)*(1.-smoothstep(vec2(.009),vec2(.029+dt*.28),edge))*(1.-dt);
     vec3 bump=normalize(frame*vec3(.178*rim+brush*.143,1.));
     float rough=clamp(.397-.176*patina+.41*chip+.071*wear,.183,.778);
     return Skin(colour*colour,bump,rough,.026,.0,1.-wear*.162);
   }
   if(code==${M.porcelain.id}){
     // Rust through the fired face in tiny pits and abrasion around
     // each screw. The message remains legible in hard grazing light.
     float grain=crease(local*89.72);
     float fleck=crease(local*229.68);
     float eaten=smoothstep(.733,.886,grain*.37+.29*fleck+.476*luminaire(brown));
     vec3 crust=mix(vec3(.214,.143,.082),vec3(.582,.253,.106),.69*patina+.31*grain);
     vec3 exposed=mix(pigment*(.791+.277*patina+.191*luminaire(brown)),crust,eaten);
     vec3 gn=normalize(frame*vec3(brush*(.104+.691*eaten),1.));
     return Skin(exposed*exposed,gn,.28+.196*patina+.36*eaten,.057,.0,.973-.32*eaten);
   }
   float marks=.894+.186*patina-.073*(1.-brown.g);
   vec3 faded=mix(pigment,brown,.037)*marks;
   return Skin(faded*faded,normalize(frame*vec3(brush*.64,1.)),.687+.168*patina,.0,.0,.98);
 }
 #endif
 vec3 view=vec3(dot(V,frame[0]),dot(V,frame[1]),max(.146,dot(V,normW)));
 #if !defined(POLISHED) && !defined(SIDING)
 Brick fired;
 if(layer==0)fired=layCourse(p,normW,uv,dx,dy,view);
 #endif
 #ifdef POLISHED
 mat2 flagFrame=mat2(1.);
 vec2 span=vec2(1.),flagZero=vec2(.0);
 float firing=.5;
 if(layer==1){
   flagFrame=selectFlag(uv,flagZero,span,firing);
   view.xy=flagFrame*view.xy*span;
   dx=flagFrame*dx*span;
   dy=flagFrame*dy*span;
   uv=flagZero+flagFrame*(fract(4.*uv)-.5)*(.25*span);
 }
 #endif
 #ifndef ECONOMY
 if(distance<14.1&&ink.w>.005&&view.z<.933){
   float scale=(1.-smoothstep(8.,14.1,distance))*ink.w;
   vec2 travel=view.xy*scale/(.14+view.z);
   float f=clamp(length(travel)*177.,.142,1.);
   // Two taps near a perpendicular ray, additional samples where the
   // eye actually sees the side of a brick or the lip of a tile.
   float layers=3.+floor(9.*f),dz=1./layers;
   vec2 delta=travel*dz;
   vec2 h=uv+travel*.402;
   float above=1.,lastGap=0.;
   for(int j=0;j<13;j++){
     float t=textureGrad(worksScan,vec3(h,float(layer+12)),dx,dy).b;
     #if !defined(POLISHED) && !defined(SIDING)
     if(layer==0)t=lim(t+fired.bias);
     #endif
     float gap=above-t;
     if(gap<=.0){h+=delta*lim(-gap/(lastGap-gap+.00001));break;}
     lastGap=gap;
     h-=delta;
     above-=dz;
   }
   uv=h;
 }
 #endif
 vec4 tex;
 vec3 micro;
 #ifdef POLISHED
 // Across a change of address, anisotropic drivers can still mix a
 // neighbouring tile into alternate pixels. Use a continuous explicit
 // footprint only in the two-pixel strip around that boundary.
 vec2 seam=.5-abs(fract(wTex.xy*4.)-.5);
 float gradient=max(length(dx),length(dy));
 if(layer==1&&min(seam.x,seam.y)<8.*gradient){
    float mip=max(.0,log2(float(textureSize(worksScan,0).x)*gradient));
    tex=textureLod(worksScan,vec3(uv,1.),mip);
    micro=textureLod(worksScan,vec3(uv,13.),mip).rgb;
 }else
 #endif
 {
    tex=textureGrad(worksScan,vec3(uv,float(layer)),dx,dy);
    micro=textureGrad(worksScan,vec3(uv,float(layer+12)),dx,dy).rgb;
 }
 #if !defined(POLISHED) && !defined(SIDING)
 if(layer==0)micro.b=lim(micro.b+fired.bias);
 #endif
 vec3 ratio=tex.rgb/neutral[layer];
 float relief=clamp(ink.w*112.,.048,1.04);
 // Tangent-space neutral measured from the decoded scans. The
 // sandstone, wire-cut brick and painted slab have non-zero DC tilt.
 vec2 neutralXY=layer==2?vec2(.678,.677):layer==0?vec2(.377,.395):layer==5?vec2(.451,.463):vec2(.502);
 vec2 deviation=(micro.xy-neutralXY)*((layer==2?.881:1.452)*relief);
 #ifdef POLISHED
 deviation=transpose(flagFrame)*deviation;
 #elif !defined(SIDING)
 if(layer==0)deviation*=fired.signUv;
 #endif
 vec3 surface=normalize(frame*vec3(deviation,sqrt(max(.113,1.-dot(deviation,deviation)))));
 float r=clamp(ink.y*(.56+.592*tex.a)+.08*(.561-micro.b),.094,.968);
 vec3 base=wPaint.rgb;
 vec2 weather=p.xz+vec2(p.y*.348,p.y*.257);
 vec3 dyed=mix(vec3(luminaire(ratio)),ratio,layer==0?.721:.24);
 float variation=ink.z>.457?.284:layer==4?.488:.901;
 if(layer==8)variation=code==${M.teak.id}?.342:code==${M.paint.id}?.611:.724;
 base*=clamp(mix(vec3(1.),dyed,variation),.34,1.927);
 float oxide=0.;
 float metal=ink.z;
 float nearGround=1.-smoothstep(.0,.813,p.y);
 float vertical=1.-abs(normW.y);
 vec2 dirt=vec2(p.x+p.z*.331,p.y+p.z*.057);
 if(abs(normW.x)>.698)dirt.x=p.z;
 if(abs(normW.y)>.689)dirt=p.xz;
 vec3 macro=texture(worksScan,vec3(dirt*vec2(.173,.191),3.)).rgb;
 float stain=luminaire(macro);
 float aging=.775+.364*stain;
 float cavity=clamp(.754+.41*micro.b,.656,1.);
 base*=mix(1.,aging,ink.z>.801?.414:1.);
 if(code==${M.rack.id}){
    // Backing board centres use a 34 mm pitch. Filter the small holes
    // through a pixel footprint so distant rows cannot scintillate.
    vec2 reg=uv/.034;
    vec2 p=fract(reg)-.5;
    float r0=length(p);
    float aa=.627*max(length(dx),length(dy))/.034;
    float sharp=1.-smoothstep(.144,.518,aa);
    float size=.109;
    float hole=1.-smoothstep(size-aa-.005,size+aa+.005,r0);
    float eyelet=(1.-smoothstep(.02,.055+aa,abs(r0-size)))*sharp;
    hole=mix(.037,hole,sharp);
    base=mix(base,vec3(.533,.452,.323),eyelet*.531);
    base*=1.-hole*.86;
    cavity*=1.-hole*.716;
    metal=mix(metal,.519,eyelet*.718);
    surface=normalize(surface+frame*vec3(p*.713/max(.01,r0)*eyelet,.0));
 }
 if(code==${M.betula.id}){
   // Horizontal lenticels, splits and strips of old silver bark.
   // Grain stays local to a branch so it survives the first fork.
   vec2 c=wTex.xy*.79;
   vec2 e=fwidth(c);
   float k=crease(c*vec2(16.1,4.3)+.227*stain);
   float rip=crease(c*vec2(37.,11.9)+k*.52);
   float age=1.-smoothstep(.92,2.59,p.y);
   float scale=1.-smoothstep(.004,.021,e.y);
   float paper=crease(c*vec2(7.11,46.)+.421*rip);
   float slit=crease(c*vec2(14.,128.)+vec2(k*2.,paper*.23));
   float lenticel=smoothstep(.75,.88,slit+.15*(rip-.55))*scale;
   float scar=smoothstep(.66,.81,k*.714+rip*.347+age*.176);
   vec3 rind=mix(base,vec3(.194,.134,.073),scar*.917);
   rind*=.797+.35*paper+.082*rip;
   rind=mix(rind,vec3(.151,.134,.128),lenticel*.914);
   vec3 algae=vec3(.267,.3,.133);
   rind=mix(rind,algae,age*smoothstep(.363,.657,stain+.113*paper)*.713);
   return Skin(rind*rind,surface,.738+.186*scar,.0,.0,cavity*(1.-.173*lenticel));
 }
 if(layer==4||layer==7||layer==5||layer==10){
   float crust=texture(worksScan,vec3(uv*2.318,7.)).r;
   float pepper=.474*crease(uv*53.197)+.526*crease(uv*113.171);
   float edge=.133*pepper+.101*crease(uv*6.86)+.27*(1.-stain)+.366*(1.-micro.b)+.188*(.55-crust);
   float coefficient=(1.-smoothstep(.14,.937,metal));
   oxide=coefficient*smoothstep(.524,.683,edge+nearGround*.052);
   base=mix(base,vec3(.354,.171,.076)*(.771+.41*ratio)*(.68+.821*crust),oxide);
   metal*=1.-.898*oxide;
   r=mix(r,.79,oxide);
 }else if(layer==0||layer==2||layer==3||layer==6){
   float leaks=crease(dirt*vec2(1.348,.324)+.611*stain);
   float salt=smoothstep(.721,.86,leaks+.157*(stain-.51));
   base*=1.-.281*vertical*leaks-.167*nearGround;
   base+=vec3(.142,.136,.111)*salt*(1.-nearGround);
   #if !defined(POLISHED) && !defined(SIDING)
   if(layer==0)firingMarks(fired,wTex.xy,deviation,micro.b,tex.a,stain,base,r,cavity);
   #endif
 }
 #ifdef SIDING
 if(code==${M.pitch.id}||code==${M.enamelWay.id}){
   // The broad worn bands follow the steering arc. Tyre paths shift
   // outwards as the delivery lane begins to widen into the main road.
   vec2 q=wTex.xy*2.25;
   float near=1.-smoothstep(21.,64.,distance);
   float neck=1.-smoothstep(.0,18.,q.y);
   float track=abs(abs(q.x)-1.755-.189*neck+.102*sin(.316*q.y+.106*q.x));
   float path=1.-smoothstep(.089,.416,abs(track-.776));
   float spots=crease(p.xz*2.41+vec2(stain,.33*stain));
   float repair=crease(p.xz*vec2(.322,.871)+.156*spots);
   float grind=crease(p.xz*66.13);
   float fine=crease(p.xz*129.);
   float grit=(grind*.627+.373*fine-.5)*near;
   float scuff=.35*spots+.243*repair+.221*stain+.216*grind;
   float joints=1.-smoothstep(.0,.037+.075*(1.-near),abs(q.x+.027*sin(q.y*1.54)+.057*grit));
   if(code==${M.enamelWay.id}){
     float intact=smoothstep(.284,.496,scuff+.128*grit-.083*path);
     base=mix(vec3(.233,.227,.21),base,intact);
   }else{
     base*=.914+.257*repair+.112*spots+.57*grit-.158*path-.223*joints;
     base+=vec3(.133,.121,.086)*smoothstep(2.941,3.77,abs(q.x)+.259*grit);
   }
   float water=filmDamp*smoothstep(.314,.696,scuff+.043*path+.193*filmDamp);
   base*=1.-.41*water;
   r=mix(r-.116*path,.121+.116*tex.a,water);
   surface=normalize(mix(surface,normW,water*.852));
   return Skin(max(vec3(.002),base*base),surface,r,.0,water,cavity);
 }
 #endif
 float moisture=.0;
 #ifdef POLISHED
 if(code==${M.floor.id}&&normW.y>.91&&abs(p.y)<.046){
    if(p.z>25.206)apronFinish(p,normW,max(length(dx),length(dy)),micro.b,stain,base,r,surface,moisture);
    wetQuay(p,normW,dx,dy,micro.b,stain,distance,base,r,surface,moisture,cavity);
 #else
 if(p.z>25.206&&p.z<50.43&&normW.y>.91&&code==${M.floor.id}){
   apronFinish(p,normW,max(length(dx),length(dy)),micro.b,stain,base,r,surface,moisture);
 #endif
 }else if(normW.y>.94&&abs(p.y)<.055&&(layer==1||layer==9)){
  #ifdef POLISHED
  float defect=0.;
  if(layer==1){
    float aa=clamp(.83*max(length(dx),length(dy)),.000214,.085);
    vec2 plan=(floor(wTex.xy*4.)+.5)*.25+transpose(flagFrame)*((uv-flagZero)/span);
    vec2 at=vec2(plan.x,-plan.y)*2.;
    float variety=1.-smoothstep(.022,.106,aa);
    float shade=(firing-.5)*variety;
    base*=vec3(1.)+vec3(.163,.21,.273)*shade;
    float runoff=crease(at*.368+3.62)*.44+.261*stain+.118*micro.b+.181*crease(at*3.815);
    float oxide=smoothstep(.57,.77,runoff);
    base=mix(base,base*vec3(.793,.606,.48),oxide);
    r+=shade*.087;
    vec2 undoX=transpose(flagFrame)*(dx/span);
    vec2 undoY=transpose(flagFrame)*(dy/span);
    float border=inlay(at,micro.b,stain,tex.a,deviation,aa,base,surface,r,cavity);
    // The inlaid wash has its own bedding and smaller tile joints.
    // Do not cut or flood it along the neighbouring half-metre grid.
    micro.b=mix(micro.b,.49+.187*(stain-.5),border);
    if(distance<19.&&border<.999){
      vec2 index=floor(wTex.xy*4.);
      vec2 q=index+clamp(plan*4.-index,vec2(.00006),vec2(.99994));
      defect=quarryLoss(q,undoX*4.,undoY*4.,frame,V,micro.b,filmDamp,
          (1.-border)*(1.-smoothstep(12.,19.,distance)),base,surface,r,cavity);
    }
  }
  vec3 poolMap=texture(millPond,p.xz/vec2(22.,52.)+.5).rgb;
  float depth=mix(poolMap.r,poolMap.b,filmDamp);
  // Shallow edges break around small protrusions in the actual stone.
  // Keep the water level independent of the viewer's tile projection.
  float column=depth+.172*(.592-micro.b)+.063*(stain-.487);
  // A joint collects water before the surrounding raised tile.
  column+=.285*defect*smoothstep(.147,.481,column);
  moisture=smoothstep(.428,.558,column);
  float shore=1.-smoothstep(.007,.059,abs(column-.428));
  float ring=poolMap.g*shore*(.347+.648*stain);
  base=mix(base,vec3(.636,.537,.388),.434*ring);
  base*=vec3(1.)-vec3(.093,.237,.293)*poolMap.g*poolMap.g;
  #else
  float pool=texture(worksScan,vec3(p.xz*vec2(.094,.134)+vec2(.321,.546),9.)).r;
  float runoff=1.-smoothstep(1.1,4.314,abs(p.x-1.684));
  float cracks=crease(p.xz*2.576);
  float mask=2.83*(.303-pool)+.338*crease(p.xz*.661)+.106*stain+.157*runoff+.118*filmDamp;
  if(layer==1){
    float water=crease(p.xz*vec2(.49,.205)+2.1951);
    mask+=runoff*(smoothstep(.391,.731,water)*.159-.027);
  }
  mask+=.121*(cracks-.512);
  moisture=smoothstep(.242,.331,mask-.197*micro.b);
  #endif
  float disturbed=.0;
  #ifdef POLISHED
  if(shoeCount>0&&distance<15.1){
    vec2 uv=p.xz-worksEye.xz;
    float sole=lim((1.-pressSoles(vec3(1.),uv,distance,(tex.a-.5)*.128).r)*2.46);
    // A tread carries water across a dry flag but presses the film
    // outwards when the tile is already soaked.
    disturbed=smoothstep(.56,.94,moisture)*sole;
    base*=1.-.128*sole;
    moisture=mix(moisture,.961,sole)-.516*disturbed;
  }
  #endif
  base*=1.-.422*moisture;
  surface=normalize(mix(surface,normW,moisture*.941));
  r=mix(r,.088+.148*tex.a,moisture)+.18*disturbed;
  #ifdef POLISHED
  vec2 ripple=slopeOfFilm(p.xz,smoothstep(.21,.98,moisture),max(length(dx),length(dy))*2.);
  // At a film edge water climbs the stone. Convert screen derivatives
  // to a horizontal gradient, independent of tile orientation.
  vec2 tx=dFdx(p.xz),ty=dFdy(p.xz);
  float det=tx.x*ty.y-tx.y*ty.x;
  vec2 edgeSlope=(dFdx(column)*vec2(ty.y,-ty.x)+dFdy(column)*vec2(-tx.y,tx.x))*sign(det)/max(.00000013,abs(det));
  float bank=smoothstep(.414,.501,column)*(1.-smoothstep(.512,.587,column));
  ripple+=edgeSlope*(.036*bank/max(2.41,length(edgeSlope)));
  float level=smoothstep(.501,.847,column);
  surface=normalize(mix(surface,normW,.819*level)+vec3(ripple.x,.0,ripple.y));
  r=mix(r,.062+.093*tex.a,level*.81);
  #endif
 }
 #if !defined(SIDING) && !defined(POLISHED)
 if(ink.z>.139&&distance<6.471){
   // Chroma records the slope across a cut. Reflected scratches have
   // the same footprint as the dulling at their edges, even on a very
   // thin stem or with the camera flying through the room.
   float repeat=code==${M.steel.id}?7.168:code==${M.brass.id}?2.412:
                code==${M.bronze.id}?2.957:3.613;
   float fade=(1.-smoothstep(3.48,6.469,distance))*mix(.617,1.,ink.z);
   vec3 grain=textureGrad(worksScan,vec3(wTex.xy*repeat,27.),dx*repeat,dy*repeat).rgb;
   float polish=dot(grain,vec3(.299,.587,.114))-.505;
   vec2 slope=grain.rb-grain.gg;
   float shine=lim(.32-1.674*polish);
   float print=smoothstep(.052,.244,polish);
   float scratch=smoothstep(.101,.38,dot(abs(slope),vec2(1.)));
   float line=shine*scratch;
   float bare=smoothstep(.299,.79,ink.z);
   float chip=fade*(1.-bare)*smoothstep(.156,.637,scratch*shine);
   base*=1.-fade*(.41*polish+.123*print);
   base=mix(base,vec3(.602,.596,.553),chip*.779);
   metal=mix(metal,.854,chip*.842);
   surface=normalize(surface+frame*vec3(slope,.0)*fade*(.327+.063*bare));
   r=clamp(r+fade*(.487*polish+.106*print+.153*scratch-.236*line),.138,.961);
   cavity*=1.-(.231*line+.146*print)*fade;
 }
 #endif
 #ifndef SIDING
 seepage(p,code,normW,dirt,micro.b,stain,distance,V,base,surface,r,moisture,cavity);
 #endif
 return Skin(max(vec3(.003),base*base),surface,r,metal,moisture,cavity);
 #endif
}
vec3 ggxCoat(vec3 N,vec3 V,vec3 L,float roughness,vec3 F){
  vec3 H=normalize(L+V);
  float NV=max(.014,dot(N,V)),NL=max(.0,dot(N,L));
  float NH=lim(dot(N,H)),VH=lim(dot(V,H));
  float a=roughness*roughness,a2=a*a;
  float m=NH*NH*(a2-1.)+1.;
  float D=a2/(K_PI*m*m+.000001);
  float vis=.5/(NL*sqrt(NV*NV*(1.-a2)+a2)+NV*sqrt(NL*NL*(1.-a2)+a2)+.00001);
  return (F+(1.-F)*pow5w(1.-VH))*min(9.3,D*vis)*NL;
}
${blackbody}
vec3 waterMirror(vec3 p,vec3 n,float rough,vec3 fallback){
 // Project the perturbed ray into the mirror camera, so the ripple
 // tilts the image in the right direction as the player turns.
 vec3 I=normalize(p-worksEye);
 vec3 direction=reflect(I,normalize(mix(vec3(.0,1.,.0),n,.673)));
 vec4 clip=quayProject*vec4(p+direction*5.1,1.);
 vec2 v=clip.xy/max(.013,clip.w)*.5+.5;
 vec2 edge=min(v,1.-v);
 float f=smoothstep(.0,.037,min(edge.x,edge.y))*worksState.w;
 // At a crest a single pixel may see across several reflected window
 // panes. Widen the footprint just there to avoid sparkling on motion.
 vec2 raySpread=vec2(length(dFdx(n)),length(dFdy(n)));
 float aperture=dot(raySpread,raySpread);
 if(f<.001||worksMirror)return fallback;
 float minification=.39*log2(1.+57861.*aperture);
 float lod=clamp(max(rough*10.13-1.419,minification),.0,5.64);
 vec3 a=textureLod(basinImage,v,lod).rgb;
 return mix(fallback,a,f);
}
${enamelField}
vec3 incidentEnvironment(vec3 p,vec3 R,float rough){
 float near=insideWorks(p);
 vec3 radiance=skyWorks(R);
 if(near>0.){
   // Analytic projection only supplies the missing offscreen directions.
   // Polished floors reflect the rendered hall at the true virtual eye.
   bool shop=p.x< -10.799;
   vec3 room=shop?vec3(3.491,2.083,25.114):vec3(10.68,7.6,24.91);
   vec3 ctr=shop?vec3(-14.169,1.963,0.):vec3(.0,7.4,.0);
   vec3 hit=(sign(R)*room-(p-ctr))/max(abs(R),vec3(.0001))*sign(R);
   float t=max(.0,min(hit.x,min(hit.y,hit.z)));
   vec3 spot=p+R*t;
   float edge=abs(mod(spot.z+3.6,7.2)-3.6);
   float soft=.118+(rough*rough)*t*.641;
   float window=1.-smoothstep(2.51-soft,2.51+soft,edge);
   window*=smoothstep(1.974-soft,1.974+soft,spot.y)*(1.-smoothstep(9.827-soft,9.827+soft,spot.y));
   window*=1.-smoothstep(.01,.638+.441*soft,10.68-abs(spot.x));
   window*=mix(smoothstep(4.824-soft,5.827+soft,spot.y),1.,step(.0,spot.x));
   if(shop){
     float dx=abs(mod(spot.z+2.621,5.37)-2.685);
     float win=1.-smoothstep(1.686-soft,1.686+soft,dx);
     window=win*smoothstep(1.128-soft,1.128+soft,spot.y)*(1.-smoothstep(3.26-soft,3.26+soft,spot.y));
     window*=1.-smoothstep(.01,.731+.114*soft,17.66+spot.x);
   }
   vec3 indoor=(vec3(.052,.057,.061)+vec3(.897,.842,.676)*window*(1.-.881*rough))*day;
   indoor=mix(indoor,vec3(.077,.079,.081)*day,smoothstep(.231,.736,rough));
   radiance=mix(radiance,indoor+vec3(.009,.006,.004),near);
 }
 return radiance;
}
#ifdef POLISHED
uniform mat4 stepEnds;
float soleShade(vec3 p,vec3 heel,vec3 toe){
  vec3 a=p-heel,s=toe-heel;
  float t=clamp(dot(s.xz,a.xz)/max(.000021,dot(s.xz,s.xz)),.0,1.);
  vec3 q=mix(heel,toe,t)-p;
  // Track the heel and toe separately on a rising step. There is a
  // soft lobe of missing skylight and a much shorter contact shadow.
  float height=max(.0,abs(q.y)-.008);
  float radius=mix(.052,.067,t);
  float x=max(.0,length(q.xz)-radius);
  float touch=1.-smoothstep(.0,.051,x+1.19*height);
  float shade=1.-smoothstep(.0,.218,x+.89*height);
  return .467*touch+.376*shade*shade;
}
#endif
vec3 restoreBank(vec3 encoded){
 vec3 c=encoded*encoded;
 return .227*c/max(vec3(.023),1.-c);
}
vec3 indirectPlant(vec3 p,vec3 N){
 float interior=insideWorks(p);
 float dayPower=mix(.056,1.,day)*(1.-.286*storm);
 if(worksState.y>.0&&wTex.z>.0){
   #ifdef STORES
   vec3 daylight=skyFill,warm=sunFill,lit=bulbFill;
   #else
   vec2 address=wTex.zw*vec2(1.,worksState.y);
   vec3 daylight=restoreBank(texture2D(foundryBounce,address).rgb);
   vec3 warm=restoreBank(texture2D(foundryGas,address).rgb);
   vec3 lit=restoreBank(texture2D(foundryLamp,address).rgb);
   #endif
   float blend=clamp(sun.x*1.166,-1.,1.);
   vec3 k=vec3(max(.0,-blend),1.-abs(blend),max(.0,blend));
   vec3 diffuseSun=dot(k,warm)*tintedSun()*vec3(4.39,4.146,3.513);
   float directPower=day*(1.-storm*.871);
   // The bench and drawing room circuits stay lit through the day.
   // Use a smooth join in the open doorways so the cast light from
   // the same inverted mantle keeps its colour across the threshold.
   float west=smoothstep(10.864,12.036,-p.x)*(1.-smoothstep(3.712,4.117,p.y));
   float desk=smoothstep(16.36,19.732,p.z);
   float indoor=west*(1.-smoothstep(24.422,25.167,abs(p.z)))*(1.-smoothstep(17.208,17.978,-p.x));
   vec3 electric=lit*mix(1.,mix(.266+.169*storm,.563+.29*desk+.046*storm,indoor),day);
   // At the shore the long face sees the opposite bank above the water,
   // with high albedo concrete below the sky. The transport volume only
   // knows about the local quay. Fold that extra fill into the sky term
   // so it is occluded by the same posts, eaves and trusses.
   float horizon=day*(1.-interior)*(1.-.367*storm);
   vec3 fill=daylight*dayPower*mix(vec3(.378,.741,1.472),vec3(.839,.957,1.18),day);
   fill*=1.+interior*.157+horizon*vec3(.812,.646,.497);
   // The sky transfer includes the building's occlusion and the
   // return from each wall. It remains valid at midnight.
   if(arcLight.w>.0)fill+=daylight*arcTint*arcLight.w*(1.701+.939*interior);
   return diffuseSun*directPower+fill+electric;
 }
 vec3 sky=vec3(.338,.421,.536)*(.715+.285*N.y)*dayPower;
 float side=clamp(abs(p.x*.072),.0,1.);
 float room=.055+.074*side+.027*N.y+.054*smoothstep(4.,9.68,p.y);
 vec3 bounce=vec3(.861,.943,1.017)*room*dayPower;
 bounce+=vec3(.013,.008,.004);
 return mix(sky,bounce,interior)+arcTint*(arcLight.w*(.484-.421*interior)*(.71+.267*N.y));
}
void main(){
 #ifndef TEST_PLANT
 if(casting){finish(vec3(1.),1.);return;}
 #endif
 if(worksMirror&&wPoint.y<-.019)discard;
 vec3 p=wPoint;
 vec3 V=worksEye-p;
 float d=max(.001,length(V));
 V/=d;
 vec3 n=normalize(wNormal);
 n*=dot(n,V)<.0?-1.:1.;
 int code=int(wPaint.a+.5);
 #ifdef STORES
 code+=120;
 #endif
 Skin skin=siteSample(p,n,V,d,code);
 vec3 N=skin.normal;
 // Limit the apparent slope as the geometric horizon passes across
 // a coarse texel. The visible microfacet must face the camera.
 float viewAngle=max(.0,dot(n,V)),perturbed=dot(N,V);
 float horizon=.483*viewAngle;
 if(perturbed<horizon)N=normalize(mix(N,n,(horizon-perturbed)/max(1.e-5,viewAngle-perturbed)));
 float cosSun=dot(n,sun);
 #ifdef SIDING
 float coverageScale=fast?.43:.494;
 float shade=lim(1.-(1.-direct(vPos))/(coverageScale*(1.-.75*storm)));
 #else
 bool spathe=code==${M.bract.id};
 float shade=cosSun>.0?directPlant(p,n,cosSun):(spathe?directPlant(p,-n,-cosSun):.0);
 #endif
 float occlusion=1.;
 #ifdef POLISHED
 if(driftBox.w>.0&&n.y>.9&&abs(p.y)<.018){
    vec2 uv=(p.xz-driftBox.xy)*driftBox.z;
    vec2 ed=abs(uv-.5);
    float fade=1.-smoothstep(.294,.398,max(ed.x,ed.y));
    if(fade>.0){
       vec2 imprint=textureLod(leafCast,uv,.0).rg*fade;
       shade*=1.-.986*imprint.g;
       occlusion=1.-.924*imprint.r;
    }
 }
 #endif
 vec3 key=tintedSun()*(5.27*shade*day*(1.-.899*storm));
 #ifndef SIDING
 if(shade>.0001)key*=throughGlass(p);
 #endif
 float openAir=occlusionTrack.x;
 vec3 returnLight=indirectPlant(p,N)*(.123+.877*openAir);
 vec3 R=reflect(-V,N);
 float nl=max(.0,dot(N,sun));
 float rough=skin.rough;
 if(code==${M.tile.id}||code==${M.tileDark.id})rough=clamp(rough+.224*(1.-skin.water),.08,.943);
 vec3 f0=mix(vec3(.034+.019*skin.water),skin.base,skin.metal);
 vec3 fresnel=f0+(max(vec3(1.-rough*.811),f0)-f0)*pow5w(1.-lim(dot(V,N)));
 vec3 kd=(1.-fresnel)*(1.-skin.metal);
 vec3 coat=ggxCoat(N,V,sun,rough,f0)*key;
 if(!worksMirror&&(rough<.621||skin.metal>.221||wTex.z<-.5))
    coat+=sheen(p,N,V,R,rough,f0,returnLight);
 if(code==${M.chart.id})crystalLight(p,N,V,wTex.xy,returnLight,coat);
 #ifndef SIDING
 if(spathe)nl+=.579*max(.0,-cosSun)+.091;
 #endif
 vec3 diffuse=skin.base*kd*(key*nl+returnLight*skin.cavity);
 vec3 reflected=incidentEnvironment(p,R,rough);
 #if !defined(SIDING) && !defined(POLISHED)
   float detail=smoothstep(.082,.494,skin.metal)*(1.-smoothstep(9.382,15.6,d))*insideWorks(p);
   reflected=metalReflection(p,R,rough,detail,reflected);
   if(wTex.z<-.5)reflected*=mix(.129,1.,smoothstep(.0,.817,openAir));
 #endif
 #ifdef POLISHED
   if(!worksMirror)reflected=waterMirror(p,N,rough,reflected);
 #endif
 #ifdef POLISHED
 // A trace of bearing oil on the wet side of the delivery pipes.
 // Evaluate the path difference through a thin dielectric film.
 if(skin.water>.013&&p.x<.582&&p.x> -3.874&&d<11.6){
    vec2 joint=vec2(p.x+.907,mod(p.z+6.323,9.6)-4.8);
    float orbit=length(joint*vec2(.718,1.37));
    if(orbit<1.76){
      float drift=crease(p.xz*1.916);
      float streak=crease(p.xz*vec2(4.13,7.118)+drift*2.13);
      float layer=(1.-smoothstep(.382,1.682,orbit+.677*(streak-.5)))*skin.water;
      float eta=1.456;
      float incidence=lim(dot(V,N));
      float through=sqrt(eta*eta-1.+incidence*incidence);
      float nm=171.+412.*drift+219.*streak+78.*crease(p.xz*13.2);
      vec3 phase=4.*K_PI*through*nm/vec3(665.,546.,461.);
      vec3 tint=1.071-.322*cos(phase);
      reflected*=mix(vec3(1.),tint,.83*layer*(1.-smoothstep(6.1,11.6,d)));
    }
 }
 #endif
 vec3 skyLobe=reflected*fresnel*pow(1.-.83*rough,1.23)*skin.cavity;
 vec3 c=diffuse+coat+skyLobe;
 if(arcLight.w>.0){
   vec3 strike=strikeLight(p,n);
   float facing=max(.0,dot(N,arcLight.xyz));
   vec3 surface=skin.base*kd*(facing*(.681+.319*skin.cavity));
   vec3 lightLobe=ggxCoat(N,V,arcLight.xyz,max(.168,rough),f0);
   c+=strike*(5.71*surface+3.827*lightLobe);
 }
 #ifndef TEST_PLANT
 if(lampPower.x+lampPower.y+lampShape.z+lampShape.w>.001){
    vec3 photon=photometric(vPos);
    if(dot(photon,photon)>.000001){
       vec3 localRay=(lampFrame*vec4(vPos,1.)).xyz;
       if(localRay.z<0.)localRay-=lampTail*vec3(sign(localRay.x),1.,1.);
       vec3 L=normalize(-localRay*mat3(lampFrame));
       float facing=max(.0,dot(N,L));
       float fres=pow5w(1.-lim(dot(V,normalize(L+V))));
       vec3 scatter=skin.base*kd*(.061+.957*pow(facing,.724))*(.607+.393*skin.cavity);
       vec3 shine=ggxCoat(N,V,L,max(.184,rough),f0)*(.47+.16*fres);
       #ifdef SIDING
       if(code==${M.pitch.id}||code==${M.enamelWay.id}){
         float returned=pow(max(0.,dot(V,L)),19.);
         scatter+=skin.base*(.094+.154*returned)*(1.-skin.water*.25);
       }
       #endif
       c+=photon*(2.371*scatter+1.161*shine);
    }
 }
 #endif
 #ifdef POLISHED
 if(d<3.43&&stepEnds[3].w>.5&&n.y>.842){
    float a=soleShade(p,stepEnds[0].xyz,stepEnds[1].xyz);
    float b=soleShade(p,stepEnds[2].xyz,stepEnds[3].xyz);
    c*=1.-max(a,b)*(1.-.304*skin.water);
 }
 #endif
 #ifdef STORES
 if(code==${120+stock.taskLight.slot}){
   vec3 center=p-drawingLamp.xyz;
   float axial=dot(center,shadeAxis);
   float radius=length(center-axial*shadeAxis);
   float heat=1.-smoothstep(.033,.037,radius);
   heat*=1.-smoothstep(.024,.036,axial);
   float rim=smoothstep(.2,.88,-dot(N,shadeAxis))*(1.-smoothstep(.049,.06,abs(axial)));
   c+=vec3(1.,.703,.346)*(7.251*heat+.329*rim);
 }
 #endif
 if(code==${M.globe.id}){
   // Short paths across the edge of the opal envelope carry less
   // light. Keep the amber glass around the over-range filament.
   float view=abs(dot(n,V));
   float rim=smoothstep(.039,.816,view);
   float hot=.052+.56*view*view+.51*rim*rim;
   vec3 heat=mix(vec3(3.78,2.03,.858),vec3(5.337,4.146,3.38),rim);
   c=min(c,vec3(1.))*mix(.123,.227,rim)+wPaint.rgb*wPaint.rgb*heat*hot;
 }else if(code==${M.lamp.id}){
   c+=wPaint.rgb*wPaint.rgb*vec3(4.819,3.687,2.893)*pilotLamp(p,wPaint.rgb,N,V);
 }
 #ifndef TEST_PLANT
 if(autoCount>0&&p.z>25.27&&n.y>.617&&d<65.)c*=roadContact(vPos);
 if(p.z>25.18&&n.y>.617&&d<19.6){
   vec3 red=wetRear(vPos);
   c+=red*(red+.173)*(.714+.539*skin.water);
 }
 #endif
 c*=occlusion;
 if(worksState.z>.5){
  if(worksState.z<1.5)c=.125*(1.+N);
  else if(worksState.z<2.5)c=vec3(shade);
  else if(worksState.z<3.5)c=returnLight;
  else if(worksState.z<4.5)c=vec3(skin.water);
  else c=skin.base;
 }
 exposePlant(c,1.,-V,d);
}
`
const glass=`
${glazing}
void main(){
 vec3 p=wPoint;
 vec3 delta=p-worksEye;
 float d=max(.013,length(delta));
 vec3 I=delta/d;
 vec3 N=normalize(wNormal);
 float nv=abs(dot(N,I));
 ${glassFeed}
 vec2 u=wTex.xy;
 vec3 cloud=texture(worksScan,vec3(u,3.)).rgb;
 vec3 dust=texture(worksScan,vec3(u*1.717,6.)).rgb;
 float age=clamp(1.24-1.481*luminaire(cloud),.061,.838);
 float phase=floor(.5*wTex.z);
 vec2 coord=wTex.zw-vec2(2.*phase+.05,.0);
 vec2 pane=min(coord,1.-coord);
 float margin=phase>.5?min(pane.x,pane.y):1.;
 float line=crease(vec2(u.x*83.2,u.y*2.84));
 float oxide=crease(u*53.31);
 float border=1.-smoothstep(.019,.139+.081*age,margin);
 float grime=clamp(age*.437+border*(.284+.491*oxide)+.151*line,.01,.953);
 float key=luminaire(wPaint.rgb);
 float peak=lim(dot(I,sun));
 float behind=insideWorks(worksEye);
 float high=pow5w(1.-nv);
 float power=pow(peak,5.)*.228+pow(peak,27.)*.641;
 vec3 ray=reflect(I,N);
 vec3 sky=skyWorks(I),skyImage=skyWorks(ray);
 vec3 light=tintedSun();
 vec3 glass=sky*(.296+.377*key)+light*(.072+power)*day;
 vec3 tone=mix(vec3(.114,.076,.048),dust,.393);
 vec3 c=glass*wPaint.rgb*wPaint.rgb*(1.26-.702*grime)+tone*grime*(.078+.127*day);
 float opaque=.073+.293*grime+.483*high+.774*(1.-key);
 bool inner=p.x< -11.24&&abs(p.z-17.68)<.071&&p.y<3.345;
 if(!inner){
   // Mineral haze shines along the real direction of the incoming
   // light. The same deposit looks much darker from the other side.
   float flecks=smoothstep(.52,.82,oxide*.48+.247*line+.338*age);
   c+=light*(.5+.7*grime)*(.043+1.628*power)*day*behind;
   c+=vec3(.046,.049,.019)*flecks*day;
   if(arcLight.w>.0){
     float incident=lim(dot(I,arcLight.xyz));
     c+=arcTint*(arcLight.w*behind)*(.117+.823*grime)*(.147+.862*pow(incident,5.));
   }
   c=mix(c,skyImage*wPaint.rgb,(1.-behind)*(.286+.472*high));
   opaque+=border*(.138+.174*oxide)+.137*flecks;
   if(behind>.02&&d<16.&&abs(N.y)<.95&&!worksMirror){
      float returnWeight=behind*(1.-smoothstep(8.,16.,d));
      vec3 image=metalReflection(p,ray,.111+.224*grime,returnWeight,vec3(.0));
      c+=image*(.167+.763*high)*(1.-.677*grime);
   }
 }else{
   c=vec3(.029,.039,.037)*(.11+.91*day)+tone*.213*grime;
   opaque=.071+.162*grime+.42*high;
 }
 opaque=clamp(opaque,.092,.976);
 ${waterGlass}
 if(worksMirror){gl_FragColor=vec4(c,opaque);return;}
 exposePlant(c,opaque,I,d);
 #ifndef TEST_PLANT
 if(mirroring||casting)return;
 #endif
 if(!inner&&paneLevel.x>.0){
    gl_FragColor=waterLens(gl_FragColor,p,N,I,d,phase,behind,coord,margin,wPaint.rgb,grime);
 }
}
`
export const workSurface=site+film+material
export const workGlass=site+film+glass
export const workLiquid=site+film+flumeFragment
export const workLeaf=site+film+bladeColour
