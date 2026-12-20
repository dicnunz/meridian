// Signal flags point toward the canal. On the older avenues silk
// lanterns hang on catenaries suspended from the cast-iron lamp arms.
import { streets } from './lots.js'
import { gilt, amber, cream, iron, slate, cedar, chalk } from './joiner.js'
const { PI, sin, cos } = Math
const half = 5.331,
  white = 0xffffff,
  ruby = 0xde4d23,
  brass = 0xb17d41,
  copper = 0x78432a
const y = (t) => -0.483 * t * (1 - t) * 4
function lantern(f, x, height, i) {
  const k = i % 3
  const c = i % 2 ? 0xffd26b : white
  const silk = i % 2 ? 14 : -76
  const old = f.pivot(x, height, 0)
  const h = [0.613, 0.43, 0.512][k],
    r = [0.241, 0.197, 0.243][k]
  const n = f.detail ? 16 : f.mid ? 9 : 6
  const curve = (t) => r * (0.473 + 0.527 * sin(PI * t) ** (k === 0 ? 0.44 : 0.744))
  const a = f.detail ? 14 : f.mid ? 6 : 3
  const p = [
    [0.0, r * 0.489],
    [-0.072, r * 0.527, brass, 1],
  ]
  const b = -0.072 - h
  for (let j = 1; j <= a; j++) {
    const q = j / a
    p.push([-0.072 - h * q, curve(q) * (j % 2 === 1 ? 1 : 0.967), c, silk])
  }
  p.push([b - 0.054, r * 0.39, brass, 1], [b - 0.059, 0, cream, 3])
  // Build bottom-up for smooth normals across the bowed paper.
  const reverse = p.slice().reverse()
  for (let i = reverse.length - 1; i >= 1; i--) {
    reverse[i][2] = reverse[i - 1][2]
    reverse[i][3] = reverse[i - 1][3]
  }
  f.turned(0, 0, 0, reverse, n)
  if (f.mid) {
    f.box(0, b - 0.129, 0, 0.024, 0.187, 0.026, copper, 2)
    f.turned(
      0,
      b - 0.327,
      0,
      [
        [0, 0.055],
        [0.118, 0.014, ruby, 11],
        [0.151, 0.033, gilt, 1],
        [0.182, 0, gilt, 1],
      ],
      f.detail ? 10 : 5,
    )
    if (f.detail) {
      for (let j = 1; j < 7; j++) {
        const d = j / 7,
          R = curve(d)
        f.turned(
          0,
          -0.072 - h * d,
          0,
          [
            [-0.006, R * 1.02],
            [0.006, R * 1.019, j === 1 || j === 6 ? gilt : c, j === 1 || j === 6 ? 1 : 11],
          ],
          n,
        )
      }
      for (let j = 0; j < 8; j++) {
        const u = (j * PI) / 4
        const at = (t) => [curve(t) * sin(u), -0.072 - h * t, curve(t) * cos(u)]
        for (let m = 0; m < 6; m++) f.beam(at(m / 6), at((m + 1) / 6), 0.007, brass, 1)
      }
    }
  }
  f.light(0, -0.072 - h * 0.5, r, 1.656, i % 2 ? cream : 0xffa759)
  f.origin(...old)
}
function line(f, flags) {
  if (f.mid) f.cable([-half, 0, 0], [half, 0, 0], 0.483, 0.024, iron, 7, f.detail ? 26 : 11)
  else
    for (let j = 0; j < 5; j++) {
      const p = (t) => [(2 * t - 1) * half, y(t), 0],
        a = p(j / 5),
        b = p((j + 1) / 5)
      f.quad(a, b, [b[0], b[1] + 0.039, 0], [a[0], a[1] + 0.039, 0], iron, 7)
    }
  if (flags) {
    for (let j = 1; j < 16; j++) {
      const t = j / 16
      const p = (k) => [(2 * t - 1) * half + k * 0.264, y(t + k * 0.02476) - 0.027, 0]
      const c = [cream, white, ruby, 0x23597c, amber, white][j % 6]
      const a = p(-1),
        b = p(1),
        middle = p(0),
        len = 0.774 - 0.153 * (j % 3)
      const tip = [middle[0], middle[1] - len, 0.104]
      const u = [0.5 * (a[0] + tip[0]), 0.5 * (a[1] + tip[1]), 0.041]
      const v = [0.5 * (b[0] + tip[0]), 0.5 * (b[1] + tip[1]), 0.069]
      const edge = c === white ? -75 : 75
      if (f.mid) {
        f.quad(a, b, v, u, c, edge, 0.52, 0.5)
        f.quad(u, v, tip, tip, j % 4 === 0 ? cream : c, j % 4 === 0 ? 75 : edge, 0.26, 0.5)
        f.st[f.st.length - 7] += 0.5
        f.st[f.st.length - 5] += 0.5
        f.st[f.st.length - 3] += 0.5
        f.st[f.st.length - 1] += 0.5
      } else f.quad(a, b, tip, tip, c, edge, 0.52, 1)
      if (j % 2 === 0 && f.mid) {
        const x = (2 * t - 1) * half + 0.348
        f.tube(x, y(t) - 0.093, 0, 0.045, 0.063, cream, 3, 6)
        f.light(x, y(t) - 0.056, 0, 1.144)
      }
    }
  } else {
    for (let j = 1; j < 10; j++) {
      const t = j * 0.1
      lantern(f, (2 * t - 1) * half, y(t), j)
    }
  }
}
function post(f) {
  const n = f.detail ? 24 : f.mid ? 15 : 8
  const mail = 0xae3122
  f.turned(
    0,
    0,
    0,
    [
      [0, 0.311],
      [0.119, 0.308, iron, 7],
      [0.147, 0.292, gilt, 1],
      [0.34, 0.272, iron, 7],
      [0.361, 0.26, slate, 7],
      [1.204, 0.26, mail, 50],
      [1.229, 0.287, gilt, 1],
      [1.261, 0.313, mail, 50],
      [1.317, 0.313, mail, 50],
      [1.353, 0.237, mail, 50],
      [1.385, 0.092, copper, 1],
      [1.39, 0, gilt, 1],
    ],
    n,
  )
  if (!f.mid) return
  f.box(0, 1.046, 0.244, 0.399, 0.151, 0.127, brass, 1)
  f.box(0, 1.162, 0.234, 0.466, 0.043, 0.214, mail, 50)
  f.box(0, 1.028, 0.308, 0.336, 0.06, 0.015, 0x210f0e)
  f.box(0, 0.798, 0.271, 0.257, 0.169, 0.064, chalk, 17)
  f.box(0, 0.535, 0.246, 0.233, 0.217, 0.062, 0x841e15, 50)
  for (let s of [-1, 1]) {
    f.beam([0.124 * s, 0.864, 0.312], [0, 0.779, 0.312], 0.013, mail, 50)
    f.beam([0.124 * s, 0.721, 0.312], [0.043 * s, 0.813, 0.312], 0.009, mail, 50)
  }
  if (f.detail) {
    for (let j = 0; j < 20; j++) {
      const a = j * PI * 0.1
      f.tube(0.256 * cos(a), 0.362, 0.256 * sin(a), 0.014, 0.839, mail, 50, 6)
    }
    f.tube(0, 0.357, 0, 0.281, 0.026, brass, 1, n)
    f.tube(0, 1.139, 0, 0.278, 0.021, brass, 1, n)
    for (let y of [0.466, 0.596]) f.box(0.13, y, 0.267, 0.023, 0.043, 0.033, brass, 1)
    f.box(-0.067, 0.562, 0.287, 0.037, 0.053, 0.026, gilt, 1)
  }
}
function bin(f) {
  const n = f.detail ? 16 : f.mid ? 9 : 6
  if (f.mid) {
    f.turned(
      0,
      0,
      0,
      [
        [0.017, 0.217],
        [0.176, 0.243, iron, 7],
        [0.741, 0.26, slate, 7],
        [0.821, 0.328, iron, 7],
        [0.868, 0.321, gilt, 1],
        [0.893, 0.234, iron, 7],
        [0.807, 0.213, slate, 7],
        [0.349, 0.0, 0x191d1f, 7],
      ],
      n,
    )
    for (let j = 0; j < 14; j++) {
      const a = (j * PI) / 7
      const s = f.pivot(0, 0, 0, a)
      f.beam([0, 0.132, 0.252], [0, 0.752, 0.282], 0.074, cedar, 2)
      if (f.detail) f.box(0, 0.656, 0.324, 0.018, 0.018, 0.018, iron, 1)
      f.origin(...s)
    }
    f.tube(0, 0.078, 0, 0.275, 0.061, iron, 7, n)
  } else f.tube(0, 0, 0, 0.233, 0.874, cedar, 2, n, 0.321)
}
export function shindig(add) {
  const m = streets().fittings
  add(
    'lantern',
    (f) => line(f, false),
    m.festoons.filter((t) => !t.signal),
    [6, 39, 175],
    [0, 7, 96],
  )
  add(
    'signals',
    (f) => line(f, true),
    m.festoons.filter((t) => t.signal),
    [18, 58, 187],
    [0, 24, 116],
  )
  add('mail', post, m.posts, [9, 27, 87], [0, 11, 41])
  add('recycling', bin, m.bins, [11, 29, 91], [0, 5, 39])
}
