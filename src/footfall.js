import { canalEdge } from './cays/book.js'
import { streetEdge } from './counties/form.js'
import { bell, inGarden } from './bell/survey.js'
// The same stance phase drives the shoe, its impression and the sound.
// Coordinates are metres in the chart. Convert to view-relative metres
// only on upload, so the sole pattern remains stable at either end cap.
import {
  ground,
  lane,
  wrap,
  Z,
  X,
  urban,
  shift,
  mod,
  homeZ,
  driveDistance,
  woods,
  jetty,
  clamp,
  smooth,
} from './land.js'
import { nearestPath, onOverlook } from './alder.js'
import { bridgeLevel } from './ravine.js'

const { abs, cos, sin, max, min, floor, round, hypot } = Math
export const imprintCount = 28
const footprints = []
const lifespan = [0, 294, 128, 99, 18, 23, 17]
let previous = -1
export function erasePrints() {
  footprints.length = 0
  previous = -1
}
export const traceLength = () => footprints.length
let streetTread
export function installTread(fn) {
  streetTread = fn
}
export function treadAt(p, x, z) {
  if (inGarden(x, z, 14)) {
    if (p.y > bell.top + 7.659 && x - bell.x > 10.017 && Math.abs(z - bell.z) < 42) return 'wood'
    return 'tile'
  }
  const mapped = !p.sheltered && streetTread?.(x, z, p.y)
  if (mapped) return mapped
  let wharf = canalEdge(x, z)
  if (wharf != null) return wharf > 0 ? 'tile' : 'road'
  const h = ground(x, z)
  const rx = abs(lane(x, z)),
    rz = abs(z - round(z / Z) * Z)
  const road = min(rx, rz)
  const diff = p.y - 1.72 - h
  if (bridgeLevel(x, z, p.y) != null || jetty(x, z) || (z < -38442 && z > -38486 && onOverlook(x, z, 0.15)))
    return 'wood'
  if (p.sheltered || abs(diff) > 0.593) {
    if (diff > 2 && p.street) return 'tile'
    return p.street ? 'tile' : 'wood'
  }
  if (road < 4.961) return 'road'
  const delta = streetEdge(x, z)
  if (delta < 3.12) return delta < 0 ? 'road' : 'tile'
  if (
    rx < 444 &&
    rz < 421 &&
    urban(round((x - shift(z)) / X), round(z / Z)) &&
    abs(z - homeZ - 180) > 299
  ) {
    const gap = min(abs(mod(rx, 64) - 32), abs(mod(rz, 56) - 28))
    if (road < 21.63 || gap < 8.3) return gap < 4.81 && road > 23 ? 'road' : 'tile'
  }
  if (h > 467) return 'snow'
  if (z < -38299 && z > -39094 && nearestPath(x, z)?.edge < 0.12) return 'gravel'
  if (h < 1.268) return h < 0.12 ? 'shore' : 'sand'
  if (h < 4.959) return 'sand'
  if (abs(z - homeZ) < 86 && abs(x) < 54 && driveDistance(x, z) < 2.461) return 'gravel'
  return woods(x, z) > 0.641 ? 'leaves' : 'grass'
}

export function tread(p, side, back, across, speed) {
  const pose = p.hiker,
    heading = pose.heading
  const f = sin(heading),
    c = cos(heading)
  const x = wrap(p.x + f * back + c * across)
  const z = p.z - c * back + f * across
  const a = heading + side * 0.061
  const groundType = treadAt(p, x, z)
  const wet = clamp(p.rainLevel || 0)
  const storm = wet > 0.12
  const hard = groundType === 'tile' || groundType === 'road'
  const shore = groundType === 'shore'
  let kind =
    groundType === 'snow'
      ? 1
      : groundType === 'sand' || shore
        ? 2
        : groundType === 'gravel'
          ? 3
          : hard && storm
            ? 4
            : groundType === 'grass' || groundType === 'leaves'
              ? 5
              : 0
  const track = p.soleWet
  if (shore || (!p.sheltered && storm && groundType !== 'snow')) p.soleWet = { x, z, time: p.now }
  else if (
    track &&
    p.now - track.time < 14 &&
    p.now >= track.time &&
    hypot(wrap(x - track.x), z - track.z) < 2.561
  ) {
    if (hard) kind = 6
    track.x = x
    track.z = z
  }
  const impact = {
    x,
    z,
    side,
    angle: a,
    time: p.now,
    speed,
    kind,
    groundType,
    wet,
    impulse: clamp(0.42 + speed / 11, 0.39, 1),
    serial: p.impact,
  }
  p.contactStep = impact
  // Elevated interior floors use the appropriate sound only. Do not
  // project shoe marks through a roof onto the street below it.
  if (!kind || p.sheltered || ground(x, z) < -0.02 || abs(ground(x, z) + 1.72 - p.y) > 0.596) return
  if (previous >= 0 && p.now < previous - 0.05) erasePrints()
  previous = p.now
  impact.end = p.now + lifespan[kind] * (shore ? 0.085 : 1) * (kind === 1 && storm ? 0.212 : 1)
  if (footprints.length >= 1536) footprints.shift()
  footprints.push(impact)
}

