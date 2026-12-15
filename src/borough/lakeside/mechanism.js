import { M, C, circle, disc, jewel, plate, spline } from '../../bell/iron.js'
import { pivot, turned, bevel, pipe, patch } from '../../craft.js'
import { brass, bottle, iron, dresden, both, nut } from './fittings.js'
import { L } from './varnish.js'
import {
  part,
  halfTrack,
  truck,
  spindle,
  pickup,
  insulator,
  lever,
  runner,
  radius,
  endWall,
  flank,
  porch,
} from './carriage.js'
const { PI, sin, cos } = Math
const dark = 0x202322
const steel = 0x58524a
const axle = 0x383d39
const moss = 0x4e5954
const rust = 0x74402f
const fine = { coarse: true }
const tau = PI * 2

// Wheel and axle coordinates rotate about local X. The tyre is a
// machined steel band with an inner running flange and a rolled lip.
function wheel(B, k) {
  const n = k === 3 ? 24 : 13
  if (k > 1) B.beam([-0.874, 0, 0], [0.874, 0, 0], 0.143, axle, M.iron)
  for (let side of both)
    pivot(B, halfTrack * side, 0, 0, side * PI * 0.5, () => {
      if (k === 1) {
        disc(B, 0, 0, 0.066, radius, axle, M.iron, 9)
        return
      }
      circle(B, 0, 0, -0.048, radius + 0.01, 0.024, 0.022, steel, M.steel, n)
      circle(B, 0, 0, 0.006, radius - 0.024, 0.048, 0.094, steel, M.steel, n)
      disc(B, 0, 0, 0.027, 0.271, axle, M.iron, n)
      disc(B, 0, 0, -0.029, 0.278, dark, M.iron, n)
      circle(B, 0, 0, 0.051, 0.091, 0.121, 0.106, rust, M.iron, k === 3 ? 17 : 12)
      disc(B, 0, 0, 0.103, 0.151, axle, M.iron, 12)
      if (k > 2) {
        circle(B, 0, 0, 0.055, 0.286, 0.015, 0.013, 0xb9b8ab, M.steel, n)
        circle(B, 0, 0, 0.04, 0.247, 0.017, 0.022, 0x757973, M.steel, n)
        for (let i = 0; i < 8; i++) {
          const a = (i * tau) / 8
          const dx = sin(a),
            dy = cos(a)
          disc(B, 0.196 * dx, 0.196 * dy, 0.031, 0.031, dark, M.iron, 7)
          nut(B, 0.116 * dx, 0.116 * dy, 0.108, 0.016, C.mould)
        }
      }
    })
}
// Wheelsets swing under a pair of leaf springs. They are a little
// narrower than the frame in the doorways to leave room for the step.
function bolster(B, k) {
  B.box(0, 0.492, 0, 1.738, 0.193, 0.643, axle, M.iron)
  if (k === 1) return
  for (let z of [-spindle, spindle]) {
    B.box(0, 0.472, z, 1.577, 0.117, 0.318, axle, M.iron)
    B.box(0, 0.267, z - Math.sign(z) * 0.292, 0.712, 0.411, 0.379, dark, M.iron)
  }
  for (let side of both)
    pivot(B, side * 0.838, 0, 0, side * PI * 0.5, () => {
      const x = 0.999
      B.box(0, 0.294, -0.049, 1.998, 0.212, 0.159, dark, M.iron)
      B.beam([-x, 0.417, 0], [x, 0.417, 0], 0.083, axle, M.iron)
      B.box(0, 0.267, 0.036, 1.068, 0.219, 0.079, axle, M.iron)
      B.box(0, 0.489, 0.031, 0.426, 0.112, 0.071, steel, M.steel)
      for (let sign of both) {
        let u = sign * spindle
        B.box(u, 0.325, 0.014, 0.211, 0.221, 0.178, dark, M.iron)
        disc(B, u, 0.327, 0.107, 0.093, steel, M.steel, 10)
        B.box(u, 0.191, 0.013, 0.284, 0.041, 0.132, moss, M.iron)
        if (k < 3) continue
        circle(B, u, 0.327, 0.111, 0.061, 0.039, 0.025, axle, M.iron, 12)
        disc(B, u, 0.327, 0.127, 0.041, brass, M.brass, 10)
        for (let a of both) for (let h of [0.258, 0.395]) nut(B, u + 0.075 * a, h, 0.111, 0.012, steel)
        if (sign === 1)
          for (let j = 0; j < 3; j++) {
            const v = j * 0.023
            spline(
              B,
              [-0.691 + j * 0.061, 0.421 - v, 0.069],
              [-0.357, 0.114 - v, 0.069],
              [0.357, 0.114 - v, 0.069],
              [0.691 - j * 0.061, 0.421 - v, 0.069],
              0.013,
              j === 0 ? steel : moss,
              M.iron,
              11,
              5,
            )
          }
        B.box(sign * 0.433, 0.273, 0.076, 0.037, 0.137, 0.051, steel, M.steel)
        // Progressive coil resting on the cradle.
        let w = 0.267 * sign
        B.box(w, 0.251, 0.027, 0.163, 0.243, 0.058, steel, M.iron)
        pipe(
          B,
          Array.from({ length: 26 }, (_, j) => [
            w + 0.067 * sin(j * 1.18),
            0.163 + j * 0.009,
            0.038 + 0.067 * cos(j * 1.18),
          ]),
          0.012,
          0x6b6054,
          M.steel,
          4,
        )
        B.box(w, 0.398, 0.043, 0.168, 0.024, 0.143, moss, M.iron)
        B.box(w, 0.149, 0.043, 0.168, 0.021, 0.145, axle, M.iron)
      }
    })
}
function underframe(B, k) {
  B.box(0, 0.71, 0, 1.836, 0.121, 11.396, dark, M.iron)
  for (let i of both) {
    B.box(i * 0.719, 0.641, 0, 0.107, 0.113, 10.846, axle, M.iron)
    B.box(i * 0.691, 0.456, 0, 0.618, 0.442, 3.262, dark, M.iron)
    B.box(0, 0.54, i * 5.596, 1.943, 0.233, 0.448, axle, M.iron)
  }
  if (k < 2) return
  for (let j = 0; j < 5; j++) B.box(0, 0.644, (j - 2) * 1.79, 2.102, 0.083, 0.101, dark, M.iron)
  for (let i of both)
    pivot(B, i * 0.987, 0, 0, i * PI * 0.5, () => {
      B.box(0, 0.418, 0, 3.046, 0.309, 0.144, axle, M.iron)
      for (let n of [-1, 0, 1]) {
        const u = n * 0.986
        B.box(u, 0.429, 0.087, 0.943, 0.331, 0.068, steel, M.iron)
        B.box(u, 0.421, 0.128, 0.879, 0.281, 0.036, dark, M.iron)
        B.box(u, 0.321, 0.157, 0.157, 0.048, 0.028, brass, M.brass)
        if (k > 2) {
          for (let h = 0; h < 6; h++) B.box(u, 0.371 + h * 0.028, 0.15, 0.777, 0.013, 0.021, axle, M.iron)
          for (let a of both)
            for (let b of both) nut(B, u + a * 0.413, 0.424 + b * 0.114, 0.153, 0.009, C.steel)
        }
      }
    })
}
// Low obstacle guard, buffers, folded air hoses and the knuckle hitch.
function pilot(B, k) {
  B.box(0, 0.041, 0.081, 1.653, 0.129, 0.148, dark, M.rubber)
  B.box(0, -0.184, 0.003, 1.502, 0.061, 0.079, axle, M.iron)
  for (let kx of both) {
    B.beam([0.737 * kx, -0.163, 0], [0.977 * kx, 0.108, -0.211], 0.042, axle, M.iron)
    B.beam([0.801 * kx, 0.046, 0.048], [1.097 * kx, 0.082, -0.394], 0.118, dark, M.rubber)
    if (k > 1) {
      B.beam([0.685 * kx, 0.097, 0.127], [0.322 * kx, 0.102, 0.105], 0.053, C.mould, M.iron)
      for (let u of [0.412, 0.61]) nut(B, u * kx, 0.044, 0.159, 0.023, steel)
    }
  }
  B.box(0, 0.078, 0.266, 0.162, 0.147, 0.437, axle, M.iron)
  if (k > 1) {
    bevel(B, 0, 0.084, 0.49, 0.296, 0.187, 0.238, 0.049, 0x4b4540, M.iron, fine)
    B.box(-0.082, 0.087, 0.602, 0.137, 0.089, 0.067, rust, M.iron)
    B.box(0.043, 0.083, 0.61, 0.093, 0.11, 0.022, dark, M.rubber)
    B.box(0.097, 0.071, 0.613, 0.074, 0.127, 0.101, axle, M.iron)
    B.tube(-0.058, 0.137, 0.532, 0.036, 0.109, steel, M.steel, 9)
    for (let i = -7; i <= 7; i++)
      B.beam([i * 0.094, -0.163, 0.0], [i * 0.099, 0.023, 0.037], 0.027, i % 3 ? axle : moss, M.iron)
    if (k > 2)
      for (let s of both) {
        spline(
          B,
          [s * 0.479, 0.072, 0.119],
          [s * 0.445, -0.281, 0.22],
          [s * 0.207, -0.174, 0.428],
          [s * 0.209, 0.011, 0.317],
          0.023,
          dark,
          M.rubber,
          13,
          6,
        )
        B.tube(s * 0.203, -0.022, 0.301, 0.038, 0.074, s > 0 ? C.red : brass, M.copper, 10)
        B.beam([s * 0.209, 0.026, 0.304], [s * 0.059, 0.076, 0.307], 0.036, steel, M.steel)
      }
  }
}

