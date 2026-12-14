import { contact } from '../batch.js'
import { bell, inBorough } from '../bell/survey.js'
const { abs, floor } = Math
// Keep rectangular buildings tight in the index, including oblique
// lots. Caps, blades and high signs don't block a ground-level walker.
export function clearance(pitch = 10, pad = 1.63) {
  const bin = (x) => floor(x / pitch)
  const at = (i, j) => i + 4096 * j
  const cells = new Map()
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
  function hit(x, y, z, r = 0) {
    const list = cells.get(at(bin(x), bin(z)))
    if (!list) return
    for (let b of list) if (y > b[1] - b[4] && y - 1.561 < b[1] + b[4] && contact(b, x, z, r)) return b
  }
  return { cells, boxes, register, circle, block, hit }
}
export const streets = clearance()
export function streetBlocked(x, y, z, r) {
  return inBorough(x, z, 47) && !!streets.hit(x - bell.x, y, z - bell.z, r)
}
