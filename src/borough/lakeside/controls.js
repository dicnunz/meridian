import { C, M, arc, circle, disc, plate, jewel, spline } from '../../bell/iron.js'
import { pivot, bevel, turned, pipe } from '../../craft.js'
import { part, railFloor, flank, porch, leading, endWall, runner, firstStep, barWidth } from './carriage.js'
import { both, brass, iron, bottle, nut, casing, bezel } from './fittings.js'
import { timber, edge, rubber, chalk, gilt } from './coachwork.js'
import { L } from './varnish.js'
const { sin, cos, PI } = Math
const fine = { coarse: true }
const bronze = 0x9f733f
const black = 0x172421
const steel = 0x766956
const walnut = 0x63321e
const porcelain = 0xeee3cb
const dark = 0x251e18
const roof = 0.038
export const motorDesk = { x: 0.032, z: 5.418, height: 2.446 }
export const presser = [0.352, 1.944, 5.948]
export const brake = [-0.243, 1.827, 5.989]
export function knobAt(m, power = true) {
  const e = m[power ? part.power : part.lever].elements
  const [x, y, z] = power ? [-0.031, 0.068, -0.163] : [-0.051, 0.111, -0.154]
  return [
    e[12] + x * e[0] + y * e[4] + z * e[8],
    e[13] + x * e[1] + y * e[5] + z * e[9],
    e[14] + x * e[2] + y * e[6] + z * e[10],
  ]
}

function regulator(B, k) {
  const [x, y, z] = presser
  B.tube(x, 1.658, z, 0.133, 0.239, iron, M.iron, k > 2 ? 24 : 12, 0.119)
  B.tube(x, y - 0.081, z, 0.174, 0.059, brass, M.brass, 19, 0.162)
  B.tube(x, y - 0.024, z, 0.112, 0.04, black, M.iron, 14)
  if (k > 2) {
    turned(
      B,
      x,
      y - 0.019,
      z,
      [
        [0.171, 0],
        [0.174, 0.012],
        [0.158, 0.023],
        [0.123, 0.023],
        [0.113, 0.014],
        [0.08, 0.018],
        [0.056, 0.021],
        [0.049, 0.027],
      ],
      C.mould,
      M.brass,
      24,
    )
    for (let i = 0; i < 19; i++) {
      const a = (i - 9) * 0.122
      let u = x + 0.139 * sin(a),
        v = z - 0.139 * cos(a)
      pivot(B, u, y + 0.003, v, -a, () => {
        B.box(0, 0, 0, 0.007, 0.007, i % 3 ? 0.013 : 0.024, i > 13 ? C.orange : C.cream, M.paint)
      })
    }
    for (let i = 0; i < 4; i++) {
      let a = ((i + 0.34) * PI) / 2
      nut(B, x + 0.164 * sin(a), y - 0.014, z + 0.164 * cos(a), 0.007, C.steel)
    }
  }
  B.group(part.power, () => {
    B.tube(0, -0.018, 0, 0.053, 0.081, brass, M.brass, 11, 0.046)
    B.beam([0, 0.037, 0.021], [-0.031, 0.047, -0.169], 0.048, steel, M.steel)
    B.tube(-0.031, 0.031, -0.163, 0.027, 0.07, bronze, M.brass, 10)
    jewel(B, -0.031, 0.093, -0.163, 0.047, 0.064, walnut, M.wood, k > 2 ? 14 : 8, k > 2 ? 7 : 4)
    if (k > 2) {
      B.tube(0, 0.042, 0, 0.042, 0.023, bronze, M.brass, 10)
      B.tube(-0.031, 0.13, -0.163, 0.043, 0.017, brass, M.brass, 14, 0.038)
      nut(B, 0, 0.061, 0, 0.017)
    }
  })
}
function vacuum(B, k) {
  const [x, y, z] = brake
  B.tube(x, 1.628, z, 0.103, 0.183, black, M.iron, 13)
  B.tube(x, 1.789, z, 0.113, 0.048, C.copper, M.copper, 16, 0.138)
  B.box(x, y, z, 0.237, 0.041, 0.121, brass, M.brass)
  B.group(part.lever, () => {
    B.beam([0.021, -0.014, 0], [-0.039, 0.087, -0.154], 0.033, bronze, M.brass)
    B.tube(-0.044, 0.046, -0.154, 0.023, 0.086, steel, M.steel, 9)
    jewel(B, -0.051, 0.111, -0.154, 0.043, 0.059, 0x912512, M.paint, 11, 6)
    B.tube(-0.051, 0.139, -0.154, 0.043, 0.021, brass, M.brass, 12, 0.031)
  })
  if (k > 2)
    for (let s of both) {
      pivot(B, x + s * 0.092, y, z, PI * 0.5, () => {
        B.box(0, 0, 0.0, 0.133, 0.099, 0.023, bronze, M.brass)
        disc(B, 0, 0, 0.021, 0.038, C.mould, M.brass, 10)
      })
    }
}

