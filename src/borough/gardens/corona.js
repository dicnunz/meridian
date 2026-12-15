import { solarMath } from './ephemeris.js'
// Body coordinates are right-handed in units of equatorial radius.
// +Z points out of the frame. Lighting, rings, satellites and the
// two shell intersections for Earth all share the same sightline.
export const viewVertex = `
varying vec2 loc;
void main(){
 loc=uv;
 gl_Position=vec4(position.xy,0.,1.);
}
`
export const viewSurface =
  solarMath +
  `
uniform sampler2D milkyway,lunation;
varying vec2 loc;
uniform vec4 body;   // index, flattening ratio, axial angle, observer latitude
uniform vec4 season; // turn, phase angle, moon transit, wind
uniform vec4 lens;   // aperture smudge, exposure, special option, sensor height
uniform vec4 offset; // centre, scale
uniform vec2 dim;    // radius in pixels, photograph height in radii
const float PI=3.141592654;
const float TAU=6.283185307;
float sat(float x){return clamp(x,.0,1.);}
float sq(float t){return t*t;}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float dust(vec2 p){
 vec2 g=floor(p),m=fract(p);
 m=m*m*(3.-2.*m);
 return mix(mix(hash(g),hash(g+vec2(1.,.0)),m.x),mix(hash(g+vec2(.0,1.)),hash(g+1.),m.x),m.y);
}
float cloud(vec2 q){
 return dust(q)*.481+dust(q*2.19+5.27)*.281+dust(q*5.09-137.8)*.147+dust(q*10.4+5.17)*.091;
}
mat2 rotate2(float r){
 float a=sin(r),b=cos(r);
 return mat2(b,a,-a,b);
}
vec3 stars(vec2 q,float grid,float energy,float pixel){
 vec2 u=q*grid;
 vec2 cell=floor(u);
 float r=hash(cell);
 if(r<.674)return vec3(.0);
 vec2 s=vec2(hash(cell+7.),hash(cell+97.));
 vec2 h=(fract(u)-.5+(s-.5)*.653)/grid;
 float bright=pow(sat((r-.674)/.326),6.);
 float width=max(.000746,.628*pixel)*(.69+bright*.538)+lens.x*.21;
 float rr=length(h)/width;
 float heart=exp(-rr*rr);
 float flare=.065*exp(-.417*rr);
 if(bright>.951){
    float shine=(exp(-abs(h.x)*1.544/width)+exp(-abs(h.y)*1.531/width));
    flare+=.164*exp(-.208*rr)*shine;
 }
 vec3 tone=mix(vec3(.41,.638,1.),vec3(1.,.769,.517),s.x);
 return tone*energy*(.087+bright)*(heart+flare)*min(1.,.00126/width);
}
vec3 deepSky(vec2 u){
 vec2 g=rotate2(.37)*(u/dim.y);
 vec3 d=normalize(vec3(g*.611,1.));
 vec2 sp=longitude(d,.073+.1117*body.x)+vec2(.0,.031);
 vec3 band=textureLod(milkyway,sp,.417).rgb;
 vec3 fine=vec3(.007,.014,.027)+vec3(.673,.844,1.076)*(band*.433+band*band*.451);
 float pixel=1./(dim.x*dim.y);
 vec2 s=g+vec2(1.316,12.48)*body.x;
 fine+=stars(s,68.,.399,pixel)+stars(s,23.,1.021,pixel)+stars(s,9.,1.571,pixel);
 return fine*fine;
}
vec3 tint(float id){
 if(id==0.)return vec3(.74,.657,.626);
 if(id==1.)return vec3(1.,.572,.212);
 if(id==2.)return vec3(.124,.426,1.);
 if(id==3.)return vec3(1.,.432,.236);
 if(id==4.)return vec3(.836,.747,.652);
 if(id==5.)return vec3(1.,.846,.558);
 if(id==6.)return vec3(.398,.857,1.);
 return vec3(.12,.388,1.);
}
float scatter(float id){
 if(id==0.)return .015;
 if(id==1.)return .516;
 if(id==2.)return 1.18;
 if(id==3.)return .261;
 return .47;
}
vec3 elevated(vec3 x,float ratio){
 return vec3(x.x,x.y*ratio,x.z);
}
float polarSoft(float y){return 1.-smoothstep(.949,.999,abs(y));}
// Orthographic occultation of the primary as viewed from a point in a ring.
float shadeBall(vec3 P,vec3 L,vec3 stretch,float softness) {
 vec3 q=P*stretch,d=L*stretch;
 q+=max(.0,-dot(q,d)/dot(d,d))*d;
 return mix(.064,1.,smoothstep(1.-softness,1.+softness,length(q)));
}
uniform vec4 moonPose[4];
float eclipse(vec3 P,vec3 L,float id){
 if(lens.z<.5||(id!=2.&&id!=4.))return 1.;
 float light=1.;
 for(int i=0;i<4;i++){
   if(i>0&&id==2.)break;
   vec3 d=moonPose[i].xyz-P;
   d-=max(.0,dot(L,d))*L;
   float r=moonPose[i].w;
   float s=id==2.?.146:.014;
   light*=mix(.046,1.,smoothstep(r-s,r+s,length(d)));
 }
 return light;
}
vec3 lunarDisk(vec2 u,vec3 light,float id,vec3 sky,float pixel) {
 if(lens.z<.5||(id!=2.&&id!=4.))return sky;
 for(int i=0;i<4;i++) {
  if(i>0&&id==2.)break;
  vec3 P=moonPose[i].xyz;
  if(P.z<.0 && length(u)<1.)continue;
  float radius=moonPose[i].w;
  vec2 x=(u-P.xy)/radius;
  float r=length(x);
  float edge=.783*pixel/radius;
  if(r>1.+edge)continue;
  vec3 n=normalize(vec3(x,sqrt(max(.0,1.-r*r))));
  vec2 uv=longitude(n,.513);
  uv.y=clamp(uv.y,.005,.995)*.5;
  vec3 c=textureLod(lunation,uv+vec2(.0,.5),0.).rgb;
  vec2 stepUV=vec2(.001,.0);
  vec2 slopes=vec2(textureLod(lunation,uv+stepUV,.0).r-textureLod(lunation,uv-stepUV,.0).r,
                   textureLod(lunation,uv+stepUV.yx,.0).r-textureLod(lunation,uv-stepUV.yx,.0).r);
  vec3 east=normalize(vec3(n.z,.0001,-n.x));
  vec3 bent=normalize(n-2.36*(east*slopes.x+cross(n,east)*slopes.y));
  if(id==4.){
    // False colour sketches of the Galilean moons.
    vec3 tone=i==0?vec3(1.,.684,.209):i==1?vec3(.984,.808,.672):i==2?vec3(.773,.697,.634):vec3(.532,.514,.479);
    c=tone*(c.g*.833+.571);
  }
  float key=sat(dot(bent,light)*.811+dot(n,light)*.202);
  vec3 dark=vec3(.008,.015,.029)*(.47+n.z);
  vec3 surface=c*c*(dark+(.22+.86*key)*smoothstep(-.087,.12,dot(n,light)))*1.372;
  surface*=shadeBall(P+radius*n,light,vec3(1.),.054);
  sky=mix(sky,surface,1.-smoothstep(1.-edge,1.+edge,r));
 }
 return sky;
}
vec3 solarDisk(vec2 u,vec2 q,float r,float lod,float edge){
 float mu=sqrt(max(.0,1.-r*r));
 vec3 art=globeMap(11.,q,lod);
 float a=atan(u.y,u.x);
 float time=season.w*731.;
 vec2 az=normalize(u+vec2(1.e-5));
 float limb=cloud(az*9.418+time*.0697);
 float fil=cloud(az*54.6-r*6.441+time*.112);
 float sparks=cloud(vec2(q.x*631.,q.y*316.));
 float light=.337+.85*mu;
 vec3 core=(.729*art*art+.394*art+vec3(.683,.166,.0)*sparks)*light;
 core=mix(core,vec3(1.7,.4,.037),.61*smoothstep(.97,1.,r));
 float glow=max(.0,r-1.);
 float rim=exp(-glow*19.)*(.13+.783*limb+.93*fil*fil);
 float width=mix(.005,.123,limb*limb*1.123);
 float plume=smoothstep(.414,.754,fil)*(1.-smoothstep(width*.47,width+.001,glow));
 vec3 corona=vec3(1.,.154,.012)*(rim+.06*exp(-glow*5.)+1.341*plume);
 return mix(core,corona,smoothstep(1.-edge,1.+edge,r));
}
vec3 rock(float id,vec3 K,vec3 N,vec3 D,vec3 dir,vec2 q,float level,float key,float incidence,float eye){
 vec3 c=globeMap(id,q,level);
 float ang=dot(K,N);
 float grain=dust(q*vec2(917.,458.));
 vec2 shift=longitude(normalize(D+dir*.00484),season.x);
 vec2 opposite=longitude(normalize(D-dir*.00484),season.x);
 vec3 forward=globeMap(id,shift,level);
 vec3 back=globeMap(id,opposite,level);
 float slope=polarSoft(D.y)*dot(vec3(.297,.526,.177),back-forward);
 float relief=clamp(slope*(id==0.?1.213:.953),-.34,.36);
 float bounce=.489+.714*sqrt(sat(eye));
 float local=clamp(key+relief,-.0,1.);
 if(id==3.)c*=vec3(1.023,1.189,1.306);
 if(id==0.)c*=vec3(1.168,1.149,1.124);
 vec3 diffuse=c*c*(.968+.127*(grain-.412));
 float lambert=.219*local+.781*local/(local+eye+.036);
 float light=lambert*1.47*smoothstep(-.213,.079,ang)+.008;
 return diffuse*(light*bounce+.018*incidence);
}
vec3 earth(vec3 K,vec3 N,vec3 R,vec3 D,vec3 P,vec2 q,float level,float raw,float g,float eye,float shadow){
 vec3 land=globeMap(2.,q,level);
 // The atmosphere is an independent shell. Project its cloud
 // layer toward the Sun as well as the eye to separate shadows.
 float thick=.00447;
 float mu=dot(P,R),sl=dot(P,K);
 float lift=sqrt(mu*mu+2.*thick+thick*thick)-mu;
 float rayCast=sqrt(sl*sl+2.*thick+thick*thick)-sl;
 vec2 qc=longitude(normalize(P+R*lift),season.x+season.w);
 vec2 qs=longitude(normalize(P+K*min(.104,rayCast)),season.x+season.w);
 float clouds=globeMap(8.,qc,level).r;
 float occlusion=globeMap(8.,qs,level).r;
 float ocean=smoothstep(.016,.103,land.b-max(land.g,land.r));
 float white=smoothstep(.03,.574,clouds);
 vec3 softSun=mix(vec3(1.122,.471,.169),vec3(1.129,1.09,1.016),smoothstep(.0,.314,raw));
 float day=smoothstep(-.074,.082,raw);
 float shade=1.-.6*smoothstep(.029,.648,occlusion);
 vec3 water=land*land*vec3(.42,.827,.81)+vec3(.001,.007,.031);
 vec3 soil=land*land*vec3(1.18,1.114,1.)+.008;
 vec3 ground=mix(soil,water,ocean);
 float spec=sat(dot(reflect(-K,N),R));
 float ripples=.47+.841*cloud(q*vec2(471.,240.));
 float sheen=.035+.45*pow(1.-eye,4.);
 vec3 sunGlint=(pow(spec,164.)*1.52+pow(spec,29.)*.27+pow(spec,7.)*sheen)*ripples*vec3(1.12,1.,.872);
 ground+=sunGlint*ocean;
 vec3 mist=vec3(.968,1.,1.074)*(.562+.561*clouds);
 vec3 albedo=mix(ground*shade,mist,sat(.193*clouds+.873*white));
 float h=.862*sqrt(g)+.234*g;
 vec3 fill=vec3(.002,.0047,.013)+vec3(.009,.029,.066)*pow(1.-eye,2.);
 vec3 daytime=albedo*(.031+h)*softSun+fill;
 vec3 glow=globeMap(9.,q,level);
 vec3 blur=globeMap(9.,q,clamp(level+1.367,1.,4.7));
 vec3 city=(glow*glow*1.79+blur*blur*.781)*vec3(1.14,.887,.692);
 vec3 ambient=vec3(.006,.016,.029)*(albedo+.123);
 vec3 night=ambient+city*(1.-white*.631);
 float blueHour=smoothstep(-.338,.014,raw)*(1.-smoothstep(-.016,.361,raw));
 float wide=smoothstep(-.191,.056,raw);
 vec3 sunlight=mix(night,daytime*shadow,day);
 sunlight+=blueHour*(.018+white*.028)*vec3(.277,.477,1.);
 return sunlight+.014*vec3(.082,.349,.694)*wide;
}
vec3 giant(float id,vec3 D,vec2 q,float lod,float g,float eye,float raw){
 float lat=D.y;
 float zone=sin(lat*48.+1.32+sin(lat*67.));
 float stretch=id==4.?.077:id==5.?.063:.029;
 float roll=season.w*1.925;
 vec2 flow=q-vec2(roll*stretch*zone*(1.-abs(lat)),.0);
 float mixCloud=cloud(vec2(flow.x*147.,flow.y*241.));
 float ink=cloud(vec2(flow.x*82.,flow.y*218.));
 vec2 st=q;
 st.x+=zone*.0032*roll;
 st+=vec2((ink-.5)*.006,(mixCloud-.5)*.004)*polarSoft(lat);
 vec3 c=globeMap(id,st,lod);
 float amt=id==4.?.22:id==5.?.121:.073;
 c*=1.+amt*(.54*ink+.87*mixCloud-.7);
 if(id==4.)c*=vec3(1.17,1.16,1.09);
 if(id==6.)c*=vec3(.788,.982,1.021);
 if(id==7.)c*=vec3(.68,.973,1.283);
 if(id==1.)c*=vec3(1.,1.044,1.18);
 float air=smoothstep(-.092,.069,raw);
 float day=.424*sqrt(g)+.571*g;
 float mult=(.149+.851*pow(eye,.321));
 return c*c*(mult*(.014+.996*day)*air+.0075);
}
`
export const corona =
  viewSurface +
  `
void main(){
 float id=body.x;
 vec2 u=(loc-offset.xy)*offset.zw;
 float pixel=1./dim.x;
 float edge=.751*pixel+lens.x;
 float elevation=body.w,tilt=body.z;
 float angle=season.y;
 vec3 L=normalize(vec3(.945*sin(angle),.327*sin(angle),cos(angle)));
 if(id==5.)L=normalize(vec3(.811*sin(angle),-.585*sin(angle),cos(angle)));
 vec3 east=vec3(cos(tilt),-sin(tilt),.0);
 vec3 axis=vec3(sin(tilt)*cos(elevation),cos(tilt)*cos(elevation),sin(elevation));
 mat3 objectFrame=transpose(mat3(east,axis,cross(east,axis)));
 vec3 S=vec3(1.,1./body.y,1.);
 vec3 Q=objectFrame*vec3(u,.0);
 vec3 R=objectFrame*vec3(.0,.0,1.);
 vec3 K=objectFrame*L;
 vec3 v=R*S,m=Q*S;
 // Intersect a ray with the unit sphere in inverse-scaled space.
 float vv=dot(v,v);
 float t=-dot(m,v)/vv;
 vec3 foot=m+t*v;
 float r=length(foot);
 float z=t+sqrt(max(.0,1.-r*r)/vv);
 vec3 P=Q+z*R;
 vec3 D=normalize(P*S);
 vec3 N=normalize(D*S);
 float eye=sat(dot(N,R));
 float raw=dot(N,K);
 float g=sat(raw);
 float incidence=smoothstep(-.241,.262,raw);
 vec2 q=longitude(D,season.x);
 float lod=clamp(max(safeMip(q)-.14,log2(.61+105.*lens.x)),.0,5.7);
 float rim=1.-abs(eye);
 vec3 sky=deepSky(u);
 vec3 col=sky;
 float limb=sat(.094*max(.0,-L.z)+smoothstep(-.26,.107,raw));
 float scatterAmt=scatter(id);
 vec3 dye=tint(id);
 float falloff=max(.0,r-1.);
 float angleGlow=pow(sat(dot(vec3(normalize(u+vec2(.00001)),.0),L)),6.);
 float beacon=int(id)==2?1.25:.782;
 if(id==8.){
   col=sky*smoothstep(.99,1.14,r)+solarDisk(u,q,r,lod,edge);
 }else{
   if(r<1.+edge){
    vec3 c;
    if(id==2.){
      c=earth(K,N,R,D,P,q,lod,raw,g,eye,eclipse(transpose(objectFrame)*P,L,id));
    }else if(id==0.||id==3.||(id==1.&&lens.z>.5)){
      c=rock(id==1.?10.:id,K,N,D,K,q,lod,g,incidence,eye);
    }else{
      c=giant(id,D,q,lod,g,eye,raw);
      if(id==4.)c*=eclipse(transpose(objectFrame)*P,L,id);
      // A semi-transparent ring casts a partial shadow. Trace
      // from the surface to the plane of the rings along K.
      if(id==5.&&abs(K.y)>.002){
        float meet=-P.y/K.y;
        float rr=length((P+meet*K).xz);
        float level=clamp(log2(1.+max(.0,meet)*437.*pixel),.0,5.);
        vec4 sh=rings(rr,level);
        if(meet>.0)c*=1.-sat(sh.a*1.174)*.79;
      }
    }
    vec3 dusk=mix(dye,vec3(.933,.551,.277),.226*smoothstep(.51,1.,-L.z));
    vec3 halo=mix(dye,dusk,angleGlow);
    float low=.063*pow(rim,2.74)+.243*pow(rim,8.)+.255*pow(rim,21.);
    float sheen=.079*pow(1.-eye,1.72)*(id==2.?1.:.557);
    c+=scatterAmt*halo*((.72+.433*angleGlow)*limb*low+sheen*incidence);
    col=mix(c,sky,smoothstep(1.-edge,1.+edge,r));
   }
   float width=1.27*edge+.0139;
   float small=exp(-falloff/width)*smoothstep(1.-edge,1.+edge,r);
   float bloom=exp(-abs(r-1.)*21.);
   col+=dye*limb*scatterAmt*(small*.237*beacon+bloom*(.029+.036*angleGlow));
   // Intersection of the same eye ray with the equatorial
   // plane. Compare depths to hide the section behind Saturn.
   if(id==5.&&abs(R.y)>.00012){
     float depth=-Q.y/R.y;
     vec3 H=Q+R*depth;
     float radius=length(H.xz);
     float width=max(edge,radius*edge)*.441;
     float level=clamp(log2(.71+646.*width/abs(R.y)),.0,5.3);
     vec4 band=rings(radius,level);
     float visible=smoothstep(.0,width,depth-z);
     visible=mix(visible,1.,smoothstep(1.-edge,1.+edge,r));
     float shadow=shadeBall(H,K,S,max(.03,.037*length(H)));
     float both=step(.0,R.y*K.y);
     float incidence=.213+.712*sqrt(abs(K.y))+.331*both;
     float optical=1.-pow(clamp(1.-band.a,.0,1.),.935/max(.189,abs(R.y)));
     vec3 albedo=band.rgb*(.928*band.rgb+.091);
     vec3 scatter=vec3(.891,.854,.736)*(.094+.246*pow(sat(-L.z),4.));
     vec3 nearRing=(albedo*1.163+scatter)*shadow*incidence;
     col=mix(col,nearRing,visible*optical);
   }
   col=lunarDisk(u,L,id,col,edge);
 }
 float fall=length((loc-.5)*vec2(1.12,.96));
 col*=lens.y*(1.-.292*sq(fall));
 // Retain the colours of the bright bands as they roll into white.
 col=max(vec3(.0),col);
 vec3 outRGB=sqrt((col*(1.378+.321*col))/(1.+1.042*col));
 float noise=hash(gl_FragCoord.xy+328.)-.5;
 outRGB+=noise*(.0073+min(.0131,lens.x));
 gl_FragColor=vec4(outRGB,1.);
}
`
