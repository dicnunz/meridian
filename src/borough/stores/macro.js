import { Slab } from '../../bell/slab.js'
import { patch } from '../../craft.js'
import { plate } from './stock.js'
import { part } from './assembly.js'
import { catalogue } from './wares.js'
import { bound } from './ticket.js'
import { print } from './press.js'
import { drum } from './optician.js'
import {
  P,
  M,
  tau,
  pi,
  ivory,
  jet,
  ink,
  bone,
  bronze,
  gilt,
  brass,
  steel,
  bevel,
  both,
  pivot,
  disc,
  circle,
  turned,
} from './palette.js'
const { min, max, hypot, sin, cos, abs, sqrt } = Math

// Centripetal knots with monotone scalar tangents on the turning lathe.
// Avoid negative radii / pierced lips at sharp changes in the profile.
// The extra subdivisions cost nothing in the visible street.
function interpolate(q, open) {
  const a = q.map((p) => p.slice())
  const n = a.length - 1
  const length = (v, w) => Math.max(0.000001, Math.sqrt(Math.hypot(...v.map((s, k) => s - w[k]))))
  const dist = q.slice(1).map((p, i) => length(p, q[i]))
  const tangent = q.map((p, i) =>
    p.map((s, j) => {
      const left = i ? (s - q[i - 1][j]) / dist[i - 1] : 0
      const right = i < n ? (q[i + 1][j] - s) / dist[i] : 0
      if (i === 0 || i === n) return left + right
      if (open) return 0.5 * (left + right)
      if (left * right <= 0) return 0
      return (2 * left * right) / (left + right)
    }),
  )
  const out = [q[0]]
  for (let i = 0; i < n; i++) {
    const count = dist[i] > 0.069 ? 3 : 2
    for (let j = 1; j < count; j++) {
      const t = j / count,
        k = 1 - t
      out.push(
        a[i].map(
          (s, l) =>
            s * (1 + 2 * t) * k * k +
            a[i + 1][l] * (1 + 2 * k) * t * t +
            dist[i] * (t * k * k * tangent[i][l] - k * t * t * tangent[i + 1][l]),
        ),
      )
    }
    out.push(q[i + 1])
  }
  return out
}
class CloseUp extends Slab {
  constructor() {
    super({})
    this.macro = true
  }
  finishProfile(q, pipe = false) {
    if (!pipe && q.length >= 5 && q[0][1] === 0 && q[0][0] > 0.00001 && q[1][1] > 0) {
      q = [[0, 0], [q[0][0] * 0.959, 0], ...q]
    }
    return interpolate(q, pipe)
  }
  tube(x, y, z, r, h, col, mat = 0, n = 12, top = r) {
    n = max(24, min(128, Math.round(n * (r < 0.009 ? 1.87 : 3.69))))
    // Give a cap a flat normal even on a ring only a millimetre thick.
    patch(
      this,
      n,
      1,
      (u, t) => {
        const a = u * tau,
          l = r + (top - r) * t
        return [
          [x + sin(a) * l, y + h * t, z + cos(a) * l],
          [sin(a) * h, r - top, cos(a) * h],
          u * tau * r,
          t * h,
        ]
      },
      col,
      mat,
    )
    for (let s of both) {
      const v = s > 0 ? top : r,
        level = s > 0 ? y + h : y
      if (v < 0.00001) continue
      const middle = [x, level, z]
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          b = ((i + 1) * tau) / n
        this.quad(
          [x + v * sin(a), level, z + v * cos(a)],
          [x + v * sin(b), level, z + v * cos(b)],
          middle,
          middle,
          col,
          mat,
          v,
          v,
        )
      }
    }
  }
}

