import { contact } from '../batch.js'
import { bell, inBorough } from '../bell/survey.js'
const { abs, floor } = Math
// Keep rectangular buildings tight in the index, including oblique
// lots. Caps, blades and high signs don't block a ground-level walker.
export function clearance(pitch = 10, pad = 1.63) {
  const bin = (x) => floor(x / pitch)
  const at = (i, j) => i + 4096 * j
  const cells = new Map()
  // One shop is open to the player at a time. All neighbouring prisms
  // and the rails along either side still take part in the same query.
  let suite = null,
    mayEnter = null
  function doorway(shape, test) {
    suite = shape
    mayEnter = test
  }
  const boxes = []
  function register(q) {
    const [x, y, z, w, h, d, a = 1, b = 0] = q
    let rx = w * abs(a) + d * abs(b) + pad,
      rz = w * abs(b) + d * abs(a) + pad
    boxes.push(q)
    for (let j = bin(z - rz); j <= bin(z + rz); j++)
      for (let i = bin(x - rx); i <= bin(x + rx); i++) {
        let k = at(i, j)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(q)
      }
    return q
  }
  function circle(p, y, r, h, offset = 0) {
    return register([p[0], y + h * 0.5 + offset, p[1], r, h * 0.5, r, 1])
  }
  function block(p, y, w, h, d, yaw = 0, offset = 0) {
    return register([
      p[0],
      y + h * 0.5 + offset,
      p[1],
      w * 0.5,
      h * 0.5,
      d * 0.5,
      Math.cos(yaw),
      Math.sin(yaw),
    ])
  }
  // A convex outline retains clipped corners and the diagonal of a
  // narrow lot. Store planes locally, for the same precision as boxes.
  function prism(ring, bottom, top) {
    let a = Infinity,
      b = Infinity,
      c = -Infinity,
      d = -Infinity
    for (let [x, z] of ring) {
      a = Math.min(a, x)
      b = Math.min(b, z)
      c = Math.max(c, x)
      d = Math.max(d, z)
    }
    const x = (a + c) * 0.5,
      z = (b + d) * 0.5
    const side = new Float32Array(3 * ring.length)
    let [p, q] = ring.at(-1)
    for (let i = 0; i < ring.length; i++) {
      const [u, v] = ring[i]
      const length = Math.hypot(u - p, v - q)
      const nx = (v - q) / length,
        nz = (p - u) / length
      side[3 * i] = nx
      side[3 * i + 1] = nz
      side[3 * i + 2] = (p - x) * nx + (q - z) * nz
      p = u
      q = v
    }
    return register([
      x,
      (bottom + top) * 0.5,
      z,
      (c - a) * 0.5,
      (top - bottom) * 0.5,
      (d - b) * 0.5,
      1,
      0,
      side,
    ])
  }
  function hit(x, y, z, r = 0) {
    const list = cells.get(at(bin(x), bin(z)))
    if (!list) return
    test: for (let b of list) {
      if (y <= b[1] - b[4] || y - 1.561 >= b[1] + b[4] || !contact(b, x, z, r)) continue
      if (b.length === 9) {
        const s = b[8],
          dx = x - b[0],
          dz = z - b[2]
        for (let i = 0; i < s.length; i += 3) if (dx * s[i] + dz * s[i + 1] > s[i + 2] + r) continue test
      }
      if (b === suite && mayEnter(x, y, z, r)) continue
      return b
    }
  }
  return { cells, boxes, register, circle, block, prism, hit, doorway }
}
export const streets = clearance()
export function streetBlocked(x, y, z, r) {
  return inBorough(x, z, 47) && !!streets.hit(x - bell.x, y, z - bell.z, r)
}
