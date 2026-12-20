import { chalk, iron, amber, pale, slate, gilt } from './joiner.js'
import { dryDock, rope, chrome, banister, rail, halo, lifering, ensign, black, navy } from './shipwright.js'
import { capstan } from './rig.js'
import { roundel } from './towers.js'
import { printQuad, panel } from './placards.js'
const { abs, PI } = Math
const creamWhite = 0xffefcd,
  white = 0xffffff,
  oxide = 0xa23925
export const liveries = [
  oxide,
  0x23534b,
  0xa46124,
  0x415e69,
  0x283f64,
  0x546b4c,
  0xd4bc93,
  0x9b4633,
  0x395f6c,
  0x653743,
]
// 20 foot and 40 foot containers use a common corner detail.
// Coordinates are at floor level, exactly stackable at 2.591 m.
export function freight(f, wide, c, logo = 36) {
  const u = wide ? 6.096 : 3.029,
    w = 2 * u
  f.box(0, 1.296, 0, w, 2.586, 2.432, c, c === white ? -50 : 50)
  if (!f.mid) return
  for (let j of [-1, 1]) {
    const old = f.pivot(0, 0, 0, j < 0 ? PI : 0)
    const n = wide ? 39 : 20
    if (f.detail) {
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5) / n - 0.5) * w,
          a = w / (2 * n)
        const p = (s, y, z) => [x + a * s, y, z]
        const col = (p, q, b) => f.quad(p[0], p[1], q[1], q[0], c, c === white ? -50 : 50, 0.141, 2.42, b)
        const edge = (s, z) => [p(s, 0.144, z), p(s, 2.442, z)]
        const a0 = edge(-1, 1.216),
          a1 = edge(-0.53, 1.254),
          a2 = edge(0.48, 1.254),
          a3 = edge(1, 1.216)
        col(a0, a1, 0.748)
        col(a1, a2, 1.07)
        col(a2, a3, 0.783)
        f.patch(x, 2.597, 0.604, 0.137, 1.199, c, c === white ? -50 : 50)
      }
      for (let k of [-1, 1]) {
        for (let y of [0.159, 2.426]) {
          f.box((u - 0.119) * k, y, 1.213, 0.223, 0.237, 0.124, 0x657170, 7)
          f.box((u - 0.118) * k, y, 1.286, 0.098, 0.061, 0.032, black, 7)
        }
        f.box((u - 0.087) * k, 1.282, 1.231, 0.149, 2.31, 0.104, c, c === white ? -50 : 50)
      }
    }
    const x = wide ? -1.644 : 0
    panel(f, logo, x, 1.329, 1.272, wide ? 5.436 : 4.178, wide ? 1.247 : 0.916)
    f.box(0, 0.083, 1.237, w, 0.11, 0.113, c, c === white ? -50 : 50)
    f.box(0, 2.503, 1.238, w, 0.112, 0.117, c, c === white ? -50 : 50)
    const end = f.pivot(0, 0, 0, PI * 0.5)
    for (let k of [-1, 1]) {
      f.box(0.604 * k, 1.283, u + 0.011, 1.135, 2.368, 0.081, c, c === white ? -50 : 50)
      if (f.detail) {
        for (let y of [0.324, 2.151]) f.box(0.623 * k, y, u + 0.044, 1.099, 0.112, 0.094, slate, 7)
        for (let x of [0.264, 0.838]) {
          f.box(k * x, 1.309, u + 0.093, 0.059, 2.38, 0.079, chrome, 1)
          f.box(k * (x + 0.104), 0.781, u + 0.178, 0.304, 0.081, 0.082, iron, 7)
          f.box(k * x, 0.768, u + 0.144, 0.117, 0.209, 0.086, slate, 7)
        }
        f.box(k * 0.556, 1.898, u + 0.063, 0.281, 0.167, 0.041, k > 0 ? white : gilt, 7)
      }
    }
    f.origin(...end)
    f.origin(...old)
  }
}
export function handrail(f, z, w, y, h, n, colour = chalk) {
  for (let j = 0; j <= n; j++)
    f.box((j / n - 0.5) * w, y + h * 0.466, z, 0.061, h * 1.07, 0.067, colour, 50)
  f.box(0, y + h, z, w + 0.112, 0.071, 0.076, colour, 50)
  if (f.detail) for (let i of [0.297, 0.653]) f.box(0, y + h * i, z, w + 0.057, 0.044, 0.054, colour, 50)
}
export function ladder(f, x, y, z, h, w, c = chrome) {
  for (let j of [-1, 1]) {
    f.box(x + j * w * 0.5, y + h * 0.5, z, 0.072, h, 0.081, c, 1)
    if (f.detail)
      for (let i = 0; i < h; i += 2.11)
        f.box(x + j * w * 0.5, y + i + 0.073, z - 0.149, 0.063, 0.083, 0.381, slate, 7)
  }
  const k = Math.floor(h / 0.319)
  for (let i = 0; i <= k; i++) f.box(x, y + (h * i) / k, z, w, 0.048, 0.054, c, 1)
}
function tower(f) {
  f.box(0, 11.317, -26.62, 10.719, 9.421, 11.314, creamWhite, 50)
  f.box(0, 16.923, -24.438, 14.63, 3.118, 6.879, chalk, 50)
  f.box(0, 19.881, -26.14, 7.837, 2.616, 4.439, 0x8a9a95, 7)
  f.box(0, 18.668, -24.414, 14.99, 0.418, 7.209, pale, 50)
  f.box(0, 18.947, -24.429, 11.182, 0.196, 7.501, gilt, 50)
  f.box(0.43, 20.976, -25.681, 3.88, 2.3, 3.645, chalk, 50)
  f.box(0, 23.936, -25.824, 0.28, 7.861, 0.281, pale, 50)
  f.box(0, 24.795, -25.772, 4.264, 0.198, 0.326, chrome, 1)
  f.box(0, 26.576, -25.801, 2.938, 0.193, 0.324, white, 50)
  halo(f, 0, 27.873, -25.837, 0.257, amber)
  // The black lip and twin smoke-stacks are visible beyond the bridge.
  f.turned(
    0,
    6.411,
    -34.283,
    [
      [0, 2.761],
      [5.21, 2.461, slate, 7],
      [5.714, 2.31, black, 7],
      [12.845, 2.156, oxide, 50],
      [13.376, 2.094, creamWhite, 50],
      [14.738, 1.866, black, 7],
      [14.738, 0, iron, 7],
    ],
    f.detail ? 20 : 10,
  )
  for (const j of [-1, 1]) {
    f.turned(
      0.746 * j,
      20.831,
      -34.221,
      [
        [0, 0.649],
        [1.142, 0.616, slate, 7],
        [1.251, 0.559, black, 7],
        [1.271, 0.463, iron, 7],
        [0.451, 0.448, black, 7],
        [0.451, 0, black, 7],
      ],
      f.detail ? 14 : 7,
    )
    if (f.mid) {
      f.box(j * 7.066, 17.177, -24.327, 0.52, 1.119, 6.78, 0x173844, 55)
      for (let k = 0; k <= 5; k++)
        f.box(j * 7.33, 17.121, -27.654 + k * 1.291, 0.131, 1.33, 0.134, chalk, 50)
      for (let k = 0; k < 3; k++) {
        const y = 8.219 + k * 2.913
        const old = f.pivot(j * 5.419, y, -26.619, j * PI * 0.5)
        for (let i = -3; i <= 3; i++) {
          roundel(f, i * 1.459, 0, 0.047, 0.391, iron, 7, 10)
          roundel(f, i * 1.459, 0, 0.083, 0.283, 0x25465c, 10, 10)
        }
        f.box(0, 0.962, 0.343, 11.912, 0.189, 0.991, slate, 7)
        if (f.detail) handrail(f, 0.834, 11.584, 1.031, 0.957, 9, chalk)
        f.origin(...old)
      }
      const g = f.pivot(5.444 * j, 12.38, -25.032, j * PI * 0.5)
      lifering(f, 0, 0, 0.262, 0.582)
      f.origin(...g)
      f.beam([0, 26.376, -25.791], [4.644 * j, 18.967, -25.761], 0.047, iron, 1)
      f.box(3.67 * j, 22.512, -26.441, 0.094, 6.937, 0.114, creamWhite, 50)
      f.box(4.346 * j, 20.187, -27.261, 0.497, 2.931, 0.494, pale, 50)
      f.dome(4.346 * j, 21.581, -27.261, 0.788, 1.231, 0xe7e3d8, 50, 12, 6)
      halo(f, j * 7.024, 18.85, -23.384, 0.196, j < 0 ? 0x52d8af : 0xe04a36)
    }
  }
  f.box(0, 17.127, -20.984, 13.976, 1.185, 0.11, 0x1e4052, 55)
  if (!f.mid) return
  f.box(0, 17.109, -27.895, 14.182, 1.213, 0.089, 0x1e4052, 55)
  for (let i = -5; i <= 5; i++) {
    for (let z of [-20.852, -27.936]) f.box(i * 1.306, 17.127, z, 0.137, 1.321, 0.121, chalk, 50)
  }
  for (let j = 0; j < 3; j++)
    for (let k = -2; k <= 2; k++) {
      f.box(k * 1.839, 8.095 + j * 2.864, -20.911, 1.34, 1.016, 0.141, navy, 10)
    }
  ensign(f, 0.012, 26.814, -25.883, 2.056, 1.129)
  if (f.detail) {
    ladder(f, -4.917, 6.849, -20.649, 9.181, 0.533)
    ladder(f, 1.17, 18.907, -23.568, 3.569, 0.546)
    handrail(f, -20.612, 14.769, 18.779, 0.98, 13)
    for (let y of [9.267, 12.131, 15.067]) {
      f.box(0, y, -20.716, 11.497, 0.188, 0.654, chalk, 50)
      handrail(f, -20.396, 10.979, y, 0.951, 11)
    }
    for (let i = 0; i < 9; i++) f.box((i - 4) * 0.422, 24.828, -25.745, 0.086, 0.136, 1.241, chrome, 1)
  }
}
function hullType(f, m, s) {
  const side = (i, h) => {
    const t = (i / 10 - 0.5) * (-0.443 * s)
    const p = rail(m, s, t)
    // Match paint height to the changing sheer along the topside.
    return [p[0] * (0.98 + 0.126 * (h - 0.59)), p[1] * h, p[2] * 0.994]
  }
  for (let i = 0; i < 10; i++) {
    printQuad(
      f,
      32,
      side(i, 0.552),
      side(i + 1, 0.552),
      side(i + 1, 0.833),
      side(i, 0.833),
      creamWhite,
      57,
      i / 10,
      (i + 1) / 10,
    )
  }
}
function shipment(f, id) {
  for (let j = -1; j <= 1; j++) {
    for (let i = -2; i <= 2; i++) {
      const z = 5.651 + j * 12.776,
        x = i * 2.573
      const height = 1 + ((i * 13 + j * 7 + id * 3 + 308) % 3)
      if ((i === 2 && j === 1) || (i === -2 && j === 1) || (id === 1 && i === 1 && j === -1)) continue
      if (!f.mid) {
        const c = liveries[(i * 31 + j * 17 + id + 319) % 10]
        f.box(x, 7.036 + height * 1.295, z, 2.462, height * 2.591, 12.193, c, 50)
      } else
        for (let k = 0; k < height; k++) {
          const code = i * 37 + j * 19 + k * 7 + id * 11 + 312
          const old = f.pivot(x, 7.036 + k * 2.591, z, PI * 0.5)
          const c = liveries[code % liveries.length]
          // Internal contacts are unlettered and simplified.
          if (k === height - 1 || abs(i) === 2) freight(f, true, c, 36 + ((code >> 1) % 4))
          else f.box(0, 1.295, 0, 12.187, 2.583, 2.421, c, 50)
          f.origin(...old)
        }
    }
  }
}
export function coaster(f, m, id) {
  dryDock(f, m)
  tower(f)
  f.box(0, 6.733, 5.893, 13.097, 0.549, 40.541, slate, 7)
  f.box(0, 7.177, 31.486, 9.237, 0.662, 9.866, slate, 7)
  shipment(f, id)
  f.box(0, 14.111, 31.628, 0.318, 13.289, 0.337, pale, 50)
  f.box(0, 17.639, 31.624, 4.989, 0.196, 0.216, slate, 7)
  if (!f.mid) return
  for (const s of [-1, 1]) {
    banister(f, m, s, -0.962, 0.973, f.detail ? 56 : 23, 1.183, false)
    f.beam([s * 2.773, 7.334, 26.838], [0, 19.444, 31.632], 0.057, slate, 1)
    f.beam([s * 2.213, 7.66, 35.692], [0, 19.444, 31.632], 0.067, slate, 1)
    hullType(f, m, s)
    if (f.detail) {
      const flank = f.pivot(4.672 * s, 8.011, -35.352, s * PI * 0.5)
      for (let k = 0; k < 4; k++) f.box((k - 1.5) * 0.889, 0, 0.121, 0.66, 1.092, 0.144, slate, 7)
      f.origin(...flank)
      for (let t of [-0.923, -0.48, -0.382, 0.44, 0.56, 0.867])
        capstan(f, ...rail(m, s, t, 0.871, -0.133), 0.473)
      for (let i = 0; i < 12; i++) {
        const p = rail(m, s, i * 0.065 - 0.681, 1.016, -0.366)
        f.box(...p, 0.166, 0.191, 0.712, 0x865948, 7)
      }
      const p = f.pivot(s * 2.156, 8.131, 32.295, PI * 0.5)
      for (let k of [-1, 1]) {
        roundel(f, 0, 0, k * 0.698, 0.897, oxide, 7, 15)
        roundel(f, 0, 0, k * 0.749, 0.678, slate, 7, 15)
        roundel(f, 0, 0, k * 0.812, 0.198, chrome, 1, 12)
      }
      f.box(0, 0, 0, 1.167, 1.27, 1.424, iron, 7)
      f.origin(...p)
    }
  }
  const old = f.pivot(0, 0, -43.608, PI)
  panel(f, id === 1 ? 33 : 34, 0, 4.681, 0, 6.641, 1.454, creamWhite, 57)
  f.origin(...old)
  halo(f, 0, 20.672, 31.604, 0.363)
  if (f.detail) {
    f.box(0, 7.638, 31.227, 5.184, 0.252, 4.74, 0x774934, 7)
    f.beam([0, 20.321, 31.652], [0, 8.323, 41.827], 0.036, rope, 2)
    f.beam([0, 8.323, 41.827], [0, 7.783, 41.827], 0.137, chrome, 1)
  }
}
