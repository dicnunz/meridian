import { trackSurface } from './soffit.js'
// Metered in the fitted frame. Avoid normalising a very small UV triangle
// or taking derivatives of absolute positions on the far side of the hoop.
const common = `
varying float jig;
flat varying vec3 grain;
varying vec3 surface;
varying vec2 plate;
flat varying vec4 primer;
flat varying vec2 address;
flat varying vec3 stripe;
`
export const press =
  common +
  `
attribute vec4 spring;
attribute vec4 tint;
attribute vec4 survey;
attribute vec4 livery;
void main(){
   float grade=survey.y;
   float y=position.y+spring.x*grade+spring.y*livery.a;
   grain=vec3(spring.zw,spring.y*(livery.a-grade));
   jig=position.y;
   surface=vec3(position.x,y,position.z);
   plate=uv;
   stripe=livery.rgb;
   primer=tint;
   address=vec2(survey.w,grade);
   project(surface+vec3(survey.x,.0,survey.z));
}
`
export const patina =
  common +
  `
uniform sampler2D railworks;
// Each tile owns a gutter at the mip scale of the current footprint.
vec3 wallTexture(vec2 uv,float right,float fade){
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  float edge=min(.22,.00091+.62*max(length(dx),length(dy)));
  vec2 p=clamp(fract(uv),edge,1.-edge);
  vec3 ink=textureGrad(railworks,vec2(.5*right,.5)+p*.5,dx*.5,dy*.5).rgb;
  return mix(mix(vec3(.622),vec3(.363,.399,.407),right),ink,fade);
}
${trackSurface}
float edges(vec2 q){return max(q.x,q.y);}
float outline(vec2 p,vec2 size){return length(max(abs(p)-size,vec2(0.)));}
float ringPlate(vec3 here,float level,vec2 span,vec2 slope){
   float h=level-here.y;
   if(h<1.62)return 0.;
   vec2 q=here.xz+slope*h;
   vec2 r=abs(q)-span;
   return 1.-smoothstep(-1.,1.41+h*.017,edges(r));
}
float occlusion(vec3 q,vec3 levels){
   float bar=levels.x;
   float hanger=levels.y;
   float base=levels.z;
   float y=q.y-base;
   float a=abs(q.x);
   float b=abs(q.z);
   float aa=.0;
   if(y<101.){
      float border=min(82.-a,204.5-b);
      // Dark contact below the flared shoes. Keep the water line readable.
      float region=outline(vec2(a,b-128.),vec2(43.,47.));
      float edge=outline(vec2(a,b),vec2(65.5,190.));
      aa+=.32*exp(-.106*region-.098*abs(y-88.5));
      aa+=.38*exp(-.133*edge-.168*abs(y-68.));
      aa+=.226*exp(-.28*abs(y-64.))+.196*(1.-smoothstep(1.,17.,q.y));
      aa+=.1*(1.-smoothstep(.0,2.8,abs(border)));
   }
   float underside=min(abs(q.y-985.),min(abs(q.y-bar),abs(q.y-hanger)));
   float joint=max(.0,underside-11.);
   float axial=(1.-smoothstep(32.,53.,a))*(1.-smoothstep(109.,169.,b));
   aa+=.25*exp(-.081*joint)*axial;
   aa+=.146*exp(-abs(q.y-1011.)*.068);
   aa+=.094*(1.-smoothstep(145.,313.,y))*(1.-smoothstep(26.,74.,a));
   return max(.46,1.-aa);
}
void main(){
   if(primer.a>20.){
      finish(atmos(ringDeck(primer.a,plate,primer.rgb),vPos),1.);
      return;
   }
   vec3 raw=cross(dFdx(surface),dFdy(surface));
   vec3 local=raw*inversesqrt(max(1.e-21,dot(raw,raw)));
   float radius=15000.-surface.y;
   vec2 dir=vec2(vPos.x,15000.-eye.y-vPos.y)/max(1.,radius);
   vec3 n=vec3(dot(local.xy,vec2(dir.y,-dir.x)),dot(local.xy,dir),local.z);
   vec3 ray=normalize(vPos);
   if(dot(n,ray)>.0){n=-n;local=-local;}
   float side=abs(local.y);
   float d=length(vPos);
   float m=primer.a;
   vec3 c=primer.rgb;
   float floorMarker=address.y;
   float number=address.x;
   float sheen=.064;
   float gloss=.0;
   vec3 fire=vec3(.0);
   float near=1.-smoothstep(2450.,8891.,d);
   vec2 face=vec2(dot(surface.xz,grain.xy),surface.y-grain.z);
   if(side>.772)face=surface.xz;
   float metal=.12;
   vec3 levels=vec3(329.6+floorMarker*.68,751.9+floorMarker*.27,floorMarker);
   float night=1.-smoothstep(.03,.889,day);
   float fade=1.-smoothstep(.062,.326,max(fwidth(face.x),fwidth(face.y))/34.);
   float exposure=clamp((surface.y-floorMarker)/(1030.-floorMarker),0.,1.);
   if(m==1.||m==2.||m==16.){
      // Folded scales. On the facing legs two shadow lines lead to
      // the service platforms, with small rectangular bolts underneath.
      float skin=m==1.?1.:.0;
      vec2 t=side>.772?surface.xz:vec2(face.x,face.y-floorMarker);
      if(side<.78&&m==1.&&jig<1000.&&abs(grain.y)>.68){
         t.x-=grain.y*sign(surface.z)*(129.-88.*(jig-88.)/881.);
      }
      vec2 q=t/(skin>.5?vec2(14.672,22.878):vec2(19.151,16.824));
      float age=hash(floor(q)+number);
      float seam=max(fwidth(q.x),fwidth(q.y));
      vec2 u=abs(fract(q)-.5);
      float relief=1.-smoothstep(.036,.54,seam);
      c*=1.+relief*(.139*(age-.523)-.286*smoothstep(.478,.501,edges(u)));
      vec2 sub=vec2(t.x,face.y)/vec2(29.382,31.523);
      if(side>.772)sub=surface.xz/26.;
      vec3 cladding=wallTexture(sub,.0,fade);
      c*=clamp(.31+1.13*cladding,.452,1.371);
      if(m==1.) {
          float stain=noise(vec2(.729*t.x,.024*face.y));
          c*=1.+(.179*stain-.086)*(1.-smoothstep(570.,1298.,d));
          float slot=1.-smoothstep(.61,1.338+.00014*d,abs(abs(t.x)-13.28));
          float accent=slot*smoothstep(.65,.824,abs(local.x));
          float inlay=clamp(1.-accent*.47-.111*relief*smoothstep(.247,.44,u.x),.0,1.);
          c*=inlay;
      }
      if(m==16.)c*=.76;
      metal=.239;
   }else if(m==3.||m==13.){
      vec2 q=vec2(face.x,face.y-floorMarker);
      if(m==13.)q=plate;
      vec2 t=q/vec2(25.16,17.86);
      vec3 ink=wallTexture(t,1.,fade);
      float litOffice=smoothstep(.091,.261,ink.r-ink.b+.037);
      float blueGlass=smoothstep(.017,.18,ink.b-ink.r);
      bool ribbon=m==13.;
      vec2 paneNumber=floor(t*vec2(20.,4.));
      float pattern=hash(paneNumber+vec2(0.,number));
      float flicker=.24+.74*hash(floor(t+vec2(number)));
      if(ribbon){
         float pane=1.-smoothstep(.374,.491,abs(fract(plate.x/4.5)-.5));
         float edge=step(.821,fract(.383*plate.y));
         float mask=smoothstep(.44,1.313,plate.y)*pane;
         float on=smoothstep(.142,.79,hash(vec2(floor(plate.x/4.5),number+floor((surface.y-grain.z)*.028))));
         // A second, recessed plane moves behind the mullions.
         float u=plate.x+.782*dot(ray.xz,grain.xy)/max(.184,dot(n,-ray));
         float v=plate.y-.528*ray.y;
         float slats=smoothstep(.547,.972,fract(v*2.081))*(1.-smoothstep(.104,.412,fwidth(v)));
         float blinds=slats*step(.468,hash(vec2(floor(u/4.5),number+.44)));
         float lintel=1.-smoothstep(.026,.131,abs(fract(v/4.47)-.788));
         vec3 room=mix(vec3(1.,.592,.299),vec3(.83,.886,.822),hash(vec2(number+1.)));
         c=mix(c,vec3(.112,.206,.263)*(1.-.326*edge)+.117*ink,mask);
         vec3 tint=mix(vec3(.089,.171,.227),vec3(.39,.463,.518),smoothstep(-.6,.63,-ray.y+.38*n.y));
         c=mix(c,(.43*c+tint*.714)*(1.-.18*blinds)*(1.-.27*edge),mask);
         fire=room*mask*(.141+.814*night)*(.041+.77*on)*(.836+lintel*.429-blinds*.163-edge*.28);
         gloss=.7;
      }else{
         float joint=smoothstep(.938,1.,abs(fract(face.x/27.256)-.5)*2.)*near;
         c=ink*(.939-.571*joint);
         c*=mix(.6,1.,smoothstep(.0,.49,fract((face.y+41.)/17.86)));
         float activeDesk=.06+.92*smoothstep(.33,.81,pattern);
         float workingHours=.164+.712*night;
         vec3 bulb=mix(vec3(.813,.868,1.),vec3(1.,.64,.27),smoothstep(.4,.53,pattern));
         float screen=litOffice*(.73+.27*pattern);
         c*=mix(vec3(1.),vec3(.217,.317,.432),clamp(1.18*screen*(1.-activeDesk),.0,.961));
         c*=1.+(hash(floor(t*vec2(4.,2.))+number)-.5)*.192*near;
         fire=bulb*screen*workingHours*flicker*activeDesk;
         fire+=night*vec3(.031,.092,.127)*blueGlass;
         gloss=.133+.614*blueGlass;
         // Footings follow the soil above and below the water line.
         if(q.y<1.23&&side<.58){
            float masonry=noise(vec2(.32,.124)*q);
            float tide=1.-smoothstep(.0,4.,abs(surface.y-.44));
            float stroke=smoothstep(.963,1.,abs(fract(q.x/9.12)-.5)*2.);
            float damp=smoothstep(.3,1.,noise(vec2(.287,.071)*q));
            c=vec3(.376,.376,.353)*(.63+.4*masonry)*(1.-.42*tide-.213*damp-.35*stroke);
            c+=stripe*(1.-smoothstep(.17,.201,abs(q.y-.811)))*.317;
            fire=vec3(.0);
            gloss=.031+.322*tide;
         }
      }
   }else if(m==4.){
      vec2 t=plate.yx;
      vec2 v=abs(fract(t/vec2(1.36,6.43))-.5);
      float line=1.-smoothstep(.217,.443,v.x);
      float grille=1.-smoothstep(.388,.497,v.y);
      float still=1.-smoothstep(.61,2.239,max(fwidth(t.x),.21*fwidth(t.y)));
      c*=.812+.66*still*(.562-grille*line);
      metal=.48;
   }else if(m==5.||m==6.||m==8.||m==14.||m==17.){
      if(m==6.)c=mix(c,stripe,.841);
      if(m==8.)c*=vec3(.897,.808,.79);
      float bright=1.-smoothstep(.038,.27,min(abs(fract(plate.x)-.5),abs(fract(plate.y)-.5)));
      if(d<537.)c*=.92+.12*noise(plate*.771)+.087*noise(plate*6.004)+bright*.03;
      metal=m==5.?.312:.691;
      sheen=.129;
   }else if(m==7.||m==15.||m==18.){
      float power=.192+1.104*night;
      if(m==15.){
          float phase=fract(.682*clock+.137*number);
          float flash=1.-smoothstep(.017,.104,abs(phase-.21));
          power=.172+(1.087+night*2.812)*flash;
      }
      if(m==18.)c=mix(c,stripe,.544);
      fire=c*power;
      c*=.681;
   }else if(m==9.){
      vec2 p=plate-.5;
      float radius=length(p);
      if(radius>.497)discard;
      float phase=number+jig+.162*surface.z;
      float a=clock*(1.312+.166*sin(phase))+phase;
      float ca=cos(a),sa=sin(a);
      vec2 q=vec2(ca*p.x+sa*p.y,sa*p.x-ca*p.y)+.5;
      vec2 at=vec2(.25,.0)+.25*q;
      vec3 grille=texture2D(railworks,at).rgb;
      float width=max(.011,fwidth(radius)*12.);
      float band=1.-smoothstep(.071,.11+width,abs(fract(radius*12.)-.5));
      float shadow=1.-smoothstep(.327,.441,radius);
      grille*=.361+.639*shadow;
      grille=mix(grille,vec3(.197,.239,.252),.837*band*(1.-smoothstep(.2,.51,width)));
      c=mix(grille,vec3(.218,.248,.256),smoothstep(69.,226.,d));
   }else if(m==10.||m==11.||m==12.){
      vec2 corner=vec2(.25,.25), wh=vec2(.25);
      float gutter=.008;
      if(m==11.){corner=vec2(0.,.375-.125*floor(number/32.));wh=vec2(.25,.125);}
      if(m==12.){
         wh=vec2(1./16.,1./32.);
         corner=vec2(.5,.46875)+wh*vec2(mod(number,8.),-floor(number/8.));
         gutter=.027;
      }
      vec2 uv=corner+wh*mix(vec2(gutter),vec2(1.-gutter),plate);
      vec2 span=wh*(1.-2.*gutter);
      vec2 dx=dFdx(plate)*span,dy=dFdy(plate)*span;
      float lengthUV=max(max(length(dx),length(dy)),.00001);
      float cover=1.-smoothstep(.17,.419,lengthUV/wh.y);
      float factor=min(1.,.084*wh.y/lengthUV);
      vec3 paint=textureGrad(railworks,uv,dx*factor,dy*factor).rgb;
      c=mix(vec3(.116,.214,.23),paint,cover);
      fire=c*(.032+.937*night)*(m==10.?.043:1.);
      gloss=.28;
   }
   float key=day*(1.-.807*storm);
   float mask=1.;
   float ao=1.;
   if(d<6872.){
     ao=occlusion(surface,levels);
     float shade=1.-fromGuideway(vPos);
     vec2 slope=sun.xz/max(.291,sun.y);
     #ifndef ECONOMY
      if(surface.y<986.){
         float a=ringPlate(surface,levels.x,vec2(45.5,121.5),slope);
         float b=ringPlate(surface,levels.y,vec2(40.5,82.),slope);
         float q=ringPlate(surface,991.,vec2(59.,81.),slope);
         shade=max(shade,.61*max(a,max(b,q)));
      }
     #endif
     mask=min(direct(vPos),1.-shade);
     mask=mix(1.,mask,1.-smoothstep(3990.,6840.,d));
   }
   vec3 sky=vec3(.53,.626,.738)*(.97+.469*local.y);
   vec3 earth=vec3(.497,.413,.333)*(.49-.486*local.y);
   float litFace=max(.0,dot(local,sun));
   float rim=pow(1.-clamp(dot(n,-ray),.0,1.),3.92);
   vec3 warm=mix(vec3(.999,.962,.9),vec3(.994,.746,.476),gold);
   vec3 bounce=(sky+earth)*.84;
   vec3 ambient=mix(vec3(.072,.114,.185),bounce,day);
   vec3 environment=ambient*mix(1.,.827,storm);
   vec3 diffuse=c*(environment+warm*(.08+.646*litFace)*key*mask);
   diffuse*=ao*mix(1.,mask,.42*key);
   vec3 reflection=reflect(ray,n);
   float spec=max(.0,dot(sun,reflection));
   float glint=.71*pow(spec,18.)+.824*pow(spec,81.);
   vec3 sheenColor=air(reflection)*(.126+.874*max(.0,reflection.y));
   float coat=clamp(metal+.47*gloss,.0,1.);
   vec3 directSpec=(sheenColor*(.4+rim)+warm*glint*key*mask)*(sheen*coat+.052*storm);
   vec3 colour=diffuse*(1.-storm*.157)+directSpec+fire;
   colour+=max(.0,.101-.063*local.y)*stripe*night*exposure*ao;
   if(night>.001&&d<4197.){
      float ax=abs(surface.x),az=abs(surface.z);
      float footing=surface.y-floorMarker;
      float entry=abs(az-round(az/109.024)*109.024);
      float frame=1.-smoothstep(.0,3.7,abs(ax-81.91));
      float spill=frame*(1.-smoothstep(6.,16.8,entry))*exp(-.128*abs(footing-18.));
      float under=exp(-.119*abs(footing-63.912));
      float glow=exp(-.151*min(abs(surface.y-levels.x+6.),abs(surface.y-levels.y+6.)));
      float shore=1.-smoothstep(74.,144.,az);
      float upper=1.-smoothstep(.0,37.,length(vec3(ax,1156.-surface.y,az-52.9)));
      float red=(1.-smoothstep(.018,.146,abs(fract(.682*clock+.137*number)-.21)));
      vec3 reflections=(stripe*.232+vec3(.168,.102,.05))*under+vec3(.68,.422,.196)*spill;
      reflections+=vec3(.196,.253,.296)*shore*glow;
      reflections+=vec3(1.254,.078,.021)*upper*upper*red;
      colour+=reflections*night*c*ao*(1.-smoothstep(1750.,4178.,d));
   }
   colour+=.29*c*stormPulse.w;
   finish(atmos(colour,vPos),1.);
}
`
