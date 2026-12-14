import { Batch } from './batch.js'
import {
  craft,
  throat,
  rim,
  shell,
  milk,
  blue,
  slate,
  enamel,
  carbon,
  soot,
  amber,
  ice,
  copper,
  orange,
  nickel,
  brass,
} from './shuttle.js'
import { south, lock, lounges } from './south.js'

const { abs, sin, cos, PI, hypot, sqrt } = Math
const tau = PI * 2,
  both = [-1, 1]
const warm = 0xffd491,
  paint = 0x395663,
  leather = 0x3e6b6f,
  oak = 0xaa7447,
  cloud = 0xd2d0c6,
  dove = 0xcccbba,
  glass = 0x305369,
  cool = 0xcef2ff
const top = (x) => 19.96 - 8.531 * (x / 48) ** 2

function room(b) {
  // Leave one uninterrupted well for the moving cradle. The glass horizon
  // at the other end looks down the axis of the entire cylinder.
  b.box(0, -0.462, -9.95, 97.5, 0.92, 28.9, 0x878784, 1)
  for (const s of both) {
    b.box(s * 29.483, -0.462, 17.84, 38.534, 0.92, 26.686, 0x878784, 1)
    b.box(s * 49.116, 5.17, 3.1, 1.102, 13.75, 55.098, shell, 2)
    for (let k = 0; k < 9; k++) {
      const z = -21.13 + k * 6.076
      b.box(s * 48.566, 1.49, z, 0.058, 2.992, 5.87, slate, 17)
      b.box(s * 48.339, 0.911, z, 0.17, 0.22, 5.93, enamel, 5)
      b.box(s * 48.366, 4.337, z, 0.38, 2.15, 5.61, glass, 8)
      b.box(s * 48.218, 3.17, z, 0.71, 0.138, 5.989, nickel, 5)
      b.box(s * 48.114, 3.226, z, 0.11, 0.096, 5.481, amber, 6)
      b.box(s * 48.331, 5.68, z, 0.651, 0.354, 5.849, carbon)
      for (let j = 0; j < 4; j++)
        b.box(s * 48.101, 4.45, z + (j - 1.5) * 1.113, 0.18, 2.451, 0.065, carbon, 5)
      b.box(s * 48.318, 8.611, z, 0.631, 5.135, 5.931, enamel, 2)
      for (let j = -2; j <= 2; j++) b.box(s * 47.897, 7.21 + j * 0.151, z, 0.241, 0.086, 5.7, slate)
    }
    b.box(s * 46.707, 10.44, 3.518, 3.61, 1.37, 55.27, carbon, 2)
    b.box(s * 44.913, 10.01, 3.518, 0.06, 0.114, 55.37, ice, 7)
    b.box(s * 46.316, 9.803, 3.518, 2.748, 0.168, 55.28, enamel, 5)
    for (let j = 0; j < 12; j++) b.box(s * 46.608, 9.694, -21.621 + 4.453 * j, 1.47, 0.112, 3.11, warm, 6)
    for (let k = 0; k < 8; k++) {
      const x = s * (3 + 6 * k)
      const h = top(x)
      b.box(x, 1.118, 30.322, 5.94, 3.282, 1.217, slate, 17)
      b.box(x, 0.178, 29.672, 5.97, 0.34, 0.26, soot, 5)
      b.box(x, 0.43, 29.626, 5.97, 0.08, 0.143, amber, 6)
      b.box(x, h * 0.5, 31.113, 6.014, h, 1.671, dove, 2)
      b.box(x, h - 0.926, 30.238, 5.84, 3.136, 0.319, nickel, 17)
      b.box(x, h - 2.545, 30.019, 5.986, 0.169, 0.271, carbon)
      b.box(x, h - 2.66, 29.88, 5.769, 0.064, 0.13, ice, 7)
      b.box(s * (6 + k * 6), h * 0.47, 30.018, 0.337, h * 0.957, 0.586, carbon, 5)
      if (k >= 2) {
        b.box(x, 6.29, 29.84, 5.742, 6.726, 0.613, cloud, 2)
        b.box(x, 6.54, 29.397, 5.403, 3.81, 0.369, carbon, 17)
        b.box(x, 6.54, 29.114, 4.97, 2.995, 0.189, glass, 8)
        b.box(x, 4.06, 29.29, 5.494, 0.068, 0.21, copper, 5)
        b.box(x, 8.642, 29.17, 5.62, 0.081, 0.41, warm, 6)
        for (let u of [-1.181, 1.181]) b.box(x + u, 6.54, 29.037, 0.16, 3.411, 0.242, enamel)
      }
    }
  }
  // Ribbed barrel vault, open at the north end. The roof panels follow
  // the arch rather than stepping through a stack of horizontal slabs.
  const arch = (x, z, y = 0) => [x, y + top(x), z]
  for (let j = -12; j < 12; j++) {
    let x = j * 4.06,
      w = x + 4.06
    b.quad(arch(x, -24.4), arch(w, -24.4), arch(w, 31.85), arch(x, 31.85), cloud, 17, 4.06, 56.25)
    b.beam(arch(x, -24.4, -0.026), arch(x, 31.831, -0.026), 0.189, slate, 5)
    if (j === 0 || j === -1 || Math.abs(j + 0.5) % 3 === 1.5) {
      b.beam(arch(x + 2.032, -24.18, -0.739), arch(x + 2.032, 30.29, -0.739), 0.597, carbon, 5)
      b.beam(arch(x + 2.032, -24.19, -1.05), arch(x + 2.032, 30.31, -1.05), 0.337, ice, 7)
      for (let i = 0; i < 6; i++) {
        const z = i * 9.075 - 22.162
        b.beam(arch(x + 0.361, z, -0.112), arch(w - 0.361, z, -0.112), 0.621, warm, 6)
      }
    }
  }
  for (let i = 0; i <= 6; i++) {
    const z = i * 9.076 - 24.031
    for (let j = -12; j < 12; j++) {
      const x = j * 4.059,
        r = x + 4.059
      for (const h of [-0.54, -2.237]) {
        b.beam(arch(x, z, h), arch(r, z, h), 0.616, shell, 5)
        b.beam(arch(x, z - 0.298, h), arch(r, z - 0.298, h), 0.081, slate, 5)
        b.beam(arch(x, z + 0.298, h), arch(r, z + 0.298, h), 0.081, slate, 5)
      }
      for (let j = 0; j < 2; j++) {
        const left = x + 2.029 * j,
          right = left + 2.029
        b.beam(arch(left, z, -0.573), arch(right, z, -2.187), 0.18, enamel, 5)
        b.beam(arch(right, z, -0.573), arch(right, z, -2.187), 0.11, slate, 5)
      }
      if (i === 0) {
        b.beam(arch(x, z, -2.5), [x, abs(x) < 0.1 ? 5.21 : 0, z], 0.137, nickel, 5)
        if (abs(x) < 0.1) continue
        b.beam([x, 6, z], arch(x, z, -2.5), 0.223, slate, 5)
      }
    }
    for (const s of both) {
      b.box(s * 47.982, 5.116, z, 1.31, 10.2, 1.247, enamel, 2)
      b.box(s * 47.305, 4.311, z, 0.134, 8.476, 0.934, slate, 5)
      b.box(s * 47.221, 6.884, z, 0.041, 3.293, 0.233, ice, 7)
      b.beam([s * 47.705, 5.719, z], [s * 38.143, top(38.143) - 2.279, z], 0.633, shell, 5)
      b.beam([s * 47.56, 5.822, z - 0.348], [s * 38.22, top(38.143) - 2.308, z - 0.348], 0.107, copper, 5)
      b.beam([s * 47.36, 6.894, z], [s * 44.516, 8.664, z], 0.53, enamel)
    }
  }
}
function barrier(b, x, z, length, angle = 0) {
  b.origin(x, 0, z, angle)
  const n = Math.ceil(length / 2.031)
  b.box(0, 0.046, 0, length, 0.096, 0.22, soot, 5)
  b.box(0, 0.127, 0, length, 0.081, 0.157, nickel, 5)
  b.box(0, 0.941, 0, length, 0.041, 0.049, carbon, 5)
  b.box(0, 1.067, 0, length, 0.098, 0.135, oak, 4)
  for (let i = 0; i <= n; i++) {
    const u = length * (i / n - 0.5)
    b.box(u, 0.54, 0, 0.052, 0.97, 0.092, slate, 5)
    b.box(u, 0.996, 0, 0.048, 0.113, 0.053, nickel, 5)
    b.box(u, 0.176, 0, 0.173, 0.28, 0.147, enamel, 5)
    if (i === 0 || i === n) b.box(u, 0.555, 0, 0.132, 1.157, 0.164, carbon, 5)
  }
  for (let d = 0; d < 5; d++) b.box(0, 0.241 + 0.144 * d, 0, length, 0.012, 0.012, nickel, 5)
  b.origin(0, 0, 0)
}

