import { summit, observatory, dishes, local, focus } from './receiver.js'
import { ground } from './land.js'
import { coffee } from './pastry.js'
const frost = 0xcedae2,
  snow = 0xe4ebf2,
  oxide = 0xb8492b,
  scarlet = 0xa53a21,
  rust = 0x773d2c,
  pearl = 0xd4d5cb,
  silver = 0x9ea8aa,
  flint = 0x4f6065,
  carbon = 0x263237,
  inky = 0x122028,
  chalk = 0xe0d8c2,
  brass = 0xb58f5a,
  oak = 0x9f6c42,
  cedar = 0x9f7956,
  amber = 0xffbf6b,
  ice = 0x9de8ea
const sides = [-1, 1],
  tau = Math.PI * 2
// All four moving reflectors share these parabolic panels and the rib cage.
export function reflector(B, sparse = false, travel = false) {
  const count = travel ? 48 : sparse ? 28 : 72,
    arc = tau / count
  const p = (r, t, offset = 0) => [r * Math.cos(t), (r * r) / (4 * focus) + offset, r * Math.sin(t)]
  // True paraboloid tangent normals keep the same highlight even where
  // multiple panels and the rib truss share one lower detail section.
  const normal = (r, a) => [-r * Math.cos(a), 2 * focus, -r * Math.sin(a)]
  const step = travel ? 5 : sparse ? 6 : 2.5
  const sector = count / 24
  for (let j = 0; j < count; j++) {
    const a = j * arc,
      b = a + arc,
      delta = 0.014 * Math.sin(j * 3.65)
    for (let r = 0; r < 29.99; r += step) {
      const h = 0.94 + (0.151 * Math.cos(a - 1.28) * r) / 30 + delta
      B.quad(p(r, a), p(r + step, a), p(r + step, b), p(r, b), j % 4 ? pearl : 0xccd2d2, 14, step, step, h)
      if (B.profiles) B.soften(normal(r, a), normal(r + step, a), normal(r + step, b), normal(r, b))
      if (!sparse) {
        B.beam(p(r, a, 0.014), p(r + step, a, 0.014), 0.045, 0x7c8a8b)
        if (r > 0) B.beam(p(r, a, 0.024), p(r, b, 0.024), 0.042, 0x879194)
      }
      if ((!sparse || travel) && j % sector === 0) {
        const y = (q) => -1.09 - 2.82 * (1 - q / 30)
        const c = p(r, a, y(r)),
          d = p(r + step, a, y(r + step))
        B.beam(c, d, 0.351, silver, 79)
        B.beam(c, p(r + step, a), 0.168, flint, 79)
        B.beam(d, p(r + step, a), 0.174, flint, 79)
        if (r % 5 === 0) B.beam(d, p(r + step, a + sector * arc, y(r + step)), 0.257, silver, 79)
      }
    }
    const rim = (t, h) => p(30, t, h)
    B.beam(rim(a, 0), rim(b, 0), 0.384, flint, 79)
    B.quad(
      rim(a, 0),
      rim(b, 0),
      rim(b, -1.26),
      rim(a, -1.26),
      j % (count / 6) < count / 24 ? oxide : pearl,
      79,
      2.6,
      1.26,
    )
    B.beam(rim(a, -1.32), rim(b, -1.32), 0.227, silver, 79)
    if ((!sparse || travel) && j % (count / 6) === 0) {
      B.tube(...p(29.968, a, 0.153), 0.283, 0.471, flint, 15, 10)
      B.tube(...p(29.968, a, 0.624), 0.219, 0.425, 0xff3828, 7, 10)
    }
  }
  // The feed mount sits at the focus of y = r² / 4f.
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.3) * Math.PI) / 2
    const root = p(29.6, a),
      head = p(1.211, a, focus + 0.937)
    B.beam(root, head, 0.432, carbon)
    if (!sparse || travel) {
      B.beam(p(29.46, a + 0.037), head, 0.238, pearl)
      B.beam(p(29.46, a - 0.037), head, 0.238, pearl)
      B.beam(p(29.6, a, 0.31), p(27.3, a, 0.21), 0.67, oxide)
    }
  }
  B.tube(0, -4.171, 0, 6.11, 3.64, silver, 79, 24, 8.932)
  B.tube(0, -6.113, 0, 4.56, 2.331, flint, 15, 24, 6.29)
  B.tube(0, -0.11, 0, 2.413, 0.431, carbon, 15, 20, 2.81)
  B.tube(0, focus - 1.56, 0, 1.106, 1.56, silver, 79, 16, 1.693)
  B.tube(0, focus, 0, 1.736, 2.474, scarlet, 79, 16, 1.463)
  B.tube(0, focus + 2.493, 0, 1.563, 0.374, pearl, 79, 16)
  B.tube(0, focus + 2.867, 0, 0.247, 0.727, 0xff4934, 7, 12)
}
export const mountHeight = 38.45
function base(B, site, full) {
  const { x: a, z: b, level, first, last, drop, count, tread, rise } = site
  B.origin(a, level, b)
  B.tube(0, -7.13, 0, 17.63, 9.093, flint, 15, 36, 15.86)
  B.tube(0, 1.936, 0, 16.11, 0.517, frost, 14, 36)
  B.tube(0, 2.459, 0, 10.86, 2.816, scarlet, 15, 32)
  B.tube(0, 5.276, 0, 10.83, 20.837, pearl, 15, 32, 6.11)
  B.tube(0, 24.49, 0, 8.031, 2.722, flint, 79, 32)
  B.tube(0, 27.212, 0, 8.47, 0.652, snow, 14, 32)
  B.tube(0, 27.864, 0, 5.192, 5.257, scarlet, 79, 28)
  B.tube(0, 31.642, 0, 5.209, 4.762, carbon, 79, 28, 3.47)
  B.column(0, 12.2, 0, 10.931, 38)
  B.column(0, -2.55, 0, 16.109, 10.006)
  if (!full) return
  const at = (r, h, j) => [r * Math.sin((j * tau) / 32), h, r * Math.cos((j * tau) / 32)]
  for (let i = 0; i < 32; i++) {
    if (i > 0 && i < 31) {
      const t = (tau * (i + 0.5)) / 32
      B.origin(a, level, b, t)
      B.block(0, 3.063, 15.308, 3.08, 1.309, 0.124)
      B.origin(a, level, b)
    }
    for (let [r, h] of [
      [15.38, 2.456],
      [8.04, 27.884],
    ]) {
      if (r > 10 && (!i || i === 31)) continue
      B.beam(at(r, h, i), at(r, h + 1.26, i), 0.086, carbon)
      B.beam(at(r, h + 1.26, i), at(r, h + 1.26, i + 1), 0.102, oxide)
      B.beam(at(r, h + 0.46, i), at(r, h + 0.46, i + 1), 0.076, flint)
    }
    if (i % 2 === 0) {
      B.beam(at(10.91, 5.231, i), at(6.14, 25.595, i), 0.425, silver, 79)
      B.beam(at(7.73, 22.232, i), at(7.73, 22.232, i + 2), 0.171, carbon)
      B.beam(at(10.98, 5.578, i), at(10.98, 5.578, i + 2), 0.193, amber, 7)
      B.beam(at(8.182, 26.693, i), at(8.182, 26.693, i + 2), 0.182, amber, 7)
    }
  }
  for (let i = 0; i < count; i++) {
    const z = first + (i + 0.5) * tread,
      h = 2.453 - (i + 0.5) * rise
    B.box(0, h - 2.055, z, 3.47, 3.91, tread, flint, 15)
    B.box(0, h - 0.052, z, 3.49, 0.104, tread + 0.017, frost, 14)
    B.block(0, h - 2, z, 3.5, 4, tread)
    B.box(0, h - 0.064, z + tread * 0.5 + 0.013, 3.311, 0.043, 0.013, oxide, 15)
  }
  B.box(0, 3.859, 10.846, 2.617, 2.788, 0.592, carbon)
  B.box(0, 3.808, 11.157, 2.213, 2.65, 0.069, 0x6e7c7f, 15)
  B.box(0, 4.654, 11.218, 1.661, 0.487, 0.073, inky, 12)
  B.box(0, 5.575, 11.25, 3.481, 0.216, 2.026, carbon)
  B.box(0, 5.456, 11.25, 2.831, 0.08, 1.237, amber, 7)
  for (let k of sides) {
    B.beam([k * 1.648, 3.646, first], [k * 1.648, 3.646 - drop, last], 0.106, oxide)
    B.beam([k * 1.648, 3.646, first], [k * 2.994, 3.688, 15.082], 0.106, oxide)
    for (let t of [0, 0.5, 1]) {
      let z = first + t * (last - first)
      B.beam([k * 1.648, 2.153 - drop * t, z], [k * 1.648, 3.646 - drop * t, z], 0.102, flint)
      B.block(
        k * 1.648,
        2.03 - drop * t,
        z + (0.5 - t) * (last - first) * 0.25,
        0.132,
        3.19,
        (last - first) * (t === 0.5 ? 0.5 : 0.25),
      )
    }
    B.box(k * 6.994, 30.686, 0, 1.267, 6.44, 2.714, scarlet, 79)
    B.beam([k * 6.887, 33.847, 0], [0, 37.543, 0], 1.64, silver, 79)
  }
}

