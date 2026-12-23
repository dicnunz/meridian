// The envelope is also visible in the surface of the lake. Preserve the
// water gable, silhouette and glazing even when the interiors are culled.
import { Casting, PI, TAU } from './casting.js'
import { M, colour } from './material.js'
import { ventX, ventY, ventR } from './crank.js'
const { cos, sin } = Math
const brick = colour(M.masonry, 0x97503a)
const cap = colour(M.keystone, 0xbba889)
const green = colour(M.coal, 0x1d3632)
const shade = colour(M.coal, 0x1b1e1a)
const bronze = colour(M.brass, 0x926844)
const light = colour(M.glass, 0x69563f)
const reveal = colour(M.coal, 0x412f24)
const crown = colour(M.verdigris, 0x38514a)
const faces = [1, -1]
// A simple annulus in the water face. Changing material by stone or pane
// preserves the uneven reflections when the whole window is 20 pixels.
function wheel(g, x, y, z, r, lo, mat, count = 40, from = 0, to = TAU) {
  const point = (a, d) => [x + d * cos(a), y + d * sin(a), z]
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * i) / count,
      b = from + ((to - from) * (i + 1)) / count
    g.face(
      point(a, lo),
      point(a, r),
      point(b, r),
      point(b, lo),
      Array.isArray(mat) ? mat[(i * 7 + i * i * 3) % mat.length] : mat,
    )
  }
}
const panes = [
  0x403738, 0x57514c, 0x443e35, 0x6e6a5c, 0x38332b, 0x4c4645, 0x948269, 0x52534c, 0x505859, 0x3d382c,
  0x67665b,
].map((v) => colour(M.glass, v))
function water(g) {
  const y = 8.22
  wheel(g, 0, y, 0.27, 4.616, 0.012, reveal, 48)
  wheel(g, 0, y, 0.31, 4.425, 4.014, [cap, M.stone, cap, cap, cap, M.lime, cap], 58)
  wheel(g, 0, y, 0.328, 4.009, 0.016, green, 48)
  let lo = 0.345
  for (let [r, band] of [
    [1.274, 0.116],
    [2.026, 0.098],
    [3.082, 0.107],
    [3.715, 0.102],
    [3.926, 0.113],
  ]) {
    wheel(g, 0, y, 0.34, r - band, lo, panes, 48)
    wheel(g, 0, y, 0.356, r, r - 0.046, bronze, 48)
    lo = r
  }
  for (let j = 0; j < 24; j++) {
    const a = (TAU * j) / 24
    g.roll([0, y, 0.379], a, () =>
      g.plane([2.08, 0, 0], [3.747, 0, 0], [0, j % 3 === 0 ? 0.157 : 0.093, 0], green),
    )
  }
  wheel(g, 0, y, 0.396, 0.345, 0.003, bronze, 24)
  for (let side of faces) {
    const x = side * ventX
    wheel(g, x, ventY, 0.31, ventR + 0.32, 0.01, reveal, 24)
    wheel(g, x, ventY, 0.36, ventR + 0.234, ventR, cap, 26)
    wheel(g, x, ventY, 0.384, ventR, 0.02, shade, 24)
    for (let i = 0; i < 6; i++)
      g.roll([x, ventY, 0.398], (TAU * i) / 6, () => {
        g.plane([0.521, 0, 0], [0.952, 0, 0], [0, 0.281, 0], M.bridge)
      })
    wheel(g, x, ventY, 0.418, 0.237, 0.003, M.stone, 16)
    g.box(side * 9.75, 5.72, 0.212, 0.611, 11.44, 0.608, brick, 34)
    g.box(side * 9.75, 2.14, 0.422, 0.82, 0.242, 0.381, cap, 34)
    g.box(side * 9.75, 0.69, 0.417, 0.912, 1.38, 0.441, M.stone, 34)
    g.box(side * 9.75, 11.43, 0.343, 0.867, 0.214, 0.49, cap, 34)
  }
  g.box(-4.73, 1.675, 0.321, 3.87, 3.35, 0.131, shade, 34)
  for (const s of faces) g.box(-4.73 + 2.094 * s, 1.72, 0.358, 0.361, 3.44, 0.32, cap, 34)
  g.box(-4.73, 3.488, 0.373, 4.52, 0.3, 0.44, M.stone, 34)
}
function lane(g) {
  g.box(4.73, 2.34, 0.36, 6.512, 4.68, 0.144, shade, 34)
  g.box(4.73, 4.89, 0.45, 7.495, 0.32, 0.455, cap, 34)
  for (let s of faces) g.box(4.73 + 3.456 * s, 2.36, 0.437, 0.413, 4.72, 0.42, cap, 34)
  for (let i = -1; i <= 1; i++) {
    g.box(i * 4.13, 8.183, 0.32, 3.23, 3.28, 0.236, shade, 34)
    g.box(i * 4.13, 6.492, 0.38, 3.524, 0.19, 0.371, M.stone, 34)
    for (let j = 0; j < 9; j++)
      g.plane([i * 4.13, 6.844 + j * 0.336, 0.49], [3.065, 0, 0], [0, 0.152, 0], green)
  }
}
function end(g, lake) {
  for (let s of faces) {
    const top = 14.35
    if (s === 1)
      g.face([3.68, 11.27, 0.224], [10.91, 11.27, 0.224], [10.91, 11.3, 0.224], [3.68, top, 0.224], brick)
    else
      g.face(
        [-10.91, 11.27, 0.224],
        [-3.68, 11.27, 0.224],
        [-3.68, top, 0.224],
        [-10.91, 11.3, 0.224],
        brick,
      )
    g.roll([7.54 * s, 12.84, 0.38], -0.403 * s, () =>
      g.plane([0, 0, 0], [8.39, 0, 0], [0, 0.273, 0], shade),
    )
  }
  g.box(0, 12.771, 0.092, 7.692, 3.437, 0.33, brick, 34)
  g.box(0, 15.341, 0.279, 7.712, 1.423, 0.19, crown, 34)
  g.box(0, 16.111, 0.36, 8.283, 0.221, 0.61, green, 34)
  if (lake) water(g)
  else lane(g)
}
function flank(g) {
  g.box(0, 1.171, 0.099, 50.98, 1.43, 0.35, M.stone, 34)
  for (let j = -3; j <= 3; j++) {
    const z = j * 7.2
    g.box(z, 5.58, 0.09, 4.964, 7.25, 0.266, shade, 34)
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 1.137
      const mat = panes[(9 + j * 3 + i * 2) % 11]
      g.plane([z + u, 5.61, 0.262], [1.029, 0, 0], [0, 6.824, 0], mat)
    }
    for (let i = 0; i < 4; i++) g.plane([z, 3.45 + i * 1.428, 0.298], [4.734, 0, 0], [0, 0.132, 0], green)
    g.box(z, 1.95, 0.196, 5.657, 0.293, 0.604, cap, 34)
    g.box(z, 9.297, 0.178, 5.391, 0.243, 0.413, cap, 34)
  }
  for (let j = -3.5; j <= 3.5; j++) {
    g.box(j * 7.2, 5.616, 0.199, 0.961, 11.33, 0.615, brick, 34)
    g.box(j * 7.2, 1.053, 0.231, 1.189, 2.113, 0.687, M.keystone, 34)
    g.box(j * 7.2, 10.84, 0.228, 1.213, 0.319, 0.751, cap, 34)
  }
  g.box(0, 10.995, 0.32, 51.38, 0.376, 0.386, shade, 34)
}
export function silhouette() {
  const g = new Casting()
  g.batch('stationDistant', { proxy: true }, () => {
    g.box(-2.4, -2.32, 4.26, 36.01, 4.651, 72.22, colour(M.stone, 0x645b49), 32)
    g.box(-2.4, -0.271, 4.26, 36.38, 0.383, 72.49, M.stone, 32)
    for (let i = 0; i < 10; i++) {
      const x = -19.779 + i * 3.84
      g.box(x, -1.446, -31.899, 0.408, 2.92, 0.393, green, 32)
      g.box(x, 0.346, -31.519, 0.089, 0.898, 0.09, M.coal, 32)
    }
    g.box(-2.42, 0.811, -31.518, 34.786, 0.087, 0.097, M.coal, 32)
    g.box(0, 5.671, 0, 21.926, 11.34, 50.783, brick, 32)
    g.box(0, 13.189, 0, 7.664, 5.77, 50.664, crown, 32)
    for (const s of faces) {
      g.roll([s * 7.54, 12.828, 0], -0.403 * s, () => g.box(0, 0, 0, 8.75, 0.463, 52.01, M.verdigris))
      g.yaw([s * 10.964, 0, 0], PI * 0.5 * s, () => flank(g))
      g.yaw([0, 0, 25.244 * s], s < 0 ? PI : 0, () => end(g, s < 0))
    }
    g.box(-14.37, 2.06, 0, 6.613, 4.163, 50.13, brick, 32)
    g.box(-14.497, 4.103, 0, 6.803, 0.281, 50.36, M.stone)
    for (let z of [-21.6, -16.086, -10.372, -5.061, 0, 4.961, 10.602, 15.577, 21.563])
      g.box(-17.654, 2.287, z, 0.213, 2.121, 2.547, light, 4)
    for (let z of [-25.147, 25.147]) g.box(-14.32, 2.291, z, 3.64, 1.78, 0.13, light, 32)
    g.roll([-14.542, 7.278, 12.41], 0.118, () => g.box(0, 0, 0, 6.737, 0.289, 10.33, M.green))
  })
  return g.finish()[0]
}
