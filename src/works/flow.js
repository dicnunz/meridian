import {returnLine,closestPendant} from './scatter.js'
import {M} from './material.js'
import {delivery} from './delivery.js'
import {valveUniforms} from './admission.js'
import {rates} from './crank.js'
import {tail} from './paving.js'
const vec=a=>'vec4('+a.map(s=>s.toFixed(6)).join(',')+')'
const mathematics=`
${valveUniforms}
const float basinY=${tail.level}, outY=${delivery.y}, lipLeft=${tail.left},lipRight=${tail.right};
int sourceBay(vec3 p){
 return clamp(int(floor((p.z+19.2-${delivery.z})/9.6)),0,3);
}
// Mass flux at the lip is proportional to the plungers' speed. At
// each lower ring use the delivery state at launch time. The column
// can taper to a thread and break from its mouth on the last stroke.
vec3 throwJet(vec3 p,float drop,vec4 source){
 int i=sourceBay(p);
 float v=1.656+.231*sin(4.*source.z)+.107*cos(2.*source.z);
 float open=1.-streamCut[i];
 float age=.0;
 float speed=v;
 float inlet=v;
 for(int j=0;j<2;j++){
   inlet=v*(.317+.683*open);
   speed=sqrt(inlet*inlet+19.62*drop);
   age=(speed-inlet)/9.81;
   open=1.-mix(streamCut[i],downstreamCut[i],clamp(age/.471,.0,1.));
 }
 return vec3(age,open,sqrt(v*open/max(speed,.001)));
}
vec4 flowSite(vec3 p,float t){
 int i=sourceBay(p);
 vec2 origin=vec2(${delivery.x},float(i)*9.6-14.4+${delivery.z});
 float w=${vec(rates)}[i],theta=crankState[i].x;
 return vec4(p.xz-origin,theta,step(.001,w)*(1.-downstreamCut[i]));
}
float agitation(vec4 site,float t){
 float radius=length(site.xy*vec2(1.,.842));
 float amplitude=site.w*(.847+.153*sin(4.*site.z));
 return amplitude*exp(-radius*1.824);
}
float surfaceLift(vec3 p,float t){
 vec4 source=flowSite(p,t);
 float spray=agitation(source,t);
 float a=sin(2.38*p.z+2.18*t+.63*p.x);
 float b=sin(4.63*p.x-5.732*p.z-3.027*t);
 float c=sin(10.37*p.z+4.17*t+1.81*a);
 float ring=sin(26.6*length(source.xy)-13.9*t+source.z+.758*b+.345*c);
 return (.0051*a+.0039*b+.0028*c)+spray*(.043*ring+.046*(a+b)*spray+.031);
}
`
export const flumeVertex=`
${mathematics}
void flume(inout vec3 p,inout vec3 n,vec2 st,vec4 tint,float time){
 int id=int(tint.w+.5);
 if(id==${M.water.id}){
   p.y+=surfaceLift(p,time);
 }else if(id==${M.jet.id}){
   // A free jet contracts as gravity increases its speed. Moving
   // striations are delayed by the actual flight time from the orifice.
   vec4 source=flowSite(p,time);
   float drop=max(.0,outY-p.y);
   vec3 launch=throwJet(p,drop,source);
   float age=launch.x;
   vec2 mouthCenter=p.xz-source.xy;
   float phase=time-age;
   float a=sin(31.*phase+9.*n.x)*cos(18.*phase+11.*n.z);
   float b=cos(47.*phase+14.*n.x);
   vec2 swell=vec2(cos(19.73*phase),sin(37.49*phase))*.009*drop;
   p.xz=mouthCenter+swell*launch.y+source.xy*launch.z*(1.+drop*.214*(a+.53*b));
   n=normalize(n+vec3(.26*a,-.116+drop*.52*b,.36*b));
 }else{
   vec3 s=tint.rgb;
   p.xy-=st*.01;
   float flight=.198+.257*s.r;
   float freq=1./flight;
   float tick=time*freq+s.g*10.;
   float age=fract(tick)*flight;
   float theta=40.13*s.b+1.721*floor(tick);
   int id=sourceBay(p);
   float flow=1.-mix(downstreamCut[id],splashCut[id],age/flight);
   float reach=(.34+1.31*s.g)*sqrt(flow);
   vec2 travel=vec2(cos(theta),sin(theta))*reach;
   p.xz+=travel*(.059+age);
   p.y+=4.905*age*(flight-age)+.032;
   float size=(.00221+.00438*s.b*s.b)*(.819+.261*sin(3.141593*fract(tick)));
   size*=smoothstep(.731*s.b,.731*s.b+.259,flow);
   vec3 d=mat3(viewMatrix)*vec3(travel.x,4.905*(flight-2.*age),travel.y);
   vec2 axis=normalize(d.xy+vec2(.0,1.e-4));
   vec2 twin=vec2(axis.y,-axis.x);
   p+=transpose(mat3(viewMatrix))*vec3((axis*st.y*(1.39+.47*reach)+twin*st.x)*size,0.);
 }
}
`
export const flumeFragment=`
${mathematics}
${returnLine}
${closestPendant}
const vec3 lampWhite=vec3(.597,.879,1.013);
float coolFalloff(vec3 l){
 return firstLamp.w*(1.-smoothstep(2.63,4.731,abs(l.z)))/(.043+dot(l,l));
}
// Trace the ray back to the luminous line segment. The same volume
// appears in both refractions, the reflection and the disturbed spray.
vec3 stripReflection(vec3 l,vec3 ray,float blur){
 float projected=dot(l.xy,ray.xy)/max(.00001,dot(ray.xy,ray.xy));
 vec3 d=l;
 d.z+=clamp(ray.z*projected-l.z,-.098,.098);
 float t=max(.0,dot(d,ray));
 vec3 off=d-t*ray;
 float r=.047+t*blur;
 float a=dot(off,off)/(r*r);
 float fade=1.-smoothstep(2.753,4.798,abs(l.z));
 return lampWhite*(fade*exp(-a*1.157)*(.00937/(r*r)));
}
vec3 pendantReflection(vec3 p,vec3 R,float rough){
 // The reflected ray can see a different span from the one overhead.
 vec3 probe=p+R*((7.738-p.y)/max(.051,R.y));
 vec4 lamp=canopyLight(probe);
 vec3 d=lamp.xyz-p;
 float len=length(d);
 float projected=max(.0,dot(d,R));
 vec3 off=d-projected*R;
 float width=.123+len*(.0138+.068*rough);
 float inv=1./(width*width);
 float lobe=exp(-dot(off,off)*inv);
 float edge=d.x<.0?lipLeft:lipRight;
 float lip=p.y+(edge-p.x)*d.y/(d.x+.0001);
 // Four engines lie between the gallery circuit and the tailrace.
 float open=smoothstep(.0,.198,lip)*mix(.33,1.,step(.0,d.x));
 return vec3(1.,.661,.321)*(.0298*lamp.w*inv*lobe*open);
}
vec3 reflectedChannel(vec3 p,vec3 R,vec3 N,float lod){
 vec3 outColor=vec3(.031,.048,.063)*(.37+.63*day);
 if(R.y<.0001)return outColor;
 float wall=(R.x<.0?lipLeft-p.x:lipRight-p.x)/(abs(R.x)<.0001?.0001:R.x);
 float high=p.y+wall*R.y;
 float wallFraction=1.-smoothstep(-.08,.22,high);
 if(wallFraction>.0&&wall>0.){
    vec3 hit=p+R*wall;
    vec3 concrete=textureLod(worksScan,vec3(hit.zy*.42,2.),lod+.6).rgb;
    float band=1.-smoothstep(.046,.087,abs(hit.y+.321));
    vec3 pipes=mix(vec3(.281,.251,.193),vec3(.58,.181,.074),band);
    outColor=concrete*concrete*pipes*(.094+.643*day);
 }
 // Correct parallax to the reflected wall, instead of drawing the
 // reflection for a higher wet floor straight onto the lower channel.
 vec3 exitPlane=(sign(R)*vec3(10.49,6.72,24.832)-vec3(p.x,p.y-6.72,p.z))*sign(R)/max(abs(R),vec3(.00001));
 float t=min(exitPlane.x,min(exitPlane.y,exitPlane.z));
 t=clamp(t,2.1,19.);
 vec3 target=p+R*t;
 vec4 clip=quayProject*vec4(target,1.);
 vec2 uv=.5+.5*clip.xy/max(.003,clip.w);
 vec2 edge=min(uv,1.-uv);
 float w=smoothstep(.0,.086,min(edge.x,edge.y))*(1.-wallFraction);
 vec3 refl=textureLod(basinImage,uv,lod).rgb;
 return mix(outColor,max(vec3(.0),refl),w);
}
// The stream sees sky through the long bank of east windows, masonry,
// copper pipe and the water beneath it. In particular the backlit
// surface must not turn to flat blue when the sun is behind the spout.
vec3 spoutTrace(vec3 p,vec3 ray,float lod){
 float u=abs(ray.x)<.0001?.0001:ray.x;
 float wall=max(.0,((ray.x<.0?lipLeft:lipRight)-p.x)/u);
 float y=p.y+wall*ray.y;
 if(y<.006&&wall<5.){
    float down=(basinY-p.y)/min(-.0001,ray.y);
    vec3 hit=p+ray*min(down,wall);
    vec3 rock=textureLod(worksScan,vec3(hit.zy*.534,2.),lod+1.38).rgb;
    float flare=smoothstep(.37,.871,crease(hit.zy*vec2(5.44,47.8)));
    vec3 caustic=vec3(.011,.039,.037)*(.468+flare*1.59);
    float pipe=1.-smoothstep(.042,.081,abs(hit.y+.321));
    vec3 copper=mix(vec3(.074,.027,.012),vec3(.431,.182,.109),smoothstep(.277,.381,-hit.y));
    vec3 body=mix(rock*rock*vec3(.364,.329,.284),copper,pipe);
    return mix(body,caustic,smoothstep(-.023,.043,wall-down))*(.073+.927*day);
 }
 if(ray.y<-.009)return vec3(.034,.086,.087)*(.16+.84*day);
 vec3 sampled=reflectedChannel(p,ray,ray,lod);
 float reach=max(.01,((ray.x>.0?10.72:-10.72)-p.x)/u);
 vec3 hit=p+ray*reach;
 float edge=abs(mod(hit.z+3.6,7.2)-3.6);
 float open=smoothstep(1.984,2.478,hit.y)*(1.-smoothstep(9.37,10.29,hit.y));
 open*=1.-smoothstep(2.187,2.644,edge);
 open*=1.-smoothstep(23.7,26.7,abs(hit.z));
 open*=mix(.34,1.,step(.0,ray.x));
 // Narrow specular lines from the bridge rails, roof lights and window heads.
 float rim=exp(-abs(y-.916)*23.)+exp(-abs(y-.51)*46.);
 float bright=smoothstep(.627,.917,ray.y);
 vec3 pane=min(vec3(3.66),skyWorks(ray))*(open*2.61+bright*.232+.021);
 return sampled*.503+pane+vec3(.096,.063,.025)*rim*(.211+.789*day);
}
// Bubbles are born at the lip of the splash hollow. Cells are drawn
// in a coordinate system carried downstream and curled around the jet.
// Limit the near-field foam to its actual footprint in the channel.
vec2 flumeCells(vec2 q,vec2 skew,float px){
 vec2 id=floor(q),uv=fract(q)-.5;
 float f=4.,rim=.0;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec2 d=vec2(float(i),float(j)),v=id+d;
   float r=grit(v);
   vec2 offset=vec2(r,grit(v+vec2(71.251,15.817)))-.5;
   vec2 c=(uv-d-offset*.798)*skew;
   float dist=dot(c,c);
   if(dist<f){f=dist;rim=r;}
 }
 float radius=.071+.308*rim*rim;
 float edge=sqrt(f)-radius;
 float air=1.-smoothstep(-.018-px,.032+px,edge);
 float white=1.-smoothstep(.014,.057+px,abs(edge));
 return vec2(air,white);
}
float turbulentWake(vec2 q,vec4 src,float roar,float r,float ring,vec2 slope,vec2 tex,float pix){
 vec2 downstream=q+vec2(.0,.269*clock);
 vec2 offset=.18*vec2(crease(.314*clock+q*5.43),crease(downstream*6.131))-.09;
 vec2 eddy=offset+.043*(tex-.5)+.019*slope;
 float hard=1.-smoothstep(.086,.352,r);
 float drift=clock*.64;
 vec2 carry=downstream+eddy*.52;
 float fine=.62*crease(carry*18.3)+.38*crease(carry*47.61);
 float turbulence=roar*(.56+.238*ring+.818*fine);
 float wake=smoothstep(.02,.89,-src.y);
 float spill=exp(-abs(src.x+.164*ring+eddy.x)*3.71)*wake*(1.-smoothstep(.13,2.624,-src.y))*src.w;
 float aeration=lim(turbulence+.482*spill+.147*fine);
 float froth=crease(carry*64.18);
 float film=mix(smoothstep(.22,.817,froth),.484,smoothstep(.006,.028,pix));
 float body=smoothstep(.379,.85,aeration+.286*film-.139);
 float breaks=smoothstep(.32,.78,fine)*smoothstep(.064,.362,roar+spill*.93);
 float cover=body*(.28+.4*fine+.22*film)+breaks*.091;
 #ifndef ECONOMY
 if(roar+spill>.042&&pix<.026){
   float radius=max(.036,r);
   vec2 curl=src.xy*(.091*sin(22.*radius-5.76*clock)/radius);
   vec2 flow=carry+curl*.24*roar;
   // Overlapping droplets and a finer wake. Filter out the silhouettes
   // at grazing angles before they can become subpixel flicker.
   float scale=37.91;
   vec2 cells=flumeCells(flow*scale,vec2(1.,.91),min(.34,scale*.37*pix));
   float cut=1.-smoothstep(.002,.019,pix);
   float large=cells.y*.388+cells.x*.29;
   cover=cover*(1.-.236*cells.x*cut)+cut*large*(1.17*body+.481*breaks);
   float pearls=smoothstep(.638,.889,crease(flow*109.56+drift));
   cover+=pearls*breaks*.58*(1.-smoothstep(.0014,.009,pix));
 }
 #endif
 float crown=hard*src.w*(.28+.419*film+.337*fine);
 float rim=smoothstep(.073,.136,r)*(1.-smoothstep(.136,.24,r));
 return lim(max(cover,crown)+rim*.17*roar);
}
vec3 channelLight(vec3 p,vec3 V,vec3 N,float d,float roar,float cap){
 vec3 R=reflect(-V,N),T=refract(-V,N,.75019);
 float ndv=lim(dot(N,V));
 float nl=lim(dot(N,sun));
 float shine=directPlant(p,vec3(.0,1.,.0),sun.y);
 vec3 light=throughGlass(p)*(shine*day*(1.-.88*storm));
 float fade=smoothstep(15.,43.,d);
 float rough=smoothstep(.017,.23,max(length(dFdx(N)),length(dFdy(N))));
 float lod=.373+.081*min(d,20.)+.836*roar+rough*1.657;
 vec3 reflection=reflectedChannel(p,R,N,lod);
 float k=lim(dot(R,sun));
 float gleam=mix(1284.,286.,rough);
 reflection+=tintedSun()*(exp((k-1.)*gleam)*(.014*gleam)+pow(k,34.)*.43)*light;
 float wall=(T.x<.0?lipLeft-p.x:lipRight-p.x)/(abs(T.x)<.00001?.00001:T.x);
 float bottom=(-1.72-p.y)/min(T.y,-.001);
 float run=clamp(min(wall,bottom),.0,2.1);
 vec3 spot=p+T*run;
 vec2 floorCell=(bottom<wall?spot.xz:spot.yz)*vec2(.338,.432);
 vec3 sediment=textureLod(worksScan,vec3(floorCell,3.),1.446+fade*2.).rgb;
 vec3 attenuation=exp(-run*vec3(2.147,.994,.857));
 vec2 cell=spot.xz*vec2(2.23,2.47)+spot.y*vec2(.75,2.1);
 vec2 warp=vec2(crease(cell+vec2(.0,clock*.184)),crease(cell*1.79-vec2(.119,.11)*clock));
 float thin=abs(.478-crease(cell*1.811+warp*.98+clock*.163));
 float web=abs(.552-crease(cell.yx*2.618-warp*1.317-.192*clock));
 float caustic=(1.-smoothstep(.0,.092,min(thin,web)))*(.59+warp.y*warp.y);
 caustic+=pow(lim(.096+.241*sin(15.8*spot.x+clock)+3.83*dot(N.xz,vec2(1.,-.63))),3.);
 vec3 floor=sediment*sediment*(.166+light*(.48+.871*caustic))*vec3(.598,.96,.772);
 vec3 scatter=vec3(.011,.056,.059)*(.568+light*.971)+vec3(.004,.003,.002);
 vec3 body=mix(scatter,floor,attenuation)*(.161+.839*day);
 vec3 toLamp=railLight(p);
 float reach=coolFalloff(toLamp);
 float switchOn=1.-.791*day;
 vec3 causticLamp=vec3(.027,.125,.144)*(.43+.814*caustic);
 body+=causticLamp*(reach*switchOn)*(1.-attenuation);
 reflection+=stripReflection(toLamp,R,.031+.138*rough)+pendantReflection(p,R,rough)*switchOn;
 float fresnel=.055+.936*pow5w(1.-ndv);
 vec3 c=mix(body,reflection,fresnel);
 c+=vec3(.009,.005,.003)*(1.-day);
 vec3 foam=vec3(.734,.86,.875)*(.028+.254*day)*(.714+.46*nl+.393*cap)+tintedSun()*(.889*light);
 foam+=lampWhite*(reach*.676*switchOn+.014);
 if(arcLight.w>.0){
   vec3 a=strikeLight(p,vec3(.0,1.,.0));
   float reflectionK=lim(dot(R,arcLight.xyz));
   c+=a*(scatter+fresnel*(.643*pow(reflectionK,22.)+7.431*pow(reflectionK,227.)));
   foam+=a*(.64+.679*lim(dot(N,arcLight.xyz)));
 }
 #ifndef TEST_PLANT
 vec3 torchlight=photometric(vPos);
 c+=torchlight*(.261*mix(scatter,sediment,.068+.324*attenuation)+.111*pow(lim(dot(V,R)),37.));
 foam+=torchlight*vec3(.543,.671,.787);
 #endif
 return mix(c,foam,cap);
}
void main(){
 #ifndef TEST_PLANT
 if(casting){finish(vec3(1.),1.);return;}
 #endif
 vec3 p=wPoint;
 vec3 V=worksEye-p;
 float d=max(.001,length(V));
 V/=d;
 vec4 source=flowSite(p,clock);
 float roar=agitation(source,clock);
 int id=int(wPaint.a+.5);
 if(id==${M.spray.id}){
   float rad=dot(wTex.xy,wTex.xy);
   if(rad>.905)discard;
   vec3 light=throughGlass(p)*directPlant(p,vec3(.0,1.,.0),sun.y)*day;
   float height=wTex.y*.5+.5;
   float glint=smoothstep(.512,.918,height+.18*wPaint.g);
   vec3 c=vec3(.081,.107,.115)*(.063+.812*day);
   c+=vec3(.923,1.,1.071)*(.138*rad+.511*glint*glint)*(.043+.837*day);
   c+=tintedSun()*light*(.124+.476*rad+glint*1.236);
   c+=lampWhite*(coolFalloff(railLight(p))*(.192+.92*glint)*(.982-.743*day));
   c*=.613+.69*wPaint.g;
   #ifndef TEST_PLANT
   c+=photometric(vPos)*vec3(.129,.164,.176);
   #endif
   exposePlant(c,1.,-V,d);return;
 }
 vec2 advect=p.xz+vec2(.0,clock*.278);
 vec3 a=texture(worksScan,vec3(advect*vec2(.244,.134),15.)).rgb;
 vec3 b=texture(worksScan,vec3((p.zx+vec2(clock*.172,.029*clock))*.465,16.)).rgb;
 float cap=.0;
 vec3 N;
 if(id==${M.jet.id}){
   float descent=max(.0,outY-p.y);
   vec3 launch=throwJet(p,descent,source);
   if(launch.y<.00031)discard;
   float age=launch.x;
   float phase=clock-age;
   float free=smoothstep(.0,.908,descent);
   vec2 radial=source.xy/max(.002,length(source.xy));
   vec2 edge=vec2(-radial.y,radial.x);
   // Axial striations travel at the local flow speed. Use overlapping
   // projections instead of an angle seam on the back of the stream.
   vec2 u=vec2(radial.x*4.214+.39*sin(26.*phase),phase*21.18+radial.y*1.78);
   vec2 z=vec2(radial.y*3.916-.43*sin(17.*phase),phase*27.73-radial.x*1.367);
   vec2 h=vec2(crease(u),crease(z+4.72))-.5;
   vec2 fibre=vec2(crease(u*vec2(3.47,2.17)+h.x),crease(z*vec2(4.93,1.67)+h.y))-.5;
   vec2 mist=vec2(crease(u*vec2(5.13,6.71)+h.y),crease(z*vec2(5.375,7.22)+h.x))-.5;
   vec2 bend=(.491+free*.81)*(h*1.18+fibre*.733+mist*.378);
   vec2 normal=radial+.273*wNormal.xz+edge*(bend.x+sin(phase*41.3)*.091);
   float slope=-.087+bend.y+free*(.371*h.x+.29*mist.x+.211*sin(phase*51.7+radial.x*4.1));
   N=normalize(vec3(normal.x,slope,normal.y));
   if(dot(V,N)<.0)N=-N;
   vec3 R=reflect(-V,N);
   vec3 shine=throughGlass(p)*directPlant(p,N,sun.y)*day*(1.-.87*storm);
   float lod=.6+free+.13*min(9.,d);
   vec3 reflection=spoutTrace(p,R,lod);
   // Trace a second refraction through the far side of the falling
   // cylinder. Grazing rays can internally reflect off a corrugation.
   vec3 inside=refract(-V,N,.75019);
   float run=clamp(-2.*dot(source.xy,inside.xz)/max(.001,dot(inside.xz,inside.xz)),.0,.486);
   vec3 farPoint=p+inside*run;
   vec2 tangent=source.xy+inside.xz*run;
   vec3 farN=normalize(vec3(tangent.x,-.008+.018*(fibre.x-bend.y),tangent.y));
   vec3 T=refract(inside,-farN,1.333);
   float transmitted=step(.1,dot(T,T));
   T=mix(reflect(inside,farN),T,transmitted);
   vec3 through=spoutTrace(farPoint,T,lod+.418);
   vec3 toLamp=railLight(p);
   reflection+=stripReflection(toLamp,R,.027);
   through+=stripReflection(railLight(farPoint),T,.049);
   float local=coolFalloff(toLamp)*(1.-day*.784);
   float foam=lim(.047+.098*h.x+.179*fibre.y+.128*mist.x+free*(.421+.546*fibre.y+.134*h.y+.273*mist.y));
   float fresnel=.049+.928*pow5w(1.-lim(dot(V,N)));
   vec3 attenuation=exp(-run*vec3(2.631,1.534,.986));
   vec3 scattering=vec3(.009,.017,.016)*(.17+.83*day);
   vec3 c=mix(through*attenuation+scattering,reflection,fresnel);
   c=mix(c,vec3(.183,.21,.222)*(.092+.908*day)+tintedSun()*(.316*shine),foam*.831);
   c+=.077*reflection+lampWhite*local*(.055+.291*foam+.039*free);
   float glint=lim(dot(R,sun));
   c+=tintedSun()*shine*(.023+.122*lim(N.y)+pow(glint,89.)*6.74);
   #ifndef TEST_PLANT
   c+=photometric(vPos)*vec3(.129,.164,.176);
   #endif
   exposePlant(c,1.,-V,d);return;
 }
 vec2 stretch=vec2(.012,.0);
 float h=surfaceLift(p,clock);
 float tangentX=surfaceLift(p+vec3(stretch.x,.0,.0),clock)-h;
 float tangentZ=surfaceLift(p+vec3(.0,.0,stretch.x),clock)-h;
 vec2 q=vec2(-tangentX,-tangentZ)/stretch.x;
 vec2 chop=vec2(crease(advect*13.47)+crease(p.xz*37.134-clock*.61),
    crease(advect*17.11+5.4)+crease(p.xz*29.146+clock*.44))-1.;
 vec2 jiggle=(a.xy+b.xy-1.004)*(.071+.098*roar)+chop*(.061+.133*roar);
 float r=length(source.xy*vec2(1.,.811));
 float ring=sin(33.93*r-15.09*clock+1.19*b.b+.587*chop.x);
 q+=jiggle;
 q+=roar*.16*ring*source.xy/(.041+r);
 N=normalize(vec3(q.x,1.,q.y));
 float pix=max(length(dFdx(advect)),length(dFdy(advect)));
 cap=turbulentWake(p.xz,source,roar,r,ring,q,b.xy,pix);
 vec3 c=channelLight(p,V,N,d,roar,cap);
 exposePlant(c,1.,-V,d);
}
`