function windowWall(b) {
  for (let s of both) {
    barrier(b, s * 25.17, -23.772, 46.42)
    b.box(s * 25.207, 0.044, -24.026, 46.89, 0.37, 0.39, carbon, 5)
    b.box(s * 25.267, 0.156, -23.816, 46.63, 0.115, 0.183, warm, 6)
    b.box(s * 25.082, 6.084, -24.05, 47.48, 0.218, 0.318, slate, 5)
    b.box(s * 25.082, 5.982, -23.928, 47.48, 0.046, 0.095, ice, 7)
    for (let j = 1; j <= 5; j++) {
      const x = s * j * 8.117
      b.box(x, 2.778, -24.059, 0.527, 5.672, 0.537, shell, 5)
      b.box(x, 6.086, -23.947, 0.688, 0.662, 0.731, slate, 5)
      b.box(x, 6.086, -23.552, 0.396, 0.396, 0.081, copper)
      b.beam([x, 0.08, -24.238], [x - s * 4.076, 12.11, -24.238], 0.168, nickel, 5)
    }
    b.box(2.047 * s, 3.1, -24.093, 0.27, 6.433, 0.634, shell, 5)
    b.box(s * 1.893, 3.117, -24.136, 0.064, 6.213, 0.29, ice, 7)
  }
  b.box(0, 4.896, -24.01, 4.052, 2.697, 0.571, slate, 2)
  b.box(0, 4.056, -23.674, 4.04, 0.866, 0.109, carbon)
  b.quad(
    [-1.976, 3.688, -23.605],
    [1.976, 3.688, -23.605],
    [1.976, 4.431, -23.605],
    [-1.976, 4.431, -23.605],
    milk,
    35,
  )
  b.box(0, 3.531, -23.722, 4.118, 0.062, 0.191, amber, 6)
  b.box(0, -0.365, -27.528, 4.142, 0.724, 7.411, slate, 2)
  for (let s of both) barrier(b, s * 1.91, -27.04, 5.981, PI / 2)
}

