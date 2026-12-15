// A walkable 10.56 m board inlaid into the pavement between the
// café tables. The sculptor's profiles use real-world metres.
import { M, tau, jewel, remap } from '../../bell/iron.js'
import { turned, pipe, pivot, bevel, patch } from '../../craft.js'
import { S } from '../patina.js'
import { bm, ink, brass, iron, black } from './works.js'
import { bill } from './bill.js'
import { readTable, fileOf, rankOf, pawn, knight, bishop, rook, king } from './law.js'
const { sin, cos, abs, PI, pow, min, max, hypot } = Math
const pearl = 0xefe6cd,
  gilt = 0xe1b258,
  shadow = 0x232b2a,
  dark = 0x2a4141
export const boardWidth = 10.56,
  squareSize = boardWidth / 8,
  crust = 0.134
export const cx = (i) => (fileOf(i) - 3.5) * squareSize
export const cz = (i) => (3.5 - rankOf(i)) * squareSize
export const crest = [0, 0.737, 0.981, 1.154, 0.916, 1.183, 1.357]
export const pedestals = [0, 0.216, 0.246, 0.246, 0.248, 0.27, 0.272]
export function chessSite(plan, s) {
  s.place('board')
  const p = readTable()
  for (let i = 0; i < 64; i++) {
    const role = abs(p.board[i])
    if (!role) continue
    s.post(cx(i), cz(i), pedestals[role], crust + crest[role])
  }
  for (let side of bm) {
    const x = 6.395 * side,
      z = -5.937 * side
    const h = s.surface(x, z)
    s.place('playbill', x, h, z, side > 0 ? PI * 0.75 : -PI * 0.25)
    s.wall(x, z, 1.456, 0.186, h + 1.468, side > 0 ? PI * 0.75 : -PI * 0.25)
    for (let z of bm) {
      s.shade(side * 5.61, z * 5.61, 1, 0.249)
      s.light(side * 5.61, 1.282, z * 5.61, 0.676)
      s.light(side * 1.973, 1.47, z * 1.973, 0.497)
    }
  }
  s.ground = (x, z) => (max(abs(x), abs(z)) < 5.903 ? crust : null)
  plan.game = s
}
// The coordinates are bronze plaques flush with the darker border.
// The letters face the player on their own side.
function alphabet(b, i, t, x, z) {
  const r = 0.144,
    y = 0.131
  const col = ((10 + t) % 4) * 0.25 + (i % 4) * 0.0625,
    row = 0.75 - (i >> 2) * 0.0625
  const a = col + 0.001,
    c = col + 0.0615,
    d = row - 0.0615,
    f = row - 0.001
  b.quad([x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r], [x - r, y, z - r], pearl, S.playbill)
  remap(b, a, d, c, d, c, f, a, f)
}
export function boardBorder(b, k) {
  b.box(0, -0.077, 0, 11.844, 0.341, 11.844, 0x39382e, M.block)
  b.box(0, 0.108, 0, 11.753, 0.029, 11.753, shadow, M.ceramic)
  if (!k) return
  for (let n = 0; n < 4; n++)
    pivot(b, 0, 0, 0, (n * PI) / 2, () => {
      for (let [v, w] of [
        [5.32, 0.034],
        [5.807, 0.041],
        [5.872, 0.012],
        [5.374, 0.012],
      ])
        b.box(0, 0.125, v, v * 2 + w, 0.011, w, brass, M.brass)
      for (let j = 0; j < 8; j++) {
        const x = (j - 3.5) * squareSize
        alphabet(b, n >= 2 ? 7 - j : j, n % 2, x, 5.576)
        if (k === 2) {
          b.box(x + 0.373, 0.129, 5.576, 0.343, 0.003, 0.008, brass, M.brass)
          b.box(x - 0.373, 0.129, 5.576, 0.343, 0.003, 0.008, brass, M.brass)
          for (let e of bm) b.tube(x + e * 0.169, 0.129, 5.572, 0.012, 0.006, gilt, M.brass, 8)
        }
      }
      pivot(b, 5.585, 0, 5.585, PI * 0.25, () => {
        b.box(0, 0.127, 0, 0.293, 0.008, 0.293, gilt, M.brass)
        b.box(0, 0.133, 0, 0.252, 0.006, 0.252, dark, M.ceramic)
        b.tube(0, 0.137, 0, 0.073, 0.005, gilt, M.brass, 22)
        b.tube(0, 0.141, 0, 0.049, 0.005, 0xffdf90, M.bulb, 20)
      })
    })
}
export function chessCard(b, k) {
  for (let e of bm) {
    let x = e * 0.592
    b.tube(x, -0.197, 0, 0.049, 1.709, ink, M.iron, k ? 12 : 7)
    b.tube(x, 0.041, 0, 0.089, 0.125, brass, M.brass, 10)
    if (k) jewel(b, x, 1.52, 0, 0.064, 0.064, gilt, M.brass, 12, 6)
  }
  b.box(0, 1.093, 0, 1.476, 0.749, 0.101, brass, M.brass)
  for (let e of bm)
    pivot(b, 0, 1.093, 0, e < 0 ? PI : 0, () => {
      b.box(0, 0, 0.044, 1.443, 0.719, 0.037, ink, M.paint)
      bill(b, 9, 0, 0, 0.066, 1.416, 0.704)
    })
}
export function tile(b, k) {
  const r = squareSize * 0.495
  b.quad([-r, 0, r], [r, 0, r], [r, 0, -r], [-r, 0, -r], k ? pearl : dark, S.tessera)
}
function plinth(b, k, r, style) {
  const v = r / 0.245,
    n = [9, 18, 38][k]
  const rim =
    k === 2
      ? [
          [0.007, 0.001],
          [0.203, 0.001],
          [0.222, 0.006],
          [0.241, 0.019],
          [0.245, 0.035],
          [0.245, 0.057],
          [0.242, 0.067],
          [0.232, 0.074],
          [0.229, 0.086],
          [0.239, 0.094],
          [0.241, 0.112],
          [0.238, 0.13],
          [0.22, 0.15],
          [0.208, 0.156],
          [0.196, 0.177],
          [0.173, 0.193],
          [0.158, 0.209],
          [0.146, 0.23],
        ]
      : k
        ? [
            [0.202, 0],
            [0.245, 0.021],
            [0.245, 0.067],
            [0.231, 0.075],
            [0.24, 0.116],
            [0.209, 0.156],
            [0.146, 0.23],
          ]
        : [
            [0.239, 0],
            [0.245, 0.115],
            [0.146, 0.23],
          ]
  const p = rim.map(([x, y]) => [x * v, y])
  const merge = [
    [0.128, 0.238],
    [0.101, 0.301],
    [0.088, 0.391],
    [0.091, 0.467],
  ]
  if (style !== pawn && style !== knight && style !== rook) for (let [x, y] of merge) p.push([x * v, y])
  if (style === pawn) p.push([0.081, 0.292], [0.073, 0.328], [0.08, 0.365])
  if (style === rook) p.push([0.135, 0.279], [0.131, 0.458], [0.15, 0.582])
  if (style === knight) p.push([0.133, 0.242], [0.186, 0.266], [0.188, 0.307], [0.007, 0.308])
  turned(b, 0, 0, 0, p, pearl, S.staunton, n)
  if (k) {
    turned(
      b,
      0,
      0,
      0,
      [
        [0.237 * v, 0.073],
        [0.24 * v, 0.078],
        [0.24 * v, 0.086],
        [0.237 * v, 0.089],
      ],
      gilt,
      M.brass,
      n,
    )
    if (k === 2) {
      turned(
        b,
        0,
        0,
        0,
        [
          [0.15 * v, 0.224],
          [0.154 * v, 0.229],
          [0.152 * v, 0.237],
          [0.133 * v, 0.242],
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
        [
          [0.224 * v, 0.15],
          [0.224 * v, 0.158],
          [0.208 * v, 0.16],
        ],
        shadow,
        M.iron,
        n,
      )
    }
  }
}
function collar(b, k, y, r, depth) {
  let a =
    k === 2
      ? [
          [0.491, -0.024],
          [0.831, -0.017],
          [0.971, -0.011],
          [1, 0],
          [0.977, 0.013],
          [0.819, 0.021],
          [0.741, 0.023],
          [0.653, 0.028],
          [0.673, 0.039],
          [0.827, 0.053],
          [0.856, 0.067],
          [0.802, 0.077],
          [0.611, 0.079],
          [0.46, 0.088],
        ]
      : [
          [0.48, -0.022],
          [1, 0],
          [0.732, 0.037],
          [0.88, 0.067],
          [0.49, 0.09],
        ]
  turned(
    b,
    0,
    y,
    0,
    a.map(([x, h]) => [x * r, h]),
    pearl,
    S.staunton,
    [8, 16, 36][k],
  )
  if (k)
    turned(
      b,
      0,
      y,
      0,
      [
        [r * 0.737, 0.027],
        [r * 0.761, 0.031],
        [r * 0.766, 0.038],
        [r * 0.734, 0.045],
      ],
      gilt,
      M.brass,
      [7, 17, 36][k],
    )
}
function crown(b, k, role) {
  const n = [8, 18, 39][k],
    regal = role === king
  const top = regal ? 1.024 : 0.946
  const profile = [
    [0.101, 0.463],
    [0.107, 0.551],
    [0.119, 0.628],
    [0.137, 0.678],
    [0.177, 0.696],
    [0.177, 0.724],
    [0.163, 0.755],
    [0.113, 0.81],
    [0.106, 0.842],
    [0.138, 0.877],
    [0.18, top - 0.041],
    [0.168, top],
    [0.079, top + 0.02],
    [0.021, top + 0.024],
  ]
  turned(b, 0, 0, 0, profile, pearl, S.staunton, n)
  collar(b, k, 0.689, 0.212)
  if (regal) {
    turned(
      b,
      0,
      0,
      0,
      [
        [0.159, 1.003],
        [0.178, 1.027],
        [0.153, 1.041],
        [0.091, 1.048],
        [0.052, 1.066],
      ],
      gilt,
      M.brass,
      n,
    )
    if (k === 2) {
      bevel(b, 0, 1.188, 0, 0.081, 0.336, 0.081, 0.008, gilt, M.brass, { coarse: true })
      bevel(b, 0, 1.24, 0, 0.248, 0.076, 0.08, 0.008, gilt, M.brass, { coarse: true })
    } else {
      b.box(0, 1.188, 0, 0.082, 0.338, 0.08, gilt, M.brass)
      b.box(0, 1.24, 0, 0.252, 0.076, 0.079, gilt, M.brass)
    }
    if (k)
      for (let e of bm)
        jewel(b, 0, 1.24, 0.04 * e, 0.029, 0.029, 0x155349, M.ceramic, k === 2 ? 13 : 7, k === 2 ? 7 : 4)
    return
  }
  const count = 8
  // Scalloped openwork circlet and its central pearl.
  patch(
    b,
    count * (k === 2 ? 8 : k ? 4 : 2),
    k ? 4 : 2,
    (u, v) => {
      const a = u * tau
      const crown = pow(0.5 + 0.5 * cos(count * a), 2.74)
      const r = 0.148 + 0.046 * v + 0.016 * crown * v
      const h = 0.891 + 0.101 * v + 0.101 * crown * v
      return [[r * sin(a), h, r * cos(a)], [sin(a), -0.338, cos(a)], u, v]
    },
    gilt,
    M.brass,
  )
  if (k)
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count
      jewel(
        b,
        0.211 * sin(a),
        1.089,
        0.211 * cos(a),
        0.027,
        0.027,
        pearl,
        S.staunton,
        k > 1 ? 10 : 6,
        k > 1 ? 6 : 4,
      )
    }
  jewel(b, 0, 1.043, 0, 0.083, 0.137, pearl, S.staunton, n, k === 2 ? 20 : k ? 10 : 5)
}
function castle(b, k) {
  const n = [8, 16, 32][k]
  turned(
    b,
    0,
    0,
    0,
    [
      [0.141, 0.553],
      [0.166, 0.567],
      [0.175, 0.594],
      [0.223, 0.637],
      [0.225, 0.692],
      [0.213, 0.721],
      [0.216, 0.768],
      [0.157, 0.769],
      [0.151, 0.729],
      [0.003, 0.729],
    ],
    pearl,
    S.staunton,
    n,
  )
  if (k)
    turned(
      b,
      0,
      0,
      0,
      [
        [0.221, 0.68],
        [0.231, 0.697],
        [0.223, 0.711],
      ],
      gilt,
      M.brass,
      n,
    )
  for (let i = 0; i < 6; i++)
    pivot(b, 0, 0, 0, (i * tau) / 6, () => {
      if (k === 2)
        bevel(b, 0, 0.827, 0.179, 0.122, 0.156, 0.078, 0.007, pearl, S.staunton, { coarse: true })
      else b.box(0, 0.824, 0.179, 0.12, 0.155, 0.078, pearl, S.staunton)
      if (k) b.box(0, 0.904, 0.179, 0.129, 0.017, 0.079, gilt, M.brass)
    })
}
function mitre(b, k) {
  const n = [10, 21, 42][k]
  turned(
    b,
    0,
    0,
    0,
    [
      [0.091, 0.441],
      [0.108, 0.596],
      [0.129, 0.673],
      [0.131, 0.693],
      [0.087, 0.728],
    ],
    pearl,
    S.staunton,
    n,
  )
  collar(b, k, 0.641, 0.187)
  // Tapered bulb split by a diagonal line of gilding.
  const H = 0.323
  const at = (t) => 0.165 * pow(max(0.0002, sin(PI * min(0.999, t))), 0.692) * (1.238 - 0.72 * t) + 0.012
  patch(
    b,
    n,
    k === 2 ? 19 : k ? 10 : 6,
    (u, t) => {
      const r = at(t),
        a = u * tau,
        h = 0.718 + t * H
      const s = sin(a),
        c = cos(a)
      let dr = (at(min(1, t + 0.003)) - at(max(0.0002, t - 0.003))) / (0.006 * H)
      const q = hypot(dr, 1)
      return [[r * s, h, r * c], [s / q, -dr / q, c / q], u, t]
    },
    pearl,
    S.staunton,
  )
  jewel(b, 0, 1.083, 0, 0.063, 0.071, gilt, M.brass, n, k === 2 ? 10 : 6)
  if (k)
    for (let e of bm) {
      const points = []
      for (let i = 0; i <= 21; i++) {
        const t = 0.53 + (i * 0.44) / 21,
          x = (0.762 - t) * 0.366
        const z = at(t) ** 2 - x * x
        if (z > 0) points.push([x, 0.718 + t * H, e * Math.sqrt(z)])
      }
      pipe(b, points, 0.016, brass, M.brass, 6)
    }
}
// Carve the knight from sections of an arched neck and a downward
// turned muzzle. Blend surface normals along each changing section.
function horse(b, k) {
  const n = [8, 14, 26][k]
  function skin(rows) {
    const count = rows.length - 1
    const at = (f, i) => {
      const j = min(count - 1, Math.floor(f * count)),
        t = f * count - j
      const a = rows[max(0, j - 1)][i],
        b = rows[j][i],
        c = rows[j + 1][i],
        d = rows[min(count, j + 2)][i]
      return (
        0.5 *
        (b * 2 + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t)
      )
    }
    function surface(u, t) {
      const a = tau * u
      return [at(t, 2) * sin(a), at(t, 0), at(t, 1) + at(t, 3) * cos(a)]
    }
    patch(
      b,
      n,
      count * (k === 2 ? 3 : 1),
      (u, t) => {
        const a = surface(u - 0.001, t),
          c = surface(u + 0.001, t),
          p = surface(u, min(1, t + 0.001)),
          q = surface(u, max(0, t - 0.001))
        const x = c[0] - a[0],
          z = c[2] - a[2],
          dy = p[1] - q[1]
        const X = -z * dy,
          Y = z * (p[0] - q[0]) - x * (p[2] - q[2]),
          Z = x * dy
        const w = hypot(X, Y, Z) || 1
        return [surface(u, t), [X / w, Y / w, Z / w], u, t]
      },
      pearl,
      S.staunton,
    )
  }
  skin([
    [0.282, 0, 0.153, 0.157],
    [0.342, -0.019, 0.167, 0.18],
    [0.457, -0.052, 0.134, 0.153],
    [0.601, -0.092, 0.093, 0.128],
    [0.746, -0.077, 0.079, 0.147],
    [0.831, -0.043, 0.102, 0.126],
    [0.885, -0.016, 0.056, 0.064],
    [0.905, 0, 0.004, 0.009],
  ])
  skin([
    [0.567, 0.226, 0.018, 0.046],
    [0.591, 0.217, 0.072, 0.082],
    [0.623, 0.204, 0.076, 0.11],
    [0.674, 0.168, 0.073, 0.122],
    [0.723, 0.104, 0.094, 0.142],
    [0.77, 0.053, 0.119, 0.178],
    [0.829, 0.037, 0.117, 0.131],
    [0.879, 0.03, 0.097, 0.082],
    [0.909, 0.016, 0.046, 0.048],
    [0.914, 0, 0.013, 0.006],
  ])
  for (let e of bm) {
    const x = e * 0.062
    turned(
      b,
      x,
      0.844,
      -0.025,
      [
        [0.026, 0],
        [0.038, 0.057],
        [0.032, 0.1],
        [0.007, 0.141],
      ],
      pearl,
      S.staunton,
      k === 2 ? 15 : 7,
    )
    if (!k) continue
    jewel(b, e * 0.104, 0.794, 0.126, 0.022, 0.021, gilt, M.brass, k === 2 ? 11 : 6, k === 2 ? 6 : 4)
    jewel(b, e * 0.055, 0.633, 0.272, 0.017, 0.012, black, M.iron, 9, 4)
    if (k === 2) {
      pipe(
        b,
        [
          [0.065 * e, 0.642, 0.189],
          [0.101 * e, 0.705, 0.064],
          [0.104 * e, 0.728, -0.081],
          [0.084 * e, 0.778, -0.137],
        ],
        0.013,
        gilt,
        M.brass,
        8,
      )
      pipe(
        b,
        [
          [0.051 * e, 0.679, 0.236],
          [0.085 * e, 0.637, 0.222],
          [0.067 * e, 0.601, 0.181],
        ],
        0.012,
        gilt,
        M.brass,
        7,
      )
    }
  }
  if (k)
    for (let i = 0; i < 9; i++) {
      const t = i / 8
      const y = 0.428 + t * 0.439,
        z = -0.194 - 0.064 * sin(t * PI) + 0.066 * t * t
      pipe(
        b,
        [
          [0, y + 0.034, z + 0.09],
          [0, y + 0.022, z],
          [0, y - 0.017, z - 0.023],
        ],
        k === 2 ? 0.029 : 0.024,
        brass,
        M.brass,
        k === 2 ? 9 : 5,
      )
    }
}
export function carving(role) {
  return (b, k) => {
    plinth(b, k, pedestals[role], role)
    if (role === pawn) {
      collar(b, k, 0.358, 0.128)
      jewel(b, 0, 0.571, 0, 0.166, 0.166, pearl, S.staunton, [9, 18, 32][k], [5, 10, 19][k])
    } else if (role === knight) horse(b, k)
    else if (role === bishop) mitre(b, k)
    else if (role === rook) castle(b, k)
    else crown(b, k, role)
  }
}
