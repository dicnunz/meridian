import {
  M,
  L,
  PI,
  tau,
  either,
  bevel,
  pivot,
  bead,
  soft,
  turned,
  disc,
  circle,
  pipe,
  patch,
  oval,
  jewel,
  front,
  horizontal,
  tint,
  pull,
  panel,
  lip,
  turnedLeg,
  roundPath,
  sin,
  cos,
  abs,
  min,
  max,
  sqrt,
  hash,
  ink,
  steel,
  iron,
  brass,
  gold,
  jet,
  walnut,
  oak,
  chestnut,
  white,
  slate,
  ivory,
  bronze,
  copper,
  ebony,
  cloud,
  teal,
  sage,
  ash,
  cream,
  rose,
} from './craft.js'
import { housePlan } from './census.js'
import { dresser, stair } from './plan.js'
import { print, page } from '../stores/press.js'
import { seatPad } from './wool.js'
export const printSpace = [
  [-5.75, 4.281, -3.738, PI * 0.5, 3.962, 2.411],
  [-1.921, 5.449, -11.353, 0, 2.589, 1.283],
  [3.083, 1.979, -11.295, 0, 2.001, 1.308],
]
function wallArt(B) {
  for (let i = 0; i < printSpace.length; i++) {
    const [x, y, z, a, w, h] = printSpace[i]
    pivot(B, x, y, z, a, () => {
      B.box(0, 0, 0, w, h, 0.052, walnut, L.grain)
      B.box(0, 0, 0.023, w - 0.066, h - 0.066, 0.017, ivory, L.paper)
      for (let f of either) {
        B.box(f * (w * 0.5 - 0.031), 0, 0.03, 0.062, h, 0.061, chestnut, L.oak)
        B.box(0, f * (h * 0.5 - 0.031), 0.03, w - 0.124, 0.062, 0.061, chestnut, L.oak)
        B.box(f * (w * 0.5 - 0.052), 0, 0.063, 0.009, h - 0.082, 0.007, gold, M.brass)
        B.box(0, f * (h * 0.5 - 0.052), 0.063, w - 0.1, 0.009, 0.007, gold, M.brass)
      }
      // Depth of the mount and fine inner lead.
      B.box(0, 0, 0.032, w * 0.881, h * 0.821, 0.003, 0x69583f, L.grain)
      front(
        B,
        0,
        0,
        0.034,
        w * 0.867,
        h * 0.798,
        (i + 1) << 16,
        L.portrait,
        1 / (w * 0.867),
        1 / (h * 0.798),
      )
      for (let side of either) {
        let u = side * w * 0.21,
          v = h * 0.5 + 0.091
        pipe(
          B,
          [
            [u, v, 0],
            [u, v, 0.146],
            [u, v - 0.046, 0.184],
            [u, v - 0.104, 0.202],
          ],
          0.015,
          brass,
          M.brass,
          9,
        )
      }
      bead(B, [-w * 0.29, h * 0.5, 0.202], [w * 0.29, h * 0.5, 0.202], 0.036, bronze, M.brass, 13)
      B.box(0, h * 0.5 - 0.036, 0.205, w * 0.536, 0.021, 0.031, white, L.light)
    })
  }
}
export const cabinetSlot = (i) => {
  const { x, z, w, y, rise } = dresser
  const col = i % 8,
    row = 2 - Math.floor(i / 8)
  const pitch = (w - 0.138) / 8
  return { x: x + 0.303, z: z - (col - 3.5) * pitch, y: y + rise * row, pitch, row, col }
}

function vitrine(B) {
  const { x, z, w, d, y, rise } = dresser
  const height = y + 3 * rise
  pivot(B, x, 0, z, PI * 0.5, () => {
    B.box(0, 0.086, d * 0.5, w - 0.219, 0.161, d - 0.154, ebony, L.grain)
    B.box(0, 0.362, d * 0.5, w - 0.126, 0.516, d - 0.061, walnut, L.grain)
    for (let j = 0; j < 8; j++) {
      const q = cabinetSlot(j),
        u = z - q.z
      panel(B, u, 0.389, d - 0.016, q.pitch - 0.008, 0.47, chestnut, L.oak, 0.037)
      pull(B, u, 0.512, d, 0.143)
      for (let k = 0; k < 3; k++) {
        const h = y + k * rise
        B.box(
          u,
          h + 0.239,
          0.053,
          q.pitch - 0.016,
          rise - 0.062,
          0.012,
          tint(0x976443, 0.886 + 0.143 * hash(j, k)),
          L.oak,
        )
        B.box(u, h - 0.028, d - 0.004, 0.068, 0.027, 0.008, brass, M.brass)
        front(
          B,
          u,
          h - 0.026,
          d + 0.001,
          0.051,
          0.021,
          ((2 - k) * 8 + j + 1) << 16,
          L.level,
          0.999 / 0.051,
          1 / 0.021,
        )
      }
    }
    B.box(0, (height + y) * 0.5, 0.029, w - 0.081, 3 * rise + 0.083, 0.031, ebony, L.oak)
    const pitch = (w - 0.138) / 8
    for (let j = 0; j <= 8; j++) {
      const u = (j - 4) * pitch
      B.box(u, (height + y) * 0.5, d * 0.5, 0.031, 3 * rise, d - 0.032, walnut, L.oak)
      B.box(u, (height + y) * 0.5, d - 0.025, 0.011, 3 * rise, 0.021, brass, M.brass)
    }
    for (let i = 0; i <= 3; i++) {
      const h = y + i * rise
      B.box(0, h - 0.026, d * 0.5, w - 0.113, 0.052, d, chestnut, L.oak)
      B.box(0, h - 0.004, d - 0.001, w - 0.112, 0.011, 0.007, brass, M.brass)
      if (i > 0) B.box(0, h - 0.057, d - 0.122, w - 0.137, 0.014, 0.018, white, L.light)
    }
    for (let s of either) {
      B.box(s * (w * 0.5 - 0.051), height * 0.5, d * 0.5, 0.079, height, d, walnut, L.grain)
      B.box(s * (w * 0.5 - 0.047), height * 0.5, d, 0.021, height, 0.024, brass, M.brass)
    }
    soft(B, 0, height + 0.028, d * 0.5, w + 0.047, 0.061, d + 0.063, 0.023, walnut, L.oak)
    soft(B, 0, height + 0.082, d * 0.5, w + 0.128, 0.061, d + 0.134, 0.018, ebony, L.oak)
    B.box(0, height + 0.077, d + 0.068, w + 0.128, 0.016, 0.013, gold, M.brass)
  })
}

