import { housePlan } from './census.js'
import { balcony, stair, wash } from './plan.js'
import {
  M,
  L,
  PI,
  either,
  pivot,
  bevel,
  pipe,
  pathOf,
  blade,
  bead,
  jewel,
  hash,
  tint,
  front,
  horizontal,
  soft,
  disc,
  sin,
  cos,
  turned,
  abs,
  max,
  min,
  brass,
  chalk,
  iron,
  ivory,
  jet,
  steel,
  ink,
  slate,
  gold,
  bronze,
  walnut,
  ash,
  oak,
  cream,
  white,
  cloud,
  ebony,
  teal,
  chestnut,
} from './craft.js'

const { mezzanine: m, height: h, width: w, depth: d, windowWidth: glass, sill, windowTop: head } = housePlan
const { edge, end } = balcony
const { left, right, foot, landing, step, rises, tread } = stair

function framing(B) {
  // The picture window is actually cut through the masonry, including
  // the sun pass. A shallow inset channel holds the curtain to the head.
  const a = glass * 0.5,
    H = head - sill
  for (let s of either) {
    B.box(s * (a + w * 0.5) * 0.5, h * 0.5, -0.087, w * 0.5 - a, h, 0.173, chalk, L.plaster)
    B.box(s * (a + 0.019), (sill + head) * 0.5, -0.152, 0.202, H + 0.164, 0.183, slate, L.iron)
    B.box(s * (a + 0.024), (sill + head) * 0.5, -0.234, 0.128, H + 0.11, 0.046, brass, M.brass)
  }
  B.box(0, (head + h) * 0.5, -0.075, glass, h - head, 0.151, chalk, L.plaster)
  B.box(0, sill * 0.5, -0.09, glass, sill, 0.18, ink, L.iron)
  for (let j = 0; j <= 6; j++) {
    const x = ((j - 3) * glass) / 6
    const b = j === 0 || j === 6 ? 0.165 : 0.092
    B.box(x, (head + sill) * 0.5, -0.036, b, H, 0.184, ink, L.iron)
    B.box(x, (head + sill) * 0.5, -0.127, b * 0.767, H, 0.039, slate, L.iron)
    B.box(x, (head + sill) * 0.5, -0.151, 0.013, H, 0.009, bronze, M.brass)
    for (let side of either) {
      B.box(x + side * (b * 0.5 + 0.006), (head + sill) * 0.5, -0.059, 0.016, H, 0.046, jet, M.rubber)
    }
    for (let y of [0.491, 3.12, 3.721, 6.34]) {
      B.box(x, y, -0.148, b * 0.717, 0.187, 0.027, ink, L.iron)
      for (let f of either) jewel(B, x, y + f * 0.064, -0.162, 0.009, 0.009, brass, M.brass, 6, 3)
    }
  }
  for (let j = 0; j <= 2; j++) {
    const y = sill + H * j * 0.5
    B.box(0, y, -0.056, glass, 0.087, 0.138, slate, L.iron)
    B.box(0, y, -0.136, glass, 0.054, 0.032, ink, L.iron)
    B.box(0, y + 0.017, -0.15, glass, 0.011, 0.009, brass, M.brass)
    for (let side of either) B.box(0, y + side * 0.049, -0.057, glass, 0.022, 0.034, jet, M.rubber)
  }
  B.box(0, sill + 0.017, -0.167, w, 0.068, 0.314, walnut, L.oak)
  B.box(0, sill + 0.036, -0.324, w, 0.017, 0.013, gold, M.brass)
  B.box(0, 0.114, -0.195, w, 0.213, 0.195, teal, L.rib)
  for (let i = -3; i <= 3; i++) {
    B.box(i * 1.659, 0.112, -0.298, 1.55, 0.133, 0.025, iron, L.rib)
    for (let j = 0; j < 4; j++)
      B.box(i * 1.659, 0.077 + j * 0.022, -0.316, 1.54, 0.011, 0.014, bronze, M.brass)
  }
  B.box(0, h - 0.112, -0.377, w, 0.186, 0.506, jet, L.iron)
  for (let z of [-0.29, -0.421, -0.532]) B.box(0, h - 0.212, z, w, 0.033, 0.041, brass, M.brass)
  B.box(0, h - 0.204, -0.623, w, 0.392, 0.088, teal, L.panel)
  B.box(0, h - 0.351, -0.665, w, 0.055, 0.042, brass, M.brass)
}
function column(B, x, z, base, H, c = iron) {
  const mid = H * 0.5 + base
  B.box(x, mid, z, 0.227, H, 0.178, c, L.iron)
  for (let a of either) {
    B.box(x, mid, z + a * 0.126, 0.327, H, 0.092, c, L.iron)
    B.box(x, mid, z + a * 0.177, 0.273, H, 0.02, tint(c, 0.9), L.iron)
    B.box(x + a * 0.104, mid, z, 0.061, H, 0.321, c, L.iron)
  }
  for (let y of [base + 0.196, base + H - 0.211]) {
    B.box(x, y, z, 0.36, 0.343, 0.401, slate, L.iron)
    B.box(x, y - 0.144, z, 0.388, 0.036, 0.43, bronze, M.brass)
    B.box(x, y + 0.144, z, 0.388, 0.036, 0.43, bronze, M.brass)
    for (let s of either) {
      for (let f of either) {
        jewel(B, x + s * 0.186, y + f * 0.086, z - 0.118, 0.018, 0.018, brass, M.brass, 6, 3)
        jewel(B, x + s * 0.186, y + f * 0.086, z + 0.118, 0.018, 0.018, brass, M.brass, 6, 3)
      }
    }
  }
}