// Collector arms are built pointing up, then rotated into the pair of
// triangles solved from the actual separation from the contact line.
function elbow(B, k, upper) {
  const col = upper ? axle : bottle
  if (k === 0) {
    B.box(0, lever * 0.5, 0, 0.043, lever + 0.027, 0.047, axle, M.iron)
    return
  }
  const w = upper ? 0.332 : 0.408
  for (let s of both) {
    let x = s * w
    const a = x,
      b = upper ? x * 0.516 : x * 0.904
    B.beam([a, 0, 0], [b, lever, 0], upper ? 0.029 : 0.047, col, M.iron)
    if (k > 1) {
      B.beam([a, 0.016, 0.023], [b, lever - 0.017, 0.024], 0.014, C.mould, M.steel)
      if (!upper) B.beam([a, 0.044, 0.001], [0, 0.536, 0.001], 0.022, steel, M.iron)
      for (let y of [0, lever]) {
        pivot(B, y > 0 ? b : a, y, 0, s * PI * 0.5, () => {
          disc(B, 0, 0, 0.031, 0.056, steel, M.iron, 10)
          circle(B, 0, 0, 0.017, 0.042, 0.024, 0.072, axle, M.iron, 9)
          disc(B, 0, 0, 0.055, 0.024, C.copper, M.copper, 8)
        })
      }
    }
  }
  if (!upper) B.beam([-0.392, lever, 0], [0.392, lever, 0], 0.048, steel, M.steel)
  else B.beam([-0.259, lever * 0.526, 0], [0.259, lever * 0.526, 0], 0.031, axle, M.iron)
}
function bow(B, k) {
  B.box(0, 0.0, 0, 0.816, 0.051, 0.081, axle, M.iron)
  B.box(0, runner - 0.009, 0, 1.217, 0.018, 0.098, 0x32241a, M.copper)
  if (!k) return
  B.box(0, 0.042, 0, 1.221, 0.036, 0.082, steel, M.steel)
  for (let s of both) {
    spline(
      B,
      [s * 0.602, runner - 0.014, 0],
      [s * 0.671, 0.059, 0],
      [s * 0.712, 0.018, 0],
      [s * 0.754, -0.118, 0],
      0.0135,
      C.copper,
      M.copper,
      k > 1 ? 9 : 5,
      5,
    )
    if (k > 1) {
      B.box(0, 0.026, s * 0.156, 0.764, 0.024, 0.049, axle, M.iron)
      B.beam([s * 0.297, -0.011, -0.18], [s * 0.297, -0.011, 0.18], 0.032, steel, M.steel)
      B.tube(s * 0.338, 0.008, 0, 0.031, 0.059, C.mould, M.steel, 8)
      for (let n = 0; n < 3; n++)
        B.tube(s * 0.338, 0.008 + n * 0.016, 0, 0.036, 0.008, 0xb9b9ae, M.steel, 8)
    }
  }
}
function foundation(B, k) {
  B.box(0, insulator - 0.044, pickup, 1.061, 0.077, 0.524, dark, M.iron)
  if (!k) {
    B.box(0, insulator - 0.146, pickup, 0.687, 0.282, 0.32, axle, M.iron)
    return
  }
  for (let s of both) {
    B.box(0, insulator - 0.068, pickup + s * 0.372, 1.194, 0.066, 0.095, bottle, M.iron)
    B.box(0.433 * s, insulator - 0.049, pickup, 0.071, 0.071, 1.11, steel, M.steel)
    for (let v of both) {
      const x = s * 0.431,
        z = pickup + v * 0.388
      B.tube(x, 3.339, z, 0.062, 0.218, iron, M.iron, 8)
      if (k > 1)
        for (let j = 0; j < 4; j++)
          B.tube(x, 3.383 + j * 0.038, z, 0.097, 0.023, C.light, M.ceramic, 10, 0.074)
    }
  }
  if (k > 1) {
    pipe(
      B,
      [
        [0.459, 3.557, pickup],
        [0.641, 3.562, pickup],
        [0.773, 3.471, pickup],
        [0.817, 3.326, pickup],
        [0.84, 3.241, pickup - 0.121],
        [0.84, 3.241, pickup - 0.517],
        [0.839, 3.288, pickup - 1.371],
      ],
      0.021,
      C.copper,
      M.copper,
      6,
    )
    for (let i of both) B.box(0.439 * i, insulator, pickup, 0.193, 0.134, 0.143, axle, M.iron)
  }
}

export function mechanism(B, k) {
  if (!k) {
    B.box(0, 0.418, 0, 2.021, 0.546, 10.626, dark, M.iron)
    for (let s of both) B.box(0, 0.338, truck * s, 1.995, 0.547, 1.917, dark, M.iron)
  } else {
    underframe(B, k)
    for (let j = 0; j < 2; j++) {
      B.group(part.truck + j, () => bolster(B, k))
      for (let i = 0; i < 2; i++) B.group(part.wheels + 2 * j + i, () => wheel(B, k))
    }
    B.group(part.catcher, () => pilot(B, k))
    pivot(B, 0, 0.412, -endWall + 0.163, PI, () => pilot(B, k))
  }
  foundation(B, k)
  for (let i = 0; i < 4; i++) B.group(part.elbow + i, () => elbow(B, k, i % 2))
  B.group(part.bow, () => bow(B, k))
}