function outpost(B, full) {
  const { x, y, z, angle } = observatory
  B.origin(x, y, z, angle)
  const block = (x, y, z, w, h, d, col, m = 0) => {
    B.box(x, y, z, w, h, d, col, m)
    B.block(x, y, z, w, h, d)
  }
  B.shelter(20.34, 6.38, 14.38)
  block(0, -1.021, 0, 20.71, 2.016, 14.55, flint, 15)
  block(0, -0.021, 0, 20.31, 0.098, 14.04, cedar, 1)
  block(0, 6.243, 0, 20.47, 0.444, 14.14, carbon, 15)
  B.box(0, 6.485, 0, 22.42, 0.463, 15.938, oxide, 79)
  B.box(0, 6.827, 0, 22.487, 0.292, 16.02, snow, 14)
  B.box(0, 6.083, -0.271, 21.978, 0.183, 15.83, carbon)
  B.box(0, 5.977, 0, 20.162, 0.217, 13.837, oak, 1)
  B.box(0, 5.891, 6.872, 8.73, 1.506, 0.897, carbon)
  B.box(0, 4.126, 8.679, 6.918, 0.46, 3.468, carbon)
  B.box(0, 4.377, 8.686, 7.081, 0.139, 3.486, snow)
  for (let k of sides) {
    // Panoramic glass shares one sightline with the primary dish.
    block(k * 10.058, 2.967, 0, 0.28, 6.07, 14.012, 0x647171, 15)
    B.box(k * 9.87, 2.969, 0, 0.147, 5.894, 14.012, pearl, 14)
    block(k * 5.823, 2.944, 6.919, 8.302, 6.172, 0.347, oxide, 79)
    B.box(k * 5.848, 2.99, 6.686, 8.326, 5.96, 0.263, pearl, 14)
    B.box(k * 1.754, 1.937, 6.921, 0.333, 3.96, 0.637, flint)
    B.box(k * 1.568, 1.959, 7.069, 0.053, 3.903, 0.113, amber, 7)
    B.box(k * 5.88, 0.232, 7.207, 8.21, 0.57, 0.427, carbon)
    B.box(k * 5.82, 4.168, 7.109, 8.68, 0.242, 0.41, carbon)
    B.box(k * 5.823, 2.666, 7.113, 6.472, 2.01, 0.402, flint)
    B.box(k * 5.823, 2.666, 7.341, 6.224, 1.812, 0.118, inky, 12)
    for (let j = -1; j <= 1; j++)
      B.box(k * 5.823 + j * 1.678, 2.666, 7.427, 0.081, 1.806, 0.087, silver, 79)
    for (let a of sides) B.box(k * 10.011, 3.113, a * 6.917, 0.627, 6.214, 0.718, carbon)
    for (let j = -2; j <= 2; j++) {
      B.box(k * 10.305, 3.04, j * 2.42, 0.292, 6.071, 0.348, oxide, 79)
      B.box(k * 10.486, 3.04, j * 2.42, 0.095, 6.124, 0.124, pearl, 79)
    }
    B.box(k * 4.94, 5.938, 7.43, 9.42, 0.171, 0.15, amber, 7)
    B.box(k * 10.217, 5.834, 0, 0.148, 0.209, 13.438, amber, 7)
  }
  block(0, 4.907, 6.927, 3.47, 2.23, 0.391, carbon)
  B.box(0, 5.144, 7.252, 6.256, 1.755, 0.343, inky)
  B.quad([-3, 4.408, 7.433], [3, 4.408, 7.433], [3, 5.908, 7.433], [-3, 5.908, 7.433], 0xffffff, 34)
  B.box(0, 3.924, 9.566, 5.717, 0.117, 0.539, 0xffdec1, 7)
  block(0, 0.393, -6.935, 20.14, 0.821, 0.387, flint, 15)
  B.block(0, 3.127, -6.945, 20.24, 5.534, 0.146)
  B.box(0, 0.829, -6.941, 20.34, 0.11, 0.748, oak, 1)
  B.box(0, 5.759, -6.942, 20.64, 0.577, 0.456, oxide)
  for (let a = -2; a <= 2; a++) {
    const u = a * 4.86
    B.box(u, 5.492, 0, 0.275, 0.834, 14.313, flint, 79)
    B.box(u, 5.048, 0, 0.381, 0.114, 14.331, carbon)
    B.box(u, 4.98, -0.005, 0.23, 0.057, 12.22, 0xffe1b4, 7)
    B.box(u, 5.827, 6.24, 0.44, 0.477, 0.56, oxide)
  }
  for (let a = -1.5; a <= 1.5; a++) {
    const u = a * 4.975
    B.box(u, 3.102, -6.938, 0.198, 5.352, 0.362, carbon, 79)
    B.box(u, 3.126, -6.702, 0.091, 5.418, 0.154, brass, 79)
  }
  B.box(0, 4.593, -6.948, 19.717, 0.128, 0.229, carbon, 79)
  B.box(0, 4.585, -6.838, 19.717, 0.048, 0.128, amber, 7)
  for (let i = 0; i < 4; i++) {
    const v = 7.434 + i * 0.411,
      pt = local(0, v)
    const level = (1 - (i + 1) / 5) * 0.034 + ((i + 1) / 5) * (ground(pt.x, pt.z) - y)
    block(0, level - 0.583, v, 4.625, 1.172, 0.442, flint, 15)
    B.box(0, level + 0.023, v + 0.168, 4.637, 0.046, 0.078, amber, 79)
  }
  for (let k of sides) {
    B.box(k * 2.41, 0.261, 8.959, 0.161, 1.328, 0.137, carbon)
    B.box(k * 2.41, 0.466, 7.422, 0.161, 1.307, 0.137, carbon)
    B.beam([k * 2.41, 1.14, 7.244], [k * 2.41, 0.948, 9.011], 0.135, oxide, 79)
  }
  if (!full) return
  // Cooling rack, multi-layer roof and maintenance platform.
  B.box(-6.287, 7.658, 2.142, 4.62, 1.447, 3.933, 0x6e7c7f, 15)
  B.box(-6.287, 8.411, 2.142, 4.683, 0.167, 4.029, snow)
  for (let k of sides) {
    B.tube(-6.291 + k * 1.113, 8.497, 2.141, 1.038, 0.381, carbon, 79, 22)
    for (let a = -4; a <= 4; a++)
      B.box(-6.291 + k * 1.113 + 0.191 * a, 8.885, 2.141, 0.077, 0.063, 1.98 - 0.049 * a * a, 0xb7c1c5, 79)
  }
  for (let i = 0; i < 4; i++) {
    const u = i * 3.51 - 2.841
    B.box(u, 7.071, -2.329, 3.294, 0.207, 4.771, flint)
    for (let j = -2; j <= 2; j++) B.box(u, 7.199, -2.329 + j * 0.893, 3.228, 0.088, 0.812, 0x293e54, 80)
  }
  for (let i = 0; i < 3; i++) {
    const h = 7.338 + i * 3.87
    B.tube(
      7.696,
      h - 0.4,
      3.671,
      0.993 - 0.197 * i,
      4.031,
      i % 2 ? pearl : oxide,
      79,
      16,
      0.801 - 0.196 * i,
    )
    B.tube(7.696, h + 3.429, 3.671, 0.939 - 0.197 * i, 0.247, carbon, 79, 16)
  }
  B.tube(7.696, 18.721, 3.671, 0.409, 0.443, 0xff5631, 7, 16)
  B.tube(7.696, 19.171, 3.671, 0.076, 2.11, flint, 79, 12)
  B.tube(7.696, 21.271, 3.671, 0.125, 0.34, 0xff3926, 7, 12)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const at = (r, h) => [7.696 + r * Math.cos(a), h, 3.671 + r * Math.sin(a)]
    B.beam(at(2.916, 6.97), at(0.319, 15.931), 0.074, carbon)
  }
  consoleDesk(B)
}

