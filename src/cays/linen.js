import { harbour } from './book.js'
import { sash } from './fenestration.js'
import { paving } from './stone.js'
const transform = `
attribute vec4 berth;
attribute vec4 axis;
attribute vec4 clay;
attribute vec4 trim;
attribute vec4 tint;
const vec3 originPort=vec3(${harbour.x}.,.0,${harbour.z}.);
vec3 alongBasin(vec3 p){
 if(trim.x!=.0||trim.y!=.0){
   float c=cos(trim.y),s=sin(trim.y);
   p.xy=mat2(c,s,-s,c)*p.xy;
   c=cos(trim.x);s=sin(trim.x);
   p.yz=mat2(c,s,-s,c)*p.yz;
 }
 return vec3(p.x*axis.x+p.z*axis.y,p.y,p.z*axis.x-p.x*axis.y);
}
vec3 marks(vec3 q){return berth.xyz+alongBasin(q*vec3(axis.z,clay.w,axis.w));}
`
const args = `
varying vec3 wallPoint;
varying vec3 smoothNorm;
varying vec2 tex;
flat varying vec4 paint;
flat varying vec4 join;
flat varying vec3 id;
`
export const vertex =
  transform +
  args +
  `
attribute vec4 facet;
attribute vec3 roundNormal;
void main(){
  vec3 point=position;
  float k=tint.w;
  vec3 surface=tint.rgb;
  tex=uv;
  float name=berth.w;
  if(name==40064.||name==40065.)name-=40000.;
  if(k<.0){
    k=-k;
    if(k==1.){k=.0;surface*=clay.xyz;}
    else if(k==5.){
      float hue=fract(.24367*name);
      surface*=hue<.203?vec3(.324,.369,.397):mix(vec3(.543,.197,.096),vec3(.812,.394,.207),hue);
    }
    else if(k==7.){
      float hue=fract(name*.7878);
      surface*=hue<.366?vec3(.146,.331,.269):hue<.681?vec3(.443,.099,.056):vec3(.135,.237,.293);
    }
    else if(k==12.||k==13.||k==14.){
      float hue=fract(name*.44923);
      surface*=hue<.29?vec3(.737,.193,.118):hue<.49?vec3(.864,.551,.137):hue<.765?vec3(.091,.396,.418):vec3(.113,.241,.332);
    }
    else if(k==56.){
      tex=vec2(mod(name,4.)*512.+5.+tex.x*502.,2560.-96.-floor(name/4.)*96.+5.+tex.y*86.)/vec2(2048.,2560.);
    }
    else if(k==65.||k==68.){
      float y=k==68.?28.+tex.y*31.:3.+tex.y*58.;
      tex=vec2(mod(name,16.)*128.+3.+tex.x*122.,448.-floor(name/16.)*64.+y)/vec2(2048.,2560.);
      k=56.;
    }
    else if(k==16.){
      float card=mod(name,64.);
      tex=vec2(mod(card,4.)*512.+5.+tex.x*502.,2048.-128.-floor(card/4.)*128.+5.+tex.y*118.)/2048.;
    }
    else surface*=clay.xyz;
  }
  if(k==99.)tex=vec2(atan(point.x,point.z+.000001),point.y);
  if(k==72.)tex=vec2(point.x*.613+point.z*.417,point.y);
  if(k==75.){
    float gust=sin(point.x*1.676+name*1.141+2.261*clock);
    float curl=sin(4.321*clock-point.x*4.58+name);
    point.z+=uv.y*(.194*gust+.067*curl);
    point.y+=uv.y*uv.y*(.023*gust+.079*curl*curl);
    point.x+=uv.y*gust*.056;
    k=11.;
  }
  if(k==76.)k=14.;
  if(k==86.){
    point.z+=sign(point.z)*1.19*trim.w;
    k=50.;
  }
  if(k==87.){
    point.z+=sign(point.z)*1.19*trim.w;
    k=1.;
  }
  if(k==88.){
    surface=mix(vec3(.995,.234,.086),vec3(.316,1.,.648),trim.w);
    k=3.;
  }
  if(k==89.){
    point.x+=trim.w*.432;
    k=84.;
  }
  if(k==90.||k==91.||k==95.){
    point.z+=sign(point.z)*1.14*trim.w;
    if(k==90.)k=50.;
    if(k==95.)k=84.;
  }
  if(k==96.){
    float theta=-sign(point.z)*(2.355-4.71*clamp(trim.z*.09259,0.,1.));
    float u=cos(theta),v=sin(theta);
    point.xy=vec2(.0,2.692)+mat2(u,v,-v,u)*(point.xy-vec2(.0,2.692));
    k=3.;
  }
  if(k==94.){
    float theta=sign(point.z)*mix(-.664,.632*sin(clock*4.711),smoothstep(.642,.869,storm));
    float u=cos(theta),v=sin(theta);
    point.xy=vec2(.0,3.854)+mat2(u,v,-v,u)*(point.xy-vec2(.0,3.854));
    k=1.;
  }
  if(k==13.){
    float wind=.692*sin(clock*2.637+name+point.x*1.106)+.298*sin(4.732*clock+point.z*5.813+name*.159);
    point.z+=.159*wind*uv.x*uv.x;
    point.y+=.051*wind*uv.x;
  }
  wallPoint=marks(point);
  if(k>=52.&&k<=53.){
    vec3 a=point*vec3(axis.z,clay.w,axis.w);
    vec3 fixedEnd=vec3(berth.x+a.x*axis.x+a.z*axis.y,a.y,berth.z+a.z*axis.x-a.x*axis.y);
    wallPoint=mix(wallPoint,fixedEnd,k-52.);
    k=2.;
  }
  paint=vec4(surface,k);
  join=vec4(facet.xy/1024.,facet.z/4096.,facet.w);
  id=vec3(berth.w,trim.zw);
  smoothNorm=alongBasin(roundNormal/vec3(axis.z,clay.w,axis.w));
  // Contact detail here is sub-millimetre. Subtract the harbour
  // origin before combining the camera and the local surface. At a
  // 29 km offset the opposite order rounds a filament to 2 mm.
  vec2 delta=wallPoint.xz-(eye.xz-originPort.xz);
  float a=delta.x/R;
  float halfSin=sin(a*.5);
  vPos=vec3((R-wallPoint.y)*sin(a),wallPoint.y-eye.y+2.*(R-wallPoint.y)*halfSin*halfSin,delta.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
  depth=1.+gl_Position.w;
  placeDepth();
}
`
export const fragment =
  args +
  sash +
  paving +
  `
uniform sampler2D asphalt_02,lanterns,caysType,enamelStock;
uniform vec4 packetWake[2];
vec2 positionUV(vec2 p){return p/vec2(1024.,1664.)+.5;}
float castShadow(vec3 q,vec3 n,float d){
 float scatter=1.;
 if(q.y<142.&&d<741.&&storm<.97){
    // A light-space horizon for the side of the canal beyond the
    // moving shadow camera. Each step is wider than the previous one.
    vec3 h=q+n*1.276;
    float stepSize=2.717;
    for(int j=0;j<6;j++){
       h+=sun*stepSize;
       float y=textureLod(lanterns,positionUV(h.xz),.08*float(j)).r*255.;
       scatter=min(scatter,smoothstep(-.794,2.553,h.y-y));
       stepSize*=1.816;
    }
 }
 float distant=smoothstep(376.,735.,d);
 return mix(.683+.317*scatter,1.,distant+(.994-distant)*storm*.66);
}
float ledges(vec2 p,vec2 bound){
 vec2 edge=min(p,bound-p);
 float width=min(edge.x,edge.y);
 vec2 d=fwidth(p);
 float footprint=max(.001,min(d.x,d.y));
 float thickness=min(.0062,.091*min(bound.x,bound.y));
 return (1.-smoothstep(.0,thickness+.51*footprint,width))*(1.-smoothstep(.006,.042,footprint));
}
void main(){
 if(casting){finish(vec3(.0),1.);return;}
 float d=max(.001,length(vPos));
 vec3 ray=vPos/d;
 vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
 if(dot(smoothNorm,smoothNorm)>.002)n=normalize(smoothNorm+vPos.x/(R-eye.y)*vec3(-smoothNorm.y,smoothNorm.x,.0));
 if(dot(n,ray)>.0)n=-n;
 float sight=clamp(dot(-ray,n),.0,1.);
 float sunward=clamp(dot(sun,n),.0,1.);
 float up=smoothstep(-.7,1.,n.y);
 float edge=(join.w==2.||join.w==3.)?ledges(tex,join.xy):.0;
 vec3 q=wallPoint;
 vec2 uv=tex;
 vec2 samplePos=vec2(q.x+.517*q.z,q.y+q.z*.866);
 float k=paint.a;
 float night=1.-smoothstep(.023,.873,day);
 float salt=1.-smoothstep(39.,153.,d);
 float middle=1.-smoothstep(101.,474.,d);
 float g=.47;
 if(d<196.){
  vec2 a=fract(samplePos*.433);
  g=texture2D(asphalt_02,samplePos*.433).r;
  if(d<38.)g=g*.71+.29*texture2D(asphalt_02,samplePos*2.743).r;
  g=mix(.47,g,salt);
 }
 vec4 groundLight=texture2D(lanterns,positionUV(q.xz+n.xz*1.221));
 float h=max(.0,q.y-3.225);
 float low=1.-smoothstep(.0,18.,h);
 float wet=smoothstep(.632,.883,storm);
 float rain=.0,shine=.133,metal=.0,rough=.51,emissive=.0;
 vec3 glow=vec3(.0);
 vec3 rgb=paint.rgb;
 if(join.w>1.5)rgb*=mix(1.,1./max(.35,join.z),.731);
 float ao=.997;
 vec3 r=reflect(ray,n);
 float fresnel=pow(1.-sight,3.);
 vec3 sky=mix(vec3(.771,.782,.836),vec3(.386,.484,.667),smoothstep(.244,.872,r.y));
 float skyLine=clamp(.159+r.y*2.-.166*cos(27.11*r.x+7.712*r.z),.0,1.);
 vec3 farSide=mix(vec3(.172,.143,.113),vec3(.346,.342,.32),.489+.476*cos(r.x*112.71+r.z*44.823));
 vec3 env=mix(farSide,sky,skyLine);
 vec3 warm=vec3(1.,.674,.371);
 if(k>=20.&&k<=49.){
   vec3 t=normalize(vec3(n.z,.0,-n.x)+vec3(.0,.0,.0001));
   vec3 dir=vec3(dot(t,ray),dot(ray,cross(n,t)),sight);
   float sheen=.0;
   rgb=casement(uv,rgb,dir,env,k,d,id.x,night,glow,sheen);
   shine+=sheen*.441;
   rough-=sheen*.349;
   float damp=noise(uv*vec2(7.387,.791));
   rgb*=.932+(.097*damp+.19*(g-.48))*salt;
   ao*=.741+.259*smoothstep(.167,4.37,h);
   if(k>=40.)glow+=rgb*night*warm*.44;
 }else if(k==8.||k==9.||k==19.||k==59.||k==60.||k==62.){
   if(k==8.){
     rgb=cobbles(rgb,q.xz,d,g);
     rain=.63;
   }else if(k==62.){
     vec2 rhombus=vec2(q.x+7.,q.z+49.5);
     vec2 t=vec2(rhombus.x+rhombus.y,rhombus.y-rhombus.x)*.86383;
     float alternating=mod(floor(t.x)+floor(t.y),2.);
     vec2 a=abs(fract(t)-.5);
     float grout=.5-max(a.x,a.y);
     float pixel=min(.21,max(fwidth(t.y),fwidth(t.x)));
     float banding=1.-smoothstep(.21,.773,pixel);
     rgb*=mix(.926,1.-.158*alternating,banding);
     float chip=step(.353,min(a.x,a.y));
     rgb=mix(rgb,vec3(.262,.301,.254),chip*(1.-smoothstep(.071,.204,pixel)));
     rgb*=1.-.389*(1.-smoothstep(.0,.011+pixel*.57,grout))*(1.-smoothstep(.066,.29,pixel));
     float line=abs(abs(rhombus.x)-3.086);
     float cartouche=1.-smoothstep(.24,.254+pixel,line);
     vec3 detail=vec3(.112,.261,.239);
     float leaf=1.-smoothstep(.076,.113+pixel,abs(line-.126));
     detail=mix(detail,vec3(.824,.486,.198),leaf*.847*banding);
     rgb=mix(rgb,detail,cartouche);
     float paint=noise(q.xz*.39);
     rgb*=.876+.223*paint;
     rain=.195;
   }else if(k==59.){
     vec2 cuts=q.xz;
     float stain=noise(cuts*.478)+.6*noise(cuts*2.73);
     float joint=courses(cuts,21.,vec2(3.74,4.051),.02);
     float spill=smoothstep(1.09,1.329,stain);
     rgb*=.787+.49*g+.139*(stain-.796);
     rgb*=mix(1.,joint,salt)*(1.-.39*spill);
     rain=.472+.328*spill;
   }else if(k==60.){
     float damp=noise(q.xz*.21)+.616*noise(q.xz*.613);
     float mixGrass=smoothstep(.62,1.246,damp);
     rgb*=mix(vec3(.78,.824,.62),vec3(1.26,1.046,.859),mixGrass);
     float rake=cos(3.19*q.x+.381*q.z);
     rgb*=.748+.586*g+.042*rake;
     if(d<24.){
       float rake0=noise(q.xz*vec2(38.,21.)+vec2(sin(q.z*2.),.83));
       float blades=noise(q.xz*vec2(83.,28.)-q.zx*41.);
       float local=1.-smoothstep(5.,18.,d);
       rgb*=1.+local*(.56*(blades-.5)+.48*(rake0-.5));
     }
     rain=.114;
   }else rgb=trunkRoad(rgb,uv,g,d,k,rain);
   if(d<59.)ao*=roadContact(vPos);
   ao*=.25+.75*groundLight.g;
   float foliate=groundLight.a;
   ao*=1.-.13*foliate;
   glow+=warm*((k==62.?.388:.841)*groundLight.b+.043)*night*rgb;
   rain*=wet;
   rgb*=1.-rain*.29;
   rough=.58-rain*.42;
   shine=.126+.593*rain;
 }else if(k==74.){
    rgb*=.794+.44*uv.y;
    shine=.021;
 }else if(k==73.){
    vec2 s=sin(vec2(q.x+q.z,q.x-q.z)*137.);
    float gingham=mix(.471,.141+.277*dot(vec2(1.),smoothstep(-.16,.16,s)),1.-smoothstep(4.,12.,d));
    rgb=mix(rgb,vec3(.969,.907,.794),gingham);
    rgb*=.916+.159*noise((q.xz+q.yy)*176.);
    shine=.051;
 }else if(k==69.){
   vec2 p=vec2((q.x+q.z)*9.,h*12.);
   vec2 cuts=abs(fract(p)-.5);
   float grout=smoothstep(.391,.472,max(cuts.x,cuts.y));
   float bits=noise(floor(p)*.317);
   rgb*=.68+bits*.59;
   rgb=mix(rgb,vec3(.174,.204,.162),grout*(1.-smoothstep(.12,.771,max(fwidth(p.x),fwidth(p.y)))));
   shine=.667;rough=.147;
 }else if(k==70.){
   float t=clock*.492+id.x*1.321;
   float a=noise(q.xz*4.217-vec2(t,.539*t));
   float b=noise(vec2(q.x-q.z,q.z+q.x)*2.563+vec2(-t,.341*t));
   float wave=sin(37.*a+13.*b);
   float glint=smoothstep(.734,.957,cos(21.*a+10.*b)*wave);
   rgb=vec3(.026,.334,.309)*(.583+.614*(a*b+glint)+.101*wave);
   glow+=vec3(.086,.262,.311)*(night+.018)*(.763+.779*glint);
   shine=.73+.62*glint+.118*wave;
   rough=.092;
 }else if(k==71.){
   float t=clock+id.x;
   float beads=.5+.5*sin(67.*h+5.271*q.x+3.993*q.z+71.641*t);
   float spark=noise(q.xz*31.+vec2(h*63.+t*47.,t*31.981));
   shine=.361+spark*.739;
   float glitter=smoothstep(.688,.87,spark)*(.471+.529*beads);
   rgb=mix(vec3(.141,.39,.415),rgb,.221+.447*beads+.302*spark);
   glow+=vec3(.484,.886,1.)*(.073+.475*night)*(.52+beads*.417)+glitter;
   rough=.112;
 }else if(k==72.){
   float a=smoothstep(-.477,.258,uv.y)+.461*noise(uv*3.4+id.x*1.127);
   vec2 field=vec2(uv.x+a*.041,uv.y+sin(uv.x*12.+a)*.028+a*.119);
   float band=.674*noise(field*vec2(2.41,9.))+noise(field*vec2(5.63,108.))*.337;
   rgb=mix(rgb*vec3(.512,.49,.364),rgb*1.281,band);
   rgb=mix(rgb,vec3(1.,.876,.697),smoothstep(.476,.93,band)*.817);
   rgb*=.937+.111*cos(field.y*291.+a);
   rough=.127; shine=.874;
   glow+=rgb*(.059+.792*night);
 }else if(k==80.){
   // The revolved prisms each have a genuine annular lip. Coat them
   // with a slight blue transmission tint and a low sun reflection.
   vec2 axis=vec2(sin(id.y),cos(id.y));
   float direct=abs(dot(normalize(vec3(axis.x,.0,axis.y)),ray));
   float lamp=pow(clamp(direct,.0,1.),34.);
   float bull=smoothstep(.985,.9997,direct);
   float b=.5+.5*sight;
   float gash=.46+.24*b+.18*sin(4.18*uv.y+q.y*21.+q.x*15.+q.z*13.);
   rgb=mix(vec3(.421,.733,.689),sky,.497*fresnel);
   glow+=mix(vec3(.531,.728,.764),vec3(1.,.759,.352),.42+.51*lamp)*(.16+.51*night)*(.71+.29*gash);
   glow+=vec3(1.,.845,.568)*(lamp*.828+bull*2.224)*(.11+.89*night)*gash;
   shine=1.721+.647*gash;
   rough=.055;
 }else if(k==85.){
   float eta=ceil(id.y);
   float digitPos=floor(min(.9999,uv.x)*5.);
   float m=floor(eta/60.);
   float s=eta-60.*m;
   float count=digitPos<1.?floor(m*.1):digitPos<2.?mod(m,10.):digitPos<3.?10.:digitPos<4.?floor(s*.1):mod(s,10.);
   vec2 k=vec2(1800.+mod(count,6.)*40.+3.+fract(uv.x*5.)*34.,128.-64.*floor(count/6.)-61.+58.*uv.y);
   vec3 digit=texture2D(enamelStock,k/vec2(2048.,2560.)).rgb;
   vec3 paint=mix(vec3(1.,.599,.211),vec3(.294,1.,.566),step(.63,id.z));
   rgb=paint*digit;
   glow+=paint*digit*(.488+night*.59);
   shine=.071;rough=.234;
 }else if(k==84.){
   float spin=fract((q.y+g*.006)*51.);
   float scratch=.528+.491*cos(6.283*spin);
   float sheen=smoothstep(.63,.9,noise(samplePos*5.2));
   float ring=pow(abs(sin(4.73*r.y+.86)),16.);
   rgb*=.891+.083*scratch+.102*g;
   glow+=rgb*(.189+.572*ring+.13*scratch)*env*(.67+.33*day);
   shine=1.841-.529*sheen;rough=.113+.082*sheen;
   metal=.991;
 }else if(k==82.){
   vec2 lattice=q.xz*12.584;
   vec2 stones=fract(lattice);
   vec2 ridge=min(stones,1.-stones);
   float fine=fwidth(lattice.x)+fwidth(lattice.y);
   float cut=1.-smoothstep(.029,.069+fine*.35,min(ridge.x,ridge.y));
   float shade=noise(floor(lattice)*.212);
   rgb*=.84+.216*shade+.14*g;
   rgb*=1.-.32*cut*(1.-smoothstep(.073,.36,fine));
   rough=.23;
   shine=.44+wet*.32;
 }else if(k==83.){
    rgb=mix(rgb,vec3(1.,.794,.461),.174);
    glow+=vec3(.836,.432,.128)*night*.51;
    shine=.702;
    rough=.142;
 }else if(k==77.){
   vec2 column=q.xz-vec2(-421.,-124.5);
   float u=atan(column.x,column.y)*4.;
   float dry=noise(vec2(9.17*u,.927*q.y));
   float damp=noise(vec2(3.549*u,.26*q.y));
   float chip=smoothstep(.649,.93,dry*.46+damp*.34+g*.38);
   float stain=smoothstep(.42,.938,noise(vec2(1.316*u,.274*q.y))+.11*g);
   float p=1.-smoothstep(11.,74.,d);
   rgb*=1.053-.041*stain+p*(.293*(g-.5)+.12*(damp-.5)-.072*stain);
   rgb=mix(rgb,vec3(.446,.383,.283),p*chip*.553);
   shine=.121+wet*.222; rough=.557;
 }else if(k==78.){
   vec2 tread=vec2(uv.x+uv.y,uv.x-uv.y)*26.;
   vec2 aa=fwidth(tread);
   vec2 stamp=abs(fract(tread)-.5);
   float emboss=1.-smoothstep(.016,.13,min(stamp.x,stamp.y));
   emboss*=1.-smoothstep(.117,.642,max(aa.x,aa.y));
   rgb*=.91+.243*g;
   glow+=rgb*vec3(.651,.477,.285)*night;
   rgb+=vec3(.106,.12,.099)*emboss;
   rough=.238;shine=.26+.383*emboss;
 }else if(k==79.){
   vec2 column=q.xz-vec2(-421.,-124.5);
   float u=length(column);
   vec2 p=vec2(u*5.12,atan(column.x,column.y)*12.);
   float grain=noise(p*vec2(23.,1.6));
   float joint=1.-smoothstep(.018,.049+fwidth(p.x),abs(fract(p.x)-.5));
   rgb*=.755+.369*grain+.093*g;
   rgb*=1.-joint*.48;
   rough=.32;shine=.271+wet*.334;
 }else if(k==81.){
   rgb*=.38;
   glow+=vec3(1.,.784,.402)*(.72+2.47*night);
   shine=.871;rough=.082;
 }else if(k==6.){
   rgb=seawall(rgb,uv,q.y,g,d);
   ao=.783+.209*smoothstep(.0,1.37,q.y);
   shine=.28+wet*.211;rough=.312;
 }else if(k==5.){
   rgb=pantiles(uv,rgb,g,d);
   shine=.218;rough=.427;
 }else if(k==50.||k==54.){
   float speck=noise(uv*vec2(38.71,155.42));
   if(k==54.){
     float knots=noise(uv*vec2(1.871,48.416)+vec2(.0,.347*noise(uv*6.1)));
     rgb*=.781+.379*knots;
   }
   rgb*=.951+.093*speck;
   float wetLine=smoothstep(-.046,.326,q.y);
   rgb*=.778+.222*wetLine;
   shine=k==54.?.654:.48;
   rough=.048+.042*speck;
   rgb+=env*(.047+.19*fresnel);
   if(k==50.)ao*=.718+.281*wetLine;
 }else if(k==15.||k==16.){
   rgb*=texture2D(caysType,uv).rgb;
   emissive=k==16.?.826:.249;
   shine=.27;
 }else if(k==56.||k==57.||k==58.){
   vec4 dye=texture2D(enamelStock,uv);
   if(k==57.&&dye.a<.41)discard;
   rgb*=dye.rgb;
   shine=.329;rough=.161;
   emissive=k==56.?.307:k==57.?.038:.821;
 }else if(k==97.){
   // Veins fan out from the calyx and disappear into the curled lip.
   float mid=abs(uv.x);
   float s=uv.x*(1.+.194*uv.y)+.024*sin(uv.y*9.113+id.x);
   float damp=1.-smoothstep(.027,.093,fwidth(s));
   float veins=pow(.5+.5*cos(52.*s+.234*sin(121.*s+uv.y*13.)),9.)*damp;
   float throat=1.-smoothstep(.04,.609,uv.y);
   float thin=smoothstep(.61,1.06,uv.y+.132*mid);
   float rib=exp(-17.*mid);
   float paper=texture2D(asphalt_02,vec2(s*.821,uv.y*.227)).g;
   float irregular=.897+.135*paper+.071*sin(44.*s);
   rgb*=irregular*(.773+.263*uv.y-.137*throat-.084*veins);
   rgb=mix(rgb,rgb*vec3(.796,.319,.432),.416*throat);
   rgb+=vec3(.967,.802,.687)*(.124*thin+.033*rib+.038*veins);
   float spun=.5+.5*abs(dot(sun,n));
   glow=rgb*(.151+.107*spun+.109*fresnel+.126*thin+.119*max(.0,dot(n,vec3(-.627,.713,.361))));
   rough=.344;shine=.259;
 }else if(k==98.){
   float s=abs(uv.x);
   float line=.5+.5*cos(52.*uv.y-9.431*s);
   float vein=.086*pow(line,7.)*(1.-smoothstep(.019,.114,fwidth(uv.y)))+.249*exp(-25.*s);
   rgb*=vec3(.759,.917,.877)+.214*uv.y+vein;
   glow=rgb*vec3(.137,.179,.095);
   rough=.302;shine=.247;
 }else if(k==99.){
   // A wheel-thrown foot, cobalt leaves and a gilded double rule.
   float y=uv.y;
   float x=uv.x;
   float ang=x*24.;
   float scroll=sin(x*8.);
   float cut=cos((y-.152)*84.+scroll*1.86);
   float leaf=sin(ang+cut*.843)*.5+.5;
   float rim=smoothstep(.91,.99,cos((y-.157)*69.));
   float ring=smoothstep(.9,.987,cos((y-.153)*46.3));
   float petal=smoothstep(.13,.29,leaf*cut)*smoothstep(.081,.105,y)*(1.-smoothstep(.202,.227,y));
   float brass=max(rim*.673,petal*smoothstep(.63,.81,leaf)*ring);
   float whiteMax=petal*(.273+.163*scroll)+.08*ring;
   rgb=mix(rgb,vec3(.904,.856,.682),whiteMax);
   rgb=mix(rgb,vec3(.976,.688,.287),brass);
   rgb*=.937+.076*g+.049*sin(861.*y);
   glow=rgb*(.193+.057*up);
   shine=.843;rough=.076;
   rgb+=env*(.055+.296*fresnel);
 }else if(k==67.){
   float stripe=.5+.5*sin(uv.x*13.8+uv.y*7.);
   rgb*=.891+.153*stripe+.116*g;
   glow+=rgb*(.142+.164*day);
   shine=.161;rough=.513;
 }else if(k==66.){
   float glaze=smoothstep(.351,.644,noise(uv*vec2(19.,.611)+id.x*.61));
   shine=.711;rough=.14;
   rgb*=.921+.139*glaze;
   rgb+=env*(.032+.239*fresnel);
   glow+=.078*sky*pow(sight,4.)*salt;
 }else if(k==63.||k==64.){
   // Bloom, freckles and a waxy highlight, from 0.5 to 6 millimetres.
   float rind=texture2D(asphalt_02,samplePos*5.364).r;
   float spot=1.-smoothstep(.21,.319,rind);
   rgb*=.876+.324*g-.19*spot+(.127-.074*spot)*up;
   shine=k==63.?.318:.126;rough=k==63.?.177:.67;
   glow+=rgb*.044*night;
 }else if(k==61.){
   // Fluted, opalescent glazing. The ridge itself is a clear opening.
   vec2 square=uv*vec2(.773,1.683);
   vec2 raw=abs(fract(square)-.5);
   float gap=.5-max(raw.x,raw.y);
   float size=max(fwidth(square.x),fwidth(square.y));
   float lead=(1.-smoothstep(.008,.02+size*.537,gap))*(1.-smoothstep(.12,.51,size));
   float milk=.876+.188*noise(floor(square)+.541);
   float ribbon=.48+.43*sin(91.*uv.x+2.*sin(11.*uv.y));
   rgb=mix(rgb,env,.16+fresnel*.43);
   rgb=(rgb+sky*(.022+.093*ribbon*salt))*milk;
   rgb=mix(rgb,vec3(.164,.225,.201),lead);
   float power=smoothstep(-.076,.141,n.y);
   glow+=rgb*(.368*day+.385*night)*(1.-power*.742)*(1.-lead*.956);
   shine=.749;rough=.19;
 }else if(k==55.){
   rgb=mix(rgb*.671,env,.339+.286*fresnel);
   shine=.98;rough=.038;
 }else if(k==10.){
    rgb=mix(rgb,env,.271+.327*fresnel);
    glow+=vec3(.842,.528,.257)*night*.523;
    shine=.827;rough=.098;
 }else if(k==7.||k==1.){
    metal=k==1.?.841:.329;
    shine=k==1.?1.35:.527;
    rough=k==1.?.161:.265;
    float streak=noise(samplePos*vec2(12.,.961)+.213);
    rgb*=.834+.26*streak;
 }else if(k==2.){
    vec2 grain=uv*vec2(1.322,57.1);
    grain.y+=.523*sin(uv.x*9.3+uv.y*3.14)+.431*noise(uv*8.);
    float bands=noise(grain);
    rgb*=.825+.289*bands;
    shine=.159;
 }else if(k==3.){
    emissive=2.12;
    shine=.72;
 }else if(k==4.){
    float wash=noise(uv*vec2(8.34,.583)+id.x*.381);
    float ash=noise(uv*vec2(.87,.514));
    float stain=smoothstep(.684,.887,ash*.573+wash*.427);
    rgb*=.861+.187*wash+.082*ash-.196*stain;
    ao*=.672+.328*smoothstep(.076,2.94,h);
    shine=.073;rough=.754;
 }else if(k>=11.&&k<=14.){
    float thread=noise(uv*52.);
    if(k==12.){
      float stripe=smoothstep(-.031,.013,cos(uv.x*16.73));
      rgb=mix(rgb,vec3(.971,.904,.763),stripe*.971);
      ao*=.86+.14*cos(uv.x*33.46);
    }
    rgb*=.904+thread*.173;
    shine=.063;
    rough=.773;
    if(k==14.)emissive=.77;
 }else if(k==17.){
    rgb*=courses(uv,17.,vec2(1.134,.582),.06);
    shine=.137;
 }else if(k==18.){
    float a=min(abs(sin(uv.x*6.28318)),abs(sin(uv.y*6.28318)));
    if(a>.281)discard;
    shine=.4;
 }
 if(salt>.0){
   float patina=noise(samplePos*vec2(.639,.261))+noise(samplePos*vec2(6.53,1.8));
   rgb*=1.+(.18*(g-.463)+.089*(patina-1.))*salt;
   rgb=mix(rgb,vec3(.492,.213,.127),smoothstep(1.43,1.81,patina)*metal*.437*salt);
 }
 float real=direct(vPos);
 float longShadow=castShadow(q,n,d);
 float shading=mix(min(real,longShadow),longShadow,smoothstep(57.,132.,d));
 float sunlit=day*(1.-storm);
 float broad=clamp((shading-.49)*1.945,.0,1.);
 float ambient=.772+.147*up;
 float diffuse=ambient+.377*sunward;
 float gleam=pow(max(.0,dot(r,sun)),mix(487.,11.,sqrt(rough)));
 vec3 spill=vec3(.072,.093,.123)*day*(1.-broad);
 vec3 albedo=lit(rgb*diffuse)*(mix(.281,1.036,shading)+spill);
 if(night>.01&&q.x<-413.&&abs(q.z+124.5)<8.&&q.x>-429.){
   vec2 u=q.xz-vec2(-421.,-124.5);
   float a=atan(u.x,u.y);
   float field=smoothstep(.02,1.,.5+.5*cos(2.461*a+1.0472*(q.y-5.46)));
   albedo+=night*rgb*vec3(.441,.279,.122)*(.501+.61*field);
 }
 if((id.x==40064.||id.x==40065.)&&q.y>.21&&q.y<4.366){
    vec2 boat=id.x==40064.?q.zx-packetWake[0].yx:q.xz-packetWake[1].xy;
    vec2 at=abs(boat);
    float cabin=(1.-smoothstep(2.496,2.92,at.x))*(1.-smoothstep(6.917,7.216,at.y))*smoothstep(1.026,1.439,q.y);
    float panel=clamp(floor(boat.y/2.171+.5),-2.,2.)*2.171;
    float by=4.03-q.y;
    vec3 bulb=vec3(-boat.x,by,panel-boat.y);
    float r2=dot(bulb,bulb);
    float indirect=1./(.67+.266*r2)+.437/(2.+abs(by));
    float light=(.041+night*.491)*indirect;
    albedo+=vec3(1.,.687,.391)*rgb*(.065*night+light*cabin);
    float kick=1.-smoothstep(.087,.436,abs(q.y-1.519));
    float seat=kick*smoothstep(1.242,2.067,at.x)*smoothstep(1.18,1.413,at.y);
    albedo*=1.-.41*seat;
    if(night>.013){
      float ribbon=smoothstep(.861,.968,cos(boat.y*2.895))*.792;
      float coat=1./(.93+by*by);
      albedo+=vec3(1.,.77,.571)*(.031+.071*ribbon)*coat*cabin*night;
      albedo+=vec3(.12,.046,.007)*night*(1.-smoothstep(.179,.566,abs(q.y-2.396)));
    }
 }
 float bounce=(.123+.283*groundLight.b)*night*low;
 albedo+=rgb*(bounce+.065*night)*warm;
 albedo*=ao*(1.-.105*storm);
 vec3 refl=env*mix(vec3(.804),rgb+.289,metal);
 float gloss=(.154+.338*fresnel+.381*metal)*shine;
 albedo+=refl*gloss*max(.074,day)*(.56+.44*broad);
 albedo+=((shine+.636*edge)*gleam+.097*edge)*sunlit*broad;
 if(q.y>47.&&abs(q.x+421.)<8.5&&abs(q.z+124.5)<8.5){
   vec3 lens=vec3(-421.,55.522,-124.5)-q;
   float rad=length(lens);
   vec3 l=lens/max(.01,rad);
   float a=6.2831853*(.17+clock/17.26);
   float blink=pow(abs(dot(vec2(sin(a),cos(a)),l.xz)),18.);
   float litZone=night*(.776+.628*blink)*max(.03,dot(n,l))/(.31+.094*rad*rad);
   albedo+=vec3(1.,.642,.324)*(rgb+.064)*litZone;
 }
 albedo+=glow+emissive*rgb*(night+.141)*vec3(1.,.973,.927);
 if(middle>.0)albedo+=passingLights(vPos)*rgb;
 finish(atmos(albedo,vPos),1.);
}
`
export const lights =
  transform +
  `
varying vec2 st;
varying vec3 hue;
void main(){
 vec3 centre=bend(marks(position)+originPort);
 float d=length(centre);
 float diameter=tint.a*(1.+.0032*d)*(1.+storm*.94);
 vPos=centre*(1.-min(.4,.147/max(.02,d)))+vec3(uv*diameter,0.)*mat3(viewMatrix);
 st=uv;
 hue=tint.rgb*(1.-smoothstep(.04,.955,day))*(1.-smoothstep(156.,451.,d));
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;
 placeDepth();
}
`
export const corona = `
varying vec2 st;
varying vec3 hue;
void main(){
 float d=length(st);
 float fall=1.-smoothstep(.0,1.,d);
 float glare=.77*exp(-d*16.)+.046/(.083+d*d*4.63);
 float streak=.164*exp(-abs(st.x)*6.7-abs(st.y)*83.);
 finish(hue,fall*(glare+streak));
}
`
