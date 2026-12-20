// Citrine Arcade. Cast-iron span, two lower glazed aisles, open light
// well in the ridge, and a copper sunburst over each of the entrances.
import { streets } from './lots.js'
import { roof } from './crosshall.js'
import { panel } from './placards.js'
import { roundel } from './towers.js'
import { iron, slate, stone, gilt, cream, chalk, amber, pale } from './joiner.js'
const { PI, sin, cos, hypot } = Math
const { rise, shoulder, inner, outer, edge, bay } = roof
const pine = 0x152c36,
  mint = 0x265159,
  deco = 0x254552,
  patina = 0x337380
const lantern = 0xffc05a,
  copper = 0xcd8141,
  key = 0xe8b868,
  white = 0xffffff
const depth = 2 * bay
const louvre = [0x74a49d, 0x7bb2b4, 0x78a0a6, 0xb2d4c7, 0x86b1ad]
function posts(f, tall) {
  const h = tall ? shoulder : edge
  if (!f.mid) {
    f.box(0, 0.5 * h, 0, 0.431, h, 0.433, pine, 7)
    f.box(0, 0.582, 0, 0.69, 1.163, 0.694, stone, 17)
    return
  }
  f.box(0, 0.184, 0, 0.827, 0.365, 0.827, slate, 17)
  f.box(0, 0.701, 0, 0.716, 0.692, 0.714, pale, 17)
  f.box(0, 1.046, 0, 0.769, 0.159, 0.763, deco, 7)
  const profile = [
    [1.121, 0.319],
    [1.211, 0.364, pine, 7],
    [1.331, 0.273, mint, 7],
    [1.401, 0.294, key, 1],
    [1.435, 0.286, gilt, 1],
    [1.541, 0.224, mint, 7],
    [h - 1.117, 0.151, deco, 7],
    [h - 1.026, 0.183, key, 1],
    [h - 0.906, 0.173, mint, 7],
    [h - 0.771, 0.287, mint, 7],
    [h - 0.726, 0.297, gilt, 1],
    [h - 0.664, 0.226, pine, 7],
    [h - 0.291, 0.424, mint, 7],
    [h - 0.263, 0.446, gilt, 1],
  ]
  f.turned(0, 0, 0, profile, f.detail ? 20 : 9)
  f.box(0, h - 0.144, 0, 1.121, 0.261, 1.137, pine, 7)
  if (!f.detail) return
  for (let j = 0; j < 4; j++) {
    const o = f.pivot(0, 0, 0, PI * 0.5 * j)
    f.wall(0, 0.461, 0.366, 0.548, 0.495, mint, 7)
    roundel(f, 0, 0.722, 0.377, 0.216, deco, 7, 16)
    f.arc(0, 0.722, 0.381, 0.141, 0.144, 0.029, 0.019, gilt, 1, 16, 0, 2 * PI)
    roundel(f, 0, 0.722, 0.397, 0.059, gilt, 1, 9)
    f.box(0, h - 0.121, 0.57, 0.947, 0.049, 0.041, gilt, 1)
    f.box(0, 1.129, 0.332, 0.683, 0.036, 0.038, key, 1)
    f.origin(...o)
  }
  for (let j = 0; j < 10; j++) {
    const a = PI * 0.2 * j
    f.beam(
      [0.218 * sin(a), 1.563, 0.218 * cos(a)],
      [0.151 * sin(a), h - 1.163, 0.151 * cos(a)],
      0.029,
      pine,
      7,
    )
  }
}
function sill(f) {
  // Marble ribbons around the perimeter divide the floor into a
  // central promenade and a pair of arcades.
  const w = outer + 0.814,
    d = depth + 0.853
  for (let i = -3; i < 3; i++)
    for (let j = -2; j < 2; j++) {
      f.patch(((i + 0.5) * w) / 3, 0.031, ((j + 0.5) * d) / 2, w / 3, d / 2, 0xe1c89b, 62)
    }
  if (!f.mid) return
  for (let s of [-1, 1]) {
    for (let x of [inner - 0.677, inner + 0.61, outer - 0.442]) {
      f.patch(x * s, 0.041, 0, 0.281, 2 * d, pine, 7)
      f.patch(x * s, 0.044, 0, 0.118, 2 * d, gilt, 1)
    }
    for (let z of [depth + 0.761, depth + 0.317]) {
      for (let j = -2; j < 2; j++) {
        f.patch((j + 0.5) * w * 0.5, 0.048, z * s, w * 0.5, 0.127, deco, 7)
        if (f.detail) f.patch((j + 0.5) * w * 0.5, 0.05, z * s, w * 0.5, 0.052, amber, 7)
      }
    }
  }
  if (!f.detail) return
  // Inlaid compass rose, dead centre of the crossing.
  const mark = (i, r, scale = 1) => [r * cos(i), 0.055, scale * r * sin(i)]
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24,
      b = ((i + 1) * PI) / 24
    f.quad(mark(a, 0), mark(a, 2.317), mark(b, 2.317), mark(b, 0), deco, 7)
    for (let r of [1.875, 1.98, 2.216]) {
      const edge = (a, v) => [v * cos(a), 0.061, v * sin(a)]
      f.quad(edge(a, r), edge(a, r + 0.041), edge(b, r + 0.041), edge(b, r), gilt, 1)
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8,
      w = i % 2 ? 0.114 : 0.155,
      l = i % 2 ? 1.253 : 1.824
    const at = (t, r) => [r * cos(t), 0.067, r * sin(t)]
    for (const j of [-1, 1])
      f.quad(at(a, 0.0), at(a + j * w, 0.531), at(a, l), at(a, 0.0), j > 0 ? chalk : key, j > 0 ? 17 : 1)
  }
}
function rib(f) {
  const n = f.detail ? 40 : f.mid ? 23 : 12
  f.arc(0, shoulder, -0.144, inner - 0.291, rise - 0.284, 0.454, 0.288, deco, 7, n)
  f.box(0, shoulder - 0.15, 0, 2 * inner + 0.533, 0.338, 0.36, pine, 7)
  for (let s of [-1, 1]) {
    f.beam([inner * s, shoulder - 0.444, 0], [(outer + 0.626) * s, edge + 0.066, 0], 0.352, deco, 7)
    f.box(s * (outer + inner) * 0.5, edge - 0.126, 0, outer - inner, 0.213, 0.286, pine, 7)
  }
  if (!f.mid) return
  for (let j of [-1, 1]) {
    f.arc(0, shoulder, 0.163 * j - 0.044, inner - 0.371, rise - 0.364, 0.124, 0.086, key, 1, n)
    f.box(0, shoulder - 0.276, j * 0.213, 2 * inner, 0.061, 0.057, copper, 1)
  }
  f.arc(0, shoulder, -0.062, inner - 0.914, rise - 0.961, 0.121, 0.128, mint, 7, n)
  const ring = (t, r) => [(inner - r) * cos(t), shoulder + (rise - r) * sin(t), 0]
  for (let j = 0; j < n; j++) {
    const a = (j * PI) / n,
      b = ((j + 1) * PI) / n
    f.beam(ring(a, j % 2 ? 0.897 : 0.256), ring(b, j % 2 ? 0.263 : 0.895), 0.089, deco, 7)
    if (f.detail) f.beam(ring(b, 0.862), ring(b, 0.264), 0.067, pine, 7)
  }
  for (let side of [-1, 1]) {
    const corner = (x, y, h) => [side * x, y, h]
    f.beam(corner(inner, shoulder - 3.2, 0.0), corner(inner - 2.971, shoulder - 0.197, 0.0), 0.131, deco, 7)
    f.beam(corner(outer, edge - 2.11, 0.0), corner(outer - 2.084, edge - 0.12, 0.0), 0.118, deco, 7)
    f.beam(corner(inner, edge - 1.682, 0.0), corner(inner + 1.839, edge - 0.1, 0.0), 0.129, deco, 7)
    f.arc(
      side * (inner - 0.884),
      shoulder - 0.981,
      -0.049,
      0.744,
      0.744,
      0.073,
      0.098,
      gilt,
      1,
      14,
      0,
      2 * PI,
    )
    f.arc(side * (outer - 0.597), edge - 0.681, -0.049, 0.417, 0.411, 0.069, 0.098, gilt, 1, 12, 0, 2 * PI)
    const n = 7
    for (let k = 0; k < n; k++) {
      const p = (j, top) =>
        corner(
          inner + ((outer - inner) * j) / n,
          top ? shoulder - 0.497 - ((shoulder - edge - 0.543) * j) / n : edge - 0.085,
          0,
        )
      f.beam(p(k, k % 2 === 0), p(k + 1, k % 2 !== 0), 0.103, deco, 7)
      if (f.detail && k) f.beam(p(k, 0), p(k, 1), 0.076, mint, 7)
    }
    if (f.detail) {
      for (let k = 0; k < 6; k++)
        for (let dir of [-1, 1])
          roundel(f, side * (inner - k * 1.736), shoulder - 0.094, 0.208 * dir, 0.067, gilt, 1, 7)
      f.arc(
        side * (inner + 0.496),
        edge - 0.579,
        -0.038,
        0.387,
        0.384,
        0.052,
        0.084,
        copper,
        1,
        14,
        0,
        2 * PI,
      )
    }
  }
}
function canopies(f) {
  const n = f.detail ? 32 : 16
  for (let s of [-1, 1]) {
    // North light. The middle third of the ridge is open to the sky.
    const curve = (u, z, r = 0) => [s * cos(u) * (inner + r), shoulder + sin(u) * (rise + r), z]
    const stop = PI * 0.368
    const k = f.detail ? 12 : f.mid ? 8 : 4
    for (let j = 0; j < k; j++) {
      const a = (j * stop) / k,
        b = ((j + 1) * stop) / k
      const long = hypot((cos(b) - cos(a)) * inner, (sin(b) - sin(a)) * rise)
      const p = (z) => curve(a, z, 0.012),
        q = (z) => curve(b, z, 0.012)
      const metal = j < k * 0.19
      const parts = f.mid ? 4 : 1
      for (let i = 0; i < parts; i++) {
        const z = -depth - 0.26 + ((2 * depth + 0.52) * i) / parts,
          z1 = -depth - 0.26 + ((2 * depth + 0.52) * (i + 1)) / parts
        f.quad(p(z), p(z1), q(z1), q(z), metal ? patina : louvre[(j + i) % 5], metal ? 7 : 61, z1 - z, long)
      }
      if (f.mid) {
        const t = curve(a, 0, 0.061)
        f.box(...t, 0.127, 0.187, 2 * depth + 1.294, pine, 7)
        if (f.detail) {
          f.box(t[0], t[1] + 0.082, 0, 0.153, 0.037, 2 * depth + 1.391, copper, 1)
          for (let i = -3; i <= 3; i++) {
            const z = 0.5 * i * bay
            if (i % 2) f.beam(curve(a, z, 0.05), curve(b, z, 0.05), 0.102, iron, 7)
          }
        }
      }
    }
    const p = curve(stop, 0, 0.01)
    f.box(p[0], p[1], 0, 0.316, 0.623, 2 * depth + 1.242, mint, 7)
    if (f.mid) {
      f.box(p[0], p[1] + 0.321, 0, 0.449, 0.126, 2 * depth + 1.369, key, 1)
      f.box(p[0], p[1] - 0.283, 0, 0.416, 0.122, 2 * depth + 1.324, copper, 1)
      for (let i = -2; i <= 2; i++) {
        f.box(p[0], p[1] + 0.702, bay * i, 0.181, 1.312, 0.163, pine, 7)
        f.dome(p[0], p[1] + 1.369, bay * i, 0.183, 0.441, gilt, 1, 6, 2)
      }
    }
    const span = outer - inner + 0.956
    const x = s * inner,
      y = shoulder - 0.316,
      u = s * (outer + 0.956),
      v = edge + 0.097
    for (let i = 0; i < 4; i++) {
      const z = -depth - 0.643 + ((2 * depth + 1.286) * i) / 4,
        z1 = -depth - 0.643 + ((2 * depth + 1.286) * (i + 1)) / 4
      let a = [x, y, z],
        b = [x, y, z1],
        c = [u, v, z1],
        d = [u, v, z]
      f.quad(a, b, c, d, 0xa24e27, 5, z1 - z, span)
    }
    f.box(u, v - 0.061, 0, 0.281, 0.422, depth * 2 + 1.659, mint, 7)
    f.box(s * inner, shoulder - 0.061, 0, 0.34, 0.483, depth * 2 + 1.712, iron, 7)
    if (!f.mid) continue
    f.box(u, v - 0.198, 0, 0.341, 0.074, depth * 2 + 1.917, gilt, 1)
    f.box(s * inner, shoulder - 0.327, 0, 0.438, 0.077, depth * 2 + 1.82, key, 1)
    for (let j = 0; j <= n; j++) {
      const z = (j / n - 0.5) * (2 * depth + 1.389)
      f.beam([x, y + 0.061, z], [u, v + 0.049, z], 0.082, mint, 7)
    }
    for (let k = 0; k < 4; k++) {
      const a = (k + 0.5) / 4
      f.box(x + (u - x) * a, y + (v - y) * a - 0.187, 0, 0.123, 0.236, 2 * depth + 1.42, pine, 7)
    }
    f.box(outer * s, edge - 0.214, 0, 0.323, 0.419, 2 * depth + 0.586, mint, 7)
    f.box(outer * s, edge - 0.474, 0, 0.387, 0.093, 2 * depth + 0.673, copper, 1)
    if (f.detail)
      for (let j = -3; j <= 3; j++) {
        const z = j * 0.5 * bay
        f.beam([s * inner, shoulder - 0.884, z], [s * (inner - 1.127), shoulder, z], 0.079, pine, 7)
      }
  }
}
function wings(f) {
  // Scallop each open side. Never bring the overhead gates below 3.8m.
  const w = bay * 0.5
  const h = 1.393
  f.arc(0, edge - 1.872, -0.091, w - 0.067, h, 0.263, 0.192, mint, 7, f.mid ? 20 : 9)
  if (!f.mid) return
  for (let s of [-1, 1]) {
    f.arc(0, edge - 1.871, 0.139 * s - 0.037, w - 0.137, h - 0.069, 0.074, 0.071, gilt, 1, 18)
    for (let j = 0; j < 10; j++) {
      const x = ((j + 0.5) * (w - 0.386)) / 10
      const y = edge - 1.862 + h * Math.sqrt(1 - (x / (w - 0.087)) ** 2)
      f.box(s * x, (y + edge - 0.139) * 0.5, 0, 0.068, edge - 0.174 - y, 0.094, deco, 7)
    }
  }
}
function dial(f) {
  // The brass lion's eye throws slender rays across an opal fanlight.
  const h = shoulder - 0.127,
    n = f.detail ? 40 : f.mid ? 24 : 12
  for (let i = 0; i < n; i++) {
    const a = (PI * i) / n,
      b = a + PI / n
    const p = (t, r) => [cos(t) * inner * r, h + sin(t) * rise * r, 0.011]
    f.quad(p(a, 0.0), p(a, 0.96), p(b, 0.96), p(b, 0), louvre[(i + 2) % 5], 61, 2, 6.78)
    if (f.mid && i % 2 === 1) {
      f.beam(p(a, 0.142), p(a, 0.96), 0.124, pine, 7)
      if (f.detail) f.beam(p(b, 0.594), p(b, 0.96), 0.079, mint, 7)
    }
  }
  f.arc(0, h, 0.041, inner - 0.221, rise - 0.161, 0.49, 0.351, deco, 7, n)
  if (f.mid) {
    for (let r of [0.264, 0.624, 0.916]) f.arc(0, h, 0.041, inner * r, rise * r, 0.119, 0.134, key, 1, n)
    f.arc(0, h, 0.37, inner + 0.013, rise + 0.063, 0.077, 0.089, key, 1, n)
  }
  f.box(0, h - 0.403, 0.117, 2 * inner, 0.738, 0.417, mint, 7)
  f.box(0, h - 0.782, 0.21, 2 * inner, 0.106, 0.399, gilt, 1)
  f.box(0, h - 0.027, 0.21, 2 * inner + 0.119, 0.151, 0.463, gilt, 1)
  f.box(0, h - 2.621, 0.101, 10.877, 2.466, 0.412, pine, 7)
  panel(f, 46, 0, h - 2.621, 0.324, 10.583, 2.257, white, 58)
  const r = f.pivot(0, h - 2.621, -0.137, PI)
  panel(f, 72, 0, 0, 0, 10.583, 2.257, white, 58)
  f.origin(...r)
  f.box(0, h - 3.872, 0, 11.487, 0.209, 0.697, gilt, 1)
  f.box(0, h - 1.352, 0, 11.309, 0.204, 0.621, key, 1)
  for (let s of [-1, 1]) {
    f.box(s * 4.757, h - 0.987, 0, 0.187, 1.323, 0.266, deco, 7)
    if (!f.mid) continue
    f.box(s * 5.49, h - 2.587, 0.13, 0.192, 2.472, 0.468, copper, 1)
    f.beam([s * 5.664, h - 3.918, 0.0], [s * 7.51, h - 0.447, 0.0], 0.149, gilt, 1)
    f.beam([s * 5.681, h - 3.882, 0.014], [s * 4.474, h - 4.481, 0.024], 0.117, gilt, 1)
    f.arc(s * 6.077, h - 1.487, -0.036, 0.46, 0.46, 0.096, 0.134, key, 1, 18, 0, PI * 2)
    f.arc(s * 5.971, h - 2.656, -0.036, 0.219, 0.214, 0.081, 0.133, key, 1, 14, 0, PI * 2)
    const fin = (x, height) => {
      f.turned(
        x,
        h,
        0,
        [
          [0, 0.471],
          [0.264, 0.449, pine, 7],
          [0.447, 0.349, copper, 1],
          [1.16, 0.111, mint, 7],
          [1.318, 0.09, gilt, 1],
          [1.535, 0, gilt, 1],
        ],
        8,
      )
      f.light(x, h + height, 0.059, 2.073)
    }
    fin(s * inner, 1.332)
    if (f.detail)
      for (let j = 0; j < 14; j++) {
        const x = (0.5 + j) * 0.393
        roundel(f, x * s, h - 1.348, 0.362, 0.046, lantern, 3, 9)
        roundel(f, x * s, h - 3.879, 0.362, 0.046, lantern, 3, 9)
      }
    f.light(s * 4.731, h - 1.337, 0.382, 2.212)
  }
  if (!f.mid) return
  const y = h + 1.869
  f.arc(0, y, 0.146, 1.621, 1.621, 0.213, 0.37, pine, 7, n, 0, 2 * PI)
  roundel(f, 0, y, 0.298, 1.649, key, 1, n)
  f.arc(0, y, 0.319, 1.349, 1.349, 0.17, 0.006, cream, 3, n, 0, 2 * PI)
  roundel(f, 0, y, 0.339, 1.302, 0xe18c29, 50, n)
  for (let j = 0; j < 12; j++) {
    let t = (j * PI) / 6
    f.beam([0, y, 0.384], [1.224 * sin(t), y + 1.224 * cos(t), 0.398], 0.047, key, 1)
    roundel(f, 1.625 * sin(t), y + 1.625 * cos(t), 0.53, 0.079, cream, 3, 7)
  }
  roundel(f, 0, y, 0.416, 0.241, gilt, 1, 12)
  const k = f.pivot(0, y + 1.089, 0.453, 0.251)
  f.quad([0, 0, 0], [0.841, 0.373, 0.086], [1.231, 1.022, 0.174], [0.413, 0.884, 0.259], mint, 50)
  f.beam([0, 0, 0.023], [1.231, 1.022, 0.189], 0.061, gilt, 1)
  f.origin(...k)
  f.light(0, y, 0.635, 4.359)
}
export function oranges(add) {
  const { court, high, low, ribs, ends, strings } = streets().mercato
  const sides = []
  for (let o of strings)
    for (let s of [-1, 1]) sides.push({ ...o, x: o.x + s * outer, a: s * PI * 0.5, c: 0, s })
  add('arcade-floor', sill, [court], [27, 143, 389], [0, 66, 202], { noCast: true })
  add('ceramics', (f) => posts(f, true), high, [13, 88, 321], [0, 31, 164])
  add('ceramics-outer', (f) => posts(f, false), low, [13, 88, 311], [0, 39, 169])
  add('vault', canopies, [court], [24, 136, 1724], [0, 71, 883])
  add('atlas-rib', rib, ribs, [16, 103, 893], [0, 64, 679])
  add('orbit-wing', wings, sides, [28, 91, 321], [0, 42, 185])
  add('fan', dial, ends, [26, 176, 1111], [0, 81, 666])
}