export const receivers = [
  [-1.596, 1.536, -1.914, 1.537, 0.827],
  [0, 1.546, -1.938, 1.57, 0.847],
  [1.596, 1.536, -1.914, 1.537, 0.827],
]
function consoleDesk(B) {
  // The front of each display is filled by the live spectrogram renderer.
  const table = (x, y, z, w, h, d, col, m = 0) => {
    B.box(x, y, z, w, h, d, col, m)
    B.block(x, y, z, w, h, d)
  }
  table(0, 0.531, -1.829, 5.903, 1.054, 1.381, carbon, 15)
  B.box(0, 1.084, -1.83, 5.996, 0.116, 1.593, oak, 1)
  B.box(0, 0.729, -1.119, 5.651, 0.107, 0.073, oxide)
  B.box(0, 0.684, -1.081, 5.644, 0.022, 0.032, amber, 7)
  B.box(0, 0.411, -1.137, 3.92, 0.249, 0.086, inky)
  for (let i = -6; i <= 6; i++) B.box(i * 0.317, 0.414, -1.066, 0.111, 0.04, 0.073, i < 1 ? ice : flint, 7)
  for (let [x, y, z, w, h] of receivers) {
    B.box(x, 1.333, z - 0.114, 0.179, 0.617, 0.129, flint, 15)
    B.box(x, 1.14, z - 0.109, 0.72, 0.139, 0.416, flint, 15)
    B.box(x, y, z - 0.081, w + 0.041, h + 0.057, 0.134, inky)
    B.box(x + 0.031, y - 0.5 * h - 0.021, z, 0.138, 0.012, 0.027, ice, 7)
    B.box(x, 1.154, -1.373, 1.37, 0.084, 0.426, flint, 15)
    B.box(x, 1.211, -1.353, 1.324, 0.044, 0.337, carbon)
    for (let i = -6; i <= 6; i++) {
      if (i < -3) {
        B.tube(x + i * 0.095, 1.224, -1.372, 0.041, 0.051, silver, 79, 12)
        B.tube(x + i * 0.095, 1.281, -1.372, 0.039, 0.008, inky, 0, 12)
        B.box(x + i * 0.095, 1.293, -1.399, 0.005, 0.005, 0.029, amber, 7)
      } else if (i > 3) {
        for (let j = -1; j <= 1; j++)
          B.box(
            x + i * 0.095,
            1.247,
            -1.353 + j * 0.081,
            0.081,
            0.041,
            0.067,
            j === 1 ? oxide : j === -1 ? ice : pearl,
            j < 0 ? 7 : 15,
          )
      } else {
        B.box(x + i * 0.095, 1.239, -1.353, 0.02, 0.012, 0.26, inky)
        B.box(x + i * 0.095, 1.264, -1.353 + Math.sin(i * 4.814 + x) * 0.09, 0.063, 0.046, 0.049, pearl)
        B.box(x + i * 0.095, 1.289, -1.353 + Math.sin(i * 4.814 + x) * 0.09, 0.052, 0.009, 0.011, carbon)
      }
    }
  }
  for (let k of sides) {
    table(k * 3.862, 0.518, -1.831, 1.503, 1.059, 1.311, flint, 15)
    B.box(k * 3.86, 1.082, -1.831, 1.687, 0.103, 1.45, oak, 1)
    B.box(k * 3.831, 1.151, -2.036, 1.272, 0.062, 0.61, carbon, 15)
    for (let i = -6; i <= 6; i++)
      for (let j = -1; j <= 1; j++)
        B.box(
          k * 3.831 + i * 0.083,
          1.19,
          -2.031 + j * 0.145,
          0.054,
          0.041,
          0.121,
          j === 1 ? flint : i === -5 ? oxide : silver,
        )
    B.box(k * 4.219, 1.157, -1.428, 0.389, 0.039, 0.437, pearl)
    B.box(k * 4.219, 1.175, -1.428, 0.407, 0.033, 0.451, 0x294457)
    B.box(k * 4.219, 1.197, -1.441, 0.28, 0.012, 0.184, 0xe2dac4, 14)
    for (let side of sides) {
      // Service equipment is grouped into cabinets along both side walls.
      const u = k * 8.885,
        v = side * 2.312
      table(u, 1.902, v, 1.519, 3.874, 3.54, flint, 15)
      B.box(u - 0.736 * k, 1.923, v, 0.126, 3.705, 3.381, carbon, 15)
      for (let j = -1; j <= 1; j++) {
        let b = v + j * 1.11
        B.box(u - 0.824 * k, 1.914, b, 0.141, 3.567, 1.056, inky, 15)
        for (let q = 0; q < 9; q++) {
          const h = 0.438 + q * 0.364
          B.box(u - 0.916 * k, h, b, 0.103, 0.291, 1.026, q % 3 ? carbon : flint, 15)
          B.box(u - 0.982 * k, h, b - 0.301, 0.048, 0.117, 0.289, inky)
          B.box(u - 0.988 * k, h + 0.058, b + 0.093, 0.065, 0.038, 0.271, silver, 79)
          for (let i = 0; i < 3; i++)
            B.box(
              u - 1.021 * k,
              h,
              b + 0.226 + i * 0.089,
              0.042,
              0.043,
              0.04,
              (q + j + i) % 3 ? ice : amber,
              (q + i) % 4 ? 7 : 0,
            )
        }
      }
      B.box(u, 3.887, v, 1.193, 0.27, 3.19, silver, 15)
      B.tube(u, 3.921, v, 0.411, 1.963, flint, 79, 16)
      B.tube(u, 4.326, v, 0.441, 0.186, oxide, 79, 16)
      B.tube(u, 5.317, v, 0.443, 0.165, oxide, 79, 16)
    }
    // Station prints and clipped research notes.
    table(k * 5.43, 0.48, 6.186, 5.186, 0.917, 0.874, flint, 15)
    B.box(k * 5.43, 0.966, 6.203, 5.329, 0.119, 1.006, cedar, 1)
    for (let j = 0; j < 2; j++) {
      let a = k * (4.13 + 2.49 * j)
      B.box(a, 2.662, 6.584, 2.303, 1.938, 0.114, oak, 1)
      const at = (i, f) => [a - i * 1.058, 2.662 + f * 0.808, 6.512]
      B.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), pearl, 42 + j + (k === 1 ? 2 : 0))
    }
    B.box(k * 5.353, 3.934, 6.347, 4.876, 0.144, 0.581, carbon)
    B.box(k * 5.353, 3.837, 6.346, 4.681, 0.061, 0.212, 0xffeac0, 7)
    B.box(k * 3.982, 0.521, -6.616, 6.331, 0.138, 0.176, carbon)
  }
  coffee(B, 3.247, 1.139, -1.429, 1)
  coffee(B, -4.91, 1.027, 6.071, -1)
  for (let j = 0; j < 13; j++) {
    const h = 0.31 + 0.197 * Math.abs(Math.sin(j * 4.236))
    B.box(
      4.519 + j * 0.116,
      1.03 + h * 0.5,
      6.156,
      0.097,
      h,
      0.319,
      [flint, oxide, pearl, cedar, 0x398985][j % 5],
      14,
    )
    B.box(4.519 + j * 0.116, 1.221, 5.987, 0.063, 0.061, 0.026, chalk)
  }
}
export function radioBase(B, level) {
  for (const site of dishes) base(B, site, level === 2)
  outpost(B, level === 2)
}
