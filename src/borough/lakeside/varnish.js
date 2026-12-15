import { streetProjection } from '../bitumen.js'
import { lux } from '../gleam.js'
import { plateShader } from './plates.js'

// Materials 130–187 are the plates as printed. Above them are the
// blanks whose type, hand positions or lamps change throughout a trip.
export const L = Object.freeze({
  print: 130,
  name: 190,
  number: 191,
  destination: 192,
  advert: 193,
  complementary: 194,
  tens: 195,
  units: 196,
  clock: 197,
  speed: 198,
  air: 199,
  crest: 200,
  badge: 201,
  line: 202,
  moquette: 203,
  boarding: 204,
  daylight: 205,
  opal: 206,
  lights: 207,
  brake: 208,
  bronze: 209,
  green: 210,
  stripe: 211,
  ceiling: 212,
  prism: 213,
  whistle: 214,
  split: 215,
  wheel: 216,
  belt: 217,
  paper: 218,
  decal: 219,
  glass: 220,
  opaque: 221,
  glow: 222,
  leather: 223,
  roof: 224,
  tread: 225,
  shadow: 226,
  wool: 227,
  button: 228,
  mirror: 229,
})
export const inputs = `
centroid varying vec4 tintMetal,shape;
centroid varying vec2 letter;
centroid varying vec3 axisNormal,Tpost,body;
flat varying vec4 carriage,source;
`
export const depotVertex =
  streetProjection +
  inputs +
  `
uniform vec4 lakesideInfo[8];
attribute vec4 tint,facet,siting,stretch,detail;
attribute vec3 roundNormal;
void main() {
  float c=cos(siting.w),s=sin(siting.w);
  mat2 frame=mat2(c,-s,s,c);
  vec3 shift=position*stretch.xyz;
  shift.y+=dot(shift.xz,detail.xy);
  shift.xz=frame*shift.xz;
  Tpost=siting.xyz+shift;
  if(!casting){
    tintMetal=tint;
    shape=facet*vec4(1./1024.,1./1024.,1./4096.,1.);
    axisNormal=roundNormal;
    axisNormal.xz=frame*axisNormal.xz;
    letter=uv;
    body=position;
    carriage=lakesideInfo[int(detail.z+.5)];
    source=detail;
  }
  streetscape((modelMatrix[3].xyz-eye)+Tpost);
}
`

