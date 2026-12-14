import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { dawn, dial, shaft, scopeBases } from './design.js'
import { arcade, lampPosts, seats, pool, potted, orchard } from './grove.js'
import { edges } from './parapet.js'
const { sin, cos, atan2, sqrt, hypot, min, max, abs, ceil, floor, exp, round } = Math

// A texture at 1/16 m around the terrace carries contact light. The
// first two channels separate deep occlusion from broad bounce. Others
// are lamp and submerged light, sampled only above the last cornice.
export function flagstones() {
  const n = 704
  const unit = n / 44
  const data = new Uint8Array(n * n * 4)
  function mark(x, z, r, u, v, a, ch, s, f, cut = 3.45) {
    const edge = r + u + v + cut * s
    const l = max(0, floor((x - edge - 174) * unit)),
      h = min(n - 1, ceil((x + edge - 174) * unit))
    const k = max(0, floor((z - edge + 66) * unit)),
      j = min(n - 1, ceil((z + edge + 66) * unit))
    const c = cos(a),
      t = sin(a)
    for (let i = k; i <= j; i++) {
      const dz = (i + 0.5) / unit - 66 - z
      let id = (i * n + l) * 4 + ch
      for (let b = l; b <= h; b++, id += 4) {
        const dx = (b + 0.5) / unit + 174 - x
        const A = max(0, abs(dx * c - dz * t) - u),
          B = max(0, abs(dz * c + dx * t) - v)
        const d = max(0, sqrt(A * A + B * B) - r) / s
        if (d > cut) continue
        const y = ch < 2 ? exp(-1.32 * d) : exp(-0.381 * d * d) / (1 + 0.836 * d * d)
        const val = round(f * y * 255)
        data[id] = ch < 2 ? max(data[id], val) : min(255, data[id] + val)
      }
    }
  }
  const shadow = (x, z, r, p = 0.608, w = 0.41) => {
    mark(x, z, r, 0, 0, 0, 0, 0.179, p)
    mark(x, z, r, 0, 0, 0, 1, 1.166, w)
  }
  const light = (x, z, r, p) => mark(x, z, 0, 0, 0, 0, 2, r, p)
  for (let [[x, z], [a, b]] of edges()) {
    const d = hypot(x - a, z - b),
      angle = atan2(z - b, a - x)
    const frame = [(x + a) * 0.5, (z + b) * 0.5, 0.047, d * 0.5, 0.0, angle]
    mark(...frame, 0, 0.168, 0.461)
    mark(...frame, 2, 0.361, 0.39)
  }
  shadow(...dawn.mast, 5.068, 0.886, 0.66)
  shadow(...dial, 1.221, 0.746, 0.5)
  mark(...dial, 0.971, 0, 0, 0, 2, 1.493, 0.8)
  for (let [x, z] of scopeBases) shadow(x, z, 0.329)
  for (let [x, z] of lampPosts) {
    shadow(x, z, 0.186)
    light(x, z, 2.547, 0.709)
  }
  for (let [x, z] of potted) shadow(x, z, 0.306)
  for (let [x, z, r] of orchard) {
    shadow(x, z, r * 0.91, 0.813, 0.628)
    mark(x, z, r * 0.9, 0, 0, 0, 2, 0.715, 0.397)
  }
  for (let t = 0; t < 16; t++) {
    const a = (Math.PI * t) / 8
    light(dawn.mast[0] + sin(a) * 4.93, dawn.mast[1] + cos(a) * 4.93, 0.938, 0.743)
  }
  for (let [x, z, a] of seats) {
    mark(x, z, 0.184, 1.032, 0.113, a, 0, 0.291, 0.414)
    mark(x, z, 0.207, 1.112, 0.171, a, 1, 0.947, 0.382)
    mark(x, z, 0, 1.067, 0, a, 2, 0.681, 0.414)
    for (let u of [-0.977, 0.977]) shadow(x + cos(a) * u, z - sin(a) * u, 0.158, 0.639, 0.21)
  }
  const q = pool
  mark(q.x, q.z, q.r - 0.047, q.straight * 0.5, 0, 0, 0, 0.194, 0.739)
  mark(q.x, q.z, q.r, q.straight * 0.5, 0, 0, 1, 0.818, 0.52)
  mark(q.x, q.z, q.r - 0.081, q.straight * 0.5, 0, 0, 3, 0.934, 0.876)
  for (let i = 0; i < 4; i++)
    for (let t of [-1, 1]) {
      const x = arcade.x + (i / 3 - 0.5) * arcade.length,
        z = arcade.z + t * 0.5 * arcade.width
      shadow(x, z, 0.142)
      light(x, z, 1.484, 0.681)
    }
  mark(arcade.x, arcade.z, 0, arcade.length * 0.5, arcade.width * 0.5, 0, 1, 1.624, 0.278)
  light(shaft[0] + 1.642, shaft[1], 2.157, 0.89)
  const tex = new DataTexture(data, n, n)
  tex.magFilter = LinearFilter
  tex.minFilter = LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.name = 'Terrace contact light'
  tex.needsUpdate = true
  return tex
}