function portal(b) {
  const ring = (z, r, w, h, c, m = 5) => rim(b, 0, lock.y, z, r, w, h, c, m, 72)
  // Layered steel hatch with two interlocked door leaves and mounting dogs.
  ring(26.83, 8.632, 10.43, 3.171, slate, 2)
  ring(26.327, 9.788, 10.231, 0.57, shell)
  ring(26.222, 9.807, 9.907, 0.111, orange)
  ring(26.338, 8.248, 9.246, 0.543, enamel)
  ring(26.171, 8.597, 8.954, 0.272, carbon)
  ring(26.095, 8.687, 8.761, 0.081, ice, 7)
  ring(26.078, 8.197, 8.479, 1.041, shell)
  ring(26.131, 8.124, 8.196, 0.83, copper)
  ring(25.978, 8.323, 8.374, 0.148, amber, 6)
  ring(27.04, 7.844, 8.417, 1.23, carbon, 17)
  throat(b, 0, lock.y, 28.099, 8.1, 0.001, 0.0, paint, 10, 72)
  for (let j = 0; j < 48; j++) {
    const a = (tau * (j + 0.5)) / 48
    const p = (r, z, t = a) => [r * cos(t), lock.y + r * sin(t), z]
    b.beam(p(9.19, 26.368), p(9.823, 26.247), 0.339, j % 4 ? carbon : orange, 5)
    b.beam(p(9.359, 26.201), p(9.701, 26.122), 0.168, j % 4 ? nickel : amber, j % 4 ? 5 : 6)
    b.beam(p(8.121, 26.912), p(8.113, 28.017), 0.086, nickel, 5)
    if (j % 4 === 0) {
      b.beam(p(10.211, 26.897), p(10.513, 29.981), 0.87, slate, 2)
      b.beam(p(10.47, 26.965), p(10.649, 29.986), 0.441, enamel, 5)
    }
    b.beam(p(7.867, 28.023), p(0.578, 28.023), 0.081, slate, 5)
  }
  for (const s of both) {
    b.box(s * 11.962, 5.554, 27.497, 2.114, 13.012, 4.965, slate, 2)
    b.box(s * 11.682, 5.4, 24.931, 0.857, 10.723, 0.238, soot)
    for (let j = 0; j < 11; j++) {
      const y = 0.59 + j * 0.936
      b.box(s * 11.681, y, 24.731, 0.612, 0.716, 0.231, j < 7 ? 0xff862c : 0x6c4936, j < 7 ? 6 : 5)
    }
    b.box(s * 11.739, 10.94, 24.999, 2.584, 0.571, 1.376, milk, 5)
    b.box(s * 11.718, 11.61, 25.536, 2.77, 0.804, 1.271, carbon)
    b.quad(
      [s * 11.742 + 1.208, 11.278, 24.863],
      [s * 11.742 - 1.208, 11.278, 24.863],
      [s * 11.742 - 1.208, 11.923, 24.863],
      [s * 11.742 + 1.208, 11.923, 24.863],
      milk,
      36,
    )
  }
  // Suspended departures board and its twin inspection lamps.
  b.box(0, 15.31, 25.976, 18.672, 2.248, 0.656, carbon)
  b.box(0, 15.343, 25.599, 18.793, 2.241, 0.141, nickel, 5)
  b.quad(
    [9.204, 14.39, 25.505],
    [-9.204, 14.39, 25.505],
    [-9.204, 16.228, 25.505],
    [9.204, 16.228, 25.505],
    milk,
    32,
  )
  b.box(0, 14.162, 25.831, 18.33, 0.061, 0.27, amber, 6)
  for (let s of both) b.box(s * 8.721, 17.624, 26.087, 0.218, 3.604, 0.51, slate, 5)
}
function well(b) {
  b.box(0, -4.633, 17.482, 20.422, 0.646, 27.123, slate, 18)
  b.box(0, -2.383, 4.672, 20.633, 4.786, 0.417, slate, 2)
  b.box(0, 0.046, 4.637, 20.547, 0.131, 0.264, orange, 12)
  for (let s of both) {
    b.box(s * 10.346, -2.22, 17.83, 0.493, 4.191, 26.524, carbon, 17)
    for (let y = 0; y < 4; y++)
      b.box(s * 10.076, -3.94 + y, 17.842, 0.193, 0.161, 26.3, y === 3 ? amber : nickel, y === 3 ? 6 : 5)
    b.box(s * 10.391, 0.056, 17.483, 0.39, 0.131, 26.126, carbon, 12)
    b.box(s * 1.381, -2.347, 16.79, 0.627, 4.293, 22.862, carbon, 2)
    b.box(s * 1.381, -0.317, 16.791, 0.719, 0.265, 22.847, nickel, 5)
    b.box(s * 1.381, -0.217, 16.791, 0.511, 0.148, 22.531, soot, 17)
    b.box(s * 1.71, -0.42, 16.794, 0.073, 0.1, 22.681, ice, 7)
    for (let i = 0; i < 10; i++) {
      const z = 5.964 + 2.324 * i
      b.box(s * 9.632, -1.745, z, 0.816, 3.413, 0.38, nickel, 5)
      b.box(s * 9.631, 0.126, z, 0.85, 0.43, 0.434, copper, 2)
      b.box(s * 9.631, 0.4, z, 0.513, 0.11, 0.264, warm, 6)
      b.box(s * 2.482, -1.264, z, 1.919, 0.271, 0.416, slate, 5)
      b.beam([s * 2.01, -3.996, z], [s * 3.214, -1.207, z], 0.273, slate)
      b.box(s * 1.711, -0.737, z, 0.23, 0.343, 0.553, orange)
    }
    barrier(b, s * 10.294, 14.864, 20.669, PI / 2)
    b.box(s * 7.19, -0.166, 17.22, 0.527, 1.064, 4.194, soot)
    b.beam([s * 7.191, -0.38, 16.322], [s * 5.965, 2.371, 13.378], 0.371, shell, 5)
    b.beam([s * 7.191, -0.38, 15.862], [s * 5.897, 2.391, 13.03], 0.224, copper, 5)
    for (let j of [-1, 1]) {
      b.box(s * 7.911, 2.211, 17.886 + j * 0.984, 0.334, 5.012, 0.17, copper, 5)
      b.beam([s * 9.629, -0.137, 17.886 + j * 0.984], [s * 7.908, 4.648, 17.886 + j * 0.984], 0.21, enamel)
    }
    b.box(s * 7.912, 4.845, 17.886, 0.576, 0.484, 3.671, carbon)
    b.box(s * 7.912, 5.114, 17.886, 0.412, 0.114, 2.663, amber, 6)
  }
  barrier(b, 0, 4.53, 20.572)
  b.box(0, -1.211, 5.878, 4.721, 1.572, 1.411, carbon)
  b.box(0, -0.367, 5.847, 4.852, 0.119, 1.73, copper, 12)
  craft(b)
}