function ceilings(B) {
  horizontal(B, 0, h, -0.5 * d, w, d, 0xc9ae83, L.oakStripe, false)
  // Five curved knees on riveted portal frames, with return plates.
  for (let k = 0; k < 6; k++) {
    const z = -0.867 - 2.014 * k
    B.box(0, h - 0.131, z, w, 0.252, 0.079, iron, L.iron)
    B.box(0, h - 0.052, z, w, 0.083, 0.244, slate, L.iron)
    B.box(0, h - 0.256, z, w, 0.039, 0.228, iron, L.iron)
    B.box(0, h - 0.282, z, w, 0.016, 0.108, bronze, M.brass)
    for (let s of either) {
      const x = 0.5 * w * s
      // A pair of swept timber brackets.
      for (let f of either) {
        const y = h - 0.292,
          t = z + f * 0.075
        let prev = [x - s * 0.958, y, t]
        for (let j = 1; j <= 11; j++) {
          let a = (PI * 0.5 * j) / 11
          let end = [x - s * (0.958 - 0.8 * sin(a)), y - 0.81 * (1 - cos(a)), t]
          blade(B, prev, end, 0.069, 0.127, walnut, L.oak)
          prev = end
        }
      }
      B.box(x - s * 0.09, h - 0.723, z, 0.171, 1.232, 0.294, iron, L.iron)
      B.box(x - s * 0.116, h - 1.185, z, 0.232, 0.267, 0.337, brass, M.brass)
      for (let a of either)
        jewel(B, x - s * 0.234, h - 1.174, z + a * 0.116, 0.018, 0.018, iron, L.iron, 7, 3)
    }
  }
  // Warm white bounce from the gallery cornice and bed pelmet.
  B.box(-0.397, h - 0.218, -11.219, 10.687, 0.339, 0.347, walnut, L.grain)
  B.box(-0.397, h - 0.379, -11.086, 10.448, 0.057, 0.043, cream, L.cove)
  // Spun stainless supply duct. Seams and split retaining straps.
  const y = h - 0.577,
    x = 4.459
  bead(B, [x, y, -11.374], [x, y, -0.881], 0.208, 0x9a9a8e, L.brushed, 24)
  for (let j = 0; j < 12; j++) {
    let z = -1.019 - 0.919 * j
    bead(B, [x, y, z - 0.013], [x, y, z + 0.013], 0.218, steel, L.nickel, 22)
    if (j % 2) {
      B.box(x, y + 0.191, z, 0.486, 0.102, 0.086, iron, L.iron)
      for (let f of either) {
        B.tube(x + f * 0.204, y + 0.175, z, 0.012, 0.402, steel, M.steel, 7)
        B.tube(x + f * 0.204, y + 0.235, z, 0.029, 0.026, bronze, M.brass, 6)
      }
    } else {
      B.box(x - 0.195, y, z, 0.056, 0.137, 0.427, ink, L.rib)
      for (let k = -2; k <= 2; k++) B.box(x - 0.227, y + k * 0.027, z, 0.014, 0.014, 0.421, steel, M.steel)
    }
  }
  for (let [v, r] of [
    [3.889, 0.031],
    [3.737, 0.043],
    [-5.412, 0.039],
  ]) {
    bead(B, [v, h - 0.389, -11.37], [v, h - 0.389, -0.286], r, 0xb0693e, L.copper, 10)
    for (let j = 0; j < 6; j++) {
      const z = -0.867 - 2.014 * j
      bead(B, [v, h - 0.389, z - 0.031], [v, h - 0.389, z + 0.031], r + 0.011, brass, M.brass)
      B.box(v, h - 0.313, z, 0.027, 0.148, 0.045, steel, M.steel)
    }
  }
}

