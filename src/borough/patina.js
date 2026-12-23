import { racingUniforms, drawSloop, rigNormals, rigChoice, fleetColour, rigPaint } from './gardens/rig.js'
import { windDrive, axles } from './gardens/bearing.js'
import { gantryVertex } from './gardens/hoist.js'
import { pitches } from './gardens/fair.js'
import { lux } from './gleam.js'
import { streetProjection } from './bitumen.js'
export const S = Object.freeze({
  red: 80,
  amber: 81,
  green: 82,
  pedestrian: 83,
  tens: 84,
  units: 85,
  stopA: 86,
  stopB: 87,
  cross: 88,
  name: 89,
  limit: 90,
  banner: 91,
  push: 92,
  tram: 93,
  foundry: 94,
  species: 95,
  request: 96,
  trust: 97,
  collection: 98,
  cycle: 99,
  waste: 100,
  park: 101,
  box: 102,
  glaze: 103,
  frost: 104,
  petals: 105,
  coat: 106,
  stack: 107,
  cells: 108,
  skylight: 109,
  louver: 110,
  staves: 111,
  city: 112,
  cityLight: 113,
  dashboard: 114,
  woodcut: 115,
  marble: 116,
  porcelain: 117,
  plaza: 118,
  optic: 119,
  vine: 120,
  bloom: 121,
  lotus: 122,
  cotton: 123,
  merchant: 124,
  fare: 125,
  enamel: 126,
  bunting: 127,
  casting: 133,
  standard: 134,
  moon: 135,
  seam: 136,
  lattice: 137,
  gable: 138,
  target: 139,
  control: 140,
  clap: 141,
  duck: 142,
  burgee: 143,
  race: 144,
  mainsail: 145,
  jib: 146,
  boom: 147,
  buoy: 148,
  beacon: 149,
  playbill: 150,
  gamescore: 151,
  tessera: 152,
  staunton: 153,
  enamelling: 154,
  washing: 155,
  petal: 156,
})

