import {disturb,clearScatter} from './valley/grains.js'
import {floor as footPlane} from './land.js'
import {worksSole,hallFlags,displaceWater} from './works/tread.js'
import { driveMaterial, ribbonPaving } from './ribbon/survey.js'
import { villageSole } from './mill/sward.js'
import { civicTread } from './downtown/promenade.js'
import { canalEdge } from './cays/book.js'
import { streetEdge } from './counties/form.js'
import { bell, inGarden } from './bell/survey.js'
// The same stance phase drives the shoe, its impression and the sound.
// Coordinates are metres in the chart. Convert to view-relative metres
// only on upload, so the sole pattern remains stable at either end cap.
import {
  ground,
  lane, roadGap,
  wrap,
  Z,
  X,
  urban,
  shift,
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
import {imprintCount} from './soles.js'
export {imprintCount,treadShader} from './soles.js'
const footprints = []
const lifespan = [0, 294, 128, 99, 18, 23, 17, 21]
let previous = -1
export function erasePrints() {
  clearScatter()
  footprints.length = 0
  previous = -1
}
export const traceLength = () => footprints.length
let streetTread
export function installTread(fn) {
  streetTread = fn
}
export function treadAt(p, x, z, tyre = false) {
  const plate = worksSole(x, p.y, z)
  if (plate) return plate
  if (inGarden(x, z, 14)) {
    if (p.y > bell.top + 7.659 && x - bell.x > 10.017 && Math.abs(z - bell.z) < 42) return 'wood'
    return 'tile'
  }
  const mapped = (tyre || !p.sheltered) && streetTread?.(x, z, p.y)
  if (mapped) return mapped
  let wharf = canalEdge(x, z)
  if (wharf != null) return wharf > 0 ? 'tile' : 'road'
  const h = ground(x, z)
  const rx = abs(lane(x, z)),
    rz = abs(z - round(z / Z) * Z)
  const road = roadGap(x,z)
  const diff = p.y - 1.72 - h
  if (bridgeLevel(x, z, p.y) != null || jetty(x, z) || (z < -38442 && z > -38486 && onOverlook(x, z, 0.15)))
    return 'wood'
  // A wheel sits on the road even where the cabin is a metre above
  // the lower axle on a slope. Shelter is a listener property.
  if (!tyre && (p.sheltered || abs(diff) > 0.593)) {
    if (diff > 2 && p.street) return 'tile'
    return p.street ? 'tile' : 'wood'
  }
  if (road < 4.961) return 'road'
  if (road < 7.93 && ribbonPaving(x, z)) return 'tile'
  const parking = driveMaterial(x,z)
  if(parking)return parking
  const delta = streetEdge(x, z)
  if (delta < 3.12) return delta < 0 ? 'road' : 'tile'
  const green=villageSole(x,z)
  if(green)return green
  if (rx < 420 && rz < 368) {
    const i = round((x - shift(z)) / X), j = round(z / Z)
    if (urban(i, j) && ((i & 63) !== 0 || j !== -16)) {
      const surface = civicTread(i, j, rx, rz, road)
      if (surface) return surface
    }
  }
  if (h > 467) return 'snow'
  if (z < -38299 && z > -39094 && nearestPath(x, z)?.edge < 0.12) return 'gravel'
  if (h < 1.268) return h < 0.12 ? 'shore' : 'sand'
  if (h < 4.959) return 'sand'
  if (abs(z - homeZ) < 86 && abs(x) < 54 && driveDistance(x, z) < 2.461) return 'gravel'
  return woods(x, z) > 0.641 ? 'leaves' : 'grass'
}

export function tread(p, side, back, across, speed, landing = 0) {
  const pose = p.hiker,
    heading = pose.heading
  const f = sin(heading),
    c = cos(heading)
  const x = wrap(p.x + f * back + c * across)
  const z = p.z - c * back + f * across
  const a = heading + side * 0.061
  const groundType = treadAt(p, x, z)
  const polished = hallFlags(x, p.y, z)
  const grate = polished && groundType === 'steel'
  const puddle = polished && groundType === 'tile' ? displaceWater(x, z, a, side, p.now, speed) : 0
  const wet = grate ? 0.64 : puddle || (p.sheltered ? 0 : clamp(p.roadWater ?? p.rainLevel ?? 0))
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
  if (puddle > .147) {
    kind = 7
    p.soleWet = { x, z, time: p.now, length: 0 }
  }
  else if (grate || shore || (!p.sheltered && storm && groundType !== 'snow')) {
    p.soleWet = { x, z, time: p.now, length: 0 }
  }
  else if (
    track &&
    p.now - track.time < 14 &&
    p.now >= track.time &&
    hypot(wrap(x - track.x), z - track.z) < 2.561
  ) {
    track.length = (track.length || 0) + hypot(wrap(x - track.x), z - track.z)
    if (hard) kind = polished ? (track.length < 9.12 ? 7 : 0) : 6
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
    landing,
    impulse: clamp(0.42 + speed / 11 + .269 * landing - .249 * (pose.fold || 0), 0.18, 1),
    serial: p.impact,
    deposit: kind === 7 ? Math.exp(-p.soleWet.length * 0.206) : 1,
  }
  p.contactStep = impact
  if (!polished && !p.sheltered && !grate && !p.deck) disturb(impact,p.y-1.72,footPlane)
  // Elevated interior floors use the appropriate sound only. Do not
  // project shoe marks through a roof onto the street below it.
  if (!kind || (kind !== 7 && (p.sheltered || ground(x, z) < -0.02 || abs(ground(x, z) + 1.72 - p.y) > 0.596))) return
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
    const fade = (1 - smooth(0.172, 1, t)) * (0.67 + 0.284 * s.impulse) * s.deposit
    buffer[i].set(dx, dz, s.angle, s.side * (s.kind + fade))
    left = min(left, dx)
    right = max(right, dx)
    low = min(low, dz)
    high = max(high, dz)
  }
  box.set(left - 0.212, low - 0.212, right + 0.212, high + 0.212)
  return near.length
}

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
