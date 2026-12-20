import { chalk, slate, iron, pale, gilt, cedar, oiled } from './joiner.js'
import { green, oxblood, ochre } from './keep.js'
import { pose } from './lots.js'
import { bell, anchor, postCount, railRadius, open, hammer } from './sunken.js'
import { panel } from './placards.js'
import { lifering } from './shipwright.js'
import { polar } from './spiral.js'
import { beacon, tau } from './book.js'
const { sin, cos, PI } = Math
const slateBlue = 0x25475b,
  brass = 0xc58f47,
  peacock = 0x195758
const points = {
  N: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ],
  E: [
    [1, 1],
    [0, 1],
    [0, 0.5],
    [0.812, 0.5],
    [0, 0.5],
    [0, 0],
    [1, 0],
  ],
  S: [
    [1, 0.935],
    [0.87, 1],
    [0.11, 1],
    [0, 0.9],
    [0, 0.643],
    [0.131, 0.51],
    [0.847, 0.481],
    [1, 0.356],
    [1, 0.1],
    [0.918, 0],
    [0.11, 0],
    [0, 0.112],
  ],
  W: [
    [0, 1],
    [0.164, 0],
    [0.5, 0.586],
    [0.836, 0],
    [1, 1],
  ],
}
function windRose(f) {
  const n = f.mid ? 192 : 64
  // Inlaid concentric rings of stone and vitreous tile.
  function ring(a, b, color, y, mat = 82) {
    for (let i = 0; i < n; i++) {
      const u = (i * tau) / n,
        v = ((i + 1) * tau) / n
      const c = typeof color === 'function' ? color(i) : color
      f.quad(polar(u, a, y), polar(v, a, y), polar(v, b, y), polar(u, b, y), c, mat, (a * tau) / n, b - a)
    }
  }
  ring(6.137, 12.91, pale, 0.014)
  ring(7.341, 8.374, peacock, 0.02)
  ring(12.67, 12.996, peacock, 0.024)
  ring(13, 13.116, gilt, 0.021, 1)
  ring(16.455, 17.592, slateBlue, 0.014)
  ring(17.222, 17.721, brass, 0.019, 1)
  if (f.mid) {
    ring(16.598, 17.094, (i) => (i % 2 ? chalk : slateBlue), 0.026)
    ring(7.744, 8.432, 0xf1cd7f, 0.029)
    ring(9.089, 9.242, green, 0.024)
  }
  const h = 0.039
  const p = (a, r) => polar(a, r, h)
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16
    const outer = j % 4 === 0 ? 12.687 : j % 2 ? 10.684 : 11.947
    const inside = j % 2 ? 8.112 : 6.788,
      d = j % 2 ? 0.154 : 0.212
    for (let s of [-1, 1]) {
      const c = s > 0 ? (j === 8 ? oxblood : j % 2 ? gilt : green) : j % 2 ? oxblood : brass
      f.quad(p(a, outer), p(a + d * s, 8.645), p(a, inside), p(a, 8.183), c, 82, 3.14, 1.377)
    }
    if (f.detail)
      for (let k = 0; k < 8; k++) {
        const u = a + (k * tau) / 128
        f.beam(
          polar(u, 12.811, 0.031),
          polar(u, k % 4 ? 12.547 : 12.264, 0.031),
          0.042,
          k % 4 ? gilt : peacock,
          1,
        )
      }
  }
  if (f.mid)
    for (let i = 0; i < 4; i++) {
      const a = PI * 0.5 * i
      const shape = points['SENW'[i]]
      const old = f.pivot(...polar(a, 14.627, 0.017), a + PI)
      const u = (point) => [(point[0] - 0.5) * 1.29, 0, (0.5 - point[1]) * 1.778]
      for (let j = 0; j < shape.length - 1; j++) {
        const m = u(shape[j]),
          n = u(shape[j + 1]),
          k = Math.atan2(n[2] - m[2], n[0] - m[0])
        const point = (pos, s, l) => [
          pos[0] + s * 0.078 * sin(k) + l * 0.031 * cos(k),
          0,
          pos[2] - s * 0.078 * cos(k) + l * 0.031 * sin(k),
        ]
        f.quad(
          point(m, -1, -1),
          point(m, 1, -1),
          point(n, 1, 1),
          point(n, -1, 1),
          i === 2 ? oxblood : peacock,
          82,
          0.156,
          1,
        )
      }
      f.origin(...old)
    }
}
function cable(f) {
  const at = (i, y) => polar((i * tau) / postCount, railRadius, y)
  for (let j = 0; j < postCount; j++) {
    if (j % 12) {
      const [x, y, z] = at(j, 0)
      if (f.mid) {
        f.turned(
          x,
          y,
          z,
          [
            [0, 0.156],
            [0.124, 0.156, iron, 7],
            [0.151, 0.081, brass, 1],
            [0.946, 0.068, green, 7],
            [0.998, 0.114, gilt, 1],
            [1.194, 0.101, green, 7],
            [1.26, 0.122, brass, 1],
            [1.391, 0.041, gilt, 1],
          ],
          f.detail ? 12 : 6,
        )
      } else f.box(x, 0.6, z, 0.136, 1.2, 0.136, green, 7)
    }
    if (open(j)) continue
    for (let y of f.mid ? [0.529, 1.096] : [1.096]) {
      f.cable(
        at(j, y),
        at(j + 1, y),
        0.377,
        0.048,
        y > 0.6 ? 0xb78954 : iron,
        y > 0.6 ? 54 : 1,
        f.detail ? 17 : 6,
      )
    }
    if (j % 12 === 5) {
      const a = (tau * (j + 0.5)) / postCount
      const old = f.pivot(...polar(a, railRadius - 0.159, 0.632), a + PI)
      f.box(0, 0.11, -0.093, 0.181, 1.251, 0.183, green, 7)
      lifering(f, 0, 0, 0, 0.514)
      f.origin(...old)
    }
  }
}
function base(f) {
  f.turned(
    0,
    -0.012,
    0,
    [
      [0, 1.462],
      [0.19, 1.462, slate, 17],
      [0.228, 1.413, gilt, 1],
      [0.294, 1.412, iron, 7],
      [0.339, 1.354, iron, 7],
      [0.339, 0, stone, 17],
    ],
    f.mid ? 32 : 12,
  )
  f.box(0, 0.407, 1.341, 1.52, 0.481, 0.238, iron, 1)
  f.box(0, 0.415, 1.472, 1.486, 0.392, 0.043, gilt, 1)
  panel(f, 68, 0, 0.415, 1.501, 1.424, 0.342)
}
const stone = 0x94846e
function belfry(f) {
  base(f)
  for (let side of [-1, 1]) {
    f.mould(side * 0.954, 1.641, 0, 0.246, 2.691, 0.271, 0.036, cedar, 54)
    f.box(side * 0.954, 2.964, 0, 0.227, 0.199, 0.243, gilt, 1)
    f.turned(
      side * 0.954,
      3.048,
      0,
      [
        [0, 0.149],
        [0.068, 0.149, green, 7],
        [0.105, 0.093, gilt, 1],
        [0.221, 0.08, gilt, 1],
        [0.277, 0.037, green, 7],
      ],
      9,
    )
    for (let k of [-1, 1]) {
      f.beam([side * 0.954, 0.411, k * 0.686], [side * 0.954, 1.435, 0], 0.124, green, 7)
      f.box(side * 0.954, 0.417, k * 0.392, 0.272, 0.219, 0.831, green, 7)
    }
    if (f.mid)
      for (let y of [0.569, 1.268, 2.61]) {
        f.box(side * 0.954, y, 0, 0.286, 0.134, 0.308, green, 7)
        f.box(side * 0.954, y, 0.154, 0.067, 0.072, 0.074, gilt, 1)
      }
  }
  f.mould(0, 2.787, 0, 2.656, 0.243, 0.313, 0.036, oiled, 54)
  f.box(0, 2.927, 0, 2.517, 0.073, 0.327, gilt, 1)
  f.tube(0, 2.365, 0, 0.137, 0.343, iron, 1, 12)
  f.arc(0, 2.472, 0, 0.154, 0.144, 0.046, 0.044, gilt, 1, 16, 0, tau)
}
export function bronze(f) {
  // Lip, sound bow, waist, shoulders, double moulding, inner casting.
  const profile = [
    [-1.29, 0.654],
    [-1.247, 0.702, gilt, 1],
    [-1.152, 0.677, brass, 1],
    [-1.064, 0.597, gilt, 1],
    [-1.031, 0.581, 0x875323, 1],
    [-1.007, 0.597, gilt, 1],
    [-0.964, 0.571, brass, 1],
    [-0.926, 0.537, gilt, 1],
    [-0.838, 0.493, brass, 1],
    [-0.71, 0.443, brass, 1],
    [-0.484, 0.404, brass, 1],
    [-0.361, 0.402, brass, 1],
    [-0.332, 0.419, 0x855229, 1],
    [-0.287, 0.417, gilt, 1],
    [-0.271, 0.406, brass, 1],
    [-0.196, 0.393, brass, 1],
    [-0.115, 0.345, gilt, 1],
    [-0.067, 0.261, brass, 1],
    [-0.053, 0.227, gilt, 1],
    [0.011, 0.146, brass, 1],
    [0.021, 0, gilt, 1],
    [-0.078, 0, brass, 1],
    [-0.14, 0.26, brass, 1],
    [-0.189, 0.316, brass, 1],
    [-0.361, 0.331, brass, 1],
    [-0.74, 0.369, brass, 1],
    [-0.959, 0.461, brass, 1],
    [-1.121, 0.524, brass, 1],
    [-1.29, 0.59, brass, 1],
    [-1.29, 0.654, gilt, 1],
  ]
  for (let j = 1; j < profile.length; j++) profile[j][3] = 84
  f.turned(0, 0, 0, profile, f.detail ? 72 : f.mid ? 36 : 16)
  if (f.mid)
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12
      f.beam(polar(a - 0.023, 0.416, -0.53), polar(a + 0.023, 0.431, -0.577), 0.028, ochre, 1)
      f.beam(polar(a + 0.023, 0.431, -0.577), polar(a - 0.023, 0.439, -0.634), 0.028, 0x795124, 1)
    }
}
export function clapper(f) {
  f.turned(
    0,
    0,
    0,
    [
      [-1.251, 0.028],
      [-1.186, 0.104, iron, 1],
      [-1.099, 0.119, iron, 1],
      [-1.026, 0.102, brass, 1],
      [-0.977, 0.041, iron, 1],
      [-0.166, 0.041, iron, 1],
      [-0.13, 0.079, brass, 1],
      [-0.068, 0.077, gilt, 1],
    ],
    f.detail ? 24 : 10,
  )
  f.tube(0, -1.776, 0, 0.027, 0.551, ochre, 2, 8)
  if (f.mid) {
    for (let j = 0; j < 9; j++) f.tube(0, -1.881 + 0.021 * j, 0, 0.061, 0.018, j % 2 ? red : pale, 2, 9)
  }
}
const red = 0xbb4428
function relic(f) {
  base(f)
  f.box(0, 0.431, 0, 2.171, 0.19, 0.883, green, 7)
  f.box(0, 1.666, 0, 0.196, 2.292, 0.2, iron, 7)
  f.box(0, 2.491, 0, 1.934, 0.181, 0.189, iron, 7)
  f.arc(0, 3.043, -0.065, 0.193, 0.193, 0.089, 0.132, gilt, 1, 24, 0, tau)
  for (let s of [-1, 1]) {
    f.box(s * 0.898, 2.492, 0, 0.126, 0.239, 0.227, gilt, 1)
    f.box(s * 0.649, 0.661, 0, 0.091, 0.332, 0.446, gilt, 1)
    f.beam([s * 0.087, 0.549, 0], [s * 0.613, 0.791, 0], 0.194, iron, 7)
    f.beam([s * 0.613, 0.791, 0], [s * 1.004, 1.238, 0], 0.157, iron, 7)
    f.beam([s * 1.004, 1.238, 0], [s * 1.131, 1.676, 0], 0.129, iron, 7)
    for (let z of [-0.059, 0.059]) {
      const a = (x, y) => [x * s, y, z]
      f.quad(a(1.291, 1.267), a(1.137, 1.793), a(0.773, 1.306), a(1.007, 1.483), slate, 1, 0.48, 0.46)
    }
  }
  if (f.detail) {
    for (let j = 0; j < 76; j++) {
      const a = j * 0.283
      const b = a + 0.283
      const v = (q, k) => [0.246 * sin(q), 0.586 + 0.01634 * k, 0.21 * cos(q)]
      f.beam(v(a, j), v(b, j + 1), 0.068, 0x975426, 54)
    }
    f.cable([0.128, 1.799, 0.199], [-1.002, 2.487, 0.121], 0.76, 0.077, 0x985c29, 54)
  }
}
export function admiralty(add) {
  const plan = [pose(beacon.x, beacon.foot, beacon.z)]
  add('compass', windRose, plan, [61, 244, 529], [16, 129, 351])
  add('dock-ring', cable, plan, [36, 105, 493], [14, 68, 337])
  const brassPose = (o, y = 0) => pose(o.x, beacon.foot + y, o.z, o.a)
  add('relic', relic, [brassPose(anchor)], [22, 92, 263], [8, 46, 193])
  add('yoke', belfry, [brassPose(bell)], [22, 92, 263], [8, 46, 193])
  const bowl = brassPose(bell, 2.542),
    rod = brassPose(bell, 2.542)
  add('watch-bell', bronze, [bowl], [27, 83, 257], [8, 41, 162], { active: true })
  add('bell-pull', clapper, [rod], [27, 84, 161], [6, 38, 128], { active: true })
  return (p, t) => {
    const notes = p.signalBell?.notes
    bowl.roll = 0.043 * hammer(notes, t - 0.097)
    rod.roll = hammer(notes, t) + bowl.roll
  }
}