const near = []
export function shoeMarks(eye, time, buffer, box, fast = false) {
  if (!footprints.length) return 0
  const capacity = fast ? 12 : imprintCount
  const range = fast ? 7.431 : 14.77
  let left = 1e5,
    right = -1e5,
    low = 1e5,
    high = -1e5
  near.length = 0
  for (let j = footprints.length - 1; j >= 0; j--) {
    const s = footprints[j]
    if (time - s.time > 301) break
    if (time > s.end || s.time > time + 0.04) continue
    const dz = s.z - eye.z
    if (abs(dz) > range) continue
    const dx = wrap(s.x - eye.x)
    if (abs(dx) > range) continue
    const d = dx * dx + dz * dz
    if (d > range * range) continue
    s.distance = d
    let i = near.length
    while (i > 0 && near[i - 1].distance > d) i--
    if (i >= capacity) continue
    near.splice(i, 0, s)
    if (near.length > capacity) near.pop()
  }
  for (let i = 0; i < near.length; i++) {
    const s = near[i]
    const dx = wrap(s.x - eye.x),
      dz = s.z - eye.z
    const t = clamp((time - s.time) / (s.end - s.time))
    const fade = (1 - smooth(0.172, 1, t)) * (0.67 + 0.284 * s.impulse)
    buffer[i].set(dx, dz, s.angle, s.side * (s.kind + fade))
    left = min(left, dx)
    right = max(right, dx)
    low = min(low, dz)
    high = max(high, dz)
  }
  box.set(left - 0.212, low - 0.212, right + 0.212, high + 0.212)
  return near.length
}

