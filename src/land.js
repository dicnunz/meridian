import { widening } from './roads/headland.js'
import { distance as streetGap } from './roads/tiles.js'
import { skyline } from './downtown/zoning.js'
import { buildGrade, roadHeight } from './roads/grade.js'
import { prepareRibbon, ribbonClearance, ribbonPaving, branchGap } from './ribbon/survey.js'
import { useAlignment, streets, builtUp } from './roads/state.js'
import {bySiding,sidingLift} from './works/approach.js'
import {pumpFoot,pumpReserve} from './works/yardstick.js'
import { harbourFloor } from './cays/book.js'
import { grounds } from './peach/bearings.js'
import { clearSurvey, farmland } from './mill/plan.js'
import { frontAt } from './counties/lots.js'
import { resetPlans, nurseryClearance } from './counties/form.js'
import { setback } from './parkway/rightOfWay.js'
import { underShoe } from './counties/soles.js'
import { districts } from './borough/feet.js'
import { fillRidge, gardenPaving, inBorough } from './bell/survey.js'
import { aerodrome, onLawn, boardingHeight } from './fairground.js'
import { south, southApron } from './south.js'
import { forestOpening, resetGlades } from './wild.js'
import { trailClearance, onOverlook, overlook } from './alder.js'
import { labClearance, observatory, room, levelStands, standFloor } from './receiver.js'
import { pillar, liftYard, atAccess } from './viaduct.js'
import { harvestable } from './fields.js'
import { resetPastures } from './range.js'
import { garden, layOut, gardenGrade } from './parcels.js'
import { park, nearPark, ballGround } from './ballpark.js'
// Survey distances are in metres, +X around the hoop, -Z towards the north lock.
export const R = 15000,
  C = 2 * Math.PI * R,
  L = 100000,
  X = C / 64,
  Z = L / 64,
  N = 2048
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b)),
  mix = (a, b, f) => a + (b - a) * f,
  mod = (x, n) => x - n * Math.floor(x / n),
  wrap = (x) => mod(x + C / 2, C) - C / 2
