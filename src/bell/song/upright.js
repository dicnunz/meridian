import { C, M, PI, tau, stud, jewel, disc, circle, arc, plate } from '../iron.js'
import { print } from '../press.js'
import { manual, book } from './score.js'
import { upright, bars } from './venue.js'
import { panel, grip, moulding, warmLight, bill } from '../market/fixture.js'
import { pathOf, pipe, turned, pivot, bevel } from '../../craft.js'
const wine = 0x502925,
  burl = 0x7f4227,
  dark = 0x3b1916,
  trim = 0xa05a31
const ebony = 0x121418,
  ivory = 0xffefcf,
  linen = 0xffedc9,
  felt = 0x7f1721,
  brass = 0xe8b35d
const ink = 0x352c29
const { cos, sin } = Math
function register(B, pos) {
  const marks = pos
  return (n, f) => {
    const start = B.i.length / 1.5
    f()
    marks.push([n, start, B.i.length / 1.5])
  }
}
function keyboard(B, T, K, marks) {
  // Removable cheek blocks, red felt and a recessed name rail.
  B.box(0, 0.678, 0.338, 1.456, 0.079, 0.419, dark, M.wood)
  B.box(0, 0.635, 0.523, 1.441, 0.013, 0.026, C.brass, M.brass)
  B.box(0, 0.668, 0.542, 1.433, 0.035, 0.023, burl, M.wood)
  B.box(0, 0.717, 0.44, 1.299, 0.009, 0.179, felt, M.velvet)
  B.box(0, 0.747, 0.369, 1.253, 0.009, 0.032, felt, M.velvet)
  B.box(0, 0.781, 0.343, 1.298, 0.073, 0.061, wine, M.wood)
  B.box(0, 0.778, 0.376, 1.267, 0.009, 0.009, brass, M.brass)
  B.box(0, 0.708, 0.459, 1.226, 0.021, 0.176, ivory, M.ceramic)
  for (let s of [-1, 1]) {
    const x = 0.656 * s
    B.box(x, 0.729, 0.393, 0.082, 0.116, 0.29, wine, M.wood)
    T.box(x, 0.788, 0.403, 0.079, 0.01, 0.249, C.copper, M.brass)
    B.box(0.703 * s, 0.759, 0.378, 0.049, 0.179, 0.363, burl, M.wood)
    T.box(0.704 * s, 0.756, 0.561, 0.031, 0.12, 0.006, brass, M.brass)
    stud(T, 0.704 * s, 0.778, 0.566, 0.012)
  }
  const key = register(K, marks)
  for (const { m, x, black } of manual) {
    key(m - 21, () => {
      if (black) {
        K.box(x, 0.751, 0.432, 0.0139, 0.032, 0.093, ebony, M.iron)
        K.box(x, 0.766, 0.431, 0.0112, 0.004, 0.091, 0x33312e, M.iron)
      } else {
        K.box(x, 0.727, 0.464, 0.02241, 0.023, 0.171, ivory, M.ceramic)
        K.box(x, 0.736, 0.514, 0.02283, 0.007, 0.077, m % 9 ? ivory : 0xefd8b3, M.ceramic)
      }
    })
  }
}
function cabinet(B, T, D) {
  B.block(0, 0.718, 0.177, 1.456, 1.445, 0.762)
  B.box(0, 0.688, 0.09, 1.382, 1.268, 0.302, wine, M.wood)
  B.box(0, 0.071, 0.118, 1.436, 0.101, 0.416, dark, M.wood)
  B.box(0, 1.331, 0.135, 1.506, 0.058, 0.414, burl, M.wood)
  T.box(0, 1.303, 0.135, 1.456, 0.009, 0.407, C.brass, M.brass)
  T.box(0, 1.36, 0.341, 1.477, 0.014, 0.016, trim, M.wood)
  for (let s of [-1, 1]) {
    B.box(s * 0.691, 0.697, 0.121, 0.073, 1.301, 0.409, burl, M.wood)
    T.box(s * 0.702, 1.036, 0.333, 0.024, 0.507, 0.019, brass, M.brass)
    T.box(s * 0.655, 0.995, 0.31, 0.069, 0.734, 0.028, dark, M.wood)
    B.box(s * 0.686, 0.083, 0.332, 0.113, 0.084, 0.491, wine, M.wood)
    for (let z of [0.042, 0.532]) {
      B.box(s * 0.686, 0.061, z, 0.069, 0.051, 0.079, C.copper, M.brass)
      circle(T, s * 0.686, 0.033, z, 0.026, 0.016, 0.041, C.brass, M.brass, 12)
    }
    turned(
      B,
      0.669 * s,
      0.099,
      0.483,
      [
        [0.054, 0],
        [0.059, 0.038],
        [0.032, 0.086],
        [0.021, 0.311],
        [0.043, 0.413],
        [0.057, 0.431],
        [0.043, 0.461],
        [0.054, 0.481],
        [0.063, 0.552],
      ],
      burl,
      M.wood,
      12,
    )
    for (let h of [0.139, 0.213, 0.508, 0.532, 0.59])
      T.tube(0.669 * s, h, 0.483, h < 0.5 ? 0.042 : 0.058, 0.011, brass, M.brass, 14)
    T.box(0.69 * s, 0.151, 0.063, 0.079, 0.04, 0.301, dark, M.wood)
    T.box(0.701 * s, 1.161, 0.142, 0.069, 0.049, 0.367, C.copper, M.brass)
    pivot(D, s * 0.728, 0.948, 0.133, s * PI * 0.5, () => {
      moulding(D, 0, 0.001, 0, 0.31, 0.537, brass, M.brass, 0.006, 0.006)
      disc(D, 0, 0.053, 0.007, 0.084, C.copper, M.brass, 23)
      circle(D, 0, 0.053, 0.012, 0.079, 0.003, 0.004, brass, M.brass, 26)
      print(D, 0, 0.053, 0.017, 0.104, 0.104, 'bird')
      grip(D, 0, -0.131, 0.001, 0.139)
    })
  }
  // Upright back. Spruce ribs and a curved diagonal on the soundboard.
  pivot(B, 0, 0.689, -0.066, PI, () => {
    B.box(0, 0, 0, 1.316, 1.043, 0.013, C.maple, M.wood)
    for (let j = -2; j <= 2; j++) B.box(j * 0.303, 0, 0.028, 0.069, 1.243, 0.057, burl, M.wood)
    B.beam([-0.571, -0.49, 0.012], [0.571, 0.4, 0.012], 0.059, C.oak, M.wood)
    B.box(0, 0.504, 0.039, 1.366, 0.066, 0.038, wine, M.wood)
    B.box(0, -0.517, 0.039, 1.366, 0.066, 0.038, wine, M.wood)
  })
  for (let i = -1; i <= 1; i++) {
    B.box(i * 0.092, 0.103, 0.409, 0.042, 0.031, 0.176, brass, M.brass)
    T.box(i * 0.092, 0.097, 0.49, 0.064, 0.029, 0.056, C.bright, M.brass)
    T.box(i * 0.092, 0.118, 0.405, 0.036, 0.006, 0.139, C.copper, M.brass)
    panel(T, 0.416 * i, 0.373, 0.243, 0.409, 0.424, wine, burl)
  }
}
function sounding(B, T, D, G) {
  // The top door has a pair of glazed windows. Dampers, leaning strings
  // and a brass harp remain visible around an open copy of Palm Court Songs.
  B.box(0, 1.061, 0.247, 1.318, 0.516, 0.028, 0x7d3922, M.wood)
  T.box(0, 1.068, 0.268, 1.266, 0.39, 0.017, 0x44231d, M.wood)
  moulding(B, 0, 1.059, 0.323, 1.339, 0.471, wine, M.wood, 0.051, 0.061)
  moulding(T, 0, 1.059, 0.355, 1.251, 0.389, brass, M.brass, 0.009, 0.01)
  for (let i = -1; i <= 1; i++) {
    T.box(i * 0.567, 1.055, 0.279, 0.056, 0.419, 0.029, C.copper, M.brass)
    T.box(i * 0.567, 1.055, 0.294, 0.029, 0.414, 0.016, brass, M.brass)
  }
  for (let i = 0; i < 83; i++) {
    let x = (i - 41) * 0.01451,
      dx = i <= 22 ? 0.131 : i > 58 ? -0.025 : 0.06
    const h = 1.207 + 0.018 * sin(i * 0.26)
    let hue = i < 22 ? 0xd49854 : 0xffde87
    T.beam([x, 0.859, 0.282], [x + dx, h, 0.287], i < 22 ? 0.00351 : 0.00233, hue, M.brass)
    if (i % 2 === 0) stud(D, x + dx, h, 0.293, 0.0064)
    if (i % 3 === 0) {
      D.box(x, 0.991, 0.298, 0.013, 0.266, 0.012, 0xc19155, M.wood)
      D.box(x, 1.111, 0.313, 0.026, 0.023, 0.018, C.cream, M.velvet)
      D.box(x, 1.115, 0.322, 0.024, 0.009, 0.007, felt, M.velvet)
    }
  }
  T.box(0, 1.137, 0.302, 1.241, 0.019, 0.019, brass, M.brass)
  T.box(0, 0.941, 0.304, 1.241, 0.021, 0.019, C.oak, M.wood)
  plate(G, 0, 1.051, 0.329, 1.231, 0.378, 0xb4c6bb, M.pane)
  for (let s of [-1, 1]) {
    let x = 0.425 * s
    arc(T, x, 1.07, 0.351, 0.147, 0.173, 0.009, 0.013, -PI * 0.5, PI * 0.5, C.copper, M.brass, 18)
    for (let u of [-1, 1]) {
      const sign = s * u
      pipe(
        D,
        pathOf(19, (t) => [x + 0.123 * sign * (0.957 - 0.631 * t) * sin(t * PI), 0.891 + 0.301 * t, 0.356]),
        0.0051,
        brass,
        M.brass,
        6,
      )
      pipe(
        D,
        pathOf(13, (t) => [
          x + 0.109 * sign * (1 - t * 0.879) * cos(t * 4.67),
          0.936 + 0.054 * sin(t * 4.67),
          0.355,
        ]),
        0.0039,
        C.copper,
        M.brass,
        5,
      )
    }
    circle(T, x, 1.121, 0.359, 0.041, 0.006, 0.013, C.brass, M.brass, 14)
    stud(T, x, 1.121, 0.372, 0.019)
    // Adjustable reading lamps.
    T.tube(0.578 * s, 1.354, 0.118, 0.039, 0.046, C.brass, M.brass, 11)
    pipe(
      T,
      pathOf(13, (t) => [0.578 * s, 1.389 + 0.2 * sin(t * 2.452), 0.127 + 0.159 * (1 - cos(t * 2.452))]),
      0.009,
      C.brass,
      M.brass,
      8,
    )
    warmLight(T, 0.578 * s, 1.488, 0.409, 0.088, C.tide)
  }
}

