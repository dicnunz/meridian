import {
  M,
  L,
  PI,
  tau,
  either,
  bevel,
  pivot,
  bead,
  soft,
  turned,
  disc,
  circle,
  pipe,
  patch,
  pathOf,
  oval,
  jewel,
  front,
  horizontal,
  tint,
  pull,
  panel,
  lip,
  turnedLeg,
  roundPath,
  sin,
  cos,
  abs,
  min,
  max,
  sqrt,
  hash,
  ink,
  steel,
  iron,
  brass,
  gold,
  jet,
  walnut,
  oak,
  chestnut,
  white,
  slate,
  ivory,
  bronze,
  copper,
  ebony,
  cloud,
  teal,
  sage,
  ash,
  cream,
  rose,
  clay,
  jade,
} from './craft.js'
import { stamp, occlusion } from './collect.js'
import { hiFi } from './study.js'
import { tea, dresser, bed } from './plan.js'
import { housePlan } from './census.js'
import { page, print } from '../stores/press.js'

const wall = housePlan.mezzanine
export const leather = { x: 3.038, y: 0.814, z: -10.813 }
export const cameraOnDesk = { x: 3.814, y: 0.806, z: -10.865 }
export const LP = { x: 5.404, y: 0.977, z: -9.62 }
export const volumes = { x: tea.x + 0.31, y: 0.446, z: tea.z - 0.056 }