function lounge(b) {
  for (const { x, z, d } of lounges) {
    b.origin(x, 0, z, d === 1 ? 0 : PI)
    for (let leg of [-3.12, -1.11, 1.11, 3.12]) {
      b.box(leg, 0.043, 0, 0.291, 0.084, 1.283, carbon)
      b.box(leg, 0.089, 0, 0.206, 0.048, 1.227, nickel, 5)
      b.box(leg, 0.218, 0, 0.146, 0.331, 0.318, slate, 5)
    }
    b.box(0, 0.29, 0, 7.652, 0.074, 0.383, slate, 5)
    for (let i = -3; i <= 3; i++) {
      const x = i * 1.106
      b.box(x, 0.397, 0.038, 1.029, 0.116, 0.851, nickel, 5)
      b.box(x, 0.484, 0.077, 0.969, 0.124, 0.797, leather, 9)
      b.box(x, 0.514, 0.432, 0.989, 0.093, 0.112, 0x346064, 9)
      b.box(x, 0.491, 0.501, 0.897, 0.049, 0.036, 0x2c454c)
      b.box(x, 0.431, -0.37, 0.994, 0.232, 0.162, carbon)
      const side = (v, s) => [x + s * 0.487, 0.513 + 0.762 * v, -0.22 - 0.257 * v]
      const back = (v, s) => [x + s * 0.508, 0.518 + 0.759 * v, -0.392 - 0.259 * v]
      b.quad(side(0, -1), side(0, 1), side(1, 1), side(1, -1), leather, 9, 0.963, 0.787)
      b.quad(back(0, 1), back(0, -1), back(1, -1), back(1, 1), 0x23414a, 9, 0.963, 0.787)
      for (let s of both) {
        b.quad(side(0, s), side(1, s), back(1, s), back(0, s), paint, 9)
        b.beam(back(0, s), back(1, s), 0.042, nickel, 5)
      }
      for (let v of [0.041, 0.944]) b.beam(side(v, -1), side(v, 1), 0.079, leather, 9)
      b.box(x, 1.271, -0.566, 1.012, 0.091, 0.221, leather, 9)
      b.box(x, 1.187, -0.469, 0.83, 0.142, 0.099, 0x426f73, 9)
    }
    for (let i = -3.5; i <= 3.5; i++) {
      let x = i * 1.106
      b.box(x, 0.49, 0.081, 0.09, 0.459, 0.107, slate, 5)
      b.box(x, 0.704, 0.074, 0.119, 0.063, 0.541, nickel, 5)
      b.box(x, 0.742, 0.102, 0.126, 0.043, 0.49, oak, 4)
    }
  }
  b.origin(0, 0, 0)
}

