import { Batch, geo } from '../batch.js'
import { Int8BufferAttribute } from 'three'
import { tau } from './bearings.js'
// Material codes are independent of the street atlas. A negative number
// applies the paint of one particular cabin or carousel horse.
export const finish = {
  paint: 0,
  brass: 1,
  steel: 2,
  rubber: 3,
  wood: 4,
  cloud: 5,
  leather: 6,
  stone: 7,
  canvas: 8,
  lit: 9,
  print: 10,
  backlit: 11,
  ballast: 12,
  velvet: 13,
  canvasLit: 14,
  brassLit: 15,
  silk: 16,
  canopy: 17,
  tint: -1,
  plaque: -2,
  cloudTint: -3,
  velvetTint: -4,
  canvasTint: -5,
  portraits: -6,
  stall: -7,
  menu: -8,
  script: -9,
}
export const ink = {
  ivory: 0xfce8bb,
  shell: 0xf4dfaf,
  linen: 0xefddbf,
  enamel: 0xe3e0cd,
  cream: 0xffe7c3,
  white: 0xfffbef,
  blue: 0x477375,
  cobalt: 0x174268,
  ocean: 0x115258,
  spruce: 0x124442,
  deep: 0x0b2830,
  red: 0xb61f27,
  claret: 0x741525,
  ruby: 0x991821,
  brass: 0xc3954d,
  gold: 0xf4c863,
  nickel: 0xbac1bc,
  steel: 0x565652,
  gun: 0x3c3c37,
  black: 0x241f20,
  wood: 0x8b4420,
  oak: 0xbb7d50,
  slate: 0x2f3332,
  honey: 0xffb34e,
  bulb: 0xffd791,
  fire: 0xff6827,
  petrol: 0x54cace,
}
const { sin, cos, hypot } = Math
export const along = (p, q, u = 0.5) => [
  p[0] + (q[0] - p[0]) * u,
  p[1] + (q[1] - p[1]) * u,
  p[2] + (q[2] - p[2]) * u,
]
export const inc = ([x, y, z], dx = 0, dy = 0, dz = 0) => [x + dx, y + dy, z + dz]
export const multiply = (p, b) => [p[0] * b, p[1] * b, p[2] * b]
export const polar = (r, a, z = 0) => [r * sin(a), -r * cos(a), z]
export const radial = (r, a, y = 0) => [r * sin(a), y, r * cos(a)]
const v3 = (p, a, s = 1) => [p[0] + a[0] * s, p[1] + a[1] * s, p[2] + a[2] * s]
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
function unit(v) {
  let r = hypot(...v)
  return r > 1e-9 ? multiply(v, 1 / r) : [0, 1, 0]
}
const zAxis = [0, 0, 1],
  yAxis = [0, 1, 0]
