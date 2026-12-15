import {
  P,
  M,
  pi,
  tau,
  pivot,
  bevel,
  disc,
  circle,
  turned,
  jewel,
  both,
  brass,
  gilt,
  ink,
  bronze,
  steel,
  ivory,
  bone,
  milk,
  cream,
  oak,
  tint,
} from './palette.js'
import { pipe } from '../../craft.js'
import { print } from './press.js'
import { drum } from './optician.js'
const { sin, cos } = Math
const enamel = 0x154942,
  seal = 0x171917,
  nickel = 0xb4b6b1,
  ruby = 0xdb4327

// Two group heads, drip grate, copper supply pipes and analogue gauges.
export function espresso(B) {
  const brasswork = 0xcb9557
  for (let i of both) for (let j of both) B.tube(0.231 * i, 0, 0.147 * j, 0.034, 0.032, ink, M.rubber, 11)
  bevel(B, 0, 0.047, 0, 0.599, 0.071, 0.408, 0.021, seal, M.iron, { coarse: true })
  bevel(B, 0, 0.227, -0.11, 0.593, 0.359, 0.172, 0.042, enamel, M.paint, { coarse: true })
  B.box(0, 0.207, -0.029, 0.542, 0.219, 0.009, nickel, P.glint)
  B.box(0, 0.083, 0.079, 0.571, 0.018, 0.239, nickel, M.steel)
  B.box(0, 0.091, 0.083, 0.521, 0.016, 0.191, ink, M.iron)
  for (let j = 0; j < 25; j++) B.box((j - 12) * 0.021, 0.103, 0.085, 0.012, 0.009, 0.177, steel, P.glint)
  B.box(0, 0.067, 0.197, 0.566, 0.031, 0.029, steel, P.glint)
  bevel(B, 0, 0.391, -0.017, 0.627, 0.166, 0.398, 0.026, enamel, M.iron, { coarse: true })
  B.box(0, 0.313, 0.161, 0.607, 0.023, 0.043, steel, P.glint)
  B.box(0, 0.437, 0.18, 0.589, 0.007, 0.012, brass, M.brass)
  for (let i of both) {
    const left = 0.147 * i
    B.tube(left, 0.258, 0.067, 0.062, 0.066, nickel, P.glint, 12)
    B.tube(left, 0.248, 0.067, 0.055, 0.024, brasswork, M.brass, 13)
    B.tube(left, 0.222, 0.067, 0.009, 0.027, steel, P.glint, 8)
    B.beam([left, 0.279, 0.103], [left + 0.083, 0.279, 0.197], 0.019, steel, P.glint)
    B.beam([left + 0.063, 0.278, 0.174], [left + 0.126, 0.278, 0.267], 0.034, seal, M.rubber)
    B.box(left, 0.38, 0.181, 0.153, 0.069, 0.021, steel, M.steel)
    for (let k = -2; k <= 2; k++) {
      const x = left + k * 0.028
      B.box(x, 0.381, 0.193, 0.021, 0.029, 0.011, k === 2 ? ruby : ink, M.iron)
      B.box(x, 0.403, 0.194, 0.009, 0.004, 0.007, k < 0 ? gilt : cream, P.shell)
    }
    const x = i * 0.262
    drum(B, x, 0.386, 0.178, 0.023, 0.039, steel, P.glint, 11)
    disc(B, x, 0.386, 0.219, 0.027, seal, M.rubber, 12)
    disc(B, x, 0.386, 0.221, 0.01, brass, M.brass, 9)
    pipe(
      B,
      [
        [x, 0.314, 0.119],
        [x, 0.267, 0.123],
        [x * 1.139, 0.195, 0.078],
        [x * 1.237, 0.137, 0.056],
      ],
      0.008,
      nickel,
      P.glint,
      6,
    )
    B.tube(x, 0.24, 0.119, 0.014, 0.057, ink, M.rubber, 9)
  }
  for (let z of [-0.163, 0.128]) {
    for (let j of both) B.tube(j * 0.252, 0.47, z, 0.008, 0.055, brass, M.brass, 8)
    B.beam([-0.252, 0.524, z], [0.252, 0.524, z], 0.013, gilt, M.brass)
  }
  drum(B, 0, 0.39, 0.179, 0.046, 0.033, brasswork, M.brass, 16)
  disc(B, 0, 0.39, 0.214, 0.043, gilt, M.brass, 18)
  disc(B, 0, 0.39, 0.215, 0.035, bone, M.ceramic, 18)
  for (let j = -6; j < 7; j++) {
    let a = j * 0.397
    B.beam(
      [sin(a) * 0.024, 0.39 + cos(a) * 0.024, 0.216],
      [sin(a) * 0.031, 0.39 + cos(a) * 0.031, 0.216],
      0.002,
      ink,
      M.iron,
    )
  }
  B.beam([0, 0.39, 0.218], [0.009, 0.413, 0.218], 0.004, ruby, M.iron)
  B.box(0, 0.376, -0.215, 0.399, 0.094, 0.024, gilt, M.brass)
  pivot(B, 0, 0.376, -0.228, pi, () => print(B, 0, 0, 0, 0.381, 0.078, 51, 1, 5))
  for (let i = -1; i <= 1; i++) {
    let x = i * 0.156
    turned(
      B,
      x,
      0.475,
      -0.022,
      [
        [0.064, 0],
        [0.056, 0.086],
        [0.041, 0.098],
        [0.037, 0.111],
        [0.025, 0.112],
        [0.018, 0.107],
        [0.001, 0.107],
      ],
      milk,
      M.ceramic,
      13,
    )
    circle(B, x + 0.054, 0.517, -0.032, 0.036, 0.012, 0.016, bone, M.ceramic, 9)
  }
  turned(
    B,
    -0.147,
    0.104,
    0.071,
    [
      [0.019, 0],
      [0.042, 0.014],
      [0.051, 0.068],
      [0.052, 0.087],
      [0.047, 0.086],
      [0.041, 0.033],
    ],
    ivory,
    M.ceramic,
    11,
  )
  B.tube(-0.147, 0.173, 0.071, 0.048, 0.004, 0x925034, M.drink, 13)
  circle(B, -0.201, 0.149, 0.071, 0.028, 0.011, 0.018, ivory, M.ceramic, 8)
}
