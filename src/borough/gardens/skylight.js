// The curved marine shutters park on either side of a 4.2 m slot.
// Generate each panel from the same angles as the inside lining.
import { M, tau, jewel } from '../../bell/iron.js'
import { turned, pivot, patch, pipe, pathOf } from '../../craft.js'
import { bm, brass, iron, black, flame } from './works.js'
import {
  drumY as Y,
  roofRadius as R,
  baseY,
  pale,
  stone,
  ash,
  jade,
  shade,
  marine,
  bronze,
  leaf,
} from './rotunda.js'
import { S } from '../patina.js'
const { PI, sin, cos, max, asin } = Math
const half = PI * 0.5
const bEnd = 1.715
const edge = asin(2.097 / R)
const meridian = (a, b, r) => [sin(a) * r, Y + sin(b) * cos(a) * r, -cos(b) * cos(a) * r]
const normal = (a, b, j) => [sin(a) * j, sin(b) * cos(a) * j, -cos(b) * cos(a) * j]
function spin(b, k, coat) {
  const m = [14, 29, 51][k],
    n = [8, 17, 29][k]
  const segment = (x0, x1, z0, z1) => {
    const w = Math.ceil(((x1 - x0) * n) / half),
      h = Math.ceil((m * (z1 - z0)) / PI)
    patch(
      b,
      w,
      h,
      (u, v) => {
        const a = x0 + (x1 - x0) * u,
          t = z0 + (z1 - z0) * v
        const norm = normal(a, t, coat ? 1 : -1)
        const xyz = meridian(a, t, coat ? R : R - 0.268)
        const coords = coat ? [t * R, a * R] : [0.5 + a / tau, t / PI]
        return [xyz, norm, ...coords]
      },
      coat ? 0x43766b : 0xffffff,
      coat ? S.seam : 3,
    )
  }
  segment(-half, -edge, 0, PI)
  segment(edge, half, 0, PI)
  segment(-edge, edge, bEnd, PI)
}
function cut(b, n, a, r, top, thick, width, c, m, start = 0, end = PI) {
  const A = sin(a) * r
  const B = cos(a) * r
  const strip = (angle, d, w) => {
    const L = B + top + d
    return [A + w, Y + L * sin(angle), -L * cos(angle)]
  }
  for (let e of bm) {
    patch(
      b,
      n,
      1,
      (u, v) => {
        const angle = start + u * (end - start)
        const normal = [0, e * sin(angle), -e * cos(angle)]
        return [strip(angle, e * thick * 0.5, (v - 0.5) * width), normal, u * B * (end - start), v * width]
      },
      c,
      m,
    )
    patch(
      b,
      n,
      1,
      (u, v) => {
        const angle = start + u * (end - start)
        return [
          strip(angle, (v - 0.5) * thick, e * width * 0.5),
          [e, 0, 0],
          u * B * (end - start),
          v * thick,
        ]
      },
      c,
      m,
    )
  }
}
function shell(b, k) {
  spin(b, k, true)
  const m = [17, 33, 58][k]
  for (let e of bm) {
    cut(b, m, edge * e, R, -0.13, 0.616, 0.364, marine, M.iron)
    if (!k) continue
    cut(b, m, edge * e, R, 0.184, 0.124, 0.349, leaf, M.brass)
    cut(b, m, edge * e, R, -0.467, 0.174, 0.299, bronze, M.brass)
    cut(b, m, edge * e, R, -0.55, 0.081, 0.16, flame, M.bulb, 0.0, bEnd)
    for (let i = 1; i < 10; i++) {
      const x = edge + (i * (half - edge)) / 10
      const q = max(9, Math.ceil(m * cos(x)))
      cut(b, q, x * e, R, 0.006, 0.102, 0.108, i % 3 ? shade : brass, i % 3 ? M.iron : M.brass)
      if (i % 2 === 0) cut(b, q, x * e, R, -0.366, 0.236, 0.151, marine, M.iron)
    }
    if (k === 2) {
      for (let j = 0; j < 21; j++) {
        const a = 0.039 + ((bEnd - 0.063) * j) / 20,
          d = cos(edge) * R + 0.271
        jewel(b, 2.097 * e, Y + d * sin(a), -d * cos(a), 0.058, 0.058, black, M.steel, 7, 3)
      }
      for (let i = 1; i < 6; i++) {
        const t = (i * PI) / 6
        const path = pathOf(22, (v) => meridian((edge + (half - edge) * v) * e, t, R - 0.391))
        pipe(b, path, 0.045, leaf, M.brass, 4)
      }
    }
  }
  b.beam(meridian(-edge, bEnd, R - 0.207), meridian(edge, bEnd, R - 0.207), 0.473, marine, M.iron)
  if (k) {
    b.beam(meridian(-edge, bEnd, R), meridian(edge, bEnd, R), 0.168, leaf, M.brass)
    b.beam(meridian(-edge, bEnd, R - 0.436), meridian(edge, bEnd, R - 0.436), 0.077, flame, M.bulb)
    b.beam([-2.18, Y + 0.179, -R + 0.192], [2.18, Y + 0.179, -R + 0.192], 0.383, shade, M.iron)
  }
}
// Folded shutter panels are nested radially. No strip crosses the
// field of the objective even when seen from inside the dome.
function shutters(b, k) {
  const m = [8, 22, 35][k]
  const n = k === 2 ? 6 : 3
  for (let e of bm) {
    const a0 = edge + 0.018,
      a1 = edge + 0.181
    const ext = R + 0.296
    patch(
      b,
      n,
      m,
      (u, v) => {
        const a = e * (a0 + (a1 - a0) * u),
          t = bEnd * v
        const p = meridian(a, t, ext)
        return [p, normal(a, t, 1), v * bEnd * ext, u * (a1 - a0) * ext]
      },
      0x5e8572,
      S.seam,
    )
    cut(b, m, e * a0, ext, -0.177, 0.561, 0.236, shade, M.iron, 0, bEnd)
    cut(b, m, e * a1, ext, -0.158, 0.531, 0.273, shade, M.iron, 0, bEnd)
    if (!k) continue
    cut(b, m, e * (a1 - 0.021), ext, 0.0, 0.116, 0.055, leaf, M.brass, 0, bEnd)
    const count = k === 2 ? 11 : 6
    for (let j = 0; j < count; j++) {
      const t = 0.017 + ((bEnd - 0.034) * j) / (count - 1)
      b.beam(meridian(a0 * e, t, ext), meridian(a1 * e, t, ext), 0.142, marine, M.iron)
      if (k === 2)
        for (let l of [a0 + 0.016, a1 - 0.016]) {
          const a = meridian(l * e, t, ext + 0.056)
          jewel(b, ...a, 0.084, 0.077, brass, M.brass, 7, 4)
        }
    }
    for (let i of bm) {
      let a = (i < 0 ? a0 : a1) * e
      b.box(sin(a) * ext, Y + 0.623, -cos(a) * ext, 0.237, 1.349, 0.233, marine, M.iron)
    }
  }
}
function lining(b, k) {
  spin(b, k, false)
}
function rings(b, k) {
  const n = [23, 51, 83][k]
  const drum = (profile, c, m) => turned(b, 0, 0, 0, profile, c, m, n)
  drum(
    [
      [11.78, 8.323],
      [11.418, 8.531],
      [11.374, 9.784],
      [12.384, 10.284],
      [12.747, 10.266],
      [13.18, 9.842],
      [13.462, 8.711],
      [12.317, 8.519],
    ],
    marine,
    M.iron,
  )
  drum(
    [
      [12.687, 9.668],
      [13.633, 9.668],
      [13.669, 9.853],
      [12.518, 9.962],
    ],
    jade,
    M.iron,
  )
  drum(
    [
      [13.214, 8.54],
      [13.65, 8.678],
      [13.65, 8.876],
      [13.069, 8.973],
    ],
    pale,
    S.marble,
  )
  if (!k) return
  drum(
    [
      [11.435, 8.441],
      [11.111, 8.437],
      [11.16, 8.661],
      [11.535, 8.692],
    ],
    brass,
    M.brass,
  )
  drum(
    [
      [11.254, 8.683],
      [11.188, 8.724],
      [11.194, 8.801],
      [11.515, 8.806],
    ],
    flame,
    M.bulb,
  )
  drum(
    [
      [11.343, 9.532],
      [11.268, 9.63],
      [11.27, 9.702],
      [11.394, 9.776],
    ],
    leaf,
    M.brass,
  )
  drum(
    [
      [13.495, 9.017],
      [13.531, 9.164],
      [13.352, 9.203],
    ],
    leaf,
    M.brass,
  )
  drum(
    [
      [13.475, 9.205],
      [13.577, 9.241],
      [13.541, 9.306],
    ],
    bronze,
    M.brass,
  )
  drum(
    [
      [13.567, 9.329],
      [13.438, 9.428],
      [13.41, 9.563],
    ],
    pale,
    S.marble,
  )
  drum(
    [
      [13.678, 9.75],
      [13.707, 9.79],
      [13.721, 9.827],
      [13.665, 9.846],
    ],
    brass,
    M.brass,
  )
  drum(
    [
      [12.837, 9.954],
      [12.691, 10.278],
      [12.517, 10.344],
    ],
    shade,
    M.iron,
  )
  const m = k === 2 ? 96 : 48
  for (let i = 0; i < m; i++)
    pivot(b, 0, 0, 0, (tau * i) / m, () => {
      b.box(0, 8.689, 13.422, 0.211, 0.414, 0.684, pale, S.marble)
      b.box(0, 9.151, 11.348, 0.083, 0.621, 0.117, brass, M.brass)
      if (k === 2 && i % 4 === 0) {
        b.box(0, 9.116, 11.331, 0.146, 0.793, 0.204, leaf, M.brass)
        jewel(b, 0, 9.155, 11.171, 0.101, 0.091, flame, M.bulb, 9, 5)
        b.box(0, 9.522, 13.459, 0.342, 0.311, 0.238, shade, M.iron)
        jewel(b, 0, 9.536, 13.601, 0.068, 0.061, bronze, M.brass, 7, 3)
      }
    })
}
function rose(b, k) {
  const n = k === 2 ? 148 : k ? 82 : 40
  const rim = (r, w, y, c, m) =>
    turned(
      b,
      0,
      y,
      0,
      [
        [r, 0],
        [r - w, 0],
      ],
      c,
      m,
      n,
    )
  const h = baseY
  for (let j = 0; j < 4; j++) {
    const r = 16.927 - 0.539 * j
    const y = 0.25 * h * j
    turned(
      b,
      0,
      y,
      0,
      [
        [r, -0.083],
        [r, 0.109],
        [r - 0.048, 0.13425],
        [r - 0.61, 0.13425],
      ],
      j % 2 ? pale : stone,
      S.marble,
      n,
    )
    if (k) rim(r - 0.077, 0.049, y + 0.138, bronze, M.brass)
  }
  b.tube(0, -0.101, 0, 15.051, h + 0.101, ash, S.marble, n)
  // Alternate sectors of limestone, serpentine and a brass inlay.
  const sector = (u, v, r, w) => [sin(u * tau) * (r + v * w), h + 0.006, cos(u * tau) * (r + v * w)]
  patch(
    b,
    n,
    1,
    (u, v) => [sector(u, v, 0, 11.735), [0, 1, 0], u * tau * 8, v * 11.735],
    (i, j) => (i % 2 ? 0x32494b : 0x394d4f),
    S.marble,
  )
  rim(11.724, 0.197, h + 0.01, brass, M.brass)
  rim(10.891, 0.107, h + 0.012, bronze, M.brass)
  rim(9.787, 0.143, h + 0.014, brass, M.brass)
  if (!k) return
  for (let y of [4.018, 5.591, 7.053, 8.113, 9.338]) rim(y, 0.056, h + 0.014, leaf, M.brass)
  rim(9.16, 0.138, h + 0.012, black, M.iron)
  rim(9.927, 0.04, h + 0.011, leaf, M.brass)
  rim(10.69, 0.389, h + 0.012, pale, S.marble)
  rim(10.826, 0.066, h + 0.014, brass, M.brass)
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16
    const pt = (t, r) => [sin(a + t) * r, h + 0.023, cos(a + t) * r]
    const size = j % 4 === 0 ? 9.771 : j % 2 === 0 ? 8.289 : 6.821
    b.quad(pt(0.0, 2.872), pt(0.123, 4.682), pt(0.0, size), pt(0.0, 4.682), pale, S.marble)
    b.quad(pt(0.0, 2.872), pt(-0.123, 4.682), pt(0.0, size), pt(0.0, 4.682), stone, S.marble)
    if (k === 2) {
      for (let e of bm) {
        b.beam(pt(0.0, 2.872), pt(e * 0.123, 4.681), 0.028, bronze, M.brass)
        b.beam(pt(0.0, size), pt(e * 0.123, 4.681), 0.028, brass, M.brass)
      }
    }
  }
  for (let i = 0; i < 96; i++) {
    const u = i / 96
    b.beam(sector(u, 0, 9.954, 0), sector(u, 0, i % 4 ? 10.148 : 10.329, 0), 0.044, leaf, M.brass)
  }
  if (k === 2) {
    for (let i = 0; i < 64; i++) {
      const a = i / 64
      b.beam(sector(a, 0, 11.781, 0), sector(a, 0, 16.831, 0), 0.027, ash, S.marble)
    }
  }
}
export const domeParts = {
  hemisphere: shell,
  northPort: shutters,
  planetarium: lining,
  outerRings: rings,
  starMap: rose,
}
export function dome(draw, material) {
  for (let [key, shape] of Object.entries(domeParts)) {
    const large = shape !== rose && shape !== lining
    draw(
      key,
      shape,
      [
        [2, large ? 38 : 17, large ? 15 : 6, 0, 0],
        [1, large ? 119 : 62, large ? 55 : 26, shape === lining ? 0 : 51, shape === lining ? 0 : 23],
        [0, large ? 921 : 433, large ? 637 : 211, shape === lining ? 0 : 251, shape === lining ? 0 : 101],
      ],
      shape === lining ? material : undefined,
    )
  }
}
