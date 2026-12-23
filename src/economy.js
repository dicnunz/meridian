import {privateSurface} from './lanes/gardens.js'
import {streetFinish}from './lanes/paint.js'
import { dishShade } from './dishShade.js'
import { surfaceLighting } from './materialResponse.js'
import { footlights } from './downtown/paving.js'
import { glaze } from './downtown/display/glaze.js'
import { showroom } from './downtown/display/showroom.js'
import { dial } from './downtown/clocks.js'
import { hedgeFinish } from './counties/yards.js'
import { printWork } from './printWork.js'
import { indoorEnergy } from './irradiance.js'
import { causeway } from './causeway.js'
import { paving } from './paving.js'
import { soilSampler, roadSurfaces, shingle } from './surfaces.js'
import { porchLamps } from './doorplate.js'
import { carriageLamp } from './post.js'
import { stairGlass } from './stairwell.js'
import { indoorLight } from './sittingRoom.js'
import { pumpSurface } from './pump.js'
import { rosette } from './pastry.js'
import { lantern } from './traffic.js'
import { roofingMaterial } from './roofing.js'
import { finishes } from './finishes.js'
// The adaptive renderer can switch to this compact terrain shader at
// speed. Its road coordinates and elevation mesh follow the full shader.
export const quickTerrain = `
varying vec2 terr;
uniform sampler2D grass_ground,asphalt_02;
${soilSampler}
${roadSurfaces}
${shingle}
${paving}
${streetFinish}
 ${privateSurface}
uniform bool motionPaving;
${dishShade}
void beach(inout vec3 c,vec2 p,float h,float d,vec3 normal){
  float fade=(1.-smoothstep(41.,145.,d))*(1.-smoothstep(.18,.87,fwidth(length(vPos.xz))));
  float a=noise(p*.231),b=noise(p*.622);
  float variation=noise(p*.043)+a*.24+b*.16;
  vec2 terrain=p+.126*vec2(noise(p*.447),noise(p*.34+13.));
  applyShingle(c,p,h,normal,terrain,dFdx(uvw),dFdy(uvw),a,b,variation,fade);
}
// Use a single pair of albedo and normal taps under the camera. Their
// wrapping origin is near the player even half a cylinder away from home.
void compactSoil(inout vec3 c,vec2 p,vec3 n,float h,float tree,float road,float k,float d){
  if(d>113.||road<4.6)return;
  float weight=(1.-smoothstep(26.,111.,d))*(1.-smoothstep(.18,1.42,fwidth(length(vPos.xz))));
  if(weight<=0.)return;
  vec2 anchor=floor(eye.xz/32.)*32.;
  vec2 local=uvw+(eye.xz-anchor);
  float a=noise(p*.231),b=noise(p*.614);
  float kind=noise(p*.041)+a*.266+b*.138;
  vec2 drift=.127*vec2(a,b);
  bool shade=tree>.525;
  bool sand=h<3.5;
  bool hill=h>290.;
  bool tilled=k>.617&&kind<.446&&road>11.26&&!shade;
  int id=sand?(h<1.16?4:5):hill?(h>518.?8:11):road<6.8?14:shade?3:tilled?12:kind>.646?0:1;
  float size=hill?4.719:shade?3.843:id==0?3.84:2.832;
  vec2 uv=(local+mod(anchor,size)+drift)/size;
  vec3 cover=grains(id,uv,dFdx(uvw)/size,dFdy(uvw)/size,n,.849);
  vec3 earth=c;
  if(!sand&&!hill&&road>6.8){
    if(shade){
      float clearing=smoothstep(.14,.911,kind+.219*(a-.42));
      earth=mix(vec3(.317,.226,.131),vec3(.208,.302,.113),clearing);
      earth=mix(earth,c,.34);
      cover=clamp((cover-1.)*1.32+1.,vec3(.125),vec3(2.31));
    }else{
      vec3 green=mix(vec3(.271,.357,.133),vec3(.587,.516,.243),smoothstep(.387,.862,k));
      earth=mix(c,tilled?vec3(.451,.327,.171):green,tilled?.536:.359);
      earth*=.733+.287*a+.143*b;
    }
  }
  c=mix(c,earth*cover,weight*(shade?.81:.773));
}
void main(){
 float returnSignal=1.;
 vec2 p=uvw+eye.xz;
 if(abs(p.x)>.5*C)p.x-=sign(p.x)*C;
 float h=terr.x;
 float d=length(vPos);
 if(mirroring&&((h<=0.&&d<970.)||(wetMirror>.0&&d<260.)))discard;
 vec3 ray=vPos/max(.001,d);
 vec2 r=roads(p),waypoint=pavement(p);
 float dist=min(abs(waypoint.x),abs(waypoint.y));
 float vergeDist=min(dist,laneHit.x+1.375);
 float aa=clamp(fwidth(dist),.031,20.);
 vec3 c;
 vec3 extra=vec3(0.);
 vec3 normal=normalize(cross(dFdx(vPos),dFdy(vPos)));
 if(dot(normal,ray)>0.)normal=-normal;
 // A direct survey read at distance keeps the shoreline independent
 // of the coarser elevation lattice. The close-up path stays analytic.
 vec2 detail=terr.xy;
 if(d>260.){
   detail=elevation(p);
   h=mix(h,detail.x,smoothstep(260.,510.,d));
 }
 if(d>490.&&(!motionWater||h>.0||d>1840.)){
   if(motionSurvey&&(h>.0||motionWater)){
     vec3 map=aerial(p);
     vec3 clumps=canopyUV(p);
     vec3 far=distantLand(p,detail,r,waypoint,map,clumps,normal,ray,d);
     float light=min(min(receiverShadow(vPos),civilShade(p,h,d)),min(townShade(p,r,d),linenShade(vPos)));
     finish(atmos(light*far+nightRoutes(p,r,waypoint,h,d),vPos),1.);
     return;
   }
   if(h<=.0){
     vec3 up=normalize(vec3(-vPos.x,R-vPos.y-eye.y,0.));
     float light=motionWater?noise(p*.00043+clock*.001):.5;
     c=highWater(p,h,up,ray,d,noise(p*.0023),noise(p*.0091),light);
     if(motionWater)c*=.83+.249*smoothstep(.18,.66,light);
   }else{
     vec3 map=aerial(p);
     c=mix(map,map*vec3(1.28,.85,.67)+vec3(.049,.025,.0),autumn(p));
     float grain=texture2D(canopy,p*vec2(246./C,-1./383.121)).g-.5;
     c*=1.+grain*(1.-smoothstep(2900.,10600.,d));
     c=mix(c,vec3(.43),smoothstep(235.,501.,h));
     c=mix(c,vec3(.85,.91,.98),frost(h));
     c=mix(c,vec3(.66,.58,.41),1.-smoothstep(.2,5.,h));
     vec2 cell=floor((p-r)/vec2(X,Z)+.5)/64.+.5078125;
     float flag=step(.5,siteAt(cell).r);
     float city=(1.-smoothstep(175.,412.,length(r)))*flag;
     float block=hash(floor(p/36.));
     c=mix(c,vec3(.26,.265,.249)+.37*block,city);
     c*=mix(clamp(.59+.68*dot(normal,sun),.58,1.1),.75,smoothstep(4300.,15600.,d));
     extra=vec3(.483,.354,.212)*(1.-day)*city*block*(1.-smoothstep(410.,1990.,d));
     if(flag>.5)c=boulevardFar(c,boulevards(floor((p-r)/vec2(X,Z)+.5),r,d),p,r,d,extra);
   }
   float road=1.-smoothstep(2.4,9.2,vergeDist);
   c=mix(c,vec3(.357,.36,.348),.77*road);
   finish(atmos(min(min(receiverShadow(vPos),civilShade(p,h,d)),min(townShade(p,r,d),linenShade(vPos)))*lit(c)+extra+nightRoutes(p,r,waypoint,h,d),vPos),1.);
   return;
 }
 if(h<=0.||(motionWater&&h<=.296&&dist>4.62&&d<158.)){
   float ripple=noise(p*vec2(.56,1.34)-clock*.31)-.5;
   ripple*=1.-smoothstep(180.,860.,d);
   vec3 up=normalize(vec3(-vPos.x,R-vPos.y-eye.y,0.));
   float f=pow(1.-clamp(abs(dot(ray,up))+.1*ripple,0.,1.),3.);
   vec3 swell=lakeAt(p,h)*(1.-smoothstep(186.,489.,d));
   vec3 reflection=reflect(ray,normalize(up+vec3(.087*ripple-swell.x,0.,.11*ripple-swell.y)));
   vec3 water=mix(vec3(.065,.3,.36),vec3(.36,.69,.64),smoothstep(-17.,0.,h));
   if(motionWater){
     // Break reflected shore colours along both wind directions on
     // top of the same four waves that support the boat.
     float fastWave=noise(p*vec2(.48,1.88)-clock*.68)-.5;
     float shortWave=noise(p*vec2(.19,.77)+clock*.31)-.5;
     float sparkle=noise(p*vec2(2.6,5.75)-clock*1.47)-.5;
     fastWave+=.44*sparkle*(1.-smoothstep(10.,74.,d));
     float salt=texture2D(grass_ground,p*vec2(.021,.104)+clock*.017).a;
     ripple=salt-.37+(.34*fastWave+.46*shortWave+.31*ripple)*(1.-smoothstep(225.,1240.,d));
     float ring=.0;
     if(rainAir.x>.001&&d<45.){
        vec2 grid=p*1.4;
        float phase=fract(clock*2.11+hash(floor(grid))*6.);
        float radius=length(fract(grid)-.5);
        ring=exp(-73.*abs(radius-phase*.48))*(1.-phase);
        ripple+=rainAir.x*(.37*ring-.179*sin(41.*(radius-phase*.48))*(1.-phase)*smoothstep(.19,.61,noise(p*6.+clock)));
     }
     float scale=.69+windForce()*.292;
     vec2 slope=vec2(.086*shortWave+.061*sparkle,.137*fastWave+.021*sparkle)*scale-swell.xy;
     vec3 n=normalize(up+vec3(slope.x*up.y,-slope.x*up.x,slope.y));
     reflection=reflect(ray,n);
     f=.018+.982*pow(1.-clamp(abs(dot(ray,n))+.108*(ripple-.03),0.,1.),3.78);
     vec3 sky=vec3(.54,.74,.91)+vec3(.3,.24,.14)*noise(reflection.xz*22.+clock*.012);
     sky+=.33*smoothstep(.4,.76,noise(reflection.xy*13.));
     sky=mix(sky,air(reflection)*vec3(.94,1.,1.07),.45*day);
     if(f>.143&&eye.y<15.)sky=mix(sky,backshore(ray,up,sky,ripple*.119,shortWave),.151*smoothstep(.143,.478,f)*(1.-storm));
     float crest=smoothstep(-.016,.123,swell.z+.048*shortWave);
     water*=.841+.133*crest+.192*max(.0,dot(sun,n));
     water+=vec3(.016,.048,.022)*crest*(1.-smoothstep(93.,393.,d));
     c=mix(water,sky,f*.76)+.089*ripple;
     // Encode the projected wave normal only on open water, never on
     // a boat or the dock. This pass still has the unfiltered slope.
     if(movingLens&&!mirroring&&d<380.&&h<-.391&&eye.y>.053&&eye.y<14.){
       float slopeView=dot(normalize(ray.xz+vec2(.000001,0.)),slope);
       returnSignal=clamp(.429-2.76*slopeView+.056*ring,.014,.827);
     }
     if(d<158.){
       float spray=smoothstep(1.5,2.82,windForce())*smoothstep(.053,.192,swell.z);
       float foam=.685*spray*smoothstep(.494,.967,sparkle+.48+.31*shortWave+.417*fastWave)*(1.-smoothstep(65.,160.,d));
       c=mix(c,vec3(.767,.873,.907),foam);
     }
     c+=vec3(1.,.94,.75)*pow(max(0.,dot(reflection,sun)),270.)*(.7+3.4*abs(ripple+.02));
     c+=vec3(1.,.87,.69)*pow(max(0.,dot(ray,reflect(sun,vec3(0.,1.,0.)))),90.)*(.36+2.*(ripple+.07));
     if(d>775.){
       float light=noise(p*.00043+clock*.001);
       vec3 across=highWater(p,h,up,ray,d,noise(p*.0023),noise(p*.0091),light);
       across*=.83+.249*smoothstep(.18,.66,light);
       across=mix(across,vec3(.357,.36,.348),.77*(1.-smoothstep(2.4,9.2,dist)));
       c=mix(c,across,smoothstep(775.,1840.,d));
     }
   }else{
     c=mix(water,vec3(.71,.845,.94),f*.8)+ripple*.139;
     c+=vec3(1.,.94,.75)*pow(max(0.,dot(reflection,sun)),160.)*(1.22+2.*ripple);
   }
   if(abs(boat.z)>.8&&d<84.){
     float trail=-dot(vPos.xz-skiff.xy,boat.xy)*sign(boat.z);
     float side=abs(dot(vPos.xz-skiff.xy,vec2(-boat.y,boat.x)));
     float wake=side-1.2-.28*trail+.67*ripple;
     float foam=exp(-abs(wake)*1.4)*smoothstep(-3.,.4,trail)*(1.-smoothstep(8.,54.,trail));
     c+=foam*(1.-skiff.z*smoothstep(1.3,9.,trail))*vec3(.38,.39,.35)*smoothstep(.8,10.,abs(boat.z));
   }
   float attenuation=0.;
   quayWater(p,d,ripple,swell.z,c,attenuation);
   impact(p,c,attenuation);
   if(motionWater&&h> -1.426&&d<158.&&dist>4.62){
     vec3 bed=vec3(.63,.57,.4);
     if(h>=-1.14)beach(bed,p,h,d,normal);
     bed*=clamp(.62+.73*dot(normal,sun),.62,1.18)*(.68+.4*smoothstep(.2,.64,noise(p*.00043+clock*.001)));
     float windward=noise(p*vec2(.48,1.88)-clock*.68)-.5;
     float leeward=noise(p*vec2(.19,.77)+clock*.31)-.5;
     lapping(c,attenuation,bed,p,h,d,swell,f,windward,leeward);
   }
   c*=civilShade(p,h,d);
 }else{
   vec2 q=fieldGrid(p);
   float k=fieldID(q);
   float grain=0.;
   if(d<174.)grain=groundTex(grass_ground,p,6.).g-.345;
   c=landCrop(k);
   c=mix(c,vec3(.178,.26,.119),smoothstep(.525,.635,terr.y));
   c=mix(c,aerial(p),smoothstep(55.,366.,d)*.955);
   c=cultivation(c,p,q,k,h,terr.y,vergeDist,d,vec3(.39));
   if(abs(p.x-14655.)<340.&&abs(p.y+28125.)<340.&&abs(r.x)>13.&&abs(r.y)>14.)c=vec3(.79,.68,.35);
   c=mix(c,c*vec3(1.28,.85,.67)+vec3(.049,.025,.0),autumn(p));
   c=mix(c,vec3(.42,.42,.42),smoothstep(225.,510.,h));
   c=mix(c,vec3(.63,.57,.4),1.-smoothstep(.5,4.,h));
   c=mix(c,vec3(.85,.905,.976),frost(h))*(1.+grain*.83);
   vec2 coord=abs(r);
   vec2 cell=floor((p-vec2(laneShift(p.y),0.))/vec2(X,Z)+.5);
   float cityFlag=step(.5,siteAt((cell+.5)/64.+.5).r);
   vec4 way=cityFlag>.5?boulevards(cell,r,d):vec4(500.,500.,0.,-1.);
   float city=(1.-smoothstep(7.23,8.44,max(coord.x-352.,coord.y-308.)))*cityFlag;
   float tar=.32;
   if(d<160.&&vergeDist<11.)tar=groundTex(asphalt_02,p,6.).r*.81+.064;
   c=mix(c,vec3(.43,.47,.175)*(1.+grain),1.-smoothstep(8.,15.,dist));
   c=mix(c,vec3(.47,.435,.399)*(1.+grain),1.-smoothstep(5.,6.5,dist));
   if(motionPaving&&h>390.){
     vec3 snow=vec3(.76,.835,.911)*(.92+.19*grain+.074*noise(p*.14));
     c=mix(c,snow*1.091,.972*frost(h+72.*(noise(p*.012)-.5)));
   }
   if(abs(p.y+19242.)<104.&&abs(p.x+4287.)<104.){
     c=ballpark(p,c,grain,groundTex(grass_ground,p,3.16).rgb,d);
     extra+=c*vec3(.739,.757,.771)*pitchLights(p);
   }
   c=grazingLand(p,c,grain,d,frost(h));
   if(motionWater&&h<4.4&&d<145.&&dist>4.62)beach(c,p,h,d,normal);
   else compactSoil(c,p,normal,h,terr.y,vergeDist,k,d);
   groundVariety(c,p,q,k,vergeDist,terr.y,h,d,normal,grass_ground);
   if(h>510.)c=snowTracks(c,p,grain,d);
   reserveGround(p,h,c,grain,normal);
   c=yardGround(p,c,grain,d);
   c=driveway(p,c,grain,d);
   c=alderWay(c,p,h,d,grain);
   if(motionPaving&&p.y< -38299.&&p.y> -39094.)erodedVerge(c,p,d,h,normal);
   if(abs(r.x)<392.&&h>2.1)c=villageGround(p,r,c,grain,d);
   if(city>0.&&dist>4.55){
      vec2 blocks=abs(mod(r+vec2(64.,56.),vec2(64.,56.))-vec2(32.,28.));
      float s=min(blocks.x,blocks.y);
      vec3 pavement=vec3(.56,.55,.52)+grain*.51;
      vec3 urban=s<4.7?vec3(.29):s<8.?pavement:vec3(.29,.37,.17)+grain;
      if(dist>23.)urban=courtyard(urban,pavement,p,r,d,dist,grain);
      else urban=pavement;
      {
        if(s<8.4&&d<143.)tar=groundTex(asphalt_02,p,6.).r*.81+.064;
        urban=sideRoads(urban,pavement,vec3(tar),r,p,blocks,d,dist,grain);
      }
      c=mix(c,urban,city);
   }
   if(dist<9.+turnout.z){
     vec3 street=vec3(tar);
     if(motionPaving&&d<145.&&dist<4.622){
       float fade=(1.-smoothstep(41.,145.,d))*(1.-smoothstep(.18,.87,fwidth(length(vPos.xz))));
       vec2 anchor=floor(eye.xz/32.)*32.,local=uvw+(eye.xz-anchor);
       tyreTracks(street,dist,normal,local,anchor,dFdx(uvw),dFdy(uvw),fade,noise(p*.231),frost(h),p);
       street*=.92+.14*smoothstep(.38,.77,abs(abs(dist-2.)-1.));
     }
     float edgeAlpha=pave(street,c,p,waypoint,dist,aa,d,normal,ray);
     if(city>.0&&d<112.){
       float crossAxis=coord.x>coord.y?r.y:r.x;
       float major=max(coord.x,coord.y);
       float gap=abs(major-7.85);
       float stripe=(1.-smoothstep(.17,.28,abs(fract(crossAxis+.5)-.5)))*(1.-smoothstep(.84,1.12,gap));
       street=mix(street,vec3(.89,.84,.72),max(stripe,1.-smoothstep(.07,.147,abs(major-10.2)))*city);
     }
     street*=1.+(.13*grain-.18)*rainAir.y;
     c=mix(c,street,edgeAlpha);
   }
   if(motionPaving&&city>.0&&h>1.&&d<118.&&dist<18.){
      vec2 junction=abs(mod(r+vec2(64.,56.),vec2(64.,56.))-vec2(32.,28.));
      float joinPath=dist<5.?1.:smoothstep(4.77,6.211,min(junction.x,junction.y));
      c=streetwear(c,r,p,d,dist,city*joinPath,grain);
   }
   if(way.w>0.&&h>1.){
     float nearest=dist;
     float binder=d<160.?groundTex(asphalt_02,p,6.).r*.81+.064:.332;
     c=boulevardGround(c,way,p,r,d,aa,vec3(binder),grain,nearest,grass_ground);
   }
   if(h>1.&&cityFlag>.5)c=esplanade(c,cell,r,p,d,dist,grain,way,grass_ground);
   if(h>1.)c=serviceWalk(c,p,dist,d,aa,grain);
   if(h>1.&&laneTag>=0)c=branchStreet(c,vec3(tar),p,dist,d,grain,normal,ray);
   if(h>1.&&privatePage!=0)c=privateGround(c,p,h,d,grain,vergeDist,normal,ray);
   MillWay village=millSurvey(cell,p,r);
   if(h>1.&&village.edge<46.){
       float nearby=dist;
       vec3 road=vec3(d<154.?groundTex(asphalt_02,p,6.).r*.81+.064:.332);
       c=millPaving(c,village,p,d,length(fwidth(uvw)),grain,road,nearby,grass_ground);
   }
   if(atFair(p))c=fairSurface(p,c,grain,d,grass_ground);
   c=bellMouth(c,vec3(tar)*(1.-.12*storm),p,r,d,aa,grain);
   if((city>.0||privatePage!=0||vergeDist<9.3||way.w>0.||village.edge<9.)&&d<73.&&autoCount>0)c*=roadContact(vPos);
   c*=tractorAO(p)*wardContact(p);
   if(d<15.25&&shoeCount>0)c=pressSoles(c,uvw,d,grain);
   c*=clamp(.58+.72*dot(normal,sun),.56,1.12)*(.79+.25*noise(p*.00043));
   c*=min(civilShade(p,h,d),min(receiverShadow(vPos),min(direct(vPos),linenShade(vPos))));
   if(day<.72){
     extra+=frontYard(p,r,c,d);
     if(village.edge<26.&&h>1.)extra+=millGlow(village,d,grain);
     if(atFair(p))extra+=fairSpill(p,d,grain);
     if(privatePage!=0||vergeDist<19.||way.w>0.||village.edge<17.)extra+=passingLights(vPos)*.77;
     if(abs(p.y)>49840.&&h>1.)extra+=kerbSpill(d,smoothstep(.55,.891,storm))*(.34+.765*c);
     if(way.w>0.&&h>1.)extra+=pavementSpill(way,p,d,grain,c);
     if(cityFlag>.5&&coord.x<444.&&coord.y<390.&&h>1.)extra+=downtownSpill(way,p,r,d,grain,c);
     vec2 spot=vec2(abs(r.x)-7.5,mod(p.y+16.,32.)-16.);
     vec2 crossroad=abs(r)-vec2(7.36,8.03);
     vec2 row=vec2(mod(r.x+21.9,43.8)-21.9,abs(r.y)-3.65);
     float pool=exp(-.015*dot(spot,spot))+exp(-.015*dot(crossroad,crossroad))+exp(-.015*dot(row,row))*step(19.,abs(r.x));
     extra+=(vec3(.36,.245,.154)*pool+.067)*city*(1.-day);
   }
 }
 finish(atmos(lit(c)+extra+wetRear(vPos)+nightRoutes(p,r,waypoint,h,d),vPos),returnSignal);
}`

