import { contents } from './supply.js'
import { cedar, iron, slate, pale, cream, gilt, chalk, red, blue } from './joiner.js'
import { roundel } from './towers.js'
import { crate, oval, leaflet } from './barrows.js'
const white = 0xffffff,
  black = 0x1d2421,
  blueWhite = 0xb1c8c9,
  sugar = 0xf3cc86,
  old = 0xc88629
const { PI, cos, sin } = Math
const glazes = [
  [0, 0.111],
  [0.033, 0.123, gilt, 1],
  [0.065, 0.111, white, -66],
  [0.111, 0.161, white, -66],
  [0.169, 0.18, white, -66],
  [0.193, 0.182, chalk, 11],
  [0.247, 0.173, white, -66],
  [0.349, 0.111, white, -66],
  [0.397, 0.081, white, -66],
  [0.469, 0.089, white, -66],
  [0.482, 0.111, gilt, 1],
  [0.496, 0.089, gilt, 1],
  [0.396, 0.072, black, 7],
  [0.393, 0, black, 7],
]
function jug(f, x, y, z, brass = false) {
  const n = f.near ? 21 : f.detail ? 14 : f.mid ? 8 : 5
  if (!f.detail) {
    f.turned(
      x,
      y,
      z,
      [
        [0, 0.119],
        [0.212, 0.178, white, -66],
        [0.397, 0.082, white, -66],
        [0.488, 0.113, gilt, 1],
        [0.466, 0, black, 7],
      ],
      n,
    )
  } else {
    const profile = brass
      ? glazes.map(([h, r, c, m]) => [h, r, m === -66 ? old : c, m === -66 ? 1 : m])
      : glazes
    f.turned(x, y, z, profile, n)
    f.arc(
      x + 0.159,
      y + 0.32,
      z - 0.017,
      0.096,
      0.122,
      0.018,
      0.044,
      brass ? gilt : chalk,
      brass ? 1 : 50,
      13,
      -PI * 0.674,
      PI * 0.686,
    )
    f.turned(
      x,
      y,
      z,
      [
        [0.114, 0.159],
        [0.124, 0.17, gilt, 1],
        [0.137, 0.177, old, 1],
      ],
      n,
    )
    if (f.near) {
      for (let i = 0; i < 16; i++) {
        const t = (i * PI) / 8
        const p = f.pivot(x + 0.174 * sin(t), y + 0.223, z + 0.174 * cos(t), t)
        roundel(f, 0, 0, 0.009, 0.014, gilt, 1, 7)
        f.origin(...p)
      }
    }
  }
}
function plates(f) {
  for (let j = 0; j < 5; j++) {
    const y = j * 0.062
    f.turned(
      0,
      y,
      0,
      [
        [0.0, 0.106],
        [0.021, 0.136, white, -66],
        [0.072, 0.236, white, -66],
        [0.091, 0.243, gilt, 1],
        [0.092, 0.229, chalk, 50],
        [0.054, 0.179, chalk, 50],
        [0.051, 0, chalk, 50],
      ],
      f.detail ? 14 : 7,
    )
  }
  if (f.mid)
    f.turned(
      0,
      0.262,
      0,
      [
        [0.0, 0.096],
        [0.083, 0.176, chalk, 50],
        [0.129, 0.184, white, -66],
        [0.139, 0.17, gilt, 1],
        [0.089, 0.118, white, -66],
        [0.071, 0, chalk, 50],
      ],
      f.detail ? 16 : 9,
    )
}
function pots(f, brass) {
  f.box(0, 0.023, 0, 0.905, 0.044, 0.687, cedar, 2)
  const root = f.pivot(0.093, 0.044, -0.096, -0.48)
  jug(f, 0, 0, 0, brass)
  f.origin(...root)
  const a = f.pivot(-0.239, 0.035, 0.163, 0)
  if (brass) {
    f.turned(
      0,
      0,
      0,
      [
        [0, 0.11],
        [0.036, 0.127, old, 1],
        [0.073, 0.106, gilt, 1],
        [0.165, 0.141, white, -1],
        [0.226, 0.14, white, -1],
        [0.237, 0.15, gilt, 1],
        [0.253, 0.132, old, 1],
        [0.133, 0.118, black, 7],
        [0.133, 0, black, 7],
      ],
      f.detail ? 16 : 7,
    )
    if (f.detail) f.arc(0.135, 0.133, 0, 0.081, 0.084, 0.014, 0.021, gilt, 1, 11, -PI * 0.536, PI * 0.546)
  } else pot(f, 0, 0, 0, 0.159, 0.213)
  f.origin(...a)
  if (f.mid) {
    f.turned(
      0.263,
      0.04,
      0.247,
      [
        [0, 0.097],
        [0.024, 0.123, white, -66],
        [0.069, 0.134, gilt, 1],
        [0.071, 0.117, pale, 50],
        [0.036, 0, pale, 50],
      ],
      f.near ? 21 : 9,
    )
    if (f.detail)
      for (let i = 0; i < 6; i++) {
        const x = 0.263 + 0.093 * sin((i * PI) / 3),
          z = 0.247 + 0.094 * cos((i * PI) / 3)
        oval(f, x, 0.115, z, 0.011, 0.011, 0.011, brass ? gilt : blue, brass ? 1 : 50, 7, 3)
      }
  }
}
export function pot(f, x, y, z, r, h) {
  const n = f.near ? 17 : f.detail ? 12 : f.mid ? 7 : 5
  const profile = [
    [0, r * 0.533],
    [0.053 * h, r * 0.618, gilt, 1],
    [0.113 * h, r * 0.623, white, -66],
    [0.23 * h, r * 0.864, white, -66],
    [0.46 * h, r * 0.983, white, -66],
    [0.62 * h, r * 0.94, white, -66],
    [0.889 * h, r * 0.712, white, -66],
    [0.947 * h, r * 0.734, gilt, 1],
    [h, r * 0.632, gilt, 1],
    [0.842 * h, r * 0.572, white, -66],
    [0.219 * h, r * 0.637, slate, 7],
    [0.218 * h, 0, iron, 7],
  ]
  f.turned(x, y, z, profile, n)
  if (f.near) {
    f.turned(
      x,
      y,
      z,
      [
        [0.491 * h, r * 0.989],
        [0.581 * h, r * 0.968, chalk, 50],
        [0.636 * h, r * 0.944, gilt, 1],
      ],
      n,
    )
  }
}
function brew(f, x, y, z, kind) {
  const n = f.near ? 15 : f.detail ? 9 : 6
  let bottle = false
  if (kind === 'soda') {
    bottle = true
    f.turned(
      x,
      y,
      z,
      [
        [0, 0.071],
        [0.021, 0.081, white, -66],
        [0.267, 0.081, white, -66],
        [0.295, 0.076, white, -66],
        [0.364, 0.036, white, -66],
        [0.435, 0.031, white, -66],
        [0.439, 0.04, old, 1],
        [0.462, 0.038, gilt, 1],
        [0.465, 0, gilt, 1],
      ],
      n,
    )
  } else if (kind === 'coffee') {
    f.turned(
      x,
      y,
      z,
      [
        [0, 0.101],
        [0.036, 0.109, gilt, 1],
        [0.209, 0.108, white, -50],
        [0.271, 0.11, white, -50],
        [0.293, 0.116, old, 1],
        [0.314, 0.115, gilt, 1],
        [0.314, 0, slate, 7],
      ],
      n,
    )
  } else {
    f.turned(
      x,
      y,
      z,
      [
        [0, 0.101],
        [0.029, 0.119, white, -66],
        [0.186, 0.119, white, -66],
        [0.231, 0.088, white, -66],
        [0.255, 0.109, cream, 11],
        [0.276, 0.106, gilt, 1],
        [0.281, 0, gilt, 1],
      ],
      n,
    )
  }
  if (!f.detail) return
  const r = bottle ? 0.081 : kind === 'coffee' ? 0.11 : 0.118
  const label = (y1, y2, r, col, m) => [
    [y1, r],
    [y2, r, col, m],
  ]
  f.turned(x, y, z, label(0.046, 0.203, r + 0.004, chalk, 11), n)
  f.turned(x, y, z, label(0.068, 0.075, r + 0.006, gilt, 1), n)
  if (f.near) {
    // Lithographed sleeve follows the jar's curvature. Only the chalk
    // ticket carries the price, the jar carries the maker's label.
    const levels = 8
    const at = (u, v) => [
      x + (r + 0.005) * sin((u - 0.5) * 1.814),
      y + 0.114 + v * 0.046,
      z + (r + 0.005) * cos((u - 0.5) * 1.814),
    ]
    for (let i = 0; i < levels; i++) {
      const a = i / levels,
        b = (i + 1) / levels
      f.quad(at(a, 0), at(b, 0), at(b, 1), at(a, 1), white, -68)
      const p = f.st.length - 8
      f.st[p] = f.st[p + 6] = a
      f.st[p + 2] = f.st[p + 4] = b
    }
    roundel(f, x, y + 0.181, z + r + 0.009, 0.019, white, -50, 12)
    f.arc(x, y + 0.181, z + r + 0.009, 0.018, 0.018, 0.003, 0.01, gilt, 1, 13, 0, PI * 2)
    for (let j of [-1, 1])
      for (let k = 0; k < 2; k++)
        f.box(x + 0.047 * j, y + 0.177 + 0.006 * k, z + r + 0.004, 0.032, 0.002, 0.002, old, 7)
    for (let k = 0; k < 3; k++)
      f.box(x, y + 0.087 + k * 0.006, z + r + 0.006, 0.051 + k * 0.007, 0.002, 0.003, slate, 7)
  } else roundel(f, x, y + 0.139, z + r + 0.009, 0.041, white, -50, 9)
  if (f.near && bottle)
    f.turned(
      x,
      y,
      z,
      [
        [0.361, 0.036],
        [0.381, 0.038, pale, 11],
        [0.4, 0.036, gilt, 1],
      ],
      n,
    )
}
function row(f, kind, back) {
  const soda = kind === 'soda'
  if (!f.mid) {
    f.box(0, 0.127, 0.014, 0.909, 0.247, back ? 0.348 : 0.619, white, -50)
    f.box(0, 0.267, 0.018, 0.866, 0.067, back ? 0.252 : 0.534, sugar, 7)
    return
  }
  if (!back) {
    f.box(0, 0.029, 0, 0.916, 0.053, 0.71, cedar, 2)
    f.box(0, 0.086, -0.159, 0.883, 0.124, 0.37, cedar, 2)
  }
  const small = soda && f.detail
  const count = small ? 5 : soda ? 4 : 3
  for (let j = 0; j < (back ? 1 : 2); j++) {
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) * 0.5) * (small ? 0.177 : soda ? 0.208 : 0.271)
      brew(f, x, back ? 0 : j === 1 ? 0.148 : 0.055, back ? 0.016 : j === 0 ? 0.171 : -0.161, kind)
    }
  }
}
function bag(f, x, y, z) {
  f.box(x, y + 0.14, z, 0.208, 0.28, 0.158, white, -11)
  if (!f.mid) return
  f.quad(
    [x - 0.105, y + 0.28, z + 0.081],
    [x + 0.105, y + 0.28, z + 0.081],
    [x + 0.099, y + 0.341, z],
    [x - 0.099, y + 0.341, z],
    pale,
    11,
    0.213,
    0.136,
  )
  f.quad(
    [x - 0.105, y + 0.28, z - 0.081],
    [x + 0.105, y + 0.28, z - 0.081],
    [x + 0.099, y + 0.341, z],
    [x - 0.099, y + 0.341, z],
    pale,
    11,
    0.213,
    0.136,
  )
  f.box(x, y + 0.341, z, 0.212, 0.044, 0.043, old, 7)
  f.box(x, y + 0.137, z + 0.081, 0.144, 0.096, 0.012, pale, 11)
  if (f.near) f.wall(x, y + 0.106, z + 0.091, 0.128, 0.052, white, -68, 1, 1)
}
function pasta(f, back) {
  if (!back) crate(f)
  const n = f.mid ? 4 : 3
  for (let i = 0; i < n; i++) {
    const x = (i - 0.5 * (n - 1)) * 0.228
    if (back) bag(f, x, 0, 0.043)
    else for (let j = 0; j < 3; j++) bag(f, x, 0.081 + j * 0.036, 0.222 - j * 0.221)
  }
}
function cones(f) {
  f.box(0, 0.118, 0, 0.925, 0.227, 0.733, blueWhite, 7)
  f.box(0, 0.231, 0, 0.942, 0.064, 0.749, slate, 7)
  if (!f.mid) return
  for (let j = 0; j < 2; j++)
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.293,
        z = j ? 0.18 : -0.18
      f.turned(
        x,
        0.253,
        z,
        [
          [0, 0.043],
          [0.206, 0.113, sugar, 2],
          [0.213, 0.108, old, 7],
        ],
        f.detail ? 14 : 7,
      )
      if (f.near)
        for (let k = 0; k < 5; k++)
          f.turned(
            x,
            0.26 + k * 0.037,
            z,
            [
              [0, 0.051 + 0.012 * k],
              [0.009, 0.054 + 0.012 * k, clay, 7],
            ],
            13,
          )
      oval(f, x, 0.492, z, 0.115, 0.116, 0.113, white, -64, f.near ? 14 : 8, f.detail ? 5 : 3, 0.041)
      if (f.detail) {
        f.turned(
          x,
          0.559,
          z,
          [
            [0, 0.071],
            [0.031, 0.037, pale, 11],
            [0.051, 0.043, chalk, 11],
            [0.094, 0.021, pale, 11],
            [0.136, 0, chalk, 11],
          ],
          9,
        )
        oval(f, x + 0.039, 0.622, z + 0.032, 0.032, 0.029, 0.031, red, 50, 7, 5)
        leaflet(f, x, 0.616, z, 0.926, 0.071, 0.019, 0.081)
      }
    }
}
const clay = 0xc27631
export function pantry(add) {
  const { sections } = contents()
  const cards = (name, f) =>
    add('basket-' + name, f, sections[name], [2.933, 6.78, 14.39, 37], [0, 2.821, 9.48, 24])
  const back = (name, f) =>
    add('shelf-' + name, f, sections[name], [1.89, 5.17, 11.36, 33], [0, 0, 9.86, 23])
  for (let k of ['soda', 'coffee', 'preserve']) {
    cards(k, (f) => row(f, k, false))
    back(k + '-stock', (f) => row(f, k, true))
  }
  back('pasta-stock', (f) => pasta(f, true))
  back('plates', plates)
  back('vase-stock', (f) => {
    for (let s of [-1, 1]) jug(f, s * 0.247, 0, 0.018)
  })
  cards('sweets', cones)
  cards('pasta', (f) => pasta(f, false))
  cards('pots', (f) => pots(f, false))
  cards('forge', (f) => pots(f, true))
}
