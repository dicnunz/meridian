import { extra, beaker } from './delights.js'
import { C, M, PI, tau } from '../iron.js'
import { patch, turned, pathOf, pipe } from '../../craft.js'
import { breads } from './oven.js'
const { sin, cos } = Math
const bone = 0xfcf4dd
const dish = 110
function painted(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0, 0.004],
      [0.021, 0.004],
      [0.028, 0.001],
      [0.034, 0.001],
      [0.036, 0.004],
      [0.058, 0.007],
      [0.075, 0.009],
      [0.086, 0.012],
      [0.096, 0.019],
      [0.097, 0.021],
      [0.096, 0.023],
      [0.092, 0.024],
      [0.087, 0.0235],
      [0.083, 0.022],
      [0.071, 0.016],
      [0.056, 0.013],
      [0.038, 0.0125],
      [0, 0.0125],
    ],
    (i, j) => (j === 9 ? C.bright : j === 11 || j === 13 ? 0x235653 : bone),
    dish,
    54,
  )
  for (let i = 0; i < 20; i++) {
    const a = (tau * i) / 20
    // The same unfurling bud as the window spandrels.
    for (let s of [-1, 1]) {
      const dots = pathOf(7, (f) => {
        const r = 0.072 + 0.01 * f,
          angle = a + 0.093 * s * sin(f * 1.781)
        return [sin(angle) * r, 0.01687 + 0.0051 * f, cos(angle) * r]
      })
      pipe(B, dots, 0.00065, C.copper, M.brass, 4)
    }
    const x = sin(a),
      z = cos(a)
    B.quad(
      [x * 0.072, 0.01691, z * 0.072],
      [x * 0.076 + 0.002 * z, 0.01958, z * 0.076 - 0.002 * x],
      [x * 0.082, 0.022, z * 0.082],
      [x * 0.076 - 0.002 * z, 0.01958, z * 0.076 + 0.002 * x],
      C.tide,
      dish,
      0.01,
      0.013,
    )
  }
}
function cut(B, k) {
  const citrus = k === 0 || k === 3
  const skin = [0xf97612, 0xbcb43b, 0xba1513, 0xeac31a][k]
  const flesh = [0xff9f0f, 0xffeead, 0xfef4bd, 0xffdf5d][k]
  const radius = k === 1 ? 0.057 : 0.048
  // Circular segment over a crescent rind. Shallow dimples and individual
  // juice vesicles grouped along the radial membranes of the citrus.
  B.origin(0, 0.0088, 0, 0.276)
  function point(t, b, h = 0) {
    let sig = t * 2 - 1
    const arc = sig * 1.423
    const x = sin(arc) * radius
    let w = cos(arc) * (k === 1 ? 1 - 0.281 * sig : 1)
    const r = 0.0181 * w
    return [x, (0.0152 + h) * w + 0.0142 * w * cos(b), r * sin(b)]
  }
  patch(
    B,
    32,
    24,
    (t, v) => {
      let b = v * tau
      return [point(t, b), [(t - 0.5) * 2.39, cos(b), sin(b)], t * radius * 3, v * 0.122]
    },
    (i, j) => (j > 5 && j < 17 ? skin : j === 5 || j === 17 || i === 0 || i === 31 ? bone : flesh),
    108,
  )
  if (citrus) {
    for (let j = 1; j < 8; j++) {
      const x = j / 8
      pipe(
        B,
        pathOf(13, (f) => point(x, (f - 0.5) * PI, 0.00054)),
        0.00061,
        0xffeba1,
        16,
        5,
      )
      for (let q = 0; q < 12; q++) {
        const u = (q - 6) * 0.216
        pipe(
          B,
          pathOf(4, (f) => point(x - 0.057 + 0.004 * cos(f * 6), u + f * 0.28, 0.0005)),
          0.00038,
          0xffc459,
          108,
          4,
        )
      }
    }
  } else {
    const shine = k === 1 ? 0xe58b31 : 0xe85735
    for (let i = 0; i < 27; i++) {
      const u = 0.163 + 0.701 * Math.abs(sin(i * 1.66))
      const a = 1.917 + 0.596 * cos(i * 1.71)
      let x = point(u, a),
        y = point(u + 0.013, a)
      B.beam(x, y, 0.0012, shine, 108)
    }
  }
}
export function saucer(stock) {
  function part(id) {
    return stock('sample-' + id, { cast: false, live: true, portable: id })
  }
  painted(part('dish'))
  beaker(part('cup'))
  for (let k = 8; k <= 12; k++) extra(part(k), k)
  for (let i = 0; i < 8; i++) {
    let b = part(i)
    if (i < 4) {
      breads[i](b, true)
      const size = [0.396, 0.606, 0.541, 0.582][i]
      for (let j = 0; j < b.i.length * 2; j++) b.p[j] *= size
    } else cut(b, i - 4)
  }
}