function floorplate(B) {
  horizontal(B, 0, 0, -0.5 * d, w, d, 0xa37149, L.parquet)
  const board = (x0, x1, z0, z1) => {
    const X = (x1 + x0) * 0.5,
      Z = (z1 + z0) * 0.5,
      W = x1 - x0,
      D = z1 - z0
    horizontal(B, X, m, Z, W, D, 0xb37a50, L.plank)
    horizontal(B, X, m - 0.245, Z, W, D, ivory, L.plaster, false)
    front(B, X, m - 0.121, Z + D * 0.5, W, 0.242, iron, L.iron)
    pivot(B, x1, 0, Z, PI * 0.5, () => front(B, 0, m - 0.121, 0, D, 0.242, iron, L.iron))
  }
  board(-w * 0.5, end, -d, edge)
  board(end, w * 0.5, -d, landing)
  const left = -w * 0.5,
    right = end
  const width = right - left,
    mid = (right + left) * 0.5
  B.box(mid, m - 0.174, edge, width, 0.348, 0.118, iron, L.iron)
  for (let a of [m - 0.03, m - 0.326]) B.box(mid, a, edge + 0.034, width, 0.036, 0.164, walnut, L.grain)
  for (let y of [m - 0.096, m - 0.289]) {
    B.box(mid, y, edge + 0.069, width, 0.016, 0.019, bronze, M.brass)
    for (let i = 0; i <= 19; i++)
      jewel(B, left + (width * i) / 20 + 0.19, y, edge + 0.082, 0.012, 0.012, brass, M.brass, 7, 3)
  }
  for (let i = -2; i <= 2; i++) {
    const x = mid + i * 1.934
    B.box(x, m - 0.291, -8.826, 0.058, 0.089, 5.107, iron, L.iron)
    B.box(x, m - 0.341, -8.826, 0.184, 0.028, 5.107, walnut, L.oak)
  }
  column(B, -5.629, edge, 0.002, m - 0.257)
  column(B, 3.793, edge, 0.002, m - 0.257)
  // Concealed light reveals along the gallery lip.
  for (let f of either) {
    B.box(mid, m - 0.248, edge - 0.201, width, 0.041, 0.057, cream, L.cove)
    B.box(f * 5.733, m + 0.101, -9.573, 0.085, 0.214, 3.62, walnut, L.grain)
  }
}

