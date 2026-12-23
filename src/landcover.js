import { millSurface } from './mill/brick.js'
import { farmOffset, paper } from './surveyPaper.js'
import { arable } from './agronomy.js'
import { railSpan } from './railLight.js'
import { contactSheet } from './counties/underfoot.js'
import { avenueSurface } from './counties/paving.js'
import { turningArcs } from './parkway/roadPaint.js'
import { townShadows } from './sundial.js'
import { flightLevel } from './altitude.js'
import { trailSurface } from './alder.js'
import { distantTraffic } from './afterdark.js'
import { treadShader } from './footfall.js'
import { snowField } from './snowfield.js'
import { district } from './district.js'
import { countryside } from './fields.js'
// Use one continuous land-cover survey for both rendering paths. The map
// supplies color and drainage at ~31 m per pixel. Geometry, relief,
// seasons, coastlines, urbanization and lighting are evaluated live.
import { gardenSurvey } from './parcels.js'
import { groundskeeping } from './ballpark.js'
import { trailCover } from './ravine.js'
export const landCover =
  snowField +
  groundskeeping +
  trailCover +
  gardenSurvey +
  countryside +
  arable +
  district +
  turningArcs +
  contactSheet +
  treadShader +
  distantTraffic +
  `
varying vec2 uvw;
vec4 groundTex(sampler2D tex,vec2 p,float size){
   // Clamp the magnitude of texture coordinates as well as the
   // derivatives. Some anisotropic samplers quantize the footprint by
   // adding offsets in UV space. At 30 km both offsets may round away.
   vec2 anchor=floor(eye.xz/64.)*64.;
   vec2 local=uvw+(eye.xz-anchor);
   vec2 block=anchor+round((p-(uvw+eye.xz))/vec2(C,100000.))*vec2(C,100000.);
   return textureGrad(tex,(local+mod(block,size))/size,dFdx(uvw)/size,dFdy(uvw)/size);
}
uniform sampler2D biomes,canopy,gravel_road;
// The gravel map carries a grass scan in alpha. Interleaving two blade
// scales avoids a regular turf pattern on larger lawns. Read it just
// once per fragment, including where a village and a city zone meet.
float lawnFibre;
float clippedGrass(vec2 p,float d,float h,float road){
   if(d>=37.||road<=4.6||h<=2.67||h>=510.)return 1.;
   float sod=groundTex(gravel_road,p,1.94).a-.378;
   #ifdef ECONOMY
     float laid=.0;
   #else
     float laid=groundTex(gravel_road,p,2.971).a-.378;
   #endif
   float fade=(1.-smoothstep(13.,37.,d))*smoothstep(2.67,5.,h);
   fade*=smoothstep(4.6,6.23,road)*(1.-smoothstep(373.,510.,h));
   return mix(1.,clamp(1.+1.96*sod+.912*laid,.431,1.76),fade);
}

${avenueSurface}
${millSurface}
${trailSurface}
${flightLevel}
${townShadows}
${railSpan}
uniform vec2 enclosure;
uniform vec4 beasts[4];
uniform vec4 fawns[4];
uniform int deerCount;
vec3 grazingLand(vec2 p,vec3 c,float grain,float d,float snow){
   if(deerCount>0&&d<28.){
     for(int i=0;i<4;i++){
       if(i>=deerCount)break;
       vec4 b=fawns[i];
       vec2 delta=p-b.xy;
       if(dot(delta,delta)<2.1){
         vec2 uv=vec2(dot(delta,vec2(b.w,-b.z)),dot(delta,b.zw))*vec2(2.96,1.35);
         c*=1.-.434*exp(-1.27*dot(uv,uv));
       }
     }
   }
   if(abs(p.y-enclosure.y+12.)>47.||abs(p.x-enclosure.x)>155.||d>217.)return c;
   vec2 local=vec2(p.x-enclosure.x-laneShift(p.y)+30.6,p.y-enclosure.y+12.);
   vec2 edge=abs(local)-vec2(21.,36.);
   float bound=max(edge.x,edge.y);
   if(bound>5.)return c;
   float broad=noise(p*.136)+.38*noise(p*.64);
   float trampled=smoothstep(.73,.941,broad);
   float worn=1.-smoothstep(.64,3.92,length(local-vec2(-17.4,13.)));
   float channel=smoothstep(.96,1.23,broad)+worn;
   vec3 green=mix(vec3(.304,.395,.128),vec3(.532,.553,.242),trampled);
   green=mix(green,vec3(.445,.323,.199),min(1.,channel));
   green*=.875+1.21*grain+.171*broad+.069*noise(p*2.361);
   float margin=(1.-smoothstep(-.45,2.48,bound+1.46*grain));
   c=mix(c,green,(1.-snow)*margin*(1.-smoothstep(126.,215.,d)));
   if(d<28.){
     float shadow=1.;
     for(int i=0;i<4;i++){
        vec4 b=beasts[i];
        vec2 delta=p-b.xy;
        if(dot(delta,delta)>5.)continue;
        vec2 uv=vec2(dot(delta,vec2(b.w,-b.z)),dot(delta,b.zw));
        float r=dot(uv*vec2(1.8,1.),uv*vec2(1.8,1.));
        shadow*=1.-.43*exp(-1.91*r);
     }
     c*=shadow;
   }
   return c;
}
uniform vec4 focusHouse,homePlan;
float porchRails(vec2 q,vec3 lamp){
  // Intersect the ray from the two porch lamps to this patch of lawn
  // with the actual railing. Slats start 1.61 m either side of the gap.
  float t=clamp((6.557-lamp.z)/max(.012,q.y-lamp.z),.0,1.);
  float x=abs(mix(lamp.x,q.x,t));
  float y=mix(lamp.y,-.451,t);
  float mask=smoothstep(1.4,1.595,x)*(1.-smoothstep(4.44,4.71,x));
  float blur=.024+.055*(1.-t);
  float slat=abs(mod(x-1.61+.1715,.343)-.1715);
  float vertical=1.-smoothstep(.011,.032+blur,slat);
  float across=1.-smoothstep(.036,.079+blur,min(abs(y-.913),abs(y-.234)));
  float between=smoothstep(.182,.36,y)*(1.-smoothstep(.841,.94,y));
  float post=1.-smoothstep(.059,.089+blur,abs(x-1.49));
  float shadow=max(mask*max(vertical*between,across),post*(1.-smoothstep(.961,1.18,y)));
  return 1.-.617*shadow*smoothstep(6.45,6.63,q.y);
}
vec3 frontYard(vec2 p,vec2 r,vec3 c,float d){
  if(d>888.||day>.812||abs(r.x)>392.)return vec3(0.);
  vec4 lot=plotAt(p,r);
  if(lot.z<.5)return vec3(0.);
  vec2 q=lot.yx*vec2(1.,-1.)*sign(lot.w);
  if(abs(q.x)>9.45||abs(q.y)>24.6)return vec3(0.);
  // The open front steps interrupt the shadow of the balustrade.
  float near=1.-smoothstep(70.,347.,d);
  float mask=1.;
  if(near>.0&&q.y>6.44&&q.y<11.86){
    mask=.581*porchRails(q,vec3(.0,2.776,5.475))+.419*porchRails(q,vec3(-1.592,2.173,4.914));
  }
  vec2 path=(q-vec2(-.325,6.62))*vec2(.313,.276);
  float pool=exp(-dot(path,path)*.561)*mask*smoothstep(3.,6.,q.y);
  float dist=length(vec2(max(.0,abs(q.x)-4.818),abs(q.y)-4.82));
  float halo=1.-smoothstep(.0,6.7,dist);
  float current=1.-step(.164,length(p-lot.xy-focusHouse.xz));
  float litHome=mix(1.,homePlan.z,current);
  float panes=1.-smoothstep(.49,.986,abs(abs(q.x)-3.36));
  float windows=panes*litHome*(1.-smoothstep(.68,5.16,abs(q.y+6.176)));
  float shine=.628*pool+.296*windows+.128*halo*litHome;
  shine=mix(.429*halo+.394*pool,shine,near);
  vec3 amber=vec3(.964,.648,.321);
  return amber*shine*(c+.116)*(1.-smoothstep(.021,.812,day))*(1.-smoothstep(444.,888.,d));
}
vec3 villageGround(vec2 p,vec2 r,vec3 c,float grain,float d){
   vec4 site=plotAt(p,r);
   if(site.z<=.0)return c;
   float side=sign(site.w),front=-side*site.x;
   float u=abs(site.y),v=abs(site.x);
   if(front< -14.6||u>16.)return c;
   float age=fract(site.z*.7173);
   float fine=1.-smoothstep(67.,205.,d);
   float s=noise(p*.581);
   float n=noise(p*.164);
   float garage=1.-step(.5,abs(mod(site.z,3.)-1.));
   float branch=mod(floor(site.z/8.),2.)>.5?-1.:1.;
   float t=smoothstep(4.4,16.61,front);
   float fork=mix(branch*7.83,.0,t);
   float footpath=abs(site.y-.673*(2.*n-1.)*smoothstep(8.2,15.,front));
   float track=abs(site.y-fork);
   float edge=mix(footpath,min(footpath,track*.91),garage);
   edge+=.287*grain+.18*(s-.5)+.126*(n-.5);
   float band=smoothstep(4.4,5.3,abs(site.w));
   float lane=(1.-smoothstep(1.34,2.239,edge))*smoothstep(3.,5.,front)*band;
   float plotEdge=max(u-12.76,-front-11.41);
   float border=1.-smoothstep(.0,2.1,plotEdge+(n-.5)*1.86);
   float lawn=border*smoothstep(8.,11.,abs(site.w));
   float clipper=sin((mod(site.z,2.)<.5?front:site.y)*2.47);
   float mowing=.982+.111*(s-.5)+.023*clipper*fine+.062*(n-.5);
   vec3 grass=mix(vec3(.303,.381,.161),vec3(.456,.529,.219),age);
   if(d<78.){
     float flex=.357*noise(p*3.91)+.365*noise(p*10.72)+.231*noise(p*49.)+.048*noise(p*94.);
     grass*=1.+(.64*(flex-.5)+.083*clipper+.137*(s-.48))*(1.-smoothstep(41.,78.,d));
   }
   grass*=mowing*lawnFibre*(1.+.944*grain);
   float wall=max(u-5.71,v-4.642);
   float fence=1.-smoothstep(.5,1.9,abs(plotEdge));
   float bed=1.-smoothstep(.19,1.18,wall-.31*(s-.5));
   float base=mix(.94,.59,max(fence*.69,bed));
   c=mix(c,grass*base,lawn*(.632+.264*fine));
   vec3 gravel=vec3(.482,.386,.293)*(.86+.19*n+.22*s);
   if(fine>.001)gravel=mix(gravel,groundTex(gravel_road,p,3.115).rgb,fine*.894);
   float tyre=1.-smoothstep(.081,.268,abs(edge-.781));
   gravel*=.94+.134*tyre*(.54+.46*n);
   c=mix(c,gravel,lane);
   // Farther from the shadow camera, project the roof and garage onto
   // the garden. Keep their density stable as the 3D model appears.
   vec2 light=sun.xz/max(.278,sun.y);
   vec2 shade=abs(site.xy+light*3.25)-vec2(4.9,5.9);
   float occlusion=1.-smoothstep(-.33,2.6,max(shade.x,shade.y));
   vec2 workshop=abs(vec2(front-.36,.0)+vec2(.0,site.y-7.83*branch))-vec2(3.56,2.46);
   float footprint=1.-smoothstep(.14,1.9,max(workshop.x,workshop.y));
   occlusion=max(occlusion,footprint*garage);
   c*=1.-.39*occlusion*day*smoothstep(62.,124.,d)*(1.-storm*.71);
   return c;
}
vec3 yardGround(vec2 p,vec3 c,float grain,float distance){
   vec2 yard=vec2(p.x,p.y-home);
   if(distance>328.||abs(yard.x-31.)>40.||abs(yard.y+48.)>62.)return c;
   float drift=noise(yard*.132);
   float scatter=noise(yard*.783);
   float dirt=noise(yard*3.565);
   float rough=drift*2.27+scatter*1.821+dirt*.639+grain*3.432-2.363;
   vec2 house=abs(yard-vec2(32.,-37.));
   vec2 barn=abs(yard-vec2(40.,-76.));
   float lawn=length(max(house-vec2(4.42,5.36),vec2(0.)));
   float verge=length(max(barn-vec2(8.16,10.),vec2(0.)));
   float grass=1.-smoothstep(4.,16.,lawn+rough*2.);
   float fold=1.-smoothstep(2.,15.,verge+rough);
   float cut=sin((yard.y*.84-yard.x*.31)*3.14);
   float dryness=smoothstep(.078,.91,drift+.164*scatter);
   vec3 green=mix(vec3(.282,.353,.118),vec3(.549,.539,.216),dryness);
   green*=lawnFibre*(.876+.229*scatter+.061*cut+.781*grain+.107*(dirt-.5));
   vec2 hose=yard-vec2(43.61,-42.087);
   float garden=1.-smoothstep(.0,1.74,length(max(abs(hose)-vec2(3.35,2.176),vec2(.0)))+rough*.108);
   float walking=1.-smoothstep(.0,1.36,length(max(abs(yard-vec2(32.,-48.89))-vec2(4.29,.8),vec2(.0)))+rough*.394);
   float wall=length(max(house-vec2(5.34,4.38),vec2(.0)));
   float shade=.6+.4*smoothstep(.0,1.41,wall);
   float wash=1.-smoothstep(.26,.95,wall+rough*.169);
   vec3 loam=vec3(.336,.248,.144)*(.756+.26*drift+.32*dirt+1.15*grain);
   float pens=length(max(abs(yard-vec2(25.12,-64.49))-vec2(2.4,1.44),vec2(.0)));
   float trough=1.-smoothstep(.0,2.46,pens+rough*.38);
   float fade=1.-smoothstep(143.,328.,distance);
   c=mix(c,green,fade*max(grass*.79,fold*.824));
   float worn=max(max(wash,walking*.481),max(garden*.772,trough*.85));
   c=mix(c,loam,worn*fade);
   c*=shade*(.67+.33*smoothstep(.0,1.34,length(max(barn-vec2(7.36,10.424),vec2(0.)))));
   c*=.793+.207*smoothstep(.04,.69,pens);
   return c;
}
vec3 driveway(vec2 p,vec3 c,float grain,float distance){
   vec2 yard=vec2(p.x,p.y-home);
   if(distance>380.||abs(yard.x-20.)>31.||abs(yard.y+36.)>39.)return c;
   vec4 s=texture2D(track,(${farmOffset}+clamp((yard+vec2(12.,76.))*4.,vec2(.5),vec2(255.5,319.5)))/${paper});
   float lane=s.r*8.;
   if(lane>3.8)return c;
   vec3 gravel=groundTex(gravel_road,p,3.76).rgb;
   float wear=noise(yard*.39);
   float drift=noise(yard*1.783);
   float erosion=noise(yard*6.724);
   float edge=lane+.792*(gravel.r-.4)+.72*grain+.478*(drift-.5)+.341*(wear-.5)+.137*(erosion-.5);
   float rut=1.-smoothstep(.175,.512,abs(mix(lane,edge,.364)-.835));
   float fade=1.-smoothstep(192.,380.,distance);
   float shoulder=1.-smoothstep(1.498,2.477,edge);
   vec3 gravelColor=gravel*vec3(1.137,1.176,1.178);
   gravelColor*=.847+.206*rut+.214*(wear-.5)+.263*(drift-.5)+.158*(erosion-.5)+.613*grain;
   if(distance<47.){
      vec2 circular=s.gb*2.-1.;
      float travel=atan(circular.y,circular.x)*2.22817;
      float trampled=(s.a-.5)*5.236;
      float across=abs(trampled)-.859+.028*(erosion-.5)+.111*(gravel.r-.4);
      float px=max(fwidth(uvw.x),fwidth(uvw.y));
      float clarity=1.-smoothstep(.032,.182,px);
      float zig=abs(across)*4.681+.24*step(.0,across)+.164*(erosion-.5);
      float tread=abs(fract(travel+zig+.032*drift)-.5);
      float nicks=(1.-smoothstep(.104,.183+px,tread));
      float rise=1.-smoothstep(.024,.101+px,abs(tread-.24));
      float imprint=(1.-smoothstep(.142,.192+px,abs(across)))*clarity;
      imprint*=smoothstep(.49,.855,length(circular))*smoothstep(.167,.817,erosion+.612*wear);
      imprint*=1.-smoothstep(.018,.121,abs(lane-abs(trampled)));
      imprint*=1.-smoothstep(26.,47.,distance);
      float mud=smoothstep(.31,.831,storm);
      gravelColor*=1.+imprint*(.084*rise-.189*nicks-.071);
      gravelColor*=1.-mud*(.143+.213*rut);
      gravelColor+=mud*vec3(.106,.12,.121)*rut*smoothstep(.37,.773,wear)*(1.-nicks*clarity);
      vec3 fines=groundTex(gravel_road,p,1.21065).rgb;
      gravelColor*=1.+(fines-.396)*.714*clarity;
   }
   float center=(1.-smoothstep(.019,.58,edge))*smoothstep(.007,.87,drift*.391+wear*.749);
   float weight=.19+.779*shoulder+.127*wear-.291*center;
   return mix(c,gravelColor,fade*clamp(weight,.0,1.)*(1.-smoothstep(1.887,2.892,edge)));
}
uniform highp sampler3D cloudNoise;
uniform bool motionSurvey,motionTowns;
uniform float volume;
float cloudCover(vec2 p, float h){
  if(volume<.5||(fast&&!motionSurvey)||storm>.738)return 1.;
  // Project the broad weather field onto the ground in survey metres.
  vec2 at=p+sun.xz*vec2(R/13490.,1.)*(1510.-h)/max(.371,sun.y);
  float phi=at.x/R-clock*.000245;
  vec3 q=vec3(13490.*sin(phi),-13490.*cos(phi),at.y-1.14*clock);
  vec3 a=textureLod(cloudNoise,q*vec3(.000035,.000035,.000039),.0).rgb;
  vec3 b=textureLod(cloudNoise,q*.000126+.348,.0).rgb;
  vec3 c=textureLod(cloudNoise,q*.000423+vec3(.13,.35,clock*.001),.0).rgb;
  float weather=smoothstep(.08,.93,storm);
  float density=.428*a.r+.452*b.r+.12*b.g+.106*(a.b-.5)+.184*(.56*c.r+.44*c.g-.5);
  float shadow=smoothstep(.516-.226*weather,.692-.256*weather,density);
  return 1.-.418*shadow*day*(1.-smoothstep(.51,.738,storm));
}
vec3 winterTreeTint(vec3 c,vec2 p,float density,float meadow){
  vec3 foliage=mix(vec3(.194,.311,.137),vec3(.419,.231,.064),autumn(p)*.72);
  return mix(c,foliage,.67*meadow*(1.-density));
}
vec3 canopyUV(vec2 p){
  // The number of repeats around the hoop must be an integer.
  vec2 u=vec2(246.*p.x/C,-p.y/383.121);
  // At 313 cycles the old warp could reverse the U axis on a hill.
  // The new warp has a positive area Jacobian throughout the forest.
  float az=p.x*(6.283185307/C);
  vec2 drift=.051*vec2(sin(111.*az+sin(p.y*.0041)),cos(p.y*.0061+.74*cos(91.*az)));
  drift+=.128*vec2(cos(23.*az+p.y*.0017),sin(17.*az+.001353*p.y));
  return texture2D(canopy,u+drift).rgb;
}
vec3 wooded(vec3 c,vec2 p,vec2 relief,float n,vec3 clumps,float dist,float d){
  float density=smoothstep(.462,.625,relief.y+.094*(n-.5));
  float hedges=smoothstep(.16,.65,n)*(1.-smoothstep(15.,29.,dist));
  float mask=mix(density,1.,clamp(hedges*.64,.0,.99));
  float fine=1.-smoothstep(5900.,13400.,d);
  float amount=(1.-smoothstep(285.,529.,relief.x))*smoothstep(1.,15.,relief.x)*smoothstep(6.,9.7,dist);
  vec3 canopyColour=winterTreeTint(c,p,mask,clumps.b);
  float sky=mix(clumps.g*2.-1.,clumps.r*2.-.82,mask);
  float pasture=smoothstep(.12,.96,n+.02)*(1.-smoothstep(.505,.75,c.g));
  float weight=amount*fine*smoothstep(190.,650.,d)*mix(.35+.69*pasture,1.,mask);
  return mix(c,canopyColour*(1.+sky*.94),weight);
}
vec3 aerial(vec2 p){
 vec2 coords=.5+vec2(p.x/C,-p.y/100000.);
 vec3 c=texture2D(biomes,coords).rgb;
 return c*vec3(1.12,1.16,1.02);
}
vec3 winter(vec3 c,vec2 p){
 return mix(c,c*vec3(1.28,.85,.67)+vec3(.049,.025,.0),autumn(p));
}
// Far scenery re-samples the real survey instead of interpolating color,
// beaches and streams across large triangles in the outer LOD rings.
vec3 distantLand(vec2 p,vec2 relief,vec2 r,vec2 waypoint,vec3 base,vec3 clumps,vec3 normal,vec3 ray,float d){
 float h=relief.x;
 float pixel=onGround(dFdx(uvw),dFdy(uvw));
 float n=noise(p*.0023);
 float vein=noise(p*.0091);
 float light=noise(p*.00043+clock*.001);
 float shadow=(.83+.249*smoothstep(.18,.66,light))*cloudCover(p,h);
 vec3 c;
 vec3 emission=vec3(0.);
 vec3 up=normalize(vec3(-vPos.x,R-vPos.y-eye.y,0.));
 if(h<=.0){
   c=highWater(p,h,up,ray,d,n,vein,light);
   c=lakeCrossing(c,p,waypoint,pixel,d);
 }else{
   if((d<6300.&&h<341.)||(fieldAtlas&&h<358.&&h>3.&&relief.y<.65&&pixel<121.&&d<53940.)){
     vec2 q=fieldGrid(p);
     float k=fieldID(q), road=min(min(abs(waypoint.x),abs(waypoint.y)),laneHit.x+1.375);
     if(d<6300.)base=cultivation(base,p,q,k,h,relief.y,road,d,clumps);
     if(fieldAtlas)base=smallholding(base,relief,q,k,road,n,vein,clumps,pixel,d);
   }
   c=winter(base,p);
   c=wooded(c,p,relief,vein,clumps,min(min(abs(waypoint.x),abs(waypoint.y)),laneHit.x+1.375),d);
   c*=.87+.21*vein+.076*noise(p*.061);
   float snow=frost(h+72.*(vein-.5)+58.*(n-.5));
   vec3 rough=vec3(.404,.428,.4)*(.77+.31*vein+.15*n);
   c=mix(c,rough,smoothstep(242.,458.,h));
   c=mix(c,vec3(.804,.867,.942)*(.855+.172*vein+.06*n),snow*.99);
   c=mix(c,vec3(.672,.602,.411),1.-smoothstep(.3,4.6,h+2.*(vein-.37)));
   vec2 coord=abs(r);
   float dist=min(min(abs(waypoint.x),abs(waypoint.y)),laneHit.x+1.375);
   float road=fieldAtlas?windrow(dist,5.62,clamp(pixel+2.392,4.768,58.)):(1.-smoothstep(1.9,10.,dist));
   float habitat=step(.5,siteAt(floor((p-r)/vec2(X,Z)+.5)/64.+.5078125).r);
   float center=length(r*vec2(.96,1.09));
   float density=1.-smoothstep(.41,1.,center/(329.+(n-.4)*223.+127.*vein));
   float city=density*habitat;
   float street=hash(floor(p/40.));
   float spots=hash(floor(p/20.));
   // Rural roofs and tree lines fall on the staggered lots beside the
   // north-south roads. Finer buildings are streamed on approach.
   vec4 plot=plotAt(p,r);
   float suburb=.0;
   if(plot.z>.0){
      vec2 wall=abs(plot.xy)-vec2(4.71,5.716);
      float width=clamp(.000621*d,.97,11.);
      suburb=1.-smoothstep(-width,width,max(wall.x,wall.y));
      float path=(1.-smoothstep(1.26,3.65,abs(plot.y)))*step(sign(plot.w)*plot.x,1.);
      c=mix(c,vec3(.449,.410,.343),path*.419);
      c*=1.-.24*suburb;
   }
   float trees=(1.-smoothstep(9.8,26.4,dist))*smoothstep(4.7,9.1,dist);
   c=mix(c,vec3(.119,.204,.083)*(.51+1.46*clumps.r),trees*.68);
   if(habitat>.5&&max(coord.x,coord.y)<465.){
     vec2 yard;
     vec3 tower=buildingAt(p,r,yard);
     vec2 footprint=.5*tower.xy;
     if(tower.z>254.5){
       float bank=round(tower.x*8.);
       float level=2.+floor(tower.y*7./32.);
       if(bank==3.)yard.y=abs(yard.y)-9.373;
       else yard.y-=bank==1.?9.373:-9.373;
       footprint=vec2(18.933,5.416);
       tower.z=level*3.21+1.421;
     }
     float built=step(1.,tower.z)*(1.-step(249.,tower.z));
     float zone=hash(floor((p-yard)/vec2(64.,56.)+.5));
     vec3 roof=mix(vec3(.663,.584,.531),vec3(.423,.497,.52),zone);
     vec2 top=abs(yard)-footprint;
     float edge=max(top.x,top.y);
     float aa=clamp(.00039*d,.8,8.39);
     float cap=1.-smoothstep(-aa,aa,edge);
     float hood=1.-smoothstep(-7.,-2.,edge);
     roof*=.79+.241*spots+.312*hood;
     cap*=fast&&!motionTowns?smoothstep(1174.,2311.,d):smoothstep(6840.,10480.,d);
     vec2 lightDir=sun.xz/max(.265,sun.y);
     float track=1.-smoothstep(3.6,7.32,min(32.-abs(yard.x),28.-abs(yard.y)));
     vec3 hard=mix(vec3(.281,.356,.191)*(.69+.64*clumps.r),vec3(.272,.271,.268),track);
     vec2 ds=abs(yard+lightDir*min(13.17,tower.z*.42))-footprint;
     float shade=1.-smoothstep(-1.7,4.61,max(ds.x,ds.y));
     hard*=1.-.392*shade*built*day*(fast&&!motionTowns?smoothstep(1580.,3520.,d):smoothstep(7440.,14440.,d));
     hard=mix(hard,roof,cap*built);
     city=max(.37*city,built);
     c=mix(c,hard,city*(.87+.13*street));
   }
   c=mix(c,mix(vec3(.365,.331,.298),vec3(.694,.611,.54),spots),suburb*.91);
   c=mix(c,vec3(.408,.406,.376),road*.78);
   float sparkle=step(.37,spots)*suburb;
   float traffic=road*(.025+.071*spots)*(.27+.73*city);
   vec3 tint=mix(vec3(1.,.514,.216),vec3(1.,.858,.625),street);
   emission=tint*(traffic+sparkle*.47)*(1.-day)*(1.-smoothstep(6740.,26700.,d));
   if(habitat>.5&&h>1.){
      vec2 ward=floor((p-r)/vec2(X,Z)+.5);
      c=boulevardFar(c,boulevards(ward,r,d),p,r,d,emission);
   }else if(h>1.&&abs(r.y)<276.&&d<20000.){
      vec2 cell=floor((p-vec2(laneShift(p.y),0.))/vec2(X,Z)+.5);
      c=millLong(c,p,r,cell,d,pixel,emission);
   }
   c*=hillLight(p,up,d,h,clumps.r);
 }
 return lit(c*shadow)+emission;
}
`