function stereo(B) {
  // Aluminium receiver, backlit scale, detented selector and speakers.
  B.box(0, 0.451, 0.328, 2.957, 0.721, 0.653, walnut, L.oak)
  for (let f of either) for (let s of either) turnedLeg(B, 1.297 * f, 0.0, 0.347 + s * 0.207, 0.043, 0.143)
  B.box(0, 0.499, 0.652, 2.857, 0.504, 0.029, ebony, L.grain)
  for (let s of either) {
    panel(B, s * 1.072, 0.446, 0.701, 0.701, 0.64, chestnut, L.oak, 0.027)
    pull(B, s * 1.072, 0.669, 0.713, 0.263)
    // Fabric-front monitor with two spun drivers recessed in the baffle.
    pivot(B, 1.085 * s, 0.843, 0.337, -0.091 * s, () => {
      soft(B, 0, 0.321, 0, 0.401, 0.629, 0.362, 0.009, ebony, L.grain)
      soft(B, 0, 0.321, 0.183, 0.389, 0.612, 0.023, 0.009, jet, L.sound)
      for (let [r, y] of [
        [0.126, 0.237],
        [0.061, 0.482],
      ]) {
        for (let [q, v, c, m] of [
          [1, 0.201, iron, L.knurl],
          [0.936, 0.209, jet, L.iron],
          [0.819, 0.216, ink, L.sound],
          [0.361, 0.227, slate, L.lacquer],
        ]) {
          disc(B, 0, y, v, r * q, c, m, 27)
          circle(B, 0, y, v, r * q, r * 0.047, r * 0.097, c, m, 24)
        }
        oval(B, 0, y, 0.222, r * 0.359, r * 0.359, 0.025, 0x3f4441, L.sound, 12, 7)
      }
      front(B, 0, 0.054, 0.196, 0.117, 0.024, gold, L.plate)
    })
  }
  soft(B, 0, 0.808, 0.32, 3.038, 0.071, 0.701, 0.023, walnut, L.grain)
  for (let n = 0; n < 2; n++) {
    const y = 0.374 + n * 0.251
    B.box(0, y, 0.664, 1.259, 0.207, 0.101, ink, L.iron)
    B.box(0, y, 0.726, 1.236, 0.193, 0.043, 0xccc4b3, L.brushed)
    B.box(-0.114, y, 0.748, 0.555, 0.117, 0.021, jet, L.gloss)
    front(B, -0.114, y, 0.759, 0.552, 0.114, cream, L.tuner, 1 / 0.552, 1 / 0.114)
    for (let x of [-0.526, 0.464]) {
      for (let [r, c, m, v] of [
        [0.074, ink, L.iron, 0.755],
        [0.066, 0xc6bda5, L.knurl, 0.776],
        [0.059, steel, M.steel, 0.793],
      ]) {
        disc(B, x, y, v, r, c, m, 22)
        circle(B, x, y, v, r, 0.004, 0.02, c, m, 20)
      }
      B.box(x + 0.012, y + 0.034, 0.795, 0.004, 0.023, 0.005, ink, L.iron)
    }
    for (let j = 0; j < 4; j++) {
      const u = 0.217 + 0.043 * j
      B.box(u, y - 0.031, 0.754, 0.031, 0.061, 0.023, ink, L.enamel)
      front(B, u, y + 0.034, 0.752, 0.015, 0.011, 0xffa349, L.soundLamp)
    }
  }
  // A belt-drive record deck. Only the record and tonearm move.
  soft(B, 0, 0.902, 0.363, 0.756, 0.074, 0.516, 0.019, ebony, L.grain)
  B.tube(-0.047, 0.938, 0.363, 0.204, 0.025, steel, L.knurl, 34)
  B.tube(-0.047, 0.961, 0.363, 0.201, 0.008, jet, M.rubber, 34)
  B.tube(-0.047, 0.968, 0.363, 0.194, 0.006, jet, L.disc, 38)
  B.tube(-0.047, 0.974, 0.363, 0.056, 0.001, rose, L.record, 32)
  B.tube(-0.047, 0.974, 0.363, 0.004, 0.016, steel, M.steel)
  B.tube(0.246, 0.939, 0.214, 0.048, 0.059, steel, L.nickel, 16)
  B.tube(0.246, 0.993, 0.214, 0.039, 0.022, ink, M.rubber, 14)
  pipe(
    B,
    [
      [0.296, 1.009, 0.168],
      [0.246, 1.009, 0.214],
      [0.164, 1.009, 0.373],
      [0.112, 1.009, 0.435],
      [0.097, 0.994, 0.442],
    ],
    0.006,
    steel,
    L.needle,
    11,
  )
  B.box(0.102, 0.993, 0.442, 0.028, 0.022, 0.021, 0xb75532, L.needle)
  for (let x of [-0.3, 0.31]) B.tube(x, 0.916, 0.556, 0.024, 0.039, steel, L.knurl, 14)
  B.box(-0.297, 0.949, 0.249, 0.019, 0.024, 0.059, gold, L.soundLamp)
}
export const hiFi = { x: 5.767, z: -9.573 }
function desk(B) {
  pivot(B, hiFi.x, 0, hiFi.z, -PI * 0.5, () => stereo(B))
  pivot(B, 3.038, 0, -10.927, 0, () => {
    for (let t of either) {
      B.box(t * 0.857, 0.037, 0, 0.441, 0.058, 0.732, ebony, L.grain)
      B.box(t * 0.857, 0.383, 0, 0.48, 0.668, 0.767, walnut, L.grain)
      for (let j = 0; j < 3; j++) {
        const y = 0.179 + j * 0.217
        panel(B, t * 0.857, y, 0.394, 0.456, 0.194, chestnut, L.oak, 0.021)
        pull(B, t * 0.857, y, 0.409, 0.175)
      }
    }
    soft(B, 0, 0.761, 0, 2.257, 0.089, 0.888, 0.027, walnut, L.grain)
    B.box(0, 0.772, 0.449, 2.241, 0.013, 0.014, brass, M.brass)
    soft(B, 0, 0.81, 0.087, 0.978, 0.008, 0.601, 0.003, teal, L.leather)
    for (let j of [-1, 1]) {
      const z = j * 0.16 + 0.787
      for (let s of either) turnedLeg(B, s * 0.19, 0.001, z, 0.035, 0.464)
    }
    seatPad(B, 0, 0.479, 0.84, 0.531, 0.101, 0.561, 0.036, 0x8b5433, L.leather)
    for (let f of either)
      bead(B, [f * 0.227, 0.119, 1.035], [f * 0.244, 1.131, 1.137], 0.023, walnut, L.oak)
    bevel(B, 0, 0.971, 1.111, 0.512, 0.359, 0.094, 0.039, walnut, L.canework, { tilt: 0.108 })
    for (let y of [0.833, 1.114]) bead(B, [-0.243, y, 1.126], [0.243, y, 1.126], 0.022, walnut, L.grain)
  })
}