function stand(B, T, D) {
  const y = 1.024
  B.box(0, 0.863, 0.373, 0.523, 0.024, 0.134, wine, M.wood)
  B.box(0, 0.867, 0.437, 0.521, 0.019, 0.012, C.brass, M.brass)
  for (let k of [-1, 1]) {
    let x = k * 0.101
    T.box(x, y, 0.381, 0.199, 0.296, 0.012, linen, M.paper)
    T.box(x, y, 0.371, 0.203, 0.306, 0.016, dark, M.wood)
    T.box(x - k * 0.097, y, 0.391, 0.005, 0.295, 0.004, 0xc9a165, M.paper)
    for (let i = 0; i < 5; i++) {
      let h = y + 0.104 - i * 0.049
      for (let j = -2; j <= 2; j++) D.box(x, h + j * 0.0044, 0.389, 0.171, 0.00076, 0.0013, ink, M.paper)
      for (let n = 0; n < 5; n++) {
        D.box(x + (n - 2) * 0.0425, h, 0.3891, 0.00091, 0.018, 0.0017, ink, M.paper)
      }
      const line = book[0].events
        .filter((note) => note.hand === 1 && note.t >= i * 8 + (k + 1) * 2)
        .slice(0, 15)
      for (let [j, a] of line.entries()) {
        let u = x + 0.0109 * (j - 7),
          v = h + 0.00159 * (a.midi - 67)
        D.box(u, v, 0.391, 0.0047, 0.0031, 0.0012, ink, M.paper)
        D.box(u + 0.0017, v + 0.007, 0.391, 0.0011, 0.014, 0.0012, ink, M.paper)
      }
    }
    stud(D, k * 0.171, 0.896, 0.409, 0.008)
  }
  print(T, 0.411, 0.932, 0.369, 0.116, 0.116, 'sonata')
  for (let s of [-1, 1]) bill(T, 0.409 * s, 0.914, 0.383, 0.127, 0.184, s === 1 ? 'book7' : 'book3', 0.166)
}
function seat(B, T) {
  B.block(0, 0.5, 0.981, 0.76, 1, 0.438)
  B.box(0, 0.394, 0.984, 0.714, 0.092, 0.419, dark, M.wood)
  T.box(0, 0.433, 0.984, 0.726, 0.017, 0.421, brass, M.brass)
  B.box(0, 0.466, 0.984, 0.742, 0.068, 0.428, 0x44221c, M.seat)
  for (let k of [-1, 1])
    for (let sign of [-1, 1]) {
      let x = 0.318 * k,
        z = 0.162 * sign + 0.984
      B.box(x, 0.183, z, 0.062, 0.366, 0.061, burl, M.wood)
      T.box(x, 0.041, z, 0.071, 0.062, 0.071, C.brass, M.brass)
    }
  for (let i = -2; i <= 2; i++)
    for (let j of [-1, 1]) {
      jewel(T, i * 0.138, 0.498, 0.984 + j * 0.096, 0.012, 0.006, 0x85492a, M.seat, 8, 4)
    }
}
function percussion(B, T, D, K, marks) {
  B.block(0, 0.459, 0, 1.229, 0.971, 0.698)
  B.box(0, 0.751, 0, 1.243, 0.082, 0.693, C.tide, M.iron)
  B.box(0, 0.788, 0, 1.249, 0.019, 0.706, brass, M.brass)
  B.box(0, 0.803, 0, 1.191, 0.018, 0.644, C.night, M.iron)
  for (let s of [-1, 1]) {
    for (let k of [-1, 1]) {
      B.tube(0.539 * s, 0.081, 0.249 * k, 0.026, 0.652, C.tide, M.iron, 9)
      T.tube(0.539 * s, 0.018, 0.249 * k, 0.041, 0.096, C.brass, M.brass, 13)
      B.beam([0.539 * s, 0.218, 0.249 * k], [0.539 * s, 0.716, 0.019], 0.027, C.iron, M.iron)
      B.beam([0.539 * s, 0.125, 0.249 * k], [0.539 * s, 0.013, 0.249 * k], 0.078, C.rail, M.iron)
    }
    B.box(0, 0.826, 0.14 * s, 1.129, 0.039, 0.026, felt, M.velvet)
    T.box(s * 0.592, 0.841, 0, 0.024, 0.116, 0.684, C.maple, M.wood)
  }
  const key = register(K, marks)
  for (let i = 0; i < 8; i++) {
    const x = 0.137 * (i - 3.5),
      l = 0.547 - 0.0271 * i,
      c = [0x9f632c, 0xd89134, 0xd2ad58, 0xb76328, 0xe79a4a, 0xb57739, 0x965348, 0xc08b4c][i]
    const h = 0.453 - 0.033 * i
    B.tube(x, 0.701 - h, 0, 0.044, h, brass, M.brass, 10)
    T.tube(x, 0.702 - h, 0, 0.048, 0.028, C.copper, M.copper, 9)
    T.tube(x, 0.703 - h, 0, 0.047, 0.007, brass, M.brass, 10)
    key(88 + i, () => {
      K.box(x, 0.867, 0, 0.113, 0.044, l, c, M.copper)
      K.box(x, 0.891, 0, 0.106, 0.005, l - 0.014, C.bright, M.brass)
      for (let k of [-0.137, 0.137]) {
        K.tube(x, 0.894, k, 0.008, 0.008, C.steel, M.steel, 7)
      }
    })
  }
  B.box(0, 0.863, -0.326, 1.097, 0.116, 0.041, C.teak, M.wood)
  for (let k of [-1, 1]) {
    T.beam([k * 0.441, 0.954, -0.341], [k * 0.092, 0.954, -0.341], 0.012, ivory, M.wood)
    jewel(T, k * 0.082, 0.954, -0.341, 0.024, 0.023, felt, M.velvet, 12, 6)
    T.box(k * 0.319, 0.931, -0.341, 0.033, 0.052, 0.051, C.copper, M.brass)
  }
  T.box(0, 0.63, 0.351, 0.317, 0.271, 0.022, C.tide, M.iron)
  print(T, 0, 0.634, 0.364, 0.221, 0.221, 'bird')
  moulding(T, 0, 0.629, 0.358, 0.317, 0.272, brass, M.brass, 0.009, 0.015)
}
export function instrument(stock, { body: B, trim: T, fine: D, panes: G }) {
  const marks = []
  const K = stock('keys', { max: 54, quick: 34, cast: false, live: true, marks })
  for (let V of [B, T, D, G, K]) V.origin(...upright)
  keyboard(B, T, K, marks)
  cabinet(B, T, D)
  sounding(B, T, D, G)
  stand(B, T, D)
  seat(B, T)
  for (let V of [B, T, D, K]) V.origin(...bars)
  percussion(B, T, D, K, marks)
  for (let V of [B, T, D, G, K]) V.origin(0, 0, 0)
}
