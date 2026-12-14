// Luna's morning tray is filled in the workshop, restocked in pairs.
// Near the counter the pastry rises in distinct laminated turns,
// toasted on its windward side. Retain a plan for the serving plate.
import { C, M, PI, tau, jewel } from '../iron.js'
import { patch, pipe, turned, pathOf, bevel, pivot } from '../../craft.js'
import { counters, hallPt, seedling } from './address.js'
import { price } from './fixture.js'
const crust = 109,
  caramel = 0x9c471c,
  shell = 0xd37521,
  honey = 0xe79138,
  glaze = 0xfbc171,
  sugar = 0xffe4b6
const { sin, cos, pow, abs } = Math
function crescent(B, fine) {
  const turns = 7
  // Bake the curl in a bent frame. A narrower exposed lower edge makes
  // it sit on the tray. Layering follows the length of the roll.
  patch(
    B,
    fine ? turns * 5 : turns * 2,
    fine ? 11 : 6,
    (s, t) => {
      const a = (s - 0.5) * 2.329,
        h = cos(a),
        v = sin(a),
        b = t * tau
      const z = 0.012 - 0.079 * (h - 0.624),
        x = 0.094 * v,
        y = 0.019 + 0.008 * h
      const taper = 0.116 + 0.877 * (1 - pow(abs(s * 2 - 1), 1.41))
      const fold = 0.933 + 0.067 * cos(tau * (s * turns - 0.5))
      const q = taper * fold
      const side = sin(b) * q * 0.053
      const top = cos(b)
      return [
        [x - side * v, 0.006 + (1 + top * 0.897) * q * 0.036 + abs(v) * 0.008, z + side * h],
        [-v * sin(b) + 0.273 * v, top * 1.323, h * sin(b)],
        s * 0.236,
        t * 0.271,
      ]
    },
    (i, j) => {
      const n = fine ? 5 : 2
      if (j > (fine ? 3 : 1) && j < (fine ? 9 : 5)) return honey
      if (i % n === 0) return caramel
      if (i % n === 1) return glaze
      return shell
    },
    crust,
  )
}
function bun(B, fine) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.037, 0],
      [0.067, 0.013],
      [0.072, 0.049],
      [0.067, 0.065],
      [0.056, 0.074],
      [0, 0.079],
    ],
    0xb76122,
    crust,
    fine ? 15 : 8,
  )
  pipe(
    B,
    pathOf(fine ? 37 : 18, (t) => {
      const a = t * tau * 2.941
      let r = 0.004 + 0.057 * t
      return [r * cos(a), 0.078 - 0.014 * t * t, r * sin(a)]
    }),
    0.0097,
    glaze,
    crust,
    fine ? 6 : 4,
  )
  if (fine) {
    for (let i = 0; i < 3; i++)
      pipe(
        B,
        pathOf(13, (t) => {
          let x = 0.12 * (t - 0.5),
            z = (i - 1) * 0.021 + sin(t * 7) * 0.013
          return [x, 0.089 - 2.491 * (x * x + z * z) + Math.sin(t * 16 + i * 0.41) * 0.0049, z]
        }),
        0.0028,
        sugar,
        M.ceramic,
        4,
      )
  }
}
function tart(B, fine) {
  const n = fine ? 19 : 9
  turned(
    B,
    0,
    0,
    0,
    [
      [0.043, 0.002],
      [0.066, 0.013],
      [0.07, 0.034],
      [0.067, 0.042],
      [0.061, 0.036],
      [0.054, 0.027],
    ],
    shell,
    crust,
    n,
  )
  turned(
    B,
    0,
    0,
    0,
    [
      [0.061, 0.029],
      [0.058, 0.037],
      [0.046, 0.039],
      [0, 0.041],
    ],
    0xffcb55,
    crust,
    n,
  )
  const cream = 0xfff1d4
  jewel(B, 0.002, 0.043, -0.016, 0.022, 0.015, cream, M.ceramic, fine ? 9 : 5, fine ? 4 : 3)
  for (let k = 0; k < 3; k++) {
    let t = k * tau * 0.333
    jewel(
      B,
      0.015 * sin(t),
      0.05,
      0.021 * cos(t),
      0.011,
      0.012,
      [0xd33214, 0xee4627, 0xbe2312][k],
      108,
      fine ? 7 : 4,
      fine ? 5 : 3,
    )
  }
  if (fine) {
    pipe(
      B,
      pathOf(18, (t) => [0.063 * sin(tau * t), 0.043, 0.063 * cos(tau * t)]),
      0.0044,
      glaze,
      crust,
      5,
    )
    B.quad(
      [0, 0.059, 0.003],
      [0.026, 0.069, 0.006],
      [0.041, 0.071, -0.014],
      [0.023, 0.061, -0.017],
      0x639025,
      M.leaf,
      0.051,
      0.021,
    )
  }
}
function bread(B, fine) {
  // A pull-apart milk loaf has three risen lobes in one tin.
  patch(
    B,
    fine ? 16 : 10,
    fine ? 12 : 7,
    (s, t) => {
      const a = (s - 0.5) * PI,
        b = t * tau,
        sg = (q) => Math.sign(q) * Math.pow(abs(q), 0.578)
      let x = 0.109 * sg(sin(a)),
        y = sg(cos(b) * cos(a)),
        z = sg(sin(b) * cos(a))
      const pleat = 0.929 + 0.071 * cos((PI * x * 3) / 0.109)
      return [
        [x, 0.071 + y * (y > 0 ? 0.065 * pleat : 0.07), z * 0.078 * pleat],
        [sin(a) - 0.13 * sin((PI * x * 3) / 0.109), cos(b) * cos(a), sin(b) * cos(a)],
        s * 0.269,
        t * 0.418,
      ]
    },
    (i, j) =>
      j < (fine ? 2 : 1) || j >= (fine ? 10 : 6)
        ? 0xbe6524
        : j > (fine ? 3 : 2) && j < (fine ? 8 : 5)
          ? glaze
          : honey,
    crust,
  )
  if (fine)
    for (let i = 0; i < 22; i++) {
      let x = 0.081 * sin(i * 4.517),
        z = 0.044 * cos(i * 5.17)
      let y = 0.129 + 0.00587 * cos((PI * x * 3) / 0.109) - 1.349 * (z * z + x * x * 0.641)
      B.beam([x, y, z], [x + 0.002, y + 0.001, z + 0.005], 0.002, C.cream, M.ceramic)
    }
}
export const breads = [bread, tart, crescent, bun]
export const trays = []
for (let row of [0, 1])
  for (let j = 0; j < 4; j++) {
    const v = [0, 1, 2, 3, 3, 2, 1, 0][row * 4 + j]
    trays.push({ id: v, x: -3.149 + 0.809 * j, y: 0.796 + row * 0.274, z: 1.794 - row * 0.123 })
  }