function bind(B) {
  // When lifted from the shelf all formats can be turned over. The
  // bindings, silk headbands, spine and back cover belong to one edition.
  const w = 0.186,
    h = 0.269
  B.box(0.001, h * 0.5, 0, 0.172, 0.259, 0.038, 0xf8edd5, M.paper)
  for (let i = -13; i <= 13; i++) {
    const offset = i * 0.00139
    const shade = i % 4 === 0 ? 0xc3b599 : 0xe7d9bb
    B.box(0.001, 0.26413, offset, 0.171, 0.00026, 0.00024, shade, M.paper)
    B.box(0.0871, h * 0.502, offset, 0.00022, 0.258, 0.00024, shade, M.paper)
    B.box(0, 0.00489, offset, 0.172, 0.00025, 0.00024, shade, M.paper)
  }
  for (let sign of both) {
    pivot(B, 0, 0, 0, sign === 1 ? 0 : pi, () => {
      bevel(B, 0, h * 0.5, 0.021, w, h, 0.004, 0.00086, 0xffffff, P.calf)
      print(B, 0, h * 0.5, 0.02318, w - 0.0014, h - 0.0012, 0, 16, sign === 1 ? 1 : 14)
      B.box(-sign * 0.0862, h * 0.5, 0.02331, 0.00147, h - 0.0014, 0.00048, 0x625546, P.calf)
    })
  }
  bevel(B, -0.091, h * 0.5, 0, 0.011, h, 0.046, 0.00471, 0xffffff, P.calf)
  pivot(B, -0.09679, h * 0.5, 0, -pi * 0.5, () => print(B, 0, 0, 0, 0.039, h - 0.004, 0, 16, 2))
  for (let i of [0.023, 0.031, 0.218, 0.239, 0.247]) {
    B.box(-0.09689, i, 0, 0.00049, 0.00188, 0.041, gilt, M.brass)
    for (let sign of both) B.box(-0.09388, i, sign * 0.021, 0.0064, 0.00186, 0.0019, brass, M.brass)
  }
  B.box(-0.043, 0.001, 0, 0.013, 0.013, 0.0007, 0x972d27, P.cloth)
  for (let s of both) B.box(-0.086, h * 0.5 + s * 0.131, 0, 0.004, 0.0032, 0.036, gilt, M.brass)
}
function screw(B, x, y, z, r = 0.0021) {
  drum(B, x, y, z, r, 0.00073, steel, P.glint, 9)
  disc(B, x, y, z + 0.00074, r, steel, P.glint, 10)
  const a = x * 1e3 + y * 1e4
  const dx = r * 0.794 * cos(a),
    dy = r * 0.794 * sin(a)
  B.beam([x - dx, y - dy, z + 0.00084], [x + dx, y + dy, z + 0.00084], 0.00031, ink, M.iron)
}
function cameraBack(B, wide) {
  const z = wide ? 0.1183 : 0.0783
  circle(B, 0.009, 0.06, z - 0.00091, 0.0324, 0.00142, 0.0021, brass, M.brass, 28)
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    const u = sin(a),
      v = cos(a)
    const size = i % 4 ? 0.0009 : 0.0029
    B.beam(
      [0.009 + 0.0376 * u, 0.06 + 0.0376 * v, z - 0.00198],
      [0.009 + (0.0376 + size) * u, 0.06 + (0.0376 + size) * v, z - 0.00198],
      0.00048,
      i % 4 ? steel : bone,
      M.steel,
    )
  }
  for (let i of both) {
    screw(B, 0.076 * i, 0.092, 0.0074)
    screw(B, 0.077 * i, 0.026, 0.0047)
    for (let n = 0; n < 32; n++) {
      const a = (tau * n) / 32
      const x = i * 0.061 + 0.0171 * sin(a),
        z = -0.034 + 0.0171 * cos(a)
      B.beam([x, 0.122, z], [x, 0.13081, z], 0.00094, steel, P.glint)
      const r = n % 4 ? 0.014 : 0.0126
      B.beam([i * 0.061 + r * sin(a), 0.1311, -0.034 + r * cos(a)], [x, 0.1311, z], 0.00064, ink, M.rubber)
    }
    B.tube(i * 0.061, 0.132, -0.034, 0.0089, 0.0011, ink, M.iron, 15)
    B.tube(i * 0.061, 0.133, -0.034, 0.0019, 0.00071, gilt, M.brass, 12)
  }
  pivot(B, 0, 0, -0.0652, pi, () => {
    bevel(B, 0, 0.063, 0.0005, 0.131, 0.06, 0.004, 0.0013, 0x181615, M.rubber)
    B.box(0, 0.064, 0.0029, 0.064, 0.044, 0.0012, 0x313132, M.rubber)
    print(B, 0, 0.064, 0.0037, 0.053, 0.036, 24, 4, 5)
    for (let s of both) {
      for (let sign of both) screw(B, s * 0.056, 0.064 + sign * 0.021, 0.0026, 0.0019)
    }
    B.box(-0.044, 0.103, 0.0021, 0.027, 0.016, 0.0041, ink, M.iron)
    B.box(-0.044, 0.103, 0.0044, 0.019, 0.009, 0.00123, 0x1d3841, P.glint)
    for (let x of both) {
      B.box(0.078 * x, 0.057, 0.001, 0.012, 0.068, 0.002, ink, M.iron)
      for (let i = 0; i < 4; i++)
        B.box(0.078 * x, 0.03 + i * 0.017, 0.002, 0.013, 0.0024, 0.0027, steel, P.glint)
    }
  })
}
function backPlate(B, alarm) {
  const R = alarm ? 0.119 : 0.127,
    h = alarm ? 0.136 : 0.175,
    z = alarm ? 0.041 : 0.064
  // Rim with a fine knurl and two winding heads on the back of the case.
  circle(B, 0, h, z + 0.015, R - 0.0064, 0.002, 0.0048, bronze, M.brass, 27)
  pivot(B, 0, h, z - 0.09817, pi, () => {
    circle(B, 0, 0, 0.002, R - 0.019, 0.009, 0.0056, brass, M.brass, 25)
    for (let j = 0; j < 8; j++) {
      const a = j * pi * 0.25
      screw(B, sin(a) * (R - 0.019), cos(a) * (R - 0.019), 0.005, 0.0036)
    }
    for (let side of both) {
      const x = side * 0.052
      drum(B, x, 0, 0.0001, 0.019, 0.012, bronze, M.brass, 16)
      disc(B, x, 0, 0.0121, 0.019, gilt, M.brass, 14)
      drum(B, x, 0, 0.012, 0.0127, 0.014, steel, M.steel, 16)
      disc(B, x, 0, 0.026, 0.0127, brass, M.brass, 16)
      B.box(x, 0, 0.027, 0.006, 0.033, 0.009, gilt, M.brass)
      screw(B, x, 0, 0.0315, 0.00383)
    }
    for (let j = -3; j <= 3; j++) {
      const run = 0.081 - 0.0027 * j * j
      B.box(0, 0.044 + 0.007 * j, 0.0004, run, 0.002, 0.0011, jet, M.iron)
    }
  })
}
function closeMaker(kind) {
  if (bound(kind)) return bind
  return (B) => {
    catalogue[kind](B)
    if (kind === 'reflex' || kind === 'rangefinder') cameraBack(B, kind === 'reflex')
    if (kind === 'alarm' || kind === 'mantel') backPlate(B, kind === 'alarm')
  }
}
export function detailObject(article) {
  const { kind } = article
  const d = plate(kind, closeMaker(kind), part, new CloseUp())
  const g = d.item[0]
  // Keep native metres for grain and spacing. All photography uses the
  // same unit-radius carousel whatever the original physical size.
  g.computeBoundingSphere()
  return { geometry: g, width: d.w, height: d.h, depth: d.d, radius: g.boundingSphere.radius }
}
