// Cranberry, jade and blue slip over a white porcelain body.
// Dimensions are in metres. The same foot seats on a lacquer
// turntable in the market or a stone rim in any of the seven gardens.
import { gilt, cream, iron, cedar } from './joiner.js'
import { stems, tau } from './floristry.js'
import { blade } from './corolla.js'
import { oval } from './barrows.js'
const white = 0xffffff,
  ceramic = 0xfff4df,
  brass = 0xbd883b
const { min, max, sin, cos, PI } = Math
const base = [
  // Distance up, outside radius. Sections are interpolated with
  // cubic Hermite tangents up to the raised collar at the lip.
  [
    [0.061, 0.08],
    [0.104, 0.12],
    [0.151, 0.132],
    [0.179, 0.123],
    [0.213, 0.092],
    [0.237, 0.074],
    [0.266, 0.077],
  ],
  [
    [0.061, 0.093],
    [0.123, 0.112],
    [0.159, 0.104],
    [0.181, 0.087],
    [0.216, 0.061],
    [0.241, 0.062],
    [0.266, 0.063],
  ],
  [
    [0.061, 0.061],
    [0.102, 0.078],
    [0.129, 0.086],
    [0.188, 0.103],
    [0.217, 0.121],
    [0.249, 0.114],
    [0.266, 0.088],
  ],
]
const leaves = [0x24613b, 0x386f36, 0x527631, 0x447c52, 0x416420, 0x274835, 0x285422]
const reed = 0x41713a
function shape(points, k, t) {
  const a = points[max(0, k - 1)],
    b = points[k],
    c = points[k + 1],
    d = points[min(points.length - 1, k + 2)]
  const u = b[0] + (c[0] - b[0]) * t
  const A = ((c[1] - a[1]) * (c[0] - b[0])) / (c[0] - a[0]),
    B = ((d[1] - b[1]) * (c[0] - b[0])) / (d[0] - b[0])
  return [u, b[1] + (c[1] - b[1]) * t * t * (3 - 2 * t) + ((1 - t) * A - t * B) * (1 - t) * t, white, -99]
}
export function support(f) {
  f.turned(
    0,
    0,
    0,
    [
      [-0.031, 0.164],
      [0, 0.171, iron, 7],
      [0.009, 0.178, iron, 7],
      [0.017, 0.17, gilt, 1],
      [0.031, 0.172, cedar, 54],
      [0.037, 0.161, brass, 1],
      [0.041, 0.134, iron, 7],
      [0.042, 0.13, gilt, 1],
      [0.042, 0, iron, 7],
    ],
    f.near ? 60 : f.detail ? 36 : f.mid ? 18 : 9,
  )
  if (!f.detail) return
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    const q = f.pivot(0, 0, 0, a)
    f.box(0, 0.041, 0.142, 0.002, 0.003, 0.021, cream, 1)
    f.origin(...q)
  }
}
export function ceramicBody(f, kind) {
  const q = base[kind],
    foot = q[0][1],
    neck = q.at(-1)[1]
  const profile = [
    [0.042, 0.068],
    [0.045, 0.071, brass, 1],
    [0.051, 0.073, ceramic, 66],
    [0.055, 0.069, gilt, 1],
    [0.061, foot, ceramic, 66],
  ]
  const slices = f.near ? 5 : f.detail ? 3 : 1
  for (let i = 0; i < q.length - 1; i++) {
    for (let j = 1; j <= slices; j++) profile.push(shape(q, i, j / slices))
  }
  profile.push(
    [0.269, neck + 0.002, cream, 1],
    [0.274, neck, white, -66],
    [0.282, neck + 0.006, ceramic, 66],
    [0.286, neck + 0.005, gilt, 1],
    [0.286, neck - 0.006, ceramic, 66],
    [0.256, neck - 0.011, white, -66],
    [0.252, 0, 0x18341e, 7],
  )
  f.turned(0, 0, 0, profile, f.near ? 64 : f.detail ? 32 : f.mid ? 18 : 10)
  if (!f.detail) return
  const top = kind === 2 ? 5 : 4
  for (let at of [1, top]) {
    const [y, r] = q[at]
    const up = shape(q, at, 0.092)
    const down = shape(q, at - 1, 0.908)
    f.turned(
      0,
      0,
      0,
      [
        [down[0], down[1]],
        [y, r + 0.0024, gilt, 1],
        [up[0], up[1], brass, 1],
      ],
      f.near ? 64 : 36,
    )
  }
  if (f.near && kind === 2) {
    for (let i = 0; i < 24; i++) {
      const old = f.pivot(0, 0, 0, (i * tau) / 24)
      let previous = null
      for (let j = 0; j < 4; j++) {
        for (let m = 0; m < 3; m++) {
          const [h, r] = shape(q, j, m / 3)
          const here = [0.01 * sin((2 * (h - 0.061)) / 0.166), h, r + 0.0003]
          if (previous) f.beam(previous, here, 0.0021, cream, 1)
          previous = here
        }
      }
      f.origin(...old)
    }
  }
}
// Split fans of ribbon around the mouth, their cut ends curling up.
function bow(f, width) {
  const gold = 0xd19a44
  const base = 0.292
  for (let sign of [-1, 1]) {
    const curve = (t, l) => {
      const a = t * PI
      const s = sin(a),
        c = cos(a)
      return [
        s * sign * 0.105,
        0.302 + 0.028 * s + 0.021 * sin(a * 2) + l * 0.012,
        width + 0.009 + s * 0.025 + 0.022 * sin(2 * a) + l * 0.004 * c,
      ]
    }
    const end = (t, l) => [
      sign * (0.067 * t + 0.023 * sin(2.88 * t)) + l * 0.013,
      base - 0.118 * t + 0.022 * sin(3.462 * t) - 0.006 * l * sign,
      width + 0.017 + 0.053 * t + 0.036 * sin(2.81 * t) - 0.006 * l,
    ]
    const n = f.near ? 30 : 10
    for (let j = 0; j < n; j++) {
      const a = j / n,
        b = a + 1 / n
      for (let p of [curve, end]) {
        f.quad(p(a, -1), p(a, 1), p(b, 1), p(b, -1), gold, 11, 0.024, 0.006, 0.841 + 0.218 * cos(j * 0.4))
        if (f.near) for (let s of [-1, 1]) f.beam(p(a, s), p(b, s), 0.0014, cream, 1)
      }
    }
  }
  oval(f, 0, 0.3, width + 0.022, 0.022, 0.017, 0.019, brass, 1, f.near ? 19 : 8, 6)
}
export function greens(f, kind) {
  bow(f, base[kind].at(-1)[1])
  const n = f.near ? 7 : f.detail ? 4 : f.mid ? 2 : 1
  for (let stem of stems) {
    const { i, a, x, y, z } = stem
    const vx = sin(a),
      vz = cos(a)
    const dx = 0.031 * stem.ring * 0.5
    const at = (t) => {
      const d = t * (0.497 + t * 0.503),
        e = 0.024 * sin(t * PI) * sin(13.442 * i)
      return [
        x * d + (1 - d) * vx * dx + vz * e,
        0.254 + (y - 0.254) * t,
        z * d + (1 - d) * vz * dx - vx * e,
      ]
    }
    for (let j = 0; j < n; j++)
      f.beam(at(j / n), at((j + 1) / n), f.detail ? 0.006 : 0.009, leaves[i % 7], 98)
    if (!f.mid) continue
    blade(f, ...at(0.617), a - 0.337, 0.123, 0.028, 0.056, leaves[(i + 3) % 7], 0.114)
    blade(f, ...at(0.489), a + 0.373, 0.157, 0.034, 0.021, leaves[(i + 2) % 7], -0.146)
  }
  if (!f.mid) return
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.416) * tau) / 24
    const u = sin(a),
      v = cos(a)
    const c = leaves[(i + 3) % 7]
    const y = 0.294 + 0.014 * cos(i * 5.712)
    blade(
      f,
      0.016 * u,
      y,
      0.016 * v,
      a + (i % 2 ? 0.15 : -0.23),
      0.254 + 0.037 * cos(7.146 * i),
      i % 3 ? 0.039 : 0.064,
      i % 2 ? 0.117 : 0.047,
      c,
      0.186 * sin(i * 3.731) - 0.081,
    )
    if (!f.detail || i % 2) continue
    // Airy sprays of small white blossoms beyond the larger heads.
    const h = 0.539 + 0.077 * cos(i * 2.358)
    const theta = a + 0.078
    const s = sin(theta),
      t = cos(theta)
    const reach = 0.277 + 0.033 * sin(i * 4.576)
    const p = [0.042 * s, y, 0.042 * t],
      q = [s * reach, h, t * reach]
    f.beam(p, q, 0.0031, reed, 98)
    for (let j = 0; j < 8; j++) {
      const k = j * 0.053 + 0.61
      const x = q[0] * k + p[0] * (1 - k),
        z = q[2] * k + p[2] * (1 - k)
      const r = q[1] * k + p[1] * (1 - k)
      const ex = x + (j % 2 ? 1 : -1) * t * 0.029,
        ez = z - (j % 2 ? 1 : -1) * s * 0.029
      const ey = r + 0.023 + 0.009 * sin(256 * j)
      f.beam([x, r, z], [ex, ey, ez], 0.00181, reed, 98)
      if (!f.near) oval(f, ex, ey, ez, 0.008, 0.008, 0.008, ceramic, 67, 4, 3)
      else {
        const radius = 0.0047 + 0.0014 * cos(j * 68.411 + i)
        const cap = 0.0042 + 0.0021 * sin(i * 16.31 + j * 2.715)
        for (let l = 0; l < 5; l++) {
          const a = (l * tau) / 5 + i + 0.116 * j
          oval(
            f,
            ex + sin(a) * radius,
            ey + 0.0014 * cos(a),
            ez + cos(a) * radius,
            cap,
            0.005,
            cap,
            ceramic,
            67,
            5,
            3,
          )
        }
        oval(f, ex, ey + 0.004, ez, 0.0031, 0.0027, 0.0031, 0xffcf77, 67, 5, 2)
      }
    }
  }
}
