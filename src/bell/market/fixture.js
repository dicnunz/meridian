import { C, M, PI, tau, circle, stud, blade, flash, jewel, plate, deck, spline } from '../iron.js'
import { patch, pipe, bevel, pivot, turned } from '../../craft.js'
import { print, ink } from '../press.js'

// Small placards are propped against the sloping stand. Angles are
// measured towards the viewer from the horizon, in radians.
export function bill(B, x, y, z, w, h, key, slope = 0, c = 0xffffff, lit = false) {
  const a = w * 0.5,
    u = h * 0.5 * Math.cos(slope),
    v = h * 0.5 * Math.sin(slope)
  B.quad(
    [x - a, y - u, z + v],
    [x + a, y - u, z + v],
    [x + a, y + u, z - v],
    [x - a, y + u, z - v],
    c,
    lit ? M.lightbox : M.sign,
    w,
    h,
  )
  ink(B, key)
}
export function price(B, x, y, z, key, d = 0.236, slope = 0.366) {
  const h = d * 0.5
  const v = Math.cos(slope) * h * 0.5
  B.box(x, y + v, z - 0.027, 0.017, h * 2, 0.014, C.oak, M.wood)
  const s = h * 0.5 * Math.sin(slope)
  B.box(x, y + v, z - s - 0.015, d + 0.012, h + 0.012, 0.03, C.oak, M.wood)
  bill(B, x, y + v, z + 0.01, d, h, key, slope)
}
export function hinge(B, x, y, z, l, r = 0.014, metal = C.brass) {
  B.tube(x, y - l * 0.5, z, r, l, metal, M.brass, 7)
  for (let s of [-1, 1]) B.tube(x, y + s * l * 0.303 - r * 0.4, z, r * 1.33, r * 0.83, C.copper, M.brass, 7)
}
export function moulding(B, x, y, z, w, h, c = C.oak, m = M.wood, s = 0.044, d = 0.039) {
  const q = h - s
  for (let k of [-1, 1]) {
    B.box(x, y + 0.5 * q * k, z, w, s, d, c, m)
    B.box(x + 0.5 * (w - s) * k, y, z, s, h - 2 * s, d, c, m)
  }
}
export function panel(B, x, y, z, w, h, fill, frame, mat = M.wood) {
  B.box(x, y, z, w, h, 0.059, fill, mat)
  moulding(B, x, y, z + 0.048, w - 0.023, h - 0.023, frame, mat, Math.min(0.068, w * 0.079), 0.067)
  moulding(B, x, y, z + 0.06, w - 0.151, h - 0.151, C.brass, M.brass, 0.017, 0.029)
}
export function papers(B, x, y, z, key, w, h, d) {
  B.box(x, y + d * 0.5, z, w, d, h, 0xe0d4b5, M.paper)
  bill(B, x, y + d + 0.0014, z, w, h, key, PI * 0.5)
}
export function grip(B, x, y, z, w = 0.218, c = C.brass) {
  const a = w * 0.5
  for (let side of [-a, a]) B.box(x + side, y, z + 0.032, 0.021, 0.022, 0.064, c, M.brass)
  B.beam([x - a - 0.013, y, z + 0.067], [x + a + 0.013, y, z + 0.067], 0.026, c, M.brass)
}
export function warmLight(B, x, y, z, r, c = C.iron) {
  turned(
    B,
    x,
    y,
    z,
    [
      [r, -0.091],
      [r * 0.931, -0.068],
      [r * 0.569, -0.033],
      [r * 0.375, 0.023],
      [r * 0.179, 0.048],
      [r * 0.162, 0.166],
    ],
    c,
    M.iron,
    12,
  )
  B.tube(x, y - 0.09, z, r * 1.014, 0.021, C.brass, M.brass, 14)
  jewel(B, x, y - 0.081, z, r * 0.46, r * 0.474, C.lamp, M.bulb, 9, 5)
}
// Brass desk bell with a narrow gap under the rim.
export function chime(B, x, y, z) {
  B.tube(x, y, z, 0.081, 0.028, C.night, M.iron, 12)
  turned(
    B,
    x,
    y,
    z,
    [
      [0.021, 0.014],
      [0.021, 0.032],
      [0.069, 0.033],
      [0.073, 0.038],
      [0.072, 0.053],
      [0.057, 0.082],
      [0.024, 0.098],
      [0.008, 0.104],
      [0.006, 0.133],
      [0.021, 0.137],
      [0, 0.145],
    ],
    C.brass,
    M.brass,
    15,
  )
}
// Scalloped two-colour valance with a stitched, weighted edge.
export function shade(B, w, y, d, bands, tint, base = C.cream, slope = 0.297, drop = 0.214, centre = 0) {
  const dx = w / bands
  for (let k = 0; k < bands; k++) {
    let x = k * dx - w * 0.5,
      col = k % 2 ? base : tint
    patch(
      B,
      3,
      3,
      (s, t) => {
        const r = Math.sin(PI * s),
          sag = 0.053 * Math.sin(t * PI)
        return [
          [x + dx * s, y - slope * t - sag + r * 0.029, centre + t * d],
          [-Math.cos(PI * s) * 0.336, 1, (slope + 0.162 * Math.cos(t * PI)) / d],
          dx * s,
          d * t,
        ]
      },
      col,
      M.awning,
    )
    patch(
      B,
      6,
      2,
      (s, t) => {
        const b = Math.sin(s * PI),
          v = drop * (0.71 + 0.29 * b),
          a = t * 0.163 + 0.017
        const u = centre + d + 0.032 * Math.sin(a * PI * 2) + 0.038 * b
        return [
          [x + dx * s, y - slope + 0.029 * b - v * t, u],
          [-0.176 * Math.cos(s * PI), 0.336, 1],
          dx * s,
          t * v,
        ]
      },
      col,
      M.awning,
    )
    patch(
      B,
      6,
      1,
      (s, t) => {
        const b = Math.sin(s * PI),
          v = drop * (0.71 + 0.29 * b)
        return [
          [x + dx * s, y - slope + 0.029 * b - v + 0.013 * t, centre + d + 0.03 + 0.038 * b],
          null,
          dx * s,
          t * 0.013,
        ]
      },
      C.warm,
      M.lace,
    )
  }
  B.box(0, y - slope - 0.029, centre + d - 0.027, w + 0.062, 0.04, 0.044, C.oak, M.wood)
}
// Continuous roll with a thicker rib for each piece.
export function pastryBag(B, x, y, z, h = 0.31) {
  const w = h * 0.547,
    d = w * 0.597
  const paper = 0xc59058
  B.box(x, y + h * 0.5, z, w, h, d, paper, M.paper)
  for (let k of [-1, 1]) B.box(x + k * (w * 0.5 - 0.027), y + h, z, 0.055, 0.02, d + 0.028, C.warm, M.paper)
  B.box(x, y + h + 0.021, z, w, 0.035, d * 0.383, 0xdbac77, M.paper)
  print(B, x, y + 0.49 * h, z + d * 0.5 + 0.003, w * 0.622, w * 0.622, 'seal')
  B.box(x, y + h * 0.817, z + d * 0.5 + 0.004, w * 0.944, 0.014, 0.009, C.cream, M.lace)
}
