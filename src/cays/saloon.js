import { flower } from './bloom.js'
import { leaflet } from './barrows.js'
import { chalk, cream, gilt, pale, red, iron } from './joiner.js'
import { strip } from './diagram.js'
import { chrome, brass } from './shipwright.js'
const { PI, sin, cos } = Math
import { passengerDeck } from './commute.js'
export const soles = passengerDeck
export const cushion = 0x235451,
  gloss = 0x142f39,
  dark = 0x162931,
  oak = 0xa46132,
  lemon = 0xe5bd67,
  walnut = 0x5d2c1a,
  trim = 0xc97e3d
function bunk(f, id, u, v, side) {
  const back = f.pivot(u, soles, v, -side * PI * 0.5)
  const len = 3.469
  // A clear toe kick, brass grab rails and sprung horsehair cushions.
  f.box(0, 0.228, 0, len, 0.262, 0.581, walnut, 54)
  f.box(0, 0.371, 0.044, len + 0.067, 0.046, 0.68, trim, 54)
  f.box(0, 0.731, -0.295, len, 0.796, 0.098, oak, 54)
  f.box(0, 1.122, -0.29, len + 0.074, 0.069, 0.151, trim, 54)
  if (!f.detail) {
    f.box(0, 0.459, 0.023, len, 0.119, 0.573, cushion, 11)
    f.box(0, 0.817, -0.215, len, 0.545, 0.126, cushion, 11)
  } else {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.684,
        color = i % 2 === 0 ? cushion : 0x2b5850
      f.mould(x, 0.464, 0.036, 0.678, 0.149, 0.582, 0.044, color, 11, 2)
      f.mould(x, 0.799, -0.213, 0.668, 0.538, 0.151, 0.047, color, 11, 2)
      if (f.near) {
        for (let j = -1; j <= 1; j++) {
          const u = x + j * 0.19
          f.box(u, 0.833, -0.131, 0.014, 0.454, 0.005, 0x1b443e, 11)
          f.box(u, 0.536, 0.04, 0.014, 0.006, 0.507, 0x183a33, 11)
          f.box(u, 0.888, -0.129, 0.021, 0.021, 0.012, lemon, 84)
        }
        f.box(x, 0.468, 0.331, 0.608, 0.009, 0.01, 0xb8aa72, 11)
        f.patch(x, 0.021, 0.052, 0.628, 0.836, 0x43322d, 78, 0.56, 0.619, 0.67)
      }
    }
  }
  for (let d of [-1, 1]) {
    let a = d * (len * 0.5 + 0.012)
    f.box(a, 0.386, 0.248, 0.069, 0.629, 0.072, oak, 54)
    f.box(a, 0.699, 0.051, 0.101, 0.079, 0.651, trim, 54)
    f.box(a, 0.097, 0.015, 0.067, 0.19, 0.419, iron, 1)
    f.box(a, 0.567, 0.238, 0.084, 0.077, 0.084, gilt, 84)
    if (f.detail) {
      f.beam([a, 0.744, 0.21], [a, 0.929, -0.222], 0.039, lemon, 84)
      f.box(a, 0.648, 0.149, 0.026, 0.047, 0.277, brass, 84)
      f.box(a, 0.81, -0.268, 0.085, 0.625, 0.061, walnut, 54)
    }
  }
  if (f.mid) {
    // Brass-tube luggage shelf with supports outside the seating area.
    for (let j = -1; j <= 1; j++) {
      let x = j * 1.72
      f.beam([x, 2.097, -0.334], [x, 1.806, 0.241], 0.032, brass, 84)
      f.beam([x, 1.804, -0.311], [x, 1.804, 0.236], 0.041, bronze, 1)
    }
    for (let j = 0; j < (f.detail ? 8 : 2); j++)
      f.box(0, 1.808, -0.321 + j * (f.detail ? 0.078 : 0.543), 3.531, 0.026, 0.031, chrome, 1)
    f.box(0, 1.866, 0.223, 3.563, 0.058, 0.052, brass, 84)
  }
  if (f.detail) {
    const pack = (id > 0 ? 0.336 : 0.842) * side
    f.mould(pack, 1.995, -0.061, 0.774, 0.31, 0.426, 0.056, v > 0 ? 0x98492c : 0x294359, 11, 2)
    for (let side of [-1, 1]) {
      f.box(pack + side * 0.216, 1.995, -0.061, 0.051, 0.319, 0.432, 0x4d311e, 54)
      f.box(pack + side * 0.216, 1.956, 0.164, 0.057, 0.074, 0.017, gilt, 84)
      f.box(pack + side * 0.079, 1.992, 0.192, 0.039, 0.04, 0.059, bronze, 1)
    }
    f.box(pack, 2.011, 0.223, 0.192, 0.039, 0.028, walnut, 54)
  }
  f.origin(...back)
}
const bronze = 0xc89852
function lamplight(f) {
  for (let i = -2; i <= 2; i++) {
    const z = i * 2.171
    const n = f.near ? 24 : f.detail ? 14 : 6
    f.turned(
      0,
      3.832,
      z,
      [
        [0, 0.014],
        [0.042, 0.197, cream, 3],
        [0.159, 0.248, 0xffefbb, 3],
        [0.224, 0.253, cream, 3],
        [0.274, 0.292, gilt, 84],
        [0.31, 0.23, oak, 54],
      ],
      n,
    )
    f.box(0, 4.099, z, 5.34, 0.079, 0.109, oak, 54)
    f.light(0, 3.969, z, 1.646, 0xffeac1)
    if (!f.detail) continue
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      f.beam(
        [0.199 * sin(a), 3.874, z + 0.199 * cos(a)],
        [0.25 * sin(a), 4.08, z + 0.25 * cos(a)],
        0.009,
        bronze,
        84,
      )
    }
  }
  for (let s of [-1, 1]) {
    f.box(s * 1.691, 4.062, 0, 0.37, 0.128, 10.441, pale, 50)
    f.box(s * 1.691, 3.996, 0, 0.127, 0.031, 10.422, cream, 3)
    f.box(s * 1.108, 3.947, 0, 0.043, 0.048, 9.948, brass, 84)
    for (let d of [-1, 1]) {
      f.tube(s * 1.112, soles, d * 4.88, 0.034, 2.597, brass, 84, f.detail ? 12 : 5)
      f.tube(s * 1.112, soles, d * 4.88, 0.076, 0.093, bronze, 1, 8, 0.051)
      // Leather hand straps leave a clear central walkway.
      for (let i = 0; i < (f.detail ? 4 : 1); i++) {
        let z = (2.022 + i * 0.817) * d
        const past = f.pivot(s * 1.108, 3.717, z, s * PI * 0.5)
        f.arc(0, 0, 0, 0.082, 0.097, 0.023, 0.029, walnut, 54, f.near ? 16 : 7, 0, 2 * PI)
        f.box(0, 0.172, 0.016, 0.052, 0.149, 0.027, oak, 54)
        f.box(0, 0.194, 0.019, 0.058, 0.027, 0.032, brass, 84)
        f.origin(...past)
      }
    }
  }
}
export function salon(f, id) {
  if (!f.mid) return
  for (let s of [-1, 1]) {
    for (let d of [-1, 1]) bunk(f, id, s * 2.168, d * 3.121, s)
  }
  lamplight(f)
  f.box(-2.327, 1.746, 0, 0.578, 0.421, 2.221, oak, 54)
  f.box(-2.278, 1.997, 0, 0.726, 0.112, 2.272, trim, 54)
  for (let s of [-1, 1]) {
    f.tube(-1.924, soles, s * 1.02, 0.041, 2.566, gilt, 84, 12)
    if (f.detail) {
      for (let j = 0; j < 3; j++)
        f.box(
          -2.281,
          2.067 + 0.036 * j,
          s * (0.627 - 0.016 * j),
          0.398,
          0.033,
          0.301,
          j === 0 ? red : j === 1 ? cushion : chalk,
          11,
        )
      let old = f.pivot(-2.298, 2.161, s * 0.611, PI / 2)
      strip(f, id, 0, 0, 0, 0.296)
      f.origin(...old)
    }
  }
  if (f.detail) {
    f.tube(-2.242, 2.031, 0.041, 0.106, 0.241, 0xd9edf2, 66, 12, 0.077)
    f.tube(-2.242, 2.231, 0.041, 0.092, 0.046, gilt, 84, 12)
    for (let j = 0; j < 8; j++) {
      const x = -2.24 + 0.146 * sin(j * 2.432),
        z = 0.041 + 0.169 * cos(j * 2.432),
        y = 2.357 + 0.06 * (j % 3)
      f.beam([-2.24, 2.226, 0.041], [x, y, z], 0.012, 0x53723d, 11)
      flower(
        f,
        x,
        y,
        z,
        0.081,
        1.571 - j * 2.432,
        0.398 + 0.173 * (j % 4),
        j % 3 === 0 ? 0xffae24 : j % 3 === 1 ? 0xd93f22 : 0xf9e3cd,
        j % 3 === 1 ? 1 : 2,
      )
      leaflet(
        f,
        x * 0.38 - 2.24 * 0.62,
        y - 0.081,
        z * 0.36 + 0.027,
        j * 2.432,
        0.17,
        0.039,
        0.074,
        0x5e773b,
      )
    }
  }
}