// The relief and grooves use view-relative metres. No decal meshes fight
// terrain depth, and an imprint can continue through a clipmap boundary.
export const treadShader = `
uniform vec4 shoeBox,shoeData[${imprintCount}];
uniform int shoeCount;
vec3 pressSoles(vec3 base,vec2 uv,float d,float grain){
   vec2 pixel=fwidth(uv);
   if(any(lessThan(uv,shoeBox.xy))||any(greaterThan(uv,shoeBox.zw)))return base;
   float aa=clamp(.43*max(pixel.x,pixel.y),.00061,.059);
   float pressed=0.;
   vec3 effect=base;
   for(int i=0;i<${imprintCount};i++){
     if(i>=shoeCount)break;
     vec4 stamp=shoeData[i];
     vec2 diff=uv-stamp.xy;
     if(dot(diff,diff)>.041)continue;
     float kind=floor(abs(stamp.w));
     float fade=fract(abs(stamp.w))*(1.-smoothstep(9.8,15.21,d));
     vec2 across=vec2(cos(stamp.z),sin(stamp.z));
     vec2 forward=vec2(across.y,-across.x);
     vec2 q=vec2(sign(stamp.w)*dot(diff,across),dot(diff,forward));
     // Widen the ball of the foot. The medial edge has a hollow arch.
     float arch=1.-smoothstep(.0,.057,abs(q.y+.025));
     float heel=1.-smoothstep(-.073,.039,q.y);
     float displacement=.005+.011*arch-.016*smoothstep(.064,.147,q.y);
     q.x-=displacement;
     float span=.064-.0115*heel-.008*arch;
     vec2 cap=vec2(q.x,q.y-clamp(q.y,-.094,.073));
     vec2 oval=cap*vec2(1.,.91);
     float profile=length(oval)-span;
     float roughness=kind==1.?.027:kind==5.?.094:kind==3.?.041:.032;
     float debris=(hash(floor(q*143.41))-.5)*smoothstep(.003,.032,abs(profile))+(noise(q*94.)-.5)*.78;
     profile+=debris*(kind==1.?.008:kind==2.?.015:.012);
     profile+=grain*roughness+aa*.29;
     if(profile>aa+.021)continue;
     float soften=aa+(kind==5.?.018:kind==3.?.007:.002);
     float sole=1.-smoothstep(-soften,soften,profile);
     float fine=1.-smoothstep(.0022,.011,aa);
     // Individual transverse chevrons and staggered shoulder lugs.
     float band=q.y-.47*abs(q.x)+.006*sign(q.x);
     float trench=abs(fract(band*43.81)-.5)*.02283;
     float gap=1.-smoothstep(.0021-aa,.0035+aa,trench);
     gap*=smoothstep(.001,.004,abs(q.x));
     float shoulder=smoothstep(-.027,-.023,profile);
     float bars=smoothstep(.162,.264,abs(fract(36.*q.y-.074*sign(q.x))-.5));
     gap=mix(gap,bars,shoulder);
     gap=max(gap,arch*(1.-shoulder));
     float edge=1.-smoothstep(.001,.005+aa,abs(profile+.012));
     float cut=mix(.78,.98-.49*gap-.36*edge,fine);
     float lip=(1.-smoothstep(.001,.015+aa,abs(profile-.008)))*(.864+.61*debris);
     float wall=(1.-smoothstep(.0,.013+aa,abs(profile+.006)));
     vec2 light=vec2(sign(stamp.w)*dot(sun.xz,across),dot(sun.xz,forward));
     float face=dot(light,oval)/max(.001,length(oval));
     float intensity=fade*max(sole,lip*.861);
     if(intensity<=pressed)continue;
     pressed=intensity;
     vec3 tint=vec3(.791,.865,.964);
     vec3 shaded=base;
     if(kind==4.||kind==6.){
       shaded=base*(1.-sole*(.041+.56*cut))+vec3(.027,.046,.06)*sole;
     }else if(kind==5.){
       shaded=base*mix(vec3(1.),vec3(.69,.735,.53),sole*(.37+.426*cut));
     }else{
       float depth=kind==3.?.547:kind==2.?.813:1.;
       vec3 cold=kind==1.?tint:vec3(.903,.852,.801);
       float shadow=sole*(.027+.234*cut)+wall*(.113+.382*face);
       float highlights=lip*(.073+.386*face);
       shaded=base*mix(vec3(1.),cold*(1.-shadow),depth*sole)+depth*highlights*base;
     }
     effect=mix(base,max(shaded,vec3(0.)),fade);
   }
   return effect;
}
`

// Assign each leaf of a grass clump the same root, including separate
// seed and petal geometry. Wind bends it, a passing shoe parts it and
// the next few seconds let it slowly return to its original height.
export const stemContact = `
uniform vec4 walker,shoeData[${imprintCount}];
uniform int shoeCount;
uniform vec4 shoeBox;
void brushAside(inout vec3 p,float grain){
  float height=p.y-rooted.y;
  if(height<.013)return;
  vec2 q=rooted.xz-eye.xz;
  q.x-=round(q.x/C)*C;
  if(dot(q,q)>253.)return;
  vec2 body=q-walker.xy;
  float amount=walker.w*(1.-smoothstep(.15,.53+.17*grain,length(body)));
  vec2 push=body+.064*vec2(sin(walker.z),-cos(walker.z));
  push/=max(.057,length(push));
  if(shoeCount>0&&all(greaterThan(q,shoeBox.xy-.4))&&all(lessThan(q,shoeBox.zw+.4))){
     for(int j=0;j<${imprintCount};j++){
       if(j>=shoeCount)break;
       vec4 stepInfo=shoeData[j];
       vec2 v=q-stepInfo.xy;
       float k=dot(v,v);
       if(k>.246)continue;
       float strength=(1.-smoothstep(.008,.168,k))*fract(abs(stepInfo.w));
       if(strength>amount){
          amount=strength;
          vec2 tilt=v+vec2(sin(stepInfo.z),-cos(stepInfo.z))*.226;
          push=tilt/max(.022,length(tilt));
       }
     }
  }
  if(amount>0.){
    float a=amount*(1.332-grain*.209);
    p.xz+=push*height*sin(a);
    p.y-=height*(1.-cos(a));
  }
}
`

export const bendStems = 'attribute vec3 rooted;\n' + stemContact
