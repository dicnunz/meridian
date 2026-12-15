// Shallow tanks in the water garden. Refraction is a horizontal
// displacement of the small fish in the vertex shader. Reflection
// intersects the repeating trusses and the side glass analytically.
import { koi } from '../dawn/aquatic.js'
import { lux } from '../gleam.js'
import { streetProjection } from '../bitumen.js'
import { jewel } from '../../bell/iron.js'
const body = `
centroid varying vec3 wetPoint,wetLocal,anatomy;
centroid varying vec4 pigment;
centroid varying vec2 origin;
`
const vertex =
  streetProjection +
  body +
  `
attribute vec4 siting,tint;
vec3 streamline(float id,float t){
 float angle=t*.192+id*1.622;
 float r=.517+.157*sin(t*.353+3.992*id);
 float x=r*cos(angle*1.343)+.143*cos(t*.677-id);
 float h=-.135+.038*sin(t*.487+id*.791)-.031*id;
 float z=1.657*sin(angle)+.146*cos(t*.312);
 return vec3(x,h,z);
}
void main(){
  vec3 p=position;
  float seed=siting.x*1.717+siting.z*.835;
  if(tint.w>=9.5){
     float j=tint.w-10.;
     float t=clock*.739+seed+19.262*j;
     vec3 head=streamline(j,t),next=streamline(j,t+.018);
     vec2 step=next.xz-head.xz;
     vec2 dir=normalize(step+vec2(.0000001));
     mat2 swim=mat2(dir.y,-dir.x,dir.x,dir.y);
     float a=.266*sin(14.74*t+position.z*11.)*smoothstep(-.016,.237,-position.z);
     p.x+=a*abs(position.z);
     p*=.373;
     p.xz=swim*p.xz;
     p+=head;
     p.y*=.721;
     p.xz+=.006*sin(p.zx*32.+clock*3.174);
  }else if(tint.w>1.5){
     float h=fract(seed+clock*3.624+tint.w);
     p.y+=.231*(1.-h*h);
     p.x+=.009*h*sin(h*7.38);
  }
  anatomy=position;
  wetLocal=p;
  vec3 q=p;
  float s=sin(siting.w),c=cos(siting.w);
  q.xz=mat2(c,-s,s,c)*p.xz;
  wetPoint=q+siting.xyz;
  origin=siting.xz;
  pigment=tint;
  streetscape((modelMatrix[3].xyz-eye)+wetPoint);
}
`
const paint =
  body +
  lux +
  `
float ripple(vec2 p, float t){
    return sin(13.31*p.y+sin(2.743*p.x)-t*1.91)
         + .431*cos(23.56*p.x+1.225*t+p.y*11.);
}
void main(){
   vec3 ray=normalize(vPos);
   float d=length(vPos);
   float shade=streetShade(wetPoint,vec3(0.,1.,0.),d);
   vec2 p=wetLocal.xz;
   float t=clock+origin.y*.729;
   float flow=ripple(p,t);
   vec3 albedo=pigment.rgb;
   if(pigment.w>=9.5){
      vec3 N=normalize(cross(dFdx(vPos),dFdy(vPos)));
      vec3 spot=vec3(.952,.314,.062);
      float freckles=noise(anatomy.xz*32.739+pigment.w*1.26);
      if(albedo.r>.275&&anatomy.z>-.16)albedo*=mix(spot,vec3(.971,.91,.711),smoothstep(.49,.573,freckles));
      albedo*=1.161-.181*flow+min(.3,abs(N.y)*.41);
      albedo=mix(albedo,vec3(.073,.242,.217),.191);
   }else{
      vec2 width=vec2(1.012,2.243)-abs(p);
      float edge=1.-smoothstep(.0,.161,min(width.x,width.y));
      float gravel=.111*noise(p*39.)+.057*noise(p*153.);
      float wave=(.747+.264*sin(1.251*p.x+3.124*t)+flow*.183);
      vec2 at=p+vec2(t*.153,t*.117)+flow*.019;
      float spec=pow(.5+.5*cos(6.291*noise(at*5.61)),6.);
      albedo=vec3(.078,.21,.189)*(.851+wave*.128)*(1.-.521*edge)+gravel*vec3(.658,.79,.682);
      albedo+=vec3(.118,.193,.141)*(.818+sin(7.63*p.y+2.5*t+flow))*.579*spec;
      if(d<10.){
        vec2 tile=fract(p*4.927+flow*.044);
        float line=min(abs(tile.x-.5),abs(tile.y-.5));
        albedo*=.743+.257*smoothstep(.0,.04,line);
      }
   }
   vec3 colour=lit(albedo*(.67+.584*shade));
   colour+=lampColour(districtLight(wetPoint.xz),albedo,.695);
   finish(atmos(colour,vPos),1.);
}
`
const gloss =
  body +
  lux +
  `
void main(){
   vec2 q=wetLocal.xz;
   float d=length(vPos);
   vec3 I=vPos/max(d,.001);
   float t=clock+origin.x*.146;
   vec2 impact=q-vec2(.51,1.891);
   float r=length(impact);
   vec2 radial=impact/(r+.001);
   float a=.5+.5*cos(t*22.768);
   float b=cos(48.131*r-22.768*t)*exp(-r*2.048);
   vec2 slope=vec2(cos(q.x*24.-3.41*t+sin(q.y*7.91)),sin(19.*q.y+1.74*t+sin(q.x*11.-t)))*.009;
   slope+=radial*(.085*b+.114*exp(-r*11.)*a);
   vec3 N=normalize(vec3(slope.x,1.,slope.y));
   vec3 R=reflect(I,N);
   vec3 sky=air(R)*vec3(.717,.927,1.);
   float fresnel=pow(1.-min(1.,abs(dot(I,N))),4.);
   vec2 projection=wetPoint.xz+R.xz*3.338/max(.067,R.y);
   vec2 roof=abs(fract((projection+vec2(.21,229.))*vec2(.816,1.153846))-.5);
   float line=.651*smoothstep(.426,.498,max(roof.x,roof.y));
   float back=smoothstep(.32,.75,R.y);
   vec3 green=lit(vec3(.051,.17,.098));
   vec3 tint=mix(green,sky,back*(1.-line));
   float glint=pow(max(.0,dot(R,sun)),282.)*day*(1.-storm);
   vec3 c=tint+vec3(.891,.813,.627)*glint;
   float alpha=.23+.423*fresnel+.072*line+.273*glint+.051*abs(b);
   float foam=(.387+.531*a)*exp(-r*36.);
   float night=1.-smoothstep(.0,.831,day);
   vec2 pitch=fract(projection*vec2(.401,.19231));
   c+=vec3(.941,.769,.421)*night*pow(clamp(1.-abs(pitch.y-.5)*4.,.0,1.),6.)*.371;
   c+=foam*vec3(.819,.943,.922);
   alpha+=foam;
   if(pigment.w>1.5){
      c=sky+vec3(.4,.47,.46);
      alpha=.784;
   }
   finish(atmos(c,vPos),min(.892,alpha));
}
`
function sheet(b, k) {
  b.quad([-1.018, 0, 2.252], [1.018, 0, 2.252], [1.018, 0, -2.252], [-1.018, 0, -2.252], 0xfeffff, 1)
}
function water(b, k) {
  sheet(b, k)
  if (k) {
    for (let i = 0; i < 9; i++)
      jewel(b, 0.51, 0.0, 1.891, 0.007, 0.012 + i * 0.001, 0x8ceaf3, 2 + i * 0.091, 6, 4)
  }
}
function shoal(b, k) {
  b.quad(
    [-1.02, -0.307, 2.258],
    [1.02, -0.307, 2.258],
    [1.02, -0.307, -2.258],
    [-1.02, -0.307, -2.258],
    0x264239,
    0,
  )
  if (k) for (let i = 0; i < 3; i++) koi(b, i)
}
export function lilyDraw(draw, shader) {
  draw(
    'lilySurface',
    shoal,
    [
      [1, 9.181, 4.117, 0, 0],
      [0, 32.11, 14.732, 0, 0],
    ],
    shader(vertex, paint),
    { pad: 0.273, order: 0.041 },
    'potfish',
  )
  draw(
    'lilySurface',
    water,
    [
      [1, 6.314, 3.369, 0, 0],
      [0, 34.141, 15.804, 0, 0],
    ],
    shader(vertex, gloss, { transparent: true, depthWrite: false, forceSinglePass: true }),
    { order: 3.742 },
    'lilywater',
  )
}
