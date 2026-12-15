import { pitch, side, reach } from './plate.js'
// Light stone slabs with a dark laid edge, and a second, narrower
// material where brick, gravel or bronze is set into the main walk.
export const civicPaving = `
uniform sampler2D parkGround;
vec2 parkDistance(vec2 u){
  return (texture2D(parkGround,u/${(pitch * side).toFixed(3)}).rg*255.-128.)*${(reach / 127).toFixed(8)};
}
vec3 lawnBase(vec2 path,float block){
  float heavy=block==15.||block==31.?1.:0.;
  vec3 turf=mix(vec3(.29,.38,.211),vec3(.437,.383,.309),heavy);
  vec3 base=mix(turf,vec3(.57,.513,.427),1.-smoothstep(-1.17,1.17,path.x));
  return mix(base,vec3(.493,.344,.252),1.-smoothstep(-1.03,1.03,path.y));
}
vec3 publicPlot(vec2 q,vec2 aa,float large,float rough,float block,float d,vec2 path){
  float m=length(aa);
  float nearLine=1.-smoothstep(.011,.141,m);
  float midLine=1.-smoothstep(.13,.68,m);
  float wear=noise(q*.231+19.7);
  float ra=.57*rough+.071*(wear-.5);
  float seam=min(.845,.003+.55*m);
  float bank=min(path.x,path.y);
  float grit=1.-smoothstep(-seam,seam,bank+.033*ra);
  float mosaic=1.-smoothstep(-seam,seam,path.y);
  float faded=1.-smoothstep(26.,151.,d);
  vec3 turf=buildingPlot(q,aa,large,rough,19.,block,d);
  bool yard=block==15.||block==31.;
  bool crushed=block==23.||block==24.||block==145.||block==149.||block==59.;
  if(yard)turf=mix(turf,vec3(.469,.411,.336)*(.95+rough+.193*(large-.5)),.84);
  // Slight loss of grass at path edges with a little fine grit beyond.
  float edge=(1.-smoothstep(.06,.38,bank+.21*ra));
  turf=mix(turf,vec3(.325,.263,.181)*(.88+ra+wear*.23),.691*edge);
  turf*=1.-.131*exp(-abs(bank)*7.8)*midLine;
  if(grit<=.0001)return turf;
  vec2 p=q+vec2(block*.269,block*.53);
  vec3 sandstone;
  if(crushed){
      vec3 salt=texture2D(gravel_road,p*.22).rgb;
      float foot=1.-smoothstep(.2,1.3,-bank);
      sandstone=mix(vec3(.564,.493,.387),salt*vec3(1.42,1.39,1.17),faded*.575);
      sandstone*=1.+.142*ra+.124*(large-.5)+.084*(wear-.5)-.118*foot;
  }else{
      vec2 tile=vec2(.947,.491);
      p.x+=.4735*mod(floor(p.y/tile.y),2.);
      vec2 stone=floor(p/tile);
      vec2 u=fract(p/tile)-.5;
      vec2 gap=(.5-abs(u))*tile;
      float joint=min(gap.x,gap.y);
      float shade=hash(stone);
      float cut=paintLine(joint,.0047,seam);
      float lip=paintLine(joint-.0091,.0039,seam);
      vec3 cream=mix(vec3(.484,.477,.444),vec3(.642,.571,.481),.784+.16*(large-.5));
      float stripe=1.-smoothstep(.66,.81,fract(stone.y/6.));
      cream=mix(cream,vec3(.462,.496,.482),.237*stripe*midLine);
      sandstone=cream*(.983+.148*(large-.5)+.064*(wear-.5)+.756*ra);
      sandstone*=1.+.117*(shade-.5)*midLine+nearLine*(-.532*cut+.161*lip*sign(gap.x<gap.y?u.x:u.y));
      if(yard)sandstone=mix(sandstone,vec3(.336,.349,.333)*(.87+rough+.18*wear),.822);
  }
  if(mosaic>.0001){
     // Pairs of herringbone pavers, laid in opposite directions.
     vec2 v=mat2(.707,.707,-.707,.707)*q/.118;
     vec2 cell=floor(v);
     float rise=mod(cell.x-cell.y,4.);
     bool across=rise<2.;
     vec2 unit=across?vec2(2.,1.):vec2(1.,2.);
     vec2 anchor=cell-(across?vec2(rise,0.):vec2(0.,3.-rise));
     vec2 gap=min(v-anchor,anchor+unit-v)*.118;
     float line=paintLine(min(gap.x,gap.y),.0046,seam);
     float shade=(hash(anchor)-.5)*(.27+.31*nearLine);
     vec3 fired=mix(vec3(.474,.268,.172),vec3(.648,.475,.353),.48+shade);
     if(block==87.||block==50.||block==129.)fired=vec3(.243,.29,.293)*(.962+.147*shade);
     if(block==149.)fired=vec3(.621,.345,.235);
     if(block==68.)fired=vec3(.228,.393,.321);
     sandstone=mix(sandstone,fired*(1.+.216*(large-.5)+ra+.294*shade*midLine-.518*nearLine*line),mosaic);
  }
  float selvedge=paintLine(path.x+.159,.15,seam)*(1.-mosaic);
  float inlay=paintLine(-path.x-.398,.032,seam)*(1.-mosaic);
  float reveal=paintLine(path.y+.067,.059,seam);
  vec3 stone=vec3(.28,.298,.274)*(.92+ra+.234*(wear-.5));
  sandstone=mix(sandstone,stone,midLine*.87*selvedge);
  sandstone=mix(sandstone,vec3(.791,.636,.397)*(.973+ra),midLine*max(.882*inlay,.714*reveal));
  sandstone*=1.-nearLine*.426*paintLine(bank+.036,.009,seam);
  return mix(turf,sandstone,grit);
}
`
