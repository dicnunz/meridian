// A cut list for the boatyard and masonry shop. Surface UVs are in
// metres. On windows they are in bays and storeys. All dimensions are
// set before applying the instance's change of frontage or height.
import { Batch } from '../batch.js'
export const chalk = 0xf2e5c9,
  stone = 0xc9b491,
  sand = 0xd8c399,
  pale = 0xe6d9bd,
  tile = 0xb65a36,
  slate = 0x4d595e,
  cedar = 0xa3643b,
  oiled = 0x653721,
  iron = 0x263539,
  blue = 0x255468,
  gilt = 0xe0ac4c,
  glass = 0x436778,
  leaf = 0x33612c,
  cream = 0xffdb95,
  teal = 0x39716b,
  amber = 0xffb863,
  moss = 0x4c7154,
  sea = 0x19707e,
  red = 0xb3362a
const { sin, cos, PI, hypot } = Math
export class Joiner extends Batch {
  constructor(grade) {
    super(true)
    this.grade = grade
    this.detail = grade >= 2
    this.near = grade >= 3
    this.mid = grade >= 1
    this.lights = []
  }
  stationary() {
    return [this.x, this.y, this.z, Math.atan2(this.b, this.a)]
  }
  pivot(x, y, z, angle = 0) {
    const old = this.stationary()
    this.origin(...this.point(x, y, z), angle + old[3])
    return old
  }
  wall(x, y, z, w, h, c, m = 0, u = w, v = h, shade = 1) {
    const a = x - w * 0.5,
      b = x + w * 0.5
    this.quad([a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], c, m, u, v, shade)
  }
  patch(x, y, z, w, d, c, m = 0, u = w, v = d, shade = 1) {
    const a = x - w * 0.5,
      b = x + w * 0.5,
      f = z + d * 0.5,
      g = z - d * 0.5
    this.quad([a, y, f], [b, y, f], [b, y, g], [a, y, g], c, m, u, v, shade)
  }
  sill(x, y, z, w, h, d, c, m = 0) {
    const u = x - w * 0.5,
      v = x + w * 0.5,
      t = z + d * 0.5,
      k = z - d * 0.5
    this.wall(x, y, t, w, h, c, m)
    this.patch(x, y + h, z, w, d, c, m)
    if (this.detail) {
      for (const [a, b] of [
        [u, -1],
        [v, 1],
      ]) {
        const f = b > 0 ? t : k,
          g = b > 0 ? k : t
        this.quad([a, y, f], [a, y, g], [a, y + h, g], [a, y + h, f], c, m, d, h, 0.91)
      }
      this.patch(x, y, z, w, d, c, m, w, d, 0.64)
    }
  }
  // Rounded profiles use a real silhouette with smooth side normals.
  turned(x, y, z, levels, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = (i * PI * 2) / n,
        b = ((i + 1) * PI * 2) / n
      const point = (t, q) => [x + sin(t) * q[1], y + q[0], z + cos(t) * q[1]]
      for (let j = 1; j < levels.length; j++) {
        const p = levels[j - 1],
          q = levels[j],
          k = q[0] - p[0],
          h = hypot(k, q[1] - p[1])
        this.quad(
          point(a, p),
          point(b, p),
          point(b, q),
          point(a, q),
          q[2],
          q[3] || 0,
          (PI * (p[1] + q[1])) / n,
          h,
        )
        if (k > 0.0001) {
          const x0 = [sin(a), (p[1] - q[1]) / k, cos(a)],
            x1 = [sin(b), (p[1] - q[1]) / k, cos(b)]
          this.soften(x0, x1, x1, x0)
        }
      }
    }
  }
  dome(x, y, z, r, h, c, m, n = 16, l = 5) {
    const levels = []
    for (let j = 0; j <= l; j++) {
      const a = (j * PI * 0.5) / l
      levels.push([sin(a) * h, r * cos(a), c, m])
    }
    this.turned(x, y, z, levels, n)
  }
  // An extruded pressing with a rolled edge on all twelve creases.
  // Square central panels keep their flat normals and exact dimensions.
  mould(x, y, z, w, h, d, r, c, m = 0, steps = 3) {
    if (!this.mid) return this.box(x, y, z, w, h, d, c, m)
    const n = this.detail ? steps : 1
    const f = Math.min(w * 0.49, h * 0.49, d * 0.49, r)
    const u = w * 0.5 - f,
      v = h * 0.5 - f,
      t = d * 0.5 - f
    const ring = (i, j) => {
      const corner = (i / (n + 1)) | 0
      const k = i - corner * (n + 1)
      const a = (corner + k / n) * PI * 0.5
      const top = j > n
      const theta = ((top ? j - (n + 1) : j - n) * PI) / (2 * n)
      const dx = sin(a) * cos(theta),
        dy = sin(theta),
        dz = cos(a) * cos(theta)
      return {
        p: [
          x + (corner < 2 ? u : -u) + f * dx,
          y + (top ? v : -v) + f * dy,
          z + (corner === 1 || corner === 2 ? -t : t) + f * dz,
        ],
        normal: [dx, dy, dz],
      }
    }
    const k = 4 * (n + 1),
      l = 2 * (n + 1)
    const points = Array.from({ length: l }, (_, j) => Array.from({ length: k }, (_, i) => ring(i, j)))
    const dist = (a, b) => hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2])
    for (let j = 0; j < l - 1; j++) {
      for (let i = 0; i < k; i++) {
        const ni = (i + 1) % k
        const a = points[j][i],
          b = points[j][ni],
          t0 = points[j + 1][ni],
          t1 = points[j + 1][i]
        this.quad(a.p, b.p, t0.p, t1.p, c, m, 0.5 * (dist(a, b) + dist(t0, t1)), dist(a, t1))
        this.soften(a.normal, b.normal, t0.normal, t1.normal)
      }
    }
    this.patch(x, y + 0.5 * h, z, 2 * u, 2 * t, c, m)
    this.patch(x, y - 0.5 * h, z, 2 * u, 2 * t, c, m)
  }
  arc(x, y, z, w, r, t, d, c, m = 0, n = 16, a = 0, b = PI) {
    const at = (j, out, v) => {
      const k = a + ((b - a) * j) / n
      return [x + (w + t * out) * cos(k), y + (r + t * out) * sin(k), z + v * d]
    }
    for (let j = 0; j < n; j++) {
      this.quad(at(j, 0, 1), at(j, 1, 1), at(j + 1, 1, 1), at(j + 1, 0, 1), c, m, t, (w * PI) / n)
      if (this.detail && d > 0) {
        this.quad(at(j, 0, 1), at(j + 1, 0, 1), at(j + 1, 0, 0), at(j, 0, 0), c, m, (w * PI) / n, d, 0.7)
        this.quad(at(j, 1, 1), at(j, 1, 0), at(j + 1, 1, 0), at(j + 1, 1, 1), c, m, d, (w * PI) / n)
      }
    }
  }
  cable(a, b, dip, w, c, m = 0, n = 12) {
    let start = a
    for (let j = 1; j <= n; j++) {
      const t = j / n
      const end = [
        a[0] + t * (b[0] - a[0]),
        a[1] + t * (b[1] - a[1]) - dip * 4 * t * (1 - t),
        a[2] + t * (b[2] - a[2]),
      ]
      this.beam(start, end, w, c, m)
      start = end
    }
  }
  light(x, y, z, r, c = cream) {
    this.lights.push([...this.point(x, y, z), r, c])
  }
}