export const civicVaryings = `
centroid varying vec4 brush,profile;
centroid varying vec2 tex;
centroid varying vec3 castNormal,plot;
flat varying vec4 signals,choice;
`
export const outdoorVertex =
  streetProjection +
  civicVaryings +
  `
attribute vec4 tint,facet,siting,stretch,detail;
attribute vec3 roundNormal;
uniform float rentedCycle,marketHour,cloth;

uniform sampler2D trafficPhase;
uniform vec4 gantry[4];
${racingUniforms}
void main(){
   float sn=sin(siting.w),cs=cos(siting.w);
   mat2 turn=mat2(cs,-sn,sn,cs);
   vec3 at=position*stretch.xyz;
   if(tint.w==129.||tint.w==130.){
     float theta=marketHour*(tint.w==129.?.5235987756:6.28318531);
     float s=sin(theta),c=cos(theta);
     at.xy=mat2(c,-s,s,c)*at.xy;
   }
   ${gantryVertex}
   ${windDrive}
   ${drawSloop}
   if(stretch.w==-3.){
      float l=cos(detail.y),t=sin(detail.y);
      at.yz=mat2(l,-t,t,l)*at.yz;
   }
   if((stretch.w==-4.&&cloth==detail.w)||(stretch.w==-5.&&cloth!=detail.w)){gl_Position=vec4(2.,2.,2.,1.);return;}
   if(stretch.w==-2. && rentedCycle==detail.w){gl_Position=vec4(2.,2.,2.,1.);return;}
   if(stretch.w==-1.||stretch.w==-2.)at.y+=dot(at.xz,detail.xy);
   if(tint.w==38.||tint.w==105.){
      float drift=sin(4.19*at.x+3.14*at.z+detail.z*13.+clock*2.41);
      at.x+=drift*(.027+.036*storm)*smoothstep(.51,1.01,at.y);
   }
   if(tint.w==120.||tint.w==121.){
      float f=clock*2.82+siting.x*1.072+siting.z*.962;
      float q=(.021+storm*.047)*smoothstep(.023,.71,abs(at.y));
      at.x+=q*(sin(f)+.361*cos(2.47*f+at.x*2.5));
      at.z+=q*.572*cos(f*.802+clock*1.31);
   }
   if(tint.w==123.||tint.w==127.){
      float flutter=clock*2.7+at.x*4.72+siting.z*.642;
      float reach=1.-smoothstep(2.271,2.682,at.y);
      if(tint.w==127.)reach=1.-uv.y;
      at.z+=reach*(.037+.086*storm)*sin(flutter);
      at.y+=reach*(.012+.019*storm)*sin(1.39*flutter);
   }
   if(tint.w==155.){
      float waist=-.147+.0091875*position.x*position.x;
      float drop=max(.0,waist-position.y);
      float phase=clock*1.787+detail.x*52.6-position.x*1.673+drop*.722;
      float pull=(.097+.122*storm)*drop;
      float billow=sin(phase)+.248*cos(phase*1.96);
      at.z+=pull*billow;
      at.x+=.174*pull*cos(phase*.811);
      at.y+=.335*pull*billow*billow;
   }
   if(tint.w==91.){
      float breeze=1.+.91*storm;
      float swell=sin(at.y*4.28+siting.x*.351+siting.z*1.2+clock*2.62);
      float flutter=sin(at.x*19.21+at.y*3.271+clock*3.131);
      at.x+=breeze*(.056*swell+.011*flutter)*smoothstep(.0,.51,5.23-at.y)*smoothstep(.0,.56,at.y-3.28);
   }
   if(tint.w==134.||tint.w==143.){
      float u=uv.x,v=uv.y;
      float t=clock*2.394+storm*.814*sin(clock*.673)+detail.w*1.234;
      float a=1.097+.867*storm+.392*sin(t*.312);
      float roll=t-u*10.79+sin(v*5.43+u*1.51+t*.339)*.479;
      float small=sin(2.167*roll+v*7.12);
      at.z+=u*a*(.263*sin(roll)+.07*small+.179*sin(.44*t+u*3.12));
      at.x-=u*(.312+.106*sin(.64*t)+.047*small);
      at.y+=u*(-.588+.123*cos(roll+.71)+.052*small+.214*storm);
   }
   at.xz=turn*at.xz;
   plot=at+siting.xyz;
   if(!casting){
     brush=tint;
     tex=uv;
     profile=facet*vec4(1./1024.,1./1024.,1./4096.,1.);
     castNormal=tint.w==133.?roundNormal:roundNormal/stretch.xyz;
     if(stretch.w==-3.) {
       float l=cos(detail.y),t=sin(detail.y);
       castNormal.yz=mat2(l,-t,t,l)*castNormal.yz;
     }
     ${axles}
     ${rigNormals}
     castNormal.xz=turn*castNormal.xz;
     signals=vec4(0.);
     if((tint.w>=80.&&tint.w<88.)||tint.w==96.)signals=floor(texture2D(trafficPhase,vec2((stretch.w+.5)/1024.,.5))*255.+.5);
     choice=detail;
     ${rigChoice}
   }
   vec3 delta=(modelMatrix[3].xyz-eye)+plot;
   streetscape(delta);
}
`
export const enamelSampling = `
${lux}
uniform sampler2D streetAtlas,letterpress,cityAtlas;
uniform sampler2D terraceLight;
uniform float gardenHeight;
uniform vec3 liftReadout;
vec3 namePlate(float id,vec2 u) {
   vec2 base=vec2(mod(id,4.)*512.,floor(id*.25)*128.);
   vec2 coord=(base+vec2(7.)+vec2(498.,114.)*vec2(u.x,1.-u.y))*(1./2048.);
   return texture2D(streetAtlas,vec2(coord.x,1.-coord.y)).rgb;
}
vec3 signTile(float id,vec2 u) {
   vec2 base=vec2(mod(id,8.)*256.,1152.+floor(id*.125)*256.);
   vec2 coord=(base+vec2(7.)+242.*vec2(u.x,1.-u.y))*(1./2048.);
   if(id>=24.)coord.y=(1920.+(coord.y*2048.-1920.)*.5)/2048.;
   return texture2D(streetAtlas,vec2(coord.x,1.-coord.y)).rgb;
}
vec3 lamps(float m,vec2 uv,vec3 n,vec3 I,float d){
   bool warn=m>=86.;
   bool on=warn ? (mod(signals.w,2.)>.5 && (fract(clock*1.12)<.5)==(m==86.)):signals.x==m-80.;
   vec3 pigment=(warn||m==80.)?vec3(1.,.041,.008):m==81.?vec3(1.,.485,.011):vec3(.018,.993,.629);
   float r=length(uv-.5)*2.;
   float facing=max(0.,-dot(n,I));
   vec2 led=fract(uv*vec2(17.,19.))-.5;
   float comb=(.28-smoothstep(.241,.416,length(led)))*(1.-smoothstep(7.,19.,d));
   float ridge=1.-smoothstep(.794,.97,r);
   float sunDot=max(.0,dot(sun,reflect(I,n)));
   if(on){
     float energy=.737+ridge*.424+comb*.72+.321*facing;
     return pigment*energy+(1.-r)*vec3(.267,.186,.107)*facing;
   }
   return lit((vec3(.072,.073,.068)+pigment*.074)*(.683+.254*ridge-.32*comb)+pow(sunDot,56.)*.185);
}
vec3 crossNow(float m,vec2 uv,float d){
  vec3 c=vec3(.031,.041,.036);
  float left=signals.z;
  float icon=0.;
  if(m==83.){
    float walk=signals.y;
    if(walk==1.&&fract(clock*1.52)>.54)return c;
    icon=signTile(walk>1.?0.:1.,uv).x;
    if(walk>1.)return c+vec3(.887,1.093,1.05)*icon;
  }else if(left>0.){
    float digit=m==84.?floor(left*.1):mod(left,10.);
    if(m==84.&&digit<1.)return c;
    icon=signTile(2.+digit,uv).x;
  }
  return c+vec3(1.183,.324,.025)*icon;
}
`

const dye =
  pitches
    .map((p, i) => {
      const code = parseInt(p[2].slice(1), 16)
      const c = [(code >> 16) & 255, (code >> 8) & 255, code & 255]
        .map((n) => (n / 255).toFixed(4))
        .join(',')
      return 'j<' + i + '.5?vec3(' + c + '):'
    })
    .join('') + 'vec3(.12,.36,.41)'
