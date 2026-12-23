import { Frame } from '../../../src/airframe.js'
import { finish as F } from '../../../src/valley/keel/pattern.js'
import {
  norm,
  cross,
  sub,
  add,
  mul,
  plus,
  normalBasis,
  blend,
  TAU,
  X,
  Y,
  Z,
} from '../../../src/works/casting.js'
export { F, norm, cross, sub, add, mul, plus, normalBasis, blend, TAU, X, Y, Z }
export const sides = [-1, 1],
  zero = [0, 0, 0]
export const { cos, sin, hypot, pow, sqrt, abs, min, max, round, PI } = Math
export const lerp = (a, b, t) => a + t * (b - a)
export const soft = (x, k) => Math.sign(x) * pow(abs(x), k)
export const at = (p, h) => [p[0], p[1] + h, p[2]]
export const tone = (c, g) => {
  const a = (k) => Math.min(255, Math.max(0, Math.round(g * ((c >> k) & 255))))
  return (a(16) << 16) | (a(8) << 8) | a(0)
}
export const navy = 0x103447,
  deep = 0x0f2127,
  white = 0xefe8d2,
  ivory = 0xfff3d4,
  teak = 0x914822,
  honey = 0xc58846,
  black = 0x141e22,
  steel = 0xadbbba,
  nickel = 0xc3c8bd,
  gold = 0xd8a44e,
  brass = 0xb28e55,
  red = 0xd3241c,
  leaf = 0x145943,
  lead = 0x484d4b,
  indigo = 0x24445c
// The two cuts are index prefixes of the close vessel. Mix thin
// exposed edges and fittings into the last level as the model is made.
export class Shed extends Frame {
  constructor() {
    super()
    this.queue = [this.i, [], []]
    this.scope = 0
  }
  detail(level, fn) {
    const last = this.i
    this.i = this.queue[level]
    fn()
    this.i = last
  }
  made() {
    const zones = this.queue.map((v) => v.length)
    this.i = this.queue.flat()
    const g = this.build()
    g.userData.cuts = zones
    return g
  }
  round(p, d, k, c, m, n = 24, l = 12) {
    const [x, y, z] = p
    this.patch(
      n,
      l,
      (a, b) => {
        const t = a * TAU,
          r = soft(sin(b * PI), k)
        return [
          x + d[0] * r * soft(cos(t), k),
          y + d[1] * soft(cos(PI * b), k),
          z + d[2] * r * soft(sin(t), k),
        ]
      },
      c,
      m,
    )
  }
  // Each row records one mill setting along the axis [depth,radius].
  turn(p, n, stops, c, m, sectors = 16) {
    const [x, y, z] = normalBasis(n)
    const point = (i, t) => add(plus(p, z, i[0]), add(mul(x, i[1] * cos(t)), mul(y, i[1] * sin(t))))
    for (let j = 1; j < stops.length; j++) {
      const a = stops[j - 1],
        b = stops[j]
      this.patch(sectors, 1, (u, v) => point(v ? b : a, u * TAU), b[2] ?? c, b[3] ?? m)
    }
  }
  // Cross sections are parallel transported round each bend.
  rope(points, r, c, m, n = 8, ref = Y, loops = 0) {
    const path = points.map((p, i) => {
      const z = norm(sub(points[min(i + 1, points.length - 1)], points[max(i - 1, 0)]))
      const [x, y] = normalBasis(z, hypot(...cross(z, ref)) < 0.077 ? X : ref)
      ref = x
      return { p, x, y }
    })
    this.patch(
      n,
      points.length - 1,
      (u, v) => {
        const k = round(v * (points.length - 1))
        const { p, x, y } = path[k]
        const t = TAU * (u + loops * v),
          a = typeof r === 'number' ? r : r[k]
        return plus(plus(p, x, a * cos(t)), y, a * sin(t))
      },
      c,
      m,
    )
  }
  bar(a, b, w, h, side, c, m) {
    const [x, y] = normalBasis(sub(b, a), side)
    const point = (p, k, l) => plus(plus(p, x, (k * w) / 2), y, (l * h) / 2)
    const loop = (p) => [point(p, -1, -1), point(p, 1, -1), point(p, 1, 1), point(p, -1, 1)]
    const before = loop(a),
      after = loop(b)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.quad(before[i], before[j], after[j], after[i], c, m)
    }
    this.quad(...before.reverse(), c, m)
    this.quad(...after, c, m)
  }
  plate(p, u, v, m, c = white) {
    const q = plus(plus(p, u, -0.5), v, -0.5)
    this.quad(q, add(q, u), add(add(q, u), v), add(q, v), c, m)
  }
  screw(p, r, n = Y, c = steel, m = F.chrome, slot = 0) {
    const [x, y] = normalBasis(n)
    this.rod(plus(p, n, -r * 0.32), plus(p, n, r * 0.21), r, c, m, 8, r * 0.82)
    if (slot) {
      const d = add(mul(x, r * 0.673 * cos(slot)), mul(y, r * 0.673 * sin(slot)))
      this.plate(plus(p, n, r * 0.241), mul(d, 2), mul(cross(n, d), 0.23), F.tyre, black)
    }
  }
}
export const list = (n, fn) => Array.from({ length: n + 1 }, (_, j) => fn(j / n, j))
