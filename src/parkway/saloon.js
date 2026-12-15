import {
  faceAt,
  sideRect,
  endRect,
  sides,
  steel,
  alum,
  bulb,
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
  [7, -1],
  [9, 1],
  [0, 1],
  [2, -1],
]
const seated = (i, s) => !freeSeats.some(([j, d]) => j === i && s === d)
const upholstery = 0x21383d
function seat(p, i, x, z) {
  const { B, inside } = p
  B.oval(x, 1.967, z, 0.314, 0.392, 0.093, upholstery, inside ? 73 : 58, inside ? 24 : 11, inside ? 14 : 6)
  B.oval(
    x,
    2.258,
    z - 0.042,
    0.221,
    0.139,
    0.083,
    0x274142,
    inside ? 73 : 58,
    inside ? 23 : 11,
    inside ? 12 : 6,
  )
  B.oval(
    x,
    2.294,
    z - 0.028,
    0.188,
    0.097,
    0.084,
    0xded5bb,
    inside ? 73 : 58,
    inside ? 24 : 12,
    inside ? 13 : 6,
  )
  B.bar(x, 1.584, z + 0.199, 0.527, 0.136, 0.437, 0x253f44)
  if (!inside) return
  const side = Math.sign(x)
  // Luggage tags live on the inner edge of the rack.
  const code = 80 + 2 * i + (side < 0 ? 1 : 0)
  sideRect(B, 0.468 * side, 2.775, z + 0.126, -0.119, 0.053, ivory, code)
  B.bar(x - 0.157 * side, 2.12, z - 0.084, 0.103, 0.045, 0.062, 0x1c2a2e, 73)
  endRect(B, x - 0.157 * side, 2.12, z - 0.118, z < 0 ? 0.094 : -0.094, 0.038, ivory, code)
  // An embroidered stripe at the top of the removable cover.
  for (let j = 0; j < 14; j++) {
    const line = (q) => {
      const u = ((q - 7) / 7) * 0.791
      return [x + u * 0.188, 2.263, z - 0.029 - 0.084 * Math.sqrt(1 - 0.032 ** 2 / 0.097 ** 2 - u * u)]
    }
    B.rod(line(j), line(j + 1), 0.00167, j === 7 ? 0xd2984d : 0x944c27, 73)
  }
  // Birch backs, oxblood piping and folding tables.
  B.oval(x, 1.626, z + 0.223, 0.299, 0.068, 0.249, 0x384748, 73, 21, 11)
  B.oval(x, 1.927, z - 0.076, 0.231, 0.302, 0.059, 0x735133, 74, 19, 9)
  B.bar(x, 1.933, z - 0.134, 0.363, 0.288, 0.021, 0xa1805c, 74)
  B.bar(x, 1.918, z - 0.147, 0.333, 0.242, 0.013, 0xb6987b, 74)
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
  if (i % 3 !== 1) {
    endRect(B, x, 1.755, z - 0.167, z < 0 ? 0.258 : -0.258, 0.152, ivory, 76)
    B.bar(x, 1.729, z - 0.16, 0.259, 0.203, 0.011, 0xc7bca4)
  }
  B.bar(x, 1.728, z - 0.177, 0.366, 0.047, 0.015, 0x1b2c31, 73)
  B.bar(x, 1.752, z - 0.178, 0.363, 0.003, 0.014, 0xbe7f43)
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
  endRect(B, 0, 2.77, 4.403, -1.191, 0.211, ivory, 72)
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
    B.bar(0.877 * s, 1.608, 4.371, 0.461, 0.572, 0.081, 0x4f3427, 74)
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
  interiorTrim(p)
  // Console in the front well.
  B.bar(0.494, 1.711, 5.679, 1.083, 0.261, 0.342, 0x202429)
  B.bar(-0.09, 1.494, 5.69, 0.93, 0.541, 0.303, 0x233238)
  B.bar(-0.213, 1.554, 5.516, 0.412, 0.309, 0.066, 0x51352c, 74)
  B.bar(-0.213, 1.672, 5.472, 0.093, 0.02, 0.022, 0xb9a184, alum)
  B.bar(0.741, 1.381, 5.843, 0.821, 0.352, 0.135, 0x1e2629)
  for (let z of [4.562, 4.636, 5.351, 5.456]) {
    B.bar(-0.762, 1.217, z, 0.73, 0.008, 0.02, 0xc3b9a2, alum)
  }
  B.rod([-0.714, 1.189, 5.575], [-0.714, 1.871, 5.575], 0.024, 0xd1a54e, steel, 14)
  B.rod([-0.714, 1.872, 5.575], [-1.12, 1.872, 5.575], 0.024, 0xb5924a, steel, 14)
  B.bar(0.72, 1.839, 5.592, 0.62, 0.255, 0.163, 0x2d3336)
  B.bar(0.72, 1.834, 5.504, 0.517, 0.202, 0.014, 0x111c20)
  for (let s of sides) {
    B.oval(0.712 + s * 0.141, 1.834, 5.487, 0.081, 0.081, 0.012, 0x3c6671)
    B.rod([0.712 + s * 0.141, 1.834, 5.472], [0.756 + s * 0.141, 1.887, 5.47], 0.006, 0xfbaf69, bulb)
  }
}
export function saloon(p) {
  for (let i = 0; i < 11; i++)
    for (let s of sides) {
      const x = seatX * s,
        z = seatZ(i)
      seat(p, i, x, z)
      if (!p.inside && seated(i, s)) guest(p, i, s, x, z)
    }
  if (p.inside) interior(p)
}

