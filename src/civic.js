import { wayfinder } from './directory.js'
import { junction } from './traffic.js'
import { X, Z, shift, ground, hash, mod, rng } from './land.js'
const stone = 0xd2cfc1,
  chrome = 0x727e83,
  ink = 0x223339,
  warm = 0xffd79a,
  walnut = 0x895835,
  ivory = 0xf1e4c8
const palettes = [
  [0xbe6f48, 0x344b51, 0xf3dbad],
  [0xe0d5be, 0x7d422f, 0xe6ba7e],
  [0x62757b, 0x264246, 0xf0d8b7],
  [0xe9e2cf, 0xb97136, 0x52605c],
  [0xae9b77, 0x63463e, 0xf3e7bc],
  [0xdbae78, 0x385953, 0xe8d5a6],
]
function sign(B, x, y, z, w, n) {
  B.box(x, y, z - 0.033, w + 0.13, w * 0.25 + 0.12, 0.11, ink)
  B.quad(
    [x - w * 0.5, y - w * 0.125, z + 0.031],
    [x + w * 0.5, y - w * 0.125, z + 0.031],
    [x + w * 0.5, y + w * 0.125, z + 0.031],
    [x - w * 0.5, y + w * 0.125, z + 0.031],
    0xffffff,
    n,
  )
}
function art(B, x, y, z, w, h, n, side = 0) {
  const point = (u, v) => [
    x + (side ? 0 : u * w * 0.5),
    y + v * h * 0.5,
    z + (side ? side * u * w * 0.5 : 0),
  ]
  B.quad(point(-1, -1), point(1, -1), point(1, 1), point(-1, 1), 0xffffff, n)
}
function endwall(B, w, d, h, style, col) {
  for (let side of [-1, 1]) {
    let x = side * (w * 0.5 + 0.11)
    let W = Math.min(4.6, d * 0.54),
      H = W * 0.76
    B.box(x, 2.65, 0, 0.28, H + 0.19, W + 0.19, col)
    art(B, x + side * 0.17, 2.65, 0, W, H, 42 + (style % 5), -side)
    B.box(x + side * 0.13, 2.69 + H * 0.5, 0, 0.53, 0.17, W + 0.45, ink)
    B.box(x + side * 0.29, 2.6 + H * 0.5, 0, 0.16, 0.066, W + 0.06, warm, 7)
    for (let s of [-1, 1]) B.box(x, h * 0.5, s * (d / 2 - 0.28), 0.33, h, 0.4, col)
    for (let a = 6.08; a < h; a += 3.43)
      for (let s of [-1, 1]) {
        B.box(x, a, s * d * 0.22, 0.33, 1.92, 2.27, col)
        B.box(x + side * 0.11, a, s * d * 0.22, 0.22, 1.69, 2.1, 0x364349, 12)
        B.box(x + side * 0.28, a - 0.85, s * d * 0.22, 0.45, 0.15, 2.48, stone)
      }
  }
}
// A pair of open coffee houses anchor the waterfront and twin-tower districts.
function coffee(B, x, z, rot, kind) {
  const s = Math.cos(rot),
    y = ground(x, z) + 0.46
  const espresso = 0x49382b,
    teal = 0x285657
  B.origin(x, y, z, rot)
  B.shelter(19, 5.2, 11)
  endwall(B, 19, 11, 5.31, kind + 1, teal)
  B.box(0, -1.11, 0, 19, 2.22, 11, 0x837e73)
  B.block(0, -1.11, 0, 19, 2.22, 11)
  B.box(0, 0.025, 0, 18.9, 0.05, 10.98, 0xbe9863, 1)
  B.box(0, 2.52, -5.38, 19, 5.2, 0.29, 0x9b583d, 18)
  B.block(0, 2.52, -5.38, 19, 5.2, 0.29)
  B.box(0, 5.27, 0, 19.22, 0.34, 11.24, 0xcac9ba)
  B.box(0, 5.53, 0, 19.9, 0.21, 11.8, ink)
  B.box(0, 5.8, -1, 17, 0.43, 8.44, 0x4e6d73, 15)
  B.box(0, 5.9, -1, 0.16, 0.42, 8.44, chrome)
  for (let side of [-1, 1]) {
    B.box(side * 9.39, 2.52, 0, 0.27, 5.2, 11, 0xc4885e, 18)
    B.block(side * 9.39, 2.52, 0, 0.27, 5.2, 11)
    B.box(side * 9.19, 1.04, 0, 0.15, 2.15, 10.9, teal)
    B.box(side * 9.11, 2.13, 0, 0.15, 0.08, 10.9, walnut, 1)
    B.box(side * 9.19, 2.52, 5.41, 0.57, 5.12, 0.53, ink)
    B.box(side * 5.12, 0.4, 5.4, 8.1, 0.94, 0.24, 0x9a6041, 18)
    B.box(side * 5.12, 0.946, 5.4, 8.19, 0.096, 0.43, stone)
    B.block(side * 5.12, 2.51, 5.4, 8.1, 5.2, 0.24)
    for (let j = 0; j < 4; j++) {
      B.box(side * (1.15 + j * 1.94), 2.36, 5.37, 0.093, 3.61, 0.21, ink)
    }
    B.box(side * 1.07, 1.78, 5.42, 0.16, 3.56, 0.33, teal)
    B.box(side * 4.93, 3.24, 5.4, 8.29, 0.1, 0.25, ink)
    B.box(side * 6.12, 3.9, 6.25, 6.42, 0.16, 1.95, kind === 0 ? teal : 0x8d4a38)
    B.box(side * 6.12, 3.71, 7.18, 6.42, 0.32, 0.089, kind === 0 ? teal : 0x8d4a38)
    B.box(side * 6.12, 3.55, 7.18, 6.42, 0.051, 0.093, ivory)
    for (let j = 0; j < 3; j++) B.box(side * (3.53 + 2.56 * j), 3.8, 6.61, 0.94, 0.07, 0.165, warm, 7)
    for (let j = -2; j <= 2; j++) {
      B.box(side * 9.04, 3.12, j * 1.77, 0.24, 1.25, 1.43, 0x6e503e, 1)
      art(B, side * 8.896, 3.12, j * 1.77, 1.31, 1.04, 44 + j, side)
    }
    // Booths and window tables.
    B.box(side * 8.65, 0.292, 0.76, 1.07, 0.472, 7.73, teal, 13)
    B.block(side * 8.65, 0.79, 0.76, 1.07, 1.52, 7.73)
    B.box(side * 9.01, 0.929, 0.76, 0.42, 0.987, 7.73, teal, 13)
    for (let row = -1; row <= 1; row++) {
      const x = side * 7.39,
        z = row * 2.47 + 0.81
      B.tube(x, 0.06, z, 0.33, 0.09, ink, 0, 12)
      B.tube(x, 0.12, z, 0.094, 0.638, chrome, 0, 10)
      B.tube(x, 0.759, z, 0.706, 0.075, walnut, 1, 18)
      B.block(x, 0.54, z, 1.43, 1.08, 1.43)
      B.tube(x, 2.62, z, 0.31, 0.28, teal, 0, 18, 0.092)
      B.tube(x, 2.591, z, 0.265, 0.034, 0xffc674, 7, 16)
      B.tube(x, 2.88, z, 0.018, 2.3, ink, 0, 6)
      const a = x - side * 1.02
      B.box(a, 0.414, z, 0.591, 0.09, 0.552, walnut, 1)
      for (let k of [-1, 1])
        for (let l of [-1, 1]) B.box(a + k * 0.239, 0.244, z + l * 0.216, 0.061, 0.4, 0.061, walnut, 1)
      B.box(a, 0.483, z, 0.608, 0.076, 0.561, teal, 13)
      B.box(a - side * 0.26, 0.731, z, 0.073, 0.644, 0.573, walnut, 1)
      B.box(a - side * 0.212, 0.841, z, 0.043, 0.332, 0.539, teal, 13)
      B.block(a, 0.591, z, 0.591, 1.08, 0.576)
    }
  }
  B.box(0, 4.46, 5.42, 19, 1.32, 0.29, teal)
  B.box(0, 3.58, 5.42, 2.28, 0.58, 0.29, teal)
  B.box(0, 4.94, 5.66, 19, 0.14, 0.35, walnut, 1)
  sign(B, 0, 4.27, 5.81, 5.42, kind === 0 ? 25 : 31)
  sign(B, 0, 3.756, -5.11, 6.56, kind === 0 ? 25 : 31)
  // Counter, fluted joinery, pastry case, espresso machine and wall of cups.
  B.box(0.13, 0.54, -2.29, 10.87, 1.08, 1.46, 0xa47b49, 1)
  B.box(0.13, 0.58, -1.56, 10.74, 0.91, 0.079, 0x925f40, 9)
  B.box(0.13, 1.13, -2.27, 11.06, 0.14, 1.66, ivory)
  B.block(0.13, 0.64, -2.27, 11.06, 1.35, 1.66)
  B.box(0.16, 0.83, -4.81, 11.14, 1.56, 0.91, teal)
  for (let s of [-1, 1]) {
    B.box(5.89 * s, 3.54, -5.12, 3.96, 2.7, 0.21, walnut, 1)
    B.box(5.89 * s, 3.54, -4.97, 3.76, 2.51, 0.16, ink)
    art(B, 5.89 * s, 3.54, -4.865, 3.74, 2.32, s === -1 ? 40 : 41)
    B.box(s * 3.96, 1.24, -2.18, 2.13, 0.095, 1.16, espresso)
  }
  for (let j = 0; j < 2; j++) {
    B.box(0, 1.74 + 0.48 * j, -4.88, 7.06, 0.083, 0.59, walnut, 1)
    for (let i = 0; i < 15; i++)
      B.tube(-3.2 + 0.45 * i, 1.79 + 0.48 * j, -4.78, 0.092, 0.187, i % 3 ? ivory : teal, 0, 8, 0.116)
  }
  B.box(-1.84, 1.49, -2.37, 1.44, 0.55, 0.82, 0x8f3f26)
  B.box(-1.84, 1.813, -2.37, 1.48, 0.12, 0.88, chrome)
  for (let i of [-1, 0, 1]) B.tube(-1.84 + i * 0.37, 1.88, -2.44, 0.092, 0.14, ivory, 0, 8)
  B.box(0.58, 1.364, -2.254, 0.303, 0.35, 0.197, ink)
  B.box(0.58, 1.226, -2.245, 0.591, 0.053, 0.314, ink)
  B.box(0.58, 1.66, -2.12, 0.99, 0.57, 0.073, teal)
  art(B, 0.58, 1.66, -2.06, 0.87, 0.49, 47)
  for (let i = -4; i <= 4; i++) {
    B.box(i * 2.03, 4.9, 0, 0.27, 0.44, 10.83, walnut, 1)
    if (i % 2 === 0) B.box(i * 2.03, 4.66, 0.24, 0.1, 0.046, 9.14, warm, 7)
  }
  for (let j = 0; j <= 3; j++) {
    B.box(0, -0.081 - 0.14 * j, 5.72 + j * 0.4, 3.02, 0.169, 0.44, stone)
    B.block(0, -0.081 - 0.14 * j, 5.72 + j * 0.4, 3.02, 0.169, 0.44)
  }
}
function storefront(B, x, z, rot, key, short = false) {
  const random = rng(key)
  const w = short ? 11.43 : 16 + random() * 7.7,
    d = short ? 7.6 : 10.56
  const y = ground(x, z) + 0.18
  if (y < 4.3 || y > 265) return
  let h = 4.83 + 3.43 * Math.floor(random() * 3.37)
  const [color, trim, sand] = palettes[Math.floor(random() * palettes.length)]
  B.origin(x, y, z, rot)
  const corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([u, v]) => {
    let [a, , b] = B.point(w * u * 0.5, 0, d * v * 0.5)
    return ground(a, b)
  })
  if (Math.max(...corners) - Math.min(...corners) > 3.15) return
  B.box(0, h * 0.5 - 1, 0, w, h + 2, d, color, key % 3 === 0 ? 18 : 14)
  B.block(0, h * 0.5 - 1, 0, w, h + 2, d)
  endwall(B, w, d, h, key, trim)
  B.box(0, h, 0, w + 0.64, 0.43, d + 0.73, trim)
  B.box(0, h + 0.24, 0, w - 1.61, 0.27, d - 1.31, chrome, 15)
  B.box(0, h + 0.83, -0.49, 4.15, 1.17, 2.53, chrome, 9)
  const f = d * 0.5
  for (let s of [-1, 1]) {
    B.box(s * w * 0.25, 1.71, f + 0.05, w * 0.5 - 0.47, 2.99, 0.134, ink)
    B.box(s * w * 0.25, 1.71, f + 0.15, w * 0.5 - 0.81, 2.79, 0.09, 0x213641, 12)
    B.box(s * w * 0.25, 1.71, f + 0.21, 0.12, 2.98, 0.12, trim)
    B.box(s * (w / 2 - 0.24), 1.86, f + 0.17, 0.46, 4.66, 0.31, sand)
    B.box(s * 1.27, 1.46, f + 0.22, 0.18, 3.37, 0.25, trim)
  }
  B.box(0, 1.39, f + 0.21, 2.47, 3.04, 0.17, 0x2d3c43, 12)
  B.box(0, 1.39, f + 0.34, 0.147, 3.05, 0.13, trim)
  for (let s of [-1, 1]) B.box(s * 0.27, 1.21, f + 0.36, 0.08, 0.71, 0.18, stone)
  B.box(0, 3.44, f + 0.42, w - 0.09, 0.42, 1.06, trim)
  for (let s of [-1, 1]) {
    const a = s * w * 0.282,
      left = a - w * 0.194,
      right = a + w * 0.194
    B.quad(
      [left, 2.96, f + 1.67],
      [right, 2.96, f + 1.67],
      [right, 3.64, f + 0.36],
      [left, 3.64, f + 0.36],
      trim,
      key % 2 ? 38 : 0,
      right - left,
      1.53,
    )
    B.box(a, 2.86, f + 1.63, right - left, 0.26, 0.09, trim, key % 2 ? 38 : 0)
    B.box(a, 3.09, f + 0.59, 2.15, 0.06, 0.16, warm, 7)
  }
  for (let k = 5.88; k < h; k += 3.43) {
    B.box(0, k - 0.88, f + 0.24, w * 0.94, 0.069, 0.41, sand)
    for (let j = -1; j <= 1; j++) {
      B.box(j * w * 0.31, k, f + 0.09, w * 0.231, 1.92, 0.21, trim)
      B.box(j * w * 0.31, k, f + 0.21, w * 0.222, 1.75, 0.09, 0x2d4451, 12)
      B.box(j * w * 0.31, k, f + 0.34, 0.095, 1.84, 0.13, sand)
    }
  }
  sign(B, 0, 4.21, f + 0.41, 4.1, [28, 29, 30, 31, 25, 24][key % 6])
}
function terrace(B, x, z, u) {
  const y = ground(x, z)
  if (y < 5) return
  B.origin(x, y, z, 0)
  const fabric = u % 2 ? 0xb65c34 : 0x4a7270
  B.tube(0, -0.42, 0, 0.33, 0.61, ink, 0, 10)
  B.tube(0, 0, 0, 0.071, 3.2, walnut, 0, 8)
  B.tube(0, 0.87, 0, 0.86, 0.075, 0xc08d5b, 1, 12)
  B.block(0, 0.49, 0, 1.68, 1.04, 1.68)
  for (let j = 0; j < 8; j++) {
    const point = (i, h, r) => [Math.sin((i * Math.PI) / 4) * r, h, Math.cos((i * Math.PI) / 4) * r]
    B.quad(
      point(j, 2.61, 1.96),
      point(j + 1, 2.61, 1.96),
      [0, 3.27, 0],
      [0, 3.27, 0],
      j % 2 ? fabric : ivory,
    )
    B.quad(
      point(j, 2.42, 1.96),
      point(j + 1, 2.42, 1.96),
      point(j + 1, 2.61, 1.96),
      point(j, 2.61, 1.96),
      j % 2 ? fabric : ivory,
    )
    B.beam(point(j, 2.61, 1.96), [0, 3.245, 0], 0.042, walnut)
  }
  for (let j of [-1, 1]) {
    B.box(0.17, 0.45, j * 1.1, 0.65, 0.12, 0.58, walnut, 1)
    B.box(0.17, 0.78, j * 1.36, 0.63, 0.53, 0.11, fabric)
    for (let s of [-1, 1]) B.box(0.17 + s * 0.26, 0.14, j * 1.13, 0.087, 0.68, 0.414, ink)
    B.tube(j * 0.45, 0.918, -0.12, 0.093, 0.18, ivory, 0, 9)
  }
}
function trafficHeads(B, i, j) {
  junction(i, j, (ax, az, x, z, rot, axis, offset) => {
    const y = ground(ax, az)
    if (y < 4.9) return
    const shell = 0x253034
    const gold = 0xd89332
    const h = Math.max(y + 5.93, ground(x, z) + 5.94)
    B.origin(0, 0, 0)
    B.beam([ax, y + 5.83, az], [x, h, z], 0.151, shell)
    B.beam([ax, y + 6.24, az], [(ax + x) * 0.5, (y + 5.83 + h) * 0.5, (az + z) * 0.5], 0.061, shell)
    B.origin(x, h, z, rot)
    B.box(0, -0.51, 0.014, 0.144, 1.17, 0.169, shell)
    B.box(0, -0.913, 0.166, 0.509, 1.442, 0.209, gold)
    B.box(0, -0.913, 0.297, 0.462, 1.394, 0.104, shell)
    for (let k = 0; k < 3; k++) {
      const y = -0.47 - 0.445 * k
      B.box(0, y + 0.208, 0.438, 0.389, 0.028, 0.231, shell)
      for (let s of [-1, 1]) B.box(s * 0.187, y + 0.081, 0.393, 0.023, 0.274, 0.178, shell)
      B.quad(
        [-0.181, y - 0.181, 0.353],
        [0.181, y - 0.181, 0.353],
        [0.181, y + 0.181, 0.353],
        [-0.181, y + 0.181, 0.353],
        0xffffff,
        100 + (offset + 4) * 6 + axis * 3 + k,
      )
    }
  })
}
export function promenade(B, i, j, bar = B) {
  trafficHeads(B, i, j)
  for (const s of [-1, 1]) wayfinder(B, i, j, s)
  const z = j * Z,
    x = i * X
  let port = mod(i, 64) === 49 && j === 19,
    sol = mod(i, 64) === 26 && j === 3
  for (let side of [-1, 1]) {
    const b = z + side * 16.6
    const x0 = x + shift(b)
    for (let k of [-3, -2, -1, 1, 2, 3]) {
      const a = x0 + k * 64
      const key = Math.floor(hash(i & 63, j * 11 + k, side * 704) * 1024)
      if ((port || sol) && side === -1 && k === 1) coffee(bar, a, b, 0, port ? 0 : 1)
      else if (Math.abs(k) < 2 || key % 4) storefront(B, a, b, side === -1 ? 0 : Math.PI, key)
      let vz = z + k * 56,
        ax = x + shift(vz) + side * 16.8
      if (key % 5 && (!port || side === 1)) storefront(B, ax, vz, (-side * Math.PI) / 2, key + 17, true)
    }
    for (let s of [-1, 1]) {
      let a = x0 + s * 18.8
      if (s > 0 || port || sol) terrace(B, a, b, j + s + side)
      if (s < 0) terrace(B, a + s * 4.9, b + side * 0.2, j + 1)
      // Bollards, meeting point signs and a slatted bench at the corner.
      const ax = x + shift(z + side * 8.03) + s * 8.86,
        az = z + side * 8.03
      const y = ground(ax, az)
      if (y < 4.9) continue
      B.origin(ax, y, az, s > 0 ? -0.5 * Math.PI : 0.5 * Math.PI)
      B.tube(0, -0.3, 0, 0.104, 6.65, ink, 0, 8, 0.086)
      B.block(0, 2.68, 0, 0.188, 5.69, 0.188)
      B.box(0, 6.23, 0.81, 0.15, 0.21, 1.76, chrome)
      B.box(0, 6.09, 1.49, 0.73, 0.21, 1.03, 0xfed492, 7)
      B.box(0, 3.61, 0.21, 0.14, 1.24, 0.11, chrome)
      sign(B, 0, 3.55, 0.34, 3.14, port ? 26 : sol ? 27 : 35)
      B.box(0, 1.84, 0, 0.26, 2.72, 0.29, ink, 15)
      for (let n = 0; n < 3; n++) {
        let bx = x + shift(z + side * 5.92) + s * (11.25 + n * 2.65),
          bz = z + side * 5.92
        let h = ground(bx, bz)
        B.origin(bx, h, bz)
        B.tube(0, -0.22, 0, 0.109, 1.18, ink, 0, 8)
        B.tube(0, 0.81, 0, 0.112, 0.064, warm, 7, 8)
      }
      let bx = x0 + s * 36,
        bz = z + side * 8.94
      B.origin(bx, ground(bx, bz), bz, side === -1 ? 0 : Math.PI)
      for (let l = 0; l < 5; l++) B.box(0, 0.51, l * 0.118 - 0.19, 2.29, 0.087, 0.091, walnut, 1)
      for (let l = 0; l < 4; l++) B.box(0, 0.68 + l * 0.116, -0.26, 2.29, 0.092, 0.066, walnut, 1)
      for (let t of [-1, 1]) {
        B.box(0.91 * t, 0.23, 0, 0.086, 0.69, 0.55, ink)
        B.box(0.91 * t, 0.59, -0.31, 0.096, 1.02, 0.094, ink)
      }
    }
    for (let n = -6; n <= 6; n++) {
      if (!n) continue
      let a = x + shift(z) + n * 43.8 + side * 1.45,
        b = z + side * 5.92,
        y = ground(a, b)
      if (y < 3) continue
      B.origin(a, y, b)
      B.tube(0, -0.22, 0, 0.127, 7.9, chrome, 0, 7, 0.079)
      B.beam([0, 7.54, 0], [0, 7.96, -side * 2.23], 0.121, chrome)
      B.box(0, 7.933, -side * 2.27, 0.83, 0.19, 1.54, ink)
      B.box(0, 7.827, -side * 2.27, 0.71, 0.06, 1.43, warm, 7)
    }
  }
}
