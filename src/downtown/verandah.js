// Courtyard gardens and private galleries. Use the slab and lease
// measurements from the tower, so the pot still sits on the same rail
// when the resident's chair comes into view.
import { rng } from '../land.js'
import { verandah, firstFloor } from './courses.js'
const { sin, cos, round, max, min } = Math
const signs = [-1, 1]
const stone = 0xbcb4a6,
  soil = 0x392b26,
  verdigris = 0x344742,
  brass = 0xb39967,
  steel = 0x293033
const leaf = [0x244935, 0x294627, 0x6a8039, 0x43572b, 0x465d3a, 0x597845, 0x455834, 0x9b9d5b]
const glaze = [0xc2784e, 0x914a31, 0xe7dfc6, 0x366961, 0x3e4742, 0xb29771]
const flowers = [0xf5d4be, 0xbb4441, 0xf7cf81, 0xbcb2e2, 0xf5ede0, 0xe27845]
const reed = [0xc7975f, 0xbc7b41, 0x7a492c, 0xb29e72]
const cloth = [0xbcbcad, 0x85322b, 0x586f78, 0x254a45, 0xba8c50, 0xbfb193]
const steps = 2.39996323

// Alternate long arching leaves and upright stems. Keep the same roots
// and changes of scale on the rail when adding the finer stems close up.
export function spray(B, x, y, z, size, k, fine, bloom, drape = 0) {
  const r = rng(64907 + 653 * k + (fine ? 2227 : 0))
  const turn = r() * 6.28
  const n = 13
  for (let i = 0; i < n; i++) {
    const a = turn + i * steps
    const h = size * (0.39 + r() * 0.91),
      radius = size * (0.24 + 0.49 * r())
    const f = sin(a),
      g = cos(a)
    const dark = leaf[(i + (k >> 3)) & 7],
      green = leaf[(k + 1 + 3 * i) & 7]
    const arc = size * (0.091 + 0.079 * r())
    const drop = drape * size * min(1, 0.18 + g) * 1.94
    const p = (t, u) => [
      x + radius * t * f + u * g,
      y + h * t * (1.42 - 0.87 * t) - drop * t * t,
      z + radius * t * g - u * f,
    ]
    const root = p(0, 0),
      b = p(0.516, -arc * 0.554),
      c = p(0.615, arc * 0.61)
    const tip = p(1, 0)
    if (!fine) {
      B.quad(root, b, tip, c, i % 3 === 0 ? dark : green, 564, radius, 0.191, 0.769 + 0.031 * i)
      continue
    }
    const mid = p(0.57, 0)
    B.quad(root, b, p(0.918, -arc * 0.356), mid, green, 564, radius, 0.12)
    B.quad(root, mid, p(0.912, arc * 0.282), c, dark, 564, radius, 0.12)
    B.quad(p(0.918, -arc * 0.356), tip, p(0.912, arc * 0.282), mid, green, 564, 0.116, 0.064)
    if (i % 4 === 0 && bloom != null) {
      const end = [tip[0], tip[1] + 0.384 * size, tip[2]]
      B.beam(root, end, 0.009, dark, 14)
      for (let j = 0; j < 5; j++) {
        const m = j * 1.2566 + a
        const petal = (v, l, t) => [
          end[0] + cos(m) * v + sin(m) * l,
          end[1] + t,
          end[2] + sin(m) * v - cos(m) * l,
        ]
        B.quad(
          end,
          petal(0.03, 0.017, 0.02),
          petal(0.045, 0.0, 0.024),
          petal(0.03, -0.023, 0.022),
          bloom,
          14,
        )
      }
    }
  }
}
function trough(B, u, y, z, s, id, edge, fine) {
  const width = 1.003 + 0.101 * (id % 5)
  const depth = 0.284
  const pot = glaze[id % glaze.length]
  if (!fine) {
    B.box(u, y + 0.803, z, width, 0.297, depth, pot, 58)
    B.box(u, y + 0.958, z, width + 0.063, 0.058, depth + 0.052, pot, 14)
    B.box(u, y + 0.992, z, width - 0.053, 0.018, depth - 0.059, soil, 63)
  } else {
    for (const f of signs) {
      const x = u + f * width * 0.341
      B.box(x, y + 0.681, z, 0.034, 0.052, 0.394, edge, 14)
      B.box(x, y + 0.843, z - 0.202 * s, 0.046, 0.446, 0.042, edge, 14)
      B.box(x, y + 1.086, z - 0.16 * s, 0.044, 0.033, 0.134, edge, 14)
      B.box(x, y + 0.815, z + s * 0.146, 0.037, 0.298, 0.032, edge, 14)
    }
  }
  const count = round(width / 0.266)
  for (let i = 0; i < count; i++) {
    const a = u + width * ((i + 0.5) / count - 0.5)
    spray(
      B,
      a,
      y + 0.997,
      z,
      0.27 + 0.034 * ((id + i * 3) % 5),
      id + i,
      fine,
      flowers[(id >> 2) % 6],
      i % 2 ? 0.174 : 0.023,
    )
  }
}
function stool(B, x, y, z, s, f, ink, col) {
  B.box(x, y + 0.43, z, 0.506, 0.077, 0.512, ink, 51)
  const back = x + 0.225 * f
  B.box(back, y + 0.703, z, 0.083, 0.52, 0.514, ink, 51)
  B.box(x - 0.032 * f, y + 0.503, z, 0.449, 0.098, 0.509, col, 56)
  for (const dx of signs)
    for (const dz of signs) {
      B.beam(
        [x + dx * 0.264, y, z + 0.239 * dz],
        [x + dx * 0.18, y + 0.423, z + 0.164 * dz],
        0.037,
        steel,
        14,
      )
    }
}
function breakfast(B, x, y, z, s, key) {
  const ink = reed[key % 4],
    col = cloth[(key >> 4) % 6]
  stool(B, x - 0.769, y, z + 0.093 * s, s, -1, ink, col)
  stool(B, x + 0.748, y, z - 0.127 * s, s, 1, ink, col)
  B.tube(x, y + 0.753, z, 0.411, 0.064, ink, 51, 12)
  B.tube(x, y + 0.38, z, 0.057, 0.761, steel, 14, 7)
  B.tube(x, y + 0.04, z, 0.274, 0.062, steel, 14, 9, 0.155)
  B.tube(x, y + 0.82, z, 0.041, 0.059, stone, 58, 9, 0.047)
  B.tube(x, y + 0.856, z, 0.037, 0.007, soil, 14, 8)
  B.box(x - 0.184, y + 0.795, z - 0.069, 0.214, 0.015, 0.291, 0xc7ab79, 54)
  B.box(x - 0.19, y + 0.807, z - 0.077, 0.221, 0.01, 0.302, 0xe8e4d0, 54)
}
function safetyGlass(G, x, y, z, s, d, half) {
  const n = max(2, round((half * 2) / 2.111))
  const panel = (2 * half) / n
  const h = z + s * d
  const l = y + 0.101,
    t = y + 1.038
  for (let k = 0; k < n; k++) {
    const a = x - half + k * panel + 0.029,
      b = a + panel - 0.058
    G.quad([a, l, h], [b, l, h], [b, t, h], [a, t, h], 0x759ca2)
  }
  for (const f of signs) {
    const a = x + f * half
    G.quad([a, l, z], [a, l, h], [a, t, h], [a, t, z], 0x7d99a1)
  }
}
function riseBay(B, glass, t, fine) {
  const { w, d, h, key, entry, base } = t
  const start = firstFloor(h, t.type, entry, base)
  B.origin(t.a, base, t.b)
  glass?.origin(t.a, base, t.b)
  verandah(w, d, h, start, key, ({ x, y, z, s, id, j, half, depth, edge, outer }) => {
    if (fine && glass && !outer) safetyGlass(glass, x, y, z, s, depth, half)
    if (j > 15 && h - y > 13) return
    const side = id % 7 > 3 ? 1 : -1
    const end = z + s * depth
    if (id % 7 < 4) trough(B, x + half * 0.51 * side, y, end + s * 0.163, s, id, edge, fine)
    if (id % 5 === 1 || id % 9 === 4) {
      const ax = x - side * (half - 0.637)
      const az = z + s * depth * 0.58
      if (!fine) B.tube(ax, y + 0.273, az, 0.239, 0.526, glaze[id % 6], 58, 9, 0.319)
      else {
        B.tube(ax, y + 0.522, az, 0.336, 0.098, glaze[id % 6], 58, 10)
        B.tube(ax, y + 0.576, az, 0.301, 0.016, soil, 63, 10)
      }
      spray(B, ax, y + (fine ? 0.587 : 0.535), az, 0.948, id * 13, fine, null)
    }
    if (!fine) return
    if (half > 3.51 && (id % 5 === 2 || id % 5 === 3))
      breakfast(B, x + side * (half - 1.527), y, z + s * 0.5 * depth, s, id)
    // A few small floor tiles and a recessed water outlet.
    if (id % 5 !== 0) {
      B.tube(x - side * (half - 0.331), y + 0.013, z + 0.396 * s, 0.079, 0.023, steel, 14, 8)
      for (let k = -1; k <= 1; k++)
        B.box(
          x - side * (half - 0.331) + k * 0.041,
          y + 0.029,
          z + 0.396 * s,
          0.019,
          0.01,
          0.118,
          brass,
          14,
        )
    }
  })
}
function pocketGarden(B, t, fine) {
  const { w, d, key, h, base } = t
  const s = key & 8 ? 1 : -1
  const floor = base + max(10.65, 3.55 * Math.floor(h * 0.168)) + 0.323
  B.origin(t.a, floor, t.b)
  const x = s * w * 0.359
  for (let k = -1; k <= 1; k++) {
    const z = k * d * 0.281
    const w1 = min(1.764, w * 0.129),
      depth = d * 0.192
    const id = key + k + 1
    if (!fine) {
      B.box(x, 0.274, z, w1, 0.548, depth, glaze[id % 6], 60)
      B.box(x, 0.569, z, w1 + 0.064, 0.081, depth + 0.137, stone, 58)
      B.box(x, 0.628, z, w1 - 0.153, 0.039, depth - 0.124, soil, 63)
    }
    const n = round(depth / 0.677)
    for (let i = 0; i < n; i++) {
      const a = x + sin(i * 3.344) * w1 * 0.087
      const b = z + depth * ((i + 0.5) / n - 0.5)
      const f = 0.831 + 0.12 * ((i + id) % 4)
      spray(B, a, 0.634, b, f, id * 17 + i, fine, i % 2 === 0 ? flowers[id % 6] : null)
    }
  }
}
export function plantVerandahs(B, G, t, fine) {
  if (t.type === 2 && t.h > 16) riseBay(B, G, t, fine)
  if (t.type === 4) pocketGarden(B, t, fine)
}
