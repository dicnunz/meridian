// A solid wall shadows the room. The mullions, reveal and glazing each
// have a different depth. Keep their metre measurements independent of
// the LOD and of the viewer's distance along the curved inner surface.
import { clearCoat } from '../chrome.js'
import { finishes } from '../finishes.js'
import { rooms } from '../borough/roomCards.js'
import { opposite } from './opposite.js'
import { tenancy } from '../valley/rental.js'

const link = `
varying vec2 courses;
flat varying vec4 wash;
flat varying vec4 site;
flat varying vec2 edgeVector;
`
export const frontVertex =
  link +
  `
attribute vec4 mortar,parcel;
attribute vec2 bearings;
void main(){
  courses=uv;
  wash=vec4(mortar.rgb/255.,mortar.a);
  site=vec4(parcel.xy,parcel.zw/4096.);
  edgeVector=bearings;
  project(position);
}
`

export const frontGlass =
  link +
  clearCoat +
  finishes +
  rooms +
  tenancy +
  `
vec2 registration(float v){
   return vec2(mod(v,239.),floor(v/239.));
}
float joineryBand(float k,float w,float aa){
   return 1.-smoothstep(w-aa,w+aa,abs(k));
}
float arcEdge(vec2 p,vec2 e,float arch){
   float bend=arch*min(.384*e.x,.236*p.x*p.x/e.x);
   return min(e.y+p.y,e.y-p.y-bend);
}
float opening(vec2 p,vec2 e,float arch){
   return min(e.x-abs(p.x),arcEdge(p,e,arch));
}
vec3 elevationStone(vec3 base,vec2 q,vec2 id,float close,float d,float width,float m,float style){
   if(close<.007)return base;
   vec2 positionOnWall=q+id*.078;
   float vein=noise(positionOnWall*vec2(1.91,11.13))-.5;
   float run=noise(positionOnWall*vec2(6.218,.435))-.5;
   float scale=m==2.?1.2:1.;
   vec2 cell=vec2(q.x/1.19,q.y*1.917)/scale;
   float brick=float(m==4.||m==7.||(m==1.&&style<.317));
   if(brick>.5)cell=vec2(q.x*3.711,q.y*11.534);
   if(brick>.5||m==3.)cell.x+=.5*mod(floor(cell.y),2.);
   vec2 joint=.5-abs(fract(cell)-.5);
   vec2 aa=min(vec2(.49),vec2(.479)*fwidth(cell));
   vec2 grout=1.-smoothstep(vec2(.013)-aa,vec2(.031)+aa,joint);
   float fine=1.-smoothstep(.24,.61,max(aa.x,aa.y));
   float line=clamp(grout.y+grout.x,.0,1.)*fine;
   float slab=hash(floor(cell)+id);
   vec3 wall=base;
   if(m==8.){
      float plank=fract(q.y*6.417);
      wall*=.907+.156*plank-.225*smoothstep(.879,.992,plank);
   }else if(m==2.){
      wall*=.836+.137*slab*width+.147*fract(q.y*.82);
      wall*=1.-line*.71;
   }else{
      wall*=1.+(.19+brick*.17)*(slab-.5)*fine+.178*vein+.105*run;
      wall=mix(wall,vec3(.526,.479,.418),.374*line*brick);
      wall*=1.-line*(.326-.211*brick);
   }
#ifndef ECONOMY
   float material=brick>.5?60.:m==8.?51.:m==2.?65.:58.;
   vec3 grain=surface(wall,positionOnWall,material);
   wall=mix(wall,grain,brick>.5?.711:.495);
   float fines=noise(positionOnWall*45.84)-.53;
   wall*=1.+.146*fines*(1.-smoothstep(8.,43.,d));
#endif
   return mix(base,wall*(.969-.128*storm),close);
}
${opposite}
vec3 reflectionDome(vec3 I,vec3 N,vec3 side,vec3 up,vec2 uv,float d,float salt,float r,float dim,vec3 tint){
   vec2 warp=vec2(salt-.5,r-.5)*.012;
   warp+=.014*(uv-.5)*sin(uv.y*3.168+2.633*r);
   vec3 face=normalize(N+side*warp.x+up*warp.y);
   vec3 ray=reflect(I,face);
   float sky=smoothstep(-.19,.47,ray.y);
   vec3 image=mix(vec3(.112,.143,.149),vec3(.623,.713,.776),sky);
   image*=mix(vec3(.171,.233,.326),vec3(.988,1.,.938),day);
   image*=1.-.32*storm;
   if(d<526.){
      // The same incident sky colours as the rolling vehicles. Glazing
      // above neighbouring roof level sees more sky toward the horizon.
      vec3 glass=lightProbe(ray,1.732+.757*r);
      float weight=1.-smoothstep(279.,526.,d);
      image=mix(image,glass,weight*.787);
   }
   float sunBeam=max(.0,dot(ray,sun));
   image+=vec3(1.238,1.146,.92)*day*(1.-storm)*dim*(.349*pow(sunBeam,21.)+1.713*pow(sunBeam,319.+461.*r));
   image=oppositeSide(ray,d,image);
   return image*tint;
}
vec3 windowLight(vec2 uv,vec2 slope,vec2 floorId,vec2 landlord,float d,float facing,float r,float office,float shop,float dim,vec3 reflection){
   float seed=hash(floorId+7.172);
   float turn=hash(floorId+78.889);
   vec2 family=landlord+floor((floorId-landlord)*vec2(.376,.999)+.21);
   float group=hash(family+41.521);
   float evening=1.-smoothstep(.03,.791,day);
   float work=mix(.711,.407,office);
   float awake=smoothstep(work-.247,work-.156,.368*seed+.632*group);
   awake=mix(awake,.868+.11*turn,shop);
   float lamps=evening*awake*(1.-office*.213)+day*(.053+.237*shop+.079*office)*max(awake,.318);
   vec3 glow=mix(vec3(.718,.827,.966),vec3(1.129,.719,.337),smoothstep(.115,.538,r-.244*office));
   vec3 room=vec3(.093,.113,.121)*(.62+.536*group+.317*turn);
   vec3 send=glow*(.337+.42*turn);
#ifdef ECONOMY
   const float range=88.;
#else
   const float range=212.;
#endif
   if(d<range&&facing>.065){
      // Adjacent flats never share a plan, even if the lighting and
      // the colours of a row have been chosen by the same tenant.
      vec2 h=round(floorId-landlord);
      vec2 lane=mod(h,2.);
      float bank=4.*(lane.x+2.*lane.y);
      float place=bank+floor(hash(floorId+27.843)*4.);
      float rotate=floor(hash(landlord+96.271)*16.);
      if(office>.5)place=16.+mod(bank*.5+mod(place,2.)+rotate,8.);
      else place=mod(place+rotate,16.);
      if(shop>.5)place=24.+place;
      float running=max(awake,day*mix(.61,.84,office));
      vec3 image=cutaway(uv,slope,place,turn,seed,r,group,d,facing,shop,running,0.);
      image=dressing(image,uv,slope,floorId,landlord,office,shop,group,turn,d,log2(max(1.,d*.048/facing)));
      float focus=(1.-smoothstep(range*.587,range,d))*smoothstep(.065,.19,facing);
      room=mix(room,image*(.57+.24*shop+.126*office),focus);
      send=mix(send,image*glow*(1.342+.312*turn),focus);
   }
   vec3 inside=lit(room)*(.708+.292*dim)+send*lamps;
   float fresnel=pow(1.-facing,4.);
   float mirror=clamp(.296+.279*office+.476*fresnel-.123*shop-.143*lamps+.14*seed,.082,.967);
   return mix(inside,reflection,mirror);
}

vec3 curtainWall(vec2 q,vec3 n,vec3 side,vec3 up,float d,float sunlight){
   vec3 I=vPos/max(.001,d);
   float frontDoor=wash.w>=32.?mod(wash.w,8.):-1.;
   float m=wash.w>=32.?floor(wash.w/8.):wash.w>15.?3.:wash.w;
   vec2 scale=site.zw;
   vec2 cell=fract(q),p=(cell-.5)*scale;
   vec2 unit=floor(q);
   vec2 block=registration(site.x);
   vec2 id=registration(site.y)+block.yx*vec2(.877,.587)+edgeVector*17.373;
   vec2 paneCode=unit+id;
   float r=hash(paneCode);
   float salt=hash(paneCode+17.191);
   float style=hash(block+.129);
   float pigment=hash(block+4.783);
   float era=hash(block+9.571);
   float fitted=float(m>3.);
   float shop=float(m==6.);
   float seal=float(m==2.);
   float office=float(m==2.||m==7.||(m==1.&&era>.613)||(m==3.&&era<.287));
   float early=float((m==1.&&style<.317)||(m==3.&&style<.664)||m==4.);
   float arch=early*float(pigment>.612);
   vec2 inset=m==1.?mix(vec2(.097,.144),vec2(.216,.187),early):
              m==2.?mix(vec2(.022,.092),vec2(.046,.118),style):
              m==3.?mix(vec2(.116,.158),vec2(.196,.211),early):
              m==4.?vec2(.201,.202):m==5.?vec2(.116,.168):m==6.?vec2(.034,.071):
              m==7.?vec2(.099,.261):m==8.?vec2(.252,.189):vec2(.128,.141);
   vec2 e=scale*(.5-inset);
   float door=float(wash.w>15.&&wash.w<32.&&unit.x==wash.w-16.);
   float adjustment=door*(inset.y*scale.y-.076)*.5;
   e.y+=adjustment;
   p.y+=adjustment;
   float facing=clamp(abs(dot(n,I)),.001,1.);
   vec2 view=vec2(dot(I,side),dot(I,up))/max(.087,facing);
   vec2 pixel=fwidth(q)*scale;
   float wide=max(pixel.x,pixel.y);
   float aa=clamp(.539*wide,.001,.34);
   float close=1.-smoothstep(76.,177.,d);
   float clear=1.-smoothstep(.349,1.184,wide);
   float sunSide=dot(n,sun);
   float dim=clamp((sunlight-.513)*2.051,.0,1.)*smoothstep(.0,.13,sunSide);
   vec2 incident=vec2(dot(sun,side),dot(sun,up))/max(.068,sunSide);
   float reveal=(.173+.082*early-.129*seal-.091*shop)*mix(.784,1.,clear);
   vec2 plane=p+view*reveal;
   float edge=opening(p,e,arch);
   float contact=opening(plane,e,arch);
   float inside=smoothstep(-aa,aa,edge);
   float glazed=smoothstep(-aa,aa,min(edge,contact));
   vec3 base=wash.xyz;
   if(m==1.&&early>.5)base=mix(base,mix(vec3(.485,.227,.144),vec3(.704,.363,.203),pigment),.771);
   if(m==3.)base=mix(base,mix(vec3(.629,.543,.431),vec3(.867,.815,.708),pigment),.584);
   if(m==2.)base=mix(base,mix(vec3(.091,.137,.146),vec3(.523,.581,.602),pigment),.714);
   float stripe=mod(unit.x,2.+mod(site.x,3.));
   float joint=step(stripe,.086)*step(.477,era);
   base*=1.-.135*joint*(1.-fitted);
   vec3 stone=elevationStone(base,q*scale,id,close,d,clear,m,style);
   float warmth=mix(.837,.991,style);
   float lintel=joineryBand(edge+.084,.083,aa)*smoothstep(.0,.273,e.y-p.y+.391);
   vec3 trim=mix(stone,vec3(.836,.795,.714)*warmth,.77*early+.14*(1.-seal));
   stone=mix(stone,trim,lintel);
   // Mortar reveals and water staining beneath the masonry band.
   if(unit.y==.0&&unit.x==frontDoor){
      float jamb=1.-smoothstep(.59-aa,.713+aa,abs(p.x));
      float stepY=p.y+e.y+inset.y*scale.y;
      float doorPanel=smoothstep(.0,.055+aa,stepY)*(1.-smoothstep(2.24-aa,2.37+aa,stepY));
      return lit(mix(stone,vec3(.109,.118,.114),jamb*doorPanel))*sunlight;
   }
   float flashing=joineryBand(edge+.181,.017,aa)*clear;
   float crown=max(.0,joineryBand(p.y-e.y-.123,.034,aa)-step(e.x+.276,abs(p.x)));
   stone*=1.+early*(crown*.41-.263*flashing-.107*exp(-abs(edge+.195)*17.))*clear;
   float grain=.5;
   if(close>.0)grain=noise(vec2(q.x*37.41,q.y*2.117)+id);
   float soil=max(.0,.631-grain)*(.47+storm);
   float g=abs(abs(p.x)-e.x);
   float drip=(1.-smoothstep(.017,.323,g))*exp(-1.34*abs(p.y+e.y));
   stone*=1.-drip*soil*close-.253*exp(-7.73*abs(edge))*clear;
   float band=1.-smoothstep(.042-aa,.117+aa,abs(p.y+e.y+.112));
   float sill=band*float(abs(p.x)<e.x+.17)*(1.-seal);
   stone=mix(stone,trim*1.203,sill);
   float wet=exp(-5.371*abs(p.y+e.y+.302))*float(abs(p.x)<e.x+.143);
   stone*=1.-.241*wet*clear;
   // The sun sees the same aperture as the camera. A return facing
   // away from the sun falls into shadow before the main wall does.
   float jamb=float(abs(plane.x)-e.x>abs(plane.y)-e.y);
   vec3 sideN=mix(-sign(plane.y)*up,-sign(plane.x)*side,jamb);
   float occlusion=clamp(.127+dot(sideN,sun)*.701,.136,.821);
   float cover=opening(plane+incident*reveal,e,arch);
   float topLight=smoothstep(-.054-aa,.031+aa,cover);
   float rebound=.364+.281*dim*occlusion+.154*cell.y;
   vec3 surround=mix(stone,trim*rebound,inside);
   vec3 tint=mix(vec3(.957,.99,1.),mix(vec3(.647,.89,.917),vec3(.943,.817,.67),pigment),.43+.531*seal);
   vec3 reflection=reflectionDome(I,n,side,up,cell,d,salt,r,dim*topLight,tint);
   vec2 uv=(plane-vec2(.0,adjustment))/scale+.5;
   vec3 pane=windowLight(clamp(uv,.0,1.),view/scale,paneCode,id,d,facing,r,office,shop,dim*topLight,reflection);
   vec3 frame=mix(vec3(.061,.096,.104),vec3(.242,.187,.132),pigment);
   if((early>.5&&era<.38)||m==8.)frame=vec3(.697,.664,.587);
   float mullion=m==3.?abs(plane.x)-e.x*.392:plane.x;
   float bar=joineryBand(mullion,.026+.012*style,aa)*smoothstep(.386,.617,e.x);
   float transom=joineryBand(plane.y-e.y*mix(.273,.614,style),.026,aa);
   if(m==2.&&style<.493)transom=.0;
   if(arch>.5)transom=max(transom,joineryBand(plane.y-e.y+.312*e.x,.037,aa));
   float surroundFrame=1.-smoothstep(.027+.04*early-aa,.079+.042*early+aa,contact);
   float divider=max(surroundFrame,max(bar,transom));
   float bright=joineryBand(contact-.031,.013,aa);
   float polish=.121*bright+.064*bar+.047*transom;
   float rim=joineryBand(abs(mullion)-.023,.009,aa)*.054;
   rim+=.19*joineryBand(contact-.024,.012,aa);
   vec3 lead=lit(frame)*(.56+.416*dim*topLight+rim)+reflection*(.097+.18*seal+polish+rim);
   float insetShade=1.-.371*exp(-11.2*abs(contact));
   pane*=insetShade*(.871+.129*topLight);
   pane=mix(pane,lead,divider*clear);
   if(door>.5){
      float latch=joineryBand(plane.x-.097,.022,aa)*joineryBand(p.y+e.y-.968,.126,aa);
      pane=mix(pane,lit(vec3(.706,.497,.226))+.234*reflection,latch*clear);
   }
#ifndef ECONOMY
   if(d<58.&&rainAir.x>.001){
      vec2 run=plane*vec2(39.,6.12)+vec2(.0,clock*.831)+paneCode;
      float water=pow(noise(run)+.047,8.);
      pane+=rainAir.x*vec3(.113,.147,.171)*water*(1.-divider)*close;
   }
#endif
   float directional=.798+.197*max(.0,sunSide);
   float relief=.922+.087*cell.y;
   vec3 wall=lit(surround)*sunlight*mix(1.,directional,day)*relief;
   wall+=streetBounce(surround)*.574;
   vec3 rgb=mix(wall,pane,glazed);
   if(clear<.995){
      float fraction=(1.-2.*inset.x)*(1.-2.*inset.y)*.902;
      vec3 mean=mix(lit(base)*directional*sunlight*.958,reflection*.76,fraction);
      vec3 lamps=mix(vec3(.129,.075,.053),vec3(.067,.098,.146),office);
      rgb=mix(mean+lamps*fraction*(1.-day),rgb,clear);
   }
   return rgb;
}
void main(){
   float a=atan(vPos.x,R-eye.y-vPos.y);
   vec3 up=vec3(-sin(a),cos(a),.0);
   vec3 side=vec3(edgeVector.x*up.y,-edgeVector.x*up.x,edgeVector.y);
   vec3 n=cross(side,up);
   float d=length(vPos);
   float sunlight=min(fromGuideway(vPos),direct(vPos));
   vec3 c=curtainWall(courses,n,side,up,d,sunlight);
   finish(atmos(c,vPos),1.);
}
`