function interiorTrim(p) {
  const { B } = p
  const brass = 0xc18653
  // A soft, pleated curtain, pressed against the glazing by its tie.
  for (let side of sides)
    for (let j = 0; j < 8; j++) {
      const z = 4.404 - j * 1.326
      B.patch(
        28,
        12,
        (t, u) => {
          const gather = Math.abs(u - 0.333)
          const spread = 0.185 + gather * 0.212
          const width = 0.979 - 0.014 * sin(t * PI * 8) - 0.027 * gather + 0.011 * Math.sin(PI * 2 * t)
          return [
            width * side,
            1.877 + u * 1.084 + 0.012 * sin(PI * 8 * t) * (1 - u),
            z + spread * (t - 0.5),
          ]
        },
        0x7f4931,
        75,
      )
      for (let k of [0, 1]) {
        B.bar(0.962 * side, 2.207 + 0.055 * k, z, 0.023, 0.007, 0.214, 0x543c29, 0)
        B.bar(0.96 * side, 0.002 + 2.207 + 0.055 * k, z, 0.023, 0.003, 0.211, brass, steel)
      }
      B.oval(0.953 * side, 2.234, z + 0.059, 0.012, 0.013, 0.013, brass, steel)
    }
  // Upholstered rail and brass rosettes at the head of the aisle.
  for (let s of sides) {
    const x = 0.881 * s
    B.bar(x, 1.561, 4.319, 0.383, 0.434, 0.033, 0x233737, 73)
    for (let d of [-1, 1]) {
      B.bar(x + 0.192 * d, 1.574, 4.3, 0.009, 0.442, 0.018, brass, steel)
      B.bar(x, 1.562 + 0.214 * d, 4.297, 0.386, 0.009, 0.018, brass, steel)
      B.oval(x + 0.157 * d, 1.734, 4.287, 0.012, 0.013, 0.009, 0xcea06a, steel)
      B.oval(x + 0.157 * d, 1.395, 4.287, 0.012, 0.013, 0.009, 0xcea06a, steel)
    }
    B.bar(x, 1.858, 4.338, 0.412, 0.038, 0.107, 0x3e2e29, 74)
    B.rod([s * 0.663, 1.946, 4.335], [s * 1.113, 1.946, 4.335], 0.032, 0x373d3d, 73, 12)
    B.rod([s * 0.64, 1.953, 4.335], [s * 0.66, 1.948, 4.335], 0.036, brass, steel, 12)
    B.bar(s * 0.637, 1.487, 4.33, 0.061, 0.41, 0.063, brass, steel)
    B.bar(s * 0.642, 1.185, 4.339, 0.106, 0.025, 0.112, 0x918372, alum)
  }
  // A timetable on display, a reader and the luminous door plate.
  B.bar(-0.889, 1.573, 4.289, 0.244, 0.131, 0.029, 0xd5b871, steel)
  endRect(B, -0.889, 1.573, 4.272, -0.233, 0.119, ivory, 76)
  B.bar(-0.37, 1.241, 4.51, 0.095, 0.376, 0.106, 0x222421)
  B.bar(-0.37, 1.49, 4.512, 0.189, 0.166, 0.158, 0x3f5251)
  B.bar(-0.37, 1.555, 4.442, 0.176, 0.138, 0.069, 0x252526)
  B.bar(-0.37, 1.575, 4.405, 0.132, 0.059, 0.008, 0x4ca88e, bulb)
  B.bar(-0.37, 1.52, 4.39, 0.148, 0.032, 0.059, 0x343941, alum)
  for (let i = -2; i <= 2; i++)
    B.bar(-0.37 + 0.018 * i, 1.572, 4.399, 0.008, 0.018 + i * 0.004, 0.004, 0xb5e7c2, bulb)
  B.bar(-0.965, 2.79, 4.619, 0.31, 0.149, 0.119, 0x343330)
  endRect(B, -0.965, 2.79, 4.553, -0.284, 0.132, ivory, 77)
  // A leather bag in the driver's well.
  B.bar(0.306, 1.571, 4.793, 0.179, 0.382, 0.51, 0x342924, 74)
  B.rod([0.294, 1.796, 4.699], [0.294, 1.796, 4.897], 0.021, 0x1e1916, 74)
  for (let z of [4.699, 4.897]) {
    B.bar(0.305, 1.593, z, 0.19, 0.389, 0.034, 0x543528, 74)
    B.rod([0.294, 1.716, z], [0.294, 1.795, z], 0.014, brass, steel)
    B.bar(0.197, 1.616, z, 0.012, 0.067, 0.038, brass, steel)
  }
  // Dash coaming, switch banks and wheel spokes.
  B.bar(-0.204, 1.794, 5.686, 0.861, 0.143, 0.346, 0x2d2c29)
  B.bar(-0.101, 1.836, 5.557, 0.395, 0.11, 0.16, 0x363631)
  B.oval(0.587, 1.984, 5.419, 0.07, 0.073, 0.058, 0x222523, 79)
  B.patch(
    38,
    11,
    (u, v) => {
      const r = 0.203 + 0.021 * sin(v * 2 * PI)
      const y = r * sin(u * 2 * PI)
      const k = 0.02 * cos(v * 2 * PI)
      return [0.587 + r * cos(u * 2 * PI), 1.984 + y * 0.862 - 0.507 * k, 5.419 + y * 0.507 + 0.862 * k]
    },
    0x1a2123,
    79,
    true,
  )
  for (let a of [0, 2.43, 3.817]) {
    B.rod(
      [0.587, 1.984, 5.419],
      [0.587 + 0.191 * sin(a), 1.984 - 0.163 * cos(a), 5.419 - 0.095 * cos(a)],
      0.017,
      0x343837,
      79,
      11,
    )
  }
  B.rod([0.587, 1.984, 5.419], [0.587, 1.87, 5.647], 0.045, 0x1d2020, 0, 9)
  B.rod([0.587, 1.969, 5.406], [0.587, 1.953, 5.361], 0.044, brass, steel, 15)
  B.bar(0.587, 1.922, 4.704, 0.414, 0.602, 0.116, 0x172c29, 73)
  B.oval(0.587, 1.928, 4.723, 0.254, 0.348, 0.09, 0x163031, 73, 19, 9)
  B.oval(0.587, 2.211, 4.721, 0.176, 0.159, 0.075, 0x172326, 73, 21, 12)
  B.oval(0.587, 1.667, 4.94, 0.254, 0.081, 0.316, 0x152329, 73, 19, 10)
  B.bar(0.587, 1.577, 4.918, 0.44, 0.13, 0.491, 0x1c2120)
  B.rod([0.587, 1.183, 4.918], [0.587, 1.573, 4.918], 0.119, 0x393837, alum, 12)
  B.bar(0.587, 1.217, 4.918, 0.433, 0.057, 0.422, 0x2e3835)
  B.bar(0.587, 1.984, 4.627, 0.317, 0.202, 0.029, 0x183333, 73)
  endRect(B, 0.587, 1.984, 4.604, -0.241, 0.105, ivory, 64)
  for (let i = 0; i < 4; i++) {
    B.bar(0.587, 1.766 + 0.027 * i, 4.653, 0.248, 0.011, 0.028, 0x142320, 73)
  }
  for (let k = 0; k < 7; k++) {
    let x = 0.043 - 0.044 * k
    B.bar(x, 1.831, 5.472, 0.029, 0.051, 0.036, 0x1b2028)
    B.bar(x, 1.838, 5.449, 0.021, 0.008, 0.007, k < 3 ? 0xcd8d50 : 0x497275, k % 2 ? 0 : bulb)
  }
  for (let s of sides) {
    // Warm edge lighting down the runner.
    B.bar(0.389 * s, 1.199, -0.368, 0.009, 0.004, 9.91, 0xc1a069, foil)
    for (let k = 0; k < 10; k++)
      B.bar(0.397 * s, 1.209, -3.973 + 0.762 * k, 0.008, 0.009, 0.061, 0xd8bb75, bulb)
    B.bar(0.309 * s, 2.959, -0.282, 0.011, 0.017, 10.62, brass, alum)
  }
}
