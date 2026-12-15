import {
  faceAt,
  endRect,
  sides,
  steel,
  alum,
  bulb,
  label,
  foil,
  ivory,
  obsidian,
  tyre,
  aluminium,
} from './bodyshop.js'
import { hash } from '../land.js'
const { sin, cos, PI } = Math
export const seatZ = (i) => 3.623 - 0.762 * i
export const seatX = 0.737
export const deck = 1.18
export const freeSeats = [
  [0, -1],
  [4, 1],
  [8, -1],
  [9, 1],
  [1, 1],
  [6, -1],
]
const seated = (i, s) => !freeSeats.some(([j, d]) => j === i && s === d)
const upholstery = 0x21383d
function seat(p, i, x, z) {
  const { B, inside } = p
  B.oval(x, 1.967, z, 0.314, 0.392, 0.093, upholstery, 58, inside ? 20 : 11, inside ? 11 : 6)
  B.oval(x, 2.258, z - 0.042, 0.221, 0.139, 0.083, 0x274142, 58, 11, 6)
  B.oval(x, 2.294, z - 0.028, 0.188, 0.097, 0.084, 0xded5bb, 58, 12, 6)
  B.bar(x, 1.584, z + 0.199, 0.527, 0.136, 0.437, 0x253f44)
  if (!inside) return
  const side = Math.sign(x)
  // Birch backs, oxblood piping and folding tables.
  B.oval(x, 1.626, z + 0.223, 0.299, 0.068, 0.249, 0x384748, 58, 17, 7)
  B.oval(x, 1.927, z - 0.076, 0.231, 0.302, 0.059, 0x735133, 58, 13, 7)
  B.bar(x, 1.933, z - 0.134, 0.363, 0.288, 0.021, 0xa1805c, 58)
  B.bar(x, 1.918, z - 0.147, 0.333, 0.242, 0.013, 0xb6987b, 58)
  B.bar(x, 2.069, z - 0.16, 0.086, 0.025, 0.032, 0x3e4141)
  B.bar(x, 1.766, z - 0.158, 0.339, 0.024, 0.017, 0x232a2c)
  B.bar(x, 1.427, z + 0.14, 0.087, 0.463, 0.233, 0x252a2d)
  B.bar(x, 1.21, z + 0.14, 0.325, 0.05, 0.187, 0x484a45, alum)
  for (let a of sides) {
    B.bar(x + a * 0.286, 1.672, z + 0.113, 0.045, 0.29, 0.084, 0x3e3630)
    B.bar(x + a * 0.286, 1.813, z + 0.19, 0.069, 0.054, 0.362, 0x1b2220)
    B.bar(x + a * 0.286, 1.829, z + 0.19, 0.056, 0.038, 0.317, 0x72432c)
    B.rod([x + a * 0.206, 1.728, z + 0.044], [x + a * 0.198, 2.163, z + 0.031], 0.007, 0xb47952)
    B.rod([x + a * 0.234, 1.833, z - 0.14], [x + a * 0.234, 1.643, z - 0.158], 0.009, 0x6f7074, alum)
  }
  B.bar(x, 1.661, z - 0.149, 0.387, 0.161, 0.03, 0x293334, 58)
  if (i % 3 === 0) endRect(B, x, 1.753, z - 0.165, 0.182, 0.112, ivory, label)
  B.bar(x - side * 0.229, 2.204, z - 0.126, 0.054, 0.073, 0.044, aluminium, alum)
}
function guest(p, i, s, x, z) {
  const { B, inside } = p
  const key = 17 + 2 * i + (s > 0 ? 0 : 1)
  const rand = (j) => hash(key, j, 719)
  const shades = [0xc4926c, 0xa86a4b, 0x72412c, 0xb67a51, 0xca8962, 0xbd8459, 0x945638]
  const skin = shades[(rand(1) * shades.length) | 0]
  const hair = [0x382822, 0x16120e, 0x654535, 0x261911, 0x805535, 0x211917][(rand(5) * 6) | 0]
  const cap = rand(9) > 0.886 ? 0x693c2d : null
  const book = rand(23) > 0.614
  const coat = [0x77422d, 0x343439, 0x39574f, 0x56555c, 0x193e64, 0x74403e, 0x9a7b4b, 0xd2c5ae][
    (rand(3) * 8) | 0
  ]
  const h = 2.309 + rand(2) * 0.094
  const tilt = book ? 0.472 : 0.11 * rand(6) - 0.043
  const az = book
    ? (rand(10) - 0.5) * 0.33
    : rand(11) < 0.571
      ? s * (0.666 + rand(7) * 0.62)
      : (rand(4) - 0.5) * 0.34
  const z0 = z + 0.197
  const f = book ? 0.081 : 0
  const left = x + 0.047 * (rand(16) - 0.5)
  faceAt(B, key, left, h, z0 + f, skin, hair, cap, rand(13) < 0.51, az, tilt)
  B.rod([left, h - 0.235, z0], [left, h - 0.074, z0 + f], 0.057, skin, 58, 9)
  const section = [
    [-0.671, 0.162, 0.114],
    [-0.481, 0.181, 0.121],
    [-0.342, 0.208, 0.137],
    [-0.226, 0.221, 0.112],
    [-0.182, 0.146, 0.084],
    [-0.145, 0.069, 0.063],
  ]
  B.patch(
    inside ? 17 : 10,
    section.map((_, j) => j),
    (t, j) => {
      const [y, a, b] = section[j]
      return [left + a * sin(t * PI * 2), h + y, z0 - 0.031 + b * cos(t * PI * 2)]
    },
    coat,
    58,
    true,
  )
  B.rod([left, h - 0.174, z0 + 0.006], [left, h - 0.167, z0 + 0.009], 0.079, 0x2d322f, 58, 10)
  for (let d of sides) {
    const shoulder = [left + 0.164 * d, h - 0.267, z0 - 0.007]
    const elbow = [left + 0.217 * d, h - 0.507, z0 + 0.053]
    const glove = [
      left + (book ? 0.117 : 0.215) * d,
      h - (book ? 0.302 : 0.466),
      z0 + (book ? 0.322 : 0.243),
    ]
    B.rod(shoulder, elbow, 0.071, coat, 58, 8, 0.053)
    B.rod(elbow, glove, 0.062, coat, 58, 8, 0.041)
    B.oval(...shoulder, 0.069, 0.075, 0.068, coat, 58, 9, 5)
    B.oval(...glove, 0.047, 0.056, 0.062, skin, 58, 9, 5)
    const knee = [left + d * 0.106, 1.699, z0 + 0.306]
    B.rod([x + d * 0.089, 1.714, z0 - 0.018], knee, 0.089, 0x292f37, 58, 9, 0.072)
    if (inside) {
      B.oval(...knee, 0.073, 0.073, 0.076, 0x292f37, 58, 9, 4)
      B.rod(knee, [left + d * 0.119, 1.284, z0 + 0.24], 0.073, 0x292f37, 58, 9, 0.054)
      B.oval(left + d * 0.119, 1.237, z0 + 0.324, 0.064, 0.057, 0.143, 0x2a2523, 58, 9, 6)
    }
    if (book) {
      const a = z0 + 0.351,
        b = a - 0.059
      const y = h - 0.394
      B.quad(
        [left, y, a],
        [left + 0.143 * d, y, b],
        [left + 0.143 * d, y + 0.213, b + 0.057],
        [left, y + 0.213, a + 0.057],
        0x94552c,
        58,
      )
      B.quad(
        [left, y, a - 0.011],
        [left + 0.143 * d, y, b - 0.011],
        [left + 0.143 * d, y + 0.211, b + 0.046],
        [left, y + 0.211, a + 0.046],
        0xe6dfcb,
        58,
      )
    }
  }
}
// Fit the actual cabin used by the road-book journey with an aisle,
// personal reading lights and grille, bags, hand loops and a way out.
function interior(p) {
  const { B } = p
  B.bar(0, deck - 0.059, -0.023, 2.31, 0.115, 11.781, 0x544e46)
  B.bar(0, deck - 0.011, 0.006, 0.831, 0.029, 10.952, 0x252a2b)
  B.bar(0, 1.54, -5.668, 2.322, 0.84, 0.298, 0x202c2f)
  B.bar(0, 2.37, -5.724, 2.134, 0.947, 0.027, 0x5b3e30)
  B.bar(0, 3.001, -0.142, 2.129, 0.069, 11.381, 0xe0dccf)
  B.bar(0, 2.992, -0.3, 0.576, 0.056, 10.68, 0xbfc5c1)
  B.bar(0, 2.731, -5.708, 1.414, 0.209, 0.054, obsidian)
  B.bar(0, 2.508, -5.724, 2.094, 0.026, 0.064, aluminium, alum)
  B.bar(0, 2.771, 4.489, 1.272, 0.293, 0.154, 0x232932)
  endRect(B, 0, 2.77, 4.403, 1.191, 0.211, ivory, label + 1)
  B.bar(0, 2.955, 4.473, 0.064, 0.131, 0.112, 0x393f42)
  for (let s of sides) {
    B.bar(0.404 * s, deck + 0.005, -0.088, 0.028, 0.012, 10.717, aluminium, alum)
    B.bar(1.103 * s, 1.478, -0.644, 0.132, 0.608, 9.887, 0x604636)
    B.bar(1.091 * s, 1.804, -0.644, 0.132, 0.103, 9.887, 0x967149)
    B.bar(1.081 * s, 1.865, -0.644, 0.145, 0.022, 9.887, 0xc6b7a3)
    B.bar(0.786 * s, 2.73, -0.598, 0.622, 0.074, 9.724, 0xe2decc)
    B.bar(0.499 * s, 2.774, -0.598, 0.058, 0.101, 9.712, 0x754e32)
    B.rod([0.446 * s, 2.824, 4.273], [0.446 * s, 2.824, -5.469], 0.024, 0xcabfa5, steel, 9)
    B.rod([0.643 * s, 1.177, 4.334], [0.643 * s, 1.952, 4.334], 0.026, aluminium, steel, 9)
    B.rod([0.619 * s, 1.953, 4.335], [1.117 * s, 1.953, 4.335], 0.027, aluminium, steel, 9)
    B.bar(0.877 * s, 1.608, 4.371, 0.461, 0.572, 0.081, 0x4f3427)
    for (let j = 0; j <= 10; j++) {
      let z = seatZ(j)
      B.bar(0.704 * s, 2.686, z, 0.324, 0.021, 0.156, 0x6c706b, alum)
      B.oval(0.672 * s, 2.667, z, 0.056, 0.019, 0.056, ivory, j % 5 ? foil : bulb)
      B.oval(0.812 * s, 2.678, z, 0.032, 0.009, 0.032, 0x1a252a)
      if (hash(j, s, 81) > 0.318) {
        let paint = [0x3c3730, 0x713e2b, 0x344f54, 0x202b3d, 0x354339][(j + (s > 0 ? 2 : 0)) % 5]
        B.bar(0.819 * s, 2.874, z, 0.382, 0.201, 0.621, paint)
        B.bar(0.601 * s, 2.855, z, 0.056, 0.074, 0.141, tyre)
        for (let d of [-0.171, 0.171]) B.bar(0.618 * s, 2.892, z + d, 0.032, 0.183, 0.044, 0x191c1e)
      }
      B.bar(0.332 * s, 2.955, z, 0.102, 0.036, 0.33, 0xe6d5b0, bulb)
      for (let j = 0; j < 6; j++) B.bar(0.196 * s, 2.957, z + j * 0.033, 0.083, 0.021, 0.014, 0x4a5352)
    }
  }
  for (let z of [4, 1.34, -1.9, -4.351]) {
    B.bar(0, 2.938, z, 0.392, 0.046, 0.139, 0xc2c1b0)
    B.bar(0, 2.916, z, 0.318, 0.025, 0.094, 0xf0e1b8, bulb)
  }
  // Console in the front well.
  B.bar(0.494, 1.717, 5.532, 1.083, 0.284, 0.383, 0x202429)
  B.bar(0.72, 1.839, 5.426, 0.62, 0.255, 0.163, 0x2d3336)
  B.bar(0.72, 1.834, 5.338, 0.517, 0.202, 0.014, 0x111c20)
  for (let s of sides) {
    B.oval(0.712 + s * 0.141, 1.834, 5.321, 0.081, 0.081, 0.012, 0x3c6671)
    B.rod([0.712 + s * 0.141, 1.834, 5.306], [0.756 + s * 0.141, 1.887, 5.304], 0.006, 0xfbaf69, bulb)
  }
}
export function saloon(p) {
  for (let i = 0; i < 11; i++)
    for (let s of sides) {
      const x = seatX * s,
        z = seatZ(i)
      seat(p, i, x, z)
      if (seated(i, s)) guest(p, i, s, x, z)
    }
  if (p.inside) interior(p)
}