function pilots(B, k) {
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.087
    B.tube(x, 0, 0.009, 0.028, 0.079, brass, M.brass, 8)
    const col = j === 2 ? C.orange : j < 2 ? C.red : 0x4acf9a
    jewel(B, x, 0.071, 0.009, 0.021, 0.028, col, L.button, 9, 5)
    if (k > 2) {
      B.tube(x, 0.045, 0.009, 0.031, 0.019, black, M.rubber, 10)
      B.box(x, 0.006, -0.013, 0.054, 0.003, 0.028, porcelain, M.ceramic)
    }
  }
}
function bell(B, k, x, y, z) {
  turned(
    B,
    x,
    y,
    z,
    [
      [0.086, 0],
      [0.089, 0.021],
      [0.072, 0.031],
      [0.06, 0.041],
      [0.071, 0.079],
      [0.068, 0.11],
      [0.047, 0.136],
      [0.023, 0.146],
      [0, 0.151],
    ],
    brass,
    M.brass,
    k > 2 ? 22 : 12,
  )
  B.tube(x, y + 0.117, z, 0.013, 0.081, steel, M.steel, 9)
  if (k > 2) {
    B.tube(x, y + 0.019, z, 0.09, 0.012, gilt, M.brass, 18)
    nut(B, x, y + 0.193, z, 0.02)
    pipe(
      B,
      [
        [x + 0.039, y, z],
        [x + 0.103, y + 0.02, z],
        [x + 0.118, y + 0.077, z],
        [x + 0.091, y + 0.11, z],
      ],
      0.009,
      steel,
      M.steel,
      6,
    )
    jewel(B, x + 0.076, y + 0.116, z, 0.016, 0.017, bronze, M.brass, 8, 5)
  }
}

