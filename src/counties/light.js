import { subdivision } from '../ribbon/town.js'
import { streetside } from '../ribbon/stock.js'
import { hamlet } from '../mill/plan.js'
import { plantings } from '../mill/green.js'
import { blocks } from '../downtown/grid.js'
import { suburbs } from './form.js'
import { nursery } from './boulevard.js'
import { X, Z, ground } from '../land.js'
const { abs, round, max, min, sqrt, ceil } = Math
const kits = new WeakMap()
function positions(plan) {
  let list = kits.get(plan)
  if (list) return list
  list = []
  for (const item of nursery(plan).stock) {
    const { kind, x, z, y, height: h, a, b } = item
    if (!h) continue
    const arm = kind === 'arm' ? 1.981 : 0
    list.push([x + b * arm, y + h, z + a * arm, arm ? 2.98 : 2.12])
  }
  kits.set(plan, list)
  return list
}
// Re-use the map of the eight nearest analytical sources in the motor
// finish. Farther lamps still have atmospheric coronas and their own
// pools of light at the spacing of the bollards.
export function streetSources(p, U, put) {
  const { x, z } = p,
    y = ground(x, z)
  if (abs(y - p.y) > 212 || U.day.value >= 0.89) return
  const distances = [8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000]
  const local = U.streetEmitters.value
  let nearby = false
  if (U.streetLights.value.x > 0.9) {
    for (let n = 0; n < 8; n++) {
      const light = local[n]
      if (light.w > 0) distances[n] = (x - light.x) ** 2 + (z - light.z) ** 2
    }
  }
  for (let i = ceil((x - 989) / X); i * X < x + 989; i++)
    for (let j = ceil((z - 1036) / Z); j * Z < z + 1036; j++) {
      const plan = suburbs(i, j)
      const a = abs(i * X - x),
        b = abs(j * Z - z)
      const centre = a < 651 && b < 529 ? blocks(i, j) : null
      const ring = plan && (a >= 71 || b >= 84) ? positions(plan) : null
      const mill = !plan && a < 817 && b < 464 && hamlet(i, j)
      const village = mill && abs(x - mill.mx) < mill.half + 226 && plantings(mill).lamps
      const lanterns = streetside(subdivision(i, j))?.lamps
      if (!centre && !ring && !village && !lanterns) continue
      for (const batch of [centre?.lamps, ring, village, lanterns])
        if (batch)
          for (const q of batch) {
            const dx = q[0] - x,
              dz = q[2] - z
            const d = dx * dx + dz * dz
            if (d > 213 * 213) continue
            nearby = true
            const fall = 1 - max(0, (d - 111 * 111) / (213 * 213 - 111 * 111))
            put(q[0], q[1], q[2], 1.37 * fall, 0.913 * fall, 0.539 * fall, q[3])
            if (d > 8000) continue
            let far = 0
            for (let t = 1; t < 8; t++) if (distances[far] < distances[t]) far = t
            if (d >= distances[far]) continue
            local[far].set(q[0], q[1], q[2], q[3])
            distances[far] = d
          }
    }
  if (nearby) U.streetLights.value.set(2, y)
}
export const illuminated = `
uniform vec4 streetEmitters[8];
// Pool radii reflect the mounting height. A wet stone catches the near
// lamp as a narrow reflection tapering away from the base of the post.
vec3 kerbSpill(float d,float wet){
   vec3 fill=vec3(0.);
   if(streetLights.x<1.5||day>=.9||d>98.)return fill;
   vec3 p=eye+vPos;
   vec2 tangent=normalize(vPos.xz+vec2(.0001,.0));
   float spec=0.;
   float light=0.;
   for(int i=0;i<8;i++){
      vec4 o=streetEmitters[i];
      if(o.w<=.01)continue;
      vec3 q=o.xyz-p;
      float r=dot(q.xz,q.xz);
      if(r>511.||abs(q.y)>20.)continue;
      float down=smoothstep(-.48,3.26,q.y);
      float fall=(.31+.69*down)*exp(-r*.0178-.00576*abs(q.y-4.1)*abs(q.y-4.1));
      float rating=o.w*.357;
      light+=fall*rating;
      if(wet>.0){
         float width=dot(tangent,vec2(-q.z,q.x));
         float far=dot(q.xz,tangent);
         spec+=smoothstep(-1.,1.,far)*wet*exp(-1.391*width*width-.164*abs(far))*rating;
      }
   }
   vec3 diffuse=vec3(.527,.356,.192)*light;
   return (diffuse+vec3(.931,.639,.339)*spec)*(1.-smoothstep(.04,.87,day))*(1.-smoothstep(50.,97.,d));
}
`
export const pavingLight = `
// Evaluate a staggered pair on each kerb. For the near foreground use
// the measured light positions, shared by stone, glass and vehicle paint.
float civicPool(vec2 r,vec2 offset){
   const vec2 stepSize=vec2(64.,56.);
   vec2 parcel=round((r-offset)/stepSize);
   if(any(lessThan(abs(parcel),vec2(.5)))||any(greaterThan(abs(parcel),vec2(5.5))))return 0.;
   vec2 local=r-offset-parcel*stepSize;
   return exp(-.021*dot(local,local));
}
float overlapSpill(vec4 way){
    return way.w>0.&&min(way.y-way.w,abs(way.x)-4.35)<=28.?1.:0.;
}
vec3 downtownSpill(vec4 way,vec2 p,vec2 r,float d,float g,vec3 albedo){
   if(day>=.86||min(abs(r.x),abs(r.y))<15.||d>1285.)return vec3(0.);
   float fade=1.-smoothstep(.007,.86,day);
   float edge=smoothstep(15.,27.,min(abs(r.x),abs(r.y)));
   float live=streetLights.x>1.5?1.-smoothstep(40.,83.,d):0.;
   float pools=0.;
   if(live<.999){
     const vec2 side=vec2(28.21,-14.461),crossing=vec2(18.461,24.21);
     pools=civicPool(r,side)+civicPool(r,-side)+civicPool(r,crossing)+civicPool(r,-crossing);
   }
   vec3 lit=vec3(.461,.319,.17)*fade*(1.-live)*pools;
   if(live>.0&&overlapSpill(way)<.5){
      float wet=smoothstep(.589,.944,storm)*smoothstep(-.39,.51,g*3.+noise(p*vec2(.62,1.27))-.44);
      lit+=kerbSpill(d,wet);
   }
   return lit*(.494+.895*albedo.r)*edge*(1.-smoothstep(760.,1280.,d));
}
vec3 pavementSpill(vec4 way, vec2 p, float d, float g,vec3 albedo){
   if(way.w<0.||day>.86)return vec3(0.);
   float ring=abs(way.x)-4.35;
   float lawn=min(way.y-way.w,ring);
   if(lawn>28.)return vec3(0.);
   float fade=1.-smoothstep(.007,.86,day);
   float live=streetLights.x>1.5?1.-smoothstep(42.,87.,d):0.;
   float t=ring<way.y-way.w?way.z:abs(way.x);
   float distance=mod(t+5.613,25.471)-12.735;
   float along=exp(-distance*distance*.026)*exp(-.041*lawn*lawn);
   float burn=1.-smoothstep(4.35,24.,lawn);
   float wet=smoothstep(.589,.944,storm)*smoothstep(-.39,.51,g*3.+noise(p*vec2(.62,1.27))-.44);
   vec3 light=kerbSpill(d,wet);
   vec3 glow=vec3(.071,.059,.046)*burn+vec3(.174,.104,.051)*along*(1.-live);
   return (glow*fade+light)*(.494+.895*albedo.r);
}
`
