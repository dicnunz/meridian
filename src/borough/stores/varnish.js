import { dyeColours, fabricAndGrain, inkAndGlaze } from './pigment.js'
import { bookplateShader } from './press.js'

export const varyings = `
centroid varying vec2 st;
centroid varying vec3 point,hint;
flat varying vec4 mark,facetInfo;
varying vec3 centre;
varying vec3 lampPoint;
`
export const macroVertex =
  varyings +
  `
attribute vec4 tint,facet;
attribute vec3 roundNormal;
uniform mat4 lampSpace;
void main(){
  point=position;
  hint=roundNormal;
  st=uv;
  mark=vec4(tint.rgb/255.,tint.w);
  facetInfo=facet*vec4(.0009765625,.0009765625,.000244140625,1.);
  vec4 p=modelMatrix*vec4(position,1.);
  centre=p.xyz;
  lampPoint=(lampSpace*p).xyz*.5+.5;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
export const tableLight =
  varyings +
  `
uniform vec3 lampDir,edgeDir;
uniform mat3 spin;
uniform vec2 pixels,frustum,clip;
uniform sampler2D lampDepth,eyeDepth;
uniform float sequence;
uniform float switched;
uniform vec4 ceramic;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
const mat2 spiral=mat2(-.73737,.67549,-.67549,-.73737);
float grainAt(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
// Two real depth passes. Estimate penumbra from the distance to the
// caster, then integrate the projected light disc. In the view map,
// integrate a shorter occluding arc at the scale of a screw head.
float softShadow(float incidence,float seed){
 vec3 p=lampPoint;
 float bias=.00039+.00113*(1.-incidence);
 p.z-=bias;
 vec2 tap=vec2(sin(seed*6.283),cos(seed*6.283));
 float sum=.0,blockers=.0;
 for(int i=0;i<8;i++){
   float d=p.z-texture(lampDepth,p.xy+tap*(.0029+.0019*float(i))).r;
   if(d>.0){sum+=d;blockers+=1.;}
   tap=spiral*tap;
 }
 float radius=clamp(.00088+sum*.262/max(1.,blockers),.0013,.019);
 float spread=.00067+min(.0039,radius*.239);
 float lit=.0;
 for(int i=0;i<21;i++){
   float s=sqrt((float(i)+.5)/21.);
   float d=texture(lampDepth,p.xy+tap*(radius*s)).r-p.z;
   lit+=smoothstep(-spread,spread,d);
   tap=spiral*tap;
 }
 return lit/21.;
}
float occlusion(vec3 normal,float seed){
 vec2 mid=gl_FragCoord.xy/pixels;
 vec3 here=centre-cameraPosition;
 vec2 tap=vec2(cos(seed*6.28),sin(seed*6.28));
 float value=.0;
 for(int i=0;i<22;i++){
   float f=(float(i)+seed)/22.;
   float radius=.009+.224*f*f;
   vec2 uv=mid+tap*(radius/(-2.*here.z*frustum));
   tap=spiral*tap;
   if(min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))<.0)continue;
   float depth=texture(eyeDepth,uv).r;
   float distance=clip.x*clip.y/(clip.y+depth*(clip.x-clip.y));
   vec3 q=vec3((uv*2.-1.)*frustum,-1.)*distance-here;
   float l=length(q);
   float angle=max(.0,dot(q,normal)/max(.0001,l)-.081);
   value+=angle*clamp(1.-l*3.25,.0,1.)*smoothstep(.002,.0101,l);
 }
 return clamp(1.-value*(2.843/22.),.213,1.);
}
float field3(vec3 p){
   float layer=floor(p.z);
   float w=fract(p.z);
   vec2 q=p.xy+vec2(169.37,91.13)*layer;
   return mix(noise(q),noise(q+vec2(169.37,91.13)),w*w*(3.-2.*w));
}
vec3 latte(vec2 p){
  float r=length(p);
  float bubble=noise(p*193.37);
  float cream=noise(p*19.56+noise(p*7.89)*.45);
  float edge=exp(-26.*abs(r-.951));
  float swirl=sin(r*66.+noise(p*3.43)*14.);
  vec3 milk=vec3(.992,.913,.753);
  vec3 coffee=mix(vec3(.528,.267,.124),vec3(.866,.539,.268),.279+.39*cream+.172*bubble+.092*swirl);
  float feather=min(.051,fwidth(p.y));
  p+=vec2(sin(p.y*11.74)*.017,cos(p.x*11.29)*.013)+.013*(cream-.5);
  float white=(1.-smoothstep(.016,.061+feather,abs(p.x)))*(1.-smoothstep(.61,.71,abs(p.y+.12)));
  float x=abs(p.x);
  for(int j=0;j<9;j++){
     float t=float(j)/9.;
     float w=.551*sqrt(1.-t*t);
     float a=x/w;
     float axis=.487-1.002*t+.085*sin(3.14159265*a)-a*a*(.481-.196*t);
     float e=.084*max(.0,1.-a*a)*(.514+.48*smoothstep(.0,.46,a));
     float layer=1.-smoothstep(e*.677,e+.012+feather,abs(p.y-axis));
     white=max(white,layer*(1.-smoothstep(.96,1.04,a)));
  }
  vec2 q=vec2(abs(p.x)-.059,p.y+.587);
  float leaf=1.-smoothstep(.083,.109+feather,length(q));
  white=max(white,leaf);
  white*=1.-smoothstep(.69,.904,r);
  return mix(coffee,milk,.137*edge+.93*white)*(.926+.156*bubble);
}
vec3 fwidthNormal(vec3 N,vec2 grad,vec3 x,vec3 y){
   vec3 a=cross(y,N),b=cross(N,x);
   return normalize(N-clamp(sign(dot(x,a)), -1.,1.)*(a*grad.x+b*grad.y)/max(abs(dot(x,a)),.000000001));
}
float panel(vec3 R,vec3 C,float hw,float hh,float blur){
 vec3 x=normalize(cross(C,vec3(.0,1.,.0))),y=cross(x,C);
 float w=dot(R,C);
 vec2 p=vec2(dot(R,x),dot(R,y))/max(.05,w);
 vec2 v=abs(p)-vec2(hw,hh);
 float d=length(max(v,.0))+min(.0,max(v.x,v.y));
 return (1.-smoothstep(-blur,blur,d))*step(.38,w);
}
vec3 studio(vec3 base,vec3 N,vec3 V,float gloss,vec3 tint,float conductor,float ao,vec3 emission){
 float seed=grainAt(gl_FragCoord.xy);
 float incidence=max(.0,dot(N,lampDir));
 float shade=softShadow(incidence,seed);
 ao*=occlusion(N,fract(seed+.37));
 vec3 key=vec3(1.06,.973,.875);
 vec3 sky=vec3(.73,.884,1.062);
 vec3 fill=vec3(.891,.772,.706);
 vec3 hemisphere=mix(vec3(.204,.149,.125),vec3(.271,.328,.368),.5+.5*N.y);
 vec3 diffuse=hemisphere+key*(.046+incidence*shade*1.037)+sky*(.396*max(.0,dot(N,edgeDir)))+
    fill*(.178*max(.0,dot(N,normalize(vec3(.64,-.21,.67)))));
 vec3 R=reflect(-V,N);
 float facing=clamp(dot(V,N),.0,1.);
 float edge=pow(1.-facing,4.);
 float roughness=clamp(.907-.97*gloss,.078,.91);
 float spread=roughness*roughness;
 float blur=.023+.564*spread;
 float rim=panel(R,edgeDir,.099,.46,blur+.038);
 float strip=panel(R,lampDir,.317,.509,blur)*shade;
 vec3 east=normalize(vec3(.961,.156,.364));
 vec3 ceiling=normalize(vec3(.263,.911,-.364));
 vec3 reflected=sky*rim*2.34+key*strip*1.877+
   vec3(.986,.769,.465)*panel(R,east,.079,.677,blur)*1.536+
   vec3(.651,.738,.853)*panel(R,ceiling,.741,.246,blur*.98)*1.196;
 reflected+=mix(vec3(.129,.088,.069),vec3(.289,.358,.444),smoothstep(-.051,.217,R.y));
 float h=clamp(dot(N,normalize(lampDir+V)),.0,1.);
 reflected+=key*pow(h,127.+424.*gloss)*shade*.713;
 float f=.014+.049*gloss+.254*gloss*gloss;
 float fresnel=mix(f,.61,edge);
 vec3 pigment=pow(clamp(base,.0,1.),vec3(2.12));
 vec3 mirror=mix(vec3(fresnel),(.763*pigment+.239)*tint,conductor);
 vec3 light=pigment*diffuse*(1.-.66*conductor);
 light+=mirror*mix(vec3(1.),tint,.34)*reflected*(.169+.831*gloss);
 light=light*ao+emission*.658;
 // Soft shoulder above window white preserves detail in the enamel.
 vec3 excess=max(vec3(.0),light-.607);
 light=min(light,.607)+.444*excess/(excess+.444);
 vec3 rgb=pow(max(vec3(.00161),light),vec3(.469));
 return rgb*(.996+.011*seed);
}
`
export const macroFragment =
  tableLight +
  `
