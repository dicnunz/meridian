// Prefabricated viewing decks on the shaded side of the express lines.
import { ground } from './land.js'
const graphite = 0x343f47,
  blue = 0x25353d,
  frost = 0xd8e0e2,
  clay = 0xaf6549,
  ivory = 0xe9e5d7,
  copper = 0xb88454,
  oak = 0xab7351,
  grey = 0x838686,
  dark = 0x1c272c,
  light = 0xffe1ae,
  teal = 0x69c2bb
const signs = [-1, 1]
export function railLift(B, d, full) {
  const foot = ground(d.x, d.z) + 0.313
  const height = d.top - foot
  B.origin(d.x, foot, d.z)
  for (const k of signs) {
    B.box(k * 2.32, height * 0.5, -1.862, 1.12, height + 14, 1.112, frost, 15)
    B.box(k * 2.331, height * 0.5, -1.627, 0.784, height + 14, 1.11, graphite, 15)
    B.box(k * 2.321, height * 0.5, -1.067, 0.147, height + 14, 0.131, d.colour, 7)
  }
  B.box(7.31, height * 0.5, -2.98, 4.817, height + 8, 5.14, graphite, 15)
  B.box(4.878, height * 0.5, -3.17, 0.56, height + 4, 3.191, frost, 15)
  B.box(4.329, height * 0.5, -3.17, 0.533, height + 4, 1.19, d.colour, 7)
  B.box(6.648, height * 0.5, -0.366, 0.381, height + 4, 0.183, light, 7)
  B.box(0, -3, 0, 18.421, 6, 7.46, graphite, 15)
  B.box(0, 0.017, 0, 18.418, 0.036, 7.411, grey, 48)
  if (full) approach(B, d, foot)
  const ribs = Math.ceil(height / 31)
  for (let j = 1; j < ribs; j++) {
    const y = (j * height) / ribs
    B.box(2.802, y, -3.184, 11.36, 0.706, 1.482, graphite, 15)
    B.box(4.44, y - 0.448, -3.767, 8.841, 0.206, 0.623, d.colour, 7)
    if (!full) continue
    for (const k of signs) {
      B.beam([k * 2.43, y - 0.42, -2.986], [k * 2.43, y - 3.91, -1.84], 0.423, frost, 79)
      B.box(k * 2.421, y, -2.281, 1.411, 2.43, 1.774, blue)
      B.box(k * 2.548, y, -1.301, 1.099, 0.131, 0.261, light, 7)
    }
  }
  const step = height / ribs
  for (let i = 1; i < ribs; i++) {
    B.box(7.311, step * i, -2.98, 5.14, 1.641, 5.64, d.colour, 15)
    if (!full) continue
    B.box(7.329, step * i + 0.931, -2.78, 5.279, 0.164, 6.432, blue)
    for (let j = 0; j < 4; j++) {
      B.box(4.066, step * i + 1.351 + j * 0.745, -3.17, 0.611, 0.131, 3.023, ivory, 15)
    }
  }
  // Open vestibule at the foot of the glass elevator.
  B.box(0, 4.448, -0.25, 18.264, 0.57, 7.64, graphite, 15)
  B.box(0, 4.74, -0.25, 18.45, 0.18, 7.74, d.colour, 79)
  B.box(0, 4.112, -3.948, 17.747, 0.102, 0.11, light, 7)
  B.box(0, 4.105, 3.471, 17.743, 0.113, 0.103, light, 7)
  for (let k of signs) {
    B.box(k * 7.864, 2.111, -2.39, 0.481, 4.26, 0.53, frost, 15)
    B.box(k * 7.864, 2.111, 2.39, 0.481, 4.26, 0.53, frost, 15)
    B.box(k * 6.036, 0.494, -3.62, 0.451, 0.988, 0.427, blue, 15)
    B.box(k * 6.036, 0.924, -3.62, 0.471, 0.167, 0.447, light, 7)
    B.box(k * 6.036, 1.06, -3.62, 0.47, 0.106, 0.432, blue)
    B.box(k * 2.52, 1.33, -2.47, 0.347, 0.436, 0.224, blue)
    B.box(k * 2.52, 1.39, -2.596, 0.199, 0.073, 0.038, teal, 7)
    B.box(k * 4.86, 1.48, 3.433, 4.48, 2.88, 0.159, grey, 16)
    B.box(k * 4.86, 3.28, 3.433, 4.451, 0.41, 0.165, d.colour, 7)
  }
  B.box(0, 3.409, -2.73, 5.653, 1.04, 0.319, dark, 15)
  B.box(0, 2.879, -2.778, 5.479, 0.062, 0.357, light, 7)
}
function foundation(B, d) {
  // A continuous cavity through the deck for the lift car.
  const tile = (x1, x2, z1, z2) => {
    B.box((x1 + x2) / 2, -1.48, (z1 + z2) / 2, x2 - x1, 2.92, z2 - z1, graphite, 15)
    B.box((x1 + x2) / 2, -0.044, (z1 + z2) / 2, x2 - x1, 0.088, z2 - z1, 0xa4a09a, 83)
  }
  tile(-65.71, -2.83, -9.34, 53.02)
  tile(2.83, 52.21, -9.34, 53.02)
  tile(-2.83, 2.83, -9.34, -3.116)
  tile(-2.83, 2.83, 2.173, 53.02)
  B.box(0, -0.177, 1.971, 5.71, 0.338, 0.56, blue)
  for (let i = -3; i <= 2; i++) {
    const x = i * 18 + 2
    B.box(x, -3.479, 21.41, 1.477, 2.114, 68.1, grey, 15)
    B.beam([x, -3.59, -8.51], [x, -36.64, 63.782], 1.711, frost, 15)
    B.beam([x, -3.59, 13.11], [x, -36.64, 63.782], 0.852, grey, 15)
    B.beam([x, -3.59, 42.11], [x, -36.64, 63.782], 1.343, graphite, 15)
    B.box(x, -37.17, 63.777, 2.738, 9.62, 2.14, blue, 15)
  }
  for (let k of signs) {
    const x = k > 0 ? 52.06 : -65.56
    B.box(x, -1.362, 21.89, 0.683, 2.739, 62.47, d.colour, 79)
    B.box(x, -0.48, 21.89, 0.744, 0.166, 62.441, light, 7)
    B.box(x, -2.759, 21.89, 0.756, 0.323, 62.432, ivory, 79)
  }
  B.box(-6.77, -1.366, -9.41, 118.044, 2.743, 0.817, d.colour, 79)
  B.box(-6.77, -0.519, -9.41, 118.023, 0.258, 0.86, light, 7)
  B.box(0, 4.529, -0.554, 6.22, 0.511, 4.67, graphite, 15)
  B.box(0, 4.262, 1.554, 6.17, 0.086, 0.223, light, 7)
  B.box(0, 5.181, -2.381, 6.246, 1.264, 0.921, blue)
  for (let k of signs) B.box(2.471 * k, 1.955, 0, 0.688, 4, 4.26, blue, 15)
}
function barrier(B, a, b, c, e, n, accent) {
  const h = (x, y) => [a + ((c - a) * x) / n, y, b + ((e - b) * x) / n]
  for (let i = 0; i < n; i++) {
    B.beam(h(i, 0.062), h(i + 1, 0.062), 0.136, graphite)
    B.beam(h(i, 0.172), h(i + 1, 0.172), 0.073, accent, 7)
    B.beam(h(i, 0.245), h(i + 1, 0.245), 0.069, grey, 79)
    B.beam(h(i, 0.514), h(i + 1, 0.514), 0.027, grey, 79)
    B.beam(h(i, 0.828), h(i + 1, 0.828), 0.035, grey, 79)
    B.beam(h(i, 1.273), h(i + 1, 1.273), 0.113, copper, 79)
    B.beam(h(i, 0.079), h(i, 1.263), 0.098, graphite, 15)
  }
}
function seat(B, x, z) {
  for (const k of signs) {
    B.box(x + k * 3.32, 0.211, z, 0.31, 0.411, 0.59, graphite, 15)
    B.box(x + k * 3.324, 0.494, z - 0.291, 0.078, 0.872, 0.118, grey, 79)
  }
  B.box(x, 0.344, z, 7.316, 0.116, 0.639, graphite, 15)
  for (let j = 0; j < 5; j++) B.box(x, 0.456, z - 0.244 + j * 0.127, 7.324, 0.093, 0.117, oak, 1)
  for (let j = 0; j < 3; j++)
    B.box(x, 0.623 + j * 0.136, z - 0.326 - j * 0.013, 7.331, 0.121, 0.087, oak, 1)
  for (let k = -3; k <= 3; k += 2) {
    B.beam([x + k * 1.034, 0.422, z + 0.244], [x + k * 1.034, 0.698, z + 0.24], 0.05, graphite)
    B.beam([x + k * 1.034, 0.698, z + 0.24], [x + k * 1.034, 0.757, z - 0.31], 0.05, graphite)
    B.box(x + k * 1.034, 0.722, z - 0.041, 0.077, 0.071, 0.672, copper, 79)
  }
}
function planting(B, x, z, n) {
  B.box(x, 0.348, z, 6.353, 0.712, 2.2, graphite, 15)
  B.box(x, 0.683, z, 6.393, 0.153, 2.238, ivory, 14)
  B.box(x, 0.731, z, 6.121, 0.112, 1.951, 0x453222)
  B.box(x, 0.231, z + 1.122, 5.732, 0.066, 0.038, light, 7)
  for (let j = 0; j < 90; j++) {
    const a = j * 2.3996
    const u = x + 2.88 * Math.sin(a * 2.22 + n),
      v = z + 0.843 * Math.cos(a * 1.141)
    const h = 0.977 + 0.21 * Math.cos(a * 1.73 + n) + 0.326 * Math.cos(a * 4.172)
    const pt = [u, 0.774, v],
      top = [u + 0.082 * Math.cos(a), h + 0.327, v + 0.102 * Math.sin(a)]
    B.beam(pt, top, 0.026, 0x6d7e46)
    for (let s = 0; s < 4; s++) {
      const t = s * 1.614 + a
      const dx = Math.sin(t),
        dz = Math.cos(t),
        r = 0.178 + 0.127 * Math.cos(a + t)
      const tip = [u + r * dx, 0.79 + r * 0.62 + 0.253 * Math.abs(Math.cos(a)), v + r * dz]
      B.quad(
        pt,
        [u + 0.137 * dx - 0.068 * dz, 0.89, v + 0.137 * dz + 0.068 * dx],
        tip,
        [u + 0.137 * dx + 0.068 * dz, 0.89, v + 0.137 * dz - 0.068 * dx],
        s % 2 ? 0x587437 : 0x718841,
      )
    }
    if (j % 3) B.tube(...top, 0.063, 0.178, n % 2 ? 0xb787de : 0xeac585, 14, 4, 0.022)
  }
}
function arcade(B, d) {
  for (let i = 0; i < 6; i++) {
    const x = -48 + 19 * i
    for (const z of [-5, 25.1]) {
      B.tube(x, 0, z, 0.38, 5.96, graphite, 15, 16, 0.25)
      B.tube(x, 0.08, z, 0.435, 0.446, grey, 79, 16)
      B.tube(x, 3.671, z, 0.353, 0.39, d.colour, 7, 16)
      for (let k of signs) {
        B.beam([x, 4.3, z], [x + 3.6 * k, 6.59, z], 0.293, ivory, 15)
        B.beam([x, 4.56, z], [x, 6.67, z + 2.86 * k], 0.216, grey, 15)
      }
    }
    seat(B, x, 34.38)
    planting(B, x, 22.7, i)
  }
  for (let z of [-5, 25.1]) {
    B.box(-6.772, 6.493, z, 117.714, 0.459, 0.796, graphite, 15)
    B.box(-6.772, 6.255, z, 117.688, 0.128, 0.259, light, 7)
  }
  for (let j = 0; j < 33; j++) {
    const u = -65.472 + j * 3.579
    B.box(u + 0.183, 6.886, 10.79, 0.242, 0.442, 42.36, graphite, 15)
    if (j < 32) {
      B.box(u + 1.972, 7.14, 10.41, 3.581, 0.148, 40.78, 0xccd2d6, 14)
      B.box(u + 1.972, 7.031, 10.41, 3.33, 0.112, 40.441, 0x9e7859, 1)
      if (j % 2 === 1) B.box(u + 1.972, 6.923, 10.41, 0.101, 0.171, 38.785, light, 7)
    }
  }
  for (const z of [-9.72, 30.856]) {
    B.box(-6.73, 7.244, z, 118.74, 1.13, 0.462, graphite, 15)
    B.box(-6.73, 7.451, z, 118.79, 0.409, 0.493, d.colour, 79)
    B.box(-6.73, 6.871, z, 118.814, 0.081, 0.562, light, 7)
  }
}
export function platform(B, d, fine) {
  B.origin(d.x, d.top, d.z)
  foundation(B, d)
  if (!fine) {
    B.box(-6.77, 7.11, 10.64, 118.51, 0.81, 40.68, graphite, 15)
    for (let x of [-48, -29, -10, 9, 28, 47])
      for (let z of [-5, 25.1]) B.box(x, 3.43, z, 0.49, 6.866, 0.48, ivory)
    return
  }
  barrier(B, -65.34, -9.128, 51.98, -9.128, 43, d.colour)
  barrier(B, 51.98, -9.128, 51.98, 52.714, 27, d.colour)
  barrier(B, 51.98, 52.714, -65.34, 52.714, 43, d.colour)
  if (d.line === 1 || d.line === 2) {
    barrier(B, -65.34, 52.714, -65.34, 13.878, 17, d.colour)
    barrier(B, -65.34, 9.122, -65.34, -9.128, 8, d.colour)
  } else barrier(B, -65.34, 52.714, -65.34, -9.128, 27, d.colour)
  for (let dz of [49.45, 31.87, 20.01]) {
    B.box(-6.821, 0.014, dz, 116.936, 0.024, 0.122, d.colour, 79)
    B.box(-6.821, 0.016, dz - 0.45, 116.936, 0.026, 0.069, ivory)
    for (let j = -32; j <= 25; j++) B.box(2 * j, 0.02, dz - 0.219, 0.311, 0.026, 0.091, ivory)
  }
  B.box(-6.821, 0.018, 50.66, 116.936, 0.026, 1.47, 0xb6a687, 16)
  for (let x = -63; x <= 50; x += 4) B.box(x, 0.029, 50.68, 2.007, 0.016, 1.398, 0xcca366, 16)
  arcade(B, d)
  B.box(0, 3.391, 15.72, 11.882, 3.981, 0.511, blue, 15)
  B.box(0, 5.483, 15.72, 12.096, 0.212, 0.734, d.colour, 79)
  B.box(0, 5.278, 15.72, 11.757, 0.111, 0.802, light, 7)
  for (let k of signs) {
    B.box(k * 5.316, 2.819, 15.72, 0.352, 5.681, 0.547, grey, 79)
    B.box(k * 5.316, 6.024, 15.72, 0.224, 1.96, 0.312, graphite, 15)
    B.box(k * 5.316, 1.096, 15.72, 0.391, 0.192, 0.624, d.colour, 7)
  }
}