export const quickSolid = `
 ${stairGlass}
 ${indoorLight}
 ${finishes}
 ${porchLamps}
 ${lantern}
 ${printWork}
 ${indoorEnergy}
 ${surfaceLighting}
 uniform bool motionFinish;
 ${roofingMaterial}
${carriageLamp}
 uniform sampler2D oak_wood_planks,asphalt_02,boards,statusBoard,gallery,directory;
 ${causeway}
 ${dial}
 ${glaze}
 ${showroom}
 ${footlights}
 uniform float aboard;
 varying vec4 vc;
 varying vec2 st;
 void main(){
 vec3 c=vc.rgb,glow=vec3(0.);
 float m=floor(vc.w+.5);
 float d=length(vPos);
 vec3 dir=vPos/max(.001,d);
 ${rosette}
 ${pumpSurface}
 if(m>=300.&&m<384.)c=printed(c,st,m);
 else if(m>=236.&&m<=240.)c=roofCover(vc.rgb,st,m);
 else if(m==5.||m==12.||m==80.){
   c+=.15*(dir.y+.42);
   glow=vec3(.73,.44,.144)*(1.-day);
 }else if(m==570.){
   c=mix(c,vec3(.19,.26,.31),.66);
   glow+=vec3(.335,.214,.13)*(1.-day);
 }else if(m==6.||m==17.||m==39.||(m>=390.&&m<=395.)){
   bool fitted=m>=390.&&m<=395.;
   if(fitted)c=streetBrick(c,st,m);
   vec2 q=fitted?st:st/vec2(m==6.?2.85:m==17.?2.23:3.78,3.55);
   vec2 cell=abs(fract(q)-.5);
   vec2 limits=fitted?vec2(.5)-dressedSash(m):vec2(m==39.?.41:.46,m==17.?.435:.36);
   float glass=step(cell.x,limits.x)*step(cell.y,limits.y);
   float r=hash(floor(q)+vec2(m*7.,vc.g*27.));
   vec3 pane=mix(vec3(.137,.182,.19),vec3(.54,.632,.663),smoothstep(-.33,.68,dir.y))+.082*(r-.41);
   c=mix(c,pane,glass);
   glow=mix(vec3(.53,.68,.9),vec3(.91,.57,.28),step(.41,r))*smoothstep(.49,.78,r)*glass*(1.-day);
 }else if(m>=170.&&m<=172.)c=stairWindow(c,st,m,glow);
 else if(m==82.){
   float glass=step(.71,fract(st.y*.05862))*step(.32,fract(st.x*.123831));
   c*=.941-glass*.53;
   glow+=vec3(.51,.47,.33)*glass*(1.-day)*step(.39,hash(floor(st*vec2(.847,.05862))));
 }else if(m==83.)glow+=vec3(.301,.231,.163)*c*(1.-day);
 else if(m==7.)glow=c*1.11;
 else if(m>=100.&&m<154.)glow=signalLight(m,st,c);
 else if(m==208.)deckSurface(c,glow,st.x);
 else if(m==901.||m==902.)bridgeFinish(c,st,m);
 else if(m==903.||m==904.)glow+=retroreflector(c,m);
 else if(m==8.){
   if(d<150.)c*=texture2D(asphalt_02,st).r*2.21;
   if(day<.9)glow+=passingLights(vPos)*.77;
 }else if(m>=50.&&m<=65.) {
   c=surface(c,st,m);
 }else if(m==219.)flutedGlass(st,c,glow);
 else if(m==66.||m==68.) {
   glow=m==66.?vec3(.83,.231,.047):vec3(1.,.714,.32)*(.27+.82*(1.-day));
 }else if((m>=20.&&m<=36.)||(m>=160.&&m<168.)||(m>=174.&&m<182.)){
   vec2 uv=mix(vec2(.002,.008),vec2(.998,.992),st);
   float panel=m>=174.?m-150.:m>=160.?m-144.:m-20.;
   vec2 tile=vec2(mod(panel,2.),15.-floor(panel*.5));
   vec3 ink=m==36.?texture2D(statusBoard,uv).rgb:texture2D(boards,(tile+uv)/vec2(2.,16.)).rgb;
   c=ink*.34;
   glow=ink*(m==36.?.96:.76);
 }else if((m>=72.&&m<=74.)||m==206.){
    vec3 ink=texture2D(directory,vec2(((m==206.?3.:m-72.)+.003+st.x*.994)/4.,st.y)).rgb;
    c=ink*.458;glow=ink*(.558+.172*(1.-day));
 }else if(m>=185.&&m<=200.){
   float n=m-185.;
   vec2 uv=(vec2(mod(n,8.),1.-floor(n/8.))+.016+st*.968)/vec2(8.,14.);
   vec3 chalk=texture2D(gallery,uv).rgb;
   c=chalk*.52;
   glow=chalk*(.535+.132*(1.-day));
 }else if(m>=40.&&m<=47.){
   vec2 q=mix(vec2(.004,.006),vec2(.996,.994),st);
   vec2 uv=m<42.?(vec2(m-40.,2.)+q)/vec2(2.,3.):(vec2(mod(m-42.,3.),1.-floor((m-42.)/3.))+q)*vec2(672./2048.,1./3.);
   vec3 ink=texture2D(gallery,vec2(uv.x,(1.+6.*uv.y)/7.)).rgb;
   c=ink*.68;
   glow=ink*(m==47.?.88:.32);
 }else if(d<130.){
   if(m==1.||m==37.)c*=texture2D(oak_wood_planks,st/2.).rgb*vec3(1.43,1.99,3.);
   if(m==2.)c*=texture2D(asphalt_02,st/3.).a*2.25;
   if(m==9.){
     float phase=st.x*24.;
     float weight=1.-smoothstep(1.3,3.67,fwidth(phase));
     c*=.846+weight*(.135*cos(phase)+.065*cos(2.*phase+1.));
   }
   if(m==4.)c*=.78+.134*fract(st.y*5.);
   if(m==16.)c*=.83+.19*step(.07,abs(fract(st.x+.41)-.5));
   if(m==18.){
     vec2 q=st*vec2(3.48,9.3);
     q.x+=step(1.,mod(floor(q.y),2.))*.5;
     c*=.86+.27*hash(floor(q));
   }
 }
 ${hedgeFinish}
 if(m==565.)longHand(st,c,glow);
 if(m>=920.&&m<=922.)polish(m,st,c,glow);
 if(m==925.||m==926.){
    vec3 floorLight=behindCounter(st,profileData.xy,c,length(vPos),m==926.?.063:.503);
    c=floorLight*.17;
    glow+=floorLight*.921;
 }
 if(m==566.||m==567.)walkLamp(st,m,c,glow);
 vec3 fixtures=glow;
 if(d<24.){
   vec3 place=eye+vPos;
   glow+=c*gateGlow(place);
   vec3 cafe=place-(place.x<0.?vec3(-22052.495,24.114,29670.9):vec3(38278.838,27.959,4670.9));
   bool shop=abs(cafe.x)<9.45&&abs(cafe.z)<5.49&&abs(cafe.y-2.66)<2.74;
   bool farm=(abs(place.x-32.)<5.41&&abs(place.z-home+37.)<6.81&&abs(place.y-137.58)<1.78)||(abs(place.x-40.)<7.41&&abs(place.z-home+76.)<10.48&&abs(place.y-130.)<4.);
   if(shop||farm||aboard>.5||(abs(place.x+35322.59)<14.&&abs(place.z-9319.)<14.&&abs(place.y-606.8)<4.))glow+=vec3(1.,.83,.54)*c*(.096+.56*(1.-day));
 }
 if(m<5.||m==9.||m==14.||m==18.||(m>=390.&&m<=395.))glow+=streetBounce(c)*.66;
 if(day<.86&&abs(vPos.z+eye.z+19242.)<112.&&abs(vPos.x+eye.x+4287.)<108.)
   glow+=(1.-smoothstep(.0,.86,day))*vec3(.48,.524,.557)*c;
 float sunlight=min(fromGuideway(vPos),direct(vPos)),shading=sunlight;
 interiorLight(eye+vPos,c,m,shading,glow);
 porchLight(eye+vPos,st,m,c,glow);
 float room=localSolution();
 bool layered=motionFinish&&profileData.w>.5&&responds(m);
 vec3 radiance;
 if(layered){
   radiance=architecturalLight(c,st,m,sunlight,shading,room)+mix(glow,fixtures,room);
 }else radiance=lit(c)*shading+glow;
 if(abs(profileData.w-243.)<.47)radiance+=c*vec3(.51,.408,.297);
 if(!layered&&room>0.){
   vec3 n=cross(dFdx(vPos),dFdy(vPos));
   if(dot(arcNormal,arcNormal)>.031)n=arcNormal;
   n=normalize(n);
   if(dot(dir,n)>.0)n=-n;
   vec3 place=eye+vPos;
   vec3 pigment=c;
   if(m==4.&&lightSite.x<.328125) {
     pigment=mix(vec3(.847,.797,.676),vec3(.263,.36,.321),step(place.y,136.671));
   }else if(profileData.w>1.5)pigment/=mix(1.,clamp(profileData.z,.44,1.33),.817);
   float visibility=smoothstep(.54,.997,shading);
   vec3 daylight=vec3(1.596,1.427,1.142)*max(.0,dot(n,sun))*visibility;
   vec3 indirectColour=chamberLight(pigment,lit(pigment),daylight,n,-dir,m);
   radiance=mix(radiance,indirectColour+fixtures,room);
 }
 finish(atmos(radiance,vPos),1.);
 }`
