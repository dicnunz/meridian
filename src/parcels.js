import { roadHeight } from './roads/grade.js'
import { crossings } from './roads/tarmac.js'
import { streetRow } from './roads/verge.js'
import { streets } from './roads/state.js'
import { distance } from './roads/tiles.js'
import { inBorough } from './bell/survey.js'
import { pasture } from './range.js'
import { X, Z, homeZ, ground, raw, shift, urban, hash, wrap } from './land.js'
import { nearPark } from './ballpark.js'

// Each settlement has a square of 8 x 8 addresses in the same texture
// as the city mask. Each side of its central road has 32 possible sites.
// Keep the encoding integral so the front paths seen from orbit meet
// the porch steps and the gates seen at eye level.
let addresses = null,
  rows = null
const index = (i, j, s) => ((i + 32) & 63) * 8 + (s & 7) + 512 * ((j + 32) * 8 + (s >> 3))
function slotOf(k) {
  return Math.abs(k) - 1 + (k < 0 ? 16 : 0)
}
// One row has houses on both sides. Two red bytes locate the surveyed
// street, so both opposing drives are lit and painted to the centreline,
// even where a village has moved a few hundred metres around a hill.
export function streetByte(k, slot) {
  if (!rows) return addresses[k * 4]
  const code = rows[k] + 32768
  return slot < 32 ? code & 255 : code >> 8
}
export function plotSide(x, z, i, j, k) {
  if (!rows) return x - i * X - shift(z)
  if (k === 0 || Math.abs(k) > 16 || j < -31 || j > 31) return Infinity
  const offset = rows[index(i, j, slotOf(k))]
  return offset === -32768 ? Infinity : x - i * X - offset / 64
}
export function parcels() {
  return addresses
}
export function layOut() {
  addresses = null
  const net = streets()
  rows = net ? new Int16Array(512 * 512).fill(-32768) : null
  const data = new Uint8Array(512 * 512 * 4)
  for (let j = -32; j < 32; j++)
    for (let i = -32; i < 32; i++) {
      const city = urban(i, j)
      for (let slot = 0; slot < 64; slot++) {
        const at = 4 * ((i + 32) * 8 + (slot & 7) + 512 * ((j + 32) * 8 + (slot >> 3)))
        data[at] = city ? 255 : 0
        if (j === -32) continue
        const k = (slot & 15) + 1,
          side = slot < 32 ? -1 : 1,
          row = slot & 16 ? -k : k
        const seed = (i & 63) + j * 64,
          code = row * 2 + (side > 0 ? 1 : 0)
        const baseline = j * Z + 44 * row
        if (k < (city ? 10 : 1)) continue
        const reg = net ? streetRow(net, i, baseline) : 0
        if (reg === null) continue
        if (rows) rows[at >> 2] = reg
        // Neighbours cluster in little groups. Keep meadow between one
        // cluster and the next, especially beyond the village boundary.
        let share = 0.433
        if (net && !(i === 0 && j === -16)) {
          const owners = hash(seed, Math.floor((row + hash(seed, 37) * 3) / 4), 536)
          const ring = hash(seed, row > 0 ? 1 : -1, 369)
          share = (city ? 0.492 : 0.28) + owners * 0.386 + ring * 0.265
          if (!city && ring < 0.297 && owners < 0.587) share = 0.064
          else if (!city && owners < 0.18) share *= 0.33
        }
        if (hash(seed, code, 54) < 1 - share) continue
        // Individual drives bend very slightly with the survey road.
        const minDepth = net && !(i === 0 && j === -16) ? 62 : 33
        const depth = minDepth + Math.round(hash(seed, code, 771) * (235 - minDepth))
        const delta = 128 + Math.round((hash(seed, code, 309) - 0.5) * 165)
        const z = baseline + (delta - 128) / 16
        const throat = i * X + (net ? reg / 64 : shift(z))
        const x = throat + side * (20 + depth / 8)
        if (net) {
          if (distance(net, x, z, 21) < 20) continue
          // The shed, orchard and front steps need a clear drive on a
          // convex curve. Exclude any plot bisected by a joining arm.
          if (distance(net, throat + side * 13, z, 10) < 9.6) continue
        }
        if (i === 0 && j === -16 && Math.abs(z - homeZ) < 248) continue
        if (inBorough(x, z, 23.6)) continue
        if (nearPark(wrap(x), z, 131) || pasture(x, z, 13)) continue
        const h = ground(x, z)
        if (h < 6.1 || h > 363) continue
        const step = ground(x - side * 8.68, z)
        if (step < h - 1.585 || step > h + 1.07) continue
        if (ground(x - side * (14 + depth / 8), z) < 4.9) continue
        if (
          Math.max(
            Math.abs(ground(x - 5, z - 5.9) - h),
            Math.abs(ground(x + 5, z - 5.9) - h),
            Math.abs(ground(x - 5, z + 5.9) - h),
            Math.abs(ground(x + 5, z + 5.9) - h),
          ) > 1.82
        )
          continue
        if (net && distance(net, x, z, 36) < 35 && !stableVeranda(net, x, z, h)) continue
        data[at + 1] = depth
        data[at + 2] = delta
        data[at + 3] = 1 + Math.floor(hash(seed, code, 464) * 255)
      }
    }
  addresses = data
  return data
}
// The terrace cannot displace the camber of a nearby bend. Check
// both ends of the porch after grading the street and its shoulder.
function stableVeranda(net, x, z, h) {
  for (let dx of [-8.82, 0, 8.82])
    for (let dz of [-6.16, 0, 6.16]) {
      if (Math.abs(roadHeight(net, x + dx, z + dz, h) - h) > 0.003) return false
    }
  return true
}
export function address(i, j, k, side) {
  if (!k || Math.abs(k) > 16 || j < -31 || j > 31) return
  const slot = Math.abs(k) - 1 + (k < 0 ? 16 : 0) + (side > 0 ? 32 : 0)
  const at = 4 * (((i + 32) & 63) * 8 + (slot & 7) + 512 * ((j + 32) * 8 + (slot >> 3)))
  const data = addresses
  if (!data[at + 3]) return
  const z = j * Z + 44 * k + (data[at + 2] - 128) / 16
  const depth = 20 + data[at + 1] / 8
  const x = i * X + (rows ? rows[at >> 2] / 64 : shift(z)) + side * depth
  return { x, z, depth, side, style: data[at + 3], open: true }
}
export function entrance(x, z, pad = 0) {
  const u = x - shift(z),
    i = Math.round(u / X),
    j = Math.round(z / Z),
    row = Math.round((z - j * Z) / 44)
  if (Math.abs(u - i * X) > 392 + pad) return false
  const d = plotSide(x, z, i, j, row)
  if (Math.abs(d) > 61 + pad) return false
  const a = address(i, j, row, d > 0 ? 1 : -1)
  return !!a && Math.abs(z - a.z) < 2.12 + pad && (x - a.x) * a.side < 0
}
export function garden(x, z, pad = 0) {
  const u = x - shift(z),
    i = Math.round(u / X),
    j = Math.round(z / Z),
    row = Math.round((z - j * Z) / 44)
  if (Math.abs(u - i * X) > 392 + pad) return false
  const d = plotSide(x, z, i, j, row)
  if (Math.abs(d) > 61 + pad) return false
  const a = address(i, j, row, d > 0 ? 1 : -1)
  if (!a) return false
  const w = Math.abs(z - a.z),
    v = (x - a.x) * a.side
  if (a.style % 3 === 1) {
    const s = a.style & 8 ? -1 : 1
    const t = Math.min(1, Math.max(0, (-v - 4.4) / 12.21))
    const fork = s * 7.83 * (1 - t * t * (3 - 2 * t))
    if (v >= -5.4 - pad && v < 5.21 + pad && Math.abs(z - a.z - 7.83 * s) < 3.12 + pad) return true
    if (v < -3 && v > -17 - pad && Math.abs(z - a.z - fork) < 2.34 + pad) return true
  }
  return (w < 7.38 + pad && v > -10.32 - pad && v < 6.67 + pad) || (w < 2.27 + pad && v < 0)
}
export function gardenTrees(x, z, size, plant) {
  const x0 = x + size * 0.5,
    z0 = z + size * 0.5,
    i = Math.round((x0 - shift(z0)) / X)
  if (Math.abs(x0 - i * X - shift(z0)) > size * 0.5 + 439) return
  for (let j = Math.round((z - 21) / Z); j <= Math.round((z + size + 21) / Z); j++) {
    const from = Math.max(-16, Math.round((z - j * Z - 21) / 44))
    const to = Math.min(16, Math.round((z + size - j * Z + 21) / 44))
    for (let k = from; k <= to; k++)
      for (let s = -1; s <= 1; s += 2) {
        const a = address(i, j, k, s)
        if (!a) continue
        const at = (u, v, w, t) => {
          const X1 = a.x + u * s,
            Z1 = a.z + v
          if (
            X1 >= x &&
            X1 < x + size &&
            Z1 >= z &&
            Z1 < z + size &&
            !pasture(X1, Z1, 1) &&
            (!streets() || distance(streets(), X1, Z1, 8) > 7.75)
          )
            plant(X1, Z1, w, t, true)
        }
        const r = (n) => hash(a.style, n, k),
          p = a.style & 8 ? -1 : 1
        if (r(0) > 0.13) at(8 + 6 * r(1), p * (6 + 6 * r(2)), 10 + 9 * r(3), a.style % 3)
        if (r(4) > 0.32)
          at(
            -6 - 5 * r(5),
            p * ((a.style % 3 === 1 ? 13.69 : 10) + 1.2 * r(6)),
            9 + 8 * r(7),
            r(8) > 0.37 ? 0 : 2,
          )
        if (r(9) > 0.28) at(-7 - 6 * r(10), -p * (8 + 5 * r(11)), 5.5 + 7.6 * r(12), 1)
        const line = r(13)
        if (line > 0.22) {
          const stops = 3 + Math.floor(5 * r(16))
          for (let n = 0; n < stops; n++)
            at(5 - 3.27 * n, -p * (13.6 + 0.86 * r(n + 80)), 3.16 + 3.69 * r(n + 40), 3)
        }
      }
  }
}

