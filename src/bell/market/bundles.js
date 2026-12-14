import { M, C, PI, tau, jewel } from '../iron.js'
import { pivot, bevel, pathOf, pipe } from '../../craft.js'
import { bill } from './fixture.js'
const packagePaper = [0xc59257, 0x9e6041, 0xc2a277]
export function bundles(stock) {
  const widths = [0.301, 0.294, 0.226],
    depths = [0.212, 0.166, 0.15],
    heights = [0.066, 0.053, 0.052]
  for (let i = 0; i < 3; i++) {
    const B = stock('parcel-' + i, { cast: false, live: true, portable: 'parcel' + i })
    const w = widths[i],
      d = depths[i],
      h = heights[i],
      tint = packagePaper[i]
    B.box(0, h * 0.5, 0, w, h, d, tint, M.paper)
    // Folded ends, cotton tie, red wax, a paper spine label and stamp.
    for (let k of [-1, 1])
      pivot(B, 0, 0, k * d * 0.5, k > 0 ? 0 : PI, () => {
        B.quad(
          [-w * 0.5, 0.001, 0.0014],
          [w * 0.5, 0.001, 0.0014],
          [w * 0.5 - 0.031, h * 0.7, 0.0018],
          [-w * 0.5 + 0.031, h * 0.7, 0.0018],
          tint - 0x100a06,
          M.paper,
          w,
          h * 0.7,
        )
        B.box(0, h * 0.715, 0.0016, w - 0.06, 0.002, 0.001, tint - 0x392314, M.paper)
        B.box(0, h * 0.88, 0.0009, w * 0.84, 0.009, 0.001, tint + 0x0d0502, M.paper)
        B.box(-w * 0.169, h + 0.0017, 0, w * 0.03, 0.004, 0.007, C.copper, M.paper)
      })
    for (const [x, z] of [
      [w * 0.23, 0],
      [0, -d * 0.21],
    ]) {
      const a = x ? 0.0036 : w + 0.0031,
        b = x ? d + 0.004 : 0.0036
      B.box(x, h + 0.002, z, a, 0.0034, b, 0x593f2a, M.wood)
      B.box(x, h + 0.0038, z, a * 0.998, 0.002, b * 0.999, C.cream, M.paper)
      for (let s of [-1, 1]) {
        B.box(x ? x : s * w * 0.5, h * 0.5, x ? s * d * 0.5 : z, 0.004, h + 0.003, 0.004, C.light, M.paper)
      }
    }
    const u = w * 0.23,
      v = -d * 0.21
    B.tube(u, h + 0.004, v, 0.015, 0.005, C.rust, M.iron, 24)
    B.tube(u, h + 0.009, v, 0.013, 0.002, 0xba301a, M.velvet, 24)
    bill(B, u, h + 0.0114, v, 0.018, 0.018, 'seal', PI / 2)
    for (let s of [-1, 1]) {
      pipe(
        B,
        pathOf(26, (t) => [
          u + 0.019 * s * sin(t * tau) + 0.011 * s,
          h + 0.017 + 0.007 * cos(t * tau),
          v + 0.009 * cos(t * tau) + 0.003 * s,
        ]),
        0.00161,
        0xe3cd93,
        M.paper,
        5,
      )
    }
    pivot(B, -w * 0.16, h + 0.002, d * 0.12, i === 1 ? 0.076 : -0.119, () => {
      B.box(0, 0, 0, 0.121, 0.002, 0.076, 0xffe5b2, M.paper)
      bill(B, 0.038, 0.0016, -0.014, 0.034, 0.033, 'stamp', PI / 2)
      bill(B, -0.026, 0.0015, -0.019, 0.058, 0.027, 'runner', PI / 2)
      for (let q = 0; q < 4; q++) {
        B.box(
          -0.011,
          0.0014,
          0.004 + q * 0.007,
          0.083 - 0.011 * (q % 3),
          0.0009,
          0.0018,
          C.ink ?? 0x1e2423,
          M.flat,
        )
      }
    })
    if (i === 1) {
      B.box(w * 0.394, h * 0.659, 0.004, 0.029, h * 0.703, d - 0.013, C.tide, M.paper)
      bill(B, w * 0.394, h + 0.0043, -0.002, 0.029, d - 0.012, 'spine7', PI * 0.5)
    }
  }
}
const { sin, cos } = Math
