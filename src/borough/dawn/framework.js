import { pivot, pipe, turned, bevel } from '../../craft.js'
import { C, M, circle, arc, disc } from '../../bell/iron.js'
import { S } from '../patina.js'
import { board } from '../engraving.js'
import { dawnPlates as signs } from './graphics.js'
import { dawn } from './design.js'
const { PI, sin, cos } = Math
const both = [-1, 1]
const light = 0xffdd9a,
  brass = 0xbd904e,
  glow = 0xffbf5c,
  wall = 0x254541,
  oxide = 0x275451,
  wood = 0x7e5432,
  coal = 0x192327,
  gun = 0x465657,
  steel = 0x969d96,
  stone = 0x998c75,
  bronze = 0x775637
const rise = () => dawn.top - dawn.bottom
// Main uprights extend uninterrupted from below the street sill.
// The structural connections follow the changing setback behind them.
export function rails(B, k) {
  const h = rise()
  const height = h + 5.791
  const n = 20
  const dt = (h - 3.89) / n
  if (k) {
    for (let s of both) {
      const z = s * 2.302
      for (let i = 0; i <= n; i++) {
        const y = 3.89 + i * dt
        B.box(-0.034, y, z, 3.227, 0.177, 0.17, gun, M.iron)
        B.box(-0.03, y + 0.107, z + s * 0.019, 3.139, 0.069, 0.197, steel, M.steel)
        if (i < n) {
          const x = i % 2 ? 1.328 : -1.391
          B.beam([x, y, z], [-x, y + dt, z], 0.126, gun, M.iron)
        }
        for (let x of [-1.388, 1.413]) {
          B.box(x, y, z + s * 0.1, 0.474, 0.434, 0.046, bronze, M.brass)
          if (i % 3 === 0 || i === n) B.box(x, y, z + s * 0.137, 0.311, 0.161, 0.091, light, M.bulb)
        }
        const extent = i < 4 ? 2.87 : i < 16 ? 3.898 : i < 19 ? 4.557 : 5.452
        const span = extent - 1.251
        B.box(1.251 + 0.5 * span, y, z, span, 0.314, 0.339, gun, M.iron)
        B.beam([1.38, y - 0.087, z], [extent, y - 0.685, z], 0.173, gun, M.iron)
        B.box(extent - 0.275, y - 0.264, z, 0.372, 1.276, 0.417, brass, M.brass)
      }
      for (let x of [-0.874, 0.874]) {
        B.box(x, height * 0.5, z * 0.975, 0.037, height, 0.071, steel, M.steel)
      }
    }
    for (let t of [-1, 1])
      for (let i = 0; i < 4; i++) {
        B.tube(1.612, 0.0, t * (0.712 + 0.124 * i), 0.027, height, steel, M.steel, 8)
      }
    return
  }
  for (let s of both) {
    let z = s * 2.264
    for (let x of [-1.448, 1.433]) {
      B.box(x, height * 0.5 - 0.261, z, 0.283, height + 1.057, 0.303, wall, M.iron)
      B.box(x - 0.153, height * 0.5, z, 0.063, height + 0.381, 0.198, brass, M.brass)
      B.box(x, height * 0.5, z - 0.167 * s, 0.174, height, 0.059, steel, M.steel)
      B.box(x + 0.034, height * 0.5, z + 0.152 * s, 0.118, height, 0.073, steel, M.steel)
    }
    for (let i = 0; i < n; i += 2) {
      const y = 3.89 + dt * i
      B.box(0.0, y, z, 3.282, 0.472, 0.326, wall, M.iron)
      B.box(0.0, y + 0.187, z, 3.334, 0.061, 0.36, brass, M.brass)
    }
    B.box(1.957, height * 0.5, z * 0.833, 0.314, height, 0.184, wall, M.iron)
  }
  B.box(0.016, h + 5.514, 0.0, 3.647, 1.073, 5.134, wall, M.paint)
  B.box(0.016, h + 6.068, 0.0, 3.772, 0.153, 5.299, brass, M.brass)
  B.box(0.016, h + 5.837, 0, 3.734, 0.171, 5.238, 0xffc885, M.bulb)
  B.box(0.016, h + 6.38, 0.0, 3.22, 0.606, 4.714, gun, S.louver)
  B.box(0.016, h + 6.68, 0.0, 3.352, 0.093, 4.818, steel, M.steel)
  B.box(0.0, h + 4.934, 0.0, 3.34, 0.201, 4.992, bronze, M.brass)
}
// At both ends the local +Z axis points toward an approaching
// passenger and the x axis follows the slide of the doors.
export function landing(B, G, upper) {
  for (let s of both) {
    let x = s * 1.91
    B.box(x, 1.786, 0.02, 0.351, 3.656, 0.477, wall, M.paint)
    B.box(x, 1.579, 0.245, 0.228, 3.041, 0.114, brass, M.brass)
    B.box(x, 1.62, 0.304, 0.139, 2.966, 0.024, wood, S.woodcut)
    B.box(x, 0.207, 0.11, 0.48, 0.414, 0.52, stone, S.marble)
    B.box(x, 0.468, 0.119, 0.517, 0.072, 0.558, brass, M.brass)
    B.box(x, 2.957, 0.117, 0.525, 0.083, 0.568, brass, M.brass)
    B.box(x, 2.337, 0.264, 0.207, 0.922, 0.277, coal, M.iron)
    B.box(x, 2.337, 0.341, 0.192, 0.775, 0.181, C.lamp, M.emissive)
    for (let i = 0; i < 3; i++) B.box(x, 2.137 + i * 0.201, 0.352, 0.237, 0.028, 0.229, bronze, M.brass)
    B.box(s * 1.324, 1.482, -0.023, 0.931, 2.969, 0.134, wall, M.paint)
    B.box(s * 1.333, 1.559, 0.063, 0.794, 2.203, 0.049, bronze, M.brass)
    B.box(s * 1.333, 1.559, 0.083, 0.715, 2.134, 0.061, coal, M.iron)
    B.box(s * 1.331, 0.222, 0.063, 0.876, 0.444, 0.121, wood, S.woodcut)
    B.box(s * 0.92, 1.347, 0.061, 0.109, 2.716, 0.196, brass, M.brass)
    B.box(s * 0.896, 1.347, 0.157, 0.047, 2.721, 0.045, steel, M.steel)
    if (s === 1) {
      const sx = s * 1.327
      B.box(sx, 1.668, 0.136, 0.382, 1.424, 0.109, brass, M.brass)
      B.box(sx, 1.668, 0.181, 0.329, 1.396, 0.042, leaf, M.paint)
      board(B, upper ? signs.landings : signs.emblem, sx, 2.007, 0.209, 0.327, 0.329, true)
      disc(B, sx, 1.347, 0.238, 0.125, brass, M.brass, 24)
      disc(B, sx, 1.347, 0.24, 0.102, coal, M.iron, 24)
      disc(B, sx, 1.347, 0.247, 0.073, 0xffd077, M.emissive, 22)
      for (let k of both)
        B.beam(
          [sx + k * 0.044, 1.347 + (upper ? 0.022 : -0.022), 0.259],
          [sx, 1.347 + (upper ? -0.024 : 0.024), 0.259],
          0.012,
          coal,
          M.iron,
        )
      for (let y of [1.089, 2.273])
        for (let t of both) disc(B, sx + 0.108 * t, y, 0.216, 0.013, brass, M.steel, 8)
    } else {
      const sx = -1.33
      board(B, signs.lift, sx, 2.048, 0.144, 0.65, 0.361, true)
      board(B, signs.visitor, sx, 1.495, 0.142, 0.626, 0.316)
      for (let i = 0; i < 9; i++) B.box(sx, 0.703 + 0.041 * i, 0.128, 0.478, 0.026, 0.092, steel, M.iron)
    }
  }
  B.box(0, 2.733, 0.01, 3.731, 0.421, 0.298, leaf, M.paint)
  B.box(0, 2.537, 0.073, 2.144, 0.069, 0.333, brass, M.brass)
  B.box(0, 2.506, 0.079, 1.984, 0.023, 0.194, C.lamp, M.emissive)
  B.box(0, 3.337, 0.0, 4.274, 0.991, 0.492, iron, M.iron)
  for (let v of both) {
    B.box(0, 3.354 + v * 0.496, 0, 4.326, 0.094, 0.57, brass, M.brass)
    B.box(0, 3.342 + v * 0.403, 0.252, 3.946, 0.025, 0.039, brass, M.brass)
    for (let j = 0; j < 4; j++)
      B.box(v * (1.332 + j * 0.163), 3.348, 0.254, 0.043, 0.591 - 0.071 * j, 0.11, brass, M.brass)
  }
  board(B, upper ? signs.return : signs.entry, 0, 3.356, 0.259, 2.354, 0.836, true)
  B.box(0, 3.956, 0.428, 4.603, 0.161, 1.834, wall, M.paint)
  B.box(0, 4.041, 0.449, 4.649, 0.037, 1.891, brass, M.brass)
  B.box(0, 3.854, 1.119, 4.138, 0.061, 0.113, C.lamp, M.emissive)
  B.box(0, -0.124, 0.176, 3.953, 0.241, 0.723, stone, S.marble)
  B.box(0, -0.018, -0.068, 1.9, 0.066, 0.349, steel, M.steel)
  for (let i = -2; i <= 2; i++) B.box(0, 0.015, -0.086 + i * 0.047, 1.886, 0.009, 0.012, iron, M.iron)
}
const leaf = 0x0f3736,
  iron = 0x233435