const weathering = `
vec3 alignFace(vec3 I){
    vec3 q;
    if(dot(axisNormal,axisNormal)>.04) q=normalize(axisNormal);
    else {
       vec3 a=cross(dFdx(vPos),dFdy(vPos));
       q=a*inversesqrt(max(1.e-30,dot(a,a)));
    }
    return dot(q,I)>.0?-q:q;
}
vec3 cityReflection(vec3 r,float d,float width){
   float factor=smoothstep(-.135,.347,r.y);
   vec3 sky=air(r);
   vec3 land=lit(vec3(.127,.112,.083));
   vec3 through=mix(land,sky,.194+.728*factor);
   if(d<37.&&r.y>-.26){
      float line=4.6*r.x+4.18*r.z;
      float feather=width+min(.137,.69*fwidth(line));
      float rib=1.-smoothstep(.025,.027+feather,abs(fract(line)-.5));
      float high=smoothstep(.147,.81,r.y);
      through*=1.-(1.-smoothstep(17.,37.,d))*rib*(.154+.228*high);
   }
   return through;
}
`
const dials = `
uniform vec3 gardenHands;
float pointer(vec2 p,float ang,float w,float start,float length,float fw) {
   vec2 a=vec2(sin(ang),cos(ang));
   float u=dot(p,a);
   float side=abs(p.x*a.y-p.y*a.x);
   float edge=max(max(start-u,u-length),side-w*(1.-.47*u));
   return 1.-smoothstep(-fw,fw,edge);
}
vec3 face(float m,vec2 q){
    bool watch=m==197.;
    vec3 base=signPaint(vec2(q.x,1.-q.y),watch?19:m==198.?18:31);
    vec2 p=vec2(q.x,1.-q.y)*2.-1.;
    float fw=max(.0025,.71*max(fwidth(p.x),fwidth(p.y)));
    if(watch){
       float hour=pointer(p,gardenHands.x,.049,-.153,.571,fw);
       float minute=pointer(p,gardenHands.y,.036,-.224,.812,fw);
       float second=pointer(p,gardenHands.z,.013,-.235,.886,fw);
       base=mix(base,vec3(.081,.173,.147),max(hour,minute));
       base=mix(base,vec3(.817,.146,.044),second);
    }else{
       float each=m==198.?carriage.y*.072:carriage.z*.2;
       float a=mix(-2.141995,1.427997,clamp(each,.0,1.));
       base=mix(base,vec3(.987,.411,.142),pointer(p,a,.029,-.162,.871,fw));
    }
    float r=length(p);
    base=mix(base,vec3(.793,.519,.184),1.-smoothstep(.069-fw,.069+fw,r));
    return base*(1.-.416*smoothstep(.841,.997,r));
}
float symbol(float seconds,float tens){
  return mod(floor(seconds/(tens>.5?10.:1.)),10.);
}
vec3 flap(vec2 q,float timer,float tens) {
    float n=ceil(max(.0,timer));
    float stage=timer<=0.?0.:1.-smoothstep(.0,.169,fract(-timer));
    float a=stage*3.14159;
    float h=.5*cos(a);
    float which=n,y=q.y-.5;
    bool moving=stage>0.&&h*y<.0&&abs(y)<abs(h);
    if(moving) {
       q.y=.5+y/max(.028,abs(h))*.5;
       which+=step(.0,-h);
    }else if(stage>0.&&y<.0)which+=1.;
    float show=symbol(which,tens);
    float color=moving?1.-.51*sin(a):1.;
    return signPaint(q,40+int(show+.5))*color;
}
`
export const stationPaper = `
vec3 enamel(float m, vec2 q, inout vec3 light,float dark){
    vec3 c=vec3(1.);
    float opacity=.267+.237*dark;
    int station=int(source.z+.5);
    if(m<=187.)c=signPaint(q,int(m)-130);
    if(m==190.)c=signPaint(q,station);
    if(m==191.)c=signPaint(q,32+int(source.w+.5));
    if(m==192.){
       c=signPaint(q,8+station);
       opacity=.638+.338*dark;
    }
    if(m==193.||m==194.)c=localPrint(q,(station+(m==194.?3:0))%8);
    if(m==195.||m==196.){
       c=flap(q,carriage.x,m==195.?1.:0.);
       opacity=.778+.12*dark;
       if(carriage.x<.0)c*=vec3(.463,1.,.802);
    }
    if(m>=197.&&m<=199.){
       c=face(m,letter);
       opacity=.14+dark*.509;
    }
    if(m==200.||m==201.)c=signPaint(vec2(letter.x,1.-letter.y),m==200.?17:16);
    if(m==202.){
       c=signPaint(q,21);
       vec2 delta=(vec2(q.x,1.-q.y)*vec2(763.18,379.18)+2.41)-stops[station];
       float r=length(delta);
       vec3 amber=vec3(1.,.217,.031);
       float halo=exp(-.003*r*r);
       float band=smoothstep(11.,16.,r)-smoothstep(19.,21.,r);
       light+=(halo*.522+band*.648)*amber*(.821+.173*sin(clock*5.283));
    }
    light+=c*opacity*vec3(1.035,.984,.915);
    return c;
}
`
export const solidLine =
  inputs +
  lux +
  plateShader +
  weathering +
  dials +
  stationPaper +
  `
#ifdef ONBOARD
varying vec2 enamelLight;
uniform mat4 hollisBody;
uniform sampler2D hollis;
uniform int seatMask,saloonCar;
uniform vec4 inTheAisle[6];
float weightOfPeople(vec3 p) {
   if(int(source.w+.5)!=saloonCar||p.y>2.16||p.y<.166||abs(p.x)>1.171)return 1.;
   float shade=1.;
   if(abs(p.z)<3.409) {
      float place=clamp(floor(p.z/.627+5.),0.,9.);
      int index=int(place)+(p.x>.0?10:0);
      if((seatMask&(1<<index))!=0){
         vec2 q=vec2(abs(p.x),p.z-(place-4.5)*.627);
         if(p.y>1.109){
            vec3 back=vec3((q.x-.883)*3.73,q.y*3.78,(p.y-1.497)*2.628);
            vec3 hip=vec3((q.x-.742)*2.68,q.y*3.86,(p.y-1.346)*6.52);
            shade-=max(.642*exp(-dot(back,back)),.791*exp(-dot(hip,hip)));
         }else{
            vec2 heel=vec2((q.x-.36)*4.81,(abs(q.y)-.099)*8.871);
            shade-=.671*exp(-dot(heel,heel));
         }
      }
   }
   if(p.y<1.137&&abs(p.z)>2.399) {
      for(int k=0;k<6;k++){
         vec4 f=inTheAisle[k];
         if(f.w<=.01)continue;
         vec3 q=(p.xzy-f.xyz)*vec3(3.231,3.451,6.756);
         shade-=f.w*.481*exp(-dot(q,q));
      }
   }
   return max(.149,shade);
}
vec3 luminaire(vec3 p,vec3 ray,float gloss){
   vec3 r=ray*mat3(hollisBody);
   vec2 hv=vec2(0.);
   if(r.y>.05){
      float h=(3.016-p.y)/r.y;
      vec2 q=p.xz+r.xz*h;
      float z=abs(q.y);
      vec2 delta=vec2(q.x,min(abs(z-min(2.,floor(z/1.563+.5))*1.563),abs(z-5.037)));
      float k=dot(delta,delta)/(.052+(.292-gloss*.507)*abs(h));
      hv=vec2(1./(1.+k),1./(1.+.61*abs(h)));
   }
   float wall=(sign(r.x)*1.21-p.x)/(r.x+1.e-7);
   vec2 hit=p.yz+r.yz*wall;
   float window=smoothstep(1.51,1.848,hit.x)*(1.-smoothstep(2.584,2.899,hit.x))*(1.-smoothstep(5.19,5.73,abs(hit.y)));
   window*=1.-.648*(1.-smoothstep(.043,.11,abs(fract(hit.y*.941+.5)-.5)));
   return vec3(1.,.644,.311)*hv.x*hv.y*.516+window*air(ray)*(.275+.871*gloss);
}
vec3 carriageLight(vec3 n,float reach,float cosine,float inside, vec3 base) {
   vec3 sky=1.35*texture2D(hollis,enamelLight).rgb;
   vec3 local=2.41*texture2D(hollis,enamelLight-vec2(.0,.5)).rgb;
   float beam=clamp(1.-(1.-reach)/max(.083,.494*(.6+.4*day)*(1.-storm*.76)),.0,1.);
   float high=.5+.5*n.y;
   vec3 ambient=mix(vec3(.029,.043,.053),vec3(.073,.088,.107),high);
   vec3 glass=sky*sky*(.691+.517*inside);
   vec3 bulb=local*local;
   float rain=(1.-.346*storm);
   float power=(.067+day*.933)*rain;
   vec3 light=(glass+ambient)*power*mix(vec3(.581,.724,1.029),vec3(1.,.984,.933),day);
   light+=(bulb+vec3(.014,.009,.005)*inside)*(1.107-.652*day);
   vec3 directSun=mix(vec3(1.17,1.06,.924),vec3(1.367,.757,.324),gold);
   light+=cosine*directSun*beam*day*(1.-.96*storm)*1.021;
   light+=stormPulse.w*.61*(glass+ambient)*vec3(.632,.859,1.112);
   if(torch.w>.001)light+=max(vec3(.0),lit(vec3(1.))-vec3(.09+day*.875))*.833;
   return base*sqrt(max(light,vec3(.0001)));
}
#endif
void main(){
   float m=floor(tintMetal.w+.5);
   float d=length(vPos);
   vec3 I=vPos/max(.0001,d);
   vec3 N=alignFace(I);
   float dark=1.-smoothstep(.08,.848,day);
   vec2 ext=max(vec2(.0009),shape.xy);
   vec2 coords=clamp(letter/ext,.0,1.);
   vec3 paint=tintMetal.rgb*mix(1.,1./max(.29,shape.z),.723);
   vec3 emission=vec3(.0);
   float near=1.-smoothstep(8.,33.,d);
   float f=.0,seam=.0;
   float fresnel=pow(max(.0,1.+dot(N,I)),3.);
   float glint=.074;
   vec3 warmth=vec3(1.);
   if(d<33.){
      vec2 grain=letter*67.8+body.y*.341;
      f=(noise(grain)-.5)*near;
      if(shape.w==2.){
          vec2 a=min(letter,ext-letter);
          float edge=max(.0,min(a.x,a.y));
          float l=1.-smoothstep(.0006,.0037+.00028*d,edge);
          seam=near*(.28*l-.234*exp(-edge*79.));
          paint+=.059*l*near;
      }
   }
   if(m>=130.&&m<=202.){
      paint=enamel(m,coords,emission,dark);
      glint=.091;
   }else if(m==203.){
      paint=moquette(letter/.586)*tintMetal.rgb;
      glint=.028;
      paint*=.85+.239*noise(letter*342.);
   }else if(m==7.||m==204.||m==205.||m==206.||m==207.||m==208.||m==214.){
      if(m==204.)paint=carriage.x<.0?vec3(.103,1.,.657):vec3(1.,.512,.064);
      if(m==208.)paint*=carriage.z>.37?1.514:.298;
      float lum=m==206.?.761+.223*dark:1.28;
      emission=paint*lum;
      paint*=.36;
      glint=.159;
   }else if(m==13.||m==212.){
      vec2 u=letter*vec2(2.73,81.);
      u.y+=2.381*noise(u*vec2(.679,.035));
      float w=noise(u)+.461*noise(u*vec2(2.31,4.47));
      paint*=.821+.24*w+.109*f;
      glint=.098;
   }else if(m==2.||m==3.||m==18.||m==209.){
      glint=m==18.?.436:.378;
      warmth=m==18.?vec3(.946,.998,1.044):m==3.?vec3(1.24,.687,.491):vec3(1.18,.839,.437);
      float stain=noise(body.xz*7.931+body.y*3.617);
      paint*=.877+.173*stain+.159*f;
      glint*=.791+.334*stain;
   }else{
      if(m==1.||m==15.||m==210.||m==211.||m==216.)glint=.156+.078*storm;
      paint*=1.+.123*f;
   }

   #ifdef ONBOARD
   float height=body.y;
   if(m==210.||m==211.){
      int id=int(source.w+.5);
      vec3 exterior=id==0?vec3(.036,.236,.189):id==1?vec3(.594,.105,.066):id==2?vec3(.062,.201,.31):id==3?vec3(.349,.061,.081):id==4?vec3(.118,.341,.309):id==5?vec3(.681,.325,.043):vec3(.113,.163,.171);
      vec3 upper=id==0?vec3(.994,.849,.533):id==2?vec3(.903,.884,.794):id==3?vec3(.984,.707,.419):id==5?vec3(.996,.872,.631):vec3(.974,.888,.716);
      paint*=m==210.?exterior:upper;
      vec2 u=(body.xz+body.y*vec2(.64,1.3))*3.417;
      paint*=.961+.067*noise(u)+.027*f;
      glint=.214+.067*storm;
   }
   if(m==222.){
      float ring=1.-smoothstep(.24,.92,letter.y);
      vec2 q=vec2(cos(letter.x*6.2831),sin(letter.x*6.2831))*letter.y;
      float fresnel=sin(q.x*102.)+.241*cos(q.y*39.);
      paint*=.916+.099*fresnel;
      emission=paint*(.853+ring*.729+.326*dark);
   }
   if(m==228.||(m==158.&&source.y>0.)){
      if(source.y>0.)emission+=vec3(1.,.21,.029)*(.64+.151*sin(clock*4.81));
      glint=.221;
   }
   if(m==223.){glint=.093;paint*=.924+.097*noise(letter*107.);}
   if(m==224.){
      vec2 q=body.xz;
      float rim=smoothstep(.796,1.321,abs(body.x));
      float worn=noise(q*1.211)+.526*noise(q*8.592)+.373*noise(q*53.);
      paint*=.717+.221*worn-.173*rim;
      glint=.08+.19*storm;
   }
   if(m==225.){
      vec2 q=letter*vec2(43.,31.);
      float r=length(fract(q)-.5);
      paint*=1.-.298*(1.-smoothstep(.18,.29,r))*near;
      glint=.14;
   }
   if(m==221.){
      paint=vec3(.113,.17,.16);
      emission+=vec3(.863,.554,.273)*.496*dark;
      glint=.27;
   }
   if(m==208.)emission=vec3(1.13,.051,.029)*(source.x>.1||carriage.w>.5?1.:.311);
   #endif
   paint*=1.+seam;
   float shade=streetShade(Tpost,N,d);
   float bounced=.499+.163*N.y+.061*max(.0,-dot(sun,N));
   float incidence=clamp(dot(N,sun),0.,1.);
   float contact=1.-.297*exp(-3.967*max(.0,body.y));
   vec3 c=lit(paint*(bounced+.705*incidence))*shade;
   if(day<.874)c+=lampColour(districtLight(Tpost.xz),paint,.774);
   #ifdef ONBOARD
   float cabin=1.-smoothstep(1.051,1.218,abs(body.x));
   cabin*=smoothstep(.752,.926,height)*(1.-smoothstep(3.113,3.224,height))*(1.-smoothstep(6.146,6.337,abs(body.z)));
   // Daylight through the side windows and practical incandescent
   // lamps make up the ambient term under the barrel roof.
   float up=smoothstep(1.022,1.698,height);
   float under=smoothstep(1.731,2.91,height);
   float shadow=1.-.41*cabin*(1.-.71*up);
   c*=mix(.65,1.,smoothstep(.22,.821,height));
   c*=shadow;
   c+=cabin*(paint+.024)*vec3(1.069,.741,.439)*(.127+.483*dark)*(.648+.362*up);
   if(enamelLight.x>.0){
      vec3 bounce=carriageLight(N,shade,incidence,cabin,paint);
      if(day<.87)bounce+=lampColour(districtLight(Tpost.xz),paint,.642*(1.-cabin));
      float intensity=1.-smoothstep(22.,36.,d);
      c=mix(c,bounce,intensity*(.636+.303*cabin));
   }
   if(cabin>.04&&glint>.056&&d<21.){
      vec3 warm=luminaire(body,reflect(I,N),glint);
      c+=warm*warmth*glint*cabin*(.729+.553*fresnel);
   }
   if(d<21.)c*=weightOfPeople(body);
   if(m==203.)c*=1.061;
   if(m==229.) {
      vec3 ray=reflect(I,N);
      c=cityReflection(ray,d,.039)*.91+.01;
      glint=.176;
   }
   #endif
   c=c*contact+emission;
   if(d<214.){
       vec3 r=reflect(I,N);
       float ray=clamp(dot(sun,r),.0,1.);
       float streak=pow(ray,87.+117.*glint)*shade*day*(1.-.812*storm);
       vec3 sky=cityReflection(r,d,.127);
       float shine=glint*(.224+fresnel);
       c+=warmth*(sky*shine+1.19*glint*streak);
   }
   finish(atmos(max(vec3(.002),c),vPos),1.);
}
`

