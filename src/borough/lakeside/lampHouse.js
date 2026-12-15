import { C, M, arc, disc, circle, plate, jewel, spline } from '../../bell/iron.js'
import { patch, pivot, pipe, bevel, turned } from '../../craft.js'
import { L } from './varnish.js'
import { bezel, casing, brass, bottle, iron, both, nut, plateWhite, dresden } from './fittings.js'
import { fillets, sideMat, lightMat, timber, gilt, edge, rubber, chalk } from './coachwork.js'
import {
  flank,
  leading,
  endWall,
  endPane,
  part,
  glassRail,
  headRail,
  railFloor,
  insulator,
} from './carriage.js'
const { PI, cos, sin, hypot } = Math
const rx = flank - endPane,
  rz = endWall - leading
const top = 2.785,
  base = 1.628
const fine = { coarse: true }
const roofTint = 0x615e54
const ash = 0x302a23
// Quarter-elliptic returns soften the end of the car without reducing
// the standing room inside the vestibule. Glazing shares this profile.
export function returnPoint(s, t, rise = 0, zInset = 0) {
  const a = t * PI * 0.5
  const u = sin(a),
    v = cos(a)
  return [s * (endPane + (rx + rise) * u), leading + (rz + rise) * v - zInset]
}
function quadrant(B, n, s, y, h, d, col, mat, t0 = 0, t1 = 1, inward = false) {
  patch(
    B,
    n,
    1,
    (u, v) => {
      const t = t0 + (t1 - t0) * u
      const [x, z] = returnPoint(s, t, d)
      const r = inward ? -1 : 1
      return [
        [x, y + v * h, z],
        [s * sin(t * PI * 0.5) * r * rz, 0, cos(t * PI * 0.5) * r * rx],
        u * 1.139 * (t1 - t0),
        h * v,
      ]
    },
    col,
    mat,
  )
}
function ring(B, n, s, y, d, r, col, mat, face = 1) {
  patch(
    B,
    n,
    1,
    (u, v) => {
      const [x, z] = returnPoint(s, u, d + v * r)
      return [[x, y, z], [0, face, 0], u * 1.131, v * r]
    },
    col,
    mat,
  )
}
function corner(B, k, s, glass) {
  const n = k === 3 ? 17 : k === 2 ? 10 : k ? 6 : 3
  if (glass) {
    quadrant(B, n, s, base, top - base, -0.069, C.sky, M.pane)
    return
  }
  quadrant(B, n, s, 0.564, 1.024, 0, plateWhite, sideMat)
  quadrant(B, n, s, 1.547, 0.099, 0.007, chalk, lightMat)
  quadrant(B, n, s, top - 0.019, 0.346, 0.009, chalk, lightMat)
  if (!k) {
    quadrant(B, n, s, base, top - base, -0.031, 0x57655f, L.opaque)
    quadrant(B, n, s, 0.694, 0.046, 0.016, gilt, M.brass)
    return
  }
  const depth = top - base
  quadrant(B, n, s, railFloor, base - railFloor, -0.125, timber, M.wood, 0, 1, true)
  quadrant(B, n, s, top - 0.012, 0.279, -0.129, timber, M.wood, 0, 1, true)
  quadrant(B, n, s, 0.536, 0.047, 0.017, bottle, M.iron)
  quadrant(B, n, s, 0.707, 0.051, 0.014, gilt, M.brass)
  quadrant(B, n, s, 1.499, 0.051, 0.021, gilt, M.brass)
  quadrant(B, n, s, 3.047, 0.074, 0.039, bottle, M.iron)
  ring(B, n, s, base + 0.016, -0.167, 0.194, C.oak, M.wood)
  ring(B, n, s, top, -0.147, 0.169, edge, M.wood, -1)
  if (k >= 2) {
    ring(B, n, s, 0.547, -0.264, 0.275, rubber, M.iron, -1)
    for (let [y, h, d, c, m] of [
      [0.603, 0.018, 0.019, C.copper, M.copper],
      [0.782, 0.009, 0.003, gilt, M.brass],
      [1.396, 0.011, 0.003, gilt, M.brass],
      [1.437, 0.019, 0.003, gilt, M.brass],
      [1.632, 0.026, 0.034, brass, M.brass],
      [1.657, 0.028, -0.063, rubber, M.rubber],
      [1.589, 0.068, -0.154, edge, M.wood],
      [1.635, 0.029, -0.173, brass, M.brass],
      [top - 0.054, 0.037, -0.038, edge, M.wood],
      [top - 0.071, 0.018, -0.054, brass, M.brass],
      [top - 0.058, 0.031, -0.081, edge, M.wood],
      [top - 0.062, 0.017, -0.094, brass, M.brass],
      [2.903, 0.021, -0.147, gilt, M.brass],
      [2.992, 0.019, 0.031, bottle, M.iron],
      [3.067, 0.021, 0.046, brass, M.brass],
    ])
      quadrant(B, n, s, y, h, d, c, m)
    for (let u of [0.044, 0.957]) {
      let [x, z] = returnPoint(s, u, -0.041)
      const a = Math.atan2(s * sin(u * PI * 0.5) * rz, cos(u * PI * 0.5) * rx)
      pivot(B, x, 0, z, a, () => {
        B.box(0, 2.216, 0, 0.068, depth + 0.081, 0.047, edge, M.wood)
        B.box(0, 2.224, 0.026, 0.021, depth - 0.032, 0.014, brass, M.brass)
        B.box(0, 2.207, -0.041, 0.081, depth + 0.014, 0.081, timber, M.wood)
        B.box(0, 2.215, -0.091, 0.024, depth - 0.051, 0.033, brass, M.brass)
      })
    }
    let [x, z] = returnPoint(s, 0.432, 0.0)
    pivot(B, x, 1.143, z, s * 0.863, () => {
      const col = C.lamp
      disc(B, 0, 0, 0.029, 0.079, C.iron, M.iron, 12)
      jewel(B, 0, 0, 0.054, 0.063, 0.062, col, L.lights, k > 2 ? 14 : 8, k > 2 ? 7 : 4)
      circle(B, 0, 0, 0.051, 0.072, 0.019, 0.065, brass, M.brass, 14)
      if (k > 2) {
        circle(B, 0, 0, 0.067, 0.061, 0.006, 0.048, C.mould, M.brass, 16)
        for (let m of [-1, 1]) B.box(0.019 * m, 0, 0.115, 0.006, 0.092, 0.006, C.copper, M.copper)
      }
    })
    if (k > 2) {
      for (let j = 1; j < 8; j++) {
        const [a, b] = returnPoint(s, j / 8, 0.021)
        for (let h of [0.724, 1.515]) nut(B, a, h, b, 0.009)
      }
      let p = returnPoint(s, 0.691, 0.043)
      pivot(B, p[0], 0, p[1], s * 1.342, () => {
        B.tube(0, 0.879, 0, 0.014, 0.433, brass, M.brass, 9)
        for (let h of [0.877, 1.315]) {
          B.box(0, h, -0.021, 0.037, 0.024, 0.076, steel, M.steel)
          nut(B, 0, h, 0.012, 0.013)
        }
      })
    }
  }
  B.box(endPane * s, 2.169, endWall - 0.058, 0.111, 1.186, 0.147, chalk, lightMat)
  B.box(flank * s - s * 0.032, 2.182, leading, 0.096, 1.183, 0.121, chalk, lightMat)
}
const steel = 0x6e746b
function parabola(B, k, x, y, z, r, back = false) {
  const n = k === 3 ? 36 : k === 2 ? 21 : 11
  const metal = back ? 0x943526 : brass
  if (!k) {
    disc(B, x, y, z, r, C.lamp, L.lights, 7)
    return
  }
  pivot(B, x, y, z, 0, () => {
    const shade = back ? 0xde2411 : C.lamp
    disc(B, 0, 0, 0.018, 1.162 * r, bottle, M.iron, n)
    circle(B, 0, 0, 0.049, r * 1.043, r * 0.176, 0.126, metal, M.brass, n)
    disc(B, 0, 0, 0.106, r, shade, back ? L.brake : L.daylight, n)
    if (k > 1) {
      circle(B, 0, 0, 0.101, 1.124 * r, r * 0.087, 0.051, C.mould, M.steel, n)
      circle(B, 0, 0, 0.128, 0.967 * r, 0.011, 0.024, C.bright, M.brass, n)
      if (!back) {
        arc(B, 0, 0, 0.117, r * 1.151, r * 1.151, 0.023, 0.19, -0.984, 0.984, brass, M.brass, 17)
        arc(B, 0, 0, 0.204, r * 1.18, r * 1.18, 0.017, 0.027, -0.981, 0.981, C.bright, M.brass, 17)
      }
      if (k > 2) {
        patch(
          B,
          n,
          7,
          (u, v) => {
            let a = u * PI * 2
            const w = 0.951 * v,
              j = w * r
            return [
              [j * sin(a), j * cos(a), 0.136 + 0.032 * (1 - w * w)],
              [w * 0.421 * sin(a), w * 0.421 * cos(a), 1],
              u,
              v,
            ]
          },
          shade,
          back ? L.brake : L.glow,
        )
        for (let i = 0; i < 12; i++) {
          const a = (i * PI) / 6
          const k = r * 1.074
          nut(B, sin(a) * k, cos(a) * k, 0.123, 0.009, steel)
        }
      }
    }
  })
}
function windScreen(B, k, front, glass) {
  const w = endPane * 2
  const h = top - base
  if (glass) {
    plate(B, 0, base + 0.5 * h, endWall - 0.056, w, h, C.sky, front ? L.glass : M.pane)
    return
  }
  if (!k) {
    plate(B, 0, base + 0.5 * h, endWall - 0.038, w, h, 0x4c6163, L.opaque)
    return
  }
  const t = endWall
  for (let x of both) {
    B.box(x * (0.5 * w - 0.053), base + 0.5 * h, t - 0.038, 0.055, h + 0.021, 0.046, edge, M.wood)
    if (k > 1) {
      B.box(x * (0.5 * w - 0.057), base + 0.5 * h, t - 0.014, 0.023, h + 0.018, 0.018, brass, M.brass)
      B.box(x * (0.5 * w - 0.057), base + 0.5 * h, t - 0.099, 0.057, h + 0.018, 0.067, timber, M.wood)
      B.box(x * (0.5 * w - 0.057), base + 0.5 * h, t - 0.138, 0.019, h + 0.018, 0.019, brass, M.brass)
    }
  }
  for (let y of [base + 0.023, top - 0.044]) B.box(0, y, t - 0.044, w, 0.068, 0.084, timber, M.wood)
  if (k > 1) {
    B.box(0, base + 0.041, t - 0.009, w, 0.017, 0.029, gilt, M.brass)
    B.box(0, base + 0.058, t - 0.132, w, 0.023, 0.054, brass, M.brass)
    B.box(0, top - 0.061, t - 0.008, w, 0.019, 0.029, gilt, M.brass)
    if (k > 2)
      fillets(
        B,
        k,
        0,
        (top + base) * 0.5 - 0.011,
        t - 0.049,
        w - 0.138,
        h - 0.112,
        0.088,
        edge,
        M.wood,
        true,
      )
    if (!front) {
      B.box(0, (top + base) * 0.5, t - 0.038, 0.041, h + 0.017, 0.073, edge, M.wood)
      B.box(0, (top + base) * 0.5, t - 0.003, 0.015, h, 0.023, gilt, M.brass)
      return
    }
    B.box(0, top - 0.04, t + 0.004, 0.115, 0.058, 0.067, dark, M.iron)
    B.group(part.wiper, () => {
      // Captive sweep arm and jointed rubber blade.
      B.beam([0, 0, 0], [0.016, -0.611, -0.029], 0.021, dark, M.iron)
      B.beam([0.016, -0.611, -0.029], [0, -0.589, -0.072], 0.032, steel, M.steel)
      B.box(0, -0.579, -0.082, 0.027, 0.412, 0.029, dark, M.rubber)
      if (k > 2) {
        B.box(0, -0.578, -0.098, 0.019, 0.443, 0.013, rubber, M.rubber)
        for (let y of [-0.643, -0.491, -0.525]) B.box(0, y, -0.059, 0.033, 0.014, 0.042, C.mould, M.steel)
      }
      disc(B, 0, 0, 0.009, 0.038, dark, M.rubber, 9)
      nut(B, 0, 0, 0.011, 0.016, C.steel)
    })
  }
}
const dark = 0x131d1b
function wings(B, k, t) {
  for (let s of both) {
    for (let i = 0; i < 3; i++) {
      let y = 1.039 + i * 0.064
      let u = 0.612 - 0.079 * (2 - i)
      let a = 0.215 + i * 0.024
      B.quad(
        [s * a, y, t],
        [s * u, y + 0.081, t],
        [s * u, y + 0.11, t],
        [s * a, y + 0.041, t],
        gilt,
        M.brass,
        u - a,
        0.046,
      )
    }
    if (k > 1) {
      for (let y of [0.867, 1.371]) {
        B.box(s * 0.422, y, t, 0.413, 0.017, 0.018, C.bright, M.brass)
        if (k > 2) for (let z of [0, 1]) nut(B, s * (0.241 + 0.367 * z), y, t + 0.009, 0.009)
      }
    }
  }
}
function end(B, k, front, glass) {
  const t = endWall,
    w = 2 * endPane
  for (let s of both) corner(B, k, s, glass)
  windScreen(B, k, front, glass)
  if (glass) return
  B.box(0, 1.092, t - 0.076, w, 1.049, 0.151, plateWhite, sideMat)
  B.box(0, 1.596, t - 0.082, w, 0.098, 0.188, chalk, lightMat)
  B.box(0, 2.938, t - 0.049, w, 0.356, 0.12, chalk, lightMat)
  B.box(0, 0.561, t - 0.043, w, 0.053, 0.131, bottle, M.iron)
  B.box(0, 1.528, t + 0.003, w, 0.053, 0.041, brass, M.brass)
  B.box(0, 3.081, t - 0.034, w, 0.071, 0.162, bottle, M.iron)
  if (k > 0) {
    B.box(0, 1.214, t - 0.159, w, 0.769, 0.069, C.oak, M.wood)
    B.box(0, 1.609, t - 0.163, w, 0.064, 0.151, edge, M.wood)
    B.box(0, 1.647, t - 0.171, w, 0.041, 0.163, timber, M.wood)
    B.box(0, 2.936, t - 0.119, w, 0.337, 0.117, timber, M.wood)
    B.box(0, 0.739, t, w, 0.042, 0.031, gilt, M.brass)
    B.box(0, 1.624, t + 0.013, w, 0.024, 0.041, brass, M.brass)
    wings(B, k, t + 0.023)
  }
  if (k > 1) {
    for (let [y, h, d] of [
      [0.617, 0.013, 0.026],
      [0.788, 0.011, 0.019],
      [1.396, 0.013, 0.019],
      [1.437, 0.016, 0.022],
      [1.648, 0.018, 0.047],
      [3.072, 0.019, 0.1],
    ])
      B.box(0, y, t, w, h, d, gilt, M.brass)
    for (let s of both) {
      const x = endPane * s
      B.box(x, 1.063, t + 0.006, 0.033, 0.906, 0.033, C.iron, M.iron)
      if (k > 2) for (let h = 0.644; h < 1.5; h += 0.122) nut(B, x, h, t + 0.021, 0.009)
    }
  }
  if (front) {
    parabola(B, k, 0, 1.101, t + 0.012, 0.168)
    if (k) plate(B, 0, 0.708, t + 0.026, 0.268, 0.169, plateWhite, L.number)
  } else {
    if (k) bezel(B, k - 1, 0, 1.088, t + 0.062, 0.168, L.crest, bottle)
    for (let s of both) parabola(B, k, 0.433 * s, 0.993, t + 0.029, 0.083, true)
    plate(B, 0, 0.717, t + 0.024, 0.341, 0.199, plateWhite, L.number)
  }
  if (k) {
    B.box(0, 2.927, t + 0.053, 1.806, 0.341, 0.128, bottle, M.iron)
    casing(B, k - 1, -0.103, 2.927, t + 0.136, 1.378, 0.211, L.destination, 0.033)
    bezel(B, k - 1, 0.724, 2.927, t + 0.154, 0.132, L.badge, bottle)
    if (k > 2) {
      B.box(0, 3.101, t + 0.159, 1.859, 0.043, 0.151, C.brass, M.brass)
      for (let s of both) {
        B.box(s * 0.881, 2.927, t + 0.094, 0.037, 0.365, 0.121, brass, M.brass)
        B.box(s * 0.771, 2.901, t - 0.013, 0.163, 0.186, 0.082, edge, M.iron)
        nut(B, s * 0.873, 2.803, t + 0.152, 0.014)
      }
    }
  } else {
    plate(B, 0, 2.915, t + 0.024, 1.302, 0.197, plateWhite, L.destination)
  }
}
// Running lights and the right-hand lookout mirror run close along
// platforms. Keep even the rolled edge inside the extended tread.
export function lampHouses(B, k, glass = false) {
  end(B, k, true, glass)
  pivot(B, 0, 0, 0, PI, () => end(B, k, false, glass))
  if (glass || k < 2) return
  for (let s of both) {
    B.beam([s * 1.11, 2.704, 5.962], [s * 1.318, 2.727, 6.102], 0.027, brass, M.brass)
    B.beam([s * 1.29, 2.712, 6.104], [s * 1.321, 2.496, 6.109], 0.022, steel, M.steel)
    pivot(B, s * 1.31, 2.42, 6.111, PI + s * 0.217, () => {
      bevel(B, 0, 0, 0, 0.163, 0.258, 0.066, 0.029, iron, M.iron, fine)
      B.box(0, 0, 0.032, 0.137, 0.226, 0.019, C.mould, M.brass)
      plate(B, 0, 0, 0.044, 0.124, 0.21, 0x9ea9a4, L.mirror)
    })
  }
}
