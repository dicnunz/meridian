import { tramPools } from '../borough/lakeside/roadGlow.js'
import { handover } from './veil.js'
import { diaphragm } from './lucent/sign.js'
import { hallField } from './radiance.js'
import { machineMotion } from './waterworks.js'
import { turnHands } from './timepiece.js'
import { stonework } from './stone.js'

// The column frame is displaced in camera-relative metres before the
// habitat is bent around the walking observer. No six-digit world sums
// on coins, bevels, brass lettering and the hands of a watch.
export const elevation = `
attribute vec4 tint,facet,fit,orientation,packFit;
attribute vec3 roundNormal;
attribute vec2 radiosity;
varying vec4 colourKey,face;
varying vec2 st,site;
varying vec3 local,curve;
uniform vec3 gardenOrigin,gardenHands;
uniform vec4 waterClock;
vec3 swivel(vec3 p,vec2 t){return vec3(p.x*t.x+p.z*t.y,p.y,p.z*t.x-p.x*t.y);}
vec3 articulate(vec3 p){
  vec3 q=orientation.xyz;
  return p+2.*cross(q,cross(q,p)+orientation.w*p);
}
void main(){
  vec2 t=vec2(cos(fit.w),sin(fit.w));
  vec3 shape=position;
  if(packFit.y>.5){
     shape.z+=mix(packFit.w,packFit.z,smoothstep(-.089,.096,position.z));
     shape*=packFit.xyx;
  }
  vec3 p=swivel(articulate(shape),t)+fit.xyz;
  vec3 rolled=articulate(roundNormal);
  ${turnHands}
  ${machineMotion}
  ${diaphragm}
  mat3 m=mat3(modelMatrix);
  vec3 offset=modelMatrix[3].xyz-eye;
  vec3 delta=m*p+offset;
  local=m*p+(modelMatrix[3].xyz-gardenOrigin);
  colourKey=vec4(tint.rgb/255.,tint.a);st=uv;
  if(packFit.y>.5&&tint.b>tint.r+.5&&tint.g>tint.r+1.){
    vec3 dye=packFit.x>.987?vec3(.294,.366,.339):packFit.x<.931?vec3(.478,.273,.176):vec3(.247,.295,.393);
    colourKey.rgb=mix(colourKey.rgb,dye*min(1.25,tint.g/80.),.83);
  }
  site=vec2(radiosity.x,8192.-radiosity.y)/8192.;
  // The model trains use orientation.w for the electrical state
  // of each turntable. A zero quaternion axis keeps the pieces level.
  if(which>=138.&&which<=143.){
    float tag=orientation.w;
    bool live=mod(tag,2.)>.5;
    if(which==138.)colourKey.rgb=live?vec3(.25,.958,.846):vec3(.653,.423,.176);
    if(which==139.)colourKey.rgb=live?vec3(.641,1.,.914):vec3(.976,.811,.533);
    if(which==140.)colourKey.rgb=tag>3.5?vec3(1.,.404,.139):tag>1.5?vec3(.978,.798,.407):live?vec3(.223,.753,.614):colourKey.rgb;
    if(which==141.)colourKey.rgb=live?vec3(.563,1.,.516):vec3(1.,.185,.079);
    if(which==142.)colourKey.rgb=live?vec3(.349,1.,.714):vec3(1.,.794,.168);
    // Passers-by see the metal itself. The puzzle lights the circuit
    // only when someone is at the controls.
    if(tag<-.5&&which<141.){
      if(which==138.)colourKey=vec4(.85,.619,.267,2.);
      if(which==139.)colourKey=vec4(.687,.696,.626,18.);
      if(which==140.)colourKey.a=15.;
    }
  }
  face=vec4(facet.xy/1024.,facet.z/4096.,facet.w);
  float a=delta.x/R,si=sin(.5*a),rad=R-(eye.y+delta.y);
  vPos=vec3(rad*sin(a),delta.y+2.*rad*si*si,delta.z);
  curve=m*swivel(rolled,t);
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  depth=1.+gl_Position.w;
  if(casting){ gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return; }
  placeDepth();
}
`
export const screen = `
varying vec4 colourKey;
void main(){
  float m=floor(colourKey.a+.5);
  if(m==7.||m==5.||m==66.||m==68.)discard;
  gl_FragColor=vec4(0.);
}`
const inputs = `
${handover}

varying vec4 colourKey,face;
varying vec2 st,site;
varying vec3 local,curve;
uniform vec3 gardenOrigin;
uniform vec2 pixels;
uniform sampler2D mill,relief;
vec3 safeUnit(vec3 p){return p*inversesqrt(max(1.e-24,dot(p,p)));}
`
export const glazing =
  inputs +
  `
void main(){
 if(mirroring&&local.y<.038)discard;
 if(conservatory(eye-gardenOrigin)<.0)discard;
 vec3 incident=safeUnit(vPos);
 float d=length(vPos);
 vec3 normal=safeUnit(cross(dFdx(vPos),dFdy(vPos)));
 if(dot(normal,incident)>.0)normal=-normal;
 float facing=max(.0,-dot(incident,normal));
 vec3 r=reflect(incident,normal);
 vec2 p=st;
 vec2 uv=face.xy;
 float frost=step(65.5,colourKey.w);
 vec2 rim=max(vec2(.0),min(st,uv-st));
 float e=min(rim.x,rim.y);
 float dark=1.-smoothstep(.0,.143,e);
 vec2 siteUV=(vec2(.0,.0)+fract((p+local.xy*.074)*.324)*.95+.025)*.25;
 float dust=texture2D(mill,siteUV).g-.483;
 float runoff=0.;
 #ifndef ECONOMY
 vec2 bearing=vec2(dot(local.xz,vec2(.781,.961)),p.y);
 float stripe=noise(bearing*vec2(46.61,.891));
 runoff=.5*stripe+.5*noise(vec2(.2*bearing.y,stripe*3.834+bearing.x*4.781));
 runoff=(runoff-.5)*2.31;
 #endif
 float fr=.036+.95*pow(1.-facing,4.);
 float silver=pow(max(.0,dot(incident,sun)),29.);
 float shine=pow(max(.0,dot(incident,sun)),413.);
 vec3 tint=colourKey.rgb;
 vec3 env=air(r);
 float outside=step(27.9,abs(eye.x-gardenOrigin.x))+step(48.5,abs(eye.z-gardenOrigin.z))+step(25.77,eye.y-gardenOrigin.y);
 float pavilion=clamp(outside,.0,1.);
 float sky=step(10.73,local.y);
 vec3 mist=mix(vec3(.053,.114,.193),tint*vec3(.994,1.029,1.061),day);
 vec3 reflected=env*mix(.38,.988,pavilion);
 float streak=clamp(.592+2.*dust+runoff*.173,.18,1.);
 float scattering=.061+sky*.078+frost*.121+.092*dark+.107*streak+.162*storm;
 float alpha=clamp(scattering+.41*fr+.156*pavilion,.068,.766);
 vec3 light=mix(mist,reflected,clamp(fr+.386*pavilion,.0,1.));
 light*=.917+streak*.173+runoff*.043;
 light+=day*(1.-storm*.87)*(silver*.632+shine*1.676)*vec3(1.05,.996,.813);
 light+=vec3(.117,.081,.034)*pow(1.-day,2.)*(1.-fr)*pavilion;
 if(mirroring)alpha*=.67;
 finish(atmos(light,vPos),alpha);
}`