function railing(B, x, y, z, yaw, span, n, h = 0.994, vertical = 0) {
  pivot(B, x, y, z, yaw, () => {
    const Y = (u) => (vertical * u) / span
    for (let i = 0; i <= n; i++) {
      const u = (i * span) / n
      const v = Y(u)
      B.box(u, h * 0.5 + v, 0, 0.044, h + 0.051, 0.071, iron, L.iron)
      B.box(u, 0.066 + v, 0, 0.076, 0.124, 0.105, bronze, M.brass)
      B.box(u, h - 0.078 + v, 0, 0.062, 0.114, 0.089, brass, M.brass)
      if (i < n) {
        for (let j = 1; j <= 6; j++) {
          const a = u + (j * span) / (n * 7)
          const y = Y(a)
          B.tube(a, y + 0.117, 0, 0.009, h - 0.204, j === 4 ? brass : iron, j === 4 ? M.brass : L.iron, 6)
        }
      }
    }
    for (let [v, width, c, m] of [
      [0.123, 0.028, slate, L.iron],
      [h - 0.108, 0.026, bronze, M.brass],
      [h - 0.041, 0.037, iron, L.iron],
      [h, 0.057, walnut, L.grain],
    ])
      blade(B, [0, v, 0], [span, v + vertical, 0], v === h ? 0.089 : 0.044, width, c, m)
    bead(B, [0, h + 0.028, 0], [span, h + 0.028 + vertical, 0], 0.026, walnut, L.grain, 11)
  })
}
function staircase(B) {
  const mid = (left + right) * 0.5,
    sw = right - left
  for (let i = 0; i < rises - 1; i++) {
    const z = foot - tread * (i + 0.5),
      y = step * (i + 1)
    B.box(mid, y - step * 0.5, z, sw, step, tread, iron, L.panel)
    B.box(mid, y - 0.023, z + 0.007, sw + 0.012, 0.045, tread + 0.027, oak, L.oak)
    B.box(mid, y - 0.024, z + 0.5 * tread + 0.024, sw + 0.016, 0.022, 0.011, bronze, M.brass)
    for (let j of [0, 1])
      B.box(mid, y + 0.0003, z + 0.116 - 0.023 * j, sw - 0.176, 0.0018, 0.008, ebony, L.grain)
    if (i % 2 === 0) {
      B.box(mid, y - 0.086, z + 0.5 * tread + 0.005, 0.457, 0.024, 0.011, jet, L.iron)
      front(B, mid, y - 0.084, z + 0.5 * tread + 0.011, 0.32, 0.009, cream, L.led)
    }
  }
  B.box(mid, m - 0.104, landing, sw, 0.19, 0.033, iron, L.iron)
  B.box(mid, m - 0.021, landing, sw, 0.04, 0.066, oak, L.oak)
  const rise = step * (rises - 1)
  const run = foot - landing
  pivot(B, left, 0, foot, PI * 0.5, () => {
    for (let side of [0, sw]) {
      blade(B, [0.084, 0.02, side], [run + 0.031, m - 0.109, side], 0.139, 0.214, iron, L.iron)
      blade(B, [0.112, 0.057, side], [run + 0.026, m - 0.054, side], 0.151, 0.018, brass, M.brass)
    }
    B.quad(
      [0.226, 0, 0],
      [run, 0.001, 0],
      [run, m - 0.139, 0],
      [0.226, 0.009, 0],
      walnut,
      L.grain,
      run,
      rise,
    )
    B.box(run * 0.5 + 0.121, 0.053, 0.005, run - 0.27, 0.106, 0.116, ebony, L.grain)
  })
  railing(B, left + 0.061, step, foot - 0.041, PI * 0.5, run - 0.041, 5, 0.98, rise)
  railing(B, -w * 0.5 + 0.111, m, edge - 0.087, 0, end + w * 0.5 - 0.17, 8)
  railing(B, end - 0.059, m, edge - 0.087, PI * 0.5, edge - 0.087 - landing, 1)
  railing(B, end - 0.059, m, landing, 0, left - end + 0.12, 1)
  const X = right - 0.016
  bead(B, [X, 1.101, foot - 0.069], [X, m + 0.924, landing - 0.016], 0.033, walnut, L.grain, 11)
  for (let j = 0; j <= 5; j++) {
    const z = foot - 0.066 - 0.2 * (run - 0.05) * j,
      y = 1.101 + 0.2 * (m - 0.177) * j
    bead(B, [X, y, z], [X + 0.136, y - 0.04, z], 0.016, brass, M.brass)
  }
  // Closed return at the landing, with a shaded recess below.
  B.box(4.827, 1.518, landing - 0.038, 1.716, 3.032, 0.089, 0x54372a, L.grain)
  for (let i = 0; i < 15; i++) {
    const x = 4.09 + 0.111 * i
    B.box(x, 1.486, landing - 0.103, 0.043, 2.934, 0.064, walnut, L.grain)
  }
}