export function smooth(a, b, x) {
  x = clamp((x - a) / (b - a))
  return x * x * (3 - 2 * x)
}
export function hash(x, y, s = 0) {
  let n = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801) ^ s
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function rng(seed) {
  let i = 0
  return () => hash(++i, seed, 4721)
}
export function noise(x, z, k, s = 92) {
  x = (x / C) * k
  z = (z / L) * k
  let a = Math.floor(x),
    b = Math.floor(z),
    u = smooth(0, 1, x - a),
    v = smooth(0, 1, z - b)
  return mix(
    mix(hash(mod(a, k), b, s), hash(mod(a + 1, k), b, s), u),
    mix(hash(mod(a, k), b + 1, s), hash(mod(a + 1, k), b + 1, s), u),
    v,
  )
}
export const homeZ = -16 * Z - 180
export const piers = [
  { name: 'Haven Pier', x: 100, z: homeZ - 616, yaw: 0, u: 0, v: -1 },
  { name: 'Aurora Quay', x: -21396, z: 29722, yaw: Math.PI * 0.5, u: 1, v: 0 },
]
export function jetty(x, z, margin = 0) {
  if (z < -38440 + margin && z > -38490 - margin && onOverlook(x, z, margin)) return overlook
  for (let d of piers) {
    let a = x - d.x,
      b = z - d.z
    if (Math.abs(a) > 63 + margin || Math.abs(b) > 63 + margin) continue
    let side = -a * d.v + b * d.u,
      w = Math.abs(side),
      s = d.u * a + d.v * b
    if (Math.abs(side - 25.18) < 0.861 + margin && s > 35.499 - margin && s < 45.12 + margin) return d
    if (
      (w < 2.65 + margin && s > -0.5 - margin && s < 58 + margin) ||
      (w < 26 + margin && Math.abs(s - 34) < 1.77 + margin)
    )
      return d
  }
  return null
}
export function shift(z) {
  let t = z - homeZ
  return 57 * Math.sin(t * 0.0027) + 16 * Math.sin(t * 0.009) + 7 * Math.sin(t * 0.017)
}
export const lane = (x, z) => x - shift(z) - X * Math.round((x - shift(z)) / X)
// Distance to any arm, including diagonals, stub ends and reversing
// bends. The 36 m cap lies beyond the largest verge and planting band.
export function roadGap(x,z) {
  const net=streets()
  if(net){
    const s=Math.min(streetGap(net,x,z,36),branchGap(x,z)+1.375)
    if(Math.abs(z)>49943&&s<35.99)return Math.max(0,s-widening(50000-Math.abs(z)))
    return s
  }
  return Math.min(36,Math.abs(lane(x,z)),Math.abs(z-Z*Math.round(z/Z)))
}
export function elevation(x, z) {
  const n = (i, s) => noise(x, z, i, s)
  const mountains = smooth(0.47, 0.88, n(11, 871)) ** 2
  let h =
    28 +
    230 * (n(18) - 0.46) +
    94 * (n(42) - 0.47) +
    39 * (n(104) - 0.5) +
    11 * (n(238) - 0.5) +
    4 * (n(541) - 0.5)
  h += mountains * (60 + 465 * n(54, 113) + 180 * n(116, 773) + 66 * n(290, 62) + 25 * n(670, 122))
  // Water basins
  h -= 165 * smooth(0.54, 0.8, n(9, 284))
  let d = Math.hypot(x * 0.83, z - homeZ)
  let estate =
    22 +
    128 * Math.exp(-((x / 470) ** 2 + ((z - homeZ - 115) / 430) ** 2)) +
    18 * Math.sin(0.006 * x + 0.003 * (z - homeZ)) -
    85 * Math.exp(-(((x - 300) / 660) ** 2 + ((z - homeZ + 1250) / 455) ** 2))
  return mix(estate, h, smooth(1100, 2350, d))
}
import { carve, reserve, sculpted, shadeForest, protectedLand, falls } from './ravine.js'
let pixels
export function setHeightMap(p, {legacy=false,packet,ribbon,lanes,licenses}={}) {
  fillRidge(p)
  useAlignment(legacy,packet)
  prepareRibbon(streets(),ribbon,lanes,licenses)
  pixels = p
  if(streets())buildGrade(streets(),raw)
  resetGlades()
  resetPastures()
  clearSurvey()
  resetPlans()
  carve(raw)
  layOut()
  levelStands(ground)
}
function H(i, j) {
  let k = 4 * ((i & 2047) + clamp(j, 0, 2047) * N)
  return pixels[k] * 4 + pixels[k + 1] / 64 - 256
}
export function raw(x, z) {
  let u = (x / C + 0.5) * N,
    v = (z / L + 0.5) * N,
    i = Math.floor(u),
    j = Math.floor(v)
  return mix(mix(H(i, j), H(i + 1, j), u - i), mix(H(i, j + 1), H(i + 1, j + 1), u - i), v - j)
}
export function pavementHeight(x, z) {
  return underShoe(x, z, ground(x, z))
}
export function floor(x, z) {
  // A deck survey may replace the riverbank level. Apply the top of
  // the curb after that projection so it survives the end of a bridge.
  return underShoe(x, z, floorBase(x, z))
}
function floorBase(x, z) {
  if(z>=-25780.57&&z<=-25743&&x>=-39&&x<=50){
    const lift=sidingLift(x,z)
    if(lift)return ground(x,z)+lift
  }
  if(z < -25766 && z > -25869){
    const intake=pumpFoot(x,z,null,ground)
    if(intake!=null)return intake
  }
  if (z > 28116 && z < 29698) {
    const y = harbourFloor(x, z)
    if (y != null) return y
  }
  let t = districts(x, z, gardenPaving(x, z, ground(x, z)))
  if (Math.abs(z - aerodrome.z) < 3.08) t += boardingHeight(wrap(x), z)
  if (
    z > 49842 &&
    southApron(x, z) &&
    Math.abs(x - south.x + 3.495) < 12.219 &&
    Math.abs(z - south.z + south.offset + 1.61) < 7.69
  ) {
    const y = ground(south.x, south.z - south.offset)
    return (
      y + (Math.abs(x - south.x) < 2.09 && Math.abs(z - south.z + south.offset) < 1.79 ? 0.2595 : 0.106)
    )
  }
  if (z < -38442 && z > -38486 && onOverlook(x, z, 0.147)) return Math.max(t, overlook.y)
  const d = atAccess(x, z)
  if (d) {
    const u = Math.abs(x - d.x),
      v = z - d.z
    if (u <= 9.21 && Math.abs(v) < 3.75) return ground(d.x, d.z) + 0.35
    if (v >= -315.41 && v <= -3.75 && u < 3.41) {
      const ease = clamp((-v - 3.61) / 4.29)
      return mix(ground(d.x, d.z) + 0.348, t + 0.051, ease)
    }
  }
  if (z > 8898 && z < 9313 && x > -35295 && x < -35011) return standFloor(x, z, t)
  if (Math.abs(z - observatory.z) < 15 && Math.abs(x - observatory.x) < 15) {
    const { u, v } = room(x, z)
    if (Math.abs(u) < 10.22 && Math.abs(v) < 7.14) return observatory.y + 0.028
  }
  if (t < 10 && streets()) {
    if (t < 3 && jetty(x, z)) return Math.max(t, 1.04)
    // The projected height of a bridge may already be several metres
    // above its bank. Evaluate the overlap on the unmodified shore.
    const offset=raw(x,z)
    if(offset<6.3)return mix(roadHeight(streets(),x,z,t,true),t,smooth(4.43,6.3,offset))
    return t
  }
  if (t < 3) {
    if (jetty(x, z)) return Math.max(t, 1.04)
    let a = Math.min(Math.abs(lane(x, z)), Math.abs(z - Z * Math.round(z / Z)))
    return mix(Math.max(3, t), t, smooth(5, 6, a))
  }
  return t
}
export function woods(x, z) {
  let u = (x / C + 0.5) * N,
    v = (z / L + 0.5) * N,
    i = Math.floor(u),
    j = Math.floor(v)
  const W = (a, b) => pixels[4 * ((a & 2047) + clamp(b, 0, 2047) * N) + 2] / 255
  const growth = mix(mix(W(i, j), W(i + 1, j), u - i), mix(W(i, j + 1), W(i + 1, j + 1), u - i), v - j)
  return Math.abs(z - falls.z) < 192 ? shadeForest(wrap(x), z, growth) : growth
}

