// Bellwether sculptors' walk. The foot of the cornice is always
// horizontal, even on the sloping path around the old mill.
import { bronze, bronzeWorks } from './castings.js'
import { turned, bevel, pivot, pipe, patch } from '../../craft.js'
import { tau, M, circle, jewel, arc, blade, disc } from '../../bell/iron.js'
import { S } from '../patina.js'
import { board } from '../engraving.js'
const { PI, sin, cos, min, max } = Math
const ivory = 0xe6daba,
  stone = 0xc6b797,
  bronzeGreen = 0x164c47,
  brass = 0xcd9f54,
  brilliant = 0xf8d384,
  umber = 0x584339,
  basalt = 0x344044,
  dark = 0x202928,
  pale = 0xf9e6bd
const levels = [1, -1]
export function civicSites(plan) {
  const casts = []
  for (let s of plan.sites) {
    if (s.type === 'standard') {
      s.place('staff')
      s.place('colour', 0, 0, 0, 0.257 + 0.48 * s.data, 0, s.data, 0, 0, s.p.id)
      s.post(0, 0, 1.437, 0.35)
      s.post(0, 0, 0.624, 1.56)
      s.post(0, 0, 0.141, 12.84)
      s.shade(0, 0, 1.884, 0.579)
      s.light(0.21, 0.68, 0.459, 0.53)
      continue
    }
    if (s.type !== 'statue' && s.type !== 'column') continue
    const item = bronze.find((b) => b.id === s.p.id)
    const { key, i, size, yaw, pigment } = item
    const tall = s.type === 'column'
    const lift = 0.046 + max(0, s.margin[1] - 0.037)
    const a = i === 1 || i === 7 ? PI : i === 3 ? PI * 0.5 : i === 5 ? -PI * 0.5 : 0
    const cap = (tall ? 16.443 : 2.616) + lift
    const footing = tall ? 3.393 : 2.873
    const head = size
    s.place('socle', 0, lift, 0, a, 0, i)
    if (tall) s.place('fluted', 0, lift, 0, a)
    s.place('seal' + i, 0, lift, 0, a)
    s.place(key, 0, cap, 0, a + yaw, 0, ...pigment, head, head, head)
    s.post(0, 0, footing, 0.34 + lift, -0.683)
    s.post(0, 0, 2.47, 0.523 + lift)
    s.wall(0, 0, 3.481, 3.481, 2.636 + lift, a)
    if (tall) {
      s.post(0, 0, 1.342, cap)
      s.post(0, 0, 1.908, cap, 0.0 + cap - 1.467)
    }
    s.post(0, 0, head * 0.435, cap + head, cap - 0.02)
    s.shade(0, 0, footing + 0.611, 0.653)
    for (let r = 0; r < 8; r++) {
      const x = sin((r * PI) / 4),
        z = cos((r * PI) / 4)
      s.shade(x * footing, z * footing, 0.738, 0.418)
      if (!(r % 2)) {
        s.light(1.774 * x, lift + 0.42, 1.774 * z, 0.314)
        s.light(1.16 * x, cap + 0.633, 1.16 * z, 0.841)
      }
    }
    casts[i] = { item, x: s.x, z: s.z, angle: s.a + a, s, cap, footing, lift }
  }
  plan.casts = casts
}
export function rosette(b, x, y, z, r, k) {
  const n = k === 2 ? 9 : 6
  disc(b, x, y, z + 0.013, r, bronzeGreen, M.copper, k === 2 ? 36 : 20)
  arc(b, x, y, z + 0.016, r * 0.965, r * 0.965, r * 0.092, 0.042, 0, tau, brass, M.brass, k === 2 ? 36 : 20)
  if (k === 2)
    arc(b, x, y, z + 0.021, r * 0.734, r * 0.734, r * 0.021, 0.026, 0, tau, brilliant, M.brass, 24)
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    const q = (u, f, t) => [x + r * sin(a + u) * f, y + r * cos(a + u) * f, z + t]
    b.quad(
      q(0, 0.04, 0.037),
      q(0.211, 0.453, 0.044),
      q(0, 0.745, 0.032),
      q(0, 0.44, 0.089),
      brilliant,
      M.brass,
    )
    b.quad(
      q(0, 0.04, 0.037),
      q(-0.211, 0.453, 0.044),
      q(0, 0.745, 0.032),
      q(0, 0.44, 0.089),
      brass,
      M.brass,
    )
  }
  jewel(b, x, y, z + 0.07, r * 0.144, r * 0.144, brass, M.brass, k === 2 ? 11 : 7, k === 2 ? 6 : 3)
}
const mould = (b, k, y, w, h, col, mat = S.marble, edge = 0.033) =>
  k === 2 ? bevel(b, 0, y, 0, w, h, w, min(edge, h * 0.44), col, mat) : b.box(0, y, 0, w, h, w, col, mat)
