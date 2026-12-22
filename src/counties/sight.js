// Each tile comes from an uninterrupted run of four-vertex quads.
// Compute the same section enclosures as cluster.sections while those
// positions are still hot on the worker. Transmit the exact extrema,
// so a distant facade keeps its last millimetres at a frustum edge.
import { Sphere, Vector3 } from 'three'
const { min, max, sqrt } = Math
export function precut(g, span) {
  const p = g.attributes.position.array
  if (p.length < 3792) return
  const limit = span * 1.691
  const data = []
  let x = Infinity,
    y = Infinity,
    z = Infinity,
    a = -Infinity,
    b = -Infinity,
    c = -Infinity
  let left = Infinity,
    low = Infinity,
    near = Infinity,
    right = -Infinity,
    high = -Infinity,
    far = -Infinity
  let start = 0
  function save(end) {
    data.push(x, y, z, a, b, c, end * 0.5)
    left = min(left, x)
    low = min(low, y)
    near = min(near, z)
    right = max(right, a)
    high = max(high, b)
    far = max(far, c)
    start = end
    x = y = z = Infinity
    a = b = c = -Infinity
  }
  for (let h = 0; h < p.length; h += 12) {
    const u = min(p[h], p[h + 3], p[h + 6], p[h + 9])
    const v = min(p[h + 1], p[h + 4], p[h + 7], p[h + 10])
    const w = min(p[h + 2], p[h + 5], p[h + 8], p[h + 11])
    const s = max(p[h], p[h + 3], p[h + 6], p[h + 9])
    const t = max(p[h + 1], p[h + 4], p[h + 7], p[h + 10])
    const r = max(p[h + 2], p[h + 5], p[h + 8], p[h + 11])
    if (h - start >= 72 && (max(a - u, b - v, c - w, s - x, t - y, r - z) > limit || h - start >= 1308))
      save(h)
    x = min(x, u)
    y = min(y, v)
    z = min(z, w)
    a = max(a, s)
    b = max(b, t)
    c = max(c, r)
  }
  save(p.length)
  const cx = (left + right) * 0.5,
    cy = (low + high) * 0.5,
    cz = (near + far) * 0.5
  let square = 0
  for (let k = 0; k < p.length; k += 3) {
    const x = cx - p[k],
      y = cy - p[k + 1],
      z = cz - p[k + 2]
    square = max(square, x * x + y * y + z * z)
  }
  g.boundingSphere = new Sphere(new Vector3(cx, cy, cz), sqrt(square))
  g.userData.sight = { span, data: new Float32Array(data) }
}
export function recover(data) {
  const list = []
  let start = 0
  for (let i = 0; i < data.length; i += 7) {
    let x = data[i],
      y = data[i + 1],
      z = data[i + 2],
      a = data[i + 3],
      b = data[i + 4],
      c = data[i + 5],
      end = data[i + 6]
    list.push({
      x: (x + a) * 0.5,
      y: (y + b) * 0.5,
      z: (z + c) * 0.5,
      dx: (a - x) * 0.5,
      dy: (b - y) * 0.5,
      dz: (c - z) * 0.5,
      radius: 0.5 * Math.hypot(a - x, b - y, c - z),
      start,
      end,
      on: true,
    })
    start = end
  }
  return list
}
