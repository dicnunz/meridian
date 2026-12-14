import { C, M, tau, PI, arc, circle, stud, plate, deck, blade, globeLamp } from '../iron.js'
import { pivot, turned, bevel, pipe } from '../../craft.js'
import { equipment, camera, tripod } from './optics.js'
import { sign } from './sign.js'
import { card, photograph } from './labels.js'
import { counters, seedling } from '../market/address.js'
import { moulding, hinge, panel, grip, chime, papers, warmLight } from '../market/fixture.js'
const half = PI / 2
const midnight = 0x102532,
  enamel = 0x223f52,
  marine = 0x3c6370,
  ochre = 0xc77b31,
  walnut = 0x744120,
  maple = 0xa76431,
  dark = 0x341e1a,
  linen = 0xffeccb,
  silver = 0xd8c8ad
const { cos, sin } = Math
const works = ['expedition', 'composition', 'panorama']
import { galleryFrames as prints } from './walks.js'
function joinery(B, T, F, P) {
  // The connected arcade behind the gallery remains passable. The back
  // of the developing room carries a second exterior poster gallery.
  B.block(0, 1.822, -2.442, 10.742, 3.644, 0.358)
  B.box(0, 2.314, -2.439, 10.689, 4.628, 0.234, enamel, M.wood)
  B.box(0, 0.614, -2.297, 10.64, 1.228, 0.126, midnight, M.wood)
  B.box(0, 0.119, -2.184, 10.662, 0.238, 0.183, dark, M.wood)
  B.box(0, 1.111, -2.187, 10.66, 0.095, 0.172, C.brass, M.brass)
  for (let k = -5; k <= 5; k++) {
    panel(T, k * 0.94, 0.597, -2.226, 0.908, 0.804, enamel, maple)
    T.box(0.469 + k * 0.94, 2.006, -2.29, 0.017, 1.64, 0.074, marine, M.wood)
  }
  B.box(0, 2.962, -2.292, 10.63, 0.489, 0.096, midnight, M.wood)
  card(B, 0, 2.961, -2.23, 3.793, 0.467, 'studio', true)
  for (let k of [-1, 1]) B.box(0, 2.968 + 0.262 * k, -2.232, 10.651, 0.061, 0.12, C.brass, M.brass)
  for (let [i, [x, y, z]] of prints.entries()) {
    B.box(x, y, z, 1.436, 1.103, 0.101, dark, M.wood)
    moulding(B, x, y, z + 0.056, 1.42, 1.091, C.brass, M.brass, 0.047, 0.047)
    photograph(B, x, y, z + 0.053, 1.301, 0.993, i)
    P.quad(
      [x - 0.647, y - 0.488, z + 0.068],
      [x + 0.647, y - 0.488, z + 0.068],
      [x + 0.647, y + 0.488, z + 0.068],
      [x - 0.647, y + 0.488, z + 0.068],
      C.pane,
      M.pane,
      1.294,
      0.976,
    )
    T.beam([x, 2.293, z], [x, 2.579, z + 0.218], 0.028, C.brass, M.brass)
    T.box(x, 2.545, z + 0.249, 0.539, 0.095, 0.104, C.copper, M.brass)
    T.box(x, 2.511, z + 0.239, 0.488, 0.042, 0.074, linen, M.lamp)
  }
  pivot(B, 0, 0, -2.577, PI, () => {
    B.box(0, 0.568, 0, 10.612, 1.126, 0.097, midnight, M.wood)
    for (let y of [0.111, 0.981, 2.89, 3.786]) B.box(0, y, 0.039, 10.713, 0.069, 0.079, C.brass, M.brass)
    for (let i of [-1, 0, 1]) {
      let x = i * 2.907
      B.box(x, 1.926, 0.064, 1.238, 1.792, 0.107, walnut, M.wood)
      moulding(B, x, 1.926, 0.116, 1.231, 1.774, C.brass, M.brass, 0.064, 0.058)
      card(B, x, 1.926, 0.122, 1.105, 1.639, works[i + 1], true)
    }
    card(B, 0, 3.327, 0.025, 3.454, 0.777, 'lucent', true)
  })
  for (let k of [-1, 1]) {
    // Left and right wings have high transom windows in the otherwise
    // dark perimeter wall. A leaded top light faces the camera counter.
    pivot(B, k * 5.276, 0, -0.091, -k * half, () => {
      B.block(0, 1.926, 0, 4.936, 3.852, 0.263)
      B.box(0, 1.45, 0, 4.847, 2.901, 0.163, midnight, M.wood)
      for (let y of [0.086, 1.071, 2.857, 3.832, 4.432])
        B.box(0, y, 0, 4.86, 0.087, 0.282, C.brass, M.brass)
      for (let x of [-2.342, -1.574, -0.793, 0, 0.793, 1.574, 2.342]) {
        B.box(x, 2.197, 0, 0.064, 4.394, 0.084, enamel, M.iron)
        B.box(x, 1.476, 0.11, 0.083, 2.751, 0.077, walnut, M.wood)
      }
      for (let i of [-1, 0, 1]) {
        let x = i * 1.561
        B.box(x, 1.971, 0.159, 1.174, 1.707, 0.061, dark, M.wood)
        card(B, x, 1.971, 0.194, 1.105, 1.615, works[k < 0 ? i + 1 : 1 - i])
      }
    })
    pivot(T, k * 5.379, 0, -0.101, k * half, () => {
      for (let i of [-1, 0, 1]) {
        let x = i * 1.527
        panel(T, x, 0.613, 0.017, 1.448, 0.781, midnight, enamel)
        T.box(x, 1.964, 0.073, 1.234, 1.695, 0.101, dark, M.wood)
        moulding(T, x, 1.964, 0.135, 1.197, 1.65, C.brass, M.brass, 0.049, 0.039)
        card(T, x, 1.964, 0.137, 1.049, 1.539, works[(i + 2) % 3], true)
      }
    })
    pivot(P, k * 5.276, 0, -0.091, -k * half, () => plate(P, 0, 3.62, 0, 4.818, 1.532, C.pane, M.frosted))
    for (let x of [k * 5.276, k * 1.286]) {
      B.box(x, 1.542, 2.124, 0.171, 3.084, 0.211, enamel, M.iron)
      B.block(x, 1.496, 2.131, 0.206, 2.992, 0.253)
      B.box(x, 1.441, 2.228, 0.05, 2.811, 0.041, C.brass, M.brass)
      for (let [y, w, h] of [
        [0.128, 0.268, 0.256],
        [0.339, 0.209, 0.04],
        [1.127, 0.216, 0.058],
        [2.514, 0.197, 0.04],
        [2.944, 0.263, 0.108],
      ])
        B.box(x, y, 2.131, w, h, w + 0.052, C.brass, M.brass)
    }
    // Inside corners beside the gallery prints.
    let x = k * 4.522
    B.box(x, 1.383, -2.121, 1.126, 2.766, 0.42, walnut, M.wood)
    B.block(x, 1.372, -2.108, 1.153, 2.751, 0.594)
    B.box(x, 1.576, -1.902, 0.961, 2.14, 0.058, dark, M.wood)
    for (let j = 0; j < 6; j++) {
      let y = 0.609 + j * 0.334
      B.box(x, y, -1.808, 1.073, 0.042, 0.248, maple, M.wood)
      T.box(x, y + 0.012, -1.683, 1.088, 0.015, 0.027, C.brass, M.brass)
    }
  }
  // Overhead cover, reflector gutter and glass fanlight over the door.
  B.box(0, 4.551, -0.044, 10.784, 0.164, 4.927, midnight, M.iron)
  B.box(0, 3.043, 2.102, 10.812, 0.161, 0.398, midnight, M.iron)
  for (let i = -6; i <= 6; i++) B.box(i * 0.802, 4.413, 0.032, 0.083, 0.13, 4.721, C.copper, M.brass)
  for (let z of [-1.967, 1.823]) B.box(0, 4.312, z, 10.577, 0.112, 0.127, C.brass, M.brass)
  for (let j = -2; j <= 2; j++) {
    const x = j * 2.057
    B.tube(x, 3.329, -0.448, 0.023, 1.207, C.brass, M.brass, 7)
    globeLamp(B, x, 3.109, -0.448, 0.202)
    circle(T, x, 3.127, -0.448, 0.334, 0.021, 0.04, C.brass, M.brass)
    T.box(x, 3.352, -0.448, 0.577, 0.019, 0.103, C.brass, M.brass)
  }
  for (let j = 0; j < 8; j++) {
    let u = (j - 3.5) * 0.293
    blade(T, [u - 0.144, 2.601, 2.122], [u + 0.147, 2.948, 2.122], 0.056, 0.022, C.brass, M.brass)
    blade(T, [u + 0.144, 2.601, 2.122], [u - 0.147, 2.948, 2.122], 0.056, 0.022, C.brass, M.brass)
  }
  B.box(0, 2.579, 2.143, 2.534, 0.073, 0.172, C.brass, M.brass)
  plate(P, 0, 2.791, 2.126, 2.413, 0.356, C.pane, M.pane)
}
function cases(B, T, F, P, put) {
  // Broken run. A glowing window on the left, open service stand on
  // the right. Every lens rests on its own wooden block or glass shelf.
  for (let k of [-1, 1]) {
    let x = k * 3.264
    B.block(x, 0.514, 1.655, 3.887, 1.029, 1.163)
    B.box(x, 0.087, 1.661, 3.869, 0.174, 1.072, dark, M.wood)
    B.box(x, 0.492, 1.661, 3.755, 0.647, 0.997, midnight, M.wood)
    for (let j = -2; j <= 2; j++) {
      let u = x + j * 0.747
      panel(T, u, 0.482, 2.158, 0.718, 0.576, enamel, marine, M.iron)
      panel(T, u, 0.462, 1.188, 0.685, 0.539, midnight, maple)
    }
    B.box(x, 0.771, 1.641, 3.921, 0.112, 1.216, silver, M.lime)
    B.box(x, 0.702, 2.224, 3.924, 0.042, 0.071, C.brass, M.brass)
    B.box(x, 0.181, 2.225, 3.872, 0.031, 0.047, C.brass, M.brass)
    B.box(x, 0.841, 1.647, 3.856, 0.03, 1.154, dark, M.wood)
    for (let j = -1; j <= 1; j++) {
      let u = x + j * 1.141
      T.tube(u, 2.597, 1.801, 0.016, 0.401, C.brass, M.brass, 7)
      warmLight(T, u, 2.538, 1.801, 0.17, midnight)
    }
    for (let y of [2.387, 2.591, 2.906]) B.box(x, y, 2.115, 4, 0.051, 0.069, C.brass, M.brass)
    for (let i = 0; i < 8; i++) {
      const u = x + (i - 3.5) * 0.486
      T.box(u, 2.644, 2.119, 0.024, 0.566, 0.044, C.brass, M.brass)
      T.box(u, 2.476, 2.133, 0.136, 0.137, 0.031, enamel, M.iron)
      stud(T, u, 2.476, 2.158, 0.043)
    }
    plate(P, x, 2.681, 2.116, 3.952, 0.537, C.pane, M.frosted)
  }
  // Floating shelves behind the bay glass.
  B.block(-3.264, 1.576, 2.116, 3.941, 1.681, 0.074)
  for (let x of [-3.561, -2.528]) {
    B.box(x, 1.598, 2.118, 0.039, 1.583, 0.055, C.brass, M.brass)
    B.box(x, 1.34, 1.18, 0.041, 0.989, 0.041, C.brass, M.brass)
    for (let y of [1.151, 1.587]) {
      B.box(x, y, 1.615, 0.043, 0.04, 0.866, C.brass, M.brass)
      T.box(x, y - 0.034, 1.947, 0.063, 0.099, 0.071, C.copper, M.brass)
    }
  }
  plate(P, -3.264, 1.571, 2.111, 3.968, 1.59, C.pane, M.pane)
  let x = -2.449
  for (let j = 0; j < 2; j++) {
    let y = 1.164 + j * 0.438
    B.box(x, y, 1.577, 2.077, 0.046, 0.689, midnight, M.iron)
    B.box(x, y, 1.891, 2.092, 0.043, 0.039, C.brass, M.brass)
    T.box(x, y - 0.027, 1.78, 2.028, 0.031, 0.054, C.lamp, M.lamp)
    for (let i = 0; i < 6; i++)
      put(
        (i + j) % 3,
        x + (i - 2.5) * 0.337,
        y + 0.025,
        1.614 + 0.038 * cos(i * 2.61),
        0.2 * sin(i * 5.1 + j),
      )
  }
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 4; j++) put(3, -3.409 + i * 0.162, 0.856 + 0.086 * j, 1.764 - 0.044 * j)
    put(4, -3.417 + i * 0.174, 0.857, 1.896, -0.241)
  }
  tripod(B, -4.398, 0.858, 1.445, 0.137)
  pivot(T, -2.054, 0.856, 1.482, -0.213, () => camera(T, 2.096))
  B.box(-4.361, 1.236, 2.147, 1.113, 0.359, 0.069, C.brass, M.brass)
  card(B, -4.361, 1.237, 2.186, 1.074, 0.322, 'rewind', true)
  // Rear glass shelf and the brass housing above the development trays.
  let a = 3.325
  B.box(a, 0.93, 1.612, 3.78, 0.142, 1.073, maple, M.wood)
  B.box(a, 1.011, 1.636, 3.782, 0.054, 1.161, linen, M.lime)
  B.box(a, 0.966, 2.176, 3.808, 0.033, 0.067, C.brass, M.brass)
  card(B, a, 0.474, 2.257, 1.805, 0.478, 'counter', true)
  moulding(B, a, 0.472, 2.269, 1.904, 0.581, C.brass, M.brass, 0.051, 0.066)
  for (let j = 0; j < 4; j++) {
    let x = 1.687 + j * 0.158
    for (let i = 0; i < 5 - j; i++) put(3, x, 1.038 + i * 0.086, 1.916 - 0.017 * i, 0.012)
  }
  for (let x of [1.691, 1.856, 2.006]) put(4, x, 1.038, 2.055, 0.337)
  chime(T, 2.491, 1.04, 1.895)
  pivot(T, 2.893, 1.039, 1.794, 0.096, () => papers(T, 0, 0, 0, 'daily', 0.382, 0.271, 0.033))
  // Display stand. The blown-up twin reflex is a shop specimen.
  B.box(4.574, 1.107, 1.656, 0.831, 0.138, 0.771, midnight, M.iron)
  B.box(4.574, 1.155, 1.669, 0.718, 0.069, 0.693, walnut, M.wood)
  pivot(T, 4.574, 1.19, 1.622, -0.203, () => camera(T, 3.939, 1))
  B.box(4.572, 1.183, 2.022, 0.543, 0.168, 0.063, C.copper, M.brass)
  card(B, 4.573, 1.184, 2.056, 0.516, 0.14, 'brand')
  // Light table and contact strips.
  B.box(3.708, 1.067, 1.764, 0.711, 0.062, 0.684, midnight, M.iron)
  B.box(3.708, 1.102, 1.764, 0.662, 0.012, 0.641, linen, M.lamp)
  for (let j = 0; j < 4; j++) {
    const z = 1.609 + j * 0.12
    T.box(3.707, 1.11, z, 0.59, 0.004, 0.102, dark, M.rubber)
    for (let i = 0; i < 6; i++) {
      let x = 3.472 + 0.094 * i
      T.box(x, 1.113, z, 0.083, 0.003, 0.062, (j + i) % 5 ? 0x9f682f : 0xa04427, M.paint)
    }
    for (let d of [-1, 1])
      for (let i = 0; i < 23; i++)
        F.box(3.426 + i * 0.025, 1.113, z + d * 0.042, 0.01, 0.003, 0.005, linen, M.lamp)
  }
  T.tube(3.824, 1.111, 1.907, 0.073, 0.039, C.brass, M.brass, 14)
  T.tube(3.824, 1.149, 1.907, 0.061, 0.006, 0x8099a0, M.ceramic, 16)
  T.beam([3.892, 1.13, 1.907], [4.089, 1.151, 1.988], 0.037, dark, M.wood)
  for (let k of [-1, 1]) {
    let x = k * 4.522
    for (let j = 0; j < 6; j++) {
      const y = 0.63 + j * 0.334
      if ((j + (k > 0 ? 1 : 0)) % 3 === 0) {
        for (let i = 0; i < 3; i++)
          put((i + j) % 3, x + (i - 1) * 0.28, y, -1.805, 0.166 * sin(i * 2.18 + j))
      } else {
        for (let i = 0; i < 6; i++)
          for (let s = 0; s < 2 + (i < 4 ? 1 : 0); s++)
            put(3, x + (i - 2.5) * 0.16, y + s * 0.085, -1.756, 0.013)
      }
    }
  }
}
export function lucent(stock, packs) {
  const { body, trim, goods, fine, panes } = packs
  for (let B of Object.values(packs)) B.origin(...counters.annex)
  sign(stock, body, trim, fine)
  joinery(body, trim, fine, panes)
  cases(body, goods, fine, panes, equipment(stock))
  for (let B of Object.values(packs)) B.origin(0, 0, 0, 0)
}
