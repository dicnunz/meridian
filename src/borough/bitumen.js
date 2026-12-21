import { streetUse } from '../valley/gutters.js'
import { dripEdge } from './gardens/umbrellas.js'
import { treadShader } from '../footfall.js'
import { civicPaving } from './gardens/slate.js'
import { tramPools } from './lakeside/roadGlow.js'
import { lux, drops } from './gleam.js'
import { courts } from './pavers.js'
import { reflections } from '../paving.js'
import { lettering } from './paint.js'
import { ironwork, sidewalk, stationSetts } from './masonry.js'

export const streetProjection = `
void streetscape(vec3 delta){
  float a=delta.x/R,si=sin(a*.5),rad=R-eye.y-delta.y;
  vPos=vec3(rad*sin(a),delta.y+2.*rad*si*si,delta.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  depth=1.+gl_Position.w;
  if(casting){ gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return; }
  placeDepth();
}
`
const input = `
centroid varying vec4 district;
centroid varying vec2 st,local;
`
export const roadVertex =
  streetProjection +
  input +
  `
attribute vec4 civil;
void main(){
  district=civil*vec4(1.,1./256.,1./64.,1.);
  st=uv;
  local=position.xz;
  vec3 delta=(modelMatrix[3].xyz-eye)+position;
  streetscape(delta);
}
`
export const roadSurface =
  input +
  `
uniform sampler2D asphalt_02,grass_ground,gravel_road,mirrorMap;
uniform vec2 pixels;
${reflections}
${lettering}
${streetUse}
${sidewalk}
${ironwork}
${stationSetts}
${courts}
${civicPaving}
${treadShader}
${lux}
${drops}
${tramPools}
${dripEdge}
// A low pass of the surveyed roof heights estimates the sky lost to
// nearby buildings. At the larger radius the next block also matters.
// Use two mip levels of the street-light field, including at night.
float streetSky(vec2 p){
   if(fast)return 1.;
   vec2 uv=(p+vec2(1408.,864.))/vec2(2304.,1728.);
   float near=textureLod(publicLight,uv,2.832).a;
   float block=textureLod(publicLight,uv,4.377).a;
   return 1.-min(.197,.531*near+.632*block);
}
// Carry the road geometry through to the highest shots. Thin
// markings merge by coverage in metres per screen pixel. Cheaper
// versions of the gutters and rails survive at this distance too.
vec3 distantPaving(vec3 c,vec2 p,vec2 u,vec2 aa,float type,float w,float span,float flags,float d){
   float tone=noise(p*.076);
   c*=.909+tone*.176;
   float x=abs(u.y);
   float edge=w-x;
   if(type<9.){
     c*=1.-.224*storm;
     if(type<8.){
       if(type==5.){
         float centre=1.-smoothstep(4.139-aa.y*.49,4.139+aa.y*.49,x);
         if(flags>=16.)centre*=1.-smoothstep(-53.,-40.,p.x);
         float line=paintLine(abs(x-1.911)-.72,.108,aa.y);
         c=mix(c,vec3(.426,.386,.351)*(.866+.183*tone-.258*line),centre);
       }
       if(!fast&&d<1846.){
         vec3 marks=cityPaint(c,u,aa,type,w,span,flags,d,.183,tone);
         c=mix(marks,c,smoothstep(1086.,1846.,d));
       }else if(fast){
         float line=paintLine(type==5.?x-4.32:x,type==4.?.293:.126,aa.y);
         c=mix(c,vec3(.714,.593,.432),line*.512);
       }
       c*=1.-.207*paintLine(edge,.322,aa.y);
     }
   }else if(type==10.){
     c*=.912-.259*paintLine(u.y-.357,.428,aa.y);
   }else if(type==14.){
     c*=vec3(.704,.899,1.047);
   }
   return c;
}
void main(){
  float d=length(vPos);
  float type=floor(district.x+.5);
  bool roadway=type<9.;
  bool tar=type<8.;
  vec2 u=st,p=local;
  float w=district.y;
  float len=district.z,flags=floor(district.w+.5);
  float gutter=max(.0,w-abs(u.y));
  if(type==10.)u.y=clamp(u.y,.0,w);
  vec2 a=max(fwidth(u),vec2(.0017));
  vec3 dx=dFdx(vPos),dy=dFdy(vPos);
  vec3 N=normalize(cross(dx,dy));
  vec3 I=vPos/max(d,.0001);
  if(mirroring&&wetMirror>.5&&N.y<-.21)discard;
  if(dot(I,N)>.0)N=-N;
  vec4 field=districtLight(p);
  bool garden=type>=18.&&w>.8;
  vec2 walk=garden?parkDistance(u):vec2(2.);
  if(garden)type=min(walk.x,walk.y)<0.?20.:19.;
  float skyLight=streetSky(p);
  vec3 farBase=vec3(.0);
  if(d>316.){
    vec3 flatColour=garden?lawnBase(walk,flags):parcelColour(type);
    farBase=distantPaving(flatColour,p,u,a,type,w,len,flags,d);
  }
  if(d>435.){
    vec3 base=farBase;
    float sunN=clamp(dot(N,sun),.0,1.);
    vec3 ground=lit(base*(.58+.628*sunN))*skylineShade(streetPoint(p),N,d)*skyLight;
    ground+=lampColour(field,base,type==19.?.716:1.);
    finish(atmos(ground*(1.-.668*field.g),vPos),1.);
    return;
  }
  float shade=streetShade(streetPoint(p),N,d);
  vec3 stone=texture2D(asphalt_02,p*.169).rgb;
  float roadGrain=stone.g-.352;
  float rough=.0;
  float large=noise(p*.063+6.627);
  if(d<143.){
    rough=.69*roadGrain+.639*(texture2D(gravel_road,p*.281).g-.346)+.074*(noise(p*5.312)-.5);
    rough*=1.-smoothstep(77.,143.,d);
  }
  vec3 c;
  if(roadway){
    float flatness=noise(p*.217);
    c=(stone*vec3(.482,.483,.52)+vec3(.089,.091,.093))*(.843+.144*large+.167*flatness);
    if(tar){
      float x=abs(u.y);
      bool rail=type==5.,wide=type==4.;
      bool circle=type==6.;
      float lane=rail?6.329:wide?2.414:circle?1.651:type==3.?2.109:type==7.?2.027:1.834;
      float inner=abs(x-lane);
      if(rail||wide)inner=min(inner,abs(x-(rail?9.859:5.786)));
      float wear=abs(inner-.822-.096*(flatness-.5));
      float rubber=1.-smoothstep(.07,.471,wear);
      float off=min(u.x,len-u.x);
      float brake=exp(-.121*abs(off-6.31));
      float edge=1.-smoothstep(.251,1.71,gutter);
      c*=1.-(.12+.101*brake+.046*large)*rubber+.071*edge;
      float median=type==5.?1.-smoothstep(4.111,4.246,x):0.;
      if(flags>=16.)median*=1.-smoothstep(-53.,-40.,p.x);
      c=mix(c,vec3(.463,.418,.372)*(.877+.162*large+.511*rough),median);
      c=bedding(c,p,u,a,gutter,rubber,brake,median,d,rough,stone.g,len,I,N);
      if(d<151.){
        vec2 q=u+vec2(noise(u*.312),flatness)*.153;
        float crack=repeatLine(q.y+.031*noise(p*3.124),.017,3.71,a.y);
        float expansion=repeatLine(q.x,.028,12.67,a.x);
        c*=1.-(.42*crack+.344*expansion)*smoothstep(.282,.63,flatness);
        float grit=.84*rough+.091*(noise(p*1.62)-.5);
        c+=vec3(.011,.01,.009)*grit;
        float slab=1.-smoothstep(.285-a.y*.5,.305+a.y*.5,gutter);
        vec3 stone=vec3(.485,.47,.448)*(.871+.13*flatness+rough-.251*repeatLine(u.x,.018,.907,a.x));
        c=mix(c,stone,slab);
        c*=1.-.39*exp(-6.1*gutter)-.191*paintLine(gutter-.318,.015,a.y);
        c=sewer(c,vec2(u.x+.77*sign(u.y),gutter),a,rough,d);
        c=manhole(c,vec2(mod(u.x+3.817,41.57)-20.78,u.y-lane-.341),a,rough,d);
      }
      float pits=smoothstep(.52,.924,.74-noise(p*1.4)+abs(rough)*2.953);
      vec3 decor=cityPaint(c,u,a,type,w,len,flags,d,pits,flatness);
      c=scratchedPaint(c,decor,p,a,d,rough,brake);
    }else{
      c*=.95+.074*large;
      c=manhole(c,u-vec2(1.81,1.264),a,rough,d);
    }
  }else if(type==10.)c=footpath(u,a,w,len/255.,rough,large,d);
  else if(type==11.||type==12.){
      float seam=repeatLine(u.x,.022,1.072,a.x);
      c=vec3(.52,.508,.471)*(.703+rough+.151*large-.311*seam+.32*exp(-17.*abs(u.y)));
  }else if(garden)c=publicPlot(p,a,large,rough,flags,d,walk);
  else if(type>=18.)c=buildingPlot(p,a,large,rough,type,flags,d);
  else c=sett(u,a,rough,large,type,flags,d);
  if(d<32.&&(tar||type==10.))
    c=sweep(c,p,tar?gutter:u.y,large,d,max(a.x,a.y));
  if(d<15.25&&shoeCount>0)c=pressSoles(c,vPos.xz,d,rough*.73);
  float sunN=clamp(dot(N,sun),.0,1.);
  float view=clamp(-dot(I,N),.0,1.);
  float fresnel=pow(1.-view,4.);
  float cover=garden&&storm>.13 ? rainCover(vPos+eye)*(1.-smoothstep(21.,38.,d)) : 0.;
  float wet=smoothstep(.31,.89,storm)*(1.-cover);
  if(type==14.){
    vec3 r=reflect(I,N);
    c=mix(c,air(r)*vec3(.997,.942,.91),.172+.621*fresnel);
    c+=pow(max(.0,dot(r,sun)),58.)*.481*day;
  }else{
    float shallow=(roadway?.738:.359)*wet;
    c*=1.-shallow*.354;
    c+=vec3(.154,.186,.212)*fresnel*(.26+shallow);
    float spec=pow(max(.0,dot(reflect(I,N),sun)),mix(29.,85.,wet));
    c+=spec*vec3(.113,.097,.089)*day*(1.-storm*.8);
  }
  if(d>316.){
    c=mix(c,farBase,smoothstep(316.,435.,d));
  }
  c=max(c,vec3(.007));
  if(autoCount>0&&d<71.)c*=roadContact(vPos);
  vec3 pool=lampColour(field,c,type==19.?.716:1.);
  c=(lit(c*(.58+.628*sunN))*shade*skyLight+pool)*(1.-.668*field.g);
  if(type!=15.&&type!=19.) c+=speculars(I,N,rough,d,wet);
  c+=passingLights(vPos);
  #ifndef ECONOMY
  if(wetMirror>.0&&!mirroring&&N.y>.711&&type!=14.&&type!=19.&&type!=15.&&cover<.999)
     c=mix(wetPaving(c,p,I,N,tar?clamp(4.538-gutter,0.,4.538):type==8.?1.714:5.316,1.,d,rough,vPos.y+eye.y),c,cover);
  #endif
  if(d<142.)c=streetcarPool(c,p,-I,wet);
  finish(atmos(c,vPos),1.);
}`
