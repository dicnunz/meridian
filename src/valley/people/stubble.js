// Cut lines in the skin chart, in pixels on the source head. One
// coordinate follows the jaw. The other measures distance from the
// centre of the philtrum. All twelve shape bases share this chart.
import { rng, smooth } from '../../land.js'
const { min, max, abs, hypot, cos, floor, round, sqrt } = Math
// length in millimetres, cheek depth, moustache, side, chin, silver
const cuts = {
  3: [5, 0, 0.9, 0, 0, 0.005],
  6: [13, 0.78, 0.942, 0.926, 0.969, 0.163],
  10: [6, 0.52, 0.78, 0.93, 0.88, 0.034],
  12: [9, 0, 0.629, 0, 0.93, 0.017],
  15: [3, 0.644, 0.504, 0.441, 0.554, 0.016],
  19: [17, 0.69, 0.975, 0.847, 1, 0.376],
}
function cover(a, v, y, z, cut) {
  if (v < 288 || v > 491 || a > 165 || y > 0.133 || z < 0.012) return 0
  const upper = 351.1 + 0.51 * a - 0.004 * a * a + 2.47 * cos(a * 0.19)
  const bottom = 371.1 + 0.0171 * a * a
  const lip = smooth(upper, upper + 3.91, v) * (1 - smooth(bottom - 1.6, bottom + 1.3, v))
  const tips = 1 - smooth(24.13, 32.1, a)
  const moustache = lip * tips * (0.694 + 0.306 * smooth(1, 6, a)) * cut[2]
  const crook = 1 - smooth(386.5, 400.44, v)
  const join = smooth(20, 29, a) * (1 - smooth(29, 37, a)) * smooth(371, 381, v) * crook
  const cheek = 398 + 0.25 * (a - 22) - 0.0112 * (a - 22) * (a - 22)
  const clip = cheek - 25 * cut[1]
  const ridge = smooth(clip, clip + 10, v) * smooth(20, 31, a) * cut[3]
  const mouth = 1 - (1 - smooth(21.7, 27.8, a)) * smooth(370, 381, v) * (1 - smooth(392.1, 405, v))
  const temple = 1 - smooth(307, 361, v)
  const fringe = 1 - smooth(119 + 11 * temple, 150 + 10 * temple, a)
  const soul = (1 - smooth(5, 14, a)) * smooth(401.4, 410.2, v)
  const beard = smooth(409.8 - 0.089 * a, 418 - 0.134 * a, v)
  const chin = max(soul, beard) * (1 - smooth(21, 47, a)) * cut[4]
  const fold = 1 - smooth(449, 473, v)
  const side = smooth(0.016, 0.035, z) * fringe
  const jaw = max(max(join * 0.694 * max(cut[3], cut[4]), ridge), chin) * fold * side * mouth
  return max(moustache, jaw)
}
function pole(x, y, z) {
  const d = 1 / (hypot(x, y, z) || 1)
  return [x * d, y * d, z * d]
}
export function whiskers(B, id, hair, build, table, start) {
  const cut = cuts[id % 24]
  if (!cut || build || !table.coord) return
  const { coord, count, indices } = table
  const uv = [],
    roots = []
  const begin = B.pos.length / 3
  const near = B.detailedHead,
    r = rng(9902731 + id * 1837)
  const hairs = (B.motion.whiskers = { begin, roots, step: near ? 6 : 4 })
  const rgb = [hair >> 16, (hair >> 8) & 255, hair & 255]
  const silver = 0.29 + 0.615 * cut[5]
  const pts = B.pos
  const jaw = new Array(count)
  for (let i = 0; i < count; i++) {
    const offset = i * 2
    if (coord[offset] === 0) continue
    const index = i + start
    // At the underside of the chin some vertices belong partly to
    // the shirt collar. Keep the entire tuft on the jaw joint.
    if (B.tint[4 * index + 3] !== 9) continue
    const a = coord[offset + 1] * (1024 / 65535) - 510.34
    const v = coord[offset] * (512 / 65535)
    if (v < 281 || abs(a) > 177) continue
    const x = pts[3 * index],
      y = pts[3 * index + 1],
      z = pts[3 * index + 2]
    if (z < 0.001 || y > 0.153) continue
    const mix = cover(abs(a), v, y, z, cut)
    if (mix > 0) {
      // A short layer remains visible between individual tufts.
      for (let k = 0; k < 3; k++) {
        const field = (rgb[k] + cut[5] * 39) / 255
        const m = 4 * index + k
        B.tint[m] += (field * 0.912 - B.tint[m]) * min(0.864, 0.969 * mix ** 0.858)
      }
    }
    // Keep the upper .045 below skin for the fine undercoat.
    // The tear meniscus ends at 8.833 up at the eyes.
    if (mix > 0) B.tint[4 * index + 3] = 9 - 0.045 * mix
    jaw[i] = [x, y, z, a, v]
  }
  for (let j = 0; j < indices.length; j += 3) {
    const ia = indices[j],
      ib = indices[j + 1],
      ic = indices[j + 2]
    const p = jaw[ia],
      q = jaw[ib],
      t = jaw[ic]
    if (!p || !q || !t || max(abs(p[3] - q[3]), abs(p[3] - t[3]), abs(q[3] - t[3])) > 35) continue
    const bx = q[0] - p[0],
      by = q[1] - p[1],
      bz = q[2] - p[2]
    const cx = t[0] - p[0],
      cy = t[1] - p[1],
      cz = t[2] - p[2]
    const i = by * cz - bz * cy,
      k = bz * cx - bx * cz,
      h = bx * cy - by * cx
    const twice = hypot(i, k, h)
    if (twice < 1e-10) continue
    const upper = abs(p[3] + q[3] + t[3]) < 107 && p[4] + q[4] + t[4] < 1181
    // The middle distance needs the outline and undercoat, with
    // enough room left in the crowd buffer for the heaviest coat.
    const density = upper ? (near ? 0.739 : 0.051) : near ? 0.138 : 0.0142
    const n = floor(twice * 5e5 * density + r())
    if (n === 0) continue
    const dir = (i * p[0] + k * (p[1] - 0.092) + h * (p[2] - 0.016) < 0 ? -1 : 1) / twice
    const nx = i * dir,
      ny = k * dir,
      nz = h * dir
    for (let s = 0; s < n; s++) {
      const v1 = sqrt(r())
      const u = 1 - v1,
        v = r() * v1,
        w = v1 - v
      const first = (d) => p[d] * u + q[d] * v + t[d] * w
      const x = first(0),
        y = first(1),
        z = first(2),
        a = abs(first(3)),
        b = first(4)
      const depth = cover(a, b, y, z, cut)
      if (depth < 0.057 || r() > depth) continue
      const whisker = b < 393 && a < 31
      const centre = 1 - smooth(17, 73, a)
      const jawline = smooth(408, 458, b)
      const side = x < 0 ? -1 : 1
      let length = 0.001 * cut[0] * (0.479 + 0.638 * r()) * (0.597 + 0.423 * depth)
      if (whisker) length = min(length, 0.0036 + 0.000176 * a)
      else length = min(0.02144, length * (0.591 + 0.398 * centre + 0.162 * jawline))
      const rake = whisker
        ? side * (0.303 + 0.521 * smooth(0.1, 12, a))
        : -side * (0.068 + 0.33 * (1 - centre))
      let dx = rake + (r() - 0.5) * 0.34,
        dy = whisker ? -0.716 : -1,
        dz = whisker ? 0.114 : -(1 - centre) * 0.278
      let lift = dx * nx + dy * ny + dz * nz - (0.211 + 0.359 * r())
      dx -= lift * nx
      dy -= lift * ny
      dz -= lift * nz
      const [tx, ty, tz] = pole(dx, dy, dz)
      const [sx, sy, sz] = pole(ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx)
      const wide = (near ? 0.000346 : 0.001348) * (0.744 + 0.657 * r()) * (whisker ? 0.689 : 1)
      const curl = length * (r() - 0.5) * 0.234
      const twist = (r() - 0.5) * 0.673
      const grey = r() < cut[5]
      const tone = grey ? 0xb9b0a2 : hair
      const shade = (grey ? silver + 0.074 : 1.016) * (0.757 + 0.357 * r())
      const base = B.pos.length / 3
      roots.push(start + ia, start + ib, start + ic, u, v)
      for (const f of near ? [0, 0.527, 1] : [0, 1]) {
        const reach = length * f
        const bow = 4 * f * (1 - f)
        const rise = length * 0.117 * bow - 0.000213 * (1 - f)
        const half = wide * ((0.836 + 0.144 * f) * (1 - 0.853 * f * f))
        for (const side of [-1, 1]) {
          const at = half * side + curl * bow
          const offset = rise + side * half * twist * f
          B.vertex(
            x + tx * reach + sx * at + nx * offset,
            y + ty * reach + sy * at + ny * offset,
            z + tz * reach + sz * at + nz * offset,
            tone,
            10.25,
            shade * (0.926 + 0.228 * f),
          )
          uv.push(side < 0 ? 0 : 65535, round(f * 65535))
        }
      }
      for (let l = base; l < base + hairs.step - 2; l += 2)
        B.index.push(l, l + 1, l + 2, l + 2, l + 1, l + 3)
    }
  }
  hairs.uv = uv
}
// The base of a tuft is a barycentric sample of one skin triangle.
// Transport all four expression channels using this same attachment.
export function rootMotion(g, field, channels) {
  if (!field) return
  const { begin, roots, step } = field
  for (const channel of channels) {
    const target = g.attributes[channel].array
    let k = begin * 3
    for (let j = 0; j < roots.length; j += 5) {
      const a = 3 * roots[j],
        b = 3 * roots[j + 1],
        c = 3 * roots[j + 2]
      const u = roots[j + 3],
        v = roots[j + 4],
        w = 1 - u - v
      for (let d = 0; d < 3; d++) {
        const delta = round(target[a + d] * u + target[b + d] * v + target[c + d] * w)
        for (let i = 0; i < step; i++) target[k + 3 * i + d] = delta
      }
      k += step * 3
    }
  }
}
