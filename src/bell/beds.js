import { pivot, pipe, turned, patch, pathOf } from '../craft.js'
import {
  C,
  M,
  PI,
  tau,
  arc,
  blade,
  circle,
  flash,
  globeLamp,
  jewel,
  spline,
  plate,
  stud,
  disc,
  deck,
} from './iron.js'

// Long planting beds leave three aisles clear, with smaller paths at
// the cross streets. All offsets are measurements from the hall clock.
export const plots = [
  [-8.46, 35.161, 1.726, 5.911, 'citrus', 405],
  [-8.16, 18.631, 1.654, 6.882, 'palm', 792],
  [-8.16, -12.437, 1.769, 6.724, 'palm', 132],
  [-8.129, -29.624, 1.772, 5.838, 'citrus', 619],
  [7.863, 34.946, 1.599, 4.997, 'citrus', 615],
  [7.813, 15.329, 1.613, 5.949, 'palm', 341],
  [7.776, -16.666, 1.619, 6.318, 'citrus', 2135],
  [7.866, -35.77, 1.566, 5.224, 'palm', 592],
]
// At a 35 mm angle, the gallery railing shows close enough to make
// the metal clips and the curved inside of the mouldings visible.
function clipped(B, w, l, r, y0, h, c, m) {
  const z = l * 0.5
  const corners = [
    [w - r, z - r],
    [w - r, -z + r],
    [-w + r, -z + r],
    [-w + r, z - r],
  ]
  let n = 6
  const side = []
  for (let i = 0; i < 4; i++) {
    const [u, v] = corners[i]
    const at = (t) => [u + r * Math.sin(t), v + r * Math.cos(t)]
    for (let j = 0; j <= n; j++) {
      let t = (i + j / n) * PI * 0.5
      side.push([at(t), [Math.sin(t), 0, Math.cos(t)]])
    }
  }
  let lengths = 0
  for (let j = 0; j < side.length; j++) {
    const [[a, b], s] = side[j],
      [[p, q], v] = side[(j + 1) % side.length]
    const len = Math.hypot(p - a, q - b)
    B.quad([a, y0, b], [p, y0, q], [p, y0 + h, q], [a, y0 + h, b], c, m, len, h, 1, 4)
    B.soften(s, v, v, s)
    let t = (B.uvEnd ?? B.st.length) - 8
    B.st[t] = B.st[t + 6] = lengths
    lengths += len
    B.st[t + 2] = B.st[t + 4] = lengths
    B.quad([a, y0 + h, b], [p, y0 + h, q], [0, y0 + h, 0], [0, y0 + h, 0], c, m, len, Math.hypot(a, b))
  }
}
function bed(B, T, w, l) {
  const r = 0.547
  clipped(B, w - 0.049, l - 0.108, r, 0, 0.171, C.stone, M.block)
  clipped(B, w - 0.167, l - 0.328, r - 0.097, 0.133, 0.451, C.tide, M.tile)
  clipped(B, w - 0.098, l - 0.22, r - 0.043, 0.226, 0.049, C.copper, M.brass)
  clipped(B, w, l, r, 0.532, 0.135, C.warm, M.lime)
  clipped(B, w - 0.041, l - 0.087, r, 0.663, 0.042, C.marble, M.lime)
  clipped(B, w - 0.186, l - 0.382, r - 0.175, 0.702, 0.014, 0x47362a, M.dirt)
  B.block(0, 0.33, 0, w * 2, 0.663, l - 0.45)
  B.block(0, 0.33, 0, w * 2 - 0.44, 0.663, l)
  for (let k of [-1, 1]) {
    // Hand-set mosaic tile corners and iron mounting clips.
    for (let s of [-1, 1]) {
      let z = k * (l * 0.5 - r)
      T.box(s * (w - 0.143), 0.395, z, 0.119, 0.29, 0.182, C.iron, M.iron)
      T.box(s * (w - 0.15), 0.694, z, 0.306, 0.031, 0.156, C.brass, M.brass)
      T.box(s * (w - 0.031), 0.629, z, 0.119, 0.164, 0.156, C.copper, M.brass)
      jewel(T, s * (w - 0.051), 0.484, z, 0.041, 0.042, C.bright, M.brass, 6, 3)
    }
  }
}
export const baskets = []
for (let i = -6; i <= 6; i++) {
  if (Math.abs(i) === 2 || Math.abs(i) === 3) continue
  const z = i * 6 + 3
  baskets.push([14.986, 6.64, z, i])
}
function trough(B, T, x, y, z) {
  B.box(x, y, z, 0.451, 0.396, 3.73, C.tide, M.tile)
  B.box(x, y + 0.184, z, 0.503, 0.084, 3.817, C.rail, M.iron)
  B.box(x, y + 0.226, z, 0.411, 0.066, 3.681, 0x332821, M.dirt)
  for (let i of [-1, 0, 1]) {
    const u = z + 1.542 * i
    T.box(x - 0.219, y, u, 0.061, 0.473, 0.128, C.brass, M.brass)
    T.box(x - 0.003, y - 0.221, u, 0.532, 0.055, 0.109, C.brass, M.brass)
    T.box(x + 0.248, y + 0.146, u, 0.058, 0.747, 0.11, C.night, M.iron)
  }
}
export const urns = [
  [-12.867, -41.73, 1.03],
  [-12.867, 41.73, 1.018],
  [12.867, -41.73, 0.948],
  [12.867, 41.73, 1.03],
  [17.047, 31.941, 1.011],
  [17.047, 19.448, 0.827],
  [17.047, -19.448, 1.01],
  [17.047, -31.941, 0.831],
  [-24.922, 29.738, 0.941],
  [-24.921, -29.731, 0.941],
  [16.314, 38, 0.733, 6.24],
  [16.423, -38, 0.756, 6.24],
  [16.521, -10.171, 0.841, 6.24],
  [16.387, 10.17, 0.843, 6.24],
  [16.5, -0.047, 0.797, 6.24],
  [24.173, -5.766, 0.891, 6.24],
  [24.115, 5.89, 0.891, 6.24],
  [24.372, -17.667, 0.783, 6.24],
  [24.384, 17.762, 0.787, 6.24],
  [24.157, -35.555, 0.702, 6.24],
  [24.378, 35.436, 0.692, 6.24],
]
function vase(B, x, y, z, s) {
  const lathe = (profile, c, m, n = 16) =>
    turned(
      B,
      x,
      y,
      z,
      profile.map(([a, b]) => [a * s, b * s]),
      c,
      m,
      n,
    )
  lathe(
    [
      [0.436, 0],
      [0.463, 0.121],
      [0.425, 0.19],
      [0.463, 0.32],
      [0.537, 0.433],
      [0.643, 0.69],
      [0.662, 0.856],
      [0.568, 1.11],
    ],
    0x98462d,
    M.ceramic,
  )
  lathe(
    [
      [0.579, 0.976],
      [0.612, 1.051],
      [0.661, 1.067],
      [0.668, 1.146],
      [0.614, 1.149],
      [0.579, 1.117],
    ],
    C.warm,
    M.ceramic,
  )
  lathe(
    [
      [0.637, 0.637],
      [0.673, 0.773],
      [0.672, 0.841],
    ],
    C.tide,
    M.ceramic,
  )
  lathe(
    [
      [0.647, 0.797],
      [0.684, 0.834],
      [0.679, 0.856],
    ],
    C.brass,
    M.brass,
  )
  B.tube(x, y + 1.053 * s, z, 0.581 * s, 0.037 * s, 0x3e3326, M.dirt, 14)
  B.column(x, y + s * 0.58, z, s * 0.632, 1.16 * s)
}
export function planting(stock) {
  const B = stock('planter', { max: 168 })
  const T = stock('clips', { max: 78, quick: 0, cast: false })
  for (let [x, z, w, d] of plots) {
    B.origin(x, 0, z)
    T.origin(x, 0, z)
    bed(B, T, w, d)
  }
  B.origin(0, 0, 0)
  T.origin(0, 0, 0)
  for (let [x, y, z] of baskets) trough(B, T, x, y, z)
  for (let [x, z, s, y = 0] of urns) vase(B, x, y, z, s)
}
