import { wheel, tau } from './bearings.js'
import { ink as C, finish as M } from './iron.js'
import { tickets } from './press.js'
const { cos, sin, abs, PI } = Math
const cast = C.white,
  enamel = M.tint,
  g = M.brass,
  t = M.steel
export const deck = -wheel.shoe
export const pew = 0.469
// Rounded rectangles are made as four elliptical arcs and their
// tangents. Consecutive flat-to-arc faces share the same normals.
function coachwork(F, course, n = 4, width = 1.34, depth = 0.763) {
  const line = (i, j) => {
    const k = i % 4
    const x = (k < 2 ? 1 : -1) * width,
      z = (k === 0 || k === 3 ? 1 : -1) * depth
    const a = ((k + j / n) * PI) / 2
    return { x, z, u: sin(a), v: cos(a) }
  }
  let k = 0
  for (let i = 0; i < 4; i++)
    for (let j = 0; j <= n; j++) {
      const a = line(i, j),
        b = j < n ? line(i, j + 1) : line(i + 1, 0)
      const p = (q, y, r) => [q.x + q.u * r, y, q.z + q.v * r]
      for (let f = 1; f < course.length; f++) {
        const [y, r] = course[f - 1],
          [h, d, c = cast, m = enamel] = course[f]
        const v = Math.hypot(h - y, d - r)
        const length = j < n ? ((r + d) * 0.25 * PI) / n : i % 2 ? width * 2 : depth * 2
        F.quad(p(a, y, r), p(b, y, r), p(b, h, d), p(a, h, d), c, m, length, v)
        if ((r === d && h === y) || !F.relief) continue
        const normal = ({ u, v }) => [u * (h - y), r - d, v * (h - y)]
        F.soften(normal(a), normal(b), normal(b), normal(a))
      }
      k++
    }
}
export function cabin(F) {
  const fine = F.joinery,
    mid = F.relief
  const y = deck,
    rail = y + 0.856
  const e = mid ? 4 : 2
  const B = C.brass,
    G = C.gold,
    b = C.ocean,
    cream = C.ivory
  const lip = (a, b, w, col, m = 0) => F.beam(a, b, w, col, m)
  // Centre pivot hung on two tapered arms, clear of the axle.
  for (let h of [-1, 1]) {
    const z = h * 0.957
    F.rod([0, 0, z - 0.212], [0, 0, z + 0.212], 0.254, C.steel, t, mid ? 10 : 6, true)
    if (mid) F.rod([0, 0, z + 0.221 * h], [0, 0, z + 0.283 * h], 0.293, B, g, 13, true)
    for (let side of [-1, 1]) lip([0, 0, z], [side * 1.38, -0.481, z], 0.137, C.enamel)
  }
  const sheet = [
    [y - 0.141, 0.281],
    [y - 0.09, 0.394, C.gun, t],
    [y + 0.068, 0.473],
    [y + 0.131, 0.483, G, g],
    [rail - 0.114, 0.525],
    [rail - 0.034, 0.513, cream],
    [rail, 0.559, B, g],
    [rail + 0.041, 0.552, G, g],
    [rail + 0.044, 0.489, B, g],
  ]
  const top = [
    [-0.741, 0.581, C.cream],
    [-0.699, 0.657, C.brass, g],
    [-0.649, 0.633, B, g],
    [-0.548, 0.602],
    [-0.529, 0.556, C.cream],
    [-0.41, 0.389],
    [-0.347, 0.074],
    [-0.316, 0],
  ]
  coachwork(F, mid ? sheet : [sheet[0], sheet[1], sheet[4], sheet[6]], e)
  coachwork(F, mid ? top : [top[0], top[2], top[5], top[7]], e)
  F.box(0, y - 0.07, 0, 3.386, 0.162, 2.184, C.slate, t)
  F.box(0, -0.506, 0, 2.783, 0.378, 1.621, cast, enamel)
  F.box(0, -0.682, 0, 3.533, 0.062, 2.479, cream, M.cloud)
  if (fine) {
    // Overlapping panelling on the inside of the sill.
    coachwork(
      F,
      [
        [rail, 0.457],
        [rail - 0.094, 0.438, C.spruce, 0],
        [y, 0.341, C.wood, M.wood],
      ],
      4,
    )
    coachwork(
      F,
      [
        [y + 0.212, 0.486],
        [y + 0.245, 0.498, B, g],
      ],
      4,
    )
    coachwork(
      F,
      [
        [rail - 0.166, 0.524],
        [rail - 0.144, 0.529, C.cream],
      ],
      4,
    )
    F.box(0, y - 0.026, 0, 3.178, 0.047, 2.293, C.gun, M.rubber)
    for (let i = -9; i <= 9; i++) {
      const x = i * 0.18
      F.box(
        x,
        y + 0.017,
        0,
        0.174,
        0.034,
        abs(i) === 9 ? 1.986 : 2.127,
        i % 2 ? 0x995a35 : 0x8e4b2d,
        M.wood,
      )
      for (let d of [-1, 1]) {
        F.tube(x, y + 0.034, d * 0.882, 0.012, 0.003, C.gun, t, 6)
      }
    }
    for (let z of [-0.562, 0.48]) {
      F.box(0, y - 0.162, z, 2.956, 0.118, 0.118, C.black, t)
      for (let i of [-1, 1]) F.box(i * 1.38, y - 0.196, z, 0.199, 0.15, 0.136, C.gun, t)
    }
  }
  for (let f of [-1, 1]) {
    const zAxis = f * 1.241
    for (let a of [-1, 1]) {
      let x = a * 1.363
      F.rod([x, rail, zAxis], [x, -0.673, zAxis], 0.051, cast, enamel, fine ? 9 : 4, false)
      if (mid) {
        F.rod([a * 0.594, rail, zAxis], [a * 0.594, -0.682, zAxis], 0.033, B, g, fine ? 8 : 4, false)
        lip([x, rail - 0.071, zAxis], [x, y + 0.092, zAxis * 0.958], 0.069, B, g)
        const center = a * 0.954,
          z = zAxis + f * 0.046
        F.box(center, y + 0.389, z, 0.611, 0.397, 0.031, cast, enamel)
        F.box(center, y + 0.414, z + f * 0.016, 0.428, 0.228, 0.018, B, g)
        F.box(center, y + 0.414, z + f * 0.028, 0.39, 0.186, 0.02, b)
        if (fine) {
          for (let s of [-1, 1]) {
            F.rod([a * 1.363, rail + 0.035, zAxis], [a * 1.363, rail + 0.107, zAxis], 0.066, C.gold, g, 10)
            F.box(center, y + 0.414 + 0.142 * s, z + f * 0.032, 0.389, 0.012, 0.021, C.gold, g)
            F.box(a * 0.594, y + 0.392 + 0.197 * s, z, 0.12, 0.049, 0.043, C.gold, g)
          }
          for (let i = 0; i < 4; i++) {
            const h = (tau * i) / 4,
              o = (tau * (i + 0.5)) / 4
            const p = (r, t) => [center + 1.48 * r * cos(t), y + 0.414 + r * sin(t), z + 0.042 * f]
            F.quad(p(0.077, h), p(0.032, o), p(0.077, h + PI * 0.5), p(0, h), G, g)
          }
          for (let s of [-1, 1]) {
            const o = f * 0.025
            F.box(x + s * 0.012, -0.849, zAxis, 0.111, 0.164, 0.069, B, g)
            F.box(x + s * 0.012, -0.934, zAxis, 0.096, 0.023, 0.081, C.gold, g)
          }
        }
        // Corner sash and an eye-level brass handrail.
        F.rod(
          [a * 1.832, rail, f * 0.774],
          [a * 1.842, -0.709, f * 0.774],
          0.052,
          cast,
          enamel,
          fine ? 9 : 4,
          false,
        )
        if (fine) {
          const curve = (i, h) => [a * (1.332 + 0.492 * sin(i)), h, f * (0.763 + 0.492 * cos(i))]
          for (let j = 0; j < 5; j++)
            lip(curve((PI * j) / 10, -0.934), curve((PI * (j + 1)) / 10, -0.934), 0.032, G, g)
          for (let u of [-0.769, -0.744]) {
            lip(curve(0, u), [a * 0.422, u, zAxis], 0.072, cast, enamel)
          }
          F.box(a * 1.807, rail + 0.019, f * 0.642, 0.07, 0.107, 0.21, B, g)
          for (let u of [rail - 0.226, rail - 0.301]) {
            F.box(a * 1.704, u, f * 0.583, 0.046, 0.027, 0.205, C.cream, M.wood)
          }
        }
      }
    }
    if (mid) {
      const z = f * 1.292
      F.box(0, y + 0.429, z, 1.061, 0.779, 0.058, cast, enamel)
      F.box(0, y + 0.428, z + 0.039 * f, 0.733, 0.388, 0.052, B, g)
      F.board(0, y + 0.428, z + 0.069 * f, 0.687, 0.341, tickets.number, f, M.plaque)
      F.box(0, -0.824, zAxis, 2.66, 0.172, 0.086, cast, enamel)
      F.box(0, -0.921, zAxis, 2.61, 0.037, 0.091, G, g)
      if (fine) {
        for (let e of [-1, 1]) {
          F.box(e * 0.527, y + 0.481, z + 0.045 * f, 0.034, 0.719, 0.035, C.cream)
          F.box(e * 0.488, rail - 0.117, z + 0.067 * f, 0.079, 0.206, 0.045, C.brass, g)
          F.rod(
            [e * 0.488, rail - 0.186, z + 0.117 * f],
            [e * 0.488, rail - 0.042, z + 0.117 * f],
            0.015,
            C.gold,
            g,
            7,
          )
          F.box(e * 0.687, rail - 0.127, z - 0.161 * f, 0.347, 0.171, 0.089, C.cream)
          F.board(e * 0.687, rail - 0.128, z - 0.211 * f, 0.319, 0.142, tickets.latch, -f, M.print)
        }
        F.box(0, rail - 0.003, z - 0.07 * f, 1.028, 0.081, 0.104, C.wood, M.wood)
        for (let i = -5; i <= 5; i++) F.box(i * 0.228, -0.831, zAxis + 0.041 * f, 0.041, 0.046, 0.037, G, g)
        F.box(0, -0.816, zAxis - 0.137 * f, 0.889, 0.184, 0.036, C.spruce)
        F.board(0, -0.816, zAxis - 0.163 * f, 0.868, 0.167, tickets.sunwheel, -f, M.backlit)
        F.bulbs([-1.387, -0.616, 1.415 * f], [1.387, -0.616, 1.415 * f], 9, 0.048, C.bulb, 0, 0.719)
      } else for (let i = -1; i <= 1; i++) F.bulb([i * 1.184, -0.621, 1.426 * f], 0.087, C.bulb, 0, 0.814)
    }
    const x = f * 1.84
    if (mid) F.box(x, -0.846, 0, 0.081, 0.211, 1.491, cast, enamel)
    if (fine) {
      F.rod([x, rail + 0.061, -0.778], [x, rail + 0.061, 0.778], 0.044, C.brass, g, 8)
      F.box(x, -0.958, 0, 0.07, 0.021, 1.484, C.gold, g)
      F.box(x + f * 0.047, y + 0.423, 0, 0.061, 0.386, 1.293, C.cream, 0)
      for (let s of [-1, 1]) F.box(x + f * 0.077, y + 0.428, s * 0.53, 0.061, 0.324, 0.044, B, g)
      F.origin(x + f * 0.084, y + 0.429, 0, f * PI * 0.5)
      F.board(0, 0, 0.007, 0.826, 0.264, tickets.oaks, 1, M.backlit)
      F.origin(0, 0, 0)
    }
    if (mid) {
      // Two inward-facing upholstered benches, including the edge
      // piping and vertical flutes of the stitched leather back.
      F.box(f * 1.322, y + pew - 0.167, 0, 0.611, 0.273, 1.754, C.wood, M.wood)
      F.box(f * 1.306, y + pew - 0.046, 0, 0.643, 0.113, 1.774, 0x7c311b, M.leather)
      F.box(f * 1.61, y + 0.619, 0, 0.149, 0.606, 1.598, 0x6f2018, M.leather)
      if (fine) {
        for (let i = -6; i <= 6; i++) {
          const z = i * 0.118
          F.rod([f * 1.554, y + 0.522, z], [f * 1.617, y + 0.914, z], 0.073, 0x852d1e, M.leather, 7, true)
          F.box(f * 1.283, y + pew + 0.018, z, 0.574, 0.028, 0.113, 0x963f2d, M.leather)
        }
        for (let i of [-1, 1]) F.box(f * 1.302, y + 0.173, i * 0.783, 0.379, 0.311, 0.112, C.oak, M.wood)
        F.rod([f * 1.017, y + 0.406, -0.893], [f * 1.017, y + 0.406, 0.893], 0.014, C.gold, g, 7)
      }
    }
  }
  if (fine) {
    F.box(0, -0.727, 0, 1.034, 0.053, 0.586, C.brass, g)
    F.box(0, -0.769, 0, 0.904, 0.057, 0.442, C.cream, M.lit)
    for (let z of [-1, 1])
      for (let i = 0; i < 7; i++) F.box((i - 3) * 0.325, -0.71, z * 0.716, 0.026, 0.02, 0.74, C.oak, M.wood)
  }
}
