// The little 35, the twin reflex and the large glass-plate outfit. Actual
// reels and camera bodies are repeated by the stock draw. Large examples
// in the window are made to scale as separate models.
import { PI, tau, C, M, circle, stud, disc, blade, plate, remap } from '../iron.js'
import { bevel, pivot } from '../../craft.js'
import { card, cards } from './labels.js'
import { counters, hallPt } from '../market/address.js'
import { moulding } from '../market/fixture.js'
const soot = 0x151819,
  pearl = 0xede1c9,
  silver = 0xc5bca9,
  red = 0xba3828,
  pine = 0x172323,
  leather = 0x3e2119,
  cobalt = 0x1d3041,
  glass = 0x17536b
const { cos, sin } = Math
export function badge(B, x, y, z, r, name, n = 20) {
  const [u, v, w, h] = cards[name],
    a = (u + w / 2) / 2048,
    b = 1 - (v + h / 2) / 1024
  const u0 = (w / 2 - 3) / 2048,
    v0 = (h / 2 - 3) / 1024
  const point = (t) => [x + r * cos(t), y + r * sin(t), z]
  for (let i = 0; i < n; i++) {
    const t = (i * tau) / n,
      g = ((i + 1) * tau) / n
    B.quad([x, y, z], point(t), point(g), [x, y, z], 0xffffff, name === 'shutter' ? 136 : 122, r * 2, r * 2)
    remap(B, a, b, a + u0 * cos(t), b + v0 * sin(t), a + u0 * cos(g), b + v0 * sin(g), a, b)
  }
}
function lens(B, x, y, z, r, depth, col = silver, n = 12) {
  // Helical focusing ring, knurled scale and a recessed coated element.
  circle(B, x, y, z + depth * 0.14, r * 0.944, 0.197 * r, 0.322 * depth, col, M.steel, n)
  circle(B, x, y, z + depth * 0.591, r * 0.831, 0.259 * r, 0.648 * depth, soot, M.rubber, n)
  circle(B, x, y, z + depth * 0.841, r * 0.86, 0.114 * r, 0.104 * depth, col, M.steel, n)
  badge(B, x, y, z + depth * 0.921, r * 0.91, 'shutter', n)
  circle(B, x, y, z + depth * 0.932, r * 0.872, 0.092 * r, 0.099 * depth, soot, M.steel, n)
  if (r > 0.043) {
    for (let i = 0; i < n; i++) {
      const u = (i * tau) / n
      B.beam(
        [x + 0.977 * r * cos(u), y + 0.977 * r * sin(u), z + depth * 0.373],
        [x + 0.977 * r * cos(u), y + 0.977 * r * sin(u), z + depth * 0.718],
        r * 0.061,
        pine,
        M.steel,
      )
    }
    B.box(x, y + r * 0.946, z + depth * 0.529, r * 1.18, 0.051 * r, depth * 0.412, soot, M.steel)
    for (let i = -5; i <= 5; i++)
      B.box(
        x + r * i * 0.102,
        y + r * 0.994,
        z + depth * 0.421,
        r * 0.024,
        0.02 * r,
        depth * (i % 3 ? 0.101 : 0.163),
        pearl,
        M.paper,
      )
  }
}
function camera(B, f = 1, kind = 0) {
  const twin = kind === 1,
    tall = twin ? 0.183 : 0.109
  const w = twin ? 0.117 : 0.183,
    c = kind === 2 ? leather : soot,
    col = kind === 2 ? C.brass : silver
  const t = tall * f,
    d = twin ? 0.115 * f : 0.069 * f
  bevel(B, 0, 0.5 * t, 0, w * f, 0.965 * t, d, 0.013 * f, c, M.rubber, { coarse: true })
  for (let side of [-1, 1]) {
    B.box(0, t * (0.5 + side * 0.434), 0, (w + 0.001) * f, t * 0.117, d * 1.013, col, M.steel)
    B.tube(side * w * 0.341 * f, t * 0.969, 0, 0.016 * f, 0.016 * f, col, M.steel, 10)
    B.tube(side * w * 0.341 * f, t + 0.013 * f, 0, 0.012 * f, 0.004 * f, c, M.steel, 10)
    B.box(side * w * 0.501 * f, t * 0.79, 0, 0.007 * f, 0.016 * f, 0.018 * f, col, M.steel)
  }
  if (twin) {
    B.box(0, t + 0.018 * f, 0, 0.068 * f, 0.036 * f, 0.079 * f, soot, M.rubber)
    B.box(0, t + 0.034 * f, 0, 0.069 * f, 0.005 * f, 0.077 * f, col, M.steel)
    for (let i of [0, 1])
      lens(B, 0, t * (0.289 + i * 0.393), d * 0.499, 0.0343 * f, (i ? 0.0371 : 0.042) * f, col)
    card(B, 0, t * 0.891, d * 0.531, 0.067 * f, 0.017 * f, 'brand')
  } else {
    B.box(0, t * 0.822, 0, w * f, 0.028 * f, d * 1.01, col, M.steel)
    for (let i of [-1, 1]) {
      const u = (i === -1 ? -0.057 : 0.029) * f
      B.box(u, t * 0.819, d * 0.529, 0.031 * f, 0.022 * f, 0.006 * f, soot, M.steel)
      B.box(u, t * 0.819, d * 0.578, 0.024 * f, 0.014 * f, 0.002 * f, glass, 136)
    }
    B.box(0.066 * f, t * 0.384, d * 0.493, 0.04 * f, 0.066 * f, 0.019 * f, c, M.rubber)
    B.box(0, t + 0.004 * f, 0, 0.033 * f, 0.008 * f, 0.026 * f, soot, M.steel)
    B.tube(0.035 * f, t, -0.013 * f, 0.008 * f, 0.0121 * f, red, M.steel, 9)
    lens(
      B,
      -0.006 * f,
      t * 0.42,
      d * 0.499,
      0.042 * f,
      (kind === 2 ? 0.093 : 0.057) * f,
      col,
      f > 1.22 ? 24 : 14,
    )
    disc(B, 0.069 * f, t * 0.812, d * 0.527, 0.009 * f, red, M.ceramic, 9)
    card(B, -0.061 * f, t * 0.526, d * 0.51, 0.042 * f, 0.015 * f, 'brand')
    if (f > 1.22) {
      for (let i = 0; i < 8; i++)
        B.box(
          (0.049 + 0.004 * i) * f,
          t * 0.389,
          0.045 * f,
          0.0016 * f,
          0.054 * f,
          0.004 * f,
          pine,
          M.steel,
        )
      for (let i of [-1, 1])
        for (let k = 0; k < 20; k++)
          B.tube(
            (i * w * 0.341 + 0.016 * cos((k * tau) / 20)) * f,
            t,
            0.016 * f * sin((k * tau) / 20),
            0.00081 * f,
            0.0123 * f,
            pearl,
            M.steel,
            4,
          )
      B.box(-0.022 * f, t * 0.416, -d * 0.514, 0.076 * f, 0.044 * f, 0.005 * f, leather, M.wood)
      moulding(
        B,
        -0.022 * f,
        t * 0.416,
        -d * 0.566,
        0.079 * f,
        0.048 * f,
        col,
        M.steel,
        0.002 * f,
        0.004 * f,
      )
      B.box(-0.057 * f, t * 0.814, -d * 0.56, 0.028 * f, 0.022 * f, 0.01 * f, soot, M.rubber)
    }
  }
}
export function tripod(B, x, y, z, a = 0) {
  pivot(B, x, y, z, a, () => {
    // Three spliced legs and a brass levelling head.
    for (let i = 0; i < 3; i++) {
      pivot(B, 0, 0, 0, (i * tau) / 3, () => {
        for (let k of [-1, 1]) {
          B.beam([k * 0.045, 0.987, 0.129], [k * 0.032, 0.298, 0.434], 0.037, C.maple, M.wood)
          B.beam([k * 0.044, 0.296, 0.434], [k * 0.045, 0.264, 0.448], 0.041, C.brass, M.brass)
        }
        B.beam([0, 0.774, 0.221], [0, 0.018, 0.556], 0.046, C.oak, M.wood)
        B.beam([0, 0.018, 0.556], [0, 0.139, 0.502], 0.052, C.iron, M.iron)
        B.box(0, 0.624, 0.289, 0.131, 0.038, 0.062, C.copper, M.brass)
        B.beam([0, 0.61, 0.269], [0.253, 0.587, -0.131], 0.009, C.copper, M.brass)
      })
    }
    B.tube(0, 0.966, 0, 0.185, 0.042, C.oak, M.wood, 12)
    B.tube(0, 1.009, 0, 0.126, 0.066, C.brass, M.brass, 12)
    B.box(0, 1.093, 0.048, 0.384, 0.04, 0.646, C.maple, M.wood)
    for (let k of [-1, 1]) {
      B.box(k * 0.157, 1.119, 0.05, 0.018, 0.014, 0.626, C.brass, M.brass)
      B.box(k * 0.172, 1.322, -0.193, 0.036, 0.406, 0.048, C.oak, M.wood)
      B.beam([k * 0.189, 1.127, 0.137], [k * 0.189, 1.397, -0.193], 0.018, C.brass, M.brass)
    }
    B.box(0, 1.338, -0.197, 0.521, 0.412, 0.07, C.maple, M.wood)
    for (let j = 0; j < 14; j++) {
      let f = j / 14,
        z = -0.15 + j * 0.028
      B.box(0, 1.349, z, 0.438 - 0.142 * f, 0.336 - 0.099 * f, 0.029, 0x2d1721, M.rubber)
      B.box(0, 1.349, z, 0.461 - 0.143 * f, 0.361 - 0.099 * f, 0.013, 0x653239, M.rubber)
    }
    B.box(0, 1.332, 0.252, 0.386, 0.387, 0.041, C.maple, M.wood)
    moulding(B, 0, 1.332, 0.281, 0.357, 0.328, C.oak, M.wood, 0.025, 0.03)
    B.box(0, 1.341, 0.286, 0.287, 0.24, 0.011, soot, M.rubber)
    lens(B, 0, 1.348, 0.293, 0.118, 0.169, C.brass, 28)
    B.box(0, 1.125, 0.369, 0.406, 0.077, 0.04, C.oak, M.wood)
    card(B, 0, 1.125, 0.393, 0.151, 0.054, 'brand')
    for (let side of [-1, 1]) {
      stud(B, side * 0.159, 1.132, 0.391, 0.019)
      stud(B, side * 0.162, 1.469, 0.297, 0.012)
    }
  })
}
function roll(B, film) {
  if (film) {
    B.box(0, 0.041, 0, 0.154, 0.082, 0.083, 0xeab039, M.paper)
    card(B, 0, 0.041, 0.042, 0.154, 0.082, 'film')
    pivot(B, 0, 0, 0, PI, () => card(B, 0, 0.041, 0.042, 0.154, 0.082, 'filmBack'))
    B.box(0, 0.083, 0, 0.151, 0.003, 0.061, 0xe85927, M.paper)
    for (let k of [-1, 1])
      pivot(B, k * 0.078, 0, 0, (k * PI) / 2, () => card(B, 0, 0.041, 0.0, 0.081, 0.082, 'prism'))
  } else {
    B.tube(0, 0, 0, 0.039, 0.099, 0xe9af31, M.paint, 11)
    for (let y of [0, 0.093]) B.tube(0, y, 0, 0.043, 0.007, soot, M.rubber, 11)
    B.tube(0, 0.1, 0, 0.016, 0.013, soot, M.rubber, 9)
    B.box(0.031, 0.049, -0.012, 0.064, 0.093, 0.028, soot, M.rubber)
    B.tube(0, 0.029, 0, 0.04, 0.019, red, M.paint, 11)
    B.box(0.099, 0.04, -0.012, 0.082, 0.066, 0.002, 0x603628, M.rubber)
    for (let h of [0.016, 0.066])
      for (let j = 0; j < 6; j++) B.box(0.069 + j * 0.012, h, -0.01, 0.006, 0.005, 0.002, pearl, M.paper)
  }
}
export function equipment(stock) {
  const bins = Array.from({ length: 5 }, () => [])
  for (let k = 0; k < 5; k++) {
    const B = stock(['rangefinder', 'reflex', 'telephoto', 'colour', 'spool'][k], {
      max: k <= 2 ? 13 : 11,
      cast: false,
      repeat: bins[k],
    })
    if (k <= 2) camera(B, 1.14, k)
    else roll(B, k === 3)
  }
  return (k, x, y, z, a = 0) => bins[k].push(hallPt(counters.annex, x, y, z, a))
}
export { camera }
