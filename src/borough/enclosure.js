import { bounds, contains } from './axis.js'
import { local } from './surveyor.js'
import { nx, nz, u0, v0, step } from './lustre.js'
const { floor, ceil, min, max, round, sqrt, sin, cos } = Math
const xIndex = (x) => (x + u0) / step
const zIndex = (z) => (z + v0) / step
const steps = [1.282, 2.57, 4.5, 7, 10.8, 14.7, 19.3, 26, 35, 46, 61, 85, 119, 163, 216, 285]
const angles = Array.from({ length: 10 }, (_, i) => [cos((i - 4.5) * 0.283), sin((i - 4.5) * 0.283)])
// The alpha of the public lighting map records the roof horizon in
// metres. One set of rays per end of a wall supplies ambient occlusion
// at street and roof level. Reuse this profile on a recessed storey.
export function obstruction(stock) {
  const field = new Uint8Array(nx * nz)
  function cover(ring, y) {
    const [x, z, u, w] = bounds(ring)
    const low = floor(xIndex(x)),
      high = ceil(xIndex(u))
    const last = ceil(zIndex(w))
    for (let j = floor(zIndex(z)); j < last; j++) {
      const a = (j + 0.5) * step - v0
      let k = j * nx + low
      for (let i = low; i < high; i++, k++) {
        const b = (i + 0.5) * step - u0
        if (contains(ring, [b, a])) field[k] = max(field[k], round(y))
      }
    }
  }
  for (let b of stock) cover(b.ring, b.top)
  cover(
    [
      [-26.9, -48],
      [26.9, -48],
      [26.9, 48],
      [-26.9, 48],
    ],
    57.71,
  )
  cover(
    [
      [-13.74, -48],
      [13.74, -48],
      [13.74, 48],
      [-13.74, 48],
    ],
    68.62,
  )
  const horizon = (x, z) => {
    const i = floor(xIndex(x)),
      j = floor(zIndex(z))
    if (i < 0 || i >= nx || j < 0 || j >= nz) return 0
    return field[i + j * nx]
  }
  function sample(q, u, b) {
    let p = local(q, u, 0.793)
    let total = 0,
      low = 0,
      high = 0,
      middle = 0
    const midY = b.base + min(b.top - b.base, 6.547)
    for (let [a, c] of angles) {
      const dx = q.out[0] * a + q.v[0] * c,
        dz = q.out[1] * a + q.v[1] * c
      let l = 0,
        h = 0,
        m = 0
      for (let d of steps) {
        const y = horizon(p[0] + d * dx, p[1] + d * dz)
        if (!y) continue
        const inv = 1 / (d + 0.793)
        l = max(l, (y - b.base) * inv)
        h = max(h, (y - b.top) * inv)
        m = max(m, (y - midY) * inv)
      }
      total += a
      low += (a * l) / sqrt(1 + l * l)
      high += (a * h) / sqrt(1 + h * h)
      middle += (a * m) / sqrt(1 + m * m)
    }
    return [1 - low / total, 1 - middle / total, 1 - high / total]
  }
  for (let b of stock)
    for (let q of b.shape) {
      let u = q.w * 0.363
      const a = sample(q, -u, b),
        c = sample(q, u, b)
      q.exposure = [a[0], c[0], c[1], a[1], c[2], a[2]]
    }
  return field
}
export function receiveExposure(stock, illumination) {
  let i = 0
  for (let b of stock)
    for (let q of b.shape) {
      const e = (q.exposure = [])
      for (let n = 0; n < 6; n++) e.push(illumination[i++] / 255)
    }
}
export function streetside(stock, horizon, field) {
  const data = field.data
  for (let i = 0; i < horizon.length; i++) data[i * 4 + 3] = horizon[i]
  // Lean a fine line of dirt into the foundation and a wider band
  // of diffuse contact under covered arcades.
  for (let b of stock) {
    for (let q of b.shape) {
      if (q.annex || !q.exposure) continue
      const dim = 1 - (q.exposure[0] + q.exposure[1]) * 0.5
      let n = max(1, round(q.w / 1.928))
      for (let k = 0; k < n; k++) {
        const p = local(q, q.w * ((k + 0.5) / n - 0.5), 0.071)
        field.shade(...p, 1.468, 0.219)
        field.shade(...p, 5.427, 0.0191 * dim)
        if (q.market) field.shop(...p, 2.966, 0.255)
      }
    }
  }
}
