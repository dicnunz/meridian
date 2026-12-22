import { Figure } from '../figure.js'
import { portrait } from '../face.js'
import {
  sin,
  cos,
  PI,
  tau,
  abs,
  sign,
  sides,
  rubber,
  trim,
  metal,
  polished,
  plus,
  seq,
  bead,
} from './form.js'
const hides = [0x433634, 0x383b41, 0x593629, 0x303a43, 0x51493d, 0x5b3224, 0x655347, 0x463e3d]
const lining = [0x938978, 0x888477, 0x808080, 0xb5b3a8, 0x706967, 0xd39868, 0xcbac81, 0x837873]
const skin = [0xaa795b, 0xc68b69, 0xe7ac88, 0x945c47, 0xb37452, 0xe6ae88, 0xc58d64, 0xb97f5d]
const hair = [0x18161a, 0x684431, 0x9f7347, 0x251c1e, 0x423127, 0x492f25, 0x8c7251, 0x433326]
const cx = 0.392
const apron = 144,
  rack = 146,
  knuckles = 147,
  forearm = 148
// A compact skinned joint for the two hands, the wheel and its spokes.
// Each patch carries the centre of the steering shaft in the UV channel.
function link(B, origin, fn) {
  const start = B.uv.length
  fn()
  for (let i = start; i < B.uv.length; i += 2) {
    B.uv[i] = origin[1]
    B.uv[i + 1] = origin[2]
  }
}
const point = (p, a, r, d = 0) => [
  p[0] + cos(a) * r,
  p[1] + sin(a) * r * 0.904 - d * 0.428,
  p[2] + sin(a) * r * 0.428 + d * 0.904,
]
function steering(B, p) {
  link(B, p, () => {
    B.patch(
      30,
      7,
      (u, v) => point(p, u * tau, 0.172 + 0.017 * sin(tau * v), 0.017 * cos(tau * v)),
      0x242220,
      rack,
      true,
    )
    for (let a of [0.167, PI - 0.167, -0.5 * PI]) {
      B.rod(point(p, a, 0.054), point(p, a, 0.165), 0.031, trim, rack, 7, 0.021)
      B.rod(point(p, a, 0.051, -0.023), point(p, a, 0.137, -0.02), 0.007, 0xababab, rack, 5)
    }
    B.oval(...p, 0.084, 0.069, 0.051, 0x25272a, rack, 14, 7)
    B.oval(...point(p, 0, 0, -0.046), 0.023, 0.021, 0.006, 0x808080, rack, 12, 5)
  })
  B.rod(point(p, 0, 0, 0.025), point(p, 0, 0, 0.282), 0.064, rubber, 0, 9)
}
function grip(B, p, s, c, jacket) {
  const a = s > 0 ? 0.178 : PI - 0.178
  const where = (x, y, z) => point(p, a + (s * y) / 0.172, 0.172 + x, z)
  const palm = where(0.016, -0.004, -0.016)
  const wrist = where(0.017, -0.021, -0.052)
  B.oval(...palm, 0.028, 0.041, 0.024, c, knuckles, 11, 6)
  B.rod(wrist, palm, 0.025, c, knuckles, 8, 0.022)
  B.oval(...wrist, 0.029, 0.033, 0.028, jacket, knuckles, 9, 5)
  for (let i = 0; i < 4; i++) {
    const y = 0.027 - i * 0.0185
    const r = 0.0097 - i * 0.00043
    const steps = [
      [0.021, -0.016],
      [0.027, 0.006],
      [0.018, 0.022],
      [0.001, 0.027],
      [-0.011, 0.018],
    ]
    const path = steps.map(([x, z]) => where(x, y + 0.112 * x, z))
    bead(B, path, (t) => r * (1.082 - 0.278 * t), c, knuckles, 6, [0, 1, 0])
    B.oval(...path.at(-1), 0.007, 0.007, 0.009, c, knuckles, 6, 3)
  }
  const thumb = [
    where(0.008, -0.016, -0.033),
    where(-0.009, 0.006, -0.031),
    where(-0.021, 0.022, -0.012),
    where(-0.018, 0.036, -0.004),
  ]
  bead(B, thumb, (t) => 0.015 - 0.004 * t, c, knuckles, 7)
  B.oval(...thumb.at(-1), 0.011, 0.012, 0.011, c, knuckles, 7, 4)
}
function motorist(d, seat, p) {
  const { B, variant: i, gt, high, utility } = d
  const [x, y, z] = seat
  const face = new Figure(2)
  const jacket = [0x364454, 0x706144, 0x36505d, 0x69493a, 0x423d33, 0x24304a, 0x23272b, 0x342e30][i]
  portrait(face, i + 17, skin[i], hair[i], utility ? 0x493030 : null, i % 2)
  const start = B.positions.length / 3
  const { uv, lidDelta } = face.finish().attributes
  for (let k = 0; k < face.pos.length / 3; k++) {
    const a = 3 * k,
      b = 4 * k
    B.positions.push(x + face.pos[a], y + face.pos[a + 1] - 0.126, z + face.pos[a + 2])
    const code = face.tint[b + 3],
      m = Math.round(code)
    const id =
      m === 9
        ? 150
        : m === 8
          ? 151
          : m === 11
            ? 152
            : m === 12
              ? 153
              : m === 13
                ? 154
                : code > 5.16 && code < 5.28
                  ? 156
                  : 155
    B.tints.push(
      face.tint[b],
      face.tint[b + 1],
      face.tint[b + 2],
      id + (id === 150 ? 0.401 * lidDelta.getY(k) : 0),
    )
    if (m === 8) B.uv.push((abs(face.pos[a]) - 0.0315) / 0.0168, (face.pos[a + 1] - 0.1235) / 0.0168)
    else B.uv.push(uv.getX(k), uv.getY(k))
  }
  for (const k of face.index) B.index.push(start + k)
  B.rod([x, y - 0.207, z - 0.022], [x, y - 0.055, z], 0.072, skin[i], 58, 9, 0.052)
  B.oval(x, y - 0.35, z - 0.026, 0.225, 0.215, 0.135, jacket, apron, 13, 8)
  B.rod([x, y - 0.21, z - 0.023], [x, y - 0.15, z - 0.022], 0.09, jacket, apron, 12, 0.082)
  // Seat belt runs from the outboard shoulder to the inboard buckle.
  const tape = [
    [-0.204, -0.571, 0.038],
    [-0.112, -0.457, 0.108],
    [0.065, -0.257, 0.114],
    [0.148, -0.189, 0.055],
    [0.187, -0.153, -0.057],
    [0.22, -0.115, -0.178],
  ]
  B.patch(
    1,
    tape.map((_, j) => j),
    (u, j) => {
      const [a, b, c] = tape[j]
      return [x + a + 0.033 * u, y + b - 0.031 * u, z + c - 0.018]
    },
    0x18191c,
  )
  for (const s of sides) {
    const shoulder = [x + 0.148 * s, y - 0.242, z - 0.038]
    const elbow = [x + 0.222 * s, y - 0.419, z + 0.151]
    const hand = point(p, s > 0 ? 0.061 : PI - 0.061, 0.188, -0.053)
    B.rod(shoulder, elbow, 0.078, jacket, apron, 9, 0.061)
    B.oval(...elbow, 0.063, 0.064, 0.063, jacket, apron, 8, 5)
    link(B, p, () => {
      B.rod(elbow, hand, 0.059, jacket, forearm, 9, 0.038)
      grip(B, p, s, skin[i], jacket)
    })
  }
}
function rest(d, x, y, z, small = false) {
  const { B, variant } = d
  const tint = hides[variant]
  const sx = small ? 0.141 : 0.148,
    sy = small ? 0.075 : 0.111,
    sz = small ? 0.085 : 0.087
  const path = [
    [-1, 0],
    [-0.998, 0.71],
    [-0.932, 0.91],
    [-0.816, 0.973],
    [-0.673, 1],
    [0.258, 0.976],
    [0.75, 0.893],
    [0.936, 0.802],
    [0.98, 0.678],
    [1, 0.332],
    [1, 0],
  ]
  const section = (u, j, h = 0) => {
    const [v, r] = path[j]
    const a = cos(tau * u),
      b = sin(tau * u)
    return [
      x + (sx * r + h) * sign(a) * abs(a) ** 0.623,
      y + sy * v,
      z - 0.022 * v + (sz * r + h) * sign(b) * abs(b) ** 0.525,
    ]
  }
  const first = B.positions.length / 3
  B.patch(18, path.map((_, i) => i).slice(1, -1), section, tint, apron, true)
  B.pole(first, 18, [x, y - sy, z + 0.022], tint, apron, true)
  B.pole(first + 19 * (path.length - 3), 18, [x, y + sy, z - 0.022], tint, apron)
  if (!small)
    for (const v of [0.108, 0.392]) {
      const line = path.slice(1, -1).map((p, j) => section(v, j + 1, 0.002))
      bead(B, line, 0.0017, lining[variant], 0, 4)
    }
}
function chair(d, s, y, z) {
  const { B, variant, near, gt, sport, high } = d
  const leather = hides[variant],
    thread = lining[variant]
  const x = s * cx
  // Rolled bolsters on a seat with a separate padded head restraint.
  const surface = (u, v) => {
    const a = 0.244 - 0.062 * v + 0.024 * sin(v * PI)
    const b = 0.075 * cos(u * PI * 0.48) - 0.037 * cos(PI * u * 1.57)
    return [x + u * a, y - 0.683 + 0.587 * v, z - 0.078 + 0.154 * (1 - v) + b + 0.053 * sin(v * PI)]
  }
  B.patch(12, 7, (a, v) => surface(a * 2 - 1, v), leather, 144)
  B.patch(10, 6, (u, v) => plus(surface(u * 2 - 1, v), 0, 0, -0.091), 0x211f21)
  for (const a of sides) {
    B.patch(2, 8, (t, v) => plus(surface(a, v), 0, 0, -0.091 * t), leather, 144)
    B.patch(
      13,
      5,
      (t, v) => plus(surface(t * 2 - 1, a > 0 ? 1 : 0), 0, 0.011 * sin(v * PI), -0.091 * v),
      leather,
      144,
    )
    const stiffener = seq(13).map((v) => plus(surface(0.685 * a, v), 0, 0, 0.004))
    bead(B, stiffener, 0.0023, thread, 0, 4)
    B.rod(
      [x + 0.073 * a, y - 0.136, z - 0.077],
      [x + 0.073 * a, y - 0.062, z - 0.102],
      0.0075,
      0x95969a,
      metal,
      7,
    )
  }
  rest(d, x, y - 0.013, z - 0.108)
  if (near) {
    for (let i = 0; i < 7; i++) {
      const line = seq(9, -0.623, 0.623).map((u) => plus(surface(u, 0.184 + i * 0.114), 0, 0, 0.0021))
      bead(B, line, 0.0026, 0x3c251e, apron, 4)
    }
    for (const a of [-1, 1]) {
      const bolster = (u, v) =>
        plus(
          surface(a * (0.72 + 0.24 * u), 0.065 + 0.861 * v),
          0.014 * sin(PI * u) * a,
          0,
          0.044 * sin(PI * u) * sin(PI * v),
        )
      B.patch(4, 9, bolster, leather, apron)
    }
  }
}
export function trimCabin(d) {
  const { B, fine, gt, utility, high, front, back, nose, height, belt, variant, parked } = d
  if (!fine) return
  const eye = height - 0.223
  const z = utility ? 0.174 : gt ? -0.149 : variant === 7 ? -0.052 : 0.074
  const p = [cx, eye - 0.293, z + 0.391]
  const lip = d.deck(nose, 0)[1] - 0.03
  for (const s of sides) {
    chair(d, s, eye, z - 0.163)
    if (!utility) {
      const rear = d.wagon ? (d.hatch ? -0.959 : -1.103) : back + 0.102
      const y = belt + 0.075
      rest(d, 0.388 * s, y, rear, true)
      B.patch(
        11,
        4,
        (u, v) => {
          const k = u * 2 - 1
          return [0.353 * s + 0.328 * k, y - 0.059 - 0.361 * v, rear + 0.064 + 0.109 * v + 0.093 * k * k]
        },
        hides[variant],
        apron,
      )
      B.bar(0.353 * s, y - 0.201, rear, 0.639, 0.274, 0.096, hides[variant], apron)
      B.bar(0.353 * s, y - 0.114, rear - 0.258, 0.653, 0.099, 0.516, 0x202022, apron)
    }
    const pad = [0.639 * s, eye - 0.086, z - 0.171]
    B.rod(pad, [0.637 * s, belt - 0.361, z - 0.135], 0.017, 0x252627, apron, 5)
    B.oval(...pad, 0.027, 0.044, 0.038, 0x3a3939, apron, 9, 5)
  }
  const facia = B.positions.length / 3
  B.bar(0, lip - 0.098, nose - 0.242, 1.445, 0.184, 0.429, trim, apron)
  B.bar(0, lip - 0.036, nose - 0.459, 1.404, 0.015, 0.009, 0x9d958e, polished)
  B.oval(cx, lip - 0.036, p[2] + 0.165, 0.244, 0.13, 0.162, 0x2e2927, apron, 15, 7)
  B.bar(-0.069, lip - 0.056, p[2] + 0.227, 0.283, 0.168, 0.039, 0x18191a)
  if (parked) (B.crashPad ??= []).push([facia, B.positions.length / 3])
  B.bar(0.005, 0.533, -0.063, 0.268, 0.277, utility ? 1.082 : 1.239, 0x282931, apron)
  B.bar(0.005, 0.636, -0.171, 0.261, 0.102, 0.48, hides[variant], apron)
  B.rod([0, 0.618, 0.157], [0, 0.748, 0.113], 0.019, 0xb9b9ba, polished, 7)
  B.oval(0, 0.758, 0.117, 0.041, 0.043, 0.042, 0x404141, apron, 8, 6)
  const column = B.positions.length / 3
  steering(B, p)
  if (parked) B.crashPad.push([column, B.positions.length / 3])
  const rearMirror = [0, height - 0.142, front - 0.013]
  const top = d.roof(0.94, 0)
  B.rod(top, rearMirror, 0.023, rubber, 0, 8)
  B.bar(...rearMirror, 0.239, 0.068, 0.049, rubber)
  B.bar(...plus(rearMirror, 0, 0, -0.024), 0.208, 0.049, 0.006, 0x555961, 132)
  if (!parked) motorist(d, [cx, eye, z], p)
}
