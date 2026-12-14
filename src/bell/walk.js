import { bell, stair, climb } from './survey.js'
import { pivot, patch, pipe, pathOf, turned } from '../craft.js'
import {
  C,
  M,
  PI,
  arc,
  blade,
  circle,
  flash,
  globeLamp,
  jewel,
  spline,
  plate,
  stud,
  fence,
  deck,
} from './iron.js'

// Coordinates in station metres. The actual tiles and inlays continue
// over the boundaries of these lightmap patches.
function paving(B) {
  for (let j = -8; j < 8; j += 2)
    for (let i = -4; i <= 4; i++) deck(B, i * 6, 0, j * 6 + 6, 6, 12, C.marble, M.pave)
}
function apron(B) {
  // Split in both axes. Smaller edges follow the same curvature as the
  // environment at the edge of the porch. Leave a clear tram gauge.
  const us = [-51, -49, -47, -39, -33, -27, -21, -15, -9, -3, 3, 9, 15, 21, 27, 33, 39, 47, 49, 51]
  const vs = [-72, -70, -68, -58, -48, -36, -24, -12, 0, 12, 24, 36, 48, 58, 68, 70, 72]
  const q = (i, j) => {
    const x = us[i],
      z = vs[j],
      y = Math.max(0, Math.abs(x) - 47, Math.abs(z) - 68) / 4
    return [x, -0.32 * y * y * (3 - 2 * y), z]
  }
  for (let i = 1; i < us.length; i++)
    for (let j = 1; j < vs.length; j++) {
      let x = (us[i - 1] + us[i]) * 0.5,
        z = (vs[j - 1] + vs[j]) * 0.5
      if (Math.abs(x) < 27 && Math.abs(z) < 48) continue
      B.quad(
        q(i - 1, j),
        q(i, j),
        q(i, j - 1),
        q(i - 1, j - 1),
        C.warm,
        M.mosaic,
        us[i] - us[i - 1],
        vs[j] - vs[j - 1],
      )
    }
}
function railing(B, x, y, z, w, angle = 0, guard = true) {
  pivot(B, x, y, z, angle, () => {
    const n = Math.max(1, Math.round(w / 1.374))
    if (guard) B.block(0, 0.537, 0, w, 1.074, 0.071)
    for (let i = 0; i <= n; i++) {
      const u = w * (i / n - 0.5)
      B.box(u, 0.53, 0, 0.077, 1.06, 0.077, C.iron, M.iron)
      flash(B, u, 0.922, 0, 0.114, 0.094, 0.118)
      B.box(u, 0.089, 0, 0.151, 0.177, 0.145, C.rail, M.iron)
      if (i === n) break
      const pitch = w / n
      for (let j = 1; j < 4; j++) B.box(u + j * pitch * 0.25, 0.526, 0, 0.026, 0.787, 0.031, C.rail, M.iron)
      for (let s of [-1, 1])
        B.beam(
          [u + pitch * 0.5, 0.86, 0],
          [u + pitch * (0.5 + 0.41 * s), 0.572, 0],
          0.034,
          C.copper,
          M.brass,
        )
    }
    B.box(0, 0.189, 0, w, 0.066, 0.063, C.iron, M.iron)
    B.box(0, 0.921, 0, w, 0.058, 0.061, C.iron, M.iron)
    pipe(
      B,
      [
        [-w * 0.5, 1.07, 0],
        [w * 0.5, 1.07, 0],
      ],
      0.058,
      C.brass,
      M.brass,
      8,
    )
  })
}
function gallery(B, trim) {
  const y = bell.gallery
  for (let i = 0; i < 14; i++) {
    const z = -39 + i * 6
    // Moulded upper edge and floor reveal. Only the horizontal
    // light-facing surface uses the parquet material.
    B.box(20.914, y - 0.241, z, 11.928, 0.482, 6, C.warm, M.lime, [C.oak, M.wood])
    B.box(15.361, y - 0.326, z, 0.324, 0.686, 6, C.rail, M.iron)
    flash(B, 15.183, y + 0.053, z, 0.511, 0.106, 6)
    if (![15, -15].includes(z)) railing(trim, 15.197, y, z, 5.98, PI * 0.5)
    B.box(20.842, y - 0.491, z - 3, 11.63, 0.21, 0.232, C.rail, M.iron)
    B.box(20.841, y - 0.615, z - 3, 11.63, 0.064, 0.276, C.iron, M.iron)
    for (const k of [-1, 1]) {
      const x = 21.1 + k * 3.18
      B.box(x, 5.699, z, 0.91, 0.203, 5.65, C.stone, M.lime)
      B.box(x, 5.612, z, 0.443, 0.114, 5.452, C.warm, M.lime)
      B.box(x, 5.518, z, 0.161, 0.078, 5.201, C.lamp, M.bulb)
    }
  }
  for (let k of [-1, 1]) {
    railing(trim, 20.99, y, 41.91 * k, 11.823)
    for (let dz of [12.535, 17.542]) railing(trim, 15.197, y, dz * k, 0.976, PI * 0.5)
    B.box(21, 5.773, k * 41.964, 11.768, 0.921, 0.336, C.iron, M.iron)
    B.box(21, 5.495, k * 41.964, 11.773, 0.12, 0.409, C.brass, M.brass)
  }
  for (let j of [-3, 0, 3]) B.box(20.938 + j, 5.697, 0, 0.116, 0.153, 84, C.stone, M.lime)
}
function stairs(B, T) {
  const { x, halfWidth, inner, outer, landing, rise, run } = stair
  for (let k of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const flight = j === 0 ? 32 : 23.03
      const y0 = j * rise * 18
      // Each riser meets the next tread, with contrasting nosing
      // and a brass guide set in the travertine. Side cheeks cover
      // the seam between the saw-tooth and sloping soffit.
      for (let r = 0; r < 18; r++) {
        const z = k * (flight - (r + 0.5) * run),
          h = y0 + (r + 1) * rise
        B.box(x, h - rise * 0.5, z, halfWidth * 2 - 0.049, rise, run, C.stone, M.tread, [C.warm, M.tread])
        B.box(x, h - 0.027, z + k * 0.159, halfWidth * 2, 0.052, 0.071, C.marble, M.lime)
        T.box(x, h + 0.004, z + k * 0.092, halfWidth * 2 - 0.084, 0.009, 0.034, C.brass, M.brass)
      }
      const at = (dx, dy, s) => [x + dx, y0 + dy + 3.12 * s, k * (flight - 6.03 * s)]
      const a = halfWidth
      B.quad(
        at(-a, -0.361, 0),
        at(-a, -0.361, 1),
        at(a, -0.361, 1),
        at(a, -0.361, 0),
        C.iron,
        M.iron,
        6.791,
        3.712,
      )
      for (let side of [-1, 1]) {
        const off = side * halfWidth
        B.quad(
          at(off, -0.38, 0),
          at(off, 0.186, 0),
          at(off, 0.186, 1),
          at(off, -0.38, 1),
          C.iron,
          M.iron,
          0.566,
          6.79,
        )
        B.beam(at(off, 0.172, 0), at(off, 0.172, 1), 0.127, C.rail, M.iron)
        B.beam(at(off, -0.352, 0), at(off, -0.352, 1), 0.102, C.brass, M.brass)
        pipe(T, [at(off, 1.129, 0), at(off, 1.129, 1)], 0.056, C.brass, M.brass, 8)
        T.beam(at(off, 0.958, 0), at(off, 0.958, 1), 0.047, C.rail, M.iron)
        for (let i = 0; i <= 18; i++) {
          const q = i / 18,
            main = i % 3 === 0
          T.beam(at(off, 0.172, q), at(off, 1.098, q), main ? 0.057 : 0.031, C.iron, M.iron)
          if (main) flash(T, ...at(off, 0.943, q), 0.079, 0.118, 0.092)
        }
        for (let i = 1; i <= 6; i++) {
          const p = i / 6
          T.beam(at(off, 0.958, p), at(off, 0.236, p - 1 / 6), 0.035, C.copper, M.brass)
          T.beam(at(off, 0.958, p - 1 / 6), at(off, 0.236, p), 0.035, C.copper, M.brass)
        }
      }
    }
    // Half landing with solid support at both edges.
    B.box(x, 2.947, k * 24.5, halfWidth * 2, 0.346, 2.94, C.iron, M.iron, [C.warm, M.tread])
    for (let s of [-1, 1]) {
      const u = x + s * halfWidth
      B.box(u, 1.434, k * 24.51, 0.221, 2.868, 0.242, C.iron, M.iron)
      B.block(u, 1.44, k * 24.5, 0.241, 2.881, 0.264)
      railing(T, u, 3.174, k * 24.5, 2.94, PI * 0.5, false)
      turned(
        T,
        u,
        0.0,
        k * 32.008,
        [
          [0.151, 0],
          [0.153, 0.153],
          [0.109, 0.17],
          [0.092, 0.917],
          [0.121, 1.162],
          [0.094, 1.405],
        ],
        C.iron,
        M.iron,
        10,
      )
      flash(T, u, 1.26, k * 32.008, 0.241, 0.088, 0.238)
      globeLamp(T, u, 1.538, k * 32.008, 0.192)
      B.column(u, 0.796, k * 32.008, 0.15, 1.59)
    }
    const l = x - halfWidth,
      w = 15.12 - l,
      z = k * (inner + landing) * 0.5
    B.box(l + w * 0.5, 6.033, z, w, 0.414, inner - landing, C.iron, M.iron, [C.oak, M.wood])
    flash(T, l + w * 0.5, 5.897, landing * k, w, 0.078, 0.16)
    flash(T, l, 5.897, z, 0.16, 0.078, inner - landing)
    railing(T, l, 6.24, z, inner - landing, PI * 0.5)
    railing(T, l + w * 0.5, 6.24, landing * k, w)
    railing(T, 14.764, 6.24, inner * k, 0.898)
    for (let dz of [landing + 0.15, inner - 0.15]) {
      B.tube(l + 0.071, 0, k * dz, 0.131, 5.847, C.iron, M.iron, 9)
      B.column(l + 0.071, 2.921, k * dz, 0.187, 5.869)
      for (let h of [0, 0.282, 5.488]) B.tube(l + 0.071, h, k * dz, 0.204, 0.117, C.brass, M.brass, 9)
      B.beam([l + 0.071, 4.516, k * dz], [l + 1.227, 5.866, k * dz], 0.098, C.rail, M.iron)
    }
  }
}
export function walk(stock, stone, frame) {
  paving(stock('paving', { chart: true, cast: false, max: 396 }))
  apron(stock('apron', { max: 396, cast: false }))
  gallery(stone, frame)
  stairs(stone, frame)
}