export function passage(B, G) {
  // Outer entry under the keystone. Face Calder Street.
  const open = [-1, 1]
  for (let s of open) {
    let x = 2.682 * s
    B.box(x, 0.212, 0, 0.429, 0.481, 0.667, stone, S.marble)
    B.box(x, 2.782, 0.0, 0.279, 4.899, 0.383, wall, M.paint)
    for (let i = -1; i <= 1; i++) B.box(x + 0.074 * i, 2.81, 0.179, 0.04, 4.793, 0.067, brass, M.brass)
    B.box(x, 4.978, 0, 0.43, 0.257, 0.472, bronze, M.brass)
    B.box(x, 5.138, 0, 0.537, 0.078, 0.606, brass, M.brass)
    for (let k = 0; k < 6; k++) {
      B.box(x, 0.413 + k * 0.064, 0, 0.41 - k * 0.018, 0.043, 0.447, brass, M.brass)
    }
    B.beam([x, 4.351, 0], [1.495 * s, 5.133, 0], 0.094, wall, M.iron)
    B.beam([x, 4.47, 0.013], [1.774 * s, 5.109, 0.013], 0.073, brass, M.brass)
    B.box(x, 1.744, 0.192, 0.316, 1.471, 0.201, wall, M.iron)
    B.box(x, 1.744, 0.297, 0.207, 1.355, 0.146, C.lamp, M.emissive)
    for (let j = -3; j <= 3; j++) B.box(x, 1.744 + 0.174 * j, 0.298, 0.256, 0.024, 0.169, brass, M.brass)
    const edge = 2.817 * s
    // Continuous lights along a covered alley with glazing overhead.
    B.box(edge, 4.468, -5.318, 0.197, 0.209, 10.666, iron, M.iron)
    B.box(edge, 4.334, -5.318, 0.119, 0.063, 10.594, glow, M.bulb)
    for (let j = 1; j <= 4; j++) {
      const z = -2.507 * j
      B.box(edge, 2.319, z, 0.189, 4.597, 0.163, wall, M.paint)
      B.beam([edge, 3.831, z], [edge - s * 0.767, 4.553, z], 0.102, steel, M.steel)
    }
  }
  for (let s of open) {
    B.box(0, 5.573 + s * 0.538, 0.033, 5.738, 0.126, 0.518, wall, M.paint)
    B.box(0, 5.573 + s * 0.481, 0.291, 5.786, 0.057, 0.034, brass, M.brass)
    B.box(1.452 * s, 4.94, -0.01, 0.11, 0.431, 0.261, wall, M.iron)
  }
  B.box(0, 5.573, 0.0, 5.436, 1.054, 0.331, leaf, M.paint)
  for (let s of open) {
    pivot(B, 0, 5.568, 0.181 * s, s === 1 ? 0 : PI, () => {
      board(B, signs.gate, 0, 0, 0.003, 3.158, 0.893, true)
      for (let t of open) board(B, signs.emblem, t * 2.112, 0, 0.003, 0.679, 0.686, true)
    })
  }
  for (let j = 0; j <= 8; j++) {
    const z = -1.254 * j
    arc(B, 0, 4.478, z, 2.811, 0.684, 0.071, 0.091, -PI * 0.5, PI * 0.5, wall, M.iron, 21)
    if (!j) continue
    let a = z,
      b = z + 1.254
    let f = (p, w) => [2.81 * cos(p), 4.471 + 0.681 * sin(p), w]
    for (let i = 0; i < 16; i++) {
      let p = (PI * i) / 16,
        q = (PI * (i + 1)) / 16
      G.quad(f(p, a), f(q, a), f(q, b), f(p, b), 0xffffff, 0, 0.458, 1.254)
    }
  }
  for (let j = 0; j <= 8; j++) {
    let p = (PI * j) / 8
    B.box(
      2.81 * cos(p),
      4.494 + 0.69 * sin(p),
      -5.041,
      0.077,
      0.074,
      10.171,
      j === 4 ? brass : iron,
      M.iron,
    )
  }
}