export function pedestal(b, k) {
  const n = [17, 38, 64][k]
  turned(
    b,
    0,
    0,
    0,
    k
      ? [
          [2.87, -0.796],
          [2.87, 0.063],
          [2.843, 0.105],
          [2.739, 0.118],
          [2.688, 0.127],
          [2.687, 0.261],
          [2.632, 0.279],
          [2.498, 0.286],
          [2.456, 0.301],
          [2.442, 0.433],
          [2.364, 0.459],
          [0, 0.459],
        ]
      : [
          [2.87, -0.78],
          [2.87, 0.279],
          [2.47, 0.284],
          [2.46, 0.439],
          [0.11, 0.442],
        ],
    stone,
    S.marble,
    n,
  )
  if (k)
    for (let r of [2.792, 2.593, 2.283])
      turned(
        b,
        0,
        0,
        0,
        [
          [r + 0.015, r > 2.71 ? 0.121 : r > 2.5 ? 0.285 : 0.464],
          [r - 0.022, r > 2.71 ? 0.122 : r > 2.5 ? 0.286 : 0.464],
        ],
        brass,
        M.brass,
        n,
      )
  mould(b, k, 0.514, 3.501, 0.14, basalt)
  mould(b, k, 0.651, 3.229, 0.147, stone)
  mould(b, k, 1.449, 2.82, 1.526, basalt)
  mould(b, k, 2.206, 3.116, 0.12, stone)
  mould(b, k, 2.459, 3.516, 0.258, ivory)
  mould(b, k, 2.594, 3.303, 0.046, dark)
  if (k) {
    for (let [y, w, h, c, m] of [
      [0.737, 2.984, 0.104, umber, M.copper],
      [0.81, 2.968, 0.051, brass, M.brass],
      [2.091, 2.979, 0.04, brass, M.brass],
      [2.134, 3.136, 0.064, umber, M.copper],
      [2.336, 3.421, 0.067, brass, M.brass],
    ])
      mould(b, k, y, w, h, c, m, 0.013)
    for (let i = 0; i < 4; i++)
      pivot(b, 0, 0, 0, i * PI * 0.5, () => {
        for (let f of levels) {
          const u = 1.168 * f
          b.box(u, 1.416, 1.429, 0.309, 1.267, 0.123, stone, S.marble)
          b.box(u, 1.38, 1.497, 0.171, 0.811, 0.025, umber, M.copper)
          if (k === 2) {
            rosette(b, u, 1.873, 1.493, 0.119, k)
            for (let j of [-0.041, 0, 0.041]) b.box(u + j, 1.383, 1.517, 0.016, 0.718, 0.02, brass, M.brass)
          }
        }
        for (let j = -6; j <= 6; j++) b.box(j * 0.247, 2.284, 1.538, 0.166, 0.085, 0.136, pale, S.marble)
        b.box(0, 1.407, 1.428, 1.841, 1.111, 0.143, bronzeGreen, M.copper)
        if (k === 2)
          for (let x of levels)
            for (let y of levels)
              circle(b, 0.861 * x, 1.408 + 0.482 * y, 1.515, 0.029, 0.029, 0.04, brass, M.brass, 9)
        b.box(0, 1.407, 1.5, 1.699, 0.878, 0.042, brass, M.brass)
        if (i % 2 !== 0) rosette(b, 0, 1.411, 1.52, 0.402, k)
        if (k === 2)
          for (let f of levels) {
            b.box(f * 0.61, 0.563, 1.721, 0.331, 0.066, 0.262, dark, M.iron)
            b.box(f * 0.61, 0.598, 1.754, 0.258, 0.017, 0.116, 0xffde98, M.bulb)
          }
      })
  }
}
export function fluted(b, k) {
  const n = [14, 32, 64][k]
  turned(
    b,
    0,
    0,
    0,
    [
      [3.376, -0.313],
      [3.376, 0.035],
      [3.354, 0.081],
      [2.736, 0.081],
    ],
    basalt,
    S.marble,
    n,
  )
  turned(
    b,
    0,
    0,
    0,
    k
      ? [
          [1.546, 2.602],
          [1.598, 2.726],
          [1.579, 2.851],
          [1.436, 2.988],
          [1.283, 3.12],
          [1.282, 3.462],
          [1.206, 3.532],
          [1.047, 3.663],
          [0.861, 14.337],
          [0.873, 14.51],
          [0.994, 14.652],
          [1.016, 14.82],
          [1.322, 15.207],
          [1.371, 15.421],
          [1.683, 15.735],
          [1.701, 15.843],
          [0.137, 15.843],
        ]
      : [
          [1.56, 2.603],
          [1.531, 3.367],
          [1.034, 3.57],
          [0.896, 14.76],
          [1.641, 15.72],
          [0.02, 15.831],
        ],
    ivory,
    S.marble,
    n,
  )
  if (k) {
    for (let [h, r] of [
      [3.074, 1.374],
      [3.421, 1.324],
      [3.625, 1.212],
      [14.49, 0.978],
      [14.736, 1.087],
      [15.531, 1.557],
    ])
      turned(
        b,
        0,
        h,
        0,
        [
          [r - 0.279, -0.097],
          [r, -0.07],
          [r + 0.037, -0.031],
          [r, 0.054],
          [r - 0.22, 0.091],
        ],
        brass,
        M.brass,
        n,
      )
    for (let i = 0; i < 20; i++) {
      const a = (i * tau) / 20
      pivot(b, 0, 0, 0, a, () => {
        blade(b, [0, 3.718, 1.035], [0, 14.311, 0.859], 0.046, 0.186, stone, S.marble)
        if (k === 2) {
          for (let f of levels)
            blade(b, [f * 0.131, 3.76, 1.044], [f * 0.112, 14.28, 0.871], 0.046, 0.052, pale, S.marble)
          jewel(b, 0, 3.113, 1.353, 0.073, 0.077, brilliant, M.brass, 8, 4)
        }
        const leaf = (t, u) => [
          u * min(0.154, 0.08 + 0.321 * t) * (1 - 0.513 * t),
          14.761 + 0.844 * t,
          0.992 + 0.544 * t - 0.049 * t * t + 0.152 * t ** 6 + 0.083 * (1 - u * u),
        ]
        for (let j of levels)
          for (let r = 0; r < (k === 2 ? 6 : 3); r++) {
            const t = r / (k === 2 ? 6 : 3),
              d = (r + 1) / (k === 2 ? 6 : 3)
            b.quad(leaf(t, 0), leaf(d, 0), leaf(d, j), leaf(t, j), j < 0 ? brass : brilliant, M.brass)
          }
      })
    }
  }
  mould(b, k, 15.91, 3.332, 0.251, basalt)
  mould(b, k, 16.174, 3.412, 0.283, ivory)
  mould(b, k, 16.359, 3.25, 0.168, brass, M.brass)
}
export function civicDraw(draw, plan, signs,repeat) {
  bronzeWorks(plan, signs.paint,repeat)
  draw('staff', staff, [
    [2, 31, 18, 0, 0],
    [1, 104, 54, 31, 15],
    [0, 566, 329, 149, 58],
  ])
  draw(
    'colour',
    standard,
    [
      [2, 39, 19, 27, 11],
      [1, 104, 67, 61, 29],
      [0, 451, 194, 141, 59],
    ],
    signs.paint,
    { live: true, pad: 1.34 },
  )
  draw('socle', pedestal, [
    [2, 19, 9, 0, 0],
    [1, 68, 31, 23, 9],
    [0, 464, 198, 137, 49],
  ])
  draw('fluted', fluted, [
    [2, 39, 21, 0, 0],
    [1, 141, 56, 41, 18],
    [0, 840, 345, 245, 92],
  ])
  for (let { i } of bronze)
    draw(
      'seal' + i,
      (b, k) => {
        for (let a of [0, PI]) pivot(b, 0, 0, 0, a, () => board(b, 48 + i, 0, 1.407, 1.525, 1.666, 0.831))
      },
      [[0, 69, 29, 0, 0]],
    )
}

