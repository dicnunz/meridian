// The lower watch-house. Alternating courses of lead white and
// vermilion limewash are visible beyond the trestles. The reveals
// of the lower windows sit between, never across, the flights.
import { beacon, tau } from './book.js'
import { wall, windowHeight, gallery, polar } from './spiral.js'
import { pose } from './lots.js'
import { chalk, pale, iron, stone, gilt, slate, cream, amber, oiled } from './joiner.js'
import { roundel } from './towers.js'
import { panel } from './placards.js'
const { PI, sin, cos } = Math
export const ochre = 0xf1b455,
  oxblood = 0x97251b,
  green = 0x1d5250,
  light = 0xffedc6,
  ruby = 0xcd382e
const colour = (j) => (j % 2 ? ruby : 0xfaedd0)
function salt(f) {
  const levels = [
    [0, 4.565],
    [0.181, 4.58, slate, 17],
    [0.516, 4.58, stone, 17],
    [0.65, wall(0.65), pale, 17],
  ]
  const steps = f.detail ? 8 : 2
  for (let i = 0; i < 8; i++) {
    let y = (i * gallery) / 8
    for (let j = 1; j <= steps; j++) {
      const h = y + (gallery / 8) * (j / steps)
      if (h <= 0.652) continue
      levels.push([h, wall(h), colour(i), 77])
    }
    if (f.mid) {
      const u = y + 6
      levels.push(
        [u + 0.045, wall(u) + 0.032, oxblood, 1],
        [u + 0.125, wall(u) + 0.032, colour(i), 50],
        [u + 0.152, wall(u), chalk, 17],
      )
    }
  }
  f.turned(0, -0.005, 0, levels, f.detail ? 112 : f.mid ? 80 : 36)
  f.turned(
    0,
    -0.061,
    0,
    [
      [0, 4.74],
      [0.195, 4.74, iron, 1],
      [0.255, 4.69, stone, 17],
      [0.398, 4.69, stone, 17],
      [0.44, 4.58, pale, 17],
    ],
    f.mid ? 64 : 24,
  )
}
function reveal(f, panes = false, n = 32) {
  const x = 0,
    y = 1.354
  f.wall(0, 0, 0.027, 0.962, y + 0.003, 0x143b46, 55)
  for (let i = 0; i < n / 2; i++) {
    const pt = (t) => [0.486 * cos((t * 2 * PI) / n), y + 0.486 * sin((t * 2 * PI) / n), 0.027]
    f.quad(pt(i), pt(i + 1), [0, y, 0.027], [0, y, 0.027], 0x163f47, 55)
  }
  f.arc(0, y, 0, 0.443, 0.443, 0.089, 0.086, green, 50, n / 2)
  f.arc(0, y, -0.09, 0.532, 0.532, 0.214, 0.19, pale, 17, n / 2)
  for (let j of [-1, 1]) {
    f.box(j * 0.482, y * 0.5, 0.043, 0.089, y, 0.087, green, 50)
    f.box(j * 0.639, y * 0.5, 0.0, 0.214, y, 0.208, pale, 17)
  }
  f.box(0, 0, 0.016, 1.48, 0.132, 0.268, stone, 17)
  if (!f.detail) return
  f.box(0, -0.101, 0.004, 1.59, 0.124, 0.225, slate, 7)
  f.box(0, y, 0.089, 0.888, 0.071, 0.077, green, 1)
  f.box(0, y * 0.5, 0.054, 0.053, y, 0.077, green, 1)
  for (let i = 1; i < 3; i++) f.box(0, (y * i) / 3, 0.061, 0.889, 0.052, 0.07, gilt, 1)
  for (let i = 1; i < 6; i++) {
    const a = (PI * i) / 6
    f.beam([0, y, 0.061], [0.48 * cos(a), y + 0.48 * sin(a), 0.061], 0.039, gilt, 1)
  }
  f.arc(0, y, 0.091, 0.119, 0.119, 0.033, 0.031, gilt, 1, 16)
  for (let i = 0; i < 9; i++) {
    const a = (PI * (i + 0.029)) / 9,
      b = (PI * (i + 0.971)) / 9
    f.arc(
      0,
      y,
      0.084,
      0.527,
      0.527,
      i === 4 ? 0.297 : 0.224,
      i === 4 ? 0.097 : 0.061,
      i === 4 ? stone : pale,
      17,
      3,
      a,
      b,
    )
  }
  for (let s of [-1, 1]) {
    f.box(s * 0.635, y - 0.016, 0.028, 0.29, 0.121, 0.321, stone, 17)
    for (let j = 0; j < 4; j++) {
      f.box(
        s * 0.635,
        (j + 0.5) * (y - 0.083) * 0.25,
        0.092,
        0.212,
        (y - 0.083) * 0.25 - 0.014,
        0.078,
        pale,
        17,
      )
    }
    if (!panes) continue
    // A shaded amber guard lamp on one side of each sash.
    if (s === 1) {
      f.box(0.687, 0.627, 0.214, 0.176, 0.353, 0.198, iron, 1)
      f.tube(0.687, 0.55, 0.374, 0.102, 0.29, cream, 3, 12)
      f.turned(
        0.687,
        0.484,
        0.374,
        [
          [0, 0.147],
          [0.046, 0.147, green, 1],
          [0.069, 0.128, gilt, 1],
          [0.072, 0, green, 1],
        ],
        12,
      )
      f.turned(
        0.687,
        0.842,
        0.374,
        [
          [0, 0.159],
          [0.037, 0.175, green, 1],
          [0.084, 0.129, gilt, 1],
          [0.15, 0.04, green, 1],
        ],
        12,
      )
      for (let j = 0; j < 6; j++) {
        const a = (j * tau) / 6
        f.box(0.687 + 0.121 * cos(a), 0.691, 0.374 + 0.121 * sin(a), 0.024, 0.321, 0.024, iron, 1)
      }
      f.light(0.687, 0.694, 0.381, 0.82, amber)
    }
  }
}
const windows = []
for (let j = 0; j < 8; j++)
  for (let i = 0; i < 4; i++) {
    const a = PI * 0.5 * i + 0.144 + (j % 2) * 0.591
    const y = 2.18 + 6 * j
    if ((!j && i === 3) || windowHeight(a, y + 0.894) < 3.219 || y >= 46) continue
    const [x, h, z] = polar(a, wall(y) + 0.041, y)
    windows.push(pose(beacon.x + x, h + beacon.foot, beacon.z + z, a))
  }