const lobes = `
vec3 metalImage(vec3 dir,float rough){
 // Longitudinal luminous seams, soft ceiling lights, brass rail and
 // the bright floor. Use the room dimensions to reflect the silhouette.
 vec2 travel=(vec2(15.,48.)-sign(dir.xz)*local.xz)/max(vec2(.001),abs(dir.xz));
 float wall=min(travel.x,travel.y);
 vec3 m=local+dir*wall;
 float fade=.11+.77*rough;
 float roof=smoothstep(10.-fade*3.,15.+fade*3.,m.y)*smoothstep(-.21,.13,dir.y);
 float port=1.-smoothstep(5.2,12.,m.y);
 float end=step(travel.y,travel.x);
 float frame=abs(mod(m.z+3.,6.)-3.);
 float steel=1.-smoothstep(.12,.17+fade*2.,frame);
 float street=(1.-steel*.574)*port*mix(.659,1.,end);
 vec3 windows=air(dir);
 float l=.034+.738*roof+.537*street+.152*end;
 vec3 sheen=mix(vec3(.319,.287,.211)*day,windows*l,smoothstep(-.39,.1,dir.y));
 float pendant=exp(-.402*pow(abs(m.y-5.281),1.3));
 return sheen+vec3(1.,.704,.361)*(.032+(1.-day*.72)*pendant*.351);
}
float smith(vec3 n,vec3 v,vec3 h,float rough){
 float cosine=clamp(dot(n,h),.0,1.),nl=max(.0,dot(n,sun)),nv=max(.017,dot(n,v));
 float a=rough*rough,k=.53*a;
 float d=cosine*cosine*(a*a-1.)+1.;
 float vis=nl/(mix(nl,1.,k)*mix(nv,1.,k));
 return min(12.,.13*vis*a*a/max(.0000001,d*d));
}
vec3 houseLight(vec3 n,inout vec3 ambient){
 float up=.56+.31*n.y;
 float open=1.-smoothstep(11.91,18.4,abs(local.x));
 float arcade=step(15.,local.x)*step(local.y,5.94);
 float outside=smoothstep(47.,50.,abs(local.z));
 ambient=vec3(.437,.496,.56)*up*(.653+.266*open-.371*arcade+.451*outside);
 vec3 bulb=vec3(.331,.217,.124)*(.51+.428*up+.593*arcade);
 if(site.x>.00001){
   vec3 directSky=1.35*texture2D(atrium,site).rgb;
   vec3 localLight=2.41*texture2D(atrium,site-vec2(.0,.5)).rgb;
   ambient=directSky*directSky*.73+vec3(.022,.031,.04);
   bulb=localLight*localLight*.916+vec3(.014,.011,.008);
 }else if(local.y<14.03){
   float zone=probeWeight(local);
   if(zone>.0001){
      vec3 ceiling;
      vec3 irradiance=probeSample(local,n,ceiling);
      ambient=mix(ambient,.854*ceiling+vec3(.048,.062,.076),zone*.911);
      bulb=mix(bulb,irradiance*.987+vec3(.034,.027,.014),zone*.886);
   }
 }
 return bulb;
}
`
export const foundry =
  inputs +
  `
uniform sampler2D lucent,gallery;
uniform sampler2D atrium,mirrorMap,letterpress,bark_brown_02,gravel_road,soil;
uniform bool deckMirror;
uniform float hallLight,floorEye;
uniform vec4 waterClock;
` +
  stonework +
  hallField +
  lobes +
  tramPools +
  `
void main(){
 float m=floor(colourKey.w+.5);
 if(mirroring&&(local.y<.019||m==9.||m==24.))discard;
 float d=max(.0001,length(vPos));
 // The same movable bags travel all over town. Never fade a handheld
 // piece with the distant station silhouette (all props retire at 38 m).
 if(m!=24.&&d>40.&&conservatory(eye-gardenOrigin)<.0)discard;
 vec3 view=-vPos/d;
 vec3 dx=dFdx(vPos),dy=dFdy(vPos);
 vec3 faceNormal=safeUnit(cross(dx,dy));
 if(dot(faceNormal,view)<.0)faceNormal=-faceNormal;
 vec3 n=faceNormal;
 if(dot(curve,curve)>.002){
   n=safeUnit(curve);
   if(dot(n,view)<-.01)n=-n;
 }
 vec3 c=colourKey.rgb;
 float f=floor(face.w+.5);

 bool fitting=m==1.||m==2.||m==3.||m==18.||m==22.||m==39.||m==105.||m==106.;
 bool gilded=m==2.||m==3.||m==39.||m==105.||m==106.;
 bool timber=m==13.||m==19.;
 bool ground=m==9.||m==24.;
 float rough=gilded?.288:fitting?.389:timber?.626:.723;
 float metal=gilded?.793:fitting?.297:.0;
 float wet=.0,wear=.0;
 if(ground){
    Travertine q=concourse(local.xz,d,m==24.);
    n=safeUnit(n+vec3(q.slope.x,.0,q.slope.y));
    c=q.pigment;
    rough=q.rough;
    wet=q.moisture;
 }else if(m==16.||m==110.){
    // Salt glaze. A warm glaze on the high fires and a fine wobble
    // to the reflections of the window ribs.
    vec2 a=st*241.;
    float grit=noise(a);
    c*=.974+.048*grit;
    rough=.236+.041*grit;
    n=safeUnit(n+vec3(.021,.015,-.017)*(grit-.5));
 }else if(m==137.){
   // A cut wool runner. Edge guard bands, a broken meander, two
   // coloured diamonds and cut pile with distance filtered threads.
   vec2 size=face.xy;
   float a=abs(st.x-.5*size.x);
   float edge=min(.5*size.x-a,min(st.y,size.y-st.y));
   float w=max(.001,.837*max(fwidth(st.x),fwidth(st.y)));
   vec2 til=vec2(st.x-.5*size.x,st.y+.2);
   vec2 cell=abs(fract(til/.761+.5)-.5)*.761;
   float flower=cell.x+cell.y;
   float offset=fract(st.y/.377)*.377;
   float unroll=abs(offset-.1885)+abs(edge-.203);
   float motif=min(abs(flower-.259),abs(flower-.167));
   float leaf=1.-smoothstep(.079-w,.082+w,flower);
   float stripe=min(abs(edge-.354),abs(edge-.047));
   float hem=min(abs(unroll-.114),stripe);
   vec3 amber=vec3(.843,.637,.361),navy=vec3(.156,.205,.213);
   vec3 core=mix(c,navy,.724*(1.-smoothstep(.23-w,.24+w,flower)));
   core=mix(core,amber,.684*(1.-smoothstep(.012-w,.017+w,motif))+.43*leaf);
   vec3 band=mix(navy,c,.219+.773*smoothstep(.289-w,.316+w,edge));
   band=mix(band,amber,.921*(1.-smoothstep(.017-w,.026+w,hem)));
   c=mix(band,core,smoothstep(.35-w,.39+w,edge));
   float warp=sin(781.*st.x)+sin(704.*st.y);
   float thread=noise(til*421.);
   c*=.801+.271*noise(til*16.)+(.057*warp+.36*thread-.164)*(1.-smoothstep(.001,.009,w));
   rough=.878;
 }else if(m==109.){
    vec2 u=st;
    float a=noise(u*104.),b=noise(u*391.);
    float salt=1.-smoothstep(.369,1.711,d);
    c*=.917+.148*a+.197*(b-.5)*salt;
    c.g*=.91+.19*noise(u*17.16);
    c+=vec3(.392,.377,.349)*salt*smoothstep(.771,.895,b);
    rough=.361+.137*a;
    n=safeUnit(n+salt*(b-.5)*vec3(.247,.139,-.199));
 }else if(m==108.){
   rough=.384;
   vec2 peel=st;
   float tex=noise(peel*88.);
   float mottle=noise(peel*21.);
   float pore=noise(peel*551.);
   float close=1.-smoothstep(.49,2.4,d);
   float glint=(pore-.51)*close;
   float bloom=.039+mottle*.141+glint*.064;
   c=c*vec3(1.054,.996,.81)*(1.+(tex-.5)*.112+glint*.079)+bloom*vec3(.256,.383,.171);
   c.g=c.g*(.887+.196*mottle);
   rough+=glint*.176+.034*(tex-.5);
   n=safeUnit(n+glint*vec3(.04,.06,.05));
 }else if(m>=121.&&m<=136.){
    rough=.254;
 }else if(d<151.){
   vec3 a=abs(faceNormal);
   vec2 uv=a.y>a.x&&a.y>a.z?local.xz:(a.x>a.z?local.zy:local.xy);
   int cell=m==6.?10:m==8.?11:m==4.?8:timber?(m==19.?3:2):fitting?14:12;
   float scale=m==6.?1.47:m==8.?2.678:m==4.?1.031:fitting?.871:timber?1.144:1.922;
   if(timber||f==3.||f==4.)uv=st;
   uv/=scale;
   vec2 ds=dFdx(uv),dt=dFdy(uv);
   vec2 tex=(vec2(float(cell%4),float(3-cell/4))+.025+fract(uv)*.95)*.25;
   vec3 colour=textureGrad(mill,tex,ds*.2375,dt*.2375).rgb;
   float grain=dot(colour,vec3(.28,.61,.11))-.483;
   float close=1.-smoothstep(48.,151.,d);
   if(m==35.||m==45.||m==30.)grain*=.35;
   c*=max(.052,1.+grain*(fitting?1.32:1.58)*close);
   rough+=grain*.352;
   #ifndef ECONOMY
   if(d<63.){
     float near=1.-smoothstep(31.,63.,d);
     vec2 u=dFdx(st),v=dFdy(st);
     float si=sign(u.x*v.y-u.y*v.x);
     vec3 uDir=safeUnit(si*(dx*v.y-dy*u.y)),vDir=safeUnit(si*(dy*u.x-dx*v.x));
     if(f>5.&&face.x>.00001){
       float a=(clamp(st.x/face.x,.0,1.)-.5)*6.283185/(f-4.);
       n=safeUnit(n+uDir*tan(a));
     }
     if(f==2.||f==3.){
       vec2 eps=abs(u)+abs(v);
       float radius=clamp(.027*min(face.x,face.y),.001,.023);
       vec2 curve=max(vec2(radius),eps*.766);
       vec2 b=min(st,face.xy-st);
       vec2 roll=(1.-smoothstep(vec2(.0),curve,b))*min(vec2(1.),1.674*radius/curve);
       roll*=step(eps,face.xy*.25);
       if(f==3.)roll.x=.0;
       wear=max(roll.x,roll.y)*near;
       roll*=sign(st-.5*face.xy);
       n=safeUnit(n+(uDir*roll.x+vDir*roll.y)*near*.941);
     }
     if(d<35.){
       vec3 b=textureGrad(relief,tex,ds*.2375,dt*.2375).xyz*2.-1.;
       vec3 uaxis=cross(dy,faceNormal)*ds.x+cross(faceNormal,dx)*dt.x;
       vec3 vaxis=cross(dy,faceNormal)*ds.y+cross(faceNormal,dx)*dt.y;
       float att=(1.-smoothstep(16.,35.,d))*(m==6.?.978:fitting?.181:.512);
       float mag=inversesqrt(max(1.e-24,max(dot(uaxis,uaxis),dot(vaxis,vaxis))));
       n=safeUnit(n+att*mag*(b.x*uaxis+b.y*vaxis));
     }
     rough+=.106*wear;
     if(fitting)c=mix(c,vec3(.774,.648,.472),wear*(.32+.18*grain));
   }
   #endif
   if(m==6.||m==4.||m==8.){
    float foot=1.-smoothstep(.0,.773,local.y);
    c*=1.-.261*foot;
   }
 }
 if(m==35.||m==45.){
   // Waxed canvas, both faces. Filter the weave before subpixels
   // start aliasing. A thin brighten at the stitching line.
   float threads=max(fwidth(st.x),fwidth(st.y));
   float weave=.038*cos(st.x*2166.)+.032*cos(st.y*2072.);
   c*=.948+weave*(1.-smoothstep(.00071,.00226,threads));
   rough=.82;
 }else if(m==30.){
   float w=fwidth(st.y);
   float edges=.131*sin(st.y*1391.)*(1.-smoothstep(.001,.0036,w));
   c*=1.+edges;
   rough=.86;
 }else if(m==47.){
   float bark=texture2D(bark_brown_02,st*.717).g;
   c*=.342+1.881*bark;
 }else if(m==37.||m==38.){
   rough=.461;
   c*=1.084;
 }else if(m==33.){
   vec2 us=local.xz*.941;
   vec2 spot=(vec2(1.,2.)+fract(us)*.95+.025)*.25;
   vec3 ground=textureGrad(soil,spot,dFdx(us)*.2375,dFdy(us)*.2375).rgb;
   float grit=texture2D(gravel_road,us*1.07).r;
   c*=max(vec3(.11),ground*3.81+vec3((grit-.484)*1.615));
 }else if(m==49.){
   c*=.71+.876*texture2D(gravel_road,local.xz*2.176).r;
 }else if(m==21.){
   vec2 til=st*vec2(14.,17.);
   vec2 edge=abs(fract(til)-.5);
   float patina=hash(floor(til));
   c*=.691+patina*.474;
   vec2 mortar=smoothstep(.438-fwidth(til)*.38,.475+fwidth(til)*.59,edge);
   c=mix(c,vec3(.61,.633,.48),max(mortar.x,mortar.y)*.69);
   rough=.311;
 }
 float facing=clamp(dot(n,view),.0,1.);
 float fresnel=pow(1.-facing,4.);
 float light=mirroring?.713:direct(vPos);
 float open=clamp((light-.506)/.494,.0,1.);
 vec3 ambient;
 vec3 bulbs=houseLight(n,ambient);
 float tilt=max(.0,dot(n,sun));
 vec3 sunColour=mix(vec3(1.12,1.,.837),vec3(1.51,.869,.402),gold);
 vec3 daylight=sunColour*day*(1.-.943*storm)*1.774*open;
 vec3 sky=ambient*(.023+.977*day)*(1.-storm*.217);
 sky+=vec3(.03,.053,.112)*(1.-day)+stormPulse.w*vec3(.396,.506,.919);
 vec3 fill=bulbs*(1.38-1.041*day+.218*storm)*hallLight;
 // The small lamps along the model railway are closer to the
 // scenery than the volume's cell spacing. Integrate them here.
 vec3 trim=local-vec3(24.717,7.388,12.061);
 if(dot(trim,trim)<8.664){
   vec3 warm=vec3(.0);
   for(int i=0;i<4;i++){
     vec3 v=vec3(.0,.0,(i%2==0?1.:-1.)*(i<2?.661:1.711))-trim;
     float r2=dot(v,v)+.021;
     float weight=max(0.,dot(n,v)*inversesqrt(r2));
     warm+=vec3(1.,.697,.313)*weight*(1.-smoothstep(.21,2.1,r2))*.094/r2;
   }
   fill+=warm*(.97-.434*day);
 }
 if(torch.w>.0){
   vec3 diff=lit(vec3(1.))-mix(vec3(.125,.18,.29),vec3(1.04,1.,.94)+gold*vec3(.11,.005,-.13),day)*(1.-.34*storm);
   fill+=max(vec3(.0),diff)*(.318+.916*facing);
 }
 float energy=clamp(1.-.45*metal,.51,1.);
 vec3 power=c*c*(fill+sky+daylight*tilt)*energy;
 rough=clamp(rough,.15,.91);
 vec3 f0=mix(vec3(.041),c*c,metal);
 float incidence=clamp(dot(safeUnit(view+sun),view),.0,1.);
 vec3 F=mix(f0,vec3(1.),pow(1.-incidence,5.));
 if(d<163.){
   power+=F*smith(n,view,safeUnit(view+sun),rough)*daylight;
   if(ground)power+=floorGloss(n,view,rough,wet,fresnel);
   else if(fitting||timber||m==16.||m==110.){
     vec3 image=metalImage(reflect(-view,n),rough);
     image*=image;
     vec3 reflectance=mix(f0,vec3(1.),fresnel);
     power+=reflectance*image*(1.54-rough)*(gilded?1.23:.64);
   }
 }
 if(m==16.||m==110.){
   vec3 r=reflect(-view,n);
   float window=pow(max(.0,dot(r,normalize(vec3(-.317,.61,-.391)))),27.);
   power+=vec3(.86,.837,.751)*window*.463*(.28+.64*day);
   power+=(.12+.181*max(.0,n.y))*(.41+.59*day)*c*c;
 }
 if(m==108.){
   // Light transmitted through the waxy peel, then the broad,
   // diffused reflection of the glazed roof on its upper side.
   vec3 r=reflect(-view,n);
   float roof=pow(max(.0,dot(r,normalize(vec3(-.42,.92,.16)))),13.);
   float glint=pow(max(.0,dot(r,normalize(vec3(.212,.91,-.58)))),28.);
   float shine=(roof*.141+glint*.311+.021+.082*fresnel)*(.21+.67*day);
   float wrap=.487+.238*n.y+.187*max(.0,dot(n,vec3(.47,.67,-.503)));
   power+=(wrap*(sky*.31+fill*.38+vec3(.267,.224,.117))*c*c);
   power+=shine*mix(vec3(.939,.721,.506),vec3(.86,.977,1.),day);
 }
 if(m==109.){
   float sheen=pow(max(.0,dot(reflect(-view,n),normalize(vec3(-.397,.961,.281)))),14.);
   power+=(.147+.541*max(.0,n.y))*c*c*vec3(.967,.791,.445)+vec3(1.,.981,.864)*sheen*.223;
 }
 if(m==107.){
   float u=st.y+.01*noise(st*7.137);
   float waves=.5+.5*sin(92.*u+11.*noise(st*11.)); 
   vec3 band=mix(vec3(1.07,.61,.29),vec3(1.17,.936,.592),.39+.489*waves);
   float seam=.849+.161*smoothstep(.0,.041,abs(fract(11.*u)-.5));
   power=band*band*(.489+.481*facing+.089*abs(n.y)+.31*waterClock.x)*seam;
 }
 if(m==25.){
   vec3 dial=texture2D(letterpress,st*vec2(.25,-.5)+vec2(.0,1.)).rgb;
   power=dial*dial*(.941+.116*day+.338*tilt*open);
   vec3 glass=metalImage(reflect(-view,n),.235);
   power+=glass*glass*(.033+.1*fresnel);
 }
 if(m==31.||m==32.){
   vec3 art=texture2D(letterpress,st).rgb*colourKey.rgb;
   power=art*art*(m==31.?vec3(1.123,1.094,.981):fill+sky*1.185+daylight*tilt+vec3(.031));
   if(m==32.)power+=vec3(.27,.17,.093)*F*fresnel;
 }
 if(m>=121.&&m<=123.||m==136.){
   vec3 art=m==123.?texture2D(gallery,st).rgb:texture2D(lucent,st).rgb;
   vec3 image=metalImage(reflect(-view,n),.238);
   vec3 room=vec3(.061)+fill+sky+daylight*tilt;
   power=art*art*(m==122.?vec3(1.116,1.087,.993):m==123.?.632+.487*room:m==136.?.441+.48*room:room);
   if(m==136.)power+=image*image*(.091+.308*fresnel);
   if(m==123.)power+=image*image*(.016+.138*fresnel);
 }
 if(m>=124.&&m<=132.){
   power+=c*c*.431+vec3(.182,.118,.056)*fresnel;
 }
 if(m>=138.&&m<=143.){
   float intensity=m==141.?1.872:m==142.?1.681:m==140.?.881:m==138.?.941:.527;
   power+=colourKey.rgb*colourKey.rgb*intensity;
 }
 if(m==7.||m==29.){
   float v=m==29.?.957:1.836;
   power+=c*c*v*(1.72-.704*facing)*(1.217-.251*day);
 }
 vec3 result=sqrt(max(vec3(.0),power));
 if(m==24.){
    // The apron overlaps the municipal paving as its edge falls to
    // roadway level. Ease from the hall's bouncing light to the same
    // sky and sun as the street before the surfaces cross.
    float edge=max(abs(local.x)-47.,abs(local.z)-68.);
    float reach=smoothstep(-11.37,1.0,edge);
    float glossy=.36*smoothstep(.31,.89,storm);
    vec3 stone=c*.879*(1.-.342*glossy);
    stone+=vec3(.154,.186,.212)*fresnel*(.26+glossy);
    vec3 exterior=lit(stone*(.58+.628*tilt))*light;
    result=mix(result,exterior,reach*(.974-.51*wet));
 }
 if(local.y<.387&&d<142.)result=streetcarPool(result,local.xz,view,wet);
 finish(atmos(result,vPos),1.);
 #ifdef ECONOMY
 // Store the exact specular weight. Alpha tending toward one (a
 // sleeve in front of the floor, or the rim of a pane) fades it out.
 if(floorEye>.0&&m==9.)gl_FragColor.a=1.-1.489*mirrorWeight(rough,wet,fresnel);
 #endif
}
`
