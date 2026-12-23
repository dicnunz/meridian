import { silvering } from '../looking.js'
import { streetProjection } from '../bitumen.js'
import { lux } from '../gleam.js'
export const L = Object.freeze({
  enamel: 123,
  name: 124,
  icon: 125,
  trade: 126,
  service: 127,
  offer: 128,
  plaque: 129,
  address: 130,
  ink: 131,
  braid: 132,
  canvas: 133,
  scallop: 134,
  stripe: 135,
  reed: 136,
  flag: 137,
  amber: 138,
  chrome: 139,
  frosted: 140,
  oak: 141,
  limestone: 142,
  line: 143,
  oilcloth: 144,
  dial: 145,
  hanging: 146,
  paper: 147,
  stencil: 148,
  frosting: 149,
  nail: 150,
  foundation: 151,
  tread: 152,
  promise: 153,
  return: 154,
  entry: 155,
  fittings: 156,
  private: 157,
  receiving: 158,
})
const io = `
centroid varying vec4 pigment,sizes;
centroid varying vec3 normalHint,plot;
centroid varying vec2 st;
flat varying vec4 firm;
flat varying vec3 colour;
flat varying vec2 proportions;
`
export const paintingVertex =
  streetProjection +
  io +
  `
attribute vec4 tint,facet,siting,stretch,detail;
attribute vec3 roundNormal;
uniform vec2 doorAngle;
vec3 swatch(float number){
   float value=floor(number+.5);
   float r=floor(value*(1./65536.));
   float b=mod(number,256.);
   return vec3(r,floor(mod(number,65536.)*(1./256.)),b)*(1./255.);
}
void main(){
   float s=sin(siting.w),c=cos(siting.w);
   mat2 rot=mat2(c,-s,s,c);
   vec3 at=position*stretch.xyz;
   float m=tint.w;
   vec3 n=roundNormal/stretch.xyz;
   if(stretch.w==-71.&&abs(detail.x-doorAngle.x)<.01){
      float side=sign(position.x);
      vec2 pivot=vec2(side*.491*stretch.x,.020);
      float theta=-side*doorAngle.y*1.586;
      float sn=sin(theta),cs=cos(theta);
      mat2 leaf=mat2(cs,-sn,sn,cs);
      n.xz=leaf*n.xz;
      at.xz=leaf*(at.xz-pivot)+pivot;
   }
   if(stretch.w==-31.&&m!=151.)at.y=position.y;
   if(stretch.w<=-100.)at.y+=(stretch.w+100.)*position.z;
   if(m==137.){
      float t=clock*2.41+storm*1.13*sin(clock*1.186)+siting.x*1.366+siting.z*.31;
      float w=clamp((position.z-.163)*1.12,0.,1.);
      float lift=-position.y*.563+.268;
      float wave=.116*sin(t+9.17*at.z+position.y*2.216)+.049*cos(t*1.61-position.y*7.443+12.371*at.z);
      at.x+=wave*lift*w*(1.+.93*storm)*mix(1.,.55,stretch.w);
      at.y+=.091*abs(wave)*w;
   }else if(m==134.||m==135.){
      float motion=clock*1.872+siting.z*.216+siting.x*.293;
      at.z+=(.012+.021*storm)*sin(motion+at.x*4.38)*smoothstep(.232,.96,uv.y);
   }
   at.xz=rot*at.xz;
   plot=at+siting.xyz;
   if(!casting){
      n.xz=rot*n.xz;
      normalHint=n;
      pigment=tint;
      st=uv;
      sizes=facet*vec4(.0009765625,.0009765625,.000244140625,1.);
      firm=vec4(detail.xy,stretch.w,detail.w);
      colour=swatch(detail.z);
      proportions=stretch.xy;
   }
   vec3 delta=(modelMatrix[3].xyz-eye)+plot;
   streetscape(delta);
}
`
export const engrave = `
uniform sampler2D shophands;
float printField(float id,vec2 uv,float sub,float squarePlate){
   vec2 base=vec2(mod(id,16.)*256.,floor(id*.0625)*64.);
   float size=mix(244.,52.,squarePlate);
   vec2 q=vec2(6.+64.*sub,5.)+vec2(size,54.)*clamp(uv,.0,1.);
   vec2 tap=vec2(base.x+q.x,4096.-base.y-q.y);
   vec2 u=dFdx(tap),v=dFdy(tap);
   float deriv=max(length(u),length(v));
   float cap=min(1.,12./max(.01,deriv));
   float ink=textureGrad(shophands,tap/4096.,cap*u/4096.,cap*v/4096.).r;
   float edge=clamp(fwidth(ink)*.531,.039,.268);
   float coverage=smoothstep(.486-edge,.486+edge,ink);
   return mix(coverage,clamp(ink*1.104,0.,1.),smoothstep(1.44,4.32,deriv));
}
float squareMark(float id,float tile,vec2 uv){
   return printField(id,uv,tile,1.);
}
float autograph(float id,vec2 uv){return printField(id,uv,.0,.0);}
vec3 brightInk(vec3 dye) {
  float paper=step(.52,dot(dye,vec3(.28,.615,.105)));
  return mix(vec3(1.,.893,.662),vec3(.068,.151,.143),paper);
}
`
export const paintingSurface =
  io +
  lux +
  engrave +
  `
void main(){
   float d=length(vPos);
   vec3 ray=vPos/max(.0001,d);
   vec3 n=cross(dFdx(vPos),dFdy(vPos));
   if(dot(normalHint,normalHint)>.021)n=normalHint;
   n=normalize(n);
   if(dot(n,ray)>.0)n=-n;
   vec3 N=n;
   float m=floor(pigment.w+.5);
   vec2 xy=st;
   float id=firm.x;
   float code=firm.y;
   float mood=firm.w;
   float alt=fract(id*.78251+code*.47177);
   float dark=1.-smoothstep(.057,.818,day);
   float shade=streetShade(plot,n,d);
   float sunward=max(.0,dot(n,sun));
   float edge=pow(1.-clamp(-dot(ray,n),.0,1.),3.);
   float gleam=.023;
   float tiny=1.-smoothstep(12.,38.,d);
   float speck=.0,age=.0;
   vec2 work=plot.xz+vec2(.08,.39)*plot.y;
   vec2 site=vec2(dot(plot.xz,vec2(.8363,.9886)),plot.y);
   vec3 base=pigment.rgb*(.563+.437/max(.291,sizes.z));
   vec3 emission=vec3(0.),reflection=vec3(1.);
   vec3 dye=colour,ink=brightInk(dye);
   if(d<38.){
      speck=(noise(81.312*site+plot.y*.219)-.5)*tiny;
      age=(noise(site*vec2(1.873,8.914)+plot.z*.071)-.5)*tiny;
      if(sizes.w==2.){
         vec2 dist=.5*sizes.xy-abs(st-.5*sizes.xy);
         float e=min(dist.x,dist.y);
         base*=1.+.237*(1.-smoothstep(.0004,.0048,e))*tiny-.207*exp(-e*66.)*tiny;
      }
   }
   if(m==151.||m==152.){
      vec2 q=vec2(dot(plot.xz,vec2(.838,.992)),dot(plot.xz,vec2(-.992,.838))+plot.y);
      float wear=noise(q*2.73);
      float grain=.912+.159*noise(q*13.67)+.21*speck+.154*age;
      float damp=1.-.122*storm*(1.57-wear);
      float foundation=m==151.?1.:0.;
      float ledge=(1.-foundation)*max(.0,n.y);
      float width=proportions.x;
      float tiles=round(width/.757);
      float edgeX=abs(fract(st.x*tiles+.5)-.5);
      float gap=(1.-smoothstep(.001,.012+fwidth(edgeX)*.568,edgeX))*tiny;
      float coursing=.0;
      if(foundation>.5){
         float line=plot.y*3.913;
         float column=dot(plot.xz,vec2(.956,.833))*1.587+.5*mod(floor(line),2.);
         vec2 pos=vec2(column,line);
         vec2 joint=abs(fract(pos+.5)-.5);
         vec2 mortar=vec2(1.)-smoothstep(vec2(.005),vec2(.021)+.475*fwidth(pos),joint);
         coursing=.12*hash(floor(pos))-.27*max(mortar.x,mortar.y);
         gap=.0;
      }
      base*=colour*grain*damp*(.978-.257*foundation+.103*ledge-.22*gap+coursing);
      gleam=ledge*(.047+.153*storm);
   }else if(m==123.||m==131.||m==132.||m==143.){
      vec3 finishC=dye;
      if(m==131.)finishC=ink;
      if(m==132.)finishC=mix(vec3(.769,.516,.238),vec3(.947,.784,.439),.71*alt);
      if(m==143.)finishC=dye*.691+vec3(.032,.021,.016);
      base*=finishC*(1.+.126*age+.087*speck);
      gleam=m==132.?.455:.123;
      if(m==132.)reflection=vec3(1.,.821,.417);
      emission=base*dark*(.069+.112*alt);
   }else if(m==124.||m==125.||m==126.||m==127.||m==128.||m==129.||m==130.||m==137.||m==146.||m==148.||(m>=153.&&m<=158.)){
      float nameplate=.0;
      if(m==124.)nameplate=autograph(id,xy);
      else if(m==125.||m==146.)nameplate=squareMark(944.+code,floor(alt*3.92),xy);
      else if(m==126.)nameplate=autograph(956.+code,xy);
      else if(m==127.)nameplate=autograph(968.+code,xy);
      else if(m==128.)nameplate=autograph(980.+code,xy);
      else if(m==129.||m==148.)nameplate=autograph(firm.z,xy);
      else if(m==153.)nameplate=autograph(992.+step(.471,mood),xy);
      else if(m==154.)nameplate=autograph(996.,xy);
      else if(m==155.)nameplate=autograph(995.,xy);
      else if(m==156.)nameplate=autograph(999.,xy);
      else if(m==157.)nameplate=autograph(939.,xy);
      else if(m==158.)nameplate=autograph(1023.,xy);
      else if(m==130.){
        float n=floor(firm.z+.5),len=1.+step(10.,n)+step(100.,n);
        float place=xy.x*3.21-(3.21-len)*.5;
        float e=floor(place);
        float digit=mod(floor(n/pow(10.,len-e-1.)),10.);
        vec2 glyph=vec2(fract(place),xy.y);
        nameplate=squareMark(1000.+floor(digit*.25),mod(digit,4.),glyph);
        nameplate*=step(0.,e)*step(e,len-.2);
      }else if(m==137.){
        vec2 q=vec2(xy.x,(xy.y-.133)*1.948);
        nameplate=squareMark(944.+code,2.,q)*step(0.,q.y)*step(q.y,1.);
        nameplate+=step(.788,xy.y)*step(xy.y,.807)+step(.833,xy.y)*step(xy.y,.857);
        nameplate+=step(xy.y,.046);
      }
      vec3 ivory=ink;
      if(alt<.281)ivory=mix(ink,vec3(1.,.704,.309),.532*step(.624,ink.r));
      float paper=m==148.||m==154.||m==157.?1.:.0;
      if(paper>.5){dye=vec3(.91,.807,.591);ivory=vec3(.163,.117,.074);}
      if(m==146.){ vec3 swap=dye;dye=ivory;ivory=swap; }
      float chrome=clamp(1.312-1.7*dye.g,.0,1.);
      float metal=.438*nameplate*chrome;
      float rim=max(.0,1.-abs(nameplate-.5)*2.);
      float patina=1.+.034*speck+.061*age-.14*rim;
      vec3 face=mix(dye,ivory,nameplate)*patina;
      gleam=.067+metal*.28+.04*rim;
      float glow=step(.651,mood);
      float glowPower=(.211+.328*alt+.733*glow);
      float lamp=m==130.||m==137.?.291:glowPower;
      emission=face*dark*(.103+lamp*mix(nameplate,1.-nameplate,step(.671,dye.r)*step(.514,dye.g)));
      if(m==137.){
         float contour=.781+.191*sin(xy.x*13.18+.413*xy.y)+.078*speck;
         face*=contour;
         gleam=.051;
         emission+=face*(.083*day+.067*dark);
      }else if(m==124.||m==125.||m==126.){
         emission+=face*day*(.063+.094*glow);
         reflection=mix(reflection,vec3(1.,.794,.563),metal);
      }
      base=face;
   }else if(m==133.||m==134.||m==135.||m==144.){
      float stripes=.0;
      float qty=9.;
      float repeats=qty*xy.x;
      float edgeA=min(.138,max(.007,fwidth(repeats)*.489));
      float q=fract(repeats);
      float piping=1.-smoothstep(.017,.036+edgeA,abs(q-.5));
      float plain=m==144.?1.:0.;
      float fold=.937+(.067-.038*plain)*cos(repeats*6.283);
      float mesh=min(.4,max(.0,(1.-d/7.)*(1.-edge)));
      float threads=1.+mesh*(.087*sin(289.*repeats)+.116*cos(xy.y*(m==134.||m==135.?174.:739.)));
      float seam=1.-smoothstep(.007,.024+edgeA,min(q,1.-q));
      fold*=threads*(1.-.181*tiny*seam);
      if(m==144.||m==133.){
        fold*=1.-.238*exp(-xy.y*11.7)-.117*exp((xy.y-1.)*32.8);
      }
      if(m==133.||m==134.){
        float amount=alt<.244?.089:.311;
        stripes=smoothstep(.5-amount-edgeA,.5-amount+edgeA,q)*(1.-smoothstep(.5+amount-edgeA,.5+amount+edgeA,q));
        stripes*=1.-smoothstep(.29,.81,fwidth(repeats));
      }
      float rim=step(.821,xy.y)*step(xy.y,.946)*float(m==134.||m==135.);
      stripes=mix(stripes,1.-stripes,.871*rim);
      vec3 canvas=mix(dye,ink,clamp(stripes+(.174-.149*plain)*piping,0.,1.));
      base=canvas*fold*(.956+.091*age+.124*speck);
      emission=base*(.137*dark+(.13+.157*max(.0,-dot(N,sun)))*day);
      gleam=.02;
   }else if(m==1.||m==2.||m==3.||m==15.||m==18.||m==139.||m==150.){
      float metal=float(m==2.||m==3.||m==139.||m==150.);
      base*=.965+.159*age+.139*speck;
      gleam=.132+metal*.324;
      reflection=(m==2.||m==3.||m==150.)?vec3(1.,.736,.391):vec3(.869,.917,.945);
   }else if(m==7.||m==42.||m==138.){
      float phosphor=m==42.?1.:m==138.? .242+.853*dark:.121+.817*dark;
      emission=base*phosphor*vec3(1.624,1.141,.682);
      gleam=.362;
   }else if(m==13.||m==141.){
      vec2 grain=xy*vec2(3.661,67.351);
      grain.y+=noise(grain*vec2(.197,.089))*4.824;
      float seal=noise(grain)+.413*noise(grain*vec2(2.77,2.891));
      if(m==141.)base*=dye*1.156+vec3(.032,.021,.012);
      base*=.739+.341*seal+.104*speck;
      gleam=.123;
   }else if(m==4.||m==8.||m==142.){
      base*=.884+.257*age+.203*speck+.094*noise(work*2.371);
   }

   float shadeD=clamp((shade-.506)*2.024,0.,1.);
   vec3 light=lit(base)*(.389+.126*N.y+.123*shadeD+.692*sunward*shadeD);
   light+=emission;
   if(gleam>.042){
      vec3 r=reflect(ray,n);
      float a=pow(max(.0,dot(sun,r)),41.+gleam*137.);
      vec3 sky=air(r)*mix(.189,.923,smoothstep(-.091,.694,r.y));
      light+=gleam*reflection*((.193+edge*.663)*sky+shadeD*a*day*(1.-.913*storm));
   }
   if(d<182.&&day<.877)light+=lampColour(districtLight(plot.xz),base,.484);
   finish(atmos(max(.002*vec3(1.),light),vPos),1.);
}
`
// Real panes ride on the swinging leaves. The sign is read through
// the glazing. Only the reverse side of a transfer reads backwards.
export const frostedGlass =
  io +
  silvering +
  lux +
  engrave +
  `
void main(){
   vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
   float d=length(vPos);
   vec3 ray=vPos/max(d,.0001);
   float incidence=clamp(abs(dot(n,ray)),.0,1.);
   float m=floor(pigment.w+.5);
   bool lobby=m==149.;
   bool logo=m==140.;
   float mood=firm.w;
   float code=firm.y;
   vec2 xy=st;
   float bias=noise(xy*vec2(7.831,1.716));
   float streak=noise(xy*vec2(132.143,3.727));
   float frost=smoothstep(.713,.795,st.y)*.51;
   float line=clamp(1.-120.7*min(abs(st.y-.752),abs(st.y-.129)),.0,1.);
   float warm=1.-smoothstep(.07,.81,day);
   if(lobby){
     float stripe=sin(xy.x*413.74);
     frost=.44+.067*stripe;
     streak+=.28*stripe;
   }
   vec2 off=xy*vec2(1.836,1.881);
   float edge=min(min(xy.x,1.-xy.x),min(xy.y,1.-xy.y)*1.87);
   float grime=(exp(-edge*26.)+.181)*(.16+.586*bias+.37*streak);
   vec3 r=reflect(ray,n);
   vec3 glass=facingRow(plot,normalize(r+vec3(.012*(streak-.331),.007*(bias-.379),.003)),d,mood,.458);
   vec3 ivory=mix(vec3(.906,.657,.311),vec3(.999,.917,.702),.311+.427*mood);
   float coat=.0;
   if(logo){
      vec2 logoP=vec2((xy.x-.5)*1.836,(xy.y-.412)*3.891)+.5;
      float seal=squareMark(944.+code,mod(floor(3.*mood),3.),logoP);
      float g=step(.0,min(logoP.x,logoP.y))*step(max(logoP.x,logoP.y),1.);
      coat=g*seal;
      vec2 tag=vec2((xy.x-.5)*1.344,(xy.y-.631)*13.171)+.5;
      coat+=autograph(968.+code,tag)*step(.0,min(tag.x,tag.y))*step(max(tag.x,tag.y),1.);
   }
   coat=max(line*.55,coat);
   float attenuation=clamp(.191+.197*grime+.223*frost+.386*pow(1.-incidence,4.),.0,.9);
   float opacity=mix(attenuation,.891,coat);
   float snow=noise(off*73.411);
   float patina=1.-.31*grime+.121*(snow-.363);
   vec3 milky=glass*(.916+streak*.126)+lit(vec3(.253,.377,.377))*(.24+frost);
   float directSun=clamp((streetShade(plot,n,d)-.506)*2.024,.0,1.)*max(.0,dot(n,sun));
   float flecks=clamp(.683+.142*streak+.121*snow,.0,1.);
   vec3 metal=(lit(ivory)*(.475+.492*directSun)+ivory*(.051+.376*warm)+.231*glass*flecks)*patina;
   vec3 light=mix(milky,metal,coat);
   finish(atmos(light,vPos),opacity);
}`