function eyewear(B, x, y, z, a) {
  pivot(B, x, y, z, a, () => {
    for (let s of either) {
      const dx = s * 0.037
      const ring = pathOf(20, (k) => [
        dx + 0.029 * cos(tau * k),
        0.014 + 0.002 * sin(tau * k),
        0.024 * sin(tau * k),
      ])
      pipe(B, ring, 0.00197, 0x533120, L.lacquer, 5)
      pipe(
        B,
        [
          [dx + s * 0.028, 0.01, 0],
          [dx + s * 0.032, 0.018, 0],
          [-s * 0.031, 0.03, 0.007],
          [-s * 0.051, 0.027, 0.017],
          [-s * 0.063, 0.029, 0.016],
        ],
        0.0019,
        brass,
        M.brass,
        6,
      )
      B.box(dx + s * 0.029, 0.015, 0.003, 0.011, 0.015, 0.007, brass, M.brass)
      B.box(s * 0.007, 0.018, 0.008, 0.005, 0.003, 0.011, brass, M.brass)
    }
    bead(B, [-0.01, 0.013, 0.002], [0.01, 0.013, 0.002], 0.0024, brass, M.brass)
    occlusion(B, 0, 0, 0, 0.065, 0.03, 0, 0.224)
  })
}
function writing(B) {
  const { x, y, z } = leather
  pivot(B, x, y, z, 0, () => {
    // Letter on a desk pad. A folded sheet, envelope and two pen nibs.
    pivot(B, -0.02, 0.0, 0.008, 0.117, () => {
      for (let j = 0; j < 4; j++) {
        B.box(
          0.004 * j,
          j * 0.0016,
          0.0017 * j,
          0.304,
          0.00155,
          0.391,
          tint(ivory, 0.968 + j * 0.02),
          L.paper,
        )
      }
      B.box(-0.033, 0.008, -0.164, 0.171, 0.004, 0.007, 0x515e57, L.paper)
      for (let j = 0; j < 27; j++) {
        let length = 0.183 + 0.071 * hash(j, 77)
        if (j % 6 === 5) continue
        if (j % 6 === 4) length *= 0.578
        if (j > 22) length *= 0.416
        let left = j < 23 ? -0.121 : -0.116
        for (let i = 0; i < 6; i++) {
          let gap = ((0.07 + 0.201 * hash(i + 33, j)) * length) / 6
          const a = length / 6 - gap
          B.box(
            left + a * 0.5 + 0.002,
            0.008,
            -0.131 + j * 0.01,
            a,
            0.0017,
            0.0016,
            tint(0x726453, 0.863 + 0.28 * hash(j, i + 346)),
            L.paper,
          )
          left += a + gap
        }
      }
      bead(B, [0.096, 0.016, 0.159], [0.146, 0.016, 0.011], 0.006, ebony, L.lacquer, 10)
      bead(B, [0.116, 0.016, 0.099], [0.119, 0.016, 0.088], 0.0063, brass, M.brass, 9)
      bead(B, [0.09, 0.016, 0.176], [0.096, 0.016, 0.159], 0.003, gold, M.brass)
      occlusion(B, 0, 0, 0, 0.155, 0.193)
    })
    pivot(B, 0.319, 0.003, -0.097, -0.135, () => {
      soft(B, 0, 0, 0, 0.181, 0.021, 0.241, 0.006, 0x61442c, L.leather)
      page(B, 0, 0.013, 0, 0.179, 0.238, 3, 1, 1)
      B.box(0, 0.015, -0.026, 0.189, 0.004, 0.011, teal, L.plaid)
      eyewear(B, 0.012, 0.016, -0.058, 0.192)
    })
    B.tube(-0.316, 0, -0.16, 0.041, 0.017, bronze, M.brass, 23)
    B.tube(-0.316, 0.014, -0.16, 0.038, 0.107, brass, L.knurl, 22)
    B.tube(-0.316, 0.121, -0.16, 0.031, 0.007, ink, L.rib, 22)
    for (let j = 0; j < 6; j++) {
      const a = j * 1.047
      const c = [walnut, gold, teal, 0x852523, slate, steel][j]
      const l = 0.037 + 0.029 * hash(j, 26),
        y = 0.21 + 0.067 * hash(j, 6)
      bead(
        B,
        [-0.316 + 0.016 * cos(a), 0.121, -0.16 + 0.016 * sin(a)],
        [-0.316 + l * cos(a), y, -0.16 + l * sin(a)],
        0.005,
        c,
        L.enamel,
        7,
      )
      jewel(B, -0.316 + l * cos(a), y, -0.16 + l * sin(a), 0.005, 0.006, cream, L.glaze, 6, 3)
    }
    stamp(B, 'film', -0.485, -0.0085, 0.038, 0.68, 0.791, 2)
    stamp(B, 'film', -0.58, -0.0085, 0.093, 0.244, 0.891, 3)
    stamp(B, 'telephoto', 0.519, -0.0085, 0.089, 0.519, 0.891, 10)
    stamp(B, 'rangefinder', 0.778, -0.0085, -0.036, -0.491, 1.22, 3)
    stamp(B, 'contactPrint', 0.668, -0.0085, -0.293, -0.176, 0.723, 10)
    stamp(B, 'slideCase', 0.947, -0.0085, -0.33, -0.081, 0.937, 4)
  })
}
function records(B) {
  pivot(B, hiFi.x, 0, hiFi.z, -PI * 0.5, () => {
    // Gilded rack of LPs above the turntable.
    B.box(0, 1.491, 0.069, 1.476, 0.049, 0.169, walnut, L.oak)
    B.box(0, 1.514, 0.148, 1.478, 0.047, 0.018, brass, M.brass)
    for (let u of [-0.314, 0.112]) {
      B.box(u, 1.719, 0.076, 0.394, 0.406, 0.022, ivory, L.paper)
      front(B, u, 1.722, 0.089, 0.394, 0.394, u < 0 ? 0 : 1 << 16, L.album, 1 / 0.394, 1 / 0.394)
    }
    for (let n = 0; n < 14; n++) {
      const h = 0.352 + 0.041 * hash(n, 51),
        x = 0.381 + n * 0.02
      B.box(
        x,
        1.519 + 0.5 * h,
        0.089,
        0.019,
        h,
        0.086,
        [ivory, teal, bronze, slate, chestnut][n % 5],
        L.linen,
      )
      for (let z of [1.563, 1.701, 1.806])
        B.box(x, z, 0.134, 0.013, 0.006, 0.004, n % 2 ? cream : walnut, L.paper)
    }
    for (let k of either) {
      B.box(0.676 * k, 1.443, 0.084, 0.021, 0.114, 0.11, bronze, M.brass)
      B.box(0.676 * k, 1.373, 0.019, 0.049, 0.217, 0.031, bronze, M.brass)
    }
    // Mail, paper sleeve and a second disc, half out of the jacket.
    pivot(B, -0.644, 0.848, 0.352, 0.083, () => {
      B.box(-0.042, 0.003, 0, 0.339, 0.008, 0.331, ivory, L.paper)
      B.tube(0.004, 0.01, 0.006, 0.151, 0.004, jet, L.disc, 24)
      B.tube(0.004, 0.014, 0.006, 0.042, 0.002, rose, L.glaze, 16)
      B.box(-0.091, 0.017, 0, 0.291, 0.006, 0.336, ink, L.paper)
      B.quad(
        [-0.231, 0.021, 0.167],
        [0.053, 0.021, 0.167],
        [0.053, 0.021, -0.167],
        [-0.231, 0.021, -0.167],
        1 << 16,
        L.album,
      )
      occlusion(B, -0.041, 0, 0, 0.184, 0.171)
    })
    stamp(B, 'lantern', 0.656, 0.843, 0.31, 0.091, 0.876, 4)
  })
}
function table(B) {
  const { x, z } = tea
  pivot(B, x, 0.446, z, 0, () => {
    stamp(B, 'newspaper', 0.379, 0, 0.019, 0.214, 0.971, 3)
    stamp(B, 'flatBook', 0.271, 0.03, 0.074, 0.077, 0.943, 9)
    eyewear(B, 0.294, 0.078, 0.065, -0.332)
    stamp(B, 'cup', -0.414, 0, -0.132, -0.477, 0.898, 10)
    // Small yellow vase and a stem of early spring poppies.
    stamp(B, 'poppies', -0.083, 0, 0.16, 0.049, 0.671, 8)
    occlusion(B, -0.083, 0, 0.16, 0.061, 0.057, 0, 0.542)
    stamp(B, 'roll', -0.473, 0.024, 0.121, 0.192, 0.838, 5)
    turned(
      B,
      -0.473,
      0,
      0.121,
      [
        [0.066, 0.001],
        [0.076, 0.013],
        [0.127, 0.023],
        [0.136, 0.032],
        [0.126, 0.035],
        [0.074, 0.022],
        [0.001, 0.017],
      ],
      (n, k) => (k === 3 ? gold : ivory),
      (n, k) => (k === 3 ? M.brass : L.glaze),
      22,
    )
    occlusion(B, -0.473, 0, 0.121, 0.119, 0.119)
  })
  pivot(B, -3.018, 0.698, -4.592, 0.017, () => {
    stamp(B, 'flatBook', 0.089, 0, 0.04, -0.261, 0.986, 6)
    stamp(B, 'flatBook', 0.061, 0.0498, 0.064, 0.036, 0.948, 1)
    stamp(B, 'blackCup', -0.127, 0, -0.132, 0.236, 0.862, 1)
    // Loose paper bookmark tucked inside the book.
    B.box(0.081, 0.074, 0.147, 0.041, 0.003, 0.209, 0xb38138, L.damask)
  })
}
function bathroom(B) {
  const y = wall + 0.906
  pivot(B, 1.932, y, -11.008, 0, () => {
    for (let i = 0; i < 3; i++) {
      let x = 0.316 + 0.117 * i,
        r = 0.039 + 0.008 * hash(44, i),
        h = 0.147 + 0.073 * hash(31, i)
      let c = [0x416d63, 0xbf8351, ivory][i]
      turned(
        B,
        x,
        0,
        -0.132,
        [
          [r * 0.861, 0.001],
          [r, 0.008],
          [r, h * 0.813],
          [r * 0.834, h * 0.926],
          [r * 0.416, h * 0.97],
          [r * 0.28, h],
        ],
        c,
        L.glaze,
        14,
      )
      B.tube(x, h, -0.132, 0.021, 0.034, brass, L.knurl, 12)
      B.box(x, h + 0.04, -0.119, 0.014, 0.011, 0.051, steel, L.nickel)
      B.box(x, h * 0.537, -0.13 + r, r * 1.331, 0.067, 0.004, ivory, L.paper)
      B.box(x, h * 0.564, -0.127 + r, r * 0.876, 0.008, 0.002, bronze, L.paper)
      for (let j = 0; j < 3; j++)
        B.box(x, h * 0.484 - j * 0.005, -0.128 + r, r * 1.041, 0.002, 0.003, teal, L.paper)
      occlusion(B, x, 0, -0.132, r, r)
    }
    soft(B, 0.457, 0.017, 0.097, 0.226, 0.034, 0.136, 0.013, 0x537d79, L.glaze)
    soft(B, 0.446, 0.047, 0.094, 0.139, 0.047, 0.076, 0.02, ivory, L.glaze)
    occlusion(B, 0.457, 0, 0.097, 0.114, 0.075)
    B.tube(-0.533, 0, -0.129, 0.069, 0.141, cloud, L.glaze, 15, 0.078)
    B.tube(-0.533, 0.141, -0.129, 0.071, 0.003, 0x806c57, L.glaze, 14)
    for (let s of either) {
      B.beam(
        [-0.533, 0.137, -0.121],
        [-0.533 + 0.051 * s, 0.292, -0.134],
        0.012,
        s === 1 ? jade : copper,
        L.glaze,
      )
      soft(B, -0.533 + 0.051 * s, 0.292, -0.121, 0.013, 0.047, 0.014, 0.005, ivory, L.glaze)
    }
  })
  // Cedar bridge, a small book and a candle at the far end of the bath.
  pivot(B, 3.174, wall + 0.702, -10.367, 0, () => {
    for (let k = -2; k <= 2; k++) B.box(0, 0, 0.05 * k, 0.918, 0.023, 0.042, oak, L.grain)
    for (let s of either) B.box(0.367 * s, -0.009, 0, 0.036, 0.024, 0.274, chestnut, L.grain)
    stamp(B, 'flatBook', -0.142, 0.0115, -0.017, 0.056, 0.728, 5)
    B.tube(0.249, 0.012, 0.034, 0.052, 0.098, 0xeece8b, L.glaze, 19)
    B.tube(0.249, 0.112, 0.034, 0.048, 0.004, white, L.linen, 19)
    B.tube(0.249, 0.116, 0.034, 0.003, 0.012, ink, M.rubber, 7)
  })
}
function bedtime(B) {
  for (let side of either) {
    const z = -10.889
    pivot(B, bed.x + 1.549 * side, wall + 0.662, z, 0, () => {
      if (side < 0) {
        stamp(B, 'alarm', -0.206, 0, -0.143, 0.274, 0.879, 2)
        stamp(B, 'film', -0.192, 0, 0.154, -0.262, 0.726, 7)
      } else {
        stamp(B, 'flatBook', 0.191, 0, -0.053, 0.113, 0.79, 2)
        stamp(B, 'flatBook', 0.17, 0.04, -0.036, -0.177, 0.823, 0)
        B.tube(0.226, 0.0, 0.184, 0.038, 0.122, 0xbfc6b4, L.glaze, 15, 0.044)
        occlusion(B, 0.226, 0, 0.184, 0.043, 0.043)
      }
    })
  }
  stamp(B, 'straw', 4.306, wall + 0.602, -10.947, 1.204, 1, 4)
  stamp(B, 'bundle', 4.821, wall + 0.602, -10.954, -0.017, 1.124, 1)
  stamp(B, 'checkShirt', 4.796, wall + 0.714, -10.949, 0.044, 0.978, 7)
}
export function dressing(B) {
  table(B)
  writing(B)
  records(B)
  bathroom(B)
  bedtime(B)
  const z = dresser.z,
    y = dresser.y + 3 * dresser.rise + 0.112
  stamp(B, 'mantel', -5.469, y, z - 0.017, 1.571, 1.294, 3)
  stamp(B, 'landscape', -5.533, y, z + 0.769, 1.313, 1.104, 0)
  stamp(B, 'bay', -5.529, y, z - 1.297, 1.724, 1.21, 1)
  stamp(B, 'lantern', -5.547, y, z + 0.318, 1.679, 0.708, 3)
}
