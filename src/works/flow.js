import {M} from './material.js'
import {delivery} from './delivery.js'
import {rates,offset} from './crank.js'
import {tail} from './paving.js'
const vec=a=>'vec4('+a.map(s=>s.toFixed(6)).join(',')+')'
const mathematics=`
const float basinY=${tail.level}, outY=${delivery.y}, lipLeft=${tail.left},lipRight=${tail.right};
vec4 flowSite(vec3 p,float t){
 int i=clamp(int(floor((p.z+19.2-${delivery.z})/9.6)),0,3);
 vec2 origin=vec2(${delivery.x},float(i)*9.6-14.4+${delivery.z});
 float w=${vec(rates)}[i],theta=w*t+${vec(offset)}[i];
 return vec4(p.xz-origin,theta,w);
}
float agitation(vec4 site,float t){
 float radius=length(site.xy*vec2(1.,.95));
 float amplitude=step(.001,site.w)*(.847+.153*sin(4.*site.z));
 return amplitude*exp(-radius*1.824);
}
float surfaceLift(vec3 p,float t){
 vec4 source=flowSite(p,t);
 float spray=agitation(source,t);
 float a=sin(2.38*p.z+2.18*t+.63*p.x);
 float b=sin(4.63*p.x-5.732*p.z-3.027*t);
 float c=sin(10.37*p.z+4.17*t+1.81*a);
 float ring=sin(26.6*length(source.xy)-13.9*t+source.z+.26*b);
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
   float v=1.656+.231*sin(4.*source.z)+.107*cos(2.*source.z);
   float speed=sqrt(v*v+19.62*drop);
   float age=(speed-v)/9.81;
   vec2 mouthCenter=p.xz-source.xy;
   float phase=time-age;
   float a=sin(31.*phase+9.*n.x)*cos(18.*phase+11.*n.z);
   float b=cos(47.*phase+14.*n.x);
   vec2 swell=vec2(cos(19.73*phase),sin(37.49*phase))*.009*drop;
   p.xz=mouthCenter+swell+source.xy*sqrt(v/speed)*(1.+drop*.214*(a+.53*b));
   n=normalize(n+vec3(.26*a,-.116+drop*.52*b,.36*b));
 }else{
   vec3 s=tint.rgb;
   p.xy-=st*.01;
   float flight=.176+.216*s.r;
   float freq=1./flight;
   float tick=time*freq+s.g*10.;
   float age=fract(tick)*flight;
   float theta=40.13*s.b+1.721*floor(tick);
   float reach=.46+1.401*s.g;
   vec2 travel=vec2(cos(theta),sin(theta))*reach;
   p.xz+=travel*(.059+age);
   p.y+=4.905*age*(flight-age)+.013;
   float size=(.00177+.0042*s.b*s.b)*(.819+.261*sin(3.141593*fract(tick)));
   vec3 d=mat3(viewMatrix)*vec3(travel.x,4.905*(flight-2.*age),travel.y);
   vec2 axis=normalize(d.xy+vec2(.0,1.e-4));
   vec2 twin=vec2(axis.y,-axis.x);
   p+=transpose(mat3(viewMatrix))*vec3((axis*st.y*(1.43+.53*reach)+twin*st.x)*size,0.);
 }
}
`
export const flumeFragment=`
${mathematics}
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
vec3 channelLight(vec3 p,vec3 V,vec3 N,float d,float roar,float cap){
 vec3 R=reflect(-V,N),T=refract(-V,N,.75019);
 float ndv=lim(dot(N,V));
 float nl=lim(dot(N,sun));
 float shine=directPlant(p,vec3(.0,1.,.0),sun.y);
 float light=shine*day*(1.-.88*storm);
 float fade=smoothstep(15.,43.,d);
 float lod=.224+.086*min(d,20.)+1.14*roar;
 vec3 reflection=reflectedChannel(p,R,N,lod);
 float k=lim(dot(R,sun));
 reflection+=tintedSun()*(exp((k-1.)*1284.)*18.+pow(k,34.)*.43)*light;
 float wall=(T.x<.0?lipLeft-p.x:lipRight-p.x)/(abs(T.x)<.00001?.00001:T.x);
 float bottom=(-1.72-p.y)/min(T.y,-.001);
 float run=clamp(min(wall,bottom),.0,2.1);
 vec3 spot=p+T*run;
 vec2 floorCell=(bottom<wall?spot.xz:spot.yz)*vec2(.338,.432);
 vec3 sediment=textureLod(worksScan,vec3(floorCell,3.),1.446+fade*2.).rgb;
 vec3 attenuation=exp(-run*vec3(2.641,1.321,1.156));
 float caustic=pow(lim(.174+.213*sin(15.8*spot.x+clock)+3.53*dot(N.xz,vec2(1.,-.63))),3.);
 vec3 floor=sediment*sediment*(.166+light*(.48+.871*caustic))*vec3(.599,.823,.752);
 vec3 scatter=vec3(.013,.048,.051)*(.628+light*.805)+vec3(.013,.008,.003);
 vec3 body=mix(scatter,floor,attenuation)*(.161+.839*day);
 float fresnel=.073+.916*pow5w(1.-ndv);
 vec3 c=mix(body,reflection,fresnel);
 c+=vec3(.009,.005,.003)*(1.-day);
 vec3 foam=vec3(.77,.851,.799)*(.047+.083*day)+tintedSun()*(.74*light);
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
   float light=directPlant(p,vec3(.0,1.,.0),sun.y)*day;
   float height=wTex.y*.5+.5;
   float glint=smoothstep(.661,.96,height+.47*wPaint.g);
   vec3 c=vec3(.047,.151,.133)*(.071+.847*day)+tintedSun()*light*(.064+.286*rad+glint*1.066);
   c*=.613+.69*wPaint.g;
   exposePlant(c,1.,-V,d);return;
 }
 vec2 advect=p.xz+vec2(.0,clock*.278);
 vec3 a=texture(worksScan,vec3(advect*vec2(.638,.33),15.)).rgb;
 vec3 b=texture(worksScan,vec3((p.zx+vec2(clock*.172,.029*clock))*1.372,16.)).rgb;
 float cap=.0;
 vec3 N;
 if(id==${M.jet.id}){
   float r=p.y*8.61+clock*15.75;
   float descent=max(.0,outY-p.y);
   float v=1.656+.231*sin(4.*source.z)+.107*cos(2.*source.z);
   float age=(sqrt(v*v+19.62*descent)-v)/9.81;
   float axis=dot(p.xz,vec2(11.74,19.83));
   vec2 w=vec2(axis*2.12,39.*(clock-age)+wNormal.z*.457);
   vec2 h=vec2(crease(w),crease(w+7.7))-.5;
   vec2 facet=vec2(crease(w*vec2(3.679,1.07)+4.69),crease(w*2.779+11.7))-.5;
   float free=smoothstep(.0,.908,descent);
   N=normalize(wNormal+vec3(.78*h.x,.683*h.y,.173*sin(r))*(.643+free)+
     vec3(facet.x,facet.y,-.413*facet.x)*(.37+1.11*free));
   N=dot(N,V)<.0?-N:N;
   float shine=directPlant(p,N,sun.y)*day;
   vec3 R=reflect(-V,N);
   vec3 reflection=reflectedChannel(p,R,N,.383+free);
   vec3 e=skyWorks(R);
   float glint=lim(pow(max(.0,dot(R,sun)),15.)+smoothstep(.31,.93,R.y)*.334);
   float clear=smoothstep(.039,.183,N.y)+.137;
   vec3 c=mix(vec3(.013,.021,.022),vec3(.086,.126,.127),clear)*(.216+.784*day);
   c=mix(c,reflection,.279+.694*pow5w(1.-lim(dot(N,V))));
   c+=min(e,vec3(1.))*(.016+.495*glint)*(.11+.89*shine);
   float soft=lim(-.184+free+.474*h.y+.23*facet.x);
   c+=vec3(.074,.096,.094)*(.12+.88*day)*soft;
   c+=tintedSun()*shine*(.026+.103*soft*h.x+.146*max(.0,N.y)+pow(lim(dot(R,sun)),53.)*3.4);
   exposePlant(c,1.,-V,d);return;
 }
 vec2 stretch=vec2(.012,.0);
 float h=surfaceLift(p,clock);
 float tangentX=surfaceLift(p+vec3(stretch.x,.0,.0),clock)-h;
 float tangentZ=surfaceLift(p+vec3(.0,.0,stretch.x),clock)-h;
 vec2 q=vec2(-tangentX,-tangentZ)/stretch.x;
 vec2 jiggle=(a.xy+b.xy-1.004)*(.136+.224*roar);
 float r=length(source.xy*vec2(1.,.811));
 float ring=sin(33.93*r-15.09*clock+2.69*b.b);
 q+=jiggle;
 q+=roar*.16*ring*source.xy/(.041+r);
 N=normalize(vec3(q.x,1.,q.y));
 float fine=crease(advect*16.146)*.57+crease(advect*43.316)*.43;
 float foamBody=roar*(.53+fine+.214*ring)+.21*fine;
 float wake=smoothstep(.197,1.,lim(-source.y*1.636));
 float bubble=exp(-abs(source.x+.101*ring)*3.4)*wake*(1.-smoothstep(.17,2.328,-source.y))*step(.01,source.w);
 float froth=crease(advect*66.026+.117*b.xy);
 float pix=max(length(dFdx(advect)),length(dFdy(advect)));
 float fray=mix(smoothstep(.21,.818,froth),.475,smoothstep(.007,.036,pix))*.267;
 cap=smoothstep(.518,.779,foamBody+.486*bubble+fray-.122)*(.414+.586*fine);
 vec3 c=channelLight(p,V,N,d,roar,cap);
 exposePlant(c,1.,-V,d);
}
`
