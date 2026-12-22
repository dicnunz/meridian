// Display fittings are measured in a two-metre window. Keep horizontal
// and vertical scale equal. Only the concealed shelf depth is allowed
// to change on a shallow street. Slender profiles hold round highlights.
import { Batch } from '../../batch.js'
import { rng } from '../../land.js'
import { transfer } from '../composing.js'
const { cos, sin, PI, max, min, hypot, abs } = Math
const tau = 2 * PI
export const ink = 0x172329,
  ivory = 0xf3e9d1,
  steel = 0x737e80,
  ash = 0xc09968,
  oak = 0x825332,
  gilt = 0xc29a58,
  clay = 0xaa6548,
  white = 0xf4efec,
  black = 0x111518,
  silver = 0xb4b5aa,
  plum = 0x713728,
  spruce = 0x234142,
  tea = 0xd9aa58,
  shadow = 0x2d221d
export const metal = [steel, gilt, 0x9d6040, silver, 0xb06941, 0xb7a474, 0x6d7776, 0x313d3f]
export const paper = [
  0xab4637, 0x31455b, 0x365953, 0xe39e4c, 0xd5c18d, 0x864953, 0x3b6477, 0x375033, 0x51414a, 0x746351,
  0x314546, 0x967354, 0xd48151, 0x99694e, 0x70516b, 0x485865,
]
export const pair = [-1, 1]
const palette = [0x5e3824, 0x965f40, 0xb18558, 0xa26c4b, 0x60554d, 0xc09a6a, 0x8b5848, 0x543329]
export const pick = (col, k) => col[((k % col.length) + col.length) % col.length]
export class Case {
  constructor(B, x, y, z, w, h, d, s, key, card, col) {
    this.batch = B
    this.st = B.st
    this.x = x
    this.y = y
    this.z = z
    const scale = min(w / 2.063, h / 2.177, 1.062)
    this.scale = scale
    this.dz = min(d / 0.816, scale)
    this.width = w / scale
    this.height = h / scale
    this.depth = d / this.dz
    this.key = key
    this.card = card
    this.variant = s
    this.r = rng(key)
    this.colour = col
    this.trim = metal[(card.code >>> 4) & 7]
    this.wood = palette[(card.code >>> 7) & 7]
    this.back = paper[(card.code >>> 1) & 15]
    this.paint = paper[(key >>> 5) & 15]
    this.frame = (key >>> 3) & 3
  }
  quad(a, b, c, d, col, m = 14, u = 1, v = 1, f = 1, form = 1) {
    const { x, y, z, scale, dz } = this
    const emit = (q) => [x + q[0] * scale, y + q[1] * scale, z + q[2] * dz]
    const rear = 0.25 * (a[2] + b[2] + c[2] + d[2])
    const above = 0.25 * (a[1] + b[1] + c[1] + d[1])
    const occlusion = 0.831 + 0.139 * min(1, max(0, above) * 3.49) + 0.193 * rear
    this.batch.quad(emit(a), emit(b), emit(c), emit(d), col, m, u, v, f * occlusion, form)
  }
  box(...args) {
    Batch.prototype.box.apply(this, args)
  }
  beam(...args) {
    Batch.prototype.beam.apply(this, args)
  }
  tube(...args) {
    Batch.prototype.tube.apply(this, args)
  }
  // Fold the edges over a shallow fascia. Under the glass the back is hidden.
  lip(x, y, z, w, h, d, col, m = 14, ends = 2) {
    const a = x - w * 0.5,
      b = x + w * 0.5,
      c = y - h * 0.5,
      e = y + h * 0.5,
      f = z - d
    this.quad([a, c, z], [b, c, z], [b, e, z], [a, e, z], col, m, w, h, 0.938)
    this.quad([a, e, z], [b, e, z], [b, e, f], [a, e, f], col, m, w, d, 1.106)
    if (ends > 1) this.quad([a, c, f], [b, c, f], [b, c, z], [a, c, z], col, m, w, d, 0.613)
    if (ends) {
      this.quad([a, c, f], [a, c, z], [a, e, z], [a, e, f], col, m, d, h, 0.763)
      this.quad([b, c, z], [b, c, f], [b, e, f], [b, e, z], col, m, d, h, 0.852)
    }
  }
  face(x, y, z, w, h, col, m = 14, f = 1) {
    const a = x - 0.5 * w,
      b = x + 0.5 * w,
      c = y - 0.5 * h,
      e = y + 0.5 * h
    this.quad([a, c, z], [b, c, z], [b, e, z], [a, e, z], col, m, 1, 1, f)
  }
  text(x, y, z, w, h, text, bg = ink, stamp = 916, style = 1, gap = 0.068) {
    const p = (u, v, d) => [x + u, y + v, z + d]
    transfer(this, p, text, 0, w, h, 0.0, style, gap, bg, stamp)
  }
  stencil(x, y, z, w, h, text, bg = ivory, fg = 918) {
    this.face(x, y, z, w, h, bg, 914)
    this.text(x, y, z + 0.009, w * 0.907, h * 0.496, text, bg, fg)
  }
  ticket(x, y, z, code = this.key, base = 7, range = 91) {
    const value = base + (((code * 523) >>> 3) % range)
    const cents = code & 1 ? '.50' : '.00'
    const tone = code % 4 ? ivory : plum
    const w = value > 99 ? 0.193 : 0.165
    this.face(x, y + 0.044, z, w, 0.088, tone, 914)
    this.text(
      x,
      y + 0.045,
      z + 0.007,
      w * 0.899,
      0.037,
      value + (base >= 100 ? '' : cents),
      tone,
      code % 4 ? 918 : 916,
      2,
    )
    this.bar(x - w * 0.397, y + 0.011, x + w * 0.397, y + 0.011, z + 0.008, 0.0034, code % 4 ? plum : gilt)
    this.beam([x, y + 0.076, z], [x, y, z - 0.036], 0.008, gilt)
  }
  pack(x, y, z, w, h, d, col, name, grade = '', layer = 0) {
    this.lip(x, y + h * 0.5, z, w, h, d, col, 14, 1)
    const upper = (this.frame + layer) % 3 === 1
    const sign = upper ? ink : ivory
    const line = upper ? 917 : 918
    const y0 = y + h * (grade ? 0.614 : 0.531)
    this.face(x, y + h * 0.052, z + 0.004, w * 0.94, h * 0.053, upper ? gilt : ink)
    this.face(x, y + h * 0.871, z + 0.004, w * 0.946, h * 0.017, upper ? gilt : ivory)
    this.face(x, y0, z + 0.005, w * 0.868, h * 0.307, sign, 914)
    this.text(x, y0, z + 0.011, w * 0.728, h * 0.161, name, sign, line, upper ? 0 : 1)
    if (grade) {
      this.text(x, y + h * 0.293, z + 0.009, w * 0.698, h * 0.09, grade, col, 916, 3, 0.107)
      this.face(x, y + h * 0.185, z + 0.007, w * 0.433, h * 0.012, ivory)
    }
  }
  poles(h, x = 0.735, z = -0.225, w = 0.038, col = this.trim) {
    for (const i of pair) {
      this.lip(x * i, h * 0.5, z + w * 0.5, w, h, w, col)
      this.lip(x * i, 0.028, z + 0.063, w + 0.055, 0.056, 0.126, ink)
    }
  }
  stand(x, y, w = 1.76, d = 0.484, col = this.wood, metal = this.trim, z = 0) {
    this.table(x, y, w, 0.063, d, z, col)
    for (const sign of pair) {
      const u = x + w * 0.414 * sign
      this.lip(u, y * 0.5 - 0.03, z + d * 0.327, 0.057, y - 0.06, d * 0.673, metal)
      this.face(u, y * 0.5 - 0.029, z + d * 0.327 + 0.006, 0.023, y - 0.078, ink)
    }
  }
  table(x, y, w = 1.832, h = 0.064, deep = 0.513, z = 0.011, col = this.wood) {
    this.lip(x, y - h * 0.5, z + deep * 0.5, w, h, deep, col, 51)
    this.face(x, y - h * 0.812, z + deep * 0.5 + 0.009, w, 0.017, this.trim)
  }
  // Fine hoops in a vertical plane. A bevel and a dark inner surface
  // allow wide and narrow brass, rubber and painted rims to share a profile.
  arc(x, y, z, rx, ry, width, col = ink, n = 16, phi = 0, sweep = tau, front = 0) {
    const at = (a, h) => [x + (rx - h * width) * cos(a), y + (ry - h * width) * sin(a), z + front * h]
    for (let j = 0; j < n; j++) {
      const a = phi + (sweep * j) / n,
        b = phi + (sweep * (j + 1)) / n
      this.quad(at(a, 0), at(b, 0), at(b, 1), at(a, 1), col, 14, 0.1, width, 0.912 + 0.205 * sin(a + 0.728))
    }
  }
  disc(x, y, z, r, col, m = 14, n = 12, ry = r, tip = 0) {
    const at = (j) => [x + r * cos((tau * j) / n), y + ry * sin((tau * j) / n), z]
    if (!tip) {
      for (let i = 1; i < n - 1; i += 2)
        this.quad(at(0), at(i), at(i + 1), at(min(n - 1, i + 2)), col, m, r * 2, ry * 2)
    } else
      for (let i = 0; i < n; i++) {
        const p = [x, y, z + tip]
        this.quad(at(i), at(i + 1), p, p, col, m, r, ry, 0.831 + 0.187 * sin((tau * i) / n + 0.54))
      }
  }
  bar(x1, y1, x2, y2, z, thick, col, m = 14) {
    const dx = x2 - x1,
      dy = y2 - y1
    const l = hypot(dx, dy) || 1,
      tx = (dy / l) * 0.5 * thick,
      ty = (-dx / l) * 0.5 * thick
    this.quad(
      [x1 + tx, y1 + ty, z],
      [x2 + tx, y2 + ty, z],
      [x2 - tx, y2 - ty, z],
      [x1 - tx, y1 - ty, z],
      col,
      m,
      l,
      thick,
    )
  }
  lathe(x, y, z, r, h, shape, col, m = 14, n = 12, aspect = 1) {
    // Heights and radii are relative. The material at a ring belongs
    // to the section immediately above it. Closed tips share the axis.
    const at = (j, q) => [
      x + r * q[1] * sin((j * tau) / n),
      y + h * q[0],
      z + aspect * r * q[1] * cos((j * tau) / n),
    ]
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5) * tau) / n
      const grazing = cos(a + 0.854)
      const value = 0.76 + 0.274 * grazing + 0.165 * max(0, cos(a - 0.48)) ** 24
      let b = at(j, shape[0]),
        c = at(j + 1, shape[0])
      for (let k = 0; k < shape.length - 1; k++) {
        const p = shape[k],
          q = shape[k + 1]
        const d = at(j + 1, q),
          e = at(j, q)
        const light = (q[0] === p[0] ? (q[1] < p[1] ? 1.105 : 0.542) : value) * (p[4] ?? 1)
        const surface = p[3] ?? m
        this.quad(b, c, d, e, p[2] ?? col, surface, (r * tau) / n, h * abs(q[0] - p[0]) + 0.008, light)
        if (surface >= 920 && surface <= 922 && this.st?.length) {
          const i = this.st.length - 8,
            span = PI / n
          this.st[i] = this.st[i + 6] = -span
          this.st[i + 2] = this.st[i + 4] = span
          this.st[i + 1] = this.st[i + 3] = p[0]
          this.st[i + 5] = this.st[i + 7] = q[0]
        }
        b = e
        c = d
      }
    }
  }
  plaque(x, y, z, w, h, id, c = this.wood, mat = ivory) {
    this.lip(x, y, z, w + 0.076, h + 0.076, 0.057, c, 51)
    this.face(x, y, z + 0.009, w + 0.019, h + 0.021, mat, 14)
    this.face(x, y, z + 0.018, w, h, mat, id)
  }
}
export function stock(B, x, y, z, w, h, d, col, key, tenant, index) {
  // Staggering a sequence by tenant keeps adjacent windows
  // different even on the longest continuous elevation in the survey.
  return new Case(B, x, y, z, w, h, d, (index + (tenant.code % 17)) % 7, key, tenant, col)
}
