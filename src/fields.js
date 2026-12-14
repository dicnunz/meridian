import { C, R, X, Z, hash, mod } from './land.js'

// Wrapped survey lines, staggered at each headland to avoid a checkerboard.
// Divide the hoop into 448 columns before applying periodic displacements.
// CPU planting, LOD colour, tree belts and wheel tracks share this layout.
export function field(x, z) {
  const a = x / R
  const v = z * (9 / Z) + 0.137 * Math.sin(a * 94 + 0.00281 * z) + 0.031 * Math.sin(a * 312 - 0.00706 * z)
  const row = Math.floor(v)
  const u =
    x * (7 / X) -
    0.114 * Math.sin(0.003 * z) +
    0.122 * Math.sin(a * 117 + 0.00703 * z) +
    0.031 * Math.cos(0.019 * z - a * 153) +
    mod(row * 41, 29) * 0.031
  return [u, v]
}
export function harvestable(x, z) {
  const [u, v] = field(x, z)
  const sx = Math.floor(u),
    sy = Math.floor(v)
  const border = Math.min(u - sx, v - sy, 1 - u + sx, 1 - v + sy)
  return border > 0.012 && hash(mod(sx, 448), sy, 13) > 0.646
}
export function belt(x, z) {
  const [u, v] = field(x, z)
  return Math.min(Math.abs(u - Math.round(u)), Math.abs(v - Math.round(v)))
}

export const countryside = `
vec2 fieldGrid(vec2 p){
  float a=p.x/R;
  float v=p.y*(9./Z)+.137*sin(a*94.+.00281*p.y)+.031*sin(a*312.-.00706*p.y);
  float row=floor(v);
  float u=p.x*(7./X)-.114*sin(.003*p.y)+.122*sin(a*117.+.00703*p.y)
         +.031*cos(.019*p.y-a*153.)+mod(row*41.,29.)*.031;
  return vec2(u,v);
}
float fieldID(vec2 q){
  ivec2 cell=ivec2(floor(q));
  uint h=uint((cell.x+448)%448)*1597334677u ^ uint(cell.y)*3812015801u ^ 13u;
  h=(h^(h>>16u))*0x7feb352du;
  h=(h^(h>>15u))*0x846ca68bu;
  return float(h^(h>>16u))*(1./4294967296.);
}
vec3 landCrop(float k){
   vec3 c=mix(vec3(.28,.387,.153),vec3(.49,.542,.206),smoothstep(.0,.26,k));
   c=mix(c,vec3(.207,.329,.154),smoothstep(.25,.47,k));
   c=mix(c,vec3(.477,.355,.241),smoothstep(.47,.576,k));
   c=mix(c,vec3(.827,.708,.321),smoothstep(.602,.673,k));
   return mix(c,vec3(.637,.537,.234),smoothstep(.764,.996,k));
}
vec3 cultivation(vec3 base,vec2 p,vec2 grid,float seed,float h,float tree,float road,float d,vec3 leaf){
  if(h<3.||h>341.||d>6300.)return base;
  float arable=(1.-smoothstep(.421,.59,tree))*(1.-smoothstep(174.,337.,h))*smoothstep(3.,19.,h);
  float plot=arable*smoothstep(10.,36.,road)*(1.-smoothstep(2360.,6310.,d));
  if(plot<.001)return base;
  vec2 ends=(.5-abs(fract(grid)-.5))*vec2(X/7.,Z/9.);
  float edge=min(ends.x,ends.y);
  float change=noise(p*.0061);
  float grains=noise(p*.103);
  float mowing=noise(p*.0273);
  vec3 planted=landCrop(seed);
  float dry=smoothstep(.33,.87,change);
  planted=mix(planted,planted*vec3(1.09,1.042,.95),dry);
  // Keep the larger-scale drainage visible through the crops.
  planted*=.79+.167*change+.174*mowing+.099*grains;
  float high=1.-smoothstep(365.,1930.,d);
  float margin=edge+.33*(grains-.5)+.86*(mowing-.5);
  float headland=1.-smoothstep(1.52,5.82,margin);
  float block=fract(seed*141.97);
  float row=block>.52?p.x+.062*p.y:p.y-.033*p.x;
  float spacing=mix(5.47,11.952,fract(seed*49.11));
  float line=row/spacing+.035*sin(row*.096+block);
  float combine=(.5-abs(fract(line)-.5))*spacing;
  float tyre=1.-smoothstep(.16,.49,abs(combine-.782));
  float furrow=sin(3.14159265*line);
  float ring=1.-smoothstep(.21,.864,abs(edge-5.3));
  float tracks=(.056*furrow-.149*tyre)*(1.-headland)-.094*ring;
  planted*=1.+tracks*high;
  vec3 grass=vec3(.363,.41,.204)*(.883+.265*mowing);
  planted=mix(planted,grass,.74*headland);
  float g=noise(p*.0039+31.);
  float border=(1.-smoothstep(.38,3.17,margin))*smoothstep(.217,.682,g);
  vec3 hedge=vec3(.16,.239,.096)*(.588+.713*leaf.g+.281*grains);
  float mask=1.-smoothstep(.0,6.3,margin);
  planted*=1.-.196*mask;
  planted=mix(planted,hedge,border);
  float strength=mix(.408,.77,smoothstep(.023,.78,change));
  return mix(base,planted,plot*strength);
}
`
