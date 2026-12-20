import { R } from '../land.js'

// On a moving camera there is a large gap between the distance where
// window geometry stops and the distance where a skyline is shorter
// than a pixel. Extract the occupied tiers during construction, while
// the worker still has the exact dimensions and finished colours.
import { profile } from '../downtown/capitals.js'
export const recordWidth = 12
export const nearLimit = 975
export function blockBook() {
  const tall = [],
    low = []
  const roof = 0x6b706e
  function mass(x, y, z, w, h, d, face, cap = roof, kind = 0, seed = 0, a = 1, b = 0) {
    if (h <= 0.011) return
    // Colours can be represented exactly in a single 24-bit significand.
    // Keep forecourts and the low outer districts in a second range.
    const array = kind === 1 ? low : tall
    array.push(x, y + h, z, h, a, b, w * 0.5, d * 0.5, face, cap, kind, seed & 65535)
  }
  function landmark(c) {
    const { x, y, z, w, d, col, tile, height, family, key } = c
    const waist = height * (family === 1 || family === 3 ? 0.751 : 0.493)
    const scale = family === 6 ? 0.883 : 0.774
    mass(x, y, z, w * 0.942, waist, d * 0.942, col, tile, 2, key)
    mass(x, y + waist, z, w * scale, height - waist, d * scale, tile, col, 2, key)
    const mast = profile(c) - height,
      bar = family === 0 || family === 7 ? 0.087 : 0.206
    mass(x, y + height, z, w * bar, mast, d * bar, col, tile, 3, key)
  }
  function finish(geometry) {
    if (!geometry || (!tall.length && !low.length)) return
    const data = new Float32Array(tall.length + low.length)
    data.set(tall)
    data.set(low, tall.length)
    geometry.userData.district = { data, high: tall.length / recordWidth }
  }
  return { mass, landmark, finish }
}
export function districtVolume(g) {
  if (!g.boundingSphere) g.computeBoundingSphere()
  return g.boundingSphere
}

const { sin, cos } = Math
export const lowDistrictRange = 6634
export function selectTowns(local, eye, planes, sphere, streets, out, limit) {
  out.length = 0
  let count = 0
  for (const sector of local) {
    const { center: c, radius: r, data, high } = sector
    // This is the same chord and the same subtraction of the unpadded
    // radius used for the full district in the camera visibility pass.
    const a = (c.x - eye.x) / R
    sphere.center.set((R - c.y) * sin(a), c.y - eye.y + (R - c.y) * (1 - cos(a)), c.z - eye.z)
    const distance = sphere.center.length() - r
    if (distance <= nearLimit) continue
    sphere.radius = r + 4
    if (!planes.intersectsSphere(sphere) || streets?.covered(sphere, 0.451)) continue
    let use = distance < lowDistrictRange ? data.length / recordWidth : high
    if (count + use > limit) use = high
    if (use === 0 || count + use > limit) continue
    out.push(data, use)
    count += use
  }
  return count
}