// A single pane rather than two dark blended surfaces. The distorting
// highlights move in grainy rivulets and vanish under the canopy.
export const lineGlass =
  inputs +
  weathering +
  `
#ifdef ONBOARD
uniform vec2 wiperPhase;
#endif
float rainGlass(vec2 q,float t){
   vec2 a=q+vec2(.0,t);
   vec2 id=floor(a);
   float seed=hash(id);
   vec2 g=fract(a)-.5-vec2(seed-.5,hash(id+5.)-.5)*.584;
   g.x+=.053*sin(5.61*g.y+41.2*seed);
   float spot=length(g*vec2(1.,1.329));
   float r=.17*seed+.016;
   float head=1.-smoothstep(r*.614,r,spot);
   float fading=1.-smoothstep(.11,.451,g.y);
   return head+.296*fading*step(.0,g.y)*(1.-smoothstep(.0,r*.362,abs(g.x)));
}
void main(){
   float d=length(vPos);
   vec3 I=vPos/max(.00001,d);
   vec3 N=alignFace(I);
   float edge=pow(clamp(1.+dot(N,I),.0,1.),3.);
   float wet=smoothstep(.121,.841,storm)*(1.-smoothstep(5.,21.,d));
   #ifdef ONBOARD
   if(tintMetal.w==220.){
      vec2 p=body.xy-vec2(0.,2.719);
      float r=length(p),a=atan(p.x,-p.y);
      float left=a+.893;
      float extent=1.73*wiperPhase.y;
      float sweep=smoothstep(-.041,.01,left)*(1.-smoothstep(extent-.01,extent+.041,left));
      // Each half-cycle crosses this point once. Rivulets build up
      // again with the time since the blade swept through this pixel.
      float arc=acos(clamp(1.-2.*left/max(.01,extent),-1.,1.));
      float dt=min(mod(wiperPhase.x-arc,6.283185),mod(wiperPhase.x+arc,6.283185));
      float wiped=sweep*smoothstep(.327,.381,r)*(1.-smoothstep(.773,.821,r));
      wet*=1.-(.994-.582*smoothstep(.12,6.06,dt))*wiped;
   }
   #endif
   float water=.0;
   if(wet>.01){
      vec2 q=letter*vec2(12.491,5.931);
      water=wet*(rainGlass(q,clock*.794)+.777*rainGlass(q*2.713,0.));
      N=normalize(N+vec3(.083,-.212,.063)*water);
   }
   vec3 shine=reflect(I,N);
   float sunDot=pow(max(dot(shine,sun),.0),111.);
   vec3 reflected=cityReflection(shine,d,.037);
   float film=noise(letter*9.+.16*body.y);
   vec3 c=reflected*(.817+.191*film)+lit(tintMetal.rgb*.229);
   c+=vec3(1.,.958,.841)*sunDot*day*(1.-.85*storm);
   float a=.124+.378*edge+.069*film+.281*water;
   if(tintMetal.w==213.){
      float etch=1.-smoothstep(.0,.074,abs(letter.y-.976));
      a+=.369*etch;
      c+=lit(vec3(.316)*etch);
   }
   #ifdef ONBOARD
   float dark=1.-smoothstep(.08,.848,day);
   a*=.71+.071*dark;
   c+=vec3(.114,.069,.031)*dark;
   #endif
   finish(atmos(c,vPos),min(.89,a));
}
`