function interiorTrees(b) {
  for (let s of both)
    for (let [x, z, height] of [
      [12.217, -21.053, 3.7],
      [26.316, -10.417, 2.85],
      [42.263, 19.446, 4.2],
    ]) {
      b.origin(s * x, 0, z, s * 0.737)
      const r = height * 0.331
      b.tube(0, 0.04, 0, r * 0.677, 0.18, carbon, 5, 24, r * 0.677)
      b.tube(0, 0.181, 0, r * 0.684, 0.741, shell, 16, 24, r)
      b.tube(0, 0.861, 0, r, 0.09, slate, 5, 24)
      b.tube(0, 0.936, 0, r * 0.93, 0.043, 0x28281b, 13, 24)
      b.tube(0, 0.96, 0, 0.094, height * 0.638, oak, 4, 11, 0.044)
      for (let i = 0; i < 53; i++) {
        const t = i / 53,
          h = 0.89 + t * height * 0.731,
          phi = 2.39996323 * i
        const dx = sin(phi),
          dz = cos(phi),
          width = 0.113 + 0.059 * abs(cos(i * 1.396))
        const size = height * (0.251 + 0.198 * sin(t * PI)) * (0.66 + 0.34 * abs(cos(i * 4.76)))
        const rise = height * (0.162 + 0.258 * t)
        const color = [0x52743a, 0x799648, 0x638939, 0x56754a, 0x496737, 0x78954f][i % 6]
        const row = (v, side) => {
          const f = sin(PI * v),
            w = side * f * width
          const out = size * (v + 0.11 * f)
          return [dx * out + dz * w, h + v * rise + f * size * 0.43 - abs(w) * 0.484, dz * out - dx * w]
        }
        b.beam([0, h, 0], row(0.331, 0), 0.025, 0x787b3c, 15)
        for (let j = 0; j < 5; j++)
          for (let k of both) {
            const t0 = j * 0.2,
              t1 = j * 0.2 + 0.2
            b.quad(
              row(t0, 0),
              row(t0, k),
              row(t1, k),
              row(t1, 0),
              color,
              15,
              0.5,
              0.192,
              k > 0 ? 0.925 : 1.059,
            )
          }
      }
    }
  b.origin(0, 0, 0)
}
function consoles(b) {
  for (let s of both) {
    b.origin(s * 7.819, 0, 1.967, s * -0.413)
    b.tube(0, 0.009, 0, 0.587, 0.118, slate, 5, 18)
    b.box(0, 0.594, 0, 0.739, 1.13, 0.688, enamel, 2)
    b.box(0, 0.641, -0.353, 0.713, 0.873, 0.066, soot, 17)
    b.box(0, 1.133, -0.052, 1.36, 0.076, 0.94, carbon, 5)
    b.box(0, 1.162, -0.223, 1.238, 0.059, 0.534, copper, 5)
    b.box(0, 1.509, 0.111, 1.322, 0.77, 0.074, carbon)
    b.quad(
      [0.612, 1.176, 0.063],
      [-0.612, 1.176, 0.063],
      [-0.612, 1.839, 0.063],
      [0.612, 1.839, 0.063],
      milk,
      39,
    )
    b.box(0.012, 1.15, 0.432, 0.093, 2.237, 0.094, nickel, 5)
    b.box(0.012, 2.388, 0.432, 0.101, 0.33, 0.114, ice, 7)
    b.origin(s * 43.81, 0, 1.65, (-s * PI) / 2)
    b.box(0, 0.186, 0, 8.423, 0.31, 1.411, carbon)
    b.box(0, 1.126, 0, 8.027, 1.944, 1.121, enamel, 17)
    b.box(0, 2.39, 0.113, 8.415, 3.114, 1.063, slate)
    b.box(0, 2.426, 0.66, 8.333, 2.717, 0.097, soot)
    b.quad(
      [-4.011, 1.161, 0.717],
      [4.011, 1.161, 0.717],
      [4.011, 3.626, 0.717],
      [-4.011, 3.626, 0.717],
      milk,
      s < 0 ? 33 : 34,
    )
    b.box(0, 3.988, 0.111, 8.53, 0.117, 1.57, brass, 5)
    b.box(0, 4.096, 0.11, 7.92, 0.119, 0.738, ice, 7)
    b.box(0, 0.467, 0.632, 7.921, 0.071, 0.341, amber, 6)
    b.origin(s * 28.641, 0, 26.562)
    b.box(0, 0.514, 0, 11.023, 1.042, 3.922, paint, 17)
    b.box(0, 1.192, -0.061, 11.184, 0.238, 4.121, oak, 4)
    b.box(0, 1.086, -2.17, 10.514, 0.071, 0.077, amber, 6)
    for (let j = -2; j <= 2; j++) {
      b.box(j * 2.072, 1.384, 0.13, 1.369, 0.188, 0.545, slate)
      b.box(j * 2.072, 1.752, 0.112, 1.403, 0.757, 0.091, carbon)
      b.quad(
        [j * 2.072 + 0.67, 1.39, 0.061],
        [j * 2.072 - 0.67, 1.39, 0.061],
        [j * 2.072 - 0.67, 2.11, 0.061],
        [j * 2.072 + 0.67, 2.11, 0.061],
        shell,
        39,
      )
    }
    b.box(0, 3.676, 0.441, 11.269, 1.294, 0.311, soot)
    b.quad(
      [5.531, 3.131, 0.263],
      [-5.531, 3.131, 0.263],
      [-5.531, 4.226, 0.263],
      [5.531, 4.226, 0.263],
      shell,
      38,
    )
  }
  b.origin(0, 0, 0)
}

export function launchHall() {
  const b = new Batch()
  room(b)
  windowWall(b)
  portal(b)
  well(b)
  lounge(b)
  interiorTrees(b)
  consoles(b)
  return b
}