function books(B) {
  pivot(B, 3.974, 0, -2.229, PI * 0.5 + PI, () => {
    // Local X now follows +Z. Set individual runs beneath the slope.
    for (let j = 0; j < 6; j++) {
      const u = -4.787 + 0.736 * j
      const n = 6 - j
      B.box(u, 0.181 * n + 0.161, 0.054, 0.729, 0.362 * n + 0.166, 0.149, ebony, L.grain)
      for (let i = 0; i <= n; i++) {
        const y = 0.084 + i * 0.362
        B.box(u, y, 0.115, 0.739, 0.035, 0.356, chestnut, L.grain)
        if (i === n) break
        if (hash(j, i) < 0.173) continue
        const count = 5 + Math.floor(5 * hash(i, j, 71))
        const stride = 0.61 / count
        for (let k = 0; k < count; k++) {
          const key = hash(j * 6 + i, 173, k)
          const h = 0.198 + 0.121 * hash(i * 8 + j, k + 7)
          const w = stride * (0.843 + 0.13 * key)
          const x = u - 0.311 + stride * (k + 0.5)
          const d = 0.14 + 0.057 * key
          const z = 0.316 - 0.023 * key
          B.box(x, y + 0.018 + h * 0.5, z - d * 0.5, w, h, d, ebony, L.leather)
          print(B, x, y + 0.018 + h * 0.5, z + 0.0004, w, h, Math.floor(key * 16), 1, 2)
        }
      }
      B.box(u - 0.351, 0.181 * n + 0.109, 0.126, 0.037, 0.362 * n + 0.139, 0.374, walnut, L.grain)
    }
  })
}
export function study(B) {
  wallArt(B)
  vitrine(B)
  books(B)
  desk(B)
}
