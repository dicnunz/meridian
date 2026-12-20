// The seven public gardens. Café tables, hand-painted parasols,
// bentwood chairs, coffee and inlaid stone inside the promenades.
import { streets } from './lots.js'
import { toss } from './book.js'
import { flower } from './bloom.js'
import { leaflet, oval } from './barrows.js'
import { chalk, iron, cedar, cream, gilt, slate, pale, amber, stone } from './joiner.js'
const { PI, sin, cos } = Math
const white = 0xffffff,
  cane = 0xd19852,
  coffee = 0x592711,
  espresso = 0x401b0b,
  milk = 0xffe8bf,
  grass = 0x6c7a39,
  tea = 0xb56f34
function lawn(f) {
  for (let i of [-1, 1]) f.patch(i * 5, 0.036, 0, 10, 20, grass, 60)
  if (!f.mid) return
  for (let i = 0; i < 4; i++) {
    const s = f.pivot(0, 0, 0, i * 0.5 * PI)
    for (let j of [-1, 1]) {
      f.patch(j * 5, 0.049, 9.885, 10, 0.238, stone, 17)
      f.patch(j * 5, 0.058, 9.721, 10, 0.091, pale, 7)
    }
    f.origin(...s)
  }
}
// Small tufts are culled in independent tiles so the other lawns
// never contribute thousands of sub-pixel blades.
function clover(f) {
  const dice = toss(511778)
  const shades = [0x758533, 0x929739, 0x79812a, 0x7a8634, 0xb2af5a, 0x577539]
  const count = f.mid ? 144 : 42
  for (let j = 0; j < count; j++) {
    const x = (dice() - 0.5) * 2.64,
      z = (dice() - 0.5) * 2.64
    const h = 0.032 + dice() * 0.076
    for (let i = 0; i < (f.mid ? 4 : 2); i++) {
      const a = dice() * PI * 2,
        u = cos(a),
        v = sin(a)
      const w = 0.0086 + 0.011 * dice(),
        k = 0.012 + 0.058 * dice()
      const x0 = x + u * k * 0.217,
        z0 = z + v * k * 0.217
      const tip = [x0 + u * k, 0.031 + h * (1.24 - 0.51 * dice()), z0 + v * k]
      f.quad(
        [x0 + v * w, 0.029, z0 - u * w],
        [x0 - v * w, 0.029, z0 + u * w],
        tip,
        tip,
        shades[(i + j) % 6],
        74,
      )
      f.soften([0.03, 0.99, 0.01], [0.05, 0.96, 0.1], [0.016, 0.979, 0.13], [0.016, 0.979, 0.13])
    }
    if (f.mid && j % 11 === 2) {
      f.beam([x, 0.035, z], [x + 0.031, 0.041 + h, z], 0.007, shades[(j + 2) % 6])
      const w = 0.019 + 0.016 * dice(),
        c = j % 3 ? 0xffefd5 : 0xffc531
      f.dome(x + 0.031, h + 0.036, z, w, 0.016, c, 67, 5, 2)
    }
  }
}
function parasol(f) {
  const edge = 1.796
  f.turned(
    0,
    0,
    0,
    [
      [0.0, 0.207],
      [0.092, 0.214, iron, 7],
      [0.157, 0.044, brass, 1],
      [2.882, 0.037, cedar, 54],
      [2.943, 0, brass, 1],
    ],
    f.detail ? 12 : 6,
  )
  const n = f.mid ? 12 : 8
  const at = (a, d, h) => [cos(a) * d, h, sin(a) * d]
  for (let i = 0; i < n; i++) {
    const k = (2 * PI) / n
    const a = k * i,
      b = a + k
    const c = i % 2 === 0 ? chalk : white,
      m = i % 2 === 0 ? 11 : -11
    const high = 2.953,
      h = 2.289
    const spoke = (u, d, t = 0) => at(u, edge * d, high + (h - high) * d + 0.092 * sin(d * PI) + t)
    const seg = f.detail ? 3 : f.mid ? 2 : 1
    for (let j = 0; j < seg; j++) {
      const s = j / seg,
        t = (j + 1) / seg
      f.quad(spoke(a, s), spoke(b, s), spoke(b, t), spoke(a, t), c, m, 1, 1)
      if (f.detail) f.beam(spoke(a, s, -0.02), spoke(a, t, -0.02), 0.023, cane, 2)
    }
    const p = spoke(a, 1),
      q = spoke(b, 1)
    if (f.detail) {
      f.beam(at(a, 0.031, 2.089), spoke(a, 0.61, -0.026), 0.031, cedar, 54)
      f.beam(p, q, 0.037, pale, 11)
    }
    const fringe = (v, y) => [p[0] + (q[0] - p[0]) * v, h - y, p[2] + (q[2] - p[2]) * v]
    const l = f.detail ? 6 : f.mid ? 3 : 1
    for (let j = 0; j < l; j++) {
      const u = j / l,
        v = (j + 1) / l,
        j0 = 0.154 + 0.071 * sin(PI * u),
        j1 = 0.154 + 0.071 * sin(PI * v)
      f.quad(fringe(u, 0.0), fringe(v, 0.0), fringe(v, j1), fringe(u, j0), c, m, 0.45, 0.19)
      if (f.detail)
        f.quad(fringe(u, j0), fringe(v, j1), fringe(v, j1 + 0.026), fringe(u, j0 + 0.026), chalk, 11)
    }
  }
  if (!f.mid) return
  f.turned(
    0,
    2.909,
    0,
    [
      [0, 0.169],
      [0.076, 0.121, gilt, 1],
      [0.104, 0.071, brass, 1],
      [0.155, 0.114, gilt, 1],
      [0.261, 0.101, brass, 1],
      [0.392, 0.0, gilt, 1],
    ],
    f.detail ? 12 : 7,
  )
  f.tube(0, 1.864, 0, 0.046, 0.336, brass, 1, 8)
  f.tube(0, 1.961, 0, 0.088, 0.121, cream, 3, 8)
  f.light(0, 1.954, 0.074, 1.11)
}
const brass = 0x97572b
const top = 0.812
function furniture(f) {
  const n = f.near ? 44 : f.detail ? 26 : f.mid ? 12 : 8
  f.turned(
    0,
    0,
    0,
    [
      [0.728, 0.062],
      [0.732, 0.499, brass, 1],
      [0.757, 0.631, cedar, 54],
      [0.796, 0.643, brass, 1],
      [0.812, 0.609, white, -73],
      [0.812, 0.042, white, -73],
    ],
    n,
  )
  if (!f.mid) return
  for (let j = 0; j < 4; j++) {
    const s = f.pivot(0, 0, 0, j * PI * 0.5)
    f.beam([0, 0.721, 0.023], [0, 0.011, 0.379], 0.048, iron, 7)
    f.beam([0, 0.364, 0], [0, 0.718, 0.391], 0.041, iron, 7)
    f.tube(0, 0.008, 0.381, 0.039, 0.048, gilt, 1, 7)
    if (f.detail) f.beam([0, 0.211, 0.281], [0.28, 0.211, 0], 0.026, brass, 1)
    f.origin(...s)
  }
  f.turned(
    0,
    0,
    0,
    [
      [0.818, 0.103],
      [0.831, 0.103, gilt, 1],
      [0.866, 0.043, gilt, 1],
    ],
    12,
  )
}
function china(f) {
  const n = f.near ? 26 : f.detail ? 15 : 7
  for (let side of [-1, 1]) {
    const a = f.pivot(-0.402 * side, top, -0.042 * side, side * PI * 0.5)
    if (f.mid) {
      f.turned(
        0,
        0,
        0,
        [
          [0.001, 0.077],
          [0.009, 0.116, white, -66],
          [0.026, 0.127, milk, 66],
          [0.033, 0.12, brass, 1],
          [0.013, 0.094, chalk, 66],
          [0.012, 0, white, 66],
        ],
        n,
      )
      f.turned(
        0,
        0,
        0,
        [
          [0.013, 0.038],
          [0.023, 0.047, gilt, 1],
          [0.072, 0.074, white, -66],
          [0.116, 0.073, white, -66],
          [0.122, 0.075, cream, 66],
          [0.127, 0.069, milk, 66],
          [0.122, 0.064, gilt, 1],
          [0.109, 0.062, milk, 66],
          [0.109, 0.0, coffee, 50],
        ],
        n,
      )
      f.arc(
        0.083,
        0.077,
        -0.009,
        0.031,
        0.031,
        0.011,
        0.017,
        white,
        -66,
        f.detail ? 16 : 8,
        PI * 1.279,
        PI * 2.723,
      )
    } else {
      f.tube(0, 0.0, 0, 0.081, 0.114, white, 66, 6, 0.062)
    }
    if (f.detail) {
      f.beam([-0.129, 0.029, -0.041], [-0.037, 0.019, 0.086], 0.01, gilt, 1)
      oval(f, -0.042, 0.019, 0.085, 0.021, 0.007, 0.019, brass, 1, 9, 4)
      for (let j = 0; j < 2; j++) {
        f.mould(0.168, 0.026, 0.034 - 0.081 * j, 0.088, 0.042, 0.069, 0.017, j ? tea : coffee, 0, 2)
        if (f.near)
          for (let i = 0; i < 4; i++)
            f.box(0.14 + i * 0.018, 0.047, 0.034 - 0.081 * j, 0.006, 0.004, 0.066, j ? espresso : milk)
      }
    }
    if (f.near) {
      // Rosetta poured into the crema. The two cups are opposite.
      f.turned(
        0,
        0.109,
        0,
        [
          [0.0, 0.062],
          [0.002, 0.059, tea, 0],
          [0.002, 0, 0x9b592a],
        ],
        24,
      )
      for (let i = 0; i < 5; i++) {
        for (let s of [-1, 1]) {
          const p = f.pivot(0.001, 0.112, 0.021 - 0.012 * i, s * PI * (0.44 + 0.046 * i))
          oval(f, 0, 0.0, 0.014, 0.0051, 0.0021, 0.0237 - 0.002 * i, milk, 0, 9, 3)
          f.origin(...p)
        }
      }
      f.beam([0, 0.113, 0.033], [0, 0.113, -0.036], 0.0033, milk)
    }
    f.origin(...a)
  }
}
function bentwood(f) {
  const n = f.detail ? 20 : f.mid ? 11 : 7
  f.turned(
    0,
    0,
    0,
    [
      [0.398, 0.201],
      [0.416, 0.244, cedar, 54],
      [0.447, 0.251, cane, 54],
      [0.476, 0.219, white, -73],
      [0.476, 0, white, -73],
    ],
    n,
  )
  for (let s of [-1, 1]) {
    for (let t of [-1, 1]) {
      f.beam([s * 0.17, 0.013, t * 0.186], [s * 0.142, 0.424, t * 0.147], 0.039, cedar, 54)
      if (f.detail) f.tube(s * 0.17, 0.005, t * 0.186, 0.028, 0.061, brass, 1, 8)
    }
    f.beam([s * 0.154, 0.416, -0.159], [s * 0.21, 0.782, -0.287], 0.042, cane, 54)
    if (f.mid) f.beam([s * 0.156, 0.216, -0.156], [s * 0.16, 0.216, 0.158], 0.028, cedar, 54)
  }
  f.arc(0, 0.756, -0.311, 0.182, 0.218, 0.044, 0.042, cane, 54, f.mid ? 16 : 6)
  if (!f.mid) return
  f.turned(
    0,
    0.253,
    0,
    [
      [0.0, 0.192],
      [0.028, 0.202, cedar, 54],
    ],
    n,
  )
  f.arc(0, 0.691, -0.283, 0.103, 0.144, 0.032, 0.028, cedar, 54, 14)
  for (let j = -2; j <= 2; j++) {
    f.beam([j * 0.045, 0.464, -0.183], [j * 0.053, 0.715, -0.251], 0.029, j ? cedar : cane, 54)
  }
  if (f.detail) {
    f.arc(0, 0.747, -0.286, 0.169, 0.208, 0.018, 0.017, gilt, 1, 16)
    f.arc(0, 0.744, -0.342, 0.161, 0.204, 0.026, 0.03, white, -50, 16)
    oval(f, 0, 0.889, -0.292, 0.048, 0.049, 0.022, brass, 1)
  }
}
function planters(f) {
  f.box(0, 0.278, 0, 1.837, 0.542, 0.789, cedar, 54)
  f.box(0, 0.584, 0, 1.914, 0.117, 0.845, slate, 7)
  f.box(0, 0.693, 0, 1.821, 0.166, 0.761, 0x325b2e, 4)
  if (f.mid) {
    for (let j = -4; j <= 4; j++)
      for (let i of [-1, 1]) {
        f.box(0.203 * j, 0.296, 0.403 * i, 0.182, 0.514, 0.046, cane, 2)
        if (f.detail) f.box(0.203 * j, 0.434, 0.429 * i, 0.017, 0.017, 0.009, iron)
      }
  }
  const seed = toss(56531)
  const count = f.detail ? 38 : f.mid ? 22 : 12
  for (let j = 0; j < count; j++) {
    const x = (seed() - 0.5) * 1.849,
      y = 0.766 + seed() * 0.213,
      z = (seed() - 0.5) * 0.766
    if (f.mid) {
      const l = j % 2 === 1 ? 0x2f621e : 0x517233
      for (let a = 0; a < 3; a++) leaflet(f, x, y - 0.231, z, a * 2 + 0.5, 0.171, 0.089, 0.202, l, 4)
      if (f.detail) f.beam([x, 0.653, z], [x, y, z], 0.014, l, 4)
    }
    const r = 0.079 + 0.057 * seed()
    if (f.detail)
      flower(f, x, y, z, r, seed() * 6, seed() * 1.216, j % 7 ? white : milk, j % 2, j % 7 ? -67 : 67)
    else f.dome(x, y - 0.077, z, r, 0.162, white, -67, 6, 2)
  }
}
function garland(f) {
  const a = [-6.77, 0, 0],
    b = [6.77, 0, 0]
  f.cable(a, b, 0.587, 0.016, iron, 7, 14)
  for (let j = 1; j < 14; j++) {
    const t = j / 14,
      x = t * 13.54 - 6.77
    const y = -0.587 * 4 * t * (1 - t)
    if (f.mid) f.box(x, y - 0.052, 0, 0.043, 0.104, 0.039, iron, 7)
    f.dome(x, y - 0.266, 0, 0.082, 0.167, j % 3 ? cream : amber, 3, f.detail ? 8 : 5, 3)
    if (j % 2 === 1) f.light(x, y - 0.161, 0, 0.962, j % 3 ? cream : amber)
  }
}
export function kiosks(add) {
  const { gardens: g } = streets()
  add('lawn', lawn, g.lawns, [11, 86, 611], [0, 13, 331], { noCast: true })
  const blades = []
  const die = toss(55191)
  for (let lawn of g.lawns) {
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const a = (i + j * 2) * PI * 0.5 + die() * 0.061
        const w = 1 + (die() - 0.5) * 0.13
        blades.push({
          ...lawn,
          x: lawn.x + i * lawn.sx * 2.794,
          z: lawn.z + j * lawn.sz * 2.794,
          a,
          c: cos(a),
          s: sin(a),
          sy: 0.73 + die() * 0.411,
          sx: ((i + j * 2) % 2 ? lawn.sz : lawn.sx) * w,
          sz: ((i + j * 2) % 2 ? lawn.sx : lawn.sz) * w,
        })
      }
  }
  add('clover', clover, blades, [5.69, 12.14], [0, 3.68], { noCast: true })
  add('parasol', parasol, g.tables, [13, 54, 346], [0, 21, 162])
  add('cafe', furniture, g.tables, [4, 13, 31, 76], [0, 0, 12, 48])
  add('coffee-service', china, g.tables, [2.4, 6.88, 12.36, 21.221], [0, 0, 3.21, 8.125], { noCast: true })
  add('rattan', bentwood, g.seats, [7, 19, 68], [0, 7, 37])
  add('fuchsia', planters, g.beds, [6, 22, 81], [0, 0, 47])
  add('garland', garland, g.strings, [7, 31, 66], [0, 6, 38], { noCast: true })
}
