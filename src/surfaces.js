import { forage } from './valley/forage.js'
import { estuary } from './valley/delta.js'
import { maintenance } from './valley/asphalt.js'
import { alderOffset, paper } from './surveyPaper.js'
// Survey-scale colour stays in landcover. Only the top layer of the
// landscape uses wrapped close-up albedo and normal maps. Derivatives are
// evaluated on unwrapped coordinates before choosing the tile.
export const soilSampler = `
uniform sampler2D soil,roughed;
vec3 grains(int id,vec2 q,vec2 ddx,vec2 ddy,vec3 normal,float streak){
  vec2 tile=vec2(float(id%4),float(3-id/4));
  vec2 uv=(tile+.025+.95*fract(q))*.25;
  vec3 reflectance=textureGrad(soil,uv,ddx*.2375,ddy*.2375).rgb*1.991;
  vec3 tn=textureGrad(roughed,uv,ddx*.2375,ddy*.2375).rgb*2.-1.;
  vec3 N=normalize(normal+vec3(tn.x,.0,tn.y)*streak);
  float key=dot(N,sun)-dot(normal,sun);
  float slope=.796+.214*tn.z;
  float shade=clamp((1.+.63*key)*slope,.369,1.57);
  return clamp(reflectance*shade,vec3(.224),vec3(1.963));
}
`
// Both views use identical gravel and foam along the water line. The
// moving view can omit other terrain layers on the submerged bank.
export const shingle = estuary + forage + `
void applyShingle(inout vec3 c,vec2 p,float h,vec3 n,vec2 terrain,vec2 dx,vec2 dy,float a,float b,float variation,float fade){
    float edge=h+(a-.5)*.46+(b-.5)*.13;
    float wet=1.-smoothstep(.014,.903,edge+.21*sin(h*8.+clock*.81));
    float size=2.614;
    int beach=wet>.681?4:5;
    vec3 sand=grains(beach,terrain/size,dx/size,dy/size,n,.987);
    vec3 base=mix(vec3(.744,.673,.531),vec3(.371,.32,.251),wet)*sand;
    float pebbles=smoothstep(.656,.886,variation+.22*wet);
    if(pebbles>.0){
      int rocks=6;
      vec3 grit=grains(rocks,terrain/1.844,dx/1.844,dy/1.844,n,.772);
      if(a>.56)grit=mix(grit,grains(15,terrain/2.836,dx/2.836,dy/2.836,n,.774),smoothstep(.56,.76,a));
      base=mix(base,grit*vec3(.438,.406,.344)*(1.-wet*.418),pebbles*.952);
    }
    float surf=smoothstep(.0,.536,wet)*pow(max(.0,dot(normalize(-vPos),reflect(-sun,n))),31.);
    base+=vec3(.97,.918,.82)*surf*.416;
    float growth=marsh(p);
    float reach=h+.417*(b-.5)+.317*(a-.5);
    float marshy=smoothstep(.321,.745,growth+.33*(a-.5));
    float stems=smoothstep(-.46,-.11,reach)*(1.-smoothstep(.47,1.226,reach));
    float straw=smoothstep(.043,.91,reach)*(1.-smoothstep(1.99,3.798,reach));
    float root=clamp(stems*marshy+straw*smoothstep(.19,.67,growth),.0,1.);
    float grass=straw*marshy;
    if(root>.0){
      vec3 silt=grains(3,terrain/2.731,dx/2.731,dy/2.731,n,1.03);
      vec3 sediment=mix(vec3(.233,.19,.109),vec3(.395,.371,.176),straw);
      sediment=mix(sediment,vec3(.249,.294,.101),.731*grass);
      float patchiness=root*(.812+.324*b+.212*(silt.r-.918));
      base=mix(base,sediment*silt,clamp(patchiness,.0,.912));
      base*=1.-root*(.063+.178*stems);
    }
    c=mix(c,base,fade*(1.-smoothstep(2.114,4.37,h)));
    c*=1.-.126*root*(1.-fade);
}
void lapping(inout vec3 c,inout float realReflection,vec3 bankBed,vec2 p,float h,float d,vec3 swell,float f,float f1,float f2){
   float detail=1.-smoothstep(86.,441.,d);
   float gust=.043+.037*storm;
   float slow=noise(p*.192+.048*clock);
   float waterLevel=detail*(.073+swell.z+.169*(slow-.45)+gust*sin(1.47*clock+4.3*slow)+.045*f2+.059*f1);
   float depth=waterLevel-h;
   float foamNoise=noise(p*4.198+vec2(.419,-.314)*clock);
   float edge=depth+.029*(foamNoise-.5);
   float feather=.017+.5*min(.3,fwidth(h));
   float submerged=smoothstep(-.015,feather,edge);
   float clearBed=(1.-smoothstep(-.16,1.14,depth))*detail;
   vec3 bed=bankBed*(vec3(.95,1.06,1.158)-vec3(.372,.187,.068)*max(.0,depth));
   c=mix(c,bed,clearBed*(.955-.57*f));
   float aeration=sin(22.26*edge+f2*.97+clock*2.033);
   float broken=smoothstep(.18,.774,foamNoise+.248*f1+.061*aeration);
   float advancing=(1.-smoothstep(.002,.091,abs(edge-.027)))*(.13+broken*.74);
   float lace=(1.-smoothstep(.062,.682,edge))*smoothstep(.634,.982,aeration+.218*f2)*broken;
   float foam=clamp(advancing+lace*.838,.0,.88)*detail;
   c=mix(c,vec3(.781,.861,.86),foam);
   c=mix(bankBed,c,submerged);
   realReflection*=submerged*(1.-foam)*(.416+.584*smoothstep(.0,.44,depth));
}
`
export const roadSurfaces = maintenance + `
void tyreTracks(inout vec3 tar,float road,vec3 n,vec2 local,vec2 anchor,vec2 dx,vec2 dy,float fade,float a,float snow,vec2 p){
    vec3 grain=grains(13,(local+mod(anchor,3.437))/3.437,dx/3.437,dy/3.437,n,.826);
    tar*=mix(vec3(1.),grain,fade*.479);
    float crack=smoothstep(.38,.75,a)*smoothstep(.169,.365,abs(road-2.1));
    tar*=1.-.17*crack*fade;
    if(snow>.01){
      float tyre=smoothstep(.19,.411,abs(abs(road-2.12)-.821));
      vec3 grit=grains(9,p/4.,dx/4.,dy/4.,n,.93);
      tar=mix(tar,vec3(.664,.686,.73)*grit,snow*fade*(.29+.349*tyre));
    }
}
void erodedVerge(inout vec3 c,vec2 p,float d,float h,vec3 normal){
  if(d>115.||h<.062)return;
  vec2 q=trailCoord(p);
  if(min(q.x,q.y)<.501||max(q.x,q.y)>767.)return;
  float edge=texture2D(track,(q+${alderOffset})/${paper}).r*10.-4.;
  if(edge>2.67)return;
  float fade=1.-smoothstep(33.,113.,d);
  vec2 dx=dFdx(uvw),dy=dFdy(uvw);
  vec2 anchor=floor(eye.xz/32.)*32.;
  vec2 local=uvw+(eye.xz-anchor);
  float n=noise(q*.362)+.347*noise(q*.861);
  float a=noise(q*4.133);
  vec2 drift=.082*vec2(noise(q*.498),noise(q*.406+6.74));
  float unit=2.832;
  vec3 path=grains(14,(local+mod(anchor,unit)+drift)/unit,dx/unit,dy/unit,normal,1.119);
  float band=edge+(n-.66)*.287+.212*(a-.5)+.247*(path.r-1.);
  if(band<.63){
    float u=1.324;
    vec3 clay=grains(12,(local+mod(anchor,u))/u,dx/u,dy/u,normal,.894);
    vec3 spots=mix(clay,path,smoothstep(.336,.91,n+.116*(a-.49)));
    float feet=smoothstep(-1.21,-.48,band);
    vec3 worn=vec3(.844,.881,.882)+.132*n+feet*.083;
    c*=mix(vec3(1.),worn*spots,fade*(1.-smoothstep(-.181,.56,band))*.994);
  }
  if(band>-.888){
    float u=2.441;
    vec3 leaf=grains(3,(local+mod(anchor,u)+drift)/u,dx/u,dy/u,normal,1.251);
    float scuff=smoothstep(-.858,.018,band)*(1.-smoothstep(-.187,1.498,band));
    float leafCover=smoothstep(.241,.863,n+.611*(leaf.g-.84)+.28*(a-.5));
    vec3 loam=mix(vec3(.266,.198,.117),vec3(.423,.346,.196),n*.687);
    c=mix(c,leaf*loam,fade*scuff*leafCover*.93);
    c*=mix(vec3(1.),leaf,fade*.226*(1.-smoothstep(.35,2.563,band)));
  }
}
`
export const surfaces =
  soilSampler +
  shingle +
  roadSurfaces +
  `
void dressGround(inout vec3 c,inout vec3 tar,vec2 p,float d,float h,float forest,float fall,
                 float snow,float road,vec3 n,float field){
  if(h< -1.14||d>145.)return;
  float fade=(1.-smoothstep(41.,145.,d))*(1.-smoothstep(.18,.87,fwidth(length(vPos.xz))));
  if(fade<=0.)return;
  // A rotated, low-amplitude drift removes conspicuous repeat axes at
  // grazing angles without stretching small stones and cracks.
  vec2 dx=dFdx(uvw),dy=dFdy(uvw);
  float a=noise(p*.231),b=noise(p*.622);
  float variation=noise(p*.043)+a*.24+b*.16;
  vec2 anchor=floor(eye.xz/32.)*32.;
  vec2 local=uvw+(eye.xz-anchor);
  vec2 terrain=p+.126*vec2(noise(p*.447),noise(p*.34+13.));
  if(abs(p.y-(-25922.))<159.&&abs(p.x-458.)<159.&&h>.01){
    // The winding path, fern beds and steep banks use separate rock,
    // humus and packed soil maps. Switch projection on the steep cuts.
    float stone=1.-smoothstep(.579,.856,n.y);
    float earth=smoothstep(-.016,.055,c.r-c.g);
    float green=1.-earth;
    int id=stone>.51?10:earth>.5?14:2;
    float unit=id==10?3.521:id==14?2.34:3.629;
    vec3 cover=grains(id,terrain/unit,dx/unit,dy/unit,n,.827);
    if(stone>.01){
       vec2 U=vec2(p.x,h)/3.71;
       vec2 V=vec2(p.y,h)/3.83;
       vec3 across=grains(10,U,dFdx(U),dFdy(U),n,.779);
       vec3 along=grains(10,V,dFdx(V),dFdy(V),n,.779);
       cover=mix(cover,mix(across,along,smoothstep(.32,.826,abs(n.x))),stone);
    }
    vec3 pale=grains(earth>.51?12:7,terrain/1.775,dx/1.775,dy/1.775,n,.68);
    cover=mix(cover,pale,max(.0,.548-.537*stone)*variation);
    c*=mix(vec3(1.),cover,fade*.885);
    c=mix(c,c*vec3(1.273,1.19,1.15),green*fade);
    if(h<3.22)c*=mix(vec3(.69,.773,.806),vec3(1.),smoothstep(.0,3.19,h));
    return;
  }
  if(road<4.622){
    tyreTracks(tar,road,n,local,anchor,dx,dy,fade,a,snow,p);
    return;
  }
  if(h<4.4){
    applyShingle(c,p,h,n,terrain,dx,dy,a,b,variation,fade);
    return;
  }
  if(h>277.){
    vec3 rock=grains(11,terrain/6.52,dx/6.52,dy/6.52,n,.74);
    vec3 local=vec3(.38,.369,.344)*rock;
    if(variation>.431){
      vec3 lichen=grains(n.y>.914?7:10,terrain/2.72,dx/2.72,dy/2.72,n,.962);
      local*=mix(vec3(1.),lichen,smoothstep(.43,1.148,variation)*.77);
    }
    if(snow>.001){
      vec3 powder=grains(8,terrain/4.,dx*.25,dy*.25,n,1.327);
      float flakes=noise(p*2.89);
      float coat=smoothstep(.025,.88,snow+(n.y-.924)*.756+(variation-.76)*.248);
      vec3 frost=vec3(.749,.822,.896)*(.904+.077*a+.062*flakes);
      local=mix(local,frost*pow(powder,vec3(.746)),coat);
    }
    c=mix(c,local,smoothstep(277.,371.,h)*fade*.938);
    return;
  }
  float rough=smoothstep(.41,.86,variation);
  float shade=max(forest,fall*.341);
  bool inTrees=shade>.522;
  int id=inTrees?3:(variation>.63?0:1);
  float unit=inTrees?3.842:id==0?3.84:2.832;
  vec3 grass=grains(id,terrain/unit,dx/unit,dy/unit,n,.819);
  vec3 hue=inTrees?mix(vec3(.423,.377,.222),vec3(.515,.324,.142),fall):vec3(.373,.455,.174);
  vec3 pasture=mix(c,hue,inTrees?.414:.163);
  // The verge changes from gravel to a softer compressed margin.
  if(road<7.691){
    vec3 broken=grains(14,terrain/2.773,dx/2.773,dy/2.773,n,.94);
    float fringe=smoothstep(5.37,7.681,road);
    pasture=mix(c,pasture,fringe);
    grass=mix(broken,grass,fringe);
  }else if(inTrees){
    // Windrows of leaves collect on the lee side of damp hummocks.
    // A second tile with a different scale keeps the bright twigs sparse.
    float growth=noise(p*.379)+.27*noise(p*1.34)+.133*noise(p*3.639)-.245*fall;
    float clover=smoothstep(.256,1.09,growth+.39*(grass.g-.949));
    float u=2.082;
    vec3 patchy=grains(0,(local+mod(anchor,u))/u,dx/u,dy/u,n,1.04);
    float green=smoothstep(.324,.784,clover+.17*(b-.5));
    vec3 duff=mix(vec3(.343,.279,.168),vec3(.438,.276,.119),fall);
    vec3 ferns=vec3(.263,.31,.125)*(.83+.237*a+.147*rough);
    vec3 leafCover=mix(duff,ferns,green);
    pasture=mix(pasture,leafCover,.666)*(.777+.391*noise(p*1.91)+.16*rough);
    grass=mix(grass,patchy,.125+.601*green);
    grass=clamp((grass-1.)*1.236+1.,vec3(.123),vec3(2.223));
  }else if(field>.619&&h<222.&&variation<.556){
    vec3 tilled=grains(12,terrain/2.926,dx/2.926,dy/2.926,n,.812);
    float mud=smoothstep(.64,.87,field)*(1.-smoothstep(.238,.556,variation));
    grass=mix(grass,tilled,mud);
    pasture=mix(pasture,vec3(.432,.304,.147),mud*.376);
  }
  c=mix(c,pasture*grass,fade*(.616+.21*shade));
}
`
