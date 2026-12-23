// A shared field of energetic rain impacts on visible water. Each mark
// fixes the launch point and clock of the ejected droplets AND the
// concentric capillary waves in the road reflection. Choose a whole
// number of cells around the circumference. All products used for the
// event phase are multiples of a power-of-two fraction.
import {C} from '../land.js'
import {wetTrail} from './footWave.js'
const {imul,floor,abs,max,min,fround}=Math
export const around=229376, spacing=C/around
export function seedDrop(i,j){
  let h=imul((i+around)%around,0x75435bb1)^imul(j,0x1f123bb5)
  h=imul(h^(h>>>16),0x7feb352d)
  h=imul(h^(h>>>15),0x846ca68b)
  return (h^(h>>>16))>>>0
}
export function impactAt(i,j,p={}){
 const h=seedDrop(i,j)
 const x=i+.28125+(h&511)*(7/8192),z=j+.28125+((h>>>9)&511)*(7/8192)
 p.x=x*spacing; p.z=z*spacing
 p.drawX=raster(x); p.drawZ=raster(z)
 p.seed=(h>>>18)/16384
 return p
}
// Match highp vertex rounding before upload, especially where the
// surface approaches the locks, 50 km from the coordinate origin.
function raster(x){
 return fround(fround(x)*fround(spacing))
}
// Selecting a pace from the high part of the seed must not constrain
// the phase. Otherwise the whole catchment can discharge on the same
// frame as the twelve rates drift into lock. Odd multiplication permutes
// the 14-bit seeds exactly on CPU and GPU and spreads each rate band.
export function arrivalPhase(seed){
 const s=seed*173
 return s-floor(s)
}
export function impactTime(seed,t){
 const rate=1.5+floor(12*seed)/16
 const phase=fround(fround((t-4096*floor(t/4096))*rate)+arrivalPhase(seed))
 const turn=floor(phase)
 const h=seed*31+turn*(159/256)
 return {age:(phase-turn)/rate,gate:h-floor(h)}
}
// Move the square of live emitters by replacing only the trailing rows
// and columns. Lookup can include tracks, bridges and terraces. Avoid
// thousands of fresh height queries each time a wheel crosses a cell.
export class Shower{
 constructor(side=62){
   this.side=side
   this.anchors=new Float32Array(side*side*4)
   this.firstX=Infinity
   this.firstZ=Infinity
   this.temp={}
 }
 update(x,z,level){
   const n=this.side,m=n>>1
   const a=floor(x/spacing)-m,b=floor(z/spacing)-m
   const u=this.firstX,v=this.firstZ
   if(a===u&&b===v)return 0
   this.firstX=a;this.firstZ=b
   let changes=0
   const row=(l,r,t,y)=>{
     for(let j=t;j<y;j++){
       const slot=((j%n+n)%n)*n
       let i=l,k=(l%n+n)%n
       while(i<r){
          const p=impactAt(i,j,this.temp)
          const q=4*(slot+k)
          const h=max(.016,level(p.x,p.z))
          this.anchors[q]=p.drawX;this.anchors[q+1]=h>422?-1000:h
          this.anchors[q+2]=p.drawZ;this.anchors[q+3]=p.seed
          k=k===n-1?0:k+1
          i++;changes++
       }
     }
   }
   if(abs(a-u)>=n||abs(b-v)>=n)row(a,a+n,b,b+n)
   else{
     const i=max(a,u),j=min(a,u)+n
     if(a!==u)row(a<u?a:j,a<u?i:a+n,b,b+n)
     if(b!==v)row(i,j,b<v?b:v+n,b<v?v:b+n)
   }
   return changes
 }
}

export const rainTempo=`
vec2 splashTime(float seed){
 float pace=1.5+floor(12.*seed)*.0625;
 float phase=mod(clock,4096.)*pace+fract(173.*seed);
 float gate=fract(seed*31.+mod(floor(phase),256.)*.62109375);
 return vec2(fract(phase)/pace,smoothstep(.0,.131,1.131*rainAir.x-gate));
}
`
export const ringSource=rainTempo+`
const float hitSpan=${spacing.toFixed(12)};
vec3 sprayCell(ivec2 tile){
  int i=(tile.x+229376)%229376;
  uint h=(uint(i)*0x75435bb1u)^(uint(tile.y)*0x1f123bb5u);
  h=(h^(h>>16u))*0x7feb352du;
  h=(h^(h>>15u))*0x846ca68bu;
  h=h^(h>>16u);
  vec2 rnd=vec2(h&511u,(h>>9u)&511u);
  return vec3((vec2(tile)+.28125+rnd*.0008544921875)*hitSpan,float(h>>18u)/16384.);
}
// The deep central cavity dies before the travelling wave reaches its
// largest radius. A reversed, weaker depression trails the bright crest.
vec3 stormRing(vec2 p,float d){
  if(rainAir.x<.001||d>27.||eye.y>421.)return vec3(.0);
  ivec2 i=ivec2(floor(p/hitSpan));
  vec3 seed=sprayCell(i);
  vec2 event=splashTime(seed.z);
  float age=event.x;
  if(age>.392||event.y<.001)return vec3(.0);
  vec2 dx=p-seed.xy;
  float radius=length(dx);
  if(radius>.111)return vec3(.0);
  float x=radius-.166*sqrt(age);
  float width=1./(.005+.009*age+min(.018,.00053*d));
  float lobe=x*width;
  float core=exp(-lobe*lobe);
  float echo=(x+.019+.011*age)*width;
  float trailing=exp(-echo*echo);
  float shoulder=2.267*lobe*core-.926*echo*trailing;
  float gate=event.y*(1.-smoothstep(.013,.391,age))*(1.-smoothstep(8.,27.,d));
  float reflectance=.146*core+.043*trailing;
  return vec3(dx*(shoulder/max(.004,radius)),reflectance)*gate;
}
${wetTrail}
vec3 raindropRing(vec2 p,float d){
  return stormRing(p,d)+soleWaves(p,d);
}
`