function elevations(B) {
  for (let s of either) {
    pivot(B, s * w * 0.5, 0, -d * 0.5, -s * PI * 0.5, () => {
      const y = m - 0.095
      front(B, 0, h * 0.5, 0, d, h, s === -1 ? 0xa96247 : 0xbdb5a5, s === -1 ? L.brick : L.aggregate)
      B.box(0, 0.087, 0.031, d, 0.174, 0.062, walnut, L.oak)
      B.box(0, 0.168, 0.064, d, 0.029, 0.02, brass, M.brass)
      B.box(0, h - 0.093, 0.056, d, 0.186, 0.114, chestnut, L.grain)
      for (let j of [-5.146, 5.131]) {
        B.box(j, h * 0.5, 0.029, 0.14, h, 0.062, iron, L.iron)
        B.box(j, h * 0.5, 0.09, 0.03, h, 0.084, brass, M.brass)
      }
      if (s === -1) {
        B.box(4.283, 1.42, 0.036, 2.812, 2.84, 0.072, 0xd2c8ae, L.tile)
        B.box(3.138, m + 1.73, 0.019, 5.118, 3.46, 0.039, ivory, L.plaster)
      } else {
        B.box(-3.648, 1.396, 0.043, 4.011, 2.786, 0.086, teal, L.panel)
        for (let j = 0; j <= 37; j++) {
          B.box(-5.516 + j * 0.103, 1.368, 0.104, 0.057, 2.716, 0.048, walnut, L.oak)
        }
      }
    })
  }
  for (let s of either) {
    const e = 0.916
    front(B, s * (w * 0.5 + e) * 0.5, m * 0.5, -d, w * 0.5 - e, m, ivory, L.plaster)
    B.box(s * 1.211, 1.468, -d + 0.078, 0.284, 2.936, 0.155, teal, L.panel)
    B.box(s * 1.211, 1.468, -d + 0.161, 0.179, 2.936, 0.029, walnut, L.grain)
    B.box(s * 1.119, 1.468, -d + 0.18, 0.018, 2.936, 0.023, brass, M.brass)
    B.box(s * 3.509, 0.069, -d + 0.036, 4.587, 0.138, 0.072, walnut, L.grain)
  }
  front(B, 0, (m + 2.436) * 0.5, -d, 1.838, m - 2.436, slate, L.iron)
  front(B, 0, (m + h) * 0.5, -d, w, h - m, 0xc8bba4, L.plaster)
  B.box(0, m + 0.075, -d + 0.036, w, 0.15, 0.069, ebony, L.grain)
  // Back wall of the entrance vestibule for the radiosity solution.
  front(B, 0, 1.224, -d - 0.183, 1.951, 2.516, 0x574839, L.door)
}
export function shell(B) {
  elevations(B)
  floorplate(B)
  framing(B)
  ceilings(B)
  staircase(B)
}
