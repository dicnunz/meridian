import { common } from './bearings.js'
const { sin, cos, abs } = Math
export const gardens = []
function tree(x, z, h, kind) {
  const j = gardens.length
  gardens.push({
    x,
    z,
    h: h + 0.967 * sin(17.316 * j) + 0.574 * cos(6.19 * j),
    kind: kind ?? (j % 7 === 0 ? 3 : j % 3 === 0 ? 1 : 0),
  })
}
// Shield the backstage yard, but keep the approach through the east
// pasture open, and the view up to the outer drive from under the trees.
for (let j = 0; j < 14; j++) {
  tree(-64.6 + j * 9.845, -42.67 + 1.171 * cos(6.73 * j), 9.341 + 2.71 * sin(2.14 * j))
  if (!(j > 4 && j < 7) && j !== 13)
    tree(-63.161 + j * 9.831, 46.172 - 0.938 * cos(3.864 * j), 8.263 + 2.273 * cos(2.916 * j))
}
for (let j = 0; j < 9; j++) {
  tree(-67.481 + 1.541 * sin(17.12 * j), -33.62 + j * 8.776, 9.827 + 1.758 * cos(4.983 * j))
  tree(67.638 + 1.741 * cos(12.43 * j), -34.317 + j * 8.291, 11.34 + 3.573 * sin(1.97 * j))
}
for (let row of [
  [-61.738, 7.29, 6.68],
  [-37.137, 9.516, 6.914],
  [-61.994, 32.131, 8.143],
  [-31.3, 39.414, 6.962],
  [-48.174, 39.767, 6.173],
  [-55.411, -6.327, 8.321],
  [29.618, -21.143, 11.6],
  [23.81, -12.769, 9.421],
  [39.348, 10.852, 8.615],
  [44.51, 5.893, 11.747],
  [62.761, 16.375, 7.496],
  [30.112, 32.596, 9.108],
  [13.414, 34.415, 6.91],
  [4.671, 34.227, 8.996],
  [2.816, 12.041, 8.471],
  [8.374, 19.432, 8.054],
  [34.361, 28.137, 7.426],
  [53.981, 34.702, 9.413],
  [20.312, -31.741, 10.136],
  [-50.792, -14.662, 5.277],
])
  tree(...row)
export const picnic = [
  [2.16, 17.462, -0.16],
  [1.783, 23.881, 0.21],
  [7.067, 26.556, 0.47],
  [12.659, 24.39, -0.177],
  [16.581, 20.813, 0.231],
  [20.323, 24.936, 0.55],
  [17.786, 30.436, 1.91],
  [25.237, 29.529, 1.306],
  [26.817, 22.102, 0.78],
  [8.047, 11.332, -0.47],
  [-34.518, -6.188, 0.947],
  [-40.336, -6.351, 1.011],
  [-45.19, -1.91, 0.676],
  [-52.182, 1.29, 0.853],
  [-49.839, -7.19, 0.491],
  [38.727, 17.568, 1.49],
  [40.414, 23.337, 0.15],
  [40.79, 30.619, 0.53],
  [48.163, 31.331, 1.72],
].map(([x, z, a], i) => ({ x, z, a, i, c: cos(a), s: sin(a) }))
export const towers = []
function pair(x, z, u = 0) {
  towers.push({ x, z, a: u })
}
for (let j = 0; j < 6; j++)
  for (let s of [-1, 1])
    pair(
      -0.661 + j * 11.641 + (s > 0 && j === 3 ? 5 : s > 0 && j === 4 ? 3.73 : 0),
      40.762 + s * 4.6,
      0.069,
    )
for (let v of [
  [-27.419, 36.016],
  [-36.881, 37.416],
  [-55.161, 37.633],
  [-59.362, 23.013],
  [-56.682, 9.631],
  [-55.497, -12.264],
  [-57.11, -31.349],
  [-36.78, -34.911],
  [-15.218, -34.17],
  [6.592, -33.81],
  [19.49, -19.827],
  [35.39, -6.941],
  [37.566, 4.798],
  [33.131, 15.742],
  [13.139, 18.592],
  [3.947, 7.249],
  [-30.189, 8.459],
])
  pair(...v)
export function estateBlock(x, z, r) {
  for (let o of towers) {
    if (abs(o.z - z) > 0.232 + r || abs(o.x - x) > 0.232 + r) continue
    if ((x - o.x) ** 2 + (z - o.z) ** 2 < (0.18 + r) ** 2) return true
  }
  for (let o of gardens) {
    const w = 0.235 + o.h * 0.008
    if (abs(o.z - z) > w + r || abs(o.x - x) > w + r) continue
    if ((x - o.x) ** 2 + (z - o.z) ** 2 < (w + r) ** 2) return true
  }
  for (let o of picnic) {
    const u = x - o.x,
      v = z - o.z
    if (abs(v) > 1.76 + r || abs(u) > 1.76 + r) continue
    if (abs(u * o.c - v * o.s) < 1.188 + r && abs(u * o.s + v * o.c) < 1.012 + r) return true
  }
  return false
}
export function orchard(x, z, w, plant) {
  if (x > common.x + 78 || z > common.z + 54 || x + w < common.x - 78 || z + w < common.z - 54) return
  for (let o of gardens) {
    const a = common.x + o.x,
      b = common.z + o.z
    if (a >= x && a < x + w && b >= z && b < z + w) plant(a, b, o.h, o.kind, true)
  }
}