export function pastryCase(stock, B, T) {
  const r = seedling(781321),
    multiples = [[], [], [], []]
  for (const { x, y, z, id } of trays) {
    // Maple boards with tile inset leave a gap between flavors.
    B.box(x, y, z, 0.737, 0.035, 0.491, 0x83491e, M.wood)
    B.box(x, y + 0.017, z, 0.711, 0.009, 0.459, C.ivory, M.ceramic)
    B.box(x, y + 0.017, z + 0.229, 0.731, 0.038, 0.021, C.brass, M.brass)
    let cols = [3, 4, 3, 4][id],
      rows = id === 0 ? 2 : 2
    if (id === 3 || id === 0) price(T, x, y + 0.029, z + 0.241, id === 3 ? 'roll' : 'loaf', 0.213, 0.173)
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        let a = x + ((i + 0.5) / cols - 0.5) * 0.692 + r.alt() * 0.008
        let b = z + (j - 0.5) * 0.166 + r.alt() * 0.012
        multiples[id].push(hallPt(counters.luna, a, y + 0.022, b, r.alt() * 0.208))
      }
  }
  for (let i = 0; i < 4; i++) {
    // Large and small rings share one mesh per flavor. Each instance
    // uses the visibility test in both the room and its reflected image.
    for (let lower of [true, false]) {
      const p = stock(['milk', 'lemon', 'pastry', 'bun'][i] + (lower ? '-small' : ''), {
        max: 39,
        repeat: multiples[i],
        lower,
        focus: [20.315, 0.938, 20.132, 6.89],
        radius: 3.94,
        cast: false,
      })
      breads[i](p, !lower)
    }
  }
}
