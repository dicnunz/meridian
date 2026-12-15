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
    vec2 p=q*2.-1.;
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
    if(m==193.||m==194.)c=signPaint(q,22+int(mod(source.z+(m==194.?2.:.0),4.)));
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
   paint*=1.+seam;
   float shade=streetShade(Tpost,N,d);
   float bounced=.499+.163*N.y+.061*max(.0,-dot(sun,N));
   float incidence=clamp(dot(N,sun),0.,1.);
   float contact=1.-.297*exp(-3.967*max(.0,body.y));
   vec3 c=lit(paint*(bounced+.705*incidence))*shade;
   if(day<.874)c+=lampColour(districtLight(Tpost.xz),paint,.774);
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
   finish(atmos(c,vPos),min(.89,a));
}
`
