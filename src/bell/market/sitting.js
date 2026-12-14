import { benches, tables, chairs } from './seating.js'
import { C, M, PI, tau, circle, flash, jewel, plate, disc, stud, arc, spline, globeLamp } from '../iron.js'
import { patch, pipe, turned, pathOf, pivot } from '../../craft.js'
import { bill, papers } from './fixture.js'
import { seedling, hallPt } from './address.js'
import { print } from '../press.js'

// Curved backrest slats, arm and a continuous cast leg. The front
// edge is lower than the seat and the back tips away very slightly.
function platformBench(B, T) {
  B.block(0, 0.321, 0, 2.729, 0.642, 0.669)
  for (let i = 0; i < 5; i++) {
    let z = i * 0.11 - 0.161,
      h = 0.421 + 0.013 * (i - 2) ** 2
    B.box(0, h, z, 2.761, 0.047, 0.102, i % 2 ? 0xaa612f : 0xb66937, M.seat)
  }
  for (let i = 0; i < 4; i++) {
    B.box(
      0,
      0.594 + i * 0.119,
      -0.222 - i * 0.018,
      2.694,
      0.109,
      0.052,
      i % 2 ? 0x904420 : 0xa75830,
      M.seat,
    )
  }
  B.box(0, 0.999, -0.286, 2.784, 0.083, 0.081, C.oak, M.wood)
  for (let x of [-1.291, -0.477, 0.477, 1.291]) {
    let colour = C.iron
    B.beam([x, 0.217, -0.237], [x, 1.043, -0.335], 0.071, colour, M.iron)
    B.beam([x, 0.4, -0.263], [x, 0.385, 0.267], 0.068, colour, M.iron)
    for (let k of [-1, 1]) {
      if (Math.abs(x) === 0.477) continue
      B.beam([x, 0.416, k * 0.112], [x, 0.046, k * 0.247], 0.056, colour, M.iron)
      B.box(x, 0.035, k * 0.247, 0.164, 0.07, 0.158, C.night, M.iron)
      for (let j of [0, 1])
        T.tube(x + 0.026 * (j ? 1 : -1), 0.065, k * 0.245, 0.019, 0.018, C.copper, M.brass, 6)
    }
    for (let k = 0; k < 4; k++) stud(T, x, 0.59 + 0.12 * k, -0.194 - 0.018 * k, 0.0127)
    if (Math.abs(x) < 1) continue
    B.beam([x, 0.451, 0.246], [x, 0.655, 0.185], 0.051, colour, M.iron)
    B.beam([x, 0.658, 0.204], [x, 0.698, -0.231], 0.072, colour, M.iron)
    T.beam([x, 0.69, 0.214], [x, 0.732, -0.233], 0.047, C.brass, M.brass)
    pivot(T, x, 0, 0, PI * 0.5, () => {
      circle(T, 0.018, 0.552, 0, 0.106, 0.022, 0.048, C.copper, M.brass, 10)
      arc(T, 0.0, 0.06, 0, 0.188, 0.19, 0.037, 0.04, -PI * 0.5, PI * 0.5, C.iron, M.iron, 9)
    })
  }
  B.box(0, 0.304, -0.086, 2.612, 0.062, 0.09, C.iron, M.iron)
  for (let k of [-1, 1])
    B.beam([k * 1.291, 0.091, -0.216], [k * 0.819, 0.289, -0.081], 0.052, C.iron, M.iron)
  T.box(0, 0.971, -0.241, 0.414, 0.095, 0.014, C.copper, M.brass)
  print(T, 0, 0.967, -0.23, 0.349, 0.083, 'garden')
}
function bentwood(B, D) {
  const col = 0x82431e
  B.column(0, 0.264, 0, 0.278, 0.53)
  B.tube(0, 0.416, 0, 0.233, 0.049, col, M.wood, 12, 0.241)
  B.tube(0, 0.459, 0, 0.222, 0.029, 0xc18953, M.wood, 12, 0.216)
  for (let k of [-1, 1]) {
    B.beam([k * 0.187, 0.017, 0.177], [k * 0.134, 0.435, 0.134], 0.037, col, M.wood)
    B.beam([k * 0.191, 0.011, -0.21], [k * 0.136, 0.436, -0.159], 0.033, col, M.wood)
    B.beam([k * 0.136, 0.446, -0.156], [k * 0.196, 0.907, -0.207], 0.035, col, M.wood)
    B.box(k * 0.138, 0.326, -0.01, 0.026, 0.053, 0.311, C.teak, M.wood)
    D.tube(k * 0.185, 0.006, 0.178, 0.026, 0.053, C.copper, M.brass, 7)
    D.tube(k * 0.188, 0.006, -0.209, 0.023, 0.054, C.copper, M.brass, 7)
  }
  B.beam([-0.209, 0.908, -0.198], [0.209, 0.908, -0.198], 0.054, C.maple, M.wood)
  D.box(0, 0.913, -0.201, 0.436, 0.018, 0.068, C.brass, M.brass)
  pipe(
    D,
    pathOf(12, (s) => {
      let a = PI * (s - 0.5)
      return [0.193 * Math.sin(a), 0.886 + 0.087 * Math.cos(a), -0.211 - 0.036 * Math.cos(a)]
    }),
    0.019,
    col,
    M.wood,
    6,
  )
  pipe(
    D,
    pathOf(12, (s) => {
      let a = PI * (s - 0.5),
        q = Math.cos(a)
      return [0.129 * Math.sin(a), 0.477 + 0.369 * q, -0.161 - 0.057 * q]
    }),
    0.014,
    col,
    M.wood,
    5,
  )
  pipe(
    D,
    pathOf(15, (s) => [0.187 * Math.sin(tau * s), 0.212, -0.021 + 0.187 * Math.cos(tau * s)]),
    0.011,
    C.oak,
    M.wood,
    5,
  )
}
function bistroTable(B, D) {
  B.column(0, 0.445, 0, 0.542, 0.745)
  B.tube(0, 0.718, 0, 0.512, 0.049, C.marble, M.lime, 20)
  B.tube(0, 0.737, 0, 0.52, 0.017, C.brass, M.brass, 20)
  // A black cast pedestal widens to three feet around the drain.
  turned(
    B,
    0,
    0,
    0,
    [
      [0.218, 0.017],
      [0.214, 0.061],
      [0.113, 0.102],
      [0.067, 0.179],
      [0.047, 0.61],
      [0.14, 0.664],
      [0.191, 0.719],
    ],
    C.iron,
    M.iron,
    10,
  )
  for (let k of [-1, 1]) B.tube(0, 0.363 + k * 0.207, 0, 0.088, 0.033, C.brass, M.brass, 8)
  for (let i = 0; i < 3; i++)
    pivot(D, 0, 0, 0, (i * tau) / 3, () => {
      D.beam([0.001, 0.193, 0.052], [0, 0.014, 0.301], 0.031, C.night, M.iron)
      D.tube(0, 0, 0.316, 0.042, 0.027, C.copper, M.brass, 7)
      D.box(0, 0.39, 0.071, 0.019, 0.309, 0.018, C.brass, M.brass)
    })
}
export function coffee(B, x, y, z, s = 1, milk = true) {
  const lathe = (profile, c, m, n = 14) =>
    turned(
      B,
      x,
      y,
      z,
      profile.map(([u, h]) => [u * s, h * s]),
      c,
      m,
      n,
    )
  lathe(
    [
      [0.032, 0],
      [0.067, 0.007],
      [0.091, 0.019],
      [0.091, 0.023],
      [0.086, 0.022],
      [0.058, 0.012],
      [0, 0.006],
    ],
    C.cream,
    M.ceramic,
    16,
  )
  lathe(
    [
      [0.029, 0.01],
      [0.031, 0.021],
      [0.047, 0.043],
      [0.053, 0.083],
      [0.053, 0.096],
      [0.049, 0.098],
      [0.047, 0.092],
      [0.045, 0.066],
    ],
    C.ivory,
    M.ceramic,
    17,
  )
  lathe(
    [
      [0.045, 0.083],
      [0.032, 0.085],
      [0, 0.084],
    ],
    milk ? 0xb5723a : 0x532c1b,
    M.drink,
  )
  if (milk) {
    B.tube(x, y + 0.085 * s, z, 0.017 * s, 0.0009, C.cream, M.ceramic, 9)
    for (let k of [-1, 1]) {
      B.tube(x + k * 0.012 * s, y + 0.085 * s, z - 0.01 * s, 0.012 * s, 0.001, C.cream, M.ceramic, 9)
    }
  }
  B.tube(x, y + 0.079 * s, z, 0.054 * s, 0.0034 * s, C.brass, M.brass, 16)
  B.tube(x, y + 0.083 * s, z, 0.046 * s, 0.0015 * s, milk ? 0xc4864d : 0x451f12, M.drink, 16)
  pipe(
    B,
    pathOf(9, (t) => [
      x + s * (0.044 + 0.031 * Math.sin(t * PI)),
      y + (0.057 + 0.024 * Math.cos(t * PI)) * s,
      z,
    ]),
    0.005 * s,
    C.cream,
    M.ceramic,
    5,
  )
  B.beam(
    [x - 0.036 * s, y + 0.024 * s, z + 0.062 * s],
    [x + 0.097 * s, y + 0.026 * s, z + 0.058 * s],
    0.006 * s,
    C.steel,
    M.steel,
  )
  jewel(B, x - 0.045 * s, y + 0.025 * s, z + 0.063 * s, 0.014 * s, 0.004 * s, C.steel, M.steel, 7, 3)
}
export function cutlery(B, D) {
  B.box(0.083, 0.84, -0.073, 0.079, 0.146, 0.061, 0x844d25, M.wood)
  B.box(0.083, 0.912, -0.073, 0.072, 0.023, 0.053, C.ivory, M.paper)
  for (let x of [-0.062, 0.001]) {
    B.tube(x, 0.767, -0.078, 0.024, 0.081, x ? C.cream : C.black, M.ceramic, 6, 0.02)
    D.tube(x, 0.846, -0.078, 0.024, 0.018, C.brass, M.brass, 8, 0.019)
  }
  // One stem and a little brass flower.
  turned(
    D,
    0,
    0.768,
    0.058,
    [
      [0.027, 0],
      [0.044, 0.023],
      [0.051, 0.115],
      [0.019, 0.176],
      [0.022, 0.213],
    ],
    C.tide,
    M.ceramic,
    10,
  )
  D.beam([0, 0.954, 0.058], [-0.034, 1.093, 0.071], 0.005, C.rail, M.leaf)
  for (let k = 0; k < 6; k++) {
    let a = (k * tau) / 6,
      c = 0xeb9845
    jewel(D, -0.034 + 0.024 * Math.sin(a), 1.094, 0.071 + 0.024 * Math.cos(a), 0.019, 0.01, c, M.leaf, 5, 2)
  }
  jewel(D, -0.034, 1.098, 0.071, 0.014, 0.013, C.cream, M.fruit, 5, 2)
}
export function sittingArea(stock, packs) {
  platformBench(
    stock('park-bench', { max: 91, repeat: benches }),
    stock('bench-hardware', { max: 13, quick: 0, repeat: benches, cast: false }),
  )
  bentwood(
    stock('bentwood', { max: 84, repeat: chairs }),
    stock('seat-back', { max: 18, quick: 8, repeat: chairs, cast: false }),
  )
  const B = stock('pedestal', { max: 82, repeat: tables }),
    T = stock('place-setting', { max: 16, quick: 7, repeat: tables, cast: false })
  bistroTable(B, T)
  cutlery(B, T)
  const mugs = []
  const r = seedling(703)
  for (let [i, a] of tables.entries()) {
    mugs.push(hallPt(a, r.alt() * 0.136, 0.769, -0.309, 0.194 + r() * 0.612))
    if (i % 2 === 0 || i % 5 === 0) mugs.push(hallPt(a, 0.001, 0.769, 0.303, PI - 0.63))
    if (i % 4 === 2 || i === 1) {
      packs.goods.origin(...hallPt(a, -0.234, 0.77, 0.056, r.alt() * 0.36))
      papers(packs.goods, 0, 0, 0, i % 3 ? 'daily' : 'book3', 0.216, 0.279, 0.013)
    }
  }
  coffee(stock('porcelain', { max: 13, quick: 7, repeat: mugs, cast: false }), 0, 0, 0, 1.051)
}
