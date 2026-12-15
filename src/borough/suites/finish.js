import { composedPrint } from './prints.js'
import { loomShader, interiorSurfaces } from './textile.js'
import { streetProjection } from '../bitumen.js'
import { bookplateShader } from '../stores/press.js'
import { inkAndGlaze, dyeColours, fabricAndGrain } from '../stores/pigment.js'
import { sheet } from './model.js'

const coating = `
varying vec2 st;
varying vec2 site;
// Derivatives of a centroid varying are undefined at partially covered
// samples. Interpolate position at the pixel centre for geometric normals.
varying vec3 point;
varying vec3 hint;
flat varying vec4 facetInfo,mark;
flat varying float sequence,uniqueMark;
uniform vec2 roomAxis;
uniform vec4 switches,roomTime,deckInfo;
uniform vec3 guildPaint,guildLinen,guildTrim;
#define turnIn(p) vec3(p.x*roomAxis.x-p.z*roomAxis.y,p.y,p.x*roomAxis.y+p.z*roomAxis.x)
#define turnOut(p) vec3(p.x*roomAxis.x+p.z*roomAxis.y,p.y,p.z*roomAxis.x-p.x*roomAxis.y)
`
export const frameVertex =
  streetProjection +
  coating +
  `
attribute vec4 tint,facet;
attribute vec3 roundNormal;
attribute vec2 radiosity;
void main(){
  vec3 p=position;
  float m=tint.w;
  if(abs(m-207.)<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
  if(m==208.){
    // Rotate from the outboard cradle onto the first groove and then
    // lower the pickup. Pivot accounts for the cabinet's quarter turn.
    vec2 origin=vec2(5.553,-9.327);
    float f=deckInfo.x;
    float a=.595*(1.-f);
    vec2 arm=(p.xz-origin);
    p.xz=origin+mat2(cos(a),-sin(a),sin(a),cos(a))*arm;
    p.y+=length(arm)*(.048+.067*sin(3.14159*f)-.079*f);
  }
  if(m==199.)p.z+=(switches.x*2.-1.)*(p.y-1.204)*.238;
  hint=roundNormal;
  mark=vec4(tint.rgb/255.,m);
  st=uv;
  facetInfo=facet*vec4(.0009765625,.0009765625,.000244140625,1.);
  site=vec2(radiosity.x/${2 * sheet.w}.,1.-radiosity.y/${4 * sheet.h}.);
  float edition=radiosity.y-16384.;
  uniqueMark=max(.0,floor(edition/2048.));
  sequence=edition>=.0?mod(edition,2048.):roomTime.z;
  point=p;
  streetscape((modelMatrix[3].xyz-eye)+mat3(modelMatrix)*p);
}`

