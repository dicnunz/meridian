import { returnedRay } from './mirror.js'
import { lightInCabin } from './sun.js'
import { clearCoat } from '../../chrome.js'
import { carReturn, coachwork } from '../clearcoat.js'
import { articulation } from './sweep.js'
import { swingIn } from './hinge.js'
import { creases, paintLoss } from '../beaten.js'
const dent = (src) => src.replaceAll('crush', 'cabinFold').replaceAll('scrapes', 'cabinScuffs')
export const interiorVertex = `
${dent(creases)}
attribute vec4 tint;
attribute float occlusion;
${swingIn}
${articulation}
uniform bool openCabin;

varying vec4 vc;
varying vec2 st;
varying vec3 surfaceNormal,cabinRest;
varying float diffuseSky;
void main(){
 st=uv;
 vc=vec4(tint.rgb,tint.a*255.);
 diffuseSky=occlusion;
 vec3 loc=position,n=normal;
 layRubber(loc,n,vc.a);
 cabinRest=loc;
 if(vc.a>127.5){
   vc.a-=128.;
   const vec3 axis=vec3(-1.,1.,-1.);
   vec3 q=loc*axis+pilotEye;
   cabinRest=q;
   if(dot(cabinFold0.zw,cabinFold0.zw)>.000001){
      n*=axis;
      foldMetal(cabinFold0,cabinScuffs.x,cabinRest,q,n);
      foldMetal(cabinFold1,cabinScuffs.y,cabinRest,q,n);
      foldMetal(cabinFold2,cabinScuffs.z,cabinRest,q,n);
      n*=axis;
      loc=(q-pilotEye)*axis;
   }
 }
 if(vc.a>63.5){
   vc.a-=64.;
   leaf(loc,n);
 }
 surfaceNormal=mat3(modelMatrix)*n;
 vPos=(modelMatrix*vec4(loc,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=gl_Position.w+1.;
 if(openCabin)placeDepth();else cabinDepth();
}`
export const upholstery = `
${lightInCabin}
${clearCoat}
${carReturn}
${coachwork}
${dent(paintLoss)}
varying vec4 vc;
varying vec2 st;
varying vec3 surfaceNormal,cabinRest;
varying float diffuseSky;
uniform vec3 lacquer;

uniform sampler2D instruments,dialInk,rearMap,oak_wood_planks;
uniform vec3 saloon;
uniform vec4 binnacle;
float handMark(vec2 p,float r,float angle,float width,float aa){
   vec2 z=vec2(sin(angle),cos(angle));
   float d=length(p-z*clamp(dot(z,p),-.09,r));
   return 1.-smoothstep(width-aa,width+aa,d);
}
vec3 analogTime(vec2 p){
   float r=length(p);
   float aa=max(.004,.57*length(fwidth(p)));
   float angle=atan(p.y,p.x);
   float t=binnacle.z;
   float minHand=handMark(p,.753,t*6.283185,.026,aa);
   float hourHand=handMark(p,.566,t*6.283185/12.,.046,aa);
   float marks=abs(fract(angle*1.9098593+.5)-.5);
   float d=1.-smoothstep(.033-aa,.037+aa,marks);
   d*=smoothstep(.74-aa,.79+aa,r)*(1.-smoothstep(.902-aa,.913+aa,r));
   float band=1.-smoothstep(.011,.023+aa,abs(r-.964));
   vec3 face=vec3(.128,.121,.097)+.087*(1.-r);
   return mix(face,vec3(.93,.824,.63),max(max(minHand,hourHand),max(band,d)));
}
vec3 ledRing(vec2 uv,vec3 ink){
  float side=step(.5,uv.x);
  vec2 p=(uv-vec2(.25+.5*side,.75))*4.;
  float r=length(p);
  float f=mod(3.92385-atan(p.y,p.x),6.283185)/4.70610;
  float lit=mix(binnacle.x,binnacle.y,side);
  float soft=max(.0025,fwidth(r)*.61);
  float segment=smoothstep(.79-soft,.79+soft,r)*(1.-smoothstep(.856-soft,.856+soft,r));
  segment*=1.-smoothstep(lit-.0045,lit+.0045,f);
  segment*=.646+.354*smoothstep(.04,.187,fract(f*52.));
  return mix(ink,f>.857&&side<.5?vec3(1.,.184,.079):saloon*1.44,segment);
}
vec3 windowLight(vec3 point,vec3 dir){
 vec3 centre=vec3(.385,-.237,-.06);
 vec3 at=point-centre;
 vec3 inverseD=1./(dir+vec3(.00013));
 vec3 r=vec3(.875,.435,1.123);
 vec3 box=(sign(dir)*r-at)*inverseD;
 float cap=min(min(box.x,box.y),box.z);
 vec3 edge=at+max(.01,cap)*dir;
 // Two side lights, steep rear glass, and the taller front screen.
 float roof=1.-smoothstep(.321,.456,edge.y);
 float belt=smoothstep(-.139,.102,edge.y);
 float post=smoothstep(.068,.217,abs(edge.z-.336));
 float frame=1.-smoothstep(.726,.891,abs(edge.x))*smoothstep(.648,1.12,abs(edge.z));
 float area=roof*belt*post*frame;
 float horizon=smoothstep(-.128,.246,dir.y);
 vec3 sky=mix(vec3(.279,.284,.216),vec3(.811,.885,.965),horizon);
 sky*=.63+.33*noise(dir.xz*12.+.6*point.y);
 vec3 liner=mix(vec3(.097,.079,.068),vec3(.235,.246,.248),smoothstep(.15,.42,edge.y));
 return mix(liner,sky,area)*(.09+.91*day)*(1.-storm*.347);
}
${returnedRay}
vec3 rearReflect(float id,vec2 image,float ao,vec3 local,vec3 normal){
 vec2 p=image-.5;
 bool side=id>19.;
 float lo=step(20.5,id);
 float curve=length(p);
 vec2 uv=(p*vec2(-1.,1.))*(1.+.143*curve*curve);
 // The wing glasses see opposite parts of the same wide, live pass.
 // A convex outer edge enlarges their field of view at the blind spot.
 if(side){
   uv*=vec2(.354,.755);
   uv+=vec2(mix(.256,-.256,lo),-.054);
 }else{
   uv*=vec2(.424,.553);
   uv.y+=.021;
 }
 // The eye moves against the glass while steering and braking.
 // A convex wing reduces the angular change at the edge.
 vec2 lean=driverParallax(cabinRest,local,normal);
 uv+=clamp(lean,vec2(-.068,-.113),vec2(.068,.113))*(side?.392:.581);
 vec2 live=rearCoordinates(uv);
 vec3 reflected=texture2D(rearMap,clamp(.5+live,.002,.998)).rgb;
 float value=.77+.124*ao;
 if(side){
    float d=mix(1.-image.x,image.x,lo);
    float body=d+.166*p.y-.037*sin(6.*p.y);
    vec3 rim=mix(lacquer*.721,vec3(.143,.16,.18),smoothstep(.285,.359,image.y));
    rim=mix(rim,vec3(.562,.621,.738),.187*smoothstep(.39,.832,image.y));
    float wing=1.-smoothstep(.077,.088,body);
    reflected=mix(reflected,rim*(.14+.86*day),wing);
    float strip=1.-smoothstep(.003,.009,abs(body-.081));
    reflected+=.175*strip*day;
 }else{
    float ledge=.071+.447*p.x*p.x;
    float head=smoothstep(.241,.34,-p.x)*.134+smoothstep(.231,.318,p.x)*.196;
    float frame=1.-smoothstep(ledge+head-.05,ledge+head+.015,image.y);
    reflected=mix(reflected,vec3(.108,.093,.079)*(.21+.79*day),frame*.974);
 }
 float edge=smoothstep(.375,.515,max(abs(p.x),abs(p.y)));
 return reflected*vec3(.881,.973,1.)*value*(1.-.16*edge)+vec3(.019,.024,.03)*day+.021*edge*day;
}
vec3 carPaint(vec3 p,vec3 r,vec3 n,float litSun,float front){
 float shade=.451+.549*litSun;
 vec3 env=reflectedTraffic(vec3(0.),r,movingImage(r,r,.904,false),length(vPos),.81)*shade;
 float clear=.123+.511*pow(1.-front,4.)+.091*coatGauge.x;
 float grit=noise(p.xz*817.);
 float footprint=length(fwidth(p.xz))*.63;
 float grain=(grit-.5)*(1.-smoothstep(.001,.005,footprint));
 vec3 c=lacquer*(.463+.327*day+.032*grain+.391*litSun);
 c=mix(c,env,clear);
 float glint=clamp(dot(r,sun),0.,1.);
 c+=cabinTint()*litSun*(4.43*pow(glint,497.)+.36*pow(glint,40.));
 if(coatGauge.x>.0){
    vec4 cover=lacquerDrops(p,normalize(vPos),n,length(vPos),binnacle.w,litSun);
    c=mix(c,cover.rgb,cover.a);
 }
 if(length(cabinFold0.zw)>.0001){
    float alpha=1.,px=length(fwidth(cabinRest))*.66;
    vec3 em=vec3(0.);
    abrasion(cabinFold0,cabinScuffs.x,cabinRest,50.,px,c,em,alpha);
    abrasion(cabinFold1,cabinScuffs.y,cabinRest,50.,px,c,em,alpha);
    abrasion(cabinFold2,cabinScuffs.z,cabinRest,50.,px,c,em,alpha);
 }
 return c*(.067+.933*day)+.012*saloon.xyz*(1.-day);
}
void main(){
 vec3 n=normalize(surfaceNormal);
 vec3 dir=normalize(vPos);
 if(dot(n,dir)>0.)n=-n;
 vec3 ref=reflect(dir,n);
 float facing=clamp(abs(dot(n,dir)),.0,1.);
 float fresnel=pow(1.-facing,4.);
 vec3 local=pilotFrame*vPos;
 vec3 gleam=windowLight(local,pilotFrame*ref);
 float effect=throughGlass(vPos);
 float key=max(.0,dot(n,sun));
 vec3 c=vc.rgb;
 float mat=floor(vc.a+.5);
 float ao=.129+.871*sqrt(clamp(diffuseSky,0.,1.));
 float shine=max(0.,dot(ref,sun));
 float bloom=pow(shine,46.);
 float sunSpot=pow(shine,243.);
 vec3 spill=vec3(0.);
 float px=max(.00003,.632*length(fwidth(cabinRest)));
 if(mat==3.||mat==20.||mat==21.){
    vec3 image=rearReflect(mat,st,ao,local,pilotFrame*n);
    finish(image+.061*gleam+.32*sunSpot*effect,1.);return;
 }
 if(mat==5.){
    finish(carPaint(cabinRest,ref,n,effect,facing),1.);return;
 }
 if(mat==28.){
    finish(analogTime(st*2.-1.)*(.62+.41*day)+gleam*.189,1.);return;
 }
 if(mat==1.||mat==2.||mat==17.){
    vec2 uv=clamp(st,.003,.997);

    if(mat==1.)uv*=vec2(1.,.5);
    if(mat==2.)uv=uv*vec2(.2857143,.5)+vec2(0.,.5);
    vec3 ink=mat==17.?texture2D(dialInk,uv).rgb:texture2D(instruments,uv).rgb;
    if(mat==17.&&(binnacle.w==7.||binnacle.w==3.))ink=ledRing(uv,ink);
    float coat=.056+.196*fresnel;
    float streak=smoothstep(.272,.837,uv.x+.219*uv.y);
    float shade=mat==17.?.832+.154*effect:.949;
    if(mat==17.&&(binnacle.w==6.||binnacle.w==4.))shade*=.579+.281*day;
    finish(ink*shade*(.69+.3*day)+gleam*coat+(.016+.011*streak)*day+
      (.044*bloom+.3*sunSpot)*effect,1.);return;
 }
 if(mat==18.){
    float l=texture2D(dialInk,st).r;
    if(l<.30)discard;
    float translucence=.647+.353*smoothstep(.263,.722,l);
    finish(c*translucence*(.612+.384*day+.112*effect),1.);return;
 }
 vec2 q=vec2(cabinRest.x+.53*cabinRest.z,cabinRest.y+.76*cabinRest.z);
 vec2 cloth=q*vec2(333.,517.);
 float fine=1.-smoothstep(.00091,.00248,px);
 float pores=noise(cloth*1.716)-.5;
 float ridges=noise(cloth*.62)-.5;
 float variability=noise(q*24.19)-.5;
 float spec=.137,clear=.107,edge=.118;
 if(mat==4.){
   vec2 oak=q.xy*vec2(.855,2.37);
   oak.y+=.038*noise(oak.yx*4.71)+.009*noise(oak*18.);
   float hue=dot(texture2D(oak_wood_planks,oak).rgb,vec3(.4,.49,.11));
   float slice=.5+.5*sin(855.*oak.y+19.*noise(oak*27.));
   c*=.416+1.29*hue+.12*variability+.272*mix(.5,slice,fine);
   c+=vec3(.092,.056,.023)*smoothstep(.61,.79,hue);
   spec=.524;
   clear=.207;
   edge=.363;
 }
 if(mat==6.||mat==10.||mat==9.){
    float mirror=mat==6.?1.:.452;
    if(mat==9.){
       float rib=.5+.5*sin(2.*3.141593*111.*st.x);
       c*=.753+.397*mix(.5,rib,fine);
    }
    float buff=noise(q*vec2(84.,2210.))-.5;
    c*=.61-.189*mirror+.157*buff*(.341+.657*fine);
    clear=.417+.698*mirror;
    spec=.51+.831*mirror;
    edge=.183;
 }
 if(mat==7.||mat==26.){
   float wear=smoothstep(.548,.894,ridges+pores+.44)*fine;
   c*=1.+.243*ridges+.164*pores*fine+.061*variability;
   c+=vec3(.019,.015,.014)*wear;
   clear=mat==7.?.116:.064;
   spec=mat==7.?.261:.147;
   edge=mat==7.?.132:.197;
   if(mat==26.){
      vec2 grid=vec2(st.x*27.,st.y*49.);
      grid.y+=.5*mod(floor(grid.x),2.);
      float punch=1.-smoothstep(.041,.138,length(fract(grid)-.5));
      c*=1.-.406*punch;
   }
 }
 if(mat==11.||mat==14.){
   vec2 loom=q*(mat==11.?1361.:369.);
   float warp=sin(loom.x*1.98+loom.y*1.977);
   float weft=sin(loom.x*1.98-loom.y*1.977);
   float w=.5+.5*warp*weft;
   c*=.919+.124*ridges+.176*mix(.5,w,fine);
   clear=mat==11.?.021:.238;
   spec=mat==11.?.039:.413;
   edge=mat==11.?.097:.276;
 }
 if(mat==12.){c*=.92+.213*ridges;clear=.029;spec=.069;}
 if(mat==13.){
   vec2 g=q*218.;g.x+=.5*mod(floor(g.y),2.);
   float cut=smoothstep(.235,.351,length(fract(g)-.5));
   c*=.201+.79*mix(.57,cut,smoothstep(.0,.64,fine));
   clear=.056;
 }
 if(mat==19.){clear=.154;edge=.268;spec=.231;}
 if(mat==23.||mat==27.)c*=.4;
 if(mat==8.||mat==24.)spill=c*(mat==8.?.37+.105*day:.534+.14*day);
 float up=clamp(.38+.62*n.y,.0,1.);
 float height=smoothstep(-.94,-.137,local.y);
 float opening=clamp(.98+.57*local.y,.264,1.);
 float distanceSeat=clamp(.823-.218*local.z,.63,1.);
 float sideWindow=smoothstep(.418,.827,abs(local.x-.392));
 float indirect=(.38+.51*up+.171*height+.082*sideWindow)*opening*distanceSeat;
 vec3 ambient=mix(vec3(.066,.084,.127),vec3(.878,.945,1.041)-vec3(.0,.036,.143)*gold,day);
 ambient*=1.-.323*storm;
 vec3 sunlit=cabinTint()*effect;
 vec3 rgb=c*ao*(ambient*indirect+sunlit*(.125+.987*key));
 // Subtle grazing bounce from the bank and the warm seat and trim.
 vec3 bounce=mix(vec3(.846,.664,.468),vec3(.655,.774,.617),sideWindow);
 rgb+=c*bounce*ao*ao*day*(.064+.149*max(.0,-n.y))*(1.-.66*storm);
 vec3 reflection=gleam*(clear+edge*fresnel);
 reflection+=spec*sunlit*(.78*bloom+1.037*sunSpot)*smoothstep(.02,.47,key);
 rgb+=reflection*(.287+.713*ao)*(.493+.507*height);
 // The cluster and centre screen each put a very local pool of light
 // on adjacent leather and alloy after dark.
 vec3 below=local-vec3(0.,-.322,-.689);
 vec3 centre=local-vec3(.393,-.344,-.633);
 float pool=.66/(1.+28.*dot(below,below))+.543/(1.+24.*dot(centre,centre));
 rgb+=(1.-day)*(.53+.47*ao)*pool*(.57+.43*up)*(vec3(.042,.063,.089)+saloon.rgb*.096);
 finish(rgb+spill,1.);
}`
