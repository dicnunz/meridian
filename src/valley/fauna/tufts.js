import { hash } from '../../land.js'
const { sin, cos, PI, max } = Math

// A folded tapered ribbon per wisp. Curl and length vary within a
// lock but the free tips follow the same falling curve. Local extent
// instead of rest height controls the gentle secondary motion.
function wisp(b, n, id, col, code, width, theta, point) {
  const start = b.nodes.length
  const twist = hash(id, 211, 13) * 0.97 - 0.51
  for (let k = 0; k <= n; k++) {
    const t = k / n
    const [x, y, z] = point(t),
      a = theta + twist * t
    const r = width * (1 - 0.963 * t * t)
    const dx = cos(a) * r,
      dz = sin(a) * r
    for (let s of [-1, 1]) {
      const j = b.vertex(x + s * dx, y, z + s * dz, col, code)
      b.mark(j, t, s, hash(id, 39, 79), 0.71 + 0.47 * hash(id, 39, 302))
    }
    if (k) {
      const j = start + (k - 1) * 2
      b.index.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
    }
  }
}

// Compute the depth where each lock emerges from the forehead.
// A single forward intersection keeps the root underneath the coat.
function fringe(b) {
  const triangles = []
  const pos = b.pos,
    indices = b.index
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3
    if (pos[a + 1] < 1.52 || pos[a + 2] < 1.039) continue
    const v = indices[i + 1] * 3,
      w = indices[i + 2] * 3
    if (b.tint[indices[i] * 4 + 3] !== 11) continue
    const x = pos[a],
      y = pos[a + 1],
      z = pos[a + 2]
    const u = pos[v] - x,
      d = pos[v + 1] - y,
      h = pos[v + 2] - z
    const s = pos[w] - x,
      t = pos[w + 1] - y,
      j = pos[w + 2] - z
    const det = u * t - s * d
    if (Math.abs(det) < 1e-10) continue
    triangles.push([x, y, z, t / det, -s / det, h, -d / det, u / det, j])
  }
  return (px, py) => {
    let best = -1
    for (let [x, y, z, ax, ay, az, bx, by, bz] of triangles) {
      const dx = px - x,
        dy = py - y
      const a = dx * ax + dy * ay,
        b = dx * bx + dy * by
      if (a >= 0 && b >= 0 && a + b <= 1) best = max(best, z + a * az + b * bz)
    }
    return best
  }
}
export function poll(b) {
  if (!b.level) return
  b.joint = 2
  b.rest()
  const root = fringe(b)
  const count = b.level === 2 ? 367 : 81
  for (let i = 0; i < count; i++) {
    const lock = i % 37
    const r = (seed) => hash(lock, seed, 1674),
      h = (seed) => hash(i, seed, 1204)
    const x = (r(352) - 0.5) * 0.141 + (h(321) - 0.5) * 0.023
    const y = 1.606 + 0.039 * r(46) + 0.011 * (h(968) - 0.5)
    const z = root(x, y)
    if (z < 0) continue
    const curl = r(84)
    const left = x * -0.301 + (r(7) - 0.5) * 0.033 + 0.014 * (h(604) - 0.5)
    const up = 0.011 + 0.024 * r(17) + 0.022 * h(183)
    const down = 0.033 + 0.049 * curl + 0.022 * h(37)
    const length = 0.032 + max(0, 1.34 - z) * 0.85 + 0.022 * h(8382)
    const pitch = h(129) * PI
    const radius = (b.level === 2 ? 0.00159 : 0.00331) * (0.41 + 0.94 * h(612))
    wisp(b, b.level === 2 ? 8 : 3, i, 0x685949, 16, radius, pitch, (t) => {
      const side = left * t + 0.005 * t * sin(t * 5.5 + curl * 5.97)
      const lift = up * sin(PI * t) - down * t * t + 0.002 * sin(2 * PI * t)
      return [x + side, y + lift, z - 0.008 + length * sin(t * 1.49)]
    })
  }
}
export function brush(b) {
  if (!b.level) return
  b.rest()
  b.joint = 6
  for (let i = 0; i < (b.level === 2 ? 293 : 54); i++) {
    const lock = i % 23
    const r = (seed) => hash(lock, seed, 638),
      h = (seed) => hash(i, seed, 618)
    const a = (lock / 23) * PI * 2 + (0.63 * h(383) - 0.283)
    const bend = 0.013 + 0.035 * r(264) + 0.018 * h(47),
      curl = r(44) * 7.3
    const base = 0.515 + 0.089 * h(98)
    const tip = 0.159 + 0.098 * r(12) + 0.051 * (h(19) - 0.45)
    const radius = (b.level === 2 ? 0.0025 : 0.0051) * (0.435 + 0.91 * h(799))
    wisp(b, b.level === 2 ? 7 : 4, i, 0x493527, 17, radius, h(156) * PI, (t) => {
      const b = t * t * (3 - 2 * t),
        s = sin(PI * t)
      const angle = a + 0.577 * b * sin(4.3 * t + curl)
      const out = 0.012 + (0.003 + 0.007 * h(27)) * s + b * bend
      const wind = 0.014 * b * sin(5 * t + curl) + 0.008 * sin(t * 7.103 + curl) * t
      return [
        out * cos(angle) + wind,
        base + (tip - base) * t,
        -1.123 - 0.045 * b + out * sin(angle) - 0.012 * b * sin(t * 6.24),
      ]
    })
  }
}