const transport = `
uniform sampler2D suite;
uniform sampler2D silverScreen;
uniform vec4 silver;
uniform vec3 reflectedOrigin;
uniform vec4 shoeSite[2];
float footContact(vec3 pt,vec4 shoe){
   vec3 d=shoe.xyz-pt;
   if(d.y<-.057||d.y>1.246||dot(d.xz,d.xz)>.992)return 1.;
   float h=max(.0,d.y-.029);
   vec2 uv=mat2(cos(shoe.w),sin(shoe.w),-sin(shoe.w),cos(shoe.w))*d.xz;
   vec2 gap=uv/(vec2(.079,.159)+h*.411);
   float sole=exp(-dot(gap,gap)*1.32-h*12.);
   float broad=exp(-dot(uv,uv)*6.55-3.61*h);
   return 1.-.529*sole-.207*broad;
}
uniform highp sampler3D suiteField;
void indirectLight(vec3 p,vec3 n,out vec3 sky,out vec3 lamps){
 if(site.x>.00001){
    sky=1.35*texture2D(suite,site).rgb;
    lamps=2.41*texture2D(suite,site-vec2(.0,.5)).rgb;
    sky=sky*sky;
    lamps=lamps*lamps;
 }else{
    vec3 s=p+.073*n;
    vec3 q=vec3(.5+s.x/11.776,1.+s.z/11.52,clamp((s.y-.086)/.19+.5,.5,35.5)/144.);
    vec3 high=texture(suiteField,q).rgb*1.169;
    vec3 bulbs=texture(suiteField,q+vec3(.0,.0,.25)).rgb*1.907;
    vec3 a=texture(suiteField,q+vec3(.0,.0,.5)).rgb*2.-1.;
    vec3 b=texture(suiteField,q+vec3(.0,.0,.75)).rgb*2.-1.;
    sky=high*high*max(.196,1.+dot(a,n)*1.949);
    lamps=bulbs*bulbs*max(.162,1.+dot(b,n)*2.219);
 }
}
float crossLight(vec3 p,vec3 d,float softness){
 if(d.z<.00001)return 0.;
 vec3 hit=p-p.z*d/d.z;
 float rim=min(5.39-abs(hit.x),3.157-abs(hit.y-3.41));
 float clear=smoothstep(-softness,softness,rim);
 float openWidth=(1.-switches.y)*4.985;
 float curtain=mix(.097,1.,smoothstep(-softness-.018,softness+.018,openWidth-abs(hit.x)));
 if(p.z< -6.127 && p.y<3.1){
   float y=p.y-(p.z+6.127)*d.y/d.z;
   if(y>3.014||hit.y>3.08&&p.y>3.)clear*=1.-smoothstep(2.913,3.076,y);
 }
 return clear*curtain;
}
vec3 reflection(vec3 pos,vec3 ray,float rough,float light){
  float directWindow=crossLight(pos,ray,.041+.984*rough*rough);
  vec3 outRay=turnOut(ray);
  vec3 sky=air(outRay);
  float grid=1.;
  if(directWindow>.0){
    vec3 hit=pos-pos.z*ray/ray.z;
    vec2 gap=abs(fract(hit.xy/vec2(1.822,3.162)+vec2(.5,.421))-.5);
    float band=1.-smoothstep(.018,.045+rough*.089,min(gap.x,gap.y));
    grid-=band*.712*(1.-rough);
    sky*=.849+.17*smoothstep(.31,1.42,hit.y);
  }
  float y=.5+.5*ray.y;
  vec3 wall=mix(vec3(.42,.279,.183),vec3(.56,.426,.312),y)*(.083+.513*day+.231*light);
  float strength=.0;
  vec3 lamps=pos.x<-.61?vec3(-3.21,1.63,-4.662):vec3(1.64,3.71,-3.86);
  if(pos.z< -6.1)lamps=pos.y>3.1?vec3(-.37,4.46,-10.84):vec3(-3.87,2.02,-8.46);
  vec3 dif=lamps-pos;
  float spread=rough*rough+.141/max(.424,length(dif));
  float nearLight=max(.0,dot(ray,normalize(dif)));
  strength=clamp(1.-(1.-nearLight)/(.002+spread*spread),.0,1.);
  wall+=vec3(1.,.751,.478)*strength*strength*light*(1.861-1.661*rough);
  return mix(wall,sky*grid*1.536,directWindow*(1.-.47*rough));
}
`
const material = `
uniform sampler2D mill,relief;
vec3 grainMap(int k,vec2 p,out vec3 bump){
  vec2 tile=vec2(float(k%4),float(3-k/4));
  vec2 uv=(tile+.025+.95*fract(p))*.25;
  vec2 x=dFdx(p)*.2375,y=dFdy(p)*.2375;
  vec3 q=textureGrad(mill,uv,x,y).rgb*1.992;
  bump=textureGrad(relief,uv,x,y).rgb*2.-1.;
  return q;
}
vec3 surfaceBump(vec3 norm,vec2 tangent,vec2 p){
   vec3 qx=dFdx(point),qy=dFdy(point);
   vec3 a=cross(qy,norm),b=cross(norm,qx);
   vec2 sx=dFdx(p),sy=dFdy(p);
   vec3 u=sx.x*a+sy.x*b,v=sx.y*a+sy.y*b;
   float inv=inversesqrt(max(1.e-21,max(dot(u,u),dot(v,v))));
   return normalize(norm+(tangent.x*u+tangent.y*v)*inv);
}
vec3 felt(float m,vec3 color,vec2 q,out int mapId,out vec2 uv){
   mapId=4;
   uv=q*1.25;
   if(m==154.){mapId=7;uv=q*1.318;}
   if(m==156.){mapId=5;color=guildPaint*1.294;}
   if(m==157.){
      vec2 v=abs(fract(q*4.271)-.5);
      float over=smoothstep(.091,.127,max(v.x,v.y));
      float olive=smoothstep(.313,.339,max(v.x,v.y));
      float crossing=1.-smoothstep(.016,.038,abs(min(v.x,v.y)-.167));
      color=mix(guildLinen,color,over);
      color=mix(color,guildPaint,.571*olive+.39*step(.311,min(v.x,v.y)));
      color=mix(color,guildTrim,crossing*.671);
   }
   if(m==161.||m==163.){
     uv=q*(m==161.?1.537:1.148);
     mapId=6;
     if(m==163.&&point.y>3.)color=mix(color,guildLinen,.238);
     else if(m==161.&&point.y>3.7&&point.x<1.)color=mix(color,guildPaint,.819);
     else {
        vec3 fabric=slipcover(q*1.325,m==161.?1.:.0);
        color=mix(fabric, (m==161.?guildPaint:guildLinen),.244);
        mapId=4;
     }
   }
   if(m==159.)color=mix(color,guildLinen,.191);
   if(m==190.||m==191.)mapId=5;
   return color;
}
float marbling(vec3 p){
  vec2 q=p.xz+p.y*vec2(.417,1.592);
  vec2 base=q*1.748;
  float vein=noise(base+noise(q*3.38)+.097*noise(8.34*q));
  float crack=abs(vein-.479);
  return 1.018-.091*vein-.143*(1.-smoothstep(.002,.181,crack))-.111*(1.-smoothstep(.003,.033,crack))+.037*noise(q*136.71);
}

`
export const frameFragment =
  coating +
  loomShader +
  composedPrint +
  bookplateShader +
  dyeColours +
  fabricAndGrain +
  transport +
  material +
  interiorSurfaces +
  `
void main(){
  if(silver.x<-.5&&depth<1.004+silver.y)discard;
  vec3 I=normalize(vPos-reflectedOrigin);
  vec3 incident=turnIn(I);
  vec3 L=turnIn(sun);
  vec3 N=normalize(cross(dFdx(point),dFdy(point)));
  if(dot(N,incident)>.0)N=-N;
  vec3 n=N;
  if(dot(hint,hint)>.001){
     n=normalize(hint);
     if(dot(incident,n)>.08)n=-n;
  }
  vec3 gn=n;
  vec3 colour=mark.rgb;
  float m=mark.w;
  vec2 q=st;
  vec2 plane=abs(n.y)>.677?point.xz:abs(n.x)>.72?point.zy:point.xy;
  float gloss=.217;
  float grain=noise(plane*73.6)-.5;
  vec3 emission=vec3(.0),metal=vec3(.0);
  int skin=-1;
  vec2 uv=q;
  float tex=.594,power=.396,soft=.0;
  float light=switches.x;
  if(m==1.||m==143.||m==181.||m==188.||m==195.){
     gloss=m==195.?.866:.571;
     metal=colour*.971;
     if(m==181.||m==188.){
       float line=sin(q.y*761.+noise(plane*6.31));
       colour*=.961+.068*grain+.071*line*(1.-smoothstep(.002,.006,fwidth(q.y)));
     }
  }else if(m==2.||m==3.||m==18.||m==39.||m==144.||m==187.){
     gloss=.753+.047*grain;
     metal=colour*1.201;
     colour*=.766+.252*noise(plane*5.611);
  }else if(m==140.||m==141.||m==145.||m==217.||m==223.){
     skin=3;
     uv=q;
     if(facetInfo.x<facetInfo.y)uv=uv.yx;
     gloss=.392;
     uv=uv*vec2(.381,2.68)+vec2(.863*point.x+.106*point.y,.064*point.z);
     if(m==141.||m==217.){
       skin=3;
       parquet(colour,n,gloss,m==141.,uv);
       tex=.623;
       power=.381;
     }else if(m==223.){
       skin=0;
       uv=point.xz*vec2(.227,.472);
     }else colour=counterGrain(colour,q);
  }else if(m==142.||m==146.||m==196.){
     colour=m==142.?guildPaint:colour;
     gloss=m==196.?.541:.321;
     colour*=.949+.084*noise(plane*93.);
  }else if(m==147.||m==148.||m==149.){
     skin=m==147.?10:m==148.?8:14;
     uv=m==147.?q*vec2(.548,.569):plane*.422;
     power=m==147.?1.497:.416;
     tex=m==147.?1.141:.718;
     gloss=.114;
     if(m==147.)colour=mix(colour,guildTrim,.261);
     if(m==149.){
       vec2 d=abs(fract(plane*vec2(.693,.428))-.5);
       float ridge=smoothstep(.493,.5,max(d.x,d.y));
       float pin=length(d-vec2(.405,.417));
       colour*=.976-.348*ridge-.479*(1.-smoothstep(.004,.011,pin));
     }
  }else if(m==150.||m==151.){
     vec2 p=plane*vec2(7.163,m==150.?7.163:9.611);
     vec2 f=fract(p)-.5;
     float w=max(abs(f.x),abs(f.y));
     float rim=smoothstep(.462,.502,w);
     float tone=hash(floor(p));
     colour*=.866+.231*tone;
     colour=mix(colour,vec3(.788,.727,.616),rim);
     if(m==150.&&mod(floor(p.x)+floor(p.y),2.)<1.)colour*=.761;
     gloss=.669-.54*rim;
     n=surfaceBump(n,f*.357*rim+vec2(.031*grain),p);
  }else if(m==153.||m==179.){
     colour*=marbling(point);
     gloss=.667;
     skin=14;
     uv=plane*.35;
     power=.052;
     tex=.171;
  }else if((m>=154.&&m<=163.)||m==190.||m==191.){
     colour=felt(m,colour,q,skin,uv);
     soft=m==154.?.097:.331;
     power=m==154.?.441:.793;
     gloss=m==154.?.472:.133;
     if(m==158.){colour=woolCarpet(q);uv=plane*1.194;skin=4;}
  }else if(m==152.||m==172.||m==185.||m==197.){
     vec2 p=q*(m==185.?663.:143.);
     float strength=(1.-smoothstep(.78,3.,max(fwidth(p.x),fwidth(p.y))));
     float t=cos(p.x+sin(p.y))*.23+(m==197.?.0:.213)*sin(p.y);
     colour*=.941+strength*t;
     gloss=.131;
  }else if(m==169.||m==170.||m==171.||m==219.||m==222.){
     float k=m==169.?1.181:m==219.?.812:2.067;
     emission=colour*vec3(1.,.913,.763)*k*(m==222.?switches.z:light);
     if(m==169.)emission*=.938+.057*grain;
  }else if(m==218.){
     colour*=vec3(.212);
     emission=vec3(2.12,.63,.107)*switches.w;
     gloss=.685;
  }else if(m==37.){
     colour*=.941+grain*.129;
     gloss=.417+.047*grain;
     soft=.11;
  }else if(m==226.||m==167.){
     float d=abs(2.*q.x-1.),y=q.y;
     float shade=sin((y-.172*d)*37.699+sin(y*6.414));
     float vein=1.-smoothstep(.0,.044,d);
     if(m==226.){
        float cut=.544+.473*(y-.562)*(y-.562);
        if(shade>.846&&d>cut&&y>.114&&y<.881)discard;
        if(d>.29&&d<.469&&y>.184&&y<.825&&shade>.939)discard;
     }
     float brightness=.843+.096*grain+.083*shade+.151*vein+.236*sqrt(max(.0,y));
     colour*=brightness;
     emission=colour*(.098*day+.015*light);
     gloss=.338;
  }else if(m==176.||m==192.){
     colour*=.87+.243*grain+.175*noise(plane*10.);
     gloss=.104;
  }else if(m==177.||m==165.){
      gloss=.802+.061*grain;
  }else if(m==182.){
      metal=vec3(1.);
      gloss=.978;
  }else if(m==183.||m==214.){
     vec2 p=point.xz-vec2(5.404,-9.620);
     if(m==183.){
       float line=sin(length(p)*1931.);
       colour+=vec3(.031+.021*line*(1.-smoothstep(.0009,.003,fwidth(length(p)))));
     }else{
       float angle=atan(p.x,p.y)+roomTime.x;
       colour=mix(deckInfo.y>.5?vec3(.52,.124,.153):guildPaint,guildLinen,smoothstep(.15,.17,sin(angle)));
       if(length(p)>.04)colour*=.426+.514*step(.24,sin(angle*23.));
     }
     gloss=.658;
  }else if(m==213.){
     float slot=floor(mark.r*255.+.1);
     colour=slot==1.?tramPrint(q):slot==2.?radialArt(q,roomTime.z):letterPress(q,3.);
     if(slot==3.)colour=sheetInk(vec2(q.x,1.-q.y),32.+mod(roomTime.z+2.,8.),vec4(7.,7.,242.,201.));
     if(slot>=1.&&slot<=3.)colour=framedPhoto(q,slot,colour);
     gloss=.197;
  }else if(m==184.){
     colour=albumArt(q,floor(mark.r*255.+.1));
     gloss=.305;
  }else if(m==205.){
     colour=suiteLevel(q,floor(mark.r*255.+.1));
     emission=colour*.171*light;
     gloss=.333;
  }else if(m==201.){
     colour=vec3(.036,.026,.023);
     emission=vec3(1.,.66,.3)*kitchenTime(q/vec2(.16,.067))*.891;
     gloss=.416;
  }else if(m==202.){
     float line=step(.656,fract(q.x*43.))*step(.596,q.y);
     float needle=1.-smoothstep(.001,.009,abs(q.x-.5-.346*sin(roomTime.x*2.1)));
     colour=vec3(.16,.119,.079)+.371*vec3(line);
     emission=vec3(1.,.635,.259)*(.2+.61*line+needle)*switches.z;
  }
  ${inkAndGlaze}
  if(uniqueMark>=2.&&(m==127.||m==135.)){
     float bands=sin(q.y*638.+sin(q.x*173.)*.373);
     colour=mark.rgb*(.952+.117*grain+.071*bands);
     gloss=.56;
  }
  if(m==46.||m==16.||m==69.){
     gloss=.671;
     colour*=.912+.061*grain+.139*noise(plane*7.71);
  }
  if(m==85.||m==7.||m==42.)emission=colour*1.083;
  if(m==85.||m==7.||m==133.||m==42.)emission*=mod(uniqueMark,2.)<.5?1.:.0;
  if(m==80.)colour=counterGrain(colour,q);
  if(skin>=0){
     vec3 small;
     vec3 dye=grainMap(skin,uv,small);
     if(m==141.||m==217.)dye=vec3(dot(dye,vec3(.379,.49,.131)));
     colour*=mix(vec3(1.),clamp(dye,vec3(.254),vec3(1.958)),tex);
     gloss+=.114*(dye.g-1.);
     n=surfaceBump(n,small.xy*power,uv);
  }
  if(facetInfo.w==2.){
    vec2 edge=min(q,facetInfo.xy-q);
    vec2 weight=clamp(1.-edge/.0044,.0,1.);
    float reach=1.-smoothstep(.004,.021,length(fwidth(q)));
    colour*=1.-.082*reach*max(weight.x,weight.y);
    n=surfaceBump(n,sign(q-facetInfo.xy*.5)*weight*.576*reach,q);
  }
  vec3 sky,lamps;
  indirectLight(point,gn,sky,lamps);
  float north=.5+.5*n.y;
  float dayPart=(.094+.906*day)*(1.-.336*storm);
  float drizzle=stormPulse.w*.477;
  vec3 diffuse=sky*(1.31-.87*switches.y)*dayPart;
  diffuse+=mix(vec3(.033,.043,.059),vec3(.073,.086,.1),north)*dayPart;
  diffuse*=mix(vec3(.69,.81,1.16),vec3(1.,.986,.962),day);
  diffuse+=lamps*(1.269-.37*day)*light;
  diffuse+=vec3(.047,.032,.018)*light;
  if(gn.y>.44 && shoeSite[0].y>-.8)
     diffuse*=footContact(point,shoeSite[0])*footContact(point,shoeSite[1]);
  float shade=direct(vPos);
  float beam=clamp(1.-(1.-shade)/max(.083,.494*(.6+.4*day)*(1.-storm*.76)),.0,1.);
  float window=crossLight(point,L,.018);
  float sunlight=beam*window*day*(1.-storm*.943);
  vec3 sunbeam=mix(vec3(1.201,1.066,.88),vec3(1.461,.742,.287),gold);
  diffuse+=sunbeam*sunlight*max(.0,dot(n,L))*1.328;
  diffuse+=drizzle*(sky+.032)*vec3(.662,.853,1.);
  if(torch.w>.001)diffuse+=max(vec3(.0),lit(vec3(1.))-vec3(.09+day*.856))*.837;
  float nv=clamp(dot(n,-incident),.0,1.);
  float fresnel=pow(1.-nv,4.);
  float rough=clamp(1.-gloss,.023,.941);
  vec3 ray=reflect(incident,n);
  vec3 env=reflection(point,ray,rough,light);
  float lobe=pow(max(.0,dot(ray,L)),min(416.,3.61/(rough*rough)));
  
  vec3 highlight=env+sunlight*sunbeam*lobe*gloss*2.429;
  vec3 spec=min(vec3(1.),metal+vec3(.034*gloss+.391*gloss*fresnel));
  if(m==176.||m==192.)spec*=.084;
  vec3 base=colour*sqrt(max(vec3(.0),diffuse))*(1.-.262*metal);
  base+=.131*soft*pow(1.-nv,2.81)*(.376+day+.556*light);
  vec3 colourOut=base+.724*spec*highlight+emission;
  if(m==182.){
     bool bath=point.x>.0;
     vec2 u=bath?vec2((1.867-point.x)/.894,(point.y-5.208)/.894):vec2((point.z+9.694)/1.283,(point.y-4.514)/1.91);
     vec2 uv=u+.5;
     float edge=bath?length(u):max(abs(u.x),abs(u.y));
     float wear=noise(point.xy*741.+point.zy*327.);
     float dark=smoothstep(.456,.505,edge);
     vec3 tint=vec3(.971,.983,.949)*(.941+.039*wear-.313*dark);
     vec3 view=env*(.49+.122*wear);
     if(silver.x==(bath?2.:1.)){
        vec4 reflected=texture2D(silverScreen,uv);
        vec3 sky=air(turnOut(ray));
        view=mix(sky,reflected.rgb,reflected.a);
     }
     float tarnish=smoothstep(.941,1.,wear)*.198;
     colourOut=tint*view+.031*base+tarnish*sky;
  }
  finish(atmos(colourOut,vPos),1.);
}
`

// Soft occlusion stamps under small movable objects. Keep the canvas
// in metre space, so stains never swim as the camera tilts or slides.
const contactVaryings = `
varying vec2 uvContact;
flat varying float darkness;
`
export const contactVertex =
  streetProjection +
  contactVaryings +
  `
attribute vec4 tint;
void main(){
  uvContact=2.*uv-1.;
  darkness=tint.r/255.;
  streetscape(modelMatrix[3].xyz-eye+mat3(modelMatrix)*position);
}
`
export const contactFragment =
  contactVaryings +
  `
void main(){
  float l=dot(uvContact,uvContact);
  float fall=1.-smoothstep(.047,.916,l);
  finish(vec3(.046,.033,.021),darkness*fall*fall);
}
`