// Blend the foundation and porch into the hillside using the same
// finite-width terrace in the physics and terrain vertex paths.
export function gardenGrade(x, z, h) {
  if (!addresses || h <= 1 || h > 375) return h
  const u = x - shift(z),
    i = Math.round(u / X),
    j = Math.round(z / Z),
    row = Math.round((z - j * Z) / 44)
  if (Math.abs(u - i * X) > 392) return h
  const d = plotSide(x, z, i, j, row)
  if (Math.abs(d) > 70 || Math.abs(d) < 6) return h
  const a = address(i, j, row, d > 0 ? 1 : -1)
  if (!a) return h
  const e = Math.max(0, Math.abs(x - a.x) - 8.88),
    f = Math.max(0, Math.abs(z - a.z) - 6.18)
  const r = e * e + f * f
  if (r >= 37.9456) return h
  const v = Math.max(0, (Math.sqrt(r) - 0.18) / 5.98)
  const base = raw(a.x, a.z)
  return base + (h - base) * v * v * (3 - 2 * v)
}
export const gardenSurvey = `
${crossings}
vec4 plotAt(vec2 p,vec2 r){
   if(abs(r.x)>392.)return vec4(0.);
   float k=floor(r.y/44.+.5);
   if(k==0.||abs(k)>16.)return vec4(0.);
   vec2 ward=floor((p-vec2(laneShift(p.y),0.))/vec2(X,Z)+.5);
   if(abs(ward.y)>31.)return vec4(0.);
   float slot=abs(k)-1.+(k<0.?16.:0.);
   vec2 pixel=(ward+32.)*16.+vec2(mod(slot,16.),floor(slot/16.));
   vec4 west=floor(siteAt((pixel+.5)/1024.)*255.+.5);
   vec4 east=floor(siteAt((pixel+vec2(.5,2.5))/1024.)*255.+.5);
   float road=p.x-ward.x*X-(west.x+east.x*256.-32768.)/64.;
   vec3 code=road>.0?east.gba:west.gba;
   if(code.z<.5||abs(road)>70.)return vec4(0.);
   float dz=r.y-44.*k-(code.y-128.)*.0625;
   float dx=road-sign(road)*(20.+.125*code.x);
   return vec4(dx,dz,code.z,road);
}
`