${dyeColours}
${fabricAndGrain}
${bookplateShader}
void main(){
 vec3 V=normalize(cameraPosition-centre);
 float m=mark.w;
 vec3 n=abs(hint.x)+abs(hint.y)+abs(hint.z)>.013?hint:cross(dFdx(point),dFdy(point));
 n=normalize(n);
 if(dot(spin*n,V)<.0)n=-n;
 vec3 colour=mark.rgb;
 float gloss=.043;
 float ao=1.;
 vec3 emission=vec3(.0),metal=vec3(1.);
 vec2 q=st;
 vec2 plane=point.xz+point.y*vec2(.161,1.317);
 float grain=field3(point*477.11+vec3(.618,1.13,.117))-.5;
 float conductor=.0;
 float edgeFine=.0;
 if(facetInfo.w==2.){
    vec2 u=min(st,facetInfo.xy-st);
    float edge=max(.0,min(u.x,u.y));
    float round=min(.0011,.29*min(facetInfo.x,facetInfo.y));
    float line=1.-smoothstep(.000012,round+.00013,edge);
    vec2 toward=u.x<u.y?vec2(1.,0.):vec2(0.,1.);
    vec2 e=sign(st-.5*facetInfo.xy)*toward;
    vec3 a=dFdx(point),b=dFdy(point);
    vec2 ta=dFdx(st),tb=dFdy(st);
    float det=ta.x*tb.y-ta.y*tb.x;
    vec3 dx=normalize(sign(det)*(a*tb.y-b*ta.y)+vec3(1.e-12));
    vec3 dy=normalize(sign(det)*(b*ta.x-a*tb.x)+vec3(1.e-12));
    n=normalize(n+.874*line*(e.x*dx+e.y*dy));
    edgeFine=line;
 }
 ${inkAndGlaze}else if(m==2.||m==3.||m==39.||m==79.){
    float tarnish=noise(plane*47.73);
    colour*=.872+.098*grain+.145*tarnish;
    gloss=.621+.17*tarnish;
    metal=vec3(1.,.873,.613);
    conductor=.871;
 }else if(m==1.||m==15.||m==18.||m==40.){
    gloss=m==18.?.731:m==1.?.327:m==40.?.114:.341;
    conductor=m==18.?.815:m==1.?.661:.0;
    colour*=.987+.117*grain;
 }else if(m==80.||m==13.||m==81.){
    colour=counterGrain(colour,q);
    gloss=m==13.?.253:.269;
 }else if(m==82.||m==88.||m==91.||m==105.||m==106.||m==36.){
    colour=woven(colour,q,.0);
 }else if(m==46.||m==69.||m==16.){
    gloss=.657;
 }else if(m==30.)colour*=.974+.054*grain;
 else if(m==7.||m==85.||m==42.){gloss=.413;emission=colour*1.709;}
 if(m==132.){
   float qx=abs(st.x-.5);
   float rib=exp(-qx*96.);
   float edge=exp(-abs(.5-qx)*71.);
   float vein=1.-smoothstep(.033,.193,abs(sin((st.y-qx*.209)*83.)));
   float variegated=field3(point*141.);
   colour=mark.rgb*(.719+.334*st.y+.178*variegated+.067*grain+.233*rib+.126*vein);
   colour+=vec3(.11,.096,.038)*edge;
   emission=colour*.108;
   gloss=.219-.06*vein;
 }
 if(m==130.){
   float rim=smoothstep(.718,1.,st.y);
   float trace=sin((st.x+sin(st.y*3.971)*.019)*71.);
   float vein=smoothstep(.65,.991,trace);
   colour*=.736+.288*st.y+.096*grain+.087*vein;
   colour=mix(colour,vec3(1.,.923,.703),.199*rim);
   emission=.132*colour;
 }
 if(m==69.){
   vec2 uv=point.xz/.055;
   float r=length(uv);
   float bean=noise(uv*17.63)+.351*noise(uv*42.93);
   float bubbles=noise(uv*203.152);
   float froth=smoothstep(.82,.932,r+.146*(bean-.443));
   colour=mix(vec3(.168,.069,.029),vec3(.762,.416,.174)*(.811+.411*bubbles),froth);
   colour+=vec3(.27,.18,.079)*smoothstep(.72,.903,bubbles)*smoothstep(.59,.71,bean);
   gloss=.322+.361*froth;
 }
 if(m==138.){
   colour=latte(point.xz/.055);
   gloss=.367;
 }
 if(m==128.||m==129.){
   float a=field3(point*18.28+sequence*.109);
   float b=field3(point*63.112+a*.741);
   float d=field3(point*211.832);
   float cell=field3(point*526.34+b);
   float bake=mix(.729,1.154,.53*a+.47*b);
   float crust=smoothstep(.553,.856,b+.18*a);
   colour=mark.rgb*(bake+.171*(d-.5)+.086*grain);
   colour.gb*=.853+.189*crust;
   colour.r+=.049*b;
   float flour=smoothstep(.623,.872,d*.361+cell*.44+a*.199);
   float spot=(1.-smoothstep(.117,.301,cell))*(1.-smoothstep(.351,.593,b));
   colour=mix(colour,vec3(1.,.93,.804),flour*(m==128.?.64:.236));
   colour*=1.-spot*.398;
   gloss=(m==128.?.03:.149)+.08*d;
 }
 if(m==37.) {
   float stain=field3(point*111.83);
   float pips=field3(point*514.13);
   colour=mark.rgb*(.871+.209*stain+.094*grain);
   colour.gb*=.764+.214*pips;
   if(mark.r>.52&&mark.g<.368){
      colour.r=min(.954,colour.r+.077);
      colour+=vec3(.305,.268,.072)*pow(max(.0,pips),9.);
   }
   gloss=.424+.147*stain;
 }
 if(m==125.)conductor=.843;
 if(m==137.){
    vec2 uv=st-.5;
    float a=atan(uv.y,uv.x);
    float iris=.124/cos(mod(a+.314,6.283/8.)-.392);
    float focus=smoothstep(iris-.004,iris+.003,length(uv));
    colour*=.452+.548*focus;
    float flare=1.-smoothstep(.0,.008,length((uv-vec2(.213,.171))*vec2(.23,.884)));
    emission+=vec3(.414,.882,.974)*flare;
    gloss=.497;
 }
 if(m==127.||m==135.) {
   if(ceramic.a>.5){
     float pattern=.5+.5*sin(point.y*438.+sin(point.x*221.)*.511);
     float belt=1.-smoothstep(.04,.138,abs(fract(point.y*9.)-.55));
     colour=mix(ceramic.rgb*(.943+.119*grain+.08*pattern),vec3(.964,.773,.434),belt*step(.697,pattern));
     gloss=.573;
   }
 }
 if(m==133.||m==85.||m==7.||m==42.)emission*=switched;
 float grainSize=m==69.?.0000012:m==128.||m==129.?.000361:m==40.?.000159:m==124.||m==131.?.000121:m==122.?.000018:.000031;
 float bump=grainSize*(field3(point*939.66)+.67*field3(point*1927.))*(1.-.48*gloss);
 vec3 face=normalize(spin*n);
 vec3 N=fwidthNormal(face,vec2(dFdx(bump),dFdy(bump)),dFdx(point)*transpose(spin),dFdy(point)*transpose(spin));
 if(dot(V,N)<.0)N=face;
 colour*=1.+.049*edgeFine+.031*grain;
 vec3 c=studio(colour,N,V,gloss,metal,conductor,ao,emission);
 gl_FragColor=vec4(c,1.);
}`
