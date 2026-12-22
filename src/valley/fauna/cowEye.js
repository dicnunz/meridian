import { hash } from '../../land.js'
const { PI, sin, cos, abs, max } = Math
const ink = 0x1d120e,
  rim = 0x211410
// Rest X points toward the back corner on the right, forward on
// the left. Each ring is skewed the same way as the real fissure.
export function orbit(b, s, roe = false) {
  b.joint = 2
  const level = b.level
  if (roe) b.rest(0.0815 * s, 1.297, 0.7155, -0.151, s * 1.155, 0.033 * s)
  else b.rest(0.138 * s, 1.445, 1.33, 0, s * 1.102)
  const aspect = roe ? 1.17 : 1
  const count = [9, 19, 41][level]
  function vertex(a, r, h, z, w, mat, col) {
    const c = cos(a),
      v = sin(a)
    const x = c * r
    const yc = v * h * (1 - 0.126 * c * c) * (v < 0 ? 0.867 : 1)
    const y = 0.112 * s * x + yc
    const closed = 0.00236 * (1 - c * c)
    if (roe && mat === 12) z -= 0.0081 * Math.max(0, Math.min(1, (r - 0.0258) / 0.025)) * (1 - 0.331 * v)
    const pos = b.vertex(x, aspect * y, z, col, roe ? (mat === 5 ? 8 : 18) : mat)
    const dy = -(yc + closed) * w
    const dz = w * (0.00365 * (v * v) - 0.00018)
    b.mark(pos, x, y, dy, dz)
  }
  function strip(rows, mat) {
    let start = b.nodes.length
    for (let i = 0; i < rows.length; i++) {
      let [r, h, z, d, w, c] = rows[i]
      for (let k = 0; k < count; k++) {
        const a = (k / count) * PI * 2
        const axis = cos(a)
        vertex(a, r, h, z - d * axis * axis, w, mat, c)
        if (i) {
          const prev = start + (i - 1) * count + k,
            next = start + (i - 1) * count + ((k + 1) % count)
          b.index.push(prev, prev + count, next, prev + count, next + count, next)
        }
      }
    }
  }
  const cornea = []
  const layers = [2, 3, 6][level]
  for (let k = 0; k <= layers; k++) {
    let t = max(0.002, k / layers)
    cornea.push([0.0233 * t, 0.01291 * t, 0.0193 - 0.00365 * t * t, 0.0077 * t * t, 1, ink])
  }
  strip(cornea, 5)
  let lid = [
    [0.0233, 0.01291, 0.01565, 0.0077, 1, 0x281915],
    [0.0244, 0.01412, 0.01723, 0.0086, 0.984, 0x24201c],
    [0.0266, 0.01572, 0.0151, 0.0071, 0.904, rim],
    [0.0317, 0.01919, 0.01241, 0.0065, 0.463, 0x39241b],
    [0.0351, 0.02333, 0.00857, 0.00785, 0.176, 0x654836],
    [0.0391, 0.02671, 0.00897, 0.00932, 0.068, 0x593f2a],
    [0.0487, 0.03464, 0.00563, 0.01117, 0, 0x614332],
    [0.0609, 0.04618, -0.01583, 0.009, 0, 0x654538],
  ]
  if (!level) lid = [lid[0], lid[3], lid[7]]
  strip(lid, 12)
  if (level === 2) {
    // Upper and lower lashes share lid travel. A tangent ribbon is
    // preferable at this size to a forest of little solid cylinders.
    for (let j = 0; j < 2; j++)
      for (let n = 0; n < (j ? 18 : 40); n++) {
        const a = (j ? -1 : 1) * PI * (0.05 + (0.896 * (n + hash(n, j, 32))) / (j ? 18 : 40))
        const u = cos(a),
          v = sin(a)
        const x = 0.02401 * u,
          y = 0.112 * s * x + 0.01374 * v * (1 - 0.126 * u * u) * (v < 0 ? 0.867 : 1)
        const z = 0.0163 - 0.0081 * u * u
        const curl = (1 - u * u) * 0.00365 - 0.00018
        const len = (j ? 0.0077 : 0.0193) * (0.652 + 0.507 * hash(n, j, 35)) * (0.47 + 0.538 * abs(v))
        const dy = 0.112 * s * x - y - 0.00236 * (1 - u * u)
        const start = b.nodes.length
        for (let i = 0; i < 3; i++) {
          const t = i / 2,
            w = (1 - t * 0.913) * (0.00024 + 0.00023 * hash(n, j, 1416))
          for (let sign of [-1, 1]) {
            const px = x + sign * w + len * t * (0.279 * s + 0.252 * u)
            const py = y + len * t * (j ? -0.473 : 0.126 + 0.294 * t)
            const pz = z + len * t * (0.942 - 0.12 * t)
            const id = b.vertex(px, aspect * py, pz, ink, roe ? 19 : 13)
            b.mark(id, px, py, dy - (j ? 0.0 : 0.556) * len * t, curl)
          }
        }
        for (let k of [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5]) b.index.push(start + k)
      }
  }
  b.rest()
}