// Bring the equipment yard up to the drive and taper the fill on the north slope.
export const barnFill = 5.36
export const estate = [
  [32, homeZ - 37, 6.8, 7.5],
  [40, homeZ - 76, 15.5, 12.5],
  [-84, homeZ - 150, 8, 8],
]
export function ground(x, z) {
  return roadHeight(streets(),x,z,substrate(x,z))
}
function substrate(x,z) {
  if (Math.abs(z - falls.z) < 192 && reserve(wrap(x), z)) return sculpted(wrap(x), z)
  let y = raw(x, z)
  if (Math.abs(z - aerodrome.z) < 24) {
    const dx = wrap(x - aerodrome.x)
    if (Math.abs(dx) < 24) y = mix(aerodrome.grade, y, smooth(8, 24, Math.hypot(dx, z - aerodrome.z)))
  }
  if (Math.abs(z - park.centre) < 130 && nearPark(wrap(x), z)) return ballGround(wrap(x), z, y)
  if (Math.abs(z - homeZ + 90) > 120 || Math.abs(wrap(x)) > 140) return gardenGrade(x, z, y)
  x = wrap(x)
  let delta = 0
  // Lot clearances are 19 m apart. These transition weights sum to at
  // most one across the saddle. They vanish smoothly around each corner.
  for (let [a, b, w, d] of estate) {
    const u = Math.max(0, Math.abs(x - a) - w),
      v = Math.max(0, Math.abs(z - b) - d)
    const barn = a === 40
    const f =
      1 - smooth(0.6, 18.4, Math.sqrt(u * u * (barn ? 0.4225 : 1) + v * v * (barn && z < b ? 0.1225 : 1)))
    if (f > 0) delta += (raw(a, b) + (barn ? barnFill : 0) - y) * f
  }
  return y + delta
}
export function urban(i, j) {
  if(streets())return builtUp(i,j)
  return hash(mod(i, 64), j, 836) > 0.862 && ground(i * X + shift(j * Z), j * Z) > 9
}
// Keep the overhead atlas, peripheral scenery and walkable streets on one
// deterministic set of floor plans. Coordinates are in survey metres.
export function townSeed(i, j) {
  return rng((hash(mod(i, 64), j, 151) * 1e9) | 0)
}
export function blocksOf(i, j, r = townSeed(i, j)) {
  const blocks = foundations(i, j, r)
  const network = streets()
  if (network && blocks.length) skyline(network, i, j, blocks)
  return blocks
}
export function foundations(i, j, r = townSeed(i, j)) {
  const blocks = []
  if (!urban(i, j)) return blocks
  let tiers = 3 + Math.floor(4 * r())
  for (let u = -tiers; u <= tiers; u++)
    for (let v = -tiers; v <= tiers; v++) {
      let b = j * Z + v * 56,
        a = i * X + shift(b) + u * 64
      let w = 18 + r() * 12,
        d = 18 + r() * 14
      let h = 9 + Math.pow(r(), 2) * 186 * (1 - Math.max(Math.abs(u), Math.abs(v)) / (tiers + 1))
      let color = [0x929c9c, 0xd0cabe, 0x7e8584, 0xa3acb1, 0xb9b3a3][Math.floor(r() * 5)]
      if (!u || !v || ground(a, b) < 2 || (mod(i, 64) === 0 && j === -16)) continue
      blocks.push({ u, v, a, b, w, d, h, color })
    }
  return blocks
}
// Smooth the two tracks from the same chain of control points used by
// the lane map and by the foliage clearance test. Z is relative to home.
function fair(points) {
  for (let k = 0; k < 2; k++) {
    const result = [points[0]]
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [a, b] = points[i]
      for (let r of [0.25, 0.75]) result.push([mix(x, a, r), mix(z, b, r)])
    }
    result.push(points.at(-1))
    points = result
  }
  return points
}
export const farmWays = [
  fair([
    [-1.7, -4],
    [10, -8.76],
    [18.1, -12.2],
    [21, -20.2],
    [25.4, -23.4],
    [31.9, -24.2],
    [32, -30.25],
  ]),
  fair([
    [11, -9.17],
    [16.5, -11.7],
    [18, -15],
    [17, -29.7],
    [12.3, -42],
    [11.7, -52],
    [17, -57.2],
    [31, -57.6],
    [39.8, -58.2],
    [40, -66.6],
  ]),
]
const farmEdges = farmWays.flatMap((points) =>
  points.slice(1).map(([a, b], i) => {
    const [x, z] = points[i],
      dx = a - x,
      dz = b - z
    return [x, z, dx, dz, 1 / (dx * dx + dz * dz)]
  }),
)
export function driveDistance(x, z) {
  z -= homeZ
  if (x < -10 || x > 48 || z > 3 || z < -74) return 8
  let dist = 64
  for (let i = 0; i < farmEdges.length; i++) {
    let e = farmEdges[i],
      u = x - e[0],
      v = z - e[1]
    let t = clamp((e[2] * u + e[3] * v) * e[4])
    u -= e[2] * t
    v -= e[3] * t
    dist = Math.min(dist, u * u + v * v)
  }
  return Math.sqrt(dist)
}
// The sixth commercial bay is centred at 384m, not an outer edge.
// Reserve the full surveyed block and kerb for people, vehicles and
// planting. Use the same sheared chart as the lots and side streets.
function civicStrip(i, j, u, v, pad) {
  return Math.abs(u) < 417.25 + pad && Math.abs(v) < 392 + pad && urban(i, j)
}
export function developed(x, z, pad = 0, roads = true) {
  if(roads && (ribbonClearance(x,z,pad)||ribbonPaving(x,z,pad)))return true
  if(pumpReserve(x,z,pad+1.8)||bySiding(x,z,pad+1.02))return true
  if (grounds(x, z, pad) || setback(x, z, pad)) return true
  if (inBorough(x, z, pad)) return true
  if (Math.abs(z - aerodrome.z) < 28 + pad && onLawn(wrap(x), z, pad)) return true
  if (z > 49775 && southApron(x, z, pad)) return true
  if (pad >= 2.5 && forestOpening(x, z)) return true
  if (z < -38299 && z > -39094 && trailClearance(x, z, pad)) return true
  if (pillar(x, z, 6 + pad) || liftYard(x, z, pad) || atAccess(x, z, pad + 0.73)) return true
  if (z > 8840 && z < 9390 && labClearance(wrap(x), z, pad)) return true
  if (Math.abs(z - falls.z) < 192 && reserve(wrap(x), z)) {
    const x0 = wrap(x)
    if (protectedLand(x0, z, pad)) return true
    if (
      Math.abs(ground(x + 0.38, z) - ground(x - 0.38, z)) > 0.629 ||
      Math.abs(ground(x, z + 0.38) - ground(x, z - 0.38)) > 0.641
    )
      return true
  }
  if (Math.abs(z - park.centre) < 108 + pad && Math.hypot(wrap(x - park.x), z - park.centre) < 99 + pad)
    return true
  if (pad < 5.8 && driveDistance(x, z) < 2.14 + pad) return true
  if (Math.abs(x - 43.643) < 3.421 + pad && Math.abs(z - homeZ + 42.087) < 2.22 + pad) return true
  if (Math.abs(x - 2 * X) < 21 + pad && Math.abs(z + 49924.58) < 22 + pad) return true
  if (Math.abs(x + 21653.65) < 67 + pad && Math.abs(z - 29596.5) < 67 + pad) return true
  if (Math.abs(x - 38216.85) < 131 + pad && Math.abs(z - 5113.5) < 37 + pad) return true
  if (Math.abs(z - homeZ + 90) < 120 && Math.abs(wrap(x)) < 140)
    for (let [a, b, w, d] of estate)
      if (Math.abs(wrap(x) - a) < w + pad && Math.abs(z - b) < d + pad) return true
  let i = Math.round((x - shift(z)) / X),
    j = Math.round(z / Z)
  let dx = x - shift(z) - X * i,
    dz = z - Z * j
  if (civicStrip(i, j, dx, dz, pad)) return true
  if (roads && farmland(x, z, pad)) return true
  if (roads && (nurseryClearance(i, j, dx, dz, pad) || frontAt(x, z, pad + 0.93))) return true
  return Math.abs(dx) < 392 + pad && garden(x, z, pad)
}
export function crop(x, z) {
  if(ribbonClearance(x,z,1.38))return false
  if (grounds(x, z, 3.1) || farmland(x, z, 2.764)) return false
  if (setback(x, z, 0.49, 2.19)) return false
  if (inBorough(x, z)) return false
  const i = Math.round((x - shift(z)) / X),
    j = Math.round(z / Z)
  const dx = x - i * X - shift(z), dz = z - j * Z
  if (civicStrip(i, j, dx, dz, 2.12) || nurseryClearance(i, j, dx, dz, 18.79)) return false
  if (Math.abs(z - falls.z) < 192 && reserve(wrap(x), z)) return false
  const rx=roadGap(x,z)
  if(rx<14||garden(x,z,5.83))return false
  if (Math.abs(x - 14655) < 340 && Math.abs(z + 28125) < 340 && rx > 13) return true
  if (Math.abs(x) < 200 && Math.abs(z - homeZ) < 210 && x > 80 && z < homeZ - 20) return true
  return rx > 23 && woods(x, z) < 0.43 && harvestable(x, z)
}
