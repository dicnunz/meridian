import { Batch } from '../../batch.js'
import { jewel } from '../../bell/iron.js'
import { patch, pivot } from '../../craft.js'
import { hash } from '../../land.js'
import { pool } from './grove.js'
import { filled } from './porcelain.js'
import { koiScale, shoalSize, portX } from './reeds.js'
const { PI, cos, sin, sqrt, max, min, abs } = Math
const tau = PI * 2
// The profile runs from the tail stalk to the nose. +Z is forward.
const widths = [
  [-0.165, 0.011, 0.019, -0.003],
  [-0.142, 0.012, 0.021, -0.002],
  [-0.119, 0.016, 0.034, -0.001],
  [-0.073, 0.027, 0.047, 0.001],
  [-0.011, 0.039, 0.057, 0.004],
  [0.055, 0.042, 0.054, 0.005],
  [0.092, 0.038, 0.043, 0.005],
  [0.136, 0.032, 0.035, 0.0],
  [0.161, 0.026, 0.021, -0.002],
  [0.182, 0.013, 0.012, -0.006],
  [0.187, 0.002, 0.005, -0.007],
]
export function koi(B, i) {
  const k = 10 + i,
    s = koiScale(i),
    bright = 0xfaf3d7,
    fins = i % 3 === 2 ? 0xeaa54d : 0xffecd1
  const point = (x, y, z) => [x * s, y * s, z * s]
  patch(
    B,
    14,
    widths.length - 1,
    (u, v, h, j) => {
      const [d, w, r, y] = widths[j]
      const f = tau * u,
        a = sin(f),
        b = cos(f)
      const pre = widths[max(0, j - 1)],
        after = widths[min(widths.length - 1, j + 1)]
      const slope = ((pre[1] - after[1]) * a * a + (pre[2] - after[2]) * b * b) / (after[0] - pre[0])
      return [point(a * w, b * r + y, d), [a * 1.279, b, slope], u, v]
    },
    bright,
    k,
  )
  // A forked tail. Fin rays begin on the centre line, then follow
  // the same flex function as the live spine in the vertex shader.
  for (let t of [1, -1]) {
    const fin = [
      point(0, 0.015 * t, -0.153),
      point(0.003, 0.057 * t, -0.227),
      point(0, 0.069 * t, -0.269),
      point(-0.003, 0.025 * t, -0.237),
      point(0.001, 0.002 * t, -0.202),
    ]
    B.quad(fin[0], fin[1], fin[2], fin[3], fins, k)
    B.quad(fin[0], fin[3], fin[4], point(0, 0, -0.14), fins, k)
    B.quad(point(0, 0, -0.139), point(0, 0, -0.204), point(-0.002, 0.011 * t, -0.218), fin[0], 0xd79650, k)
    for (let j = 0; j < 2; j++) {
      const u = j === 0 ? 0.067 : -0.053
      const radius = j === 0 ? 0.087 : 0.054
      B.quad(
        point(0.019 * t, -0.011, u),
        point(radius * t, -0.028, u - 0.042),
        point((radius - 0.012) * t, -0.034, u - 0.087),
        point(0.021 * t, -0.025, u - 0.063),
        fins,
        k,
      )
    }
    const x = t * 0.027 * s
    jewel(B, x, 0.007 * s, 0.151 * s, 0.0071 * s, 0.0081 * s, 0x191912, k, 6, 4)
    jewel(B, x * 1.187, 0.0082 * s, 0.153 * s, 0.0024 * s, 0.0035 * s, 0xf5e5a1, k, 4, 3)
  }
  B.quad(
    point(0, 0.047, 0.05),
    point(-0.006, 0.069, 0.011),
    point(-0.003, 0.049, -0.109),
    point(0, 0.026, -0.116),
    0xe19d58,
    k,
  )
  B.quad(
    point(-0.012, -0.008, 0.185),
    point(0.012, -0.008, 0.185),
    point(0.017, -0.012, 0.184),
    point(-0.013, -0.012, 0.183),
    0xa17255,
    k,
  )
}
function stream(B, i, j) {
  const k = 30 + i
  const a = (tau * j) / 6
  const out = j === 6 ? 0 : 0.26 + 0.055 * sin(j * 7.368 + 3.5 * i)
  // Height is normalised. The fraction of flight in u is retained
  // through the lift and drop, even where the stream is almost vertical.
  const point = (u, v) => {
    const h = 4 * u * (1 - u),
      r = out * u
    const w = (j === 6 ? 0.0151 : 0.0089) * (0.941 + 0.216 * h - 0.317 * u)
    const angular = v * tau
    return [[sin(a) * r + cos(angular) * w, h, cos(a) * r + sin(angular) * w], null, u, j + 0.5 * v]
  }
  patch(B, 34, 6, point, 0xdcfeff, k)
}
function spray(B, i) {
  const k = 40 + i
  for (let j = 0; j < 52; j++) {
    const a = hash(j, i, 299) * tau,
      r = hash(j, i, 653) * 0.352
    const x = sin(a) * r,
      z = cos(a) * r,
      h = hash(j, i, 782),
      s = 0.0037 + 0.00561 * hash(i, j, 419)
    const pt = (u, v, w) => [x + u * s, v * s, z + w * s]
    B.quad(pt(-1, 0, 0), pt(0, 1.44, 0.14), pt(1, 0, 0), pt(0, -1.44, -0.12), 0xddfafa, k)
    B.quad(pt(0, 0, 1), pt(0.29, 1.8, 0), pt(0, 0, -1), pt(-0.2, -1.8, 0), 0xd6fafd, k)
    for (let s = B.st.length - 16; s < B.st.length; s += 2) {
      B.st[s] = h
      B.st[s + 1] = hash(j, i, 772)
    }
  }
}
function feed(B) {
  for (let i = 0; i < 39; i++) {
    const x = hash(i, 81) * 1.211,
      z = hash(i, 681) - 0.5
    const a = hash(i, 495),
      s = 0.0097 + 0.0071 * hash(i, 626)
    const from = B.st.length
    jewel(B, x, 0, z, s, s * 0.716, i % 3 ? 0xe7a144 : 0xfece77, 53, 5, 3)
    for (let j = from; j < B.st.length; j += 2) {
      B.st[j] = a
      B.st[j + 1] = hash(i, 633)
    }
  }
}
export function poolParts(close = true) {
  const B = new Batch(true)
  filled(B, 1.102, 0.094, 0x2a8d91, 0)
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 7; j += close ? 1 : 3) stream(B, i, j)
    if (close) spray(B, i)
  }
  if (close) {
    for (let i = 0; i < shoalSize; i++) koi(B, i)
    feed(B)
  }
  return B
}
export function sheen() {
  const B = new Batch()
  filled(B, 1.091, pool.level, 0xc3f9ff, 0)
  return B
}
