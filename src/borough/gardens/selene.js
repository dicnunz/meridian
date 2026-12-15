import { M, tau, jewel, arc } from '../../bell/iron.js'
import { turned, pivot, patch, pathOf, pipe } from '../../craft.js'
import { S } from '../patina.js'
import { rosette } from './council.js'
const { min, max, hypot, cos, sin, floor, PI } = Math
export const rise = 0.17,
  tread = 0.329,
  radius = 6.137,
  total = 11
const veranda = rise * total,
  center = veranda + 4.36,
  orbit = 2.115,
  moon = 1.725
const marble = S.marble,
  pale = 0xf3e5c6,
  paver = 0xcdbd9f,
  grey = 0xb7af9d,
  black = 0x16292b,
  blue = 0x26544f,
  brass = 0xc69b54,
  gold = 0xf5c573,
  cream = 0xfff9eb
export function selene(s) {
  s.place('selene')
  s.ground = (x, z) => {
    const r = hypot(x, z)
    if (r > radius) return null
    return min(total, 1 + floor((radius - r) / tread)) * rise
  }
  s.post(0, 0, 0.847, veranda + 1.834)
  s.post(0, 0, 1.035, veranda + 0.213)
  s.post(0, 0, orbit, center + orbit, center - orbit)
  s.shade(0, 0, radius, 0.416)
  for (let j = 0; j < 48; j++)
    s.shade(radius * cos((j * tau) / 48), radius * sin((j * tau) / 48), 0.463, 0.36)
  for (let j = 0; j < 6; j++)
    s.light(cos((j * tau) / 6) * 1.713, veranda + 0.743, sin((j * tau) / 6) * 1.713, 0.592)
  s.light(0, center, 0, 1.288)
}
const star = (b, a, y, lo, hi, w, c, m) => {
  const q = (t, r) => [sin(a + t) * r, y, cos(a + t) * r]
  const md = lo + 0.186 * (hi - lo)
  b.quad(q(0, lo), q(w, md), q(0, hi), q(-w, md), c, m)
}
function treadWork(b, k) {
  const n = [22, 44, 88][k]
  let path = []
  for (let i = 0; i < total; i++) {
    const r = radius - i * tread,
      t = (i + 1) * rise
    if (!k) {
      path.push([r, t - rise - 0.011], [r, t])
      continue
    }
    const y = t - rise - (i === 0 ? 0.135 : 0.025)
    turned(
      b,
      0,
      0,
      0,
      k === 2
        ? [
            [r - 0.04, y],
            [r - 0.04, t - 0.09],
            [r - 0.021, t - 0.071],
            [r - 0.021, t - 0.043],
          ]
        : [
            [r, y],
            [r, t - 0.041],
          ],
      grey,
      marble,
      n,
    )
    if (k === 2)
      turned(
        b,
        0,
        0,
        0,
        [
          [r - 0.022, t - 0.046],
          [r - 0.004, t - 0.046],
          [r - 0.004, t - 0.039],
        ],
        brass,
        M.brass,
        n,
      )
    turned(
      b,
      0,
      0,
      0,
      k === 2
        ? [
            [r, t - 0.044],
            [r, t - 0.013],
            [r - 0.01, t],
            [r - 0.043, t],
          ]
        : [
            [r, t - 0.046],
            [r, t],
            [r - 0.043, t],
          ],
      pale,
      marble,
      n,
    )
    if (k === 2)
      turned(
        b,
        0,
        0,
        0,
        [
          [r - 0.042, t + 0.001],
          [r - 0.056, t + 0.001],
        ],
        black,
        M.iron,
        n,
      )
    const end = i === total - 1 ? 1.013 : r - tread - 0.046
    patch(
      b,
      n,
      1,
      (u, v) => {
        const a = tau * u,
          x = (r - 0.043) * (1 - v) + end * v
        return [[x * sin(a), t, x * cos(a)], [0, 1, 0], a * r, x]
      },
      (j) => [paver, 0xcfbb99, 0xddcfb7, 0xd7cdaf, 0xe8d3b5][(j * 7 + i * 3) % 5],
      marble,
    )
    if (k === 2) {
      for (let j = 0; j < n; j += 2) {
        const a = (tau * j) / n,
          r0 = r - 0.055
        let p = (e, z) => [z * sin(a + e), t + 0.002, z * cos(a + e)]
        b.quad(p(-0.0009, r0), p(0.0009, r0), p(0.0009, end), p(-0.0009, end), grey, marble)
      }
    }
  }
  if (k === 0) turned(b, 0, 0, 0, [...path, [0, veranda]], paver, marble, n)
  if (k) {
    const y = veranda + 0.008
    turned(
      b,
      0,
      y,
      0,
      [
        [2.56, 0],
        [2.451, 0.001],
      ],
      blue,
      M.iron,
      n,
    )
    turned(
      b,
      0,
      y,
      0,
      [
        [2.532, 0.002],
        [2.497, 0.002],
      ],
      gold,
      M.brass,
      n,
    )
    for (let j = 0; j < 32; j++) {
      const a = (j * tau) / 32
      star(b, a, y, 1.003, j % 2 === 0 ? 2.388 : 1.911, 0.094, blue, M.iron)
      if (k === 2) {
        star(b, a, y + 0.006, 1.02, j % 2 === 0 ? 2.163 : 1.774, 0.042, gold, M.brass)
        if (j % 2 === 1) star(b, a, y, 2.026, 2.32, 0.036, gold, M.brass)
      }
    }
  }
}
function mount(b, k) {
  const n = [9, 24, 44][k]
  turned(
    b,
    0,
    veranda,
    0,
    k
      ? [
          [1.035, -0.05],
          [1.035, 0.114],
          [0.972, 0.186],
          [0.919, 0.212],
          [0.831, 0.229],
          [0.831, 0.39],
          [0.802, 0.423],
          [0.716, 0.423],
          [0.68, 0.524],
          [0.674, 1.636],
          [0.691, 1.716],
          [0.811, 1.851],
          [0.823, 1.949],
          [0.594, 1.976],
          [0.517, 2.087],
          [0.37, 2.087],
          [0.309, 2.343],
          [0.048, 2.577],
        ]
      : [
          [1.024, -0.113],
          [0.907, 0.286],
          [0.73, 0.434],
          [0.665, 1.725],
          [0.826, 1.932],
          [0.177, 2.546],
        ],
    black,
    M.iron,
    n,
  )
  if (!k) return
  for (let [h, r, h2, r2, c, m] of [
    [0.232, 0.822, 0.276, 0.887, brass, M.brass],
    [0.299, 0.877, 0.311, 0.899, cream, M.bulb],
    [0.32, 0.85, 0.39, 0.86, gold, M.brass],
    [0.518, 0.705, 0.563, 0.702, brass, M.brass],
    [1.62, 0.712, 1.741, 0.717, gold, M.brass],
    [1.747, 0.74, 1.842, 0.808, cream, M.bulb],
    [1.902, 0.816, 1.99, 0.859, brass, M.brass],
    [2.21, 0.346, 2.32, 0.379, gold, M.brass],
  ])
    turned(
      b,
      0,
      veranda,
      0,
      [
        [r - 0.063, h],
        [r, h],
        [r2, h2],
        [r2 - 0.068, h2 + 0.013],
      ],
      c,
      m,
      n,
    )
  for (let i = 0; i < 12; i++)
    pivot(b, 0, veranda, 0, (i * tau) / 12, () => {
      b.box(0, 1.09, 0.662, 0.059, 1.134, 0.072, brass, M.brass)
      if (k === 2)
        pivot(b, 0, 0, 0, PI / 12, () => {
          rosette(b, 0, 1.244, 0.694, 0.143, k)
          const u = (x, y) => [x, y, 0.689]
          b.quad(u(0, 0.685), u(0.061, 0.985), u(0, 1.046), u(-0.061, 0.985), gold, M.brass)
        })
    })
}
function meridian(b, k) {
  const n = [18, 58, 116][k]
  arc(b, 0, center, 0, orbit, orbit, 0.151, 0.192, 0, tau, brass, M.brass, n)
  for (let a of [-1, 1]) {
    if (!k) continue
    arc(b, 0, center, a * 0.096, orbit, orbit, 0.092, 0.017, 0, tau, black, M.iron, n)
    for (let i = 0; i < (k === 1 ? 24 : 120); i++) {
      const t = (tau * i) / (k === 1 ? 24 : 120)
      let p = (r, s) => [r * sin(t + s), center + r * cos(t + s), 0.109 * a]
      const w = k === 1 || i % 5 === 0 ? 0.008 : 0.003,
        r = k === 1 || i % 5 === 0 ? 2.149 : 2.123
      b.quad(p(2.076, -w), p(r, -w), p(r, w), p(2.076, w), cream, M.bulb)
    }
  }
  const degrees = 0.46
  const axis = (t, r) => [r * sin(t), center + r * cos(t) * cos(degrees), r * cos(t) * sin(degrees)]
  if (k)
    pipe(
      b,
      pathOf(n, (s) => axis(s * tau, 1.982)),
      0.041,
      gold,
      M.brass,
      k === 2 ? 12 : 6,
    )
  for (let i of [-1, 1]) {
    if (k) {
      const r = orbit * i
      jewel(b, r, center, 0, 0.186, 0.179, blue, M.copper, k === 2 ? 15 : 9, k === 2 ? 9 : 5)
      pipe(
        b,
        [
          [1.718 * i, center, 0],
          [2.419 * i, center, 0],
        ],
        0.082,
        brass,
        M.brass,
        10,
      )
      jewel(b, 2.404 * i, center, 0, 0.132, 0.132, cream, M.bulb, 11, 6)
    }
  }
  turned(
    b,
    0,
    center + orbit,
    0,
    [
      [0.177, 0],
      [0.198, 0.138],
      [0.098, 0.263],
      [0.036, 0.433],
    ],
    gold,
    M.brass,
    k ? 19 : 8,
  )
  jewel(b, 0, center + orbit + 0.418, 0, 0.139, 0.132, cream, M.bulb, k ? 12 : 6, k ? 7 : 4)
}
export function stair(b, k) {
  treadWork(b, k)
  mount(b, k)
  meridian(b, k)
  const n = [12, 36, 84][k]
  patch(
    b,
    n,
    n * 0.5,
    (u, v) => {
      const a = tau * (u - 0.5),
        t = PI * (v - 0.5)
      const x = sin(a) * cos(t),
        y = sin(t),
        z = cos(a) * cos(t)
      return [[moon * x, center + moon * y, moon * z], [x, y, z], u, v]
    },
    0xeadcca,
    S.moon,
  )
}