export const outdoorSurface =
  civicVaryings +
  enamelSampling +
  `
uniform sampler2D lunation,playbills;
uniform vec4 fairScore;
uniform float marketHour;
vec3 stallColour(float j){return ${dye};}
${fleetColour}
vec3 shopMark(vec2 p,vec2 origin,vec2 extent){
   return texture2D(cityAtlas,(origin+mix(vec2(6.),extent-6.,vec2(p.x,1.-p.y)))*vec2(1./2048.,-1./4096.)+vec2(0.,1.)).rgb;
}
void main(){
   float m=floor(brush.w+.5);
   float d=length(vPos);
   vec3 I=vPos/max(d,.00001);
   vec3 N=cross(dFdx(vPos),dFdy(vPos));
   if(dot(castNormal,castNormal)>.033)N=castNormal;
   N=normalize(N);
   if(dot(I,N)>.0)N=-N;
   vec2 scale=max(vec2(.0006),profile.xy);
   vec2 coords=clamp(m==91.?tex:tex/scale,vec2(.001),vec2(.999));
   if(m==114.){
      vec2 uv=vec2(6.,1.)*tex;
      float column=min(5.,floor(uv.x));
      float val=column<2.?liftReadout.x:column<5.?liftReadout.y:liftReadout.z;
      float divider=column<2.?1.-column:column<5.?4.-column:0.;
      float limit=divider>1.5?100.:divider>.5?10.:1.;
      float digit=mod(floor(val/limit),10.);
      vec2 glyph=vec2(fract(uv.x),uv.y);
      float on=signTile(2.+digit,glyph).x;
      float blank=(val<limit&&limit>1.)?.0:1.;
      vec3 glow=mix(vec3(.039,.074,.077),vec3(.551,1.18,.92),on*blank);
      finish(atmos(glow,vPos),1.);return;
   }
   if(m==96.){
     float status=floor(signals.w*.5);
     vec3 colour=status>1.5?vec3(.01,1.16,.652):status>.5?vec3(1.22,.438,.01):lit(vec3(.103,.078,.049));
     finish(atmos(colour,vPos),1.);
     return;
   }
   if(m>=80.&&m<=87.){
      vec3 em=m>=83.&&m<=85.?crossNow(m,coords,d):lamps(m,tex,N,I,d);
      finish(atmos(max(em,vec3(.008)),vPos),1.);
      return;
   }
   float incidence=clamp(dot(N,sun),.0,1.);
   float brow=clamp(1.1+.51*N.y,.0,1.217);
   float fresnel=pow(1.-clamp(-dot(N,I),.0,1.),3.);
   float shade=streetShade(plot,N,d);
   float dark=1.-smoothstep(.17,.813,day);
   vec3 base=brush.rgb*(.48+.52/max(.32,profile.z));
   vec3 emission=vec3(.0);
   float fleck=0.;
   if(d<36.){
      vec2 spot=tex*62.+plot.y*.339;
      fleck=(noise(spot)-.5)*(1.-smoothstep(6.,36.,d));
      // Dirt at seams and a fine polished edge on manufactured parts.
      if(profile.w==2.){
        vec2 margin=.5*scale-abs(tex-scale*.5);
        float dist=min(margin.x,margin.y);
        float line=(1.-smoothstep(.0007,.006,dist))*(1.-smoothstep(8.,31.,d));
        base*=1.+.172*line-.216*exp(-dist*59.);
        base+=.047*line;
      }
   }
   float spec=.023;
   vec3 baseHue=vec3(1.);
   if(m==1.||m==2.||m==3.||m==18.||m==15.){
      bool copper=m==2.||m==3.;
      base*=.927+.174*noise(plot.xz*1.213+plot.y*.795)+.137*fleck;
      if(copper)baseHue=vec3(1.,.757,.423);
      spec=(m==18.? .379:copper?.334:.141)+.079*storm;
   }
   if(m==154.){
      vec3 enamel=choice.x<.284?vec3(.217,.312,.296):choice.x<.731?vec3(.243,.239,.226):vec3(.366,.237,.172);
      base*=2.017*enamel*(.872+.251*choice.y+.244*fleck);
      emission+=base*(.078+.093*max(.0,N.y))*day;
      spec=.126+.188*storm;
   }
   if(m==155.){
      float selection=fract(1.183*choice.x+brush.r*6.11);
      vec3 dye=selection<.234?vec3(.874,.375,.212):selection<.48?vec3(.339,.576,.775):
         selection<.61?vec3(.611,.769,.638):vec3(1.092,1.102,1.119);
      base*=dye*(.873+.216*choice.y+.145*fleck-.216*storm);
      emission+=base*(.057+.248*max(.0,-dot(I,sun)))*day;
      spec=.043;
   }
   if(m==156.){
      vec3 dye=choice.x<.226?vec3(.948,1.291,.731):choice.x<.511?vec3(1.129,.153,.191):
        choice.x<.683?vec3(.878,.619,1.621):vec3(1.123,.706,.088);
      base*=dye;
      emission+=base*.243*day;
   }
   if(m==97.||m==98.||m==99.||m==100.||m==101.||m==102.){base=signTile(m-71.,coords);spec=.081;}
   if(m==31.||m==32.){base=texture2D(letterpress,tex).rgb*brush.rgb;spec=.065;}
   if(m==103.||m==106.){
      float shift=choice.z;
      vec3 paint=m==106.?mix(vec3(.072,.191,.273),vec3(.069,.475,.449),shift):
         (shift<.21?vec3(.159,.328,.413):shift<.52?vec3(.657,.151,.062):shift<.84?vec3(.797,.382,.085):vec3(.109,.331,.279));
      spec=.251;
      base=paint*base*1.163;
   }
   if(m==104.){
      base=vec3(.129,.182,.145);spec=.22;
      vec2 u=(coords-vec2(.5,.153))*vec2(2.061,1.401);
      float r=length(u), a=atan(u.x,u.y);
      float arc=(1.-smoothstep(.006,.042,abs(r-.817)))*step(abs(a),1.18);
      float dashes=(1.-smoothstep(.01,.067,abs(fract(a*5.729+.5)-.5)))*step(abs(a),1.18)*step(.714,r)*step(r,.82);
      float line=(1.-smoothstep(.011,.052,abs(u.x*cos(choice.z*2.-1.)-u.y*sin(choice.z*2.-1.))))*step(r,.761);
      base+=(arc+dashes)*vec3(.724,.938,.63)+line*vec3(.967,.262,.058);
   }
   if(m==112.||m==113.){
      base=texture2D(cityAtlas,tex).rgb*brush.rgb;
      spec=.066;
      if(m==113.)emission=base*vec3(1.032,.944,.833)*(.347+.56*dark);
      else emission=base*.275*dark;
   }
   if(m>=123.&&m<=127.){
     vec3 cloth=stallColour(choice.x);
     if(m==123.||m==126.){
       vec3 tone=cloth;
       if(m==123.) {
         float fabric=(.877+.084*noise(tex*216.)+.061*fleck);
         base=mix(vec3(.978,.916,.796),tone,step(-.049,brush.g-brush.r))*fabric;
         emission+=base*(.091+.143*max(.0,-dot(sun,N))+.263*dark);
         spec=.021;
       }else{
         base*=tone;
         spec=.157;
       }
     }else if(m==124.){
       vec2 origin=vec2(mod(choice.x,4.)*512.,2048.+256.*floor(choice.x*.25));
       base=shopMark(tex,origin,vec2(512.,256.));
       emission=base*(.151+.597*dark);
     }else if(m==125.){
       float ix=choice.w;
       vec2 origin=vec2(floor(ix/8.)*512.+128.*mod(ix,4.),2816.+128.*mod(floor(ix*.25),2.));
       base=shopMark(tex,origin,vec2(128.));
       emission=base*(.174+.459*dark);
     }else{
       base*=1.+.11*fleck;
       emission+=.182*base;
     }
   }
   if(m==131.){
     vec2 w=plot.xz*113.;
     if(abs(N.y)<.41)w=vec2((plot.x*.73+plot.z*.827)*110.,plot.y*118.);
     vec2 weave=vec2(w.x+w.y,w.x-w.y);
     float fibre=max(abs(fract(weave.x*.33)-.5),abs(fract(weave.y*.33)-.5));
     float gap=smoothstep(.334,.432,fibre);
     float near=1.-smoothstep(2.38,7.31,d);
     float pattern=step(.76,fract(w.x*.098+abs(fract(w.y*.081)-.5)));
     vec3 rush=base*(.941+near*(.106-.361*gap+.094*fleck));
     base=mix(rush,stallColour(choice.x),.13+near*(pattern*.762-.08));
     spec=.059;
   }
   if(m==132.){
     vec2 q=tex*2.-1.;
     float r=length(q);
     float a=atan(q.y,q.x);
     float irregular=noise(39.*q)*.027+noise(q*6.)*.041;
     vec3 syrup=mix(vec3(.26,.086,.023),vec3(.693,.32,.106),.408+.488*noise(q*4.));
     vec3 caramel=mix(vec3(.674,.367,.157),vec3(.891,.703,.438),smoothstep(.512,.912,r));
     vec3 cream=vec3(.994,.912,.734)*(.882+irregular*2.);
     float u=q.x, v=(q.y+.26)*.867;
     float leaf=.082+(.38+.028*cos(12.*u))*smoothstep(-.27,.348,v);
     float stem=1.-smoothstep(.017,.039,abs(u));
     float vein=abs(fract((v-abs(u)*.43)*5.886+.178)-.5);
     float roll=smoothstep(.12,.374,vein+irregular)+stem;
     float fern=roll*(1.-smoothstep(leaf-.059,leaf,abs(u)))*smoothstep(-.301,-.241,v)*(1.-smoothstep(.44,.576,v));
     float stain=smoothstep(.46,.927,r+irregular);
     float foam=choice.y==0.?.0:choice.y==1.?.44:choice.y==2.?1.:.933;
     float heart=1.-smoothstep(.729,.79,r+irregular+.159*cos(a*2.)+.161*cos(a*3.+1.56));
     float art=choice.y==3.?heart:clamp(fern,.0,1.);
     base=mix(syrup,caramel,foam);
     base=mix(base,cream,art*foam);
     base=mix(base,vec3(.977,.795,.513)*(.81+3.*irregular),smoothstep(.786,.956,r+irregular)*.927);
     spec=.114;
     emission+=base*.21;
   }
   if(m==128.){
     base*=choice.xyz;
     spec=.12;
     emission=base*(.253+dark*.639);
   }
   if(m==115.){
     vec2 q=tex*vec2(1.4,71.16);
     q.y+=2.94*noise(q*vec2(.218,.034));
     float stripe=noise(q)+.426*noise(q*vec2(4.9,1.522));
     base*=.783+.231*stripe+.158*fleck;
     spec=.138;
   }
   if(m==134.){
     vec2 p=tex*2.-1.;p.x*=1.754;
     bool palm=choice.x>.5;
     vec3 field=palm?vec3(.583,.087,.034):vec3(.013,.187,.218);
     vec3 cream=vec3(.964,.867,.637),gold=vec3(.984,.544,.098);
     float r=length(p),t=atan(p.y,p.x);
     float edge=max(abs(p.y),abs(p.x)*.57);
     field=mix(field,cream,(1.-smoothstep(.018,.032,abs(edge-.898))));
     field=mix(field,gold,step(.741,abs(p.y))*step(abs(p.y),.781));
     float ray=pow(max(.0,cos(t*(palm?12.:8.)+.416)),2.);
     float petals=step(r,.392+.31*ray);
     float ring=1.-smoothstep(.019,.036,abs(r-.312));
     base=mix(field,gold,max(petals*step(.373,r),ring));
     base=mix(base,cream,1.-smoothstep(.218,.226,r));
     base*=.924+.132*noise(tex*257.);
     spec=.036;emission=base*(.073+.124*max(0.,-dot(N,sun)));
   }
   if(m==133.){
      // Per-vertex access to the sky, baked into the metal before
      // chasing. Raised areas are bright from handling. The copper
      // greens first in the recesses and in the runs below them.
      float cavity=clamp(tex.y,.0,1.);
      vec2 q=plot.xz+plot.y*vec2(.645,.838);
      float patina=.556*noise(q*3.87)+.256*noise(q*13.31)+.188*noise(q*41.2);
      float run=noise(vec2(dot(plot.xz,vec2(12.77,9.441)),plot.y*2.39));
      float wash=smoothstep(.57,1.011,.86*patina+.281*run+.44*(1.-cavity));
      float rubbed=smoothstep(.63,.934,cavity-.081*patina);
      float edge=pow(1.-max(.0,dot(-I,N)),3.);
      vec3 copper=choice.xyz;
      vec3 verdigris=mix(vec3(.071,.197,.172),vec3(.157,.371,.293),patina);
      base=mix(copper,verdigris,wash*(.89-.61*choice.w))*
        (.143+.872*cavity)*(.814+.296*patina+.221*fleck);
      baseHue=mix(vec3(.564,.848,.737),vec3(1.,.739,.391),rubbed);
      spec=(.043+.137*rubbed+.168*edge+.124*storm)*(.149+.806*cavity);
      emission=base*(.076+.181*dark)+baseHue*(edge*.064*cavity+.041*rubbed*dark);
   }
   ${rigPaint}
   // A moving contact shadow under each chessman. The last three
   // instance channels describe its offset from the tile and strength.
   if(m==152.||m==153.){
     bool slab=m==152.;
     vec2 p=tex-.5;
     vec2 t=slab?plot.xz:vec2(tex.x+choice.w,tex.y+.012);
     float silky=noise(t*13.671);
     float network=t.x*8.+t.y*11.4+3.7*noise(t*2.913)+1.291*noise(t*7.153)+silky*.339;
     float minerals=noise(t*81.3);
     float vein=pow(.5+.5*sin(network),31.);
     base=slab?(brush.r>.51?vec3(.819,.783,.638):vec3(.109,.247,.207)):(choice.x>0.?vec3(.986,.913,.734):vec3(.118,.098,.089));
     base*=.839+.13*silky+.098*minerals+fleck*.139+vein*(slab?-.146:.129);
     spec=slab?.162:.371;
     baseHue=slab?vec3(.74,.81,.763):vec3(.982,.892,.753);
     if(slab){
       vec2 grid=abs(p);
       float edge=max(grid.x,grid.y);
       base*=1.-.491*exp(-(.5-edge)*157.);
       vec2 q=p-choice.yz;
       base*=1.-choice.w*exp(-17.673*dot(q,q));
       float kind=mod(choice.x,16.);
       float cursor=step(15.9,choice.x);
       vec3 halo=mix(vec3(1.,.574,.122),vec3(.14,.74,1.),step(1.5,kind));
       if(kind==3.||kind==6.)halo=vec3(1.,.207,.067);
       float rim=1.-smoothstep(.011,.024,abs(edge-.457));
       if(kind>0.){
         float ring=1.-smoothstep(.017,.03,abs(length(p)-.318));
         float radius=length(p);
         float pip=1.-smoothstep(.083,.094,radius);
         float darkRing=1.-smoothstep(.116,.132,radius);
         if(kind==2.)base*=1.-.947*darkRing;
         float high=kind==2.?pip:kind==3.?ring:rim;
         emission+=halo*(high*1.076+(kind==4.?.126:.207));
         base*=kind==4.?.78:.611;
       }
       emission+=cursor*vec3(.92,1.,.91)*(1.-smoothstep(.012,.025,abs(edge-.401)));
     }else{
       float rim=pow(1.-abs(dot(N,I)),2.);
       float edgeLight=.41*pow(max(0.,dot(N,vec3(-.786,.559,.266))),4.);
       float glint=pow(max(0.,dot(N,vec3(.532,.758,-.371))),13.);
       emission+=vec3(.181,.239,.278)*rim+base*(.014+.179*dark);
       if(choice.x<0.)emission+=vec3(.336,.417,.441)*(edgeLight+.329*glint)+vec3(.011,.017,.022);
     }
     emission+=base*dark*.226;
   }
   if(m==150.||m==151.){
     vec2 tile=tex;
     if(m==151.){
       // Two split-flap numbers over the score board at each net.
       float score=choice.w<.5?(brush.r>.5?fairScore.y:fairScore.x):(brush.r>.5?fairScore.w:fairScore.z);
       float unit=tex.x<.5?floor(score*.1):mod(score,10.);
       if(score<10.)unit=score;
       vec2 h=score<10.?tex:vec2(fract(tex.x*2.),tex.y);
       vec2 p=vec2(mod(unit,5.),floor(mod(unit,10.)*.2));
       tile=vec2(.25,.875)+vec2(.05,-.0625)*(p+mix(vec2(.028),vec2(.972),vec2(h.x,1.-h.y)));
     }
     base=texture2D(playbills,tile).rgb;
     if(m==151.)base*=1.-.66*(1.-smoothstep(.004,.019,abs(tex.y-.51)));
     emission=base*(.08+.447*dark);
     spec=.06;
   }
   if(m==143.){base*=.917+fleck*.174;emission=base*.154;spec=.048;}
   if(m==141.){
     vec2 a=tex*vec2(.347,4.44);
     float h=fract(a.y);
     float v=fract(a.x+floor(a.y)*.471);
     float near=1.-smoothstep(35.,122.,d);
     vec2 w=fwidth(a);
     float lap=(1.-smoothstep(.044,.062+w.y,h))*near;
     float seam=(1.-smoothstep(.0,.009+w.x,v))*near;
     float stain=noise(floor(a)*3.17);
     float vein=noise(a*vec2(2.57,28.123));
     base*=.918+.163*stain-.273*lap-.204*seam+(.046*vein-.157*h)*near+.179*fleck;
     spec=.094+.104*storm;
   }
   if(m==142.){
     float v=tex.x,b=tex.y,edge=min(v,1.-v);
     float ribs=1.-smoothstep(.013,.047,abs(fract(b*12.+.5)-.5));
     float stripe=1.-smoothstep(.009,.016,abs(b-.113));
     stripe+=1.-smoothstep(.007,.012,abs(b-.146));
     float stitch=abs(fract(v*4.+.5)-.5);
     float fold=(1.-smoothstep(.0,.061,stitch))*.116;
     vec3 flax=base*(.791+.157*noise(tex*vec2(23.,123.))+.137*fleck-ribs*.121-fold);
     base=mix(flax,vec3(.641,.162,.059),clamp(stripe+1.-smoothstep(.017,.035,edge),.0,1.));
     float back=max(.0,-dot(N,sun));
     emission=base*(.076+.306*back*day+.041*dark);
     spec=.027;
   }
   if(m==139.){
      vec2 p=abs(tex-.5);
      float r=length(p);
      float ring=1.-smoothstep(.007,.026,abs(r-.29));
      float crossHair=(1.-smoothstep(.023,.039,min(p.x,p.y)))*(1.-smoothstep(.177,.201,r));
      float beam=max(crossHair,ring);
      float stripes=1.-smoothstep(.43,.516,fract(5.*(tex.x+tex.y)));
      float pulse=.93+.07*sin(5.2*clock);
      vec3 c=vec3(.004,.26,.135)*(.811+stripes*.216)*pulse+vec3(.71,1.18,.79)*beam;
      finish(atmos(c,vPos),1.);return;
   }
   if(m==136.){
      float x=tex.y*1.159;
      float ny=fract(x);
      float w=fwidth(x);
      float rim=(1.-smoothstep(.018,.023+w,abs(ny-.053)))*(1.-smoothstep(.121,.366,w));
      float scratch=noise(tex*vec2(2.,22.))*(1.-smoothstep(.0,34.,d));
      float age=.872+.273*noise(floor(x)*vec2(4.,19.)+.012*tex.x);
      base*=age+.141*scratch-.273*rim+.217*fleck;
      spec=.222+rim*.214+.147*storm;
   }
   if(m==137.){
      vec2 u=vec2((plot.x+plot.z)*2.05,plot.y*1.867);
      vec2 wid=clamp(fwidth(u),.001,.281);
      vec2 joint=abs(fract(u)-.5);
      vec2 t=smoothstep(.446-wid*.61,.457+wid*.53,joint);
      float rib=max(t.x,t.y)*(1.-smoothstep(21.,68.,d));
      float f=noise(floor(u)*4.866);
      float blur=noise(u*vec2(17.5,5.75));
      float quality=.631+.262*f+.087*blur+.144*fleck;
      base*=quality;
      base=mix(base,vec3(.081,.094,.097),rib);
      float brightness=.298+.683*dark;
      emission=vec3(.966,.612,.293)*brightness*mix(.674,.241,step(.627,f))*(1.-rib)*(.05+.951*dark);
      spec=.437-.376*rib;
      baseHue=vec3(.841,.914,1.);
   }
   if(m==138.||m==140.){
     float index=m==138.?choice.w:11.;
     vec2 offset=vec2(mod(index,4.)*256.,3840.+85.*floor(index*.25));
     base=shopMark(tex,offset,vec2(256.,85.));
     emission=base*(.079+.58*dark);spec=.148;
   }
   if(m==135.){
      // One turn per habitat day. LROC albedo over LOLA height.
      vec2 q=vec2(tex.x+.04166667*(marketHour-12.),clamp(tex.y,.009,.991)*.5);
      vec3 albedo=texture2D(lunation,q+vec2(.0,.5)).rgb;
      float h=texture2D(lunation,q).r;
      vec2 u=vec2(1./1024.,.0);
      vec2 slope=vec2(texture2D(lunation,q+u).r-texture2D(lunation,q-u).r,
                      texture2D(lunation,q+u.yx).r-texture2D(lunation,q-u.yx).r);
      vec3 east=normalize(vec3(N.z,.001,-N.x));
      vec3 north=cross(N,east);
      N=normalize(N-2.586*(east*slope.x+north*slope.y)*(1.-smoothstep(9.,29.,d)));
      float glint=.47+.53*dot(N,normalize(vec3(.28,.51,.63)));
      incidence=max(0.,dot(N,sun));
      base=albedo*albedo*(.807+.387*h)*vec3(.98,1.,1.09);
      emission=base*(.161+dark*(.112+glint*.791))+vec3(.142,.21,.36)*fresnel;
      spec=.036;
   }
   if(m==116.){
     vec2 q=plot.xz+plot.y*vec2(1.321,.744);
     float u=noise(q*3.92+.319*noise(q*16.));
     float line=smoothstep(.519,.572,u)-smoothstep(.574,.603,u);
     base*=.881+.181*u-.218*line+.136*fleck;
     spec=.131;
   }
   if(m==117.){
     base*=.957+.121*fleck;
     spec=.167;
   }
   if(m==120.||m==121.){
      float thin=.073*fleck+.367*choice.y+.154*noise(27.*plot.xz+plot.y*14.);
      base*=.698+thin;
      float inner=clamp(-dot(N,sun),0.,1.);
      if(m==121.){
        float f=choice.x;
        vec3 pigment=f<.167?vec3(1.,.97,.82):f<.34?vec3(.883,.32,.359):f<.51?vec3(.85,.654,1.):f<.66?vec3(.525,.481,.934):f<.81?vec3(1.,.623,.134):vec3(1.,.433,.656);
        base*=pigment*1.113;
        emission=base*(.107+.176*day*inner);
      } else {
         float vein=1.-smoothstep(.0,.059,abs(coords.x-.5));
         base*=.877+.089*vein+.13*coords.y;
         emission=base*vec3(.937,1.036,.636)*(.216*inner*day+.057*dark);
      }
      spec=.037+.085*storm;
   }
   if(m==122.){
     float w=.56+.44*coords.x;
     base*=1.02+.126*fleck;
     emission+=base*(.247+.144*w+.058*day);
     spec=.179;
   }
   if(m==119.){
      vec2 q=tex-.5;
      float r=length(q);
      vec3 b=mix(vec3(.026,.084,.112),vec3(.042,.429,.353),smoothstep(.07,.46,r));
      b+=vec3(.376,.231,.711)*smoothstep(.412,.49,r);
      b*=1.-.87*smoothstep(.45,.502,r);
      float pupil=1.-smoothstep(.079,.109,length(q+vec2(.096,.074)));
      b=mix(b,vec3(.015,.032,.042),pupil);
      vec2 w=q-vec2(.165,.211)*I.y;
      float sparkle=1.-smoothstep(.016,.069,length(w-vec2(-.145,.235)));
      base=b;
      emission+=vec3(.629,.891,1.135)*sparkle*(.316+.617*day);
      spec=.571;
      baseHue=vec3(.722,.849,.916);
   }
   if(m==118.){
      vec2 p=plot.xz*vec2(1.097,1.772);
      p.x+=.5*mod(floor(p.y),2.);
      vec2 edge=.5-abs(fract(p)-.5);
      float fall=1.-smoothstep(.054,.278,max(fwidth(p.x),fwidth(p.y)));
      float f=min(edge.x*.911,edge.y*.564);
      float lip=1.-smoothstep(.002,.008,f);
      float w=(.024*noise(p*1.241)+.087*noise(p*8.42)+.061*hash(floor(p))+.077*fleck);
      float joint=fall*(.41*lip-.067*exp(-181.*abs(f-.012)));
      base*=.846+w-joint;
      vec2 q=plot.xz-vec2(191.628,-44.549);
      float r=length(q);
      float border=max(.005,fwidth(r));
      if(r<3.893){
        float f=abs(fract(atan(q.x,q.y)*3.8197186+.5)-.5);
        float rays=(1.-smoothstep(.008,.021+.067*border,f))*fall;
        float band=abs(r-3.418);
        float edge=abs(r-3.668);
        float ring=max(1.-smoothstep(.183,.183+border,band),1.-smoothstep(.013,.013+border,edge));
        float middle=1.-smoothstep(2.581,2.581+border,r);
        base=mix(base,vec3(.161,.284,.251)*(.883+.231*w),ring);
        base*=1.-.132*middle;
        float gleam=max(1.-smoothstep(.014,.014+border,abs(band-.127)),rays*step(1.27,r)*step(r,3.54));
        float tooth=1.-smoothstep(.016,.036,abs(1.71*(r-2.54)+f*.53));
        float gilt=max(max(gleam,tooth),1.-smoothstep(.011,.011+border,abs(r-2.291)));
        base=mix(base,vec3(.779,.529,.264)*(.952+.112*fleck),gilt);
        emission=base*.289*gilt*dark;
      }
      float damp=rainAir.y*(.517+.56*noise(plot.xz*.718));
      base*=1.-.28*damp;
      spec=.045+.138*damp;
   }
   if(m==12.){
      vec2 p=tex*vec2(5.752,4.261);
      p.x+=.5*mod(floor(p.y),2.);
      vec2 edge=.5-abs(fract(p)-.5);
      float lip=1.-smoothstep(.012,.056,min(edge.x,edge.y*.741));
      base*=.783+.276*hash(floor(p))+.231*fleck-.317*lip;
      spec=.106;
   }
   if(m==16.){
      base*=.894+.183*noise(tex*vec2(2.41,13.36)+choice.x)+.213*fleck;
      spec=.137;
   }
   if(m==107.){
      vec2 face=tex*vec2(3.739,13.149);
      face.x+=mod(floor(face.y),2.)*.5;
      vec2 joint=.5-abs(fract(face)-.5);
      float cement=1.-smoothstep(.003,.011,min(.26*joint.x,.076*joint.y));
      float detail=(.7-smoothstep(12.,47.,d)*.7);
      base*=.78+choice.x*.321+detail*(noise(floor(face)*5.13)*.402-.204)+.249*fleck;
      base=mix(base,vec3(.584,.535,.481),detail*cement);
   }
   if(m==108.){
      vec2 u=coords*vec2(5.,2.);
      vec2 cell=u*vec2(6.,10.);
      vec2 a=.5-abs(fract(u)-.5);
      vec2 e=.5-abs(fract(cell)-.5);
      float trace=1.-smoothstep(.007,.036,min(e.x,e.y));
      float joint=1.-smoothstep(.003,.018,min(a.x,1.67*a.y));
      float field=noise(floor(cell)*.758+choice.x);
      float blue=.75+.331*field+.464*choice.z;
      base=vec3(.039,.103,.217)*blue;
      float detail=1.-smoothstep(12.,36.,d);
      base+=vec3(.296,.342,.327)*((trace+.193*step(.945,fract(cell.x*4.)))*detail+1.239*joint*(1.-smoothstep(52.,122.,d)));
      spec=.486;
      baseHue=vec3(.67,.872,1.);
   }
   if(m==109.){
      float channel=noise(floor(tex*vec2(1.471,.827))*13.451+choice.w);
      base*=.422+.293*channel;
      spec=.482;
      emission=vec3(1.,.688,.428)*(.185+.329*channel)*dark*step(.46,choice.z);
   }
   if(m==110.){
      float slat=fract(tex.y*14.7);
      base*=.728+(.64*slat-.275)*(1.-smoothstep(16.,38.,d));
      spec=.083;
   }
   if(m==111.){
      float band=noise(floor(plot.xz*1.939)*1.318);
      vec2 grain=tex*vec2(28.,1.716);
      float stave=fract(tex.x*6.375);
      base*=.696+.393*band+.314*noise(grain)-.291*(1.-smoothstep(.013,.067,stave))*(1.-smoothstep(27.,72.,d));
      spec=.053;
   }
   if(m==105.)base*=choice.z<.34?vec3(1.05,.479,.547):choice.z<.61?vec3(.866,.774,1.03):vec3(1.0,.834,.491);
   if(m==33.)base*=.795+.493*noise(tex*196.);
   if(m==95.){base=signTile(24.+mod(choice.w,4.),coords);spec=.129;}
   if(m>=88.&&m<=94.){
      if(m==88.||m==89.)base=namePlate(m==88.?choice.x:choice.y,coords);
      else{
        float board=m==90.?12.+choice.y:m==91.?19.+mod(choice.x,4.):m==92.?18.:m==93.?17.:23.;
        base=signTile(board,coords);
      }
      if(m==91.){
         float weave=.925+.083*sin(tex.x*22.37+tex.y*4.131)+.129*fleck;
         base*=weave;
      }else{
         spec=.158;
         emission=base*(.216+max(0.,base.g-.61)*.72)*dark;
         shade=mix(shade,1.,.634);
         emission+=base*day*.137;
      }
   }
   if(m==7.||m==31.||m==42.){
      emission=base*(m==42.?1.1:.967*dark)*vec3(1.583,1.24,.779);
      spec=.271;
   }
   if(m==13.){
      vec2 grain=tex*vec2(2.23,57.27);
      grain.y+=1.92*noise(grain*vec2(.27,.095));
      float strand=noise(grain)+.439*noise(grain*vec2(2.91,3.74));
      base*=.874+.179*strand+.094*fleck;
      spec=.071+.081*storm;
   }
   if(m==4.||m==8.||m==14.)base*=.936+.115*noise(plot.xz*1.172+plot.y*.213)+fleck*.259;
   float diffuse=.319+.238*brow+.581*incidence;
   vec3 c=lit(base*diffuse)*shade+emission;
   float terraceY=plot.y-gardenHeight;
   if(terraceY>-.496&&terraceY<8.32&&abs(plot.x-196.)<22.&&abs(plot.z+44.)<21.8){
      vec4 g=texture2D(terraceLight,(plot.xz-vec2(174.,-66.))*(1./44.));
      float h=max(.0,terraceY);
      float contact=g.r*exp(-h*6.436)+.549*g.g*exp(-h*1.354);
      float shadeFloor=1.-.673*min(1.,contact);
      vec3 amber=vec3(1.119,.731,.339)*g.b;
      vec3 blue=vec3(.194,.678,.77)*g.a;
      float dwn=smoothstep(0.,.74,day);
      vec3 local=(.773*amber+blue)*(.084+.916*dark);
      c=(c-emission)*shadeFloor+emission+local*(base*.947+.032)*(.432+.617*shadeFloor)*(1.-smoothstep(1.71,5.41,h));
   }else if(day<.86)c+=lampColour(districtLight(plot.xz),base,.611);
   if(spec>.027&&d<219.){
      vec3 r=reflect(I,N);
      float flash=pow(max(0.,dot(sun,r)),39.+116.*spec);
      vec3 sky=air(r);
      sky*=mix(.248,.963,smoothstep(-.031,.753,r.y));
      c+=spec*baseHue*(sky*(.278+fresnel)+flash*shade*day*(1.-storm*.812));
   }
   finish(atmos(max(c,vec3(.005)),vPos),1.);
}
`
// A traffic mast, for example, can occlude a large area of a close
// dynamic shadow map, but none of the bulbs need per-pixel light there.
export const castSolid = 'void main(){gl_FragColor=vec4(1.);}'