export function staff(b, k) {
  const n = [10, 21, 36][k]
  turned(
    b,
    0,
    0,
    0,
    [
      [1.438, -0.169],
      [1.438, 0.15],
      [1.389, 0.21],
      [1.183, 0.21],
      [1.105, 0.411],
      [0.591, 0.412],
      [0.516, 1.234],
      [0.423, 1.487],
      [0.06, 1.487],
    ],
    basalt,
    S.marble,
    n,
  )
  turned(
    b,
    0,
    0,
    0,
    [
      [0.311, 1.319],
      [0.31, 1.711],
      [0.234, 1.762],
      [0.166, 3.27],
      [0.114, 3.329],
      [0.069, 12.634],
      [0.13, 12.757],
      [0.0, 12.757],
    ],
    bronzeGreen,
    M.copper,
    n,
  )
  jewel(b, 0, 12.868, 0, 0.181, 0.221, brilliant, M.brass, n, 3 + k * 2)
  if (k) {
    for (let [y, w] of [
      [0.19, 1.375],
      [0.476, 0.628],
      [0.599, 0.622],
      [1.21, 0.612],
      [1.316, 0.57],
      [1.494, 0.412],
      [3.301, 0.196],
      [9.19, 0.139],
      [12.451, 0.143],
    ])
      turned(
        b,
        0,
        y,
        0,
        [
          [w * 0.59, -0.084],
          [w, -0.041],
          [w, 0.041],
          [w * 0.59, 0.073],
        ],
        brass,
        M.brass,
        n,
      )
    pipe(
      b,
      [
        [0, 1.47, 0.344],
        [0.12, 3.119, 0.226],
        [0.178, 5.287, 0.102],
        [0.121, 12.411, 0],
      ],
      0.012,
      stone,
      M.wood,
      6,
    )
    for (let i = 0; i < 4; i++)
      pivot(b, 0, 0, 0, PI * 0.5 * i, () => {
        rosette(b, 0, 0.887, 0.578, 0.219, k)
        for (let s of levels) b.box(0.782 * s, 0.293, 0.784, 0.138, 0.039, 0.148, brilliant, M.bulb)
      })
  }
}
export function standard(b, k) {
  patch(
    b,
    [10, 22, 48][k],
    [4, 9, 19][k],
    (u, v) => [[0.134 + 5.198 * u, 9.416 + 2.914 * v, 0.0], null, u, v],
    0xffffff,
    S.standard,
  )
}