function cabinet(B, k) {
  B.box(0, 1.288, 6.092, 1.293, 0.747, 0.425, edge, M.wood)
  B.box(0, 1.614, 6.087, 1.364, 0.106, 0.524, timber, M.wood)
  B.box(0, 1.681, 6.044, 1.441, 0.073, 0.501, black, M.iron)
  if (k < 2) return
  B.box(0, 1.711, 6.043, 1.463, 0.027, 0.527, brass, M.brass)
  B.box(0, 1.731, 6.043, 1.429, 0.019, 0.521, 0x453b25, M.iron)
  for (let s of both) {
    B.box(s * 0.326, 1.248, 5.872, 0.528, 0.547, 0.043, timber, M.wood)
    B.box(s * 0.329, 1.263, 5.847, 0.454, 0.481, 0.016, edge, M.wood)
    B.box(s * 0.334, 1.263, 5.834, 0.413, 0.447, 0.019, walnut, M.wood)
    B.box(s * 0.143, 1.323, 5.813, 0.026, 0.139, 0.061, brass, M.brass)
    if (k > 2) {
      for (let j of both) {
        B.box(s * 0.55, 1.261 + j * 0.211, 5.832, 0.071, 0.043, 0.027, brass, M.brass)
        nut(B, s * 0.56, 1.266 + j * 0.211, 5.813, 0.009)
      }
      B.box(s * 0.242, 1.087, 5.613, 0.166, 0.039, 0.212, rubber, M.rubber)
      B.beam([s * 0.242, 1.068, 5.613], [s * 0.242, 0.946, 5.798], 0.059, steel, M.iron)
      for (let j = -3; j <= 3; j++)
        B.box(s * 0.242, 1.073, 5.614 + 0.028 * j, 0.163, 0.021, 0.011, brass, M.brass)
    }
  }
  pivot(B, 0, 1.773, 6.219, PI, () => {
    bevel(B, 0, 0.104, 0.016, 1.016, 0.337, 0.121, 0.054, black, M.iron, fine)
    B.box(0, -0.009, 0.014, 1.073, 0.161, 0.138, iron, M.iron)
    B.box(0, -0.047, 0.041, 1.183, 0.064, 0.154, brass, M.brass)
    bezel(B, k, 0.016, 0.127, 0.122, 0.134, L.speed, iron)
    bezel(B, k, 0.307, 0.111, 0.114, 0.081, L.air, black)
    bezel(B, k, -0.283, 0.116, 0.116, 0.081, L.clock, black)
    if (k > 2) {
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.149
        nut(B, x, 0.241, 0.083, 0.008, C.steel)
      }
      for (let s of both)
        for (let i = 0; i < 3; i++) {
          let x = s * 0.441,
            h = 0.043 + i * 0.077
          B.box(x, h, 0.094, 0.077, 0.036, 0.036, brass, M.brass)
          B.box(x, h, 0.112, 0.066, 0.024, 0.016, C.black, M.rubber)
          if (i === 2)
            plate(B, x, h, 0.122, 0.057, 0.019, s > 0 ? C.lamp : 0xcb2209, s > 0 ? L.whistle : L.button)
          else
            B.beam(
              [x, h, 0.102],
              [x + 0.004, h + (i === 1 ? 0.017 : -0.016), 0.156],
              0.012,
              C.steel,
              M.steel,
            )
        }
    }
  })
  regulator(B, k)
  vacuum(B, k)
  pivot(B, -0.536, 1.741, 6.144, PI * 0.5, () => pilots(B, k))
  for (let s of both) {
    B.box(s * 0.78, 1.496, 5.831, 0.188, 0.424, 0.269, timber, M.wood)
    B.box(s * 0.788, 1.716, 5.828, 0.207, 0.05, 0.292, edge, M.wood)
  }
  bell(B, k, 0.775, 1.739, 5.841)
  if (k > 2) {
    // Inspection docket under a copper spring clip.
    B.box(-0.794, 1.744, 5.814, 0.181, 0.012, 0.237, 0x562d18, M.wood)
    B.box(-0.79, 1.753, 5.817, 0.168, 0.009, 0.217, C.cream, M.paper)
    B.box(-0.797, 1.761, 5.912, 0.094, 0.009, 0.027, brass, M.brass)
    for (let i = 0; i < 9; i++) {
      B.box(-0.79, 1.759, 5.748 + i * 0.016, 0.151, 0.001, 0.002, 0x727d6d, M.paper)
      if (i === 1 || i === 7) B.box(-0.823, 1.76, 5.753 + i * 0.016, 0.077, 0.001, 0.005, 0x2d4331, M.paper)
    }
  }
  // Watch above the clear view. The clock and both working gauges
  // keep their markings and real units in the passenger mode.
  pivot(B, 0, 2.895, 6.202, PI, () => {
    casing(B, k - 1, 0.354, 0, 0, 0.274, 0.106, L.print + 56, 0.017)
    casing(B, k - 1, -0.339, 0, 0, 0.257, 0.146, L.number, 0.023)
    B.box(0, 0, -0.039, 1.08, 0.237, 0.029, walnut, M.wood)
  })
}
function partition(B, k) {
  B.box(0, 1.17, 5.041, 1.908, 0.558, 0.083, edge, M.wood)
  B.box(0, 1.448, 5.032, 2.096, 0.092, 0.114, timber, M.wood)
  if (k < 2) return
  B.box(0, 1.503, 5.033, 2.146, 0.026, 0.136, brass, M.brass)
  for (let s of both) {
    const x = s * 0.927
    B.box(x, 1.988, 5.052, 0.104, 2.141, 0.097, timber, M.wood)
    B.box(x, 2.131, 4.982, 0.047, 1.947, 0.041, brass, M.brass)
    B.box(x, 2.764, 5.015, 0.129, 0.486, 0.153, walnut, M.wood)
    B.box(s * 0.491, 1.179, 4.993, 0.843, 0.407, 0.031, timber, M.wood)
    B.box(s * 0.491, 1.182, 4.974, 0.783, 0.351, 0.032, edge, M.wood)
    B.box(s * 0.491, 1.186, 4.954, 0.731, 0.307, 0.023, walnut, M.wood)
    if (k > 2) {
      for (let h of [1.551, 2.405, 2.652]) {
        B.box(x, h, 5.037, 0.123, 0.031, 0.13, brass, M.brass)
        nut(B, x, h, 4.962, 0.013)
      }
      B.box(s * 0.481, 1.463, 4.97, 0.869, 0.024, 0.024, brass, M.brass)
    }
  }
  pivot(B, 0, 1.21, 4.916, PI, () => {
    casing(B, k, 0.418, 0, 0, 0.422, 0.169, L.print + 56, 0.024)
    casing(B, k, -0.437, 0, 0, 0.426, 0.172, L.print + 55, 0.024)
  })
  B.box(-0.073, 1.204, 4.968, 0.127, 0.221, 0.166, bottle, M.iron)
  bezel(B, k, 0.1, 1.263, 5.144, 0.067, L.crest)
  B.box(-0.107, 1.457, 5.03, 0.026, 0.116, 0.122, C.mould, M.steel)
}
function back(B, k) {
  B.box(0, 1.299, -5.962, 1.347, 0.798, 0.511, edge, M.wood)
  B.box(0, 1.699, -5.944, 1.397, 0.073, 0.577, timber, M.wood)
  if (k < 2) return
  B.box(0, 1.748, -5.927, 1.421, 0.041, 0.634, brass, M.brass)
  B.box(0, 1.763, -5.94, 1.372, 0.024, 0.601, edge, M.wood)
  casing(B, k, 0.0, 1.361, -5.679, 1.05, 0.525, L.line, 0.024)
  for (let s of both) {
    B.box(s * 0.627, 1.295, -5.664, 0.043, 0.686, 0.114, brass, M.brass)
    B.box(s * 0.608, 1.022, -5.662, 0.101, 0.051, 0.129, steel, M.steel)
  }
  // A small wooden case, a rolled green flag and the car's ledger.
  bevel(B, 0.419, 1.842, -5.911, 0.326, 0.121, 0.363, 0.013, walnut, M.wood, fine)
  B.box(0.419, 1.893, -5.911, 0.334, 0.019, 0.369, bronze, M.brass)
  B.box(0.419, 1.94, -5.911, 0.34, 0.078, 0.373, timber, M.wood)
  casing(B, k - 1, 0.419, 1.857, -5.708, 0.124, 0.054, L.print + 30, 0.009)
  if (k > 2)
    for (let s of both) {
      B.box(0.419 + s * 0.126, 1.918, -5.712, 0.024, 0.062, 0.019, brass, M.brass)
      nut(B, 0.419 + s * 0.126, 1.912, -5.701, 0.007)
    }
  pivot(B, -0.326, 1.793, -5.903, 0.229, () => {
    B.box(0, 0, 0, 0.276, 0.033, 0.374, leather, M.wood)
    B.box(0, 0.029, 0, 0.278, 0.061, 0.364, C.warm, M.paper)
    B.box(0, 0.063, 0, 0.292, 0.013, 0.379, 0x245345, L.leather)
    B.box(0, 0.073, 0, 0.144, 0.012, 0.069, gilt, M.brass)
    if (k > 2) {
      B.box(0.0, 0.083, 0.0, 0.123, 0.012, 0.057, C.cream, M.paper)
      B.box(0.0, 0.091, -0.007, 0.11, 0.006, 0.008, edge, M.paper)
    }
  })
  pipe(
    B,
    [
      [-0.491, 1.783, -5.696],
      [0.117, 1.783, -5.705],
    ],
    0.012,
    gilt,
    M.brass,
    7,
  )
  pipe(
    B,
    [
      [-0.013, 1.798, -5.697],
      [0.184, 1.798, -5.701],
    ],
    0.034,
    iron,
    M.wood,
    10,
  )
  // Rear trolley pull, visible from either side through the screen.
  for (let i of both) {
    B.tube(i * 0.914, railFloor, -5.139, 0.024, 2.211, brass, M.brass, 9)
    if (k > 2) {
      B.box(0.914 * i, 1.817, -5.142, 0.099, 0.118, 0.132, edge, M.wood)
      plate(B, 0.914 * i, 1.827, -5.07, 0.081, 0.081, 0xffffff, L.print + 28)
    }
  }
}
const leather = 0x462b1d
export function controls(B, k, glass = false) {
  if (glass) {
    plate(B, 0, 2.04, 5.041, 1.823, 1.079, C.pane, M.pane)
    return
  }
  if (k) {
    cabinet(B, k)
    partition(B, k)
    back(B, k)
  }
}
