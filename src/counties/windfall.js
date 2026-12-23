// Sediment stays against the kerb and a lee of fallen leaves builds at
// each tree. The whole blade lives in one small cell. Its silhouette,
// midrib, fold and displaced contact can soften as one at distance.
export const fall = `
void tawny(vec2 key, vec2 trunk, float front, float back, float phase,
           float aa, float d, float mist, float pore,
           inout vec3 stone, inout float relief) {
#ifndef ECONOMY
  if(d>26.) return;
  vec2 p=vec2(dot(key,vec2(.873,.482)),dot(key,vec2(-.482,.873)));
  p*=5.396;
  vec2 id=floor(p);
  float near=1.-smoothstep(9.,26.,d);
  float grit=hash(id+vec2(3.,7.));
  float fog=smoothstep(.41,.73,mist);
  float lip=min(front,back+.046);
  float seep=exp(-max(.0,lip)*2.63);
  float drift=1.-smoothstep(.39,2.432,length(trunk*vec2(.833,1.316)));
  float trace=max(.032+.43*drift,seep*.294)*(.722+.916*fog);
  float warm=.359+.641*phase;
  if(grit>trace*warm+.008) return;
  vec2 col=fract(p)-.5;
  float coin=hash(vec2(id.y+71.,id.x+31.07));
  float roll=hash(vec2(id.x+6.,id.y+36.525));
  float hue=hash(vec2(id.y+3.,id.x-11.396));
  float swing=coin*6.283185;
  vec2 a=vec2(cos(swing),sin(swing)),b=vec2(-a.y,a.x);
  col-=(vec2(floor(roll*16.)*.06667,fract(roll*16.))-.5)*.342;
  float span=.145+.143*fract(hue*11.793);
  float wide=.48+roll*.219;
  vec2 q=vec2(dot(a,col),dot(b,col))/span;
  float width=clamp(5.396*aa/span,.039,1.3);
  float spine=-.126+.224*coin;
  q.y-=spine*q.x*q.x;
  float wing=max(.0,1.-q.x*q.x);
  float halfWidth=pow(max(.0001,wing),.772)*wide;
  float lobes=1.-.281*pow(.5+.5*sin(q.x*(hue>.48?12.08:18.18)+.429*sign(q.y)),4.);
  halfWidth*=lobes;
  float face=max(abs(q.x)-1.,abs(q.y)-halfWidth);
  float spread=max(abs(q.x-.087)-1.,abs(q.y+.147)-halfWidth);
  float occlusion=1.-smoothstep(-.141,.239+width,spread);
  float cover=1.-smoothstep(-.52*width,.52*width,face);
  float stem=chaseLine(q.y,.023,width)*(1.-smoothstep(.117,.183,abs(q.x+1.108)));
  float vein=chaseLine(q.y,.023,width);
  float feather=chaseLine(fract(q.x-.773*abs(q.y)+.5)-.5,.014,width);
  float slope=clamp(q.y/(.086+halfWidth),-.72,.55);
  vec3 husk=mix(vec3(.271,.164,.068),vec3(.777,.338,.067),hue);
  husk=mix(husk,vec3(.812,.571,.131),coin*coin);
  husk=mix(vec3(.325,.331,.103),husk,.32+.68*warm);
  husk*=.87+.212*pore+.32*slope+.29*vein+.17*feather;
  stone*=1.-.56*near*occlusion;
  stone=mix(stone,husk,near*max(cover,stem));
  relief+=near*cover*(.0021+.0041*abs(slope)+.0006*vein);
#endif
}
`
