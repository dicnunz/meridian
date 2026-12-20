import { local as lanternIslands } from './cays/book.js'
import { skipperView } from './helm.js'
import { support } from './swell.js'
import { landingPier } from './floatPier.js'
import { C, X, Z, ground, piers, wrap, hash, clamp } from './land.js'
import { Batch, solid } from './objects.js'
import { mesh } from './render.js'
const teak = 0xac7441,
  oak = 0x784328,
  ivory = 0xe4ded1,
  cream = 0xf9e7bf,
  navy = 0x213d47
const black = 0x20292c,
  metal = 0x9fa9a8,
  rope = 0xa79172,
  light = 0xffd497
function hull(B, paint) {
  const shape = [
    [-2.26, 0.91, 0.82],
    [-1.94, 1.04, 0.84],
    [0.5, 1.13, 0.91],
    [1.34, 1.08, 0.96],
    [2.57, 0.82, 1.02],
    [3.41, 0.42, 1.09],
    [4.08, 0.014, 1.19],
  ]
  for (let k of [-1, 1]) {
    for (let i = 1; i < shape.length; i++) {
      const a = shape[i - 1],
        b = shape[i]
      const pt = ([z, w, h], t = 0) => [
        k * w * [0.72, 0.98, 1, 1.03, 1.02, 0.91, 0.82][t],
        [-0.53, 0.28, h - 0.22, h - 0.14, h, h, 0.33][t],
        -z,
      ]
      for (let j = 0; j < 6; j++) {
        B.quad(
          pt(a, j),
          pt(b, j),
          pt(b, j + 1),
          pt(a, j + 1),
          [navy, paint, ivory, paint, teak, ivory][j],
          j === 4 ? 1 : 0,
          b[0] - a[0],
          0.24,
        )
      }
      B.quad(pt(a, 6), pt(b, 6), [0, 0.33, -b[0]], [0, 0.33, -a[0]], teak, 1, 1, b[0] - a[0])
      if (i > 2) {
        B.quad(
          pt(a, 5),
          pt(b, 5),
          [0, b[2] - 0.03, -b[0]],
          [0, a[2] - 0.03, -a[0]],
          0xad6d37,
          1,
          b[0] - a[0],
          1.09,
        )
        B.beam(pt(a, 5), pt(b, 5), 0.047, metal)
      }
      if (i > 2) {
        const up = (q) => [k * q[1] * 0.94, q[2] + 0.284, -q[0]]
        B.beam(pt(a, 5), up(a), 0.026, metal)
        B.beam(up(a), up(b), 0.029, metal)
      }
    }
  }
  B.box(0, 0.17, 2.214, 1.78, 1.32, 0.13, paint)
  B.box(0, 0.836, 2.19, 1.86, 0.097, 0.23, teak, 1)
  B.box(0, 0.544, 1.64, 1.84, 0.32, 0.81, ivory, 13)
  B.box(0, 0.743, 1.921, 1.81, 0.41, 0.18, cream, 13)
  B.box(0, 0.51, 2.4, 0.63, 0.66, 0.48, black)
  B.box(0, 0.858, 2.4, 0.59, 0.12, 0.44, metal)
  for (let k of [-1, 1]) {
    const x = k * 0.776
    B.tube(x, 0.931, -1.59, 0.101, 0.06, black, 0, 18)
    B.tube(x, 0.991, -1.59, 0.096, 0.037, metal, 0, 18, 0.084)
    B.tube(x, 1.029, -1.59, 0.077, 0.053, k > 0 ? 0x269c6b : 0xc24a31, 7, 18, 0.065)
    B.tube(x, 1.081, -1.59, 0.069, 0.036, metal, 0, 18, 0.027)
    B.tube(k * 0.48, 1.018, -2.72, 0.068, 0.047, black, 0, 12)
    B.tube(k * 0.48, 1.062, -2.72, 0.049, 0.081, metal, 0, 12)
    B.box(k * 0.48, 1.152, -2.72, 0.06, 0.029, 0.253, metal)
  }
  B.tube(0, 1.056, -3.655, 0.114, 0.089, black, 0, 16)
  B.tube(0, 1.14, -3.655, 0.096, 0.103, metal, 0, 16, 0.05)
  B.box(0, 1.264, -3.655, 0.25, 0.065, 0.059, metal)
}
function skipper(B) {
  hull(B, navy)
  B.box(0, 0.65, -0.71, 1.85, 0.66, 0.46, ivory)
  B.box(0, 0.958, -0.666, 1.76, 0.347, 0.29, oak, 1)
  B.box(0, 1.144, -0.74, 1.86, 0.062, 0.42, teak, 1)
  for (let j = 0; j < 4; j++) {
    B.box(0.17 + j * 0.061, 1.013, -0.483, 0.047, 0.082, 0.063, j === 3 ? 0xa74e26 : black)
    B.box(0.17 + j * 0.061, 1.066, -0.482, 0.022, 0.019, 0.061, light, 7)
  }
  B.box(0, 1.174, -0.658, 1.75, 0.017, 0.026, metal)
  B.box(0, 1.178, -0.924, 1.79, 0.014, 0.015, black)
  B.tube(0.46, 1.173, -0.78, 0.099, 0.054, black, 0, 24, 0.079)
  B.tube(0.46, 1.228, -0.78, 0.082, 0.041, metal, 0, 24, 0.056)
  B.tube(0.46, 1.27, -0.78, 0.051, 0.012, navy, 0, 24)
  // Recessed deck hatch, latch and a coil of mooring rope.
  B.box(0, 1.004, -1.979, 1.16, 0.123, 1.19, 0x734528, 1)
  B.box(0, 1.068, -1.979, 1.105, 0.037, 1.138, metal)
  B.box(0, 1.095, -1.979, 1.056, 0.028, 1.086, black)
  for (let j = -4; j <= 4; j++) B.box(j * 0.114, 1.112, -1.979, 0.108, 0.028, 1.063, 0xc18447, 1)
  B.box(0, 1.128, -1.615, 0.161, 0.023, 0.117, black)
  B.box(0, 1.152, -1.615, 0.14, 0.021, 0.089, metal)
  for (let j = 0; j < 156; j++) {
    const pt = (i) => {
      let a = i * 0.255,
        r = 0.055 + i * 0.00114
      return [0.212 + Math.sin(a) * r, 1.141 + 0.003 * Math.sin(4 * a), -2.21 + Math.cos(a) * r]
    }
    B.beam(pt(j), pt(j + 1), 0.024, j % 2 ? 0xb7a077 : 0xd6be91)
  }
  for (let k of [-1, 1]) {
    B.beam([k * 0.922, 1.13, -0.55], [k * 0.92, 1.19, -1.033], 0.034, metal)
    B.beam([k * 0.92, 1.19, -1.033], [k * 0.912, 0.932, -1.48], 0.031, metal)
    B.box(0.324 * k, 1.139, -2.501, 0.124, 0.024, 0.067, metal)
    for (let j = -2; j <= 2; j++) B.tube(0.352 * j, 1.166, -0.741, 0.012, 0.013, metal, 0, 8)
  }
  // The chart, fixed support and animated wheel are fitted on boarding.
}
function yacht(B, k) {
  hull(B, [navy, ivory, 0x9d4238, 0x315e64][k])
  B.box(0, 1.066, -0.19, 1.63, 0.55, 2.11, ivory)
  B.box(0, 1.307, -0.12, 1.67, 0.31, 1.76, 0x253a47, 12)
  B.box(0, 1.484, -0.12, 1.72, 0.074, 1.89, teak)
  B.tube(0, 1.18, -0.38, 0.079, 9.87, metal, 0, 9, 0.043)
  B.beam([0, 10.91, -0.38], [0, 1.08, -3.83], 0.025, rope)
  B.beam([0, 10.91, -0.38], [0, 0.85, 2.12], 0.025, rope)
  B.beam([0, 2.21, -0.38], [1.22, 2.21, 2.53], 0.084, metal)
  for (let s of [-1, 1]) {
    const at = (f, h) => {
      let len = f * (1 - h)
      return [
        s > 0
          ? len * 1.22 + 0.47 * Math.sin(Math.PI * f) * (1 - h)
          : -0.43 * Math.sin(Math.PI * f) * (1 - h),
        2.3 + h * (s > 0 ? 8.47 : 7.71),
        -0.38 + len * (s > 0 ? 2.92 : -2.89),
      ]
    }
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 5; i++) {
        let a = j / 7,
          b = (j + 1) / 7,
          u = i / 5,
          v = (i + 1) / 5
        B.quad(
          at(u, a),
          at(v, a),
          at(v, b),
          at(u, b),
          j == 1 && s > 0 ? [0x3e6884, 0xb28b61, 0xb95535, 0x4d8f88][k] : ivory,
          13,
          1,
          1,
          0.77 + 0.33 * Math.cos(2.62 * u + 0.4),
        )
      }
  }
  B.tube(0, 10.99, -0.38, 0.091, 0.18, light, 7, 8)
}
function jetty(B, d) {
  B.origin(d.x, 0, d.z, -d.yaw)
  landingPier(B)
  B.box(0, 0.74, -28.75, 5.3, 0.58, 58.5, oak, 1)
  B.box(0, 0.71, -34, 52, 0.57, 3.53, oak, 1)
  for (let j = 0; j < 117; j++)
    B.box(0, 0.982, 0.25 - j * 0.5, 5.37, 0.121, 0.488, j % 4 === 0 ? 0x99714c : 0xb58452, 1)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 46; j++) B.box(s * (2.94 + 0.5 * j), 0.98, -34, 0.481, 0.121, 3.58, 0xaa7b49, 1)
    for (let j = 0; j < 12; j++) {
      let q = -2 - j * 5
      if (Math.abs(q + 34) < 3.8) continue
      let x = s * 2.46
      B.tube(x, -1, q, 0.192, 2.54, oak, 1, 10, 0.174)
      B.tube(x, 1.545, q, 0.191, 0.091, metal, 0, 10)
      B.tube(x, 1.331, q, 0.191, 0.058, rope, 0, 9)
      if (j % 3 === 0 && s === 1) {
        B.tube(x, 1.54, q, 0.068, 2.64, black, 0, 8, 0.049)
        B.tube(x, 4.11, q, 0.17, 0.42, light, 7, 8)
        B.tube(x, 4.53, q, 0.33, 0.19, navy, 0, 9, 0.052)
      }
    }
    for (let j = 1; j <= 5; j++)
      for (let v of [-1, 1]) {
        let x = s * j * 5.09
        B.tube(x, -1, -34 + v * 1.56, 0.181, 2.31, oak, 1, 9)
        B.tube(x, 1.31, -34 + v * 1.56, 0.197, 0.082, metal, 0, 9)
      }
    B.box(2.37 * s, 2.83, -5, 0.17, 3.98, 0.17, teak, 1)
  }
  B.box(0, 4.52, -5, 5.15, 0.23, 0.52, teak, 1)
  B.box(0, 3.96, -5, 3.91, 1.11, 0.18, navy)
  B.quad(
    [-1.9, 3.49, -4.88],
    [1.9, 3.49, -4.88],
    [1.9, 4.44, -4.88],
    [-1.9, 4.44, -4.88],
    0xffffff,
    d === piers[0] ? 32 : 24,
  )
  for (let i of [6, 16, 43, 54]) {
    let x = i % 3 === 0 ? 1.83 : -1.86
    B.box(x, 1.42, -i, 0.821, 0.79, 0.847, 0x865a36, 1)
    B.box(x, 1.835, -i, 0.883, 0.083, 0.903, 0xa28152, 1)
    for (let j of [-1, 1]) B.box(x + j * 0.281, 1.43, -i, 0.066, 0.852, 0.92, metal)
  }
}
export function harbour() {
  const mat = solid(),
    B = new Batch()
  skipper(B)
  const helm = skipperView(mat)
  const boat = mesh(B.build(), mat, 1)
  boat.userData.kind = 'skiff'
  boat.userData.always = true
  boat.layers.enable(1)
  const yachts = [],
    small = []
  for (let i = 0; i < 4; i++) {
    const y = new Batch()
    yacht(y, i)
    yachts.push(y.build())
    let afar = new Batch()
    afar.box(0, 0.45, 0, 1.8, 1.03, 5.64, [navy, ivory, 0x9d4238, 0x315e64][i])
    afar.box(0, 0.93, -0.14, 1.79, 0.35, 5.45, ivory)
    afar.beam([0, 0.95, -0.38], [0, 11, -0.38], 0.113, metal)
    afar.quad([0, 2, -0.38], [1.23, 2, 2.72], [0, 10.8, -0.38], [0, 10.8, -0.38], cream)
    afar.quad([0, 2, -0.38], [0, 2, -3.22], [0, 10, -0.38], [0, 10, -0.38], ivory)
    small.push(afar.build())
  }
  for (let d of piers) {
    const m = new Batch()
    jetty(m, d)
    const dock = mesh(m.build(), mat, 0)
    dock.layers.enable(1)
    dock.userData.fastLimit = 315
  }
  const pool = []
  let next = 0,
    viewer
  function place(x, z, angle, f, t) {
    const hull = (Math.hypot(x - viewer.x, z - viewer.z, viewer.y) > 180 ? small : yachts)[f % 4]
    let obj = pool[next]
    if (!obj) {
      obj = mesh(hull, mat, 1)
      obj.userData.always = true
      obj.layers.enable(1)
      pool.push(obj)
    }
    next++
    obj.geometry = hull
    obj.visible = true
    const water = support(x, z, angle, t, viewer.storm)
    const wind = 0.016 * Math.cos(t * 1.17 - f * 1.31)
    obj.position.set(x, water.lift, z)
    obj.rotation.set(water.pitch * 0.83, -angle, water.heel + wind, 'YXZ')
  }
  return (p, t) => {
    viewer = p
    boat.visible = p.mode === 'boat'
    if (boat.visible) {
      boat.position.set(p.x, p.bob, p.z)
      boat.rotation.set(p.boat?.pitch || 0, -p.heading, p.roll, 'YXZ')
    }
    helm(boat, p, t)
    next = 0
    if (p.y < 2400) {
      for (let d of piers) {
        if (Math.hypot(d.x - p.x, d.z - p.z) > 2100) continue
        for (let k = 0; k < 4; k++) {
          let s = 14.6 * (k % 2 ? 1 : -1),
            length = k >= 2 ? 40.2 : 27.7
          place(
            d.x + d.u * length - d.v * s,
            d.z + d.v * length + d.u * s,
            d.yaw + (k < 2 ? Math.PI : 0) + 0.083 * Math.sin(k + t * 0.23),
            k,
            t,
          )
        }
      }
      const a = Math.round(p.x / X),
        b = Math.round(p.z / Z)
      for (let i = a - 1; i <= a + 1; i++)
        for (let j = b - 1; j <= b + 1; j++) {
          if (j < -32 || j > 31) continue
          for (let k = 0; k < 5; k++) {
            let n = hash(i & 63, j, k + 691),
              h = t * (0.017 + n * 0.011) + 6.28 * hash(i & 63, k, j)
            let x = (i + 0.21 + 0.57 * n) * X + Math.sin(h) * 137
            let z = (j + 0.18 + 0.67 * hash(j, k, i & 63)) * Z + Math.cos(h) * 119
            if (lanternIslands(x, z, 26) || ground(x, z) > -1.1 || Math.hypot(x - p.x, z - p.z) > 1950)
              continue
            place(x, z, Math.atan2(Math.cos(h) * 137, Math.sin(h) * 119), k, t)
          }
        }
    }
    for (let i = next; i < pool.length; i++) pool[i].visible = false
  }
}