// A paved approach connects the minor road to the lift lobby. Each tile
// follows the terrain survey at its own four corners.
function approach(B, d, groundLevel) {
  const sample = (u, v) => ground(d.x + u, d.z + v) - groundLevel
  const position = (u, v) => {
    const y = sample(u, v) + 0.051
    const f = Math.min(1, Math.max(0, (-v - 3.61) / 4.29))
    return [u, y * f + 0.035 * (1 - f), v]
  }
  for (let i = 0; i < 156; i++) {
    const v = -315.413 + 2 * i
    const slab = (l, r, c, m) =>
      B.quad(position(l, v), position(r, v), position(r, v + 2), position(l, v + 2), c, m, r - l, 2)
    slab(-2.41, 2.41, i % 5 ? 0xa1a29a : 0xadada9, 48)
    for (let k of signs) {
      slab(k * 2.41, k * 2.671, i % 11 ? 0x6c746f : d.colour, 15)
      slab(k * 2.671, k * 2.779, ivory, 14)
      slab(k * 2.779, k * 3.41, grey, 48)
    }
  }
  for (let k of signs) {
    for (let i = 0; i <= 16; i++) {
      let x = 3.12 * k,
        z = -14 - 18 * i,
        h = sample(x, z) + 0.03
      B.box(x, h + 0.441, z, 0.212, 1.05, 0.216, blue, 15)
      B.box(x, h + 0.956, z, 0.224, 0.166, 0.223, light, 7)
      B.box(x, h + 1.058, z, 0.249, 0.041, 0.252, graphite)
      if (i % 4) continue
      B.tube(x, h + 0.8, z, 0.116, 3.871, blue, 15, 10, 0.074)
      B.box(x, h + 4.44, z, 0.18, 0.227, 0.173, d.colour, 7)
      B.beam([x, h + 4.53, z], [x - 0.684 * k, h + 4.94, z], 0.149, graphite, 15)
      B.box(x - 1.241 * k, h + 4.98, z, 1.338, 0.132, 0.346, blue)
      B.box(x - 1.241 * k, h + 4.896, z, 1.227, 0.061, 0.287, light, 7)
    }
  }
}
