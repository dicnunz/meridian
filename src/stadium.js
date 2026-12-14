import {
  park,
  trenchDepth,
  tiers,
  rowRise,
  rowDepth,
  bank,
  roofHeight,
  bases,
  mound,
  backstop,
  localSeat,
} from './ballpark.js'
const green = 0x194941,
  light = 0x296258,
  dark = 0x102c2e,
  seat = 0x2e6259
const brick = 0x96523a,
  concrete = 0xb8b49c,
  ivory = 0xece3c8,
  maroon = 0x94372c
const white = 0xfdf8eb,
  metal = 0x727b7b,
  steel = 0x444c4e,
  gold = 0xfab642
const sides = [-1, 1]
const { x, y, z } = park
export const towers = [
  [-71.5, 33.4, 27.8],
  [71.5, 33.4, 27.8],
  [-32.6, -16.19, 31.3],
  [32.6, -16.19, 31.3],
  [-63.8, 95.3, 29.3],
  [63.8, 95.3, 29.3],
]
export function batterLights(B, detailed) {
  for (const [u, v, H] of towers) {
    let a = Math.atan2(-u, 46 - v)
    B.origin(x + u, y, z + v, a)
    B.tube(0, -0.072, 0, 0.735, 1.27, concrete, 64, 10)
    B.block(0, 1, 0, 1.33, 2.1, 1.33)
    B.tube(0, 1.21, 0, 0.389, H - 1.21, metal, 0, 10, 0.21)
    B.box(0, H - 1.6, 0, 6.869, 0.186, 1.628, steel)
    B.box(0, H, 0, 6.691, 3.07, 0.264, dark)
    if (!detailed) {
      B.box(0, H, 0.16, 6.397, 2.91, 0.051, ivory, 7)
      continue
    }
    for (let i = -4; i <= 4; i++)
      for (let j = -1; j <= 1; j++) {
        const a = i * 0.718,
          b = H + j * 0.889
        B.box(a, b, 0.287, 0.655, 0.802, 0.307, steel)
        B.box(a, b, 0.48, 0.581, 0.626, 0.133, white, 7)
        B.box(a, b + 0.361, 0.582, 0.694, 0.041, 0.49, metal)
      }
    for (let i = 0; i < H - 2; i += 1.871) B.tube(0, i, 0, 0.405, 0.068, steel, 0, 9)
    for (let s of sides) {
      B.beam([0, H - 3, 0], [s * 2.47, H - 1.58, 0], 0.18, metal)
      B.box(s * 0.228, (H - 1.57) / 2, -0.437, 0.045, H - 1.57, 0.053, metal)
      B.box(s * 3.026, H - 0.82, -0.698, 0.071, 1.47, 0.07, metal)
    }
    B.box(0, H - 0.241, -0.698, 6.08, 0.076, 0.071, metal)
    for (let i = 1; i < H - 1.6; i += 0.379) B.box(0, i, -0.449, 0.491, 0.033, 0.056, steel)
  }
}
function observation(B, s, detail) {
  const { u, v, angle, width, rows, roof } = s
  B.origin(x + u, y, z + v, angle)
  const D = rowDepth * rows,
    H = rowRise * (rows - 1) + bank
  const count = Math.ceil(width / 8.2)
  const w = width / count
  for (let i = 0; i < rows; i++) {
    const edge = -rowDepth * i,
      h = bank + i * rowRise
    B.box(0, h - 0.134, edge - rowDepth * 0.5, width, 0.266, rowDepth + 0.005, concrete, 64)
    B.box(0, h - 0.291, edge - 0.067, width, 0.58, 0.133, 0x938d78, 64)
    if (detail) B.box(0, h - 0.027, edge - 0.121, width, 0.065, 0.063, 0xf7cb73)
    for (let j = 0; j < count; j++) {
      const q = -width * 0.5 + w * (j + 0.5)
      const tone = j % 3 === 1 ? 0x24564d : seat
      B.box(q, h + 0.349, edge - 0.722, w - 1.566, 0.084, 0.436, tone, 50)
      B.box(q, h + 0.579, edge - 0.916, w - 1.566, 0.29, 0.062, tone, 50)
      if (!detail) continue
      for (let col = -2; col <= 2; col++) {
        const a = q + col * (w - 1.932) * 0.234
        B.box(a, h + 0.15, edge - 0.71, 0.067, 0.306, 0.313, dark)
        B.box(a, h + 0.312, edge - 0.912, 0.057, 0.638, 0.066, dark)
      }
      B.box(q, h + 0.685, edge - 0.872, w - 1.564, 0.046, 0.041, light)
      const step = q - w * 0.5
      B.box(step + (j ? 0 : 0.394), h - 0.27, edge - 0.221, j ? 1.56 : 0.78, 0.111, 0.466, concrete, 64)
      if (j === count - 1)
        B.box(width * 0.5 - 0.394, h - 0.27, edge - 0.221, 0.779, 0.111, 0.466, concrete, 64)
    }
  }
  for (const side of sides) {
    const a = side * (width * 0.5 - 0.071)
    B.beam([a, bank + 1, -0.04], [a, H + 1.11, -D], 0.074, metal)
    for (let i = 0; i < rows; i++) {
      let v = -rowDepth * (i + 0.5),
        h = bank + rowRise * i
      B.box(a, (h - 0.068) / 2, v, 0.163, h - 0.068, rowDepth, brick, 61)
      if (detail && i % 2 === 0) B.box(a, h + 0.54, v, 0.077, 1.154, 0.076, metal)
    }
  }
  B.box(0, H * 0.5, -D + 0.061, width, H, 0.186, brick, 61)
  B.box(0, H + 0.129, -D + 0.067, width, 0.273, 0.266, concrete, 64)
  B.box(0, H + 0.974, -D + 0.075, width, 0.094, 0.086, metal)
  for (let j = 0; j <= count * 2; j++) {
    B.box(-width * 0.5 + j * w * 0.5, H + 0.55, -D + 0.076, 0.066, 0.931, 0.068, metal)
  }
  if (!roof) return
  const h = roofHeight + (rows - 9) * 0.42
  B.box(0, h, -D * 0.432, width + 1.126, 0.162, D + 3.17, maroon, 9)
  B.box(0, h - 0.143, 1.557 + D * 0.068, width + 1.22, 0.326, 0.225, green)
  B.box(0, h - 0.336, 1.586 + D * 0.068, width + 1.259, 0.078, 0.262, ivory)
  B.box(0, h - 0.224, -D - 1.466, width + 1.191, 0.361, 0.151, green)
  for (let j = 0; j <= count; j++) {
    const a = (j - count * 0.5) * w
    for (let d of [-D + 0.136, -0.264]) {
      const start = d < -2 ? H : bank
      B.tube(a, start, d, 0.117, h - start, green, 0, 10, 0.1)
      B.tube(a, start, d, 0.192, 0.458, light, 0, 10)
      if (detail)
        for (const t of sides) B.beam([a, h - 1.644, d], [a + 1.31 * t, h - 0.094, d], 0.091, light)
    }
    if (!detail) continue
    B.box(a, h - 0.761, -D * 0.5, 0.131, 0.156, D + 0.524, dark)
    for (let k = 0; k < 9; k++) {
      B.beam(
        [a, h - (k % 2 ? 0.12 : 0.73), (-D * k) / 9],
        [a, h - (k % 2 ? 0.73 : 0.12), (-D * (k + 1)) / 9],
        0.075,
        green,
      )
    }
  }
  if (detail) {
    for (let i = 0; i <= 10; i++) {
      B.box(0, h - 0.15, (-D * (i - 1)) / 9, width + 0.46, 0.177, 0.124, light)
    }
    for (let u = 0; u < count; u++) {
      const a = -width * 0.5 + w * (u + 0.5)
      B.tube(a, h - 0.769, -D * 0.51, 0.301, 0.34, steel, 0, 10, 0.113)
      B.tube(a, h - 0.804, -D * 0.51, 0.254, 0.054, ivory, 7, 10)
    }
  }
}
function outfield(B, detail) {
  B.origin(x, y, z)
  for (let i = -24; i < 24; i++) {
    let a = (i * Math.PI) / 96,
      b = a + Math.PI / 96
    let pa = backstop(a),
      pb = backstop(b)
    let A = (h) => [pa * Math.sin(a), h, pa * Math.cos(a)],
      C = (h) => [pb * Math.sin(b), h, pb * Math.cos(b)]
    B.quad(A(-0.12), C(-0.12), C(2.887), A(2.887), i % 3 ? green : light)
    B.beam(A(2.886), C(2.886), 0.136, gold)
    if (detail) {
      B.beam(A(0.12), C(0.12), 0.249, dark)
      B.beam(A(0), A(2.86), 0.174, dark)
      B.beam(A(1.563), C(1.563), 0.048, 0x265746)
      B.beam(A(2.681), C(2.681), 0.035, ivory)
      for (let t of [0.333, 0.666]) {
        const p = A(0),
          q = C(0)
        const u = p[0] + (q[0] - p[0]) * t,
          v = p[2] + (q[2] - p[2]) * t
        B.box(u, 1.388, v, 0.031, 2.668, 0.032, 0x123c39)
      }
    }
  }
  for (let s of sides) {
    B.box(s * 72.146, 1.17, 57.572, 0.185, 2.347, 29.145, light)
    B.box(s * 72.146, 2.36, 57.572, 0.193, 0.089, 29.16, gold)
    B.tube(s * 72.127, 0, 72.127, 0.103, 17.55, gold, 0, 9, 0.078)
    if (detail)
      for (let i = 3; i < 17; i++) {
        B.box(s * 71.548, i, 72.723, 1.146, 0.04, 0.051, gold)
        B.box(s * 71.561, i, 72.127, 0.046, 0.05, 1.136, gold)
      }
    B.tube(s * 71.017, 2.932, 73.229, 0.055, 13.48, gold, 0, 6)
    B.box(s * 11, 6.032, 119.837, 0.608, 12.12, 0.68, steel)
    B.block(s * 11, 6.032, 119.837, 0.608, 12.12, 0.68)
    B.box(s * 11, 0.692, 119.837, 1.263, 1.396, 1.301, concrete, 64)
    B.beam([s * 11, 1.379, 119.836], [s * 11, 6.112, 122.956], 0.247, steel)
  }
  B.box(0, 10.423, 119.612, 27.114, 10.62, 1.022, green)
  for (const h of [5.263, 15.581]) B.box(0, h, 119.067, 27.246, 0.311, 0.394, ivory)
  for (let i = -4; i <= 4; i++) B.box(i * 3.23, 16.272, 119.064, 2.02, 0.245, 0.376, metal)
  for (let s of sides) B.box(s * 13.426, 10.422, 119.018, 0.306, 10.537, 0.283, ivory)
  if (detail) {
    for (let i = -4; i <= 4; i++) {
      const a = i * 3.23
      B.box(a, 15.91, 119.034, 0.082, 0.921, 0.071, metal)
      B.box(a, 16.107, 118.951, 1.975, 0.122, 0.193, 0xffdb87, 7)
    }
    for (let i = -1; i <= 1; i++) B.box(i * 11, 3.41, 119.581, 0.096, 3.491, 0.492, steel)
    B.box(0, 5.031, 120.798, 26.929, 0.129, 1.599, steel)
    for (let i = -12; i <= 12; i += 2) B.box(i, 5.551, 121.478, 0.071, 1.18, 0.079, metal)
    B.box(0, 6.082, 121.478, 26.898, 0.071, 0.073, metal)
  }
}
function facilities(B, detail) {
  B.origin(x, y, z)
  for (let s of sides) {
    B.box(s * 10.315, 0.563, -12.42, 0.138, 1.258, 0.138, green)
    B.tube(s * 10.733, 1.115, -12.42, 0.086, 7.182, metal, 0, 9, 0.064)
    for (let k = 0; k < 3; k++) {
      const v = -12.421 + 0.057 * k
      B.box(0, 0.728 + k * 0.218, v, 21.56, 0.091, 0.113, light)
    }
    for (let u = 0; u <= 10; u += 2) B.tube(s * u, 0, -12.421, 0.051, 1.23, metal, 0, 8)
    if (detail) {
      for (let k = 0; k < 20; k++) {
        let u = k * 0.531
        B.beam([s * u, 1.261, -12.421], [s * u, 8.241, -12.421], 0.009, 0x31373a)
      }
    }
    for (let k = 0; k < 5; k++) {
      let u = 3 + k * 2.72
      B.box(s * u, 0.662, -26.05, 0.077, 1.352, 0.067, metal)
      B.box(s * u, 1.314, -26.05, 0.203, 0.091, 0.316, metal)
    }
  }
  B.box(0, 8.261, -12.42, 21.41, 0.062, 0.069, steel)
  if (detail) for (let k = 0; k < 12; k++) B.box(0, 1.37 + 0.567 * k, -12.421, 21.42, 0.009, 0.009, dark)
  for (let s of sides) {
    for (const [a, b] of [
      [3, 14],
      [40, 53],
      [62, 98],
    ]) {
      const w = (b - a) * 0.7071
      const m = (a + b) * 0.5
      B.origin(x + s * (m + 22.26) * 0.5, y, z + (m - 22.26) * 0.5, (-s * Math.PI) / 4)
      B.box(0, 0.508, 0, w, 1.012, 0.131, green)
      B.box(0, 1.059, 0, w, 0.112, 0.177, light)
      B.box(0, 0.138, 0, w, 0.224, 0.32, dark)
      for (let u = -w / 2; u <= w / 2; u += 2.257) B.box(u, 0.496, 0, 0.053, 0.976, 0.167, 0x18433b)
    }
    const u = (27.4 + 23.406) * 0.5,
      v = (27.4 - 23.406) * 0.5
    B.origin(x + s * u, y - trenchDepth, z + v, (-s * Math.PI) / 4)
    B.box(0, 1.312, 0, 15.754, 2.627, 0.167, green)
    B.box(0, 2.676, 1.517, 15.98, 0.213, 3.502, dark)
    B.box(0, 2.641, 3.311, 16.03, 0.328, 0.185, maroon)
    B.box(0, 2.83, 3.328, 16.1, 0.083, 0.241, ivory)
    B.box(0, 0.39, 0.681, 14.537, 0.139, 0.661, 0x936c4f, 50)
    if (detail) {
      B.box(0, 1.561, 0.136, 14.8, 0.063, 0.187, light)
      for (let a of [-7.73, -2.61, 2.61, 7.73]) {
        B.tube(a, 0, 3.172, 0.066, 2.642, green, 0, 8)
        B.box(a, 0.197, 0.667, 0.141, 0.39, 0.337, dark)
      }
      B.tube(-6.62, 0.46, 0.64, 0.35, 0.914, 0xd85c2f, 0, 16)
      B.tube(-6.62, 1.366, 0.64, 0.373, 0.083, white, 0, 16)
      B.tube(-6.62, 0.445, 0.64, 0.363, 0.173, ivory, 0, 16)
    }
  }
}
export function stands(B, detail) {
  for (let s of tiers) observation(B, s, detail)
  outfield(B, detail)
  facilities(B, detail)
  batterLights(B, detail)
  B.origin(x, y, z)
  for (let [u, v] of bases) {
    B.origin(x + u, y, z + v, Math.PI / 4)
    B.box(0, 0.048, 0, 0.458, 0.093, 0.458, ivory)
    B.box(0, 0.091, 0, 0.424, 0.012, 0.424, white)
  }
  B.origin(x, y, z)
  B.quad(
    [-0.216, 0.019, 0.153],
    [0.216, 0.019, 0.153],
    [0.216, 0.019, -0.066],
    [-0.216, 0.019, -0.066],
    white,
  )
  B.quad([-0.216, 0.019, -0.066], [0.216, 0.019, -0.066], [0, 0.019, -0.282], [0, 0.019, -0.282], white)
  B.box(0, 0.255, mound, 0.604, 0.057, 0.158, white)
  // Automatic batting cage pitch feeder on the raised clay circle.
  B.origin(x, y + 0.254, z + mound)
  B.box(0, 0.128, 0, 1.12, 0.23, 1.052, steel)
  for (let s of sides) {
    B.box(0.29 * s, 0.821, 0.05, 0.083, 1.403, 0.087, green)
    B.beam([0.43 * s, 0.226, -0.331], [0.27 * s, 1.418, 0.025], 0.089, steel)
    B.tube(0.41 * s, 0.008, 0.154, 0.119, 0.266, dark, 0, 12)
    B.box(0.214 * s, 1.66, 0.084, 0.073, 0.85, 0.447, green)
    B.box(0.152 * s, 1.611, 0.161, 0.188, 0.272, 0.072, 0x8a5832)
  }
  B.box(0, 1.626, 0.277, 0.527, 0.482, 0.593, light)
  B.box(0, 1.637, -0.084, 0.271, 0.176, 0.253, 0x121415)
  B.tube(0, 1.83, 0.244, 0.113, 0.334, steel, 0, 9, 0.419)
  B.tube(0, 2.164, 0.244, 0.419, 0.248, 0x24453c, 0, 12)
  B.tube(0, 2.408, 0.244, 0.438, 0.053, ivory, 0, 12)
  B.tube(0, 2.46, 0.244, 0.36, 0.024, 0x292a2a, 0, 12)
  if (detail) {
    for (let k = 0; k < 16; k++) {
      let u = Math.sin(k * 2.4) * 0.066 * Math.sqrt(k),
        v = Math.cos(k * 2.4) * 0.066 * Math.sqrt(k)
      B.tube(u, 2.453, 0.244 + v, 0.041, 0.064, white, 0, 8)
    }
  }
}
