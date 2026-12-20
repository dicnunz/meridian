import { LinearFilter, LinearMipmapLinearFilter, DataTexture, Vector4 } from 'three'
import { bell } from '../bell/survey.js'
import { grade } from './grade.js'
const { round, min, max, abs, ceil, floor, exp, sqrt } = Math
export const nx = 2048,
  nz = 1536,
  step = 1.125
export const u0 = 1408,
  v0 = 864
const centreX = (x) => (x + u0) / step - 0.5,
  centreZ = (z) => (z + v0) / step - 0.5
const bin = (x, z) => floor(x / 32) + 4096 * floor(z / 32)
// A texel that receives less than half a unit always rounds to zero.
// Bound that radius using the next larger quarter-intensity. Evaluate
// the original falloff exactly inside the resulting circle. This matters
// most for the wide, faint contact band along every building in town.
const reach = Float64Array.from({ length: 1025 }, (_, n) => {
  const energy = n * 0.25
  let q = 0
  while ((energy * exp(-0.267 * q)) / (1 + 1.218 * q) >= 0.49999) q += 0.0625
  return q
})
function spot(pixels, x, z, h, energy, c, r) {
  if (energy < 0.5) return
  const i = centreX(x),
    j = centreZ(z)
  const cutoff = energy > 256 ? Infinity : h * h * reach[ceil(energy * 4)]
  const span = min(r, sqrt(cutoff) + 0.000001) / step // Always work at texel centres to keep changes continuous.
  const left = max(0, ceil(i - span)),
    right = min(nx - 1, floor(i + span))
  const near = max(0, ceil(j - span)),
    far = min(nz - 1, floor(j + span))
  const finite = h * h
  for (let a = near; a <= far; a++) {
    const dz = (a - j) * step
    const reachX = sqrt(max(0, cutoff - dz * dz)) / step + 0.000001
    const first = max(left, ceil(i - reachX)),
      last = min(right, floor(i + reachX))
    let id = (a * nx + first) * 4 + c
    for (let b = first; b <= last; b++, id += 4) {
      if (pixels[id] === 255) continue
      let dx = (b - i) * step
      let q = (dx * dx + dz * dz) / finite
      let weight = (energy * exp(-0.267 * q)) / (1 + 1.218 * q)
      pixels[id] = min(255, pixels[id] + round(weight))
    }
  }
}
export function lanternField() {
  const data = new Uint8Array(nx * nz * 4)
  const emitters = new Map()
  function glow(x, y, z, f = 1) {
    const h = max(3.647, (y - grade(x, z)) * 0.924 + 0.427)
    spot(data, x, z, h, 126 * f, 0, h * 3.094)
    const index = bin(x, z)
    if (!emitters.has(index)) emitters.set(index, [])
    emitters.get(index).push([x + bell.x, y, z + bell.z, f])
  }
  function shade(x, z, r, dark) {
    spot(data, x, z, r, 255 * dark, 1, max(1.312, r * 2.819))
  }
  function shop(x, z, r, f) {
    spot(data, x, z, r, f * 137, 2, r * 3.1)
  }
  function nearest(eye, out) {
    const x = eye.x - bell.x,
      z = eye.z - bell.z
    const i = bin(x, z)
    let n = 0
    const weights = scores
    for (let m = i - 4096; m <= i + 4096; m += 4096) {
      for (let k = m - 1; k <= m + 1; k++) {
        const items = emitters.get(k)
        if (!items) continue
        for (let lamp of items) {
          const dx = lamp[0] - eye.x,
            dy = lamp[1] - eye.y,
            dz = lamp[2] - eye.z
          const s = dx * dx + dy * dy + dz * dz
          if (s > 1023.99) continue
          const value = s / (0.692 + 0.321 * lamp[3])
          let j = n
          if (j >= out.length && value >= weights[j - 1]) continue
          if (n < out.length) n++
          while (j > 0 && weights[j - 1] > value) {
            if (j < out.length) {
              weights[j] = weights[j - 1]
              out[j].copy(out[j - 1])
            }
            j--
          }
          out[j].set(dx, dy, dz, lamp[3])
          weights[j] = value
        }
      }
    }
    for (let k = n; k < out.length; k++) out[k].w = 0
    return n
  }
  const scores = new Float64Array(16)
  function finish() {
    const texture = new DataTexture(data, nx, nz)
    texture.name = 'Public lighting and ground contact'
    texture.magFilter = LinearFilter
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.needsUpdate = true
    return texture
  }
  return { data, emitters, glow, shade, shop, nearest, finish }
}
export const lightsNearby = () => Array.from({ length: 10 }, () => new Vector4(0, 0, 0, 0))