function door(f) {
  const w = 1.57
  f.wall(0, 0.095, 0.097, w, 2.63, oiled, 2)
  f.box(0, 0.103, 0.142, 2.521, 0.173, 0.843, stone, 17)
  f.box(0, 0.183, 0.296, 2.189, 0.122, 0.454, pale, 17)
  for (let s of [-1, 1]) {
    f.box(s * 0.833, 1.391, 0.127, 0.238, 2.783, 0.354, green, 50)
    f.box(s * 1.068, 1.415, 0.039, 0.23, 2.874, 0.427, pale, 17)
    f.box(s * 1.068, 2.672, 0.094, 0.44, 0.147, 0.52, stone, 17)
  }
  const y = 2.687
  roundel(f, 0, y, 0.079, 0.714, 0x305361, 10, 24)
  f.box(0, y, 0.151, 1.83, 0.078, 0.318, gilt, 1)
  f.arc(0, y, 0.083, 0.702, 0.702, 0.188, 0.236, green, 50, 24)
  f.arc(0, y, -0.191, 0.897, 0.897, 0.26, 0.419, pale, 17, 24)
  if (f.detail) {
    for (let s of [-1, 1]) {
      f.box(0.342 * s, 1.395, 0.124, 0.638, 2.406, 0.08, green, 50)
      for (let j = 0; j < 2; j++) {
        const h = 0.818 + 1.154 * j
        f.box(0.342 * s, h, 0.178, 0.518, 0.994, 0.039, iron, 50)
        f.box(0.342 * s, h, 0.203, 0.43, 0.926, 0.051, 0x28645a, 50)
        for (let k of [-1, 1]) {
          f.box(0.342 * s + k * 0.244, h, 0.216, 0.013, 0.998, 0.021, gilt, 1)
          f.box(0.342 * s, h + k * 0.491, 0.216, 0.488, 0.013, 0.021, gilt, 1)
        }
      }
      f.box(s * 0.144, 1.36, 0.273, 0.121, 0.39, 0.093, gilt, 1)
      f.beam([s * 0.144, 1.39, 0.346], [s * 0.447, 1.39, 0.346], 0.064, gilt, 1)
      f.box(s * 1.06, 0.454, 0.043, 0.335, 0.659, 0.497, stone, 17)
      for (let k = 0; k < 6; k++) f.box(s * 1.06, 0.91 + k * 0.293, 0.201, 0.219, 0.282, 0.148, pale, 17)
    }
    for (let i = 1; i <= 8; i++) {
      const a = (PI * i) / 9
      f.beam([0, y, 0.219], [0.742 * cos(a), y + 0.742 * sin(a), 0.219], 0.044, gilt, 1)
    }
    for (let i = 0; i < 11; i++) {
      f.arc(
        0,
        y,
        0.2,
        0.891,
        0.891,
        i === 5 ? 0.424 : 0.294,
        i === 5 ? 0.252 : 0.097,
        i === 5 ? gilt : chalk,
        i === 5 ? 1 : 17,
        4,
        (PI * (i + 0.031)) / 11,
        (PI * (i + 0.969)) / 11,
      )
    }
    f.arc(0, y, 0.123, 0.28, 0.28, 0.041, 0.12, gilt, 1, 18)
    for (let s of [-1, 1]) {
      f.box(s * 1.56, 2.133, -0.218, 0.273, 0.632, 0.294, green, 7)
      f.beam([s * 1.56, 2.189, -0.19], [s * 1.56, 2.557, 0.324], 0.079, gilt, 1)
      f.turned(
        s * 1.56,
        1.944,
        0.329,
        [
          [0, 0.08],
          [0.107, 0.197, green, 7],
          [0.164, 0.213, gilt, 1],
          [0.524, 0.246, light, 3],
          [0.567, 0.28, gilt, 1],
          [0.596, 0.298, green, 1],
          [0.724, 0.09, green, 1],
          [0.877, 0.026, gilt, 1],
        ],
        8,
      )
      for (let j = 0; j < 4; j++) {
        const a = (j + 0.5) * PI * 0.5
        f.beam(
          [s * 1.56 + 0.199 * cos(a), 2.081, 0.329 + 0.199 * sin(a)],
          [s * 1.56 + 0.247 * cos(a), 2.498, 0.329 + 0.247 * sin(a)],
          0.036,
          green,
          7,
        )
      }
      f.light(s * 1.56, 2.327, 0.559, 1.771, cream)
    }
  }
  // Counterweighted visitor board above the keeper's door.
  f.box(0, 4.467, -0.102, 3.172, 0.643, 0.379, green, 7)
  f.box(0, 4.467, 0.101, 3.12, 0.61, 0.056, gilt, 1)
  panel(f, 45, 0, 4.462, 0.143, 3.061, 0.558, 0xffffff, 58)
}
export function watchHouse(add) {
  const hill = [pose(beacon.x, beacon.foot, beacon.z)]
  add('lookout', salt, hill, [72, 383, 7277], [35, 267, 6190])
  add('dormer', (f) => reveal(f, true, f.detail ? 28 : 12), windows, [16, 85, 365], [0, 43, 194])
  const a = -1.016,
    r = wall(0) + 0.023
  add(
    'warden',
    door,
    [pose(beacon.x + sin(a) * r, beacon.foot, beacon.z + cos(a) * r, a)],
    [28, 87, 331],
    [11, 54, 196],
  )
}
