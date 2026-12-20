import { tau } from './bearings.js'
import { ink as C, finish as M, inc } from './iron.js'
import { curl } from './carving.js'
const { PI, cos, sin } = Math
const cream = C.cream,
  eye = 0x271819,
  stitch = 0x624138
// A row of county-fair toys with soft joints, glass eyes and a rosette.
// The rabbit's left ear folds over at the seam. The little terrier has
// mismatched velvet ears and an embroidered stripe down its forehead.
export const keepsakes = [
  { title: 'Honey bear', ink: 0xb57437, ribbon: 0x8a2434 },
  { title: 'Meadow hare', ink: 0xffecd0, ribbon: 0x216e72 },
  { title: 'Patch', ink: 0xe0ac64, ribbon: 0xb02329 },
  { title: 'Bluebird', ink: 0x2e7190, ribbon: 0xe97a32 },
]
export function plush(F, id) {
  const high = F.joinery,
    mid = F.relief
  const { ink: c, ribbon: red } = keepsakes[id]
  const soft = M.velvet
  const fur = M.velvetTint
  const bear = id === 0,
    rabbit = id === 1,
    dog = id === 2,
    bird = id === 3
  const snout = rabbit ? 0xf6dcb4 : cream
  const round = (x, y, z, w, h, d, col = c, m = fur, rot = 0, detail = 1) => {
    const n = high ? Math.round(detail * 14) : mid ? 8 : 5
    F.ellipsoid([x, y, z], w, h, d, col, m, n, high ? 9 : mid ? 5 : 3, -PI * 0.5, PI * 0.5, rot)
  }
  const base = 0.293
  round(0, base, -0.026, 0.194, 0.263, 0.172, C.white, fur, 0, 1.23)
  if (mid) round(0, 0.271, 0.087, 0.142, 0.171, 0.078, snout, soft)
  round(0, 0.596, -0.009, 0.215, 0.199, 0.185, C.white, fur, 0, 1.36)
  for (let s of [-1, 1]) {
    if (!bird) round(0.166 * s, 0.366, 0.041, 0.088, 0.169, 0.099, C.white, fur, 0.453 * s)
    else round(s * 0.185, 0.281, 0.014, 0.074, 0.147, 0.139, 0x1a4b61, soft, -0.211 * s)
    if (bear) {
      round(0.155 * s, 0.736, -0.025, 0.092, 0.094, 0.056, C.white, fur)
      if (mid) round(0.156 * s, 0.74, 0.014, 0.058, 0.058, 0.023, 0x723b23, soft)
    }
    if (rabbit) {
      const bent = s === 1
      const x = bent ? 0.177 : -0.144,
        y = bent ? 0.836 : 0.906,
        d = bent ? 0.169 : 0.209
      const a = bent ? -0.826 : 0.212
      round(x, y, -0.017, 0.081, d, 0.061, C.white, fur, a)
      if (mid) round(x, y, 0.036, 0.042, d * 0.746, 0.021, 0xe19887, soft, a)
    }
    if (dog) {
      const e = s === 1 ? 0x4a2a21 : 0x693324
      round(0.195 * s, 0.572, -0.028, 0.081, 0.207, 0.113, e, soft, s * 0.314)
      if (mid && s === 1) round(0.079, 0.632, 0.151, 0.069, 0.073, 0.018, e, soft, -0.471)
    }
    if (bird) {
      round(0.087 * s, 0.111, 0.094, 0.086, 0.055, 0.128, 0xe3882e, soft)
      if (mid) round(0.061 * s, 0.78, -0.041, 0.048, 0.089, 0.039, C.white, fur, s * 0.72)
    } else {
      round(0.119 * s, 0.117, 0.079, 0.114, 0.108, 0.168, C.white, fur, -s * 0.278)
      if (mid) round(0.119 * s, 0.109, 0.23, 0.083, 0.068, 0.029, snout, soft)
      if (high)
        for (let j = -1; j <= 1; j++) {
          round(
            0.119 * s + 0.031 * j,
            0.133 - 0.008 * j * j,
            0.258,
            0.013,
            0.016,
            0.006,
            stitch,
            soft,
            0,
            0.5,
          )
        }
    }
    if (!mid) continue
    const u = 0.083 * s
    round(u, 0.641, 0.169, 0.024, 0.029, 0.019, eye, 0)
    if (high) round(u - 0.005, 0.652, 0.185, 0.007, 0.008, 0.006, C.white, M.lit, 0, 0.58)
  }
  if (!mid) return
  if (bird) {
    F.rod([0, 0.556, 0.142], [0, 0.549, 0.304], 0.069, 0xfca728, 0, 10, true, 0.016)
    if (high) F.box(0, 0.541, 0.251, 0.057, 0.006, 0.084, stitch)
  } else {
    round(0, 0.543, 0.161, 0.107, 0.078, 0.067, snout, soft)
    round(0, 0.579, 0.222, 0.038, 0.026, 0.022, rabbit ? 0xb06a65 : eye, M.leather)
    if (high) {
      F.rod([0, 0.576, 0.238], [0, 0.538, 0.231], 0.003, stitch, soft, 6, false)
      for (let s of [-1, 1])
        curl(
          F,
          [
            [0, 0.541, 0.228],
            [s * 0.012, 0.526, 0.23],
            [s * 0.033, 0.525, 0.226],
            [s * 0.048, 0.541, 0.221],
          ],
          0.004,
          stitch,
          soft,
          5,
          2,
          0.741,
        )
    }
  }
  F.spin(
    [0, 0.438, 0.006],
    [
      [0, 0.166],
      [0.069, 0.169],
      [0.076, 0.157],
    ],
    red,
    soft,
    high ? 22 : 10,
  )
  for (let s of [-1, 1]) {
    const x = 0.064 * s
    round(x, 0.435, 0.183, 0.064, 0.032, 0.046, red, soft, s * 0.173)
    if (high) {
      round(x * 1.198, 0.423, 0.218, 0.048, 0.019, 0.024, C.claret, soft, -s * 0.111)
      round(x * 0.757, 0.384, 0.182, 0.022, 0.082, 0.023, red, soft, s * 0.479)
    }
  }
  round(0, 0.431, 0.204, 0.038, 0.032, 0.037, red, soft)
  if (high) {
    for (let j = 0; j < 26; j++) {
      const u = j * 0.117 + 0.11
      F.rod(
        [0.141 * cos(u), 0.271 + 0.166 * sin(u), 0.119],
        [0.141 * cos(u + 0.059), 0.271 + 0.166 * sin(u + 0.059), 0.119],
        0.0026,
        stitch,
        soft,
        5,
        false,
      )
    }
  }
}
// A folded satin ribbon, with a paper medallion and a brass foil seal.
export function ribbon(F, q, r, col) {
  const n = F.joinery ? 28 : 12
  const m = M.velvet
  for (let v of [-1, 1]) {
    const u = 0.19 * r * v
    const a = inc(q, u, 0, 0)
    const b = inc(a, 1.08 * u, -2.16 * r, 0)
    const j = 0.341 * r * v
    F.quad(a, inc(a, j * 1.497), inc(b, j * 1.12), inc(b, 0.32 * j, 0.393 * r), col, m, 0.62 * r, r * 1.836)
    F.quad(a, inc(b, j * 0.32, 0.393 * r), inc(b, -0.49 * j), inc(a, -0.59 * j), col, m, 0.37 * r, r * 2.18)
  }
  const at = (a, d, z) => inc(q, r * d * sin(a), -r * d * cos(a), r * z)
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      c = (tau * (i + 1)) / n,
      b = 0.5 * (a + c)
    F.quad(at(a, 1, 0.07), at(b, 0.94, 0.32), at(b, 0.46, 0.28), at(a, 0.47, 0.26), col, m)
    F.quad(at(b, 0.94, 0.32), at(c, 1, 0.07), at(c, 0.47, 0.26), at(b, 0.46, 0.28), col, m, 1, 1, 0.761)
  }
  F.ring(inc(q, 0, 0, 0.3 * r), 0, 0.558 * r, cream, 0, n)
  F.ring(inc(q, 0, 0, 0.32 * r), 0.294 * r, 0.512 * r, C.gold, M.brass, n)
  F.ring(inc(q, 0, 0, 0.334 * r), 0, 0.257 * r, col, m, n)
}
