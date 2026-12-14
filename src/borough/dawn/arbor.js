import { pivot, turned, pipe, pathOf } from '../../craft.js'
import { C, M, disc, arc, circle, globeLamp, jewel, spline } from '../../bell/iron.js'
import { board } from '../engraving.js'
import { S } from '../patina.js'
import { arcade, arches } from './grove.js'
import { dawnPlates } from './graphics.js'
const { PI, cos, sin, sqrt, round } = Math
const tau = PI * 2,
  both = [-1, 1],
  maple = 0x985b34,
  oak = 0x804422,
  bronze = 0x755837,
  brass = 0xbc8a42,
  jade = 0x285348,
  green = 0x366440,
  iron = 0x203532,
  leaf = 0x165343
const uv = (x, y, z) => [x, y, z]

// Gentle sag of the festoon. The lamps and clips reference the same
// centerline, including the cut length at each end.
export function festoon(B, a, b, n, sag = 0.446) {
  const at = (t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * sag,
    a[2] + (b[2] - a[2]) * t,
  ]
  pipe(B, pathOf(n * 2, at), 0.0087, iron, M.iron, 4)
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n)
    B.tube(x, y - 0.098, z, 0.026, 0.113, bronze, M.brass, 6)
    B.tube(x, y - 0.08, z, 0.036, 0.019, brass, M.brass, 7)
    jewel(B, x, y - 0.138, z, 0.041, 0.063, i % 3 ? 0xffce74 : 0xffe8c3, M.bulb, 7, 4)
  }
}
function arch(B, left) {
  for (let s of both) {
    const x = s * 1.63
    B.tube(x, 0, 0, 0.162, 0.073, bronze, M.brass, 12)
    B.tube(x, 0.067, 0, 0.115, 2.141, jade, M.iron, 11, 0.081)
    for (let [y, r] of [
      [0.125, 0.126],
      [0.497, 0.132],
      [1.962, 0.097],
      [2.091, 0.122],
    ])
      B.tube(x, y, 0, r, 0.063, brass, M.brass, 12)
    for (let t of both) B.box(x + t * 0.078, 1.28, 0, 0.023, 1.535, 0.168, leaf, M.iron)
    spline(
      B,
      [x, 1.823, 0],
      [x * 0.961, 2.551, 0],
      [x * 0.742, 2.572, 0],
      [x * 0.658, 2.887, 0],
      0.027,
      brass,
      M.brass,
      13,
      7,
    )
    if (left) {
      const plaque = s < 0 ? dawnPlates.scopeway : dawnPlates.liftway
      pivot(B, x, 1.537, 0, s < 0 ? 0 : PI, () => {
        B.box(0, 0, 0.102, 0.491, 0.289, 0.081, bronze, M.brass)
        board(B, plaque, 0, 0, 0.149, 0.469, 0.244, true)
      })
    }
  }
  arc(B, 0, 2.13, 0, 1.63, 1.122, 0.125, 0.194, -PI * 0.5, PI * 0.5, jade, M.paint, 32)
  arc(B, 0, 2.13, 0, 1.67, 1.164, 0.031, 0.201, -PI * 0.5, PI * 0.5, brass, M.brass, 32)
  arc(B, 0, 2.13, 0, 1.594, 1.081, 0.016, 0.199, -PI * 0.5, PI * 0.5, brass, M.brass, 32)
  for (let i = 0; i < 17; i++) {
    const a = (i * PI) / 16
    const x = 1.617 * cos(a),
      y = 2.13 + 1.119 * sin(a)
    for (let z of [-0.098, 0.098]) jewel(B, x, y, z, 0.024, 0.024, brass, M.brass, 6, 3)
  }
  B.box(0, 3.242, 0, 0.211, 0.207, 0.261, bronze, M.brass)
  globeLamp(B, 0, 3.526, 0, 0.117)
  B.tube(0, 3.276, 0, 0.044, 0.141, brass, M.brass, 9)
}
// Low wisteria tunnel between the lift and the open pond.
export function gateArbor(B) {
  for (let [x, z, a] of arches) pivot(B, x, 0, z, a, () => arch(B, x < 183))
  const mid = (arches[0][0] + arches[1][0]) * 0.5,
    z = arches[0][1]
  const span = arches[1][0] - arches[0][0]
  for (let i = 0; i <= 10; i++) {
    let a = (PI * i) / 10
    const v = z + cos(a) * 1.63,
      h = 2.13 + sin(a) * 1.122
    B.box(mid, h, v, span + 0.691, 0.103, 0.062, i % 3 ? maple : oak, S.woodcut)
    for (let t of both) {
      B.box(mid + t * (span * 0.5 + 0.239), h, v, 0.012, 0.113, 0.071, brass, M.brass)
      B.box(mid + t * (span * 0.5 + 0.332), h, v, 0.038, 0.118, 0.072, bronze, M.brass)
    }
  }
  for (let t of both) {
    festoon(B, [mid - span * 0.5, 3.063, z + 1.111 * t], [mid + span * 0.5, 3.063, z + 1.111 * t], 7, 0.295)
    for (let x of [mid - span * 0.5, mid + span * 0.5]) {
      const q = pathOf(43, (u) => [
        x + 0.155 * cos(31 * u),
        u * 2.165,
        z + (1.633 + 0.155 * sin(31 * u)) * t,
      ])
      pipe(B, q, (u) => 0.033 - 0.021 * u, 0x57412c, M.wood, 6)
      const w = pathOf(23, (u) => [
        x + 0.141 * cos(21 * u),
        2.111 + 1.19 * sin(1.52 * u),
        z + t * (1.65 * cos(1.52 * u) + 0.084 * sin(21 * u)),
      ])
      pipe(B, w, 0.016, 0x6c5134, M.wood, 5)
    }
  }
}
export function pergola(B) {
  const { x, z, length: l, width: w, height: h } = arcade
  const span = l / 3
  // Iron spandrels meet the two levels of the timber canopy.
  pivot(B, x, 0, z, 0, () => {
    for (let i = 0; i < 4; i++) {
      let u = (i / 3 - 0.5) * l
      for (let s of both) {
        const v = s * w * 0.5
        B.box(u, 0.156, v, 0.232, 0.312, 0.232, bronze, M.brass)
        B.box(u, h * 0.5, v, 0.177, h, 0.177, jade, M.paint)
        B.box(u, 1.672, v + s * 0.091, 0.058, 2.231, 0.021, oak, S.woodcut)
        for (let y of [0.269, 0.603, 2.631, 2.704, 3.051])
          B.box(u, y, v, 0.219, 0.035, 0.227, brass, M.brass)
        B.box(u, h - 0.146, v, 0.244, 0.294, 0.242, iron, M.iron)
        B.box(u, h - 0.218, v, 0.258, 0.056, 0.251, brass, M.brass)
        B.box(u, h - 0.067, v, 0.229, 0.137, 0.269, brass, M.brass)
        for (let t of both) {
          if ((i === 0 && t === -1) || (i === 3 && t === 1)) continue
          B.beam([u, h - 0.696, v], [u + 0.687 * t, h - 0.183, v], 0.093, oak, S.woodcut)
          spline(
            B,
            [u + 0.062 * t, h - 0.946, v],
            [u + 0.196 * t, h - 0.398, v],
            [u + 0.421 * t, h - 0.331, v],
            [u + 1.14 * t, h - 0.153, v],
            0.027,
            brass,
            M.brass,
            9,
            6,
          )
        }
        B.beam([u, h - 0.699, v], [u, h - 0.047, v - s * 0.605], 0.086, oak, S.woodcut)
        B.box(u, 2.371, v - s * 0.112, 0.129, 0.427, 0.063, bronze, M.brass)
        B.box(u, 2.371, v - s * 0.179, 0.091, 0.362, 0.094, 0xffd193, M.bulb)
        for (let y of [2.234, 2.518]) B.box(u, y, v - s * 0.201, 0.117, 0.022, 0.072, jade, M.iron)
        const vine = pathOf(39, (t) => [
          u + sin(t * 21) * 0.194,
          0.4 + (h - 0.279) * t,
          v + cos(t * 21) * 0.201,
        ])
        pipe(B, vine, 0.022, 0x513922, M.wood, 6)
      }
      B.box(u, h + 0.021, 0, 0.183, 0.223, w + 1.06, oak, S.woodcut)
      for (let v of both) B.box(u, h + 0.042, v * (w * 0.5 + 0.413), 0.211, 0.242, 0.039, brass, M.brass)
      // A shade of opal glass suspended from a brass chain.
      B.tube(u, h - 0.613, 0, 0.013, 0.566, brass, M.brass, 6)
      globeLamp(B, u, h - 0.765, 0, 0.183)
      B.tube(u, h - 0.656, 0, 0.223, 0.062, jade, M.paint, 16, 0.112)
      B.tube(u, h - 0.648, 0, 0.223, 0.021, brass, M.brass, 18)
    }
    for (let s of both) {
      B.box(0, h - 0.073, s * w * 0.5, l + 1.087, 0.229, 0.107, maple, S.woodcut)
      B.box(0, h - 0.147, s * (w * 0.5 + 0.066), l + 1.114, 0.036, 0.021, brass, M.brass)
      B.box(0, h + 0.142, s * w * 0.211, l + 0.629, 0.183, 0.105, oak, S.woodcut)
      for (let i = 0; i < 3; i++) {
        const u = -l * 0.5 + span * i
        festoon(B, [u, h - 0.121, s * w * 0.436], [u + span, h - 0.121, s * w * 0.436], 9, 0.527)
      }
    }
    for (let i = 0; i < 37; i++) {
      const u = (l + 0.514) * (i / 36 - 0.5)
      const v = w + 0.664 + 0.136 * cos(i * 1.037)
      B.box(u, h + 0.264, 0, 0.109, 0.142, v, i % 4 === 0 ? oak : maple, S.woodcut)
      if (i % 3 === 0)
        for (let s of both) B.box(u, h + 0.264, s * (v * 0.5 - 0.081), 0.121, 0.153, 0.037, bronze, M.brass)
    }
  })
}
