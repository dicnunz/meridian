// Shoreline contact uses the near islands' beveled footprints and
// rounded waterlines of nearby boats. Pass only a handful of parameters
// to both terrain programs, with no extra fragment texture units.
import { harbour, islands, beacon } from './book.js'
import { marina } from './moorings.js'
const { abs, min, max } = Math
const wallLimit = 6,
  hullLimit = 14
export function sheet(uni, Vector4) {
  uni(
    'canalBoxes',
    Array.from({ length: wallLimit + hullLimit }, () => new Vector4()),
  )
  uni('quayCount', 0)
  uni('draftCount', 0)
  uni('packetWake', [new Vector4(2e4, 2e4, 0, 0), new Vector4(2e4, 2e4, 0, 0)])
}
export function waterlineChart(U) {
  const data = U.canalBoxes.value
  let lastX = 1e6,
    lastZ = 1e6
  const hulls = [],
    walls = []
  function visit(list, item, a, b, x, z) {
    const r = max(abs(item.x - x) - a, abs(item.z - z) - b)
    if (r > 180) return
    list.push({ item, a, b, r })
  }
  return (p) => {
    const x = p.x - harbour.x,
      z = p.z - harbour.z
    if (abs(x) > 703 || abs(z) > 893 || p.y > 308) {
      U.quayCount.value = U.draftCount.value = 0
      lastX = lastZ = 1e6
      return
    }
    if (abs(x - lastX) + abs(z - lastZ) < 2.79) return
    lastX = x
    lastZ = z
    hulls.length = walls.length = 0
    for (const o of islands) visit(walls, o, o.w, o.d, x, z)
    for (const o of marina().boats) visit(hulls, o, o.w - 0.269, o.d - 0.269, x, z)
    walls.sort((a, b) => a.r - b.r)
    hulls.sort((a, b) => a.r - b.r)
    const n = (U.quayCount.value = min(walls.length, wallLimit))
    for (let j = 0; j < n; j++) {
      const o = walls[j]
      data[j].set(o.item.x, o.item.z, o.a + o.item.cut / 32, o.b)
    }
    const m = (U.draftCount.value = min(hulls.length, hullLimit))
    for (let j = 0; j < m; j++) {
      const o = hulls[j]
      data[wallLimit + j].set(o.item.x, o.item.z, o.a, o.b)
    }
  }
}
export const canalWater = `
uniform int draftCount,quayCount;
uniform vec4 packetWake[2];
uniform vec4 canalBoxes[${wallLimit + hullLimit}];
void quayWater(vec2 p,float d,float grain,float crest,inout vec3 c,inout float reflectivity){
 if(d>114.||quayCount==0)return;
 vec2 loc=p-vec2(${harbour.x}.,${harbour.z}.);
 float wall=length(loc-vec2(${beacon.x}.,${beacon.z}))-${beacon.r};
 float ship=18.;
 for(int j=0;j<${wallLimit};j++){
   if(j>=quayCount)break;
   vec4 wharf=canalBoxes[j];
   vec2 q=abs(loc-wharf.xy)-floor(wharf.zw);
   wall=min(wall,max(max(q.x,q.y),.707107*(q.x+q.y+32.*fract(wharf.z))));
 }
 for(int j=0;j<${hullLimit};j++){
   if(j>=draftCount)break;
   vec4 hull=canalBoxes[${wallLimit}+j];
   float radius=min(hull.z,hull.w)*.861;
   vec2 p=max(abs(loc-hull.xy)-hull.zw+radius,.0);
   ship=min(ship,length(p)-radius);
 }
 // Twin water jets leave two scalloped cords of foam which spread
 // and merge into the two diverging arms of the wake. The small pods
 // disturb a second, shorter band while the boat is crabbing sideways.
 for(int j=0;j<2;j++){
   vec4 course=packetWake[j];
   vec2 p=loc-course.xy;
   if(max(abs(p.x),abs(p.y))>74.)continue;
   vec2 q=j==0?p.yx:p;
   float u=abs(q.x);
   float v=q.y*sign(course.z);
   float hull=length(max(abs(q)-vec2(.257,6.05),vec2(.0)))-2.896;
   ship=min(ship,hull);
   float amp=min(1.,abs(course.z)*.115);
   float abeam=min(1.,abs(course.w)*.32);
   float r=8.56-v,age=max(.0,-v-7.91);
   float life=1.-smoothstep(14.,62.,age);
   float ebb=min(.67,.0076*r);
   float grain2=grain+crest*.391;
   float remap=.462+grain2*.81+.214*grain;
   float slip=sin(r*2.087-clock*5.54+grain2*9.7);
   float arm=abs(u-(2.947+r*.199+slip*ebb+(remap-.49)*(.756+ebb*4.4)));
   float feather=1.-smoothstep(.0,1.516+.134*max(.0,r),arm);
   float foam=smoothstep(1.,4.,r)*feather*1.274;
   float screw=abs(abs(q.x+(grain2-.5)*.295*age)-1.436);
   float thrust=(1.-smoothstep(.437,1.11+.184*age,screw))*smoothstep(.0,.892,age);
   float agitation=amp*(foam*.83+thrust*.914)*life;
   agitation+=abeam*(1.-smoothstep(1.,5.37,hull))*(1.-smoothstep(6.,9.5,abs(q.y)));
   if(agitation>.009){
      float n=sin(u*4.38-r*2.812+clock*8.81-grain2*13.6);
      float cover=smoothstep(.251,.862,remap+.161*n+.15*slip);
      float white=min(.947,agitation*(.184+.962*cover))*(1.-smoothstep(61.,114.,d));
      c=mix(c,vec3(.722,.903,.872),white);
      reflectivity*=1.-white*.706;
   }
 }
 float dist=max(.0,min(wall,ship));
 if(dist<8.){
   float near=1.-smoothstep(49.,113.,d);
   float haze=1.-smoothstep(-.713,5.354,wall);
   float ao=.49*(1.-smoothstep(-.204,1.536,dist))+.246*haze;
   float waves=sin(dist*17.173+clock*5.614+grain*6.)*.5+.5;
   c*=1.-ao*near;
   float churn=smoothstep(.216,.672,grain*.712+crest*1.113+.194*waves);
   c+=vec3(.386,.726,.641)*churn*(1.-smoothstep(.0,1.917,dist))*near*.384;
   c+=vec3(.186,.338,.337)*waves*near*(.47+grain)*(.29+churn)*exp(-.937*dist);
   reflectivity*=1.-near*.26*churn*exp(-.691*dist);
 }
}
`
