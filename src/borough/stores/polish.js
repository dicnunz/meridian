import { bookplateShader } from './press.js'
import { streetProjection } from '../bitumen.js'
import { engrave } from '../shops/coating.js'
const io = `
centroid varying vec2 st;
centroid varying vec3 point,hint;
flat varying vec4 mark,facetInfo;
flat varying float sequence;
#ifdef PRODUCTS
flat varying vec3 goodsFacing;
varying float aboveShelf;
#endif
uniform vec4 shopSpace,shopAz,shopLamps;
uniform vec3 shopColour;
`
export const shopVertex =
  streetProjection +
  io +
  `
attribute vec4 tint,facet;
attribute vec3 roundNormal;
#ifdef PRODUCTS
attribute vec4 sitProduct,scaleProduct;
#endif

void main(){
   point=position;
   hint=roundNormal;
   sequence=.0;
   #ifdef PRODUCTS
     float a=sitProduct.w;
     mat2 orient=mat2(cos(a),-sin(a),sin(a),cos(a));
     point*=scaleProduct.xyz;
     point.xz=orient*point.xz;
     point+=sitProduct.xyz;
     hint/=scaleProduct.xyz;
     hint.xz=orient*hint.xz;
     sequence=scaleProduct.w;
     goodsFacing=vec3(sin(a),.0,cos(a));
     aboveShelf=position.y*scaleProduct.y;
   #else
     sequence=floor(13.*shopAz.z+7.*shopAz.w);
   #endif
   float c=shopAz.x,s=shopAz.y;
   vec3 local=point;
   local.xz=mat2(c,-s,s,c)*local.xz;
   mark=vec4(tint.rgb*(1./255.),tint.w);
   facetInfo=facet*vec4(.0009765625,.0009765625,.000244140625,1.);
   st=uv;
   vec3 delta=(modelMatrix[3].xyz-eye)+local;
   streetscape(delta);
}`
const finishings = `
uniform sampler2D oak_wood_planks;
// Rotate only the grain inside each board. The joints remain straight
// and continue into the deep returns of the doorway.

vec3 sampleDye(float sequence){
  float i=mod(floor(sequence),12.);
  if(i<1.)return vec3(.784,.341,.211);
  if(i<2.)return vec3(.189,.483,.482);
  if(i<3.)return vec3(.846,.619,.267);
  if(i<4.)return vec3(.271,.366,.487);
  if(i<5.)return vec3(.943,.852,.678);
  if(i<6.)return vec3(.462,.549,.394);
  if(i<7.)return vec3(.621,.263,.252);
  if(i<8.)return vec3(.266,.212,.193);
  if(i<9.)return vec3(.713,.448,.278);
  if(i<10.)return vec3(.239,.317,.303);
  if(i<11.)return vec3(.619,.374,.448);
  return vec3(.164,.162,.152);
}
vec3 parquet(vec3 c,vec2 p,inout float gleam,inout vec3 normal){
    vec2 q=p*vec2(4.669, .5439);
    q.y+=.493*mod(floor(q.x),3.);
    vec2 a=floor(q);
    float variation=hash(a);
    vec2 u=fract(q);
    vec2 e=min(1.-u,u)*vec2(.214,1.838);
    float seam=min(e.x,e.y);
    float gap=smoothstep(.0005,.002+.43*fwidth(seam),seam);
    vec2 wood=p.yx*vec2(.369,.406)+vec2(.781,.182)*variation;
    vec2 fd=dFdx(p.yx)*vec2(.369,.406),gd=dFdy(p.yx)*vec2(.369,.406);
    vec3 grain=textureGrad(oak_wood_planks,wood,fd,gd).rgb;
    vec2 edge=sign(.5-u)*(1.-smoothstep(vec2(.001),vec2(.007),e));
    normal.xz+=edge*.039;
    gleam=.138+.136*grain.r;
    float roll=1.-.12*exp(-170.*seam);
    return c*mix(vec3(.627,.689,.708),grain*vec3(1.718,2.174,2.722),.844)*roll*(.59+.41*gap)*(.853+.271*variation);
}
vec3 tessera(vec3 base,vec2 p,inout float gleam){
   vec2 q=mat2(.707,.707,-.707,.707)*p*3.916;
   vec2 u=fract(q)-.5;
   vec2 n=floor(q);
   float r=hash(n);
   vec2 t=.5-abs(u);
   float line=min(t.x,t.y);
   float size=min(.5,.415*fwidth(line));
   float joint=1.-smoothstep(.004,.014+size,line);
   float corner=1.-smoothstep(.122,.133+size,t.x+t.y);
   float dark=mod(n.x+n.y,2.);
   float lo=.917+.129*r;
   vec3 stone=mix(base,base*.775+.061,dark);
   stone=mix(stone,.159*base+.396*shopColour,corner);
   stone*=mix(1.,.523,joint);
   gleam=.209-.111*joint;
   return stone*lo;
}
vec3 marble(vec3 stone,vec2 p){
    float vein=noise(p*.713);
    float b=noise(2.194*p+vein*1.17)+.442*noise(6.472*p+vein*2.366);
    float seam=abs(b-.66);
    float trace=(1.-smoothstep(.008,.029+fwidth(seam)*.412,seam))*(.651+.611*vein);
    float fine=noise(23.371*p+b);
    return stone*(.91+.16*b+.083*(fine-.5)-.149*trace-.052*exp(-seam*21.));
}
vec3 counterGrain(vec3 wood,vec2 s){
    if(facetInfo.x<facetInfo.y)s=s.yx;
    vec2 offset=vec2(dot(point.xz,vec2(.172,.613)),point.y*.513);
    vec2 grain=s*vec2(1.111,17.14)+offset;
    float d=noise(grain*.196);
    grain.y+=d*1.781;
    float v=noise(grain)+.429*noise(grain*3.971)+.24*noise(grain*11.26);
    return wood*(.729+.308*v+.067*d);
}
vec3 woven(vec3 thread,vec2 q,float layer){
    vec2 freq=q*vec2(1017.783,1143.218);
    float close=1.-smoothstep(.62,2.726,max(fwidth(freq.x),fwidth(freq.y)));
    float weft=(cos(freq.x)*.091+sin(freq.y)*.088)*close;
    float pattern=sin(q.x*12.47)*sin(q.y*15.15);
    float wool=noise(q*49.68);
    float noiseG=noise(q*191.63);
    float fibre=1.-smoothstep(.004,.014,max(fwidth(q.x),fwidth(q.y)));
    return thread*(.893+.217*wool+fibre*(.132*(noiseG-.5)+weft)+.084*layer*pattern);
}
// Framed scenic print. Independent inks for the ground, the soft
// horizon, three hills, coloured sun and the cypress silhouettes.
vec3 landscape(vec2 p){
   float seed=hash(vec2(shopAz.z,shopAz.w*1.47));
   vec3 blue=mix(vec3(.211,.282,.333),vec3(.262,.493,.620),seed);
   vec3 red=vec3(.835,.376,.194),ivory=vec3(.924,.803,.567);
   vec3 sky=mix(blue,ivory,clamp(.067+p.y*1.281,.0,1.));
   float sunP=length((p-vec2(.244+seed*.529,.34))*vec2(1.42,1.));
   vec3 ink=mix(red,ivory,step(.617,seed));
   vec3 colour=mix(ink,sky,smoothstep(.145,.15,sunP));
   for(int j=0;j<4;j++){
      float i=float(j),x=seed*13.334+i*71.;
      float lump=noise(vec2(x+p.x*(3.71+i*.39),i+.67));
      float rough=noise(vec2(x*6.057+p.x*18.387,i+.813));
      float wave=.641+.117*i-lump*.237-.044*rough;
      vec3 hill=mix(red,blue,.338+.477*seed+.144*i)*(.981-.181*i);
      colour=mix(colour,hill,smoothstep(wave-.008,wave+.006,p.y));
   }
   for(int j=0;j<3;j++){
     float i=float(j),x=fract(.137*i+.909+seed*.78);
     vec2 q=vec2(p.x-x,p.y-.873+.023*i);
     float k=clamp(.91+.273*seed-.063*i,.0,1.);
     float trunk=(1.-smoothstep(.001,.006,abs(q.x)))*step(-.197,q.y)*step(q.y,.047);
     float tree=length((q+vec2(.0,.209))*vec2(41.-i*1.81,6.113))/k;
     float dark=1.-smoothstep(.796,.937,tree-.139*noise(q*142.48));
     colour=mix(colour,vec3(.142,.138,.092),max(trunk,dark));
   }
   return colour*(.877+.147*noise(p*326.13));
}
`
const roomLighting = `
uniform highp sampler3D shopLight;
uniform vec4 shopFront[8];
vec3 toWorld(vec3 a){
   return vec3(a.x*shopAz.x+a.z*shopAz.y,a.y,a.z*shopAz.x-a.x*shopAz.y);
}
vec3 toRoom(vec3 a){
   return vec3(a.x*shopAz.x-a.z*shopAz.y,a.y,a.z*shopAz.x+a.x*shopAz.y);
}
vec3 samplePoint(vec3 p){
   return vec3(p.x/shopSpace.x+.5,p.y/shopSpace.y,-p.z/shopSpace.z);
}
float filteredGlow(float e,float width){
  float high=clamp(.5+.5*e/width,.0,1.);
  return high*high*(3.-2.*high);
}
float passage(vec2 u,vec4 f,float size,float pane){
    vec2 q=vec2(f.y-abs(u.x-f.x),min(f.w-u.y,u.y-f.z));
    float body=filteredGlow(min(q.x,q.y),size);
    float width=abs((f.w-.458)-u.y)-.029;
    float bar=filteredGlow(width,size);
    if(f.y>1.24)bar*=filteredGlow(abs(u.x-f.x)-.039,size);
    return body*mix(.964,bar*.918,pane);
}
float skylight(vec3 n,vec3 heading){
   if(heading.z<.031||day<.161)return .0;
   float span=-point.z/heading.z;
   vec2 pavement=point.xy+span*heading.xy;
   if(pavement.y>shopSpace.y||abs(pavement.x)>shopSpace.x)return .0;
   float size=.014+.0094*span;
   float iris=passage(pavement,shopFront[0],size,.0);
   for(int i=1;i<8;i++){
      vec4 f=shopFront[i];
      if(f.y<.0001)break;
      iris=max(iris,passage(pavement,f,size,1.));
   }
   // Reproject the intersection outside the reveal so the actual
   // neighbour or canopy, not a cached solid wall, casts the shadow.
   vec3 border=vPos+sun*span+toWorld(vec3(.0,.0,.316));
   float shade=clamp((direct(border)-.506)*2.024,.0,1.);
   return iris*shade*smoothstep(.03,.213,heading.z);
}
float sparkle(vec3 n,vec3 toEye,vec3 L,float spread){
   vec3 h=normalize(L+toEye);
   return pow(max(.0,dot(n,h)),spread);
}
vec3 shopColourAt(vec3 dye,vec3 n,float gloss,vec3 metal,vec3 emission,float ao){
   vec3 view=normalize(toRoom(-vPos));
   vec3 dir=toRoom(sun);
   float s=max(.0,dot(n,dir));
   float height=shopSpace.y;
   vec4 energy=texture(shopLight,samplePoint(point+n*.084));
   vec4 field=texture(shopLight,samplePoint(point+n*.197));
   float contact=min(.966,.604*energy.r+.299*field.r);
   float top=.213+.787*mix(energy.g,field.g,.469);
   float sky=mix(energy.b,field.b,.663);
   float facing=max(.0,n.z);
   float diffuse=.38+.386*max(.0,n.y)-.101*max(.0,-n.y);
   float bounce=.197+.064*n.y+.057*point.y/height;
   float ambient=bounce*(.807+.214*day);
   vec3 fill=vec3(1.072,.991,.924)*ambient;
   vec3 cool=lit(vec3(.913,.973,1.052));
   vec3 warm=vec3(1.096,.922,.724);
   vec3 ceiling=vec3(.0);
   float glint=.0;
   vec2 extent=shopSpace.xz*vec2(.879,.944);
   vec2 m=shopLamps.xy;
   vec2 at=(point.xz-vec2(.0,-.489*shopSpace.z))*m/extent+.5*m;
   vec2 k=clamp(floor(at),vec2(.0),m-1.);
   vec2 delta=(k+.5-at)*extent/m;
   vec3 lamp=vec3(delta.x,shopLamps.z-point.y,delta.y);
   float sq=max(.001,dot(lamp,lamp)),r=inversesqrt(sq);
   vec3 toBulb=lamp*r;
   float facingLamp=max(.0,dot(n,toBulb));
   float upward=smoothstep(-.492,.618,toBulb.y);
   float lampPower=(.336+.664*upward)*(.946+.114*shopLamps.w);
   float reach=1./(.91+.361*sq);
   vec3 amber=warm*top*(.236+.883*facingLamp)*reach*lampPower;
   float trim=step(.07,gloss);
   if(gloss>.044){
     glint=sparkle(n,view,toBulb,13.+147.*gloss)*reach*lampPower*top*1.361;
     vec3 R=reflect(-view,n);
     float edge=pow(clamp(1.-dot(view,n),.0,1.),4.);
     if(R.y>.02){
        vec2 hit=point.xz+R.xz*((shopLamps.z-point.y)/R.y);
        vec2 q=(hit-vec2(.0,-.489*shopSpace.z))*m/extent+.5*m;
        vec2 lampDist=(fract(q)-.5)*extent/m;
        float highlight=exp(-dot(lampDist,lampDist)*7.172);
        float outside=step(.0,min(q.x,q.y))*step(q.x,m.x)*step(q.y,m.y);
        glint+=outside*highlight*top*(.13+.413*edge);
     }
     if(R.z>.015) {
        float t=-point.z/R.z;
        vec2 pos=point.xy+R.xy*t;
        vec2 spanEdge=vec2(.5*shopSpace.x-abs(pos.x),min(pos.y-.196,shopSpace.y-.64-pos.y));
        float image=filteredGlow(min(spanEdge.x,spanEdge.y),.28+.054*t);
        float pier=smoothstep(.122,.412,abs(sin((pos.x-shopSpace.w)*.906)));
        ceiling+=cool*image*(.44+.56*pier)*(.222+.866*edge)*(.389+.611*sky);
     }
   }
   float directSun=skylight(n,dir);
   vec3 light=fill+amber+warm*top*diffuse*.393;
   light+=cool*(.053+.791*sky*(.343+.52*facing+.138*n.y));
   light*=ao*(1.-.837*contact);
   #ifdef PRODUCTS
      // The bright return from the continuous front strip is very
      // local. Give dark enamel its edge in the aperture of the case.
      float atEdge=max(.0,dot(n,goodsFacing));
      float high=smoothstep(.0,.016,aboveShelf);
      float shelfLux=.171+.187*atEdge+.081*max(.0,n.y);
      float cabinet=1.-smoothstep(.34,1.271,min(.5*shopSpace.x-abs(point.x),point.z+shopSpace.z));
      vec3 rail=normalize(goodsFacing*.592+vec3(.0,.714,.0));
      float fromRail=max(.0,dot(n,rail));
      vec3 returnRay=normalize(rail+view);
      float band=pow(max(.0,dot(n,returnRay)),42.);
      light+=vec3(1.063,.976,.857)*mix(.094+.042*atEdge,shelfLux*(.31+.81*fromRail),cabinet);
      glint+=mix(.232,.458,cabinet)*band;
      ceiling+=vec3(.831,.915,.97)*(.066+cabinet*.072)*(.274+.728*atEdge);
      float rim=pow(clamp(1.-dot(n,view),.0,1.),3.);
      emission+=vec3(.78,.873,.937)*(.018+.082*rim)*gloss;
      light*=.726+.274*high;
   #endif
   light+=warm*(.112+.144*facingLamp)*max(.0,energy.g-field.g);
   vec3 sunBeam=lit(vec3(1.063,.991,.846))*directSun*(1.-.914*storm);
   light+=sunBeam*s*1.127;
   float shine=gloss>.047?sparkle(n,view,dir,116.+gloss*136.):.0;
   vec3 reflected=gloss*metal*(ceiling+warm*glint+sunBeam*shine);
   float torchBoost=.0;
   if(torch.w>.01){
     vec3 v=vPos-torch.xyz;
     torchBoost=torch.w*smoothstep(.818,1.,dot(normalize(v),torchRay))/(.932+.063*dot(v,v));
   }
   return max(vec3(.002),dye*(light+torchBoost)+reflected+emission);
}
`
export const shopFragment =
  io +
  engrave +
  bookplateShader +
  finishings +
  roomLighting +
  `
void main(){
  float m=mark.w;
  vec3 n=abs(hint.x)+abs(hint.y)+abs(hint.z)>.013?hint:cross(dFdx(point),dFdy(point));
  n=normalize(n);
  if(dot(toWorld(n),vPos)>.0)n=-n;
  vec3 colour=mark.rgb;
  float gloss=.037;
  float ao=1.;
  vec3 emission=vec3(.0),metal=vec3(1.);
  vec2 q=st;
  float grain=noise(q*134.18+point.y*.357)-.5;
  float d=length(vPos);
  float close=1.-smoothstep(6.,22.,d);
  if(facetInfo.w==2.){
     vec2 u=min(st,facetInfo.xy-st);
     float edge=max(.0,min(u.x,u.y));
     float radius=min(.007,min(facetInfo.x,facetInfo.y)*.083);
     float line=1.-smoothstep(.0001,radius+.00011,edge);
     colour*=1.+close*(.139*line-.056*exp(-111.*edge));
     vec2 toward=u.x<u.y?vec2(1.,0.):vec2(0.,1.);
     vec2 e=sign(st-.5*facetInfo.xy)*toward;
     vec3 tangent=normalize(dFdx(point)+vec3(1.e-8));
     vec3 side=normalize(dFdy(point)+vec3(1.e-8));
     vec3 fillet=tangent*dot(e,normalize(dFdx(st)+vec2(1.e-8)))+side*dot(e,normalize(dFdy(st)+vec2(1.e-8)));
     n=normalize(n+.305*close*line*fillet);
  }
  vec2 plane=point.xz+point.y*vec2(.161,1.317);
  if(m==122.) {
     colour=printFace(mark.rgb,q,sequence,gloss,emission);
  }else if(m>=123.&&m<=137.){
     vec3 pigment=sampleDye(sequence);
     float speckle=noise(plane*113.312);
     float dirt=noise(plane*51.526);
     if(m==123.||m==124.||m==126.||m==127.||m==131.||m==134.)colour*=pigment;
     if(m==123.){gloss=.565;colour*=.961+.084*speckle;}
     if(m==124.){gloss=.138;colour*=.884+.187*speckle+.11*grain;}
     if(m==125.){gloss=.753;metal=vec3(.862,.883,.937);}
     if(m==126.){gloss=.376;colour*=.871+.221*dirt;metal=pigment*1.243;}
     if(m==127.||m==135.){
        gloss=.536+.049*grain;
        float base=.987+.073*sin(153.*q.y)+.147*grain+.118*(dirt-.5);
        float bands=smoothstep(.524,.583,sin(q.y*53.848+1.4));
        colour*=base;
        colour=mix(colour,colour*vec3(.663,.77,.812),bands*.435);
     }
     if(m==128.||m==129.) {
        float bake=noise(plane*9.286+sin(sequence));
        colour*=.759+.233*bake+.166*dirt+.227*grain;
        float cut=noise(plane*133.813+bake);
        colour*=1.-.32*(1.-smoothstep(.091,.23,cut));
        if(m==128.)colour+=vec3(.18,.151,.118)*smoothstep(.643,.873,speckle);
        gloss=m==129.?.174:.056;
     }
     if(m==130.) {
        float code=mod(floor(sequence),5.);
        vec3 dye=code<1.?vec3(1.,.413,.236):code<2.?vec3(.882,.205,.153):code<3.?vec3(.974,.712,.214):code<4.?vec3(.978,.876,.718):vec3(.953,.527,.614);
        colour*=dye;
        emission=.173*colour;
        gloss=.093;
     }
     if(m==131.)colour=woven(colour,q,.0);
     if(m==132.) {colour*=.71+.541*dirt;gloss=.143;emission=.121*colour;}
     if(m==133.){
        float n=mod(sequence,9.);
        vec3 silk=mix(vec3(1.),pigment*1.117,.269);
        colour*=silk;
        gloss=.274;
        emission=colour*(n<1.?.035:.31+.067*sin(sequence));
     }
     if(m==134.){colour*=.816+.256*speckle+.192*grain;}
     if(m==136.){gloss=.317;metal=vec3(.815,.896,.957);}
     if(m==137.){
        vec2 uv=q-.5;
        float r=length(uv);
        colour=mix(vec3(.116,.284,.287),vec3(.258,.124,.256),smoothstep(.1,.5,r));
        colour*=.273+.51*smoothstep(.117,.329,r);
        float spot=pow(max(.0,1.-length((uv+vec2(.13,.17))*vec2(3.,9.))),2.);
        float ring=exp(-61.*abs(r-.326));
        emission=vec3(.613,.874,.981)*(.096*ring+.63*spot);
        gloss=.766;
     }
  }else if(m==77.)colour=parquet(colour,point.xz,gloss,n);
  else if(m==84.)colour=tessera(colour,point.xz,gloss);
  else if(m==83.||m==10.||m==16.){
     colour=marble(colour,plane);
     if(m==83.){
         vec2 j=abs(fract(point.xz*1.334+.5)-.5);
         float v=min(j.x,j.y);
         colour*=.56+.44*smoothstep(.001,.004+.43*fwidth(v),v);
     }
     gloss=m==16.?.342:.277;
  }else if(m==76.||m==4.){
     float speckle=noise(plane*1.687);
     colour*=.981+.071*grain+.102*(speckle-.419);
  }else if(m==78.||m==92.||m==111.){
     float t=st.x*(m==78.?21.21:29.136);
     float edge=min(fract(t),1.-fract(t));
     float relief=1.-smoothstep(.01,.112+min(.173,fwidth(t))*.376,edge);
     float flute=.062*sin(6.283*t)-.161*relief;
     if(m==92.){
        float motif=abs(sin(t)*sin(6.283*st.y*5.6));
        flute+=smoothstep(.577,.662,motif)*.143;
     }
     colour*=1.+flute*(1.-smoothstep(.18,.82,fwidth(t)));
     gloss=.098;
  }else if(m==2.||m==3.||m==39.||m==79.){
     float tarnish=noise(plane*17.76);
     colour*=.921+.041*grain+.085*tarnish;
     metal=vec3(1.,.815,.47);
     gloss=.559+.144*tarnish;
  }else if(m==1.||m==15.||m==18.||m==40.){
     gloss=m==18.?.558:m==1.?.252:m==40.?.084:.165;
     colour*=.988+.067*grain;
  }else if(m==80.||m==13.||m==81.){
     colour=counterGrain(colour,q);
     gloss=m==13.?.183:.12;
  }else if(m==85.||m==7.||m==42.){
     emission=colour*vec3(1.497,1.209,.871)*(1.+.144*shopLamps.w);
     gloss=.163;
  }else if(m==82.||m==88.||m==91.||m==105.||m==106.||m==36.){
     colour=woven(colour,q,m==91.?1.:.0);
     if(m==91.)ao=.868;
     if(m==105.)emission=colour*lit(vec3(.319,.368,.404));
  }else if(m>=93.&&m<=100.){
     float code=shopAz.w;
     float stamp=m==93.?shopAz.z:m==94.?980.+code:m==95.?956.+code:m==97.?968.+code:m==98.?941.:m==99.?992.:996.;
     float ink=m==96.?squareMark(944.+code,1.,st):autograph(stamp,st);
     vec3 field=shopColour,pen=brightInk(shopColour);
     if(m==96.||m==97.){field=vec3(.839,.754,.569);pen=vec3(.196,.166,.093);}
     if(m==99.) {field=vec3(.094,.131,.104);pen=vec3(.861,.922,.671);}
     colour=mix(field,pen,ink);
     emission=colour*(.077+(m==99.?.321:.082)*ink);
     gloss=.071+.187*ink;
  }else if(m==86.)colour=landscape(st);
  else if(m==46.||m==69.){gloss=.659;metal=vec3(.813,.887,.944);}
  colour*=1.+.038*grain*close;
  vec3 light=shopColourAt(colour,normalize(n),gloss,metal,emission,ao);
  finish(atmos(light,vPos),1.);
}`
export const shopWindow =
  io +
  `
void main(){
  vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
  vec3 ray=normalize(vPos);
  vec3 reflection=reflect(ray,n);
  float rim=pow(1.-clamp(abs(dot(n,ray)),.0,1.),3.);
  float soft=noise(st*vec2(313.87,17.12));
  vec2 p=min(st,1.-st);
  float edge=exp(-33.*min(p.x,p.y));
  vec3 ghost=reflect(ray,n);
  vec3 interior=vec3(.782,.638,.441)*(.373+.219*soft);
  float haze=clamp(.077+.301*rim+.146*edge,.0,.781);
  finish(atmos(interior,vPos),haze);
}`