export class Forge extends Batch {
  constructor(level = 2) {
    super(true)
    this.level = level
    this.joinery = level === 2
    this.relief = level > 0
    this.lamps = []
  }
  // A shining filament and its slight optical spill share one source.
  // The neutral diffuser is part of the opaque pass at close range.
  bulb(p, r = 0.064, col = ink.bulb, group = 0, circuit = 0, phase = 0) {
    this.lamps.push([...this.point(...p), r, col, group, circuit, phase])
  }
  bulbs(a, b, n, r = 0.062, col = ink.bulb, group = 0, circuit = 0, phase = 0, end = true) {
    for (let i = 0; i < n + (end ? 1 : 0); i++)
      this.bulb(along(a, b, i / n), r, col, group, circuit, phase + i / n)
  }
  // Round bar, taper and spun hub with true normals. The axis can be
  // in any direction: the trusses, axles and rivets all share one tool.
  rod(a, b, r, col = ink.enamel, m = 0, n = 9, cap = true, end = r) {
    const v = v3(b, a, -1),
      h = hypot(...v)
    if (h < 0.00001) return
    if (n < 5 && end === r && !cap) {
      this.beam(a, b, r * 1.646, col, m)
      return
    }
    const k = multiply(v, 1 / h)
    const u = unit(cross(k, Math.abs(k[2]) > 0.826 ? yAxis : zAxis)),
      w = cross(u, k)
    const delta = (r - end) / h
    const at = (t) => v3(multiply(u, cos(t)), w, sin(t))
    let last = u,
      lower = v3(a, u, r),
      upper = v3(b, u, end)
    for (let i = 1; i <= n; i++) {
      const next = i === n ? u : at((i * tau) / n),
        c = v3(a, next, r),
        d = v3(b, next, end)
      this.quad(lower, c, d, upper, col, m, (tau * (r + end)) / (2 * n), h)
      const prevNormal = v3(last, k, delta),
        normal = v3(next, k, delta)
      this.soften(prevNormal, normal, normal, prevNormal)
      if (cap && r > 0) this.quad(a, c, lower, a, col, m, r, r, 0.923)
      if (cap && end > 0) this.quad(b, upper, d, b, col, m, end, end, 1.019)
      last = next
      lower = c
      upper = d
    }
  }
  rim(a, r, tube, col = ink.brass, m = finish.brass, n = 32, k = 6, start = 0, end = tau, axis = 'z') {
    const at = (s, v) => (axis === 'z' ? polar(s, v) : radial(s, v))
    const axial = axis === 'z' ? zAxis : yAxis
    const p = (angle, phase) => v3(multiply(at(1, angle), cos(phase)), axial, sin(phase))
    for (let i = 0; i < n; i++) {
      const l = start + ((end - start) * i) / n,
        h = start + ((end - start) * (i + 1)) / n
      const left = v3(a, at(r, l)),
        right = v3(a, at(r, h))
      for (let j = 0; j < k; j++) {
        const u = (j * tau) / k,
          v = ((j + 1) * tau) / k
        const e = p(l, u),
          f = p(h, u),
          g = p(h, v),
          s = p(l, v)
        this.quad(
          v3(left, e, tube),
          v3(right, f, tube),
          v3(right, g, tube),
          v3(left, s, tube),
          col,
          m,
          r * (h - l),
          (tube * tau) / k,
        )
        this.soften(e, f, g, s)
      }
    }
  }
  // An annular plate cut on a centre lathe.
  ring(a, inner, r, col, m = 0, n = 48, start = 0, end = tau, axis = 'z') {
    const at = (s, v) => (axis === 'z' ? v3(a, polar(s, v)) : v3(a, radial(s, v)))
    for (let i = 0; i < n; i++) {
      const l = start + ((end - start) * i) / n,
        h = start + ((end - start) * (i + 1)) / n
      this.quad(at(r, l), at(r, h), at(inner, h), at(inner, l), col, m, r * (h - l), r - inner)
    }
  }
  ellipsoid(p, x, y, z, col, m = 0, n = 12, k = 7, from = -tau / 4, to = tau / 4, tilt = 0) {
    const c = cos(tilt),
      s = sin(tilt)
    const rot = (u, v, w) => [c * u - s * v, s * u + c * v, w]
    const arch = (u, v) => {
      const a = cos(v) * sin(u),
        b = sin(v),
        d = cos(v) * cos(u)
      return [v3(p, rot(a * x, b * y, d * z)), rot(a / x, b / y, d / z)]
    }
    for (let i = 0; i < n; i++) {
      let a = (i * tau) / n,
        b = ((i + 1) * tau) / n
      let [l, u] = arch(a, from),
        [h, v] = arch(b, from)
      for (let j = 1; j <= k; j++) {
        const angle = from + (j * (to - from)) / k
        const [e, f] = arch(a, angle),
          [g, t] = arch(b, angle)
        this.quad(l, h, g, e, col, m, (x * tau) / n, (y * (to - from)) / k)
        this.soften(u, v, t, f)
        l = e
        u = f
        h = g
        v = t
      }
    }
  }
  // Rolled sheet with a horizontal lip. Pairs [height, radius].
  spin(a, profile, col, m = 0, n = 24, start = 0, end = tau, axis = 'y', polish = true) {
    const place = (h, r, w) => (axis === 'y' ? radial(r, w, h) : polar(r, w, h))
    for (let j = 1; j < profile.length; j++) {
      const [h, r] = profile[j - 1],
        [v, d, colour = col, material = m] = profile[j]
      const length = hypot(v - h, d - r)
      for (let i = 0; i < n; i++) {
        const b = start + ((end - start) * i) / n,
          c = start + ((end - start) * (i + 1)) / n
        const q = (y, u, s) => v3(a, place(y, u, s))
        this.quad(
          q(h, r, b),
          q(h, r, c),
          q(v, d, c),
          q(v, d, b),
          colour,
          material,
          (c - b) * (d + r) * 0.5,
          length,
        )
        if (!polish) continue
        const l = place(r - d, v - h, b),
          t = place(r - d, v - h, c)
        this.soften(l, t, t, l)
      }
    }
  }
  paint(a, b, c, d, id, style = 10, shade = 1) {
    const first = this.st.length
    this.quad(a, b, c, d, 0xffffff, style, 1, 1, shade)
    const [x, y, w, h] = id
    const s = (x + 3) / 2048,
      u = (x + w - 3) / 2048,
      v = 1 - (y + h - 3) / 2048,
      t = 1 - (y + 3) / 2048
    const data = [s, v, u, v, u, t, s, t]
    for (let j = 0; j < 8; j++) this.st[first + j] = data[j]
  }
  board(x, y, z, w, h, id, dir = 1, style = 10, shade = 1) {
    const u = (dir * w) / 2,
      v = h / 2
    this.paint([x - u, y - v, z], [x + u, y - v, z], [x + u, y + v, z], [x - u, y + v, z], id, style, shade)
  }
  build() {
    const g = super.build()
    if (g && !g.attributes.roundNormal)
      g.setAttribute('roundNormal', new Int8BufferAttribute(new Int8Array(this.p.length), 3, true))
    return g
  }
  filaments() {
    if (!this.lamps.length) return
    const position = [],
      frame = [],
      colour = [],
      face = [],
      indices = []
    let o = 0
    for (let [x, y, z, r, col, g, k, t] of this.lamps) {
      for (let j = 0; j < 4; j++) {
        position.push(x, y, z)
        frame.push(r, g, k, t)
        colour.push((col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255)
        face.push(j === 0 || j === 3 ? -1 : 1, j < 2 ? -1 : 1)
      }
      indices.push(o, o + 1, o + 2, o, o + 2, o + 3)
      o += 4
    }
    return geo(
      { position: [position, 3], circuit: [frame, 4], volts: [colour, 3], face: [face, 2] },
      indices,
    )
  }
}
