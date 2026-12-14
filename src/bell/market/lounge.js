import { pendants, stacks, radiators, reception } from '../salon.js'
import { bell } from '../survey.js'
import { seedling, hallPt } from './address.js'
import { libraryLamp, shelves, stacking } from './mariner.js'
import { print } from '../press.js'
import { chime, hinge, papers, panel, grip, bill, moulding } from './fixture.js'
import { tau, PI, M, C, plate, deck, stud, circle, jewel, globeLamp, blade } from '../iron.js'
import { bevel, turned, pivot, pipe, pathOf, patch } from '../../craft.js'
const { sin, cos } = Math
const cherry = 0x793e29,
  cacao = 0x45221b,
  antique = 0xc7984b,
  walnut = 0x834930,
  cream = 0xf2debb,
  ivy = 0x184438,
  brass = C.brass
const y = bell.gallery
function lantern(B, T) {
  // Apricot opal and petrol-blue glass held in lead came. Lobes meet
  // along the rounded connections at the base of each panel.
  turned(
    B,
    0,
    0,
    0,
    [
      [0, -0.19],
      [0.191, -0.158],
      [0.333, -0.046],
      [0.399, 0.031],
      [0.387, 0.126],
      [0.223, 0.338],
      [0.121, 0.403],
    ],
    C.lamp,
    M.bulb,
    14,
  )
  turned(
    B,
    0,
    0,
    0,
    [
      [0.149, 0.393],
      [0.189, 0.403],
      [0.18, 0.439],
      [0.126, 0.456],
      [0.104, 0.573],
      [0.028, 0.602],
    ],
    C.brass,
    M.brass,
    12,
  )
  turned(
    B,
    0,
    0,
    0,
    [
      [0.154, -0.159],
      [0.181, -0.188],
      [0.143, -0.219],
      [0.054, -0.248],
      [0.045, -0.314],
      [0.02, -0.329],
    ],
    C.brass,
    M.brass,
    10,
  )
  for (let [r, v] of [
    [0.409, 0.036],
    [0.36, 0.141],
    [0.318, 0.236],
  ]) {
    B.tube(0, v, 0, r, 0.022, C.copper, M.brass, 14)
  }
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14,
      s = sin(a),
      c = cos(a)
    const point = (r, h, t = a) => [r * sin(t), h, r * cos(t)]
    const end = a + tau / 14,
      mid = (a + end) * 0.5
    const d = i % 2 ? 0x1c6a6a : 0x345562
    T.quad(
      point(0.418, 0.052),
      point(0.363, 0.176),
      point(0.264, 0.323, mid),
      point(0.342, 0.189, mid),
      d,
      M.ceramic,
      0.167,
      0.236,
    )
    T.quad(
      point(0.418, 0.052, end),
      point(0.363, 0.176, end),
      point(0.264, 0.323, mid),
      point(0.342, 0.189, mid),
      d,
      M.ceramic,
      0.167,
      0.236,
    )
    T.beam(point(0.417, 0.036), point(0.292, 0.291), 0.018, ivy, M.iron)
    T.beam(point(0.292, 0.291), point(0.13, 0.42), 0.018, C.copper, M.brass)
    T.beam(point(0.416, 0.032), point(0.297, -0.104), 0.011, C.copper, M.brass)
    T.beam(point(0.297, -0.104), point(0.143, -0.188), 0.011, C.copper, M.brass)
    stud(T, ...point(0.412, 0.062), 0.019)
  }
}
function pendantStock(stock, B) {
  const L = stock('pendant', { repeat: pendants, max: 94 })
  const T = stock('enamels', { repeat: pendants, max: 19, quick: 0, cast: false })
  lantern(L, T)
  for (let [x, h, z] of pendants) {
    const top = 12.827 - (x - 15) * 0.155
    B.tube(x, h + 0.593, z, 0.024, top - h - 0.538, ivy, M.iron, 7)
    B.tube(x, top - 0.173, z, 0.116, 0.127, C.copper, M.brass, 9, 0.204)
    for (let k of [-1, 1])
      B.beam([x, h + 0.639, z], [x + k * 0.24, top - 0.204, z + 0.131 * k], 0.014, antique, M.brass)
  }
}
function radiator(B, T) {
  B.box(0, 0.434, 0, 2.623, 0.513, 0.109, C.night, M.iron)
  B.block(0, 0.377, 0.033, 2.797, 0.825, 0.276)
  for (let i of [-1, 1]) {
    B.box(0, 0.431 + 0.247 * i, 0, 2.656, 0.083, 0.167, ivy, M.iron)
    B.box(i * 1.201, 0.106, 0.047, 0.087, 0.212, 0.151, C.rail, M.iron)
    B.box(i * 1.4, 0.547, 0, 0.189, 0.073, 0.076, antique, M.brass)
    T.tube(i * 1.413, 0, 0, 0.039, 0.628, C.copper, M.brass, 8)
    T.tube(i * 1.413, 0.594, 0, 0.076, 0.048, 0x963925, M.paint, 8)
  }
  for (let i = 0; i < 22; i++) {
    const x = (i - 10.5) * 0.119
    B.box(x, 0.441, 0.051, 0.067, 0.568, 0.157, 0x33473e, M.iron)
    T.box(x, 0.428, 0.141, 0.036, 0.461, 0.026, C.rail, M.iron)
  }
  B.box(0, 0.798, 0.015, 3.061, 0.084, 0.474, silver, M.marble)
  B.box(0, 0.741, 0.228, 3.004, 0.027, 0.041, antique, M.brass)
}
const silver = 0xb09e7c
function stacksStock(stock, B, packs) {
  const s = stock('folios', { repeat: stacks, max: 77 })
  const t = stock('bindings', { repeat: stacks, max: 13, cast: false, quick: 6 })
  const r = seedling(879)
  for (let side of [-1, 1]) {
    const a = side < 0 ? PI : 0
    pivot(s, 0, 0, 0.061 * side, a, () => {
      pivot(t, 0, 0, 0.061 * side, a, () => {
        shelves(s, t, 0, 0.176, 0, 2.343, 4, r, side > 0 ? 2 : 7, false)
      })
    })
  }
  s.box(0, 0.094, 0, 2.372, 0.188, 0.677, cacao, M.wood)
  s.box(0, 0.156, 0, 2.416, 0.031, 0.738, C.copper, M.brass)
  s.box(0, 1.667, 0, 2.461, 0.097, 0.777, cherry, M.wood)
  s.box(0, 1.711, 0, 2.459, 0.012, 0.776, antique, M.brass)
  s.box(0, 1.741, 0, 2.487, 0.058, 0.789, walnut, M.wood)
  for (let k of [-1, 1]) {
    pivot(s, 1.173 * k, 0, 0, k * PI * 0.5, () => {
      panel(s, 0, 0.886, 0.047, 0.708, 1.409, ivy, cherry)
      for (let j of [-1, 1]) s.box(0.244 * j, 0.881, 0.109, 0.024, 1.18, 0.073, antique, M.brass)
      print(s, 0, 1.419, 0.145, 0.316, 0.136, 'stamp')
      circle(s, 0, 0.871, 0.141, 0.162, 0.024, 0.026, C.brass, M.brass, 16)
      print(s, 0, 0.871, 0.151, 0.214, 0.214, 'bird')
    })
  }
  for (let [j, fit] of stacks.entries()) {
    const g = packs.goods
    g.origin(...fit)
    // Each side of the gallery receives its own set of books to return.
    const k = j % 2 ? -1 : 1
    stacking(g, 0.754 * k, 1.772, 0.045, r, 2 + (j % 4), 1.371, j)
    pivot(g, -0.783 * k, 1.773, 0.051, r.alt() * 0.339, () =>
      papers(g, 0, 0, 0, 'daily', 0.261, 0.324, 0.021),
    )
  }
  packs.goods.origin(0, 0, 0)
}
function desk(B, T, F) {
  const r = seedling(561)
  for (let a of [B, T, F]) a.origin(...reception)
  B.box(0, 0.432, 0.934, 2.627, 0.748, 0.616, walnut, M.wood)
  B.block(0, 0.498, 0.928, 2.744, 0.996, 0.762)
  B.box(0, 0.911, 0.933, 2.795, 0.093, 0.821, cacao, M.wood)
  B.box(0, 0.959, 0.934, 2.715, 0.021, 0.759, ivy, M.iron)
  B.box(0, 0.09, 0.919, 2.711, 0.18, 0.651, cacao, M.wood)
  B.box(0, 0.183, 0.924, 2.736, 0.023, 0.672, C.brass, M.brass)
  B.box(0, 0.833, 0.944, 2.719, 0.077, 0.714, cream, M.lime)
  B.box(0, 0.88, 1.364, 2.737, 0.039, 0.049, C.brass, M.brass)
  for (let i of [-1, 0, 1]) {
    panel(B, i * 0.867, 0.491, 1.245, 0.833, 0.55, cherry, cacao)
  }
  B.box(0, 0.534, 1.345, 1.451, 0.397, 0.082, antique, M.brass)
  print(B, 0, 0.534, 1.391, 1.411, 0.356, 'news', true)
  libraryLamp(T, 0.982, 0.971, 0.817)
  stacking(T, -1.015, 0.971, 0.818, r, 4, 1.22, 5)
  pivot(T, -0.483, 0.972, 0.963, -0.118, () => papers(T, 0, 0, 0, 'daily', 0.363, 0.434, 0.018))
  pivot(T, 0.143, 0.972, 0.801, 0.123, () => papers(T, 0, 0, 0, 'book2', 0.212, 0.314, 0.029))
  chime(T, 0.582, 0.971, 1.112)
  // Card drawers below a pigeonhole rack, with new reviews tucked
  // into a few of the slots.
  B.block(0, 0.847, -1.121, 2.683, 1.716, 0.671)
  B.box(0, 0.807, -1.188, 2.556, 1.614, 0.452, cacao, M.wood)
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.361,
        y = 0.183 + j * 0.24
      const open = (i * 5 + j * 3) % 13 === 2
      B.box(x, y, -0.949, 0.344, 0.229, 0.077, open ? C.black : j % 2 ? cherry : walnut, M.wood)
      if (open) {
        for (let k = 0; k < 3; k++)
          F.box(x + 0.019 * k, y - 0.104 + k * 0.022, -0.895, 0.251, 0.018, 0.213, C.cream, M.paper)
      } else {
        T.box(x, y + 0.041, -0.887, 0.197, 0.067, 0.033, antique, M.brass)
        T.box(x, y + 0.041, -0.869, 0.159, 0.039, 0.009, cream, M.paper)
        F.box(x, y + 0.043, -0.862, 0.116, 0.009, 0.003, C.black, M.iron)
        grip(F, x, y - 0.039, -0.922, 0.11)
      }
    }
  B.box(0, 1.623, -1.146, 2.687, 0.091, 0.621, walnut, M.wood)
  B.box(0, 1.581, -0.853, 2.652, 0.031, 0.045, antique, M.brass)
  B.box(0, 1.979, -1.25, 1.713, 0.582, 0.073, ivy, M.wood)
  print(B, 0, 1.979, -1.206, 1.622, 0.391, 'gallery', true)
  for (let k of [-1, 1]) {
    B.tube(1.136 * k, 1.669, -1.155, 0.035, 0.302, C.brass, M.brass, 10)
    globeLamp(B, 1.136 * k, 2.125, -1.155, 0.172)
  }
  B.tube(0, 1.671, -1.239, 0.054, 0.113, antique, M.brass, 9)
  pivot(B, 0, 0, -1.448, PI, () => {
    B.box(0, 0.866, 0, 2.413, 1.32, 0.056, cherry, M.wood)
    for (let i of [-1, 0, 1]) {
      const x = i * 0.754
      moulding(B, x, 0.858, 0.066, 0.687, 1.019, C.brass, M.brass, 0.051, 0.063)
      print(B, x, 0.858, 0.052, 0.629, 0.956, ['visit', 'portrait', 'rail'][i + 1], true)
    }
    print(B, 0, 1.971, -0.154, 1.641, 0.401, 'gallery')
  })
  for (let a of [B, T, F]) a.origin(0, 0, 0)
}
export function lounge(stock, packs) {
  const { body, goods, fine, trim } = packs
  for (let b of Object.values(packs)) b.origin(0, 0, 0)
  pendantStock(stock, body)
  radiator(
    stock('radiator', { repeat: radiators, max: 29 }),
    stock('valves', { repeat: radiators, max: 12, quick: 0, cast: false }),
  )
  stacksStock(stock, body, packs)
  desk(body, goods, fine)
  // Narrow carpets protect the route through the stacks. The pattern
  // is continuous across panels and follows the direction of the floor.
  for (let k of [-1, 1]) {
    deck(body, 20.986, y + 0.009, 23.254 * k, 2.673, 23.341, k > 0 ? 0xa2442a : 0x236458, 137)
    deck(body, 17.664, y + 0.009, 5.998 * k, 2.383, 11.994, k > 0 ? 0x862d26 : 0x996637, 137)
  }
}
