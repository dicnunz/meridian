// First order lens. Each band is a separate annular glass prism,
// with its own polished face and the narrow return to the edge of
// the next band. Twin brass cheeks turn in a twelve-bay lantern.
import { beacon, tau } from './book.js'
import { pose } from './lots.js'
import { gallery, flash, polar, focalPlane } from './spiral.js'
import { panel } from './placards.js'
import { roundel } from './towers.js'
import { shaftModel } from './prisms.js'
import { iron, gilt, teal } from './joiner.js'
import { green } from './keep.js'
const { PI, sin, cos } = Math
const brass = 0xc48c3d,
  sky = 0xb2e2ed,
  opal = 0x77beba,
  night = 0x204242,
  flare = 0xffedc1
export function rotator(f) {
  const n = f.near ? 72 : f.detail ? 48 : f.mid ? 28 : 12
  if (!f.mid) {
    f.tube(0, -1.936, 0, 1.777, 3.834, flare, 81, n)
    return
  }
  for (let k = 0; k < 2; k++) {
    const old = f.pivot(0, 0, 0, k * PI)
    const R = 1.343,
      D = 1.481
    const ridges = f.near ? 14 : f.detail ? 10 : 5
    const disc = f.detail ? 0.321 : 0.36
    const face = (a, r, z) => [r * cos(a), r * sin(a), z]
    const facet = (x, y, z, w, ink, k = 80) => {
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          b = ((i + 1) * tau) / n
        f.quad(
          face(a, x, z),
          face(a, y, w),
          face(b, y, w),
          face(b, x, z),
          ink,
          k,
          y - x > 0 ? y - x : 0.032,
          (y * tau) / n,
        )
      }
    }
    for (let j = 0; j < 5; j++) {
      const u = (j * PI) / 10,
        v = u + PI / 10
      facet(disc * sin(u), disc * sin(v), D + 0.135 + 0.108 * cos(u), D + 0.135 + 0.108 * cos(v), sky, 81)
    }
    f.arc(0, 0, D + 0.123, disc, disc, 0.016, 0.047, brass, 1, n, 0, tau)
    for (let j = 0; j < ridges; j++) {
      const a = disc + ((R - disc) * j) / ridges
      const b = disc + ((R - disc) * (j + 1)) / ridges
      const c = D + 0.126 - 0.257 * (a / R) ** 2
      const d = c - 0.115 * (b / R) - 0.027
      facet(a, b, c, d, j % 3 === 2 ? sky : opal)
      const r = D + 0.126 - 0.257 * (b / R) ** 2
      facet(b, b, d, r, sky)
      if (f.near) f.arc(0, 0, d, b, b, 0.0047, 0.0081, sky, 55, n, 0, tau)
    }
    for (let s of [-1, 1]) {
      f.arc(
        0,
        0,
        D - 0.251,
        s === 1 ? 1.317 : 1.39,
        s === 1 ? 1.317 : 1.39,
        s === 1 ? 0.081 : 0.064,
        s === 1 ? 0.29 : 0.252,
        s === 1 ? brass : green,
        1,
        n,
        0,
        tau,
      )
      f.box(s * 1.512, 0, D - 0.196, 0.149, 3.031, 0.186, gilt, 1)
      f.box(0, s * 1.494, D - 0.196, 3.16, 0.135, 0.181, gilt, 1)
    }
    for (let j = 0; j < 12; j++) {
      const a = (tau * (j + 0.5)) / 12
      const u = face(a, 1.403, D - 0.04),
        v = face(a, 1.403, D + 0.071)
      f.beam(u, v, 0.054, brass, 1)
    }
    for (let s of [-1, 1])
      for (let t of [-1, 1]) {
        const a = PI * 0.25 * t + (s < 0 ? PI : 0)
        f.beam(face(a, 1.423, D - 0.137), face(a, 2.113, D - 0.137), 0.087, brass, 1)
        if (f.detail) f.beam(face(a, 1.438, D - 0.159), face(a, 1.794, D - 0.159), 0.162, green, 7)
      }
    f.origin(...old)
  }
  const glassLevels = [
    [-2.167, 0.241],
    [-2.162, 1.419, brass, 1],
    [-2.127, 1.533, gilt, 1],
  ]
  for (let j = 0; j < 27; j++) {
    const y = (j - 13.5) * 0.153
    const r = 1.037 + 0.068 * y * y
    glassLevels.push([y, r - 0.167, opal, 80], [y + 0.048, r, sky, 80], [y + 0.143, r - 0.147, sky, 80])
  }
  glassLevels.push([2.121, 1.474, brass, 1], [2.144, 1.523, gilt, 1], [2.167, 0.023, night, 1])
  f.turned(0, 0, 0, glassLevels, f.detail ? 40 : 16)
  for (let s of [-1, 1]) {
    f.tube(0, s * 2.053 - 0.047, 0, 1.511, 0.093, brass, 1, n)
    for (let j of [-1, 0, 1]) {
      f.beam([s * 1.739, -1.593, j * 1.064], [s * 1.739, 1.593, j * 1.064], 0.103, gilt, 1)
      for (let k of [-1, 1]) {
        f.beam([s * 1.739, k * 1.593, j * 1.064], [s * 1.091, k * 2.127, j * 0.846], 0.094, brass, 1)
      }
    }
  }
}
function drum(f) {
  const n = f.near ? 80 : f.mid ? 48 : 20
  const h = gallery
  f.turned(
    0,
    h,
    0,
    [
      [0, 3.358],
      [0.136, 3.358, green, 7],
      [0.177, 3.301, gilt, 1],
      [0.871, 3.301, 0x204749, 7],
      [0.978, 3.383, green, 1],
      [1.026, 3.417, brass, 1],
      [1.118, 3.417, green, 50],
      [1.135, 0, night, 7],
    ],
    n,
  )
  f.turned(
    0,
    h + 1.127,
    0,
    [
      [0, 1.215],
      [0.137, 1.275, gilt, 1],
      [0.229, 1.177, night, 50],
      [0.306, 1.69, gilt, 1],
      [0.392, 1.723, iron, 7],
      [0.448, 0.93, brass, 1],
    ],
    n,
  )
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12,
      r = 3.176
    const old = f.pivot(...polar(a, r, h), a)
    f.tube(0, 0.938, 0, 0.096, 5.423, green, 50, f.detail ? 12 : 6)
    if (f.mid) {
      f.tube(0, 1.112, 0, 0.163, 0.243, gilt, 1, 12, 0.134)
      f.tube(0, 5.98, 0, 0.114, 0.277, brass, 1, 12, 0.193)
      f.box(0, 0.538, 0.115, 0.122, 0.803, 0.19, green, 7)
      if (f.detail) for (let y of [1.166, 1.372, 5.921, 6.172]) f.tube(0, y, 0, 0.146, 0.046, gilt, 1, 10)
    }
    f.origin(...old)
    if (f.mid) {
      const p = (k, y) => polar((k * tau) / 12, r, h + y)
      f.beam(p(j, 3.783), p(j + 1, 6.117), 0.036, brass, 1)
      f.beam(p(j, 3.783), p(j + 1, 1.238), 0.036, green, 7)
      for (let k of [1.646, 5.55]) f.beam(p(j, k), p(j + 1, k), 0.046, green, 7)
    }
  }
  if (f.detail) {
    // Machined teeth, access plates and lubrication ports.
    for (let j = 0; j < 84; j++) {
      const a = (j * tau) / 84
      const old = f.pivot(...polar(a, 1.256, h + 1.23), a)
      f.box(0, 0, 0, 0.052, 0.159, 0.171, brass, 1)
      f.origin(...old)
    }
    for (let j = 0; j < 24; j++) {
      const a = ((j + 0.5) * tau) / 24
      const old = f.pivot(...polar(a, 3.301, h + 0.537), a)
      f.box(0, 0, 0, 0.723, 0.548, 0.067, green, 50)
      f.box(0, 0, 0.041, 0.633, 0.477, 0.037, night, 7)
      for (let s of [-1, 1]) f.box(0.242 * s, 0.183, 0.077, 0.038, 0.034, 0.046, gilt, 1)
      if (j % 4 === 0) {
        for (let i = 0; i < 4; i++) f.box(0, 0.156 - 0.103 * i, 0.076, 0.483, 0.057, 0.057, teal, 1)
      } else if (j % 4 === 2) {
        roundel(f, 0, 0, 0.084, 0.18, 0x182837, 1, 18)
        f.arc(0, 0, 0.073, 0.156, 0.156, 0.031, 0.059, gilt, 1, 24, 0, tau)
        for (let k = -1; k <= 1; k++) f.box(0.079 * k, 0, 0.134, 0.016, 0.261, 0.021, brass, 1)
      }
      f.origin(...old)
    }
    for (let s of [-1, 1]) {
      const a = PI * 0.5 * s
      const old = f.pivot(...polar(a, 3.429, h + 0.543), a)
      f.box(0, 0.034, 0, 1.516, 0.392, 0.086, brass, 1)
      panel(f, s === 1 ? 70 : 69, 0, 0.037, 0.05, 1.466, 0.341)
      f.origin(...old)
    }
  }
}
function crown(f) {
  const n = f.detail ? 80 : f.mid ? 48 : 24
  const y = gallery + 6.178
  f.turned(
    0,
    y,
    0,
    [
      [0, 0],
      [0, 3.528, 0x244746, 7],
      [0.071, 3.604, gilt, 1],
      [0.221, 3.604, green, 7],
      [0.263, 3.482, brass, 1],
      [0.379, 3.466, night, 7],
      [0.516, 3.79, green, 7],
      [0.65, 3.778, brass, 1],
      [0.69, 3.678, teal, 7],
      [1.083, 3.314, teal, 7],
      [1.249, 3.217, 0x519a88, 7],
    ],
    n,
  )
  f.dome(0, y + 1.147, 0, 3.237, 2.833, 0x418075, 7, n, f.detail ? 21 : f.mid ? 10 : 5)
  if (f.mid) {
    for (let i = 0; i < 20; i++) {
      const a = (tau * i) / 20,
        p = (t) => polar(a, 3.25 * cos(t), y + 1.147 + 2.847 * sin(t))
      const count = f.detail ? 16 : 7
      for (let j = 0; j < count; j++)
        f.beam(p((j * 1.44) / count), p(((j + 1) * 1.44) / count), 0.061, i % 4 ? 0x285159 : brass, 7)
    }
    for (let j = 0; j < 36; j++)
      f.beam(
        polar((tau * j) / 36, 3.428, y + 0.044),
        polar((tau * j) / 36, 3.77, y + 0.51),
        0.093,
        night,
        7,
      )
  }
  f.turned(
    0,
    y + 3.753,
    0,
    [
      [0, 0.765],
      [0.146, 0.806, green, 7],
      [0.227, 0.784, gilt, 1],
      [0.296, 0.68, teal, 7],
      [0.798, 0.618, night, 7],
      [0.861, 0.727, gilt, 1],
      [1.119, 0.497, green, 7],
      [1.366, 0.119, teal, 7],
      [2.471, 0.052, brass, 1],
      [2.733, 0.028, iron, 1],
    ],
    f.mid ? 32 : 12,
  )
  f.tube(0, y + 6.466, 0, 0.177, 0.214, 0xe54021, 81, 10, 0.126)
  f.light(0, y + 6.616, 0, 2.382, 0xff5531)
  f.tube(0, y + 6.628, 0, 0.031, 1.261, iron, 1, 6, 0.011)
  if (f.detail) {
    for (let j = 0; j < 5; j++) f.tube(0, y + 4.131 + j * 0.086, 0, 0.726, 0.026, teal, 7, 32, 0.633)
  }
}
export function lanternRoom(add) {
  const lamp = pose(beacon.x, focalPlane, beacon.z)
  const unit = [pose(beacon.x, beacon.foot, beacon.z)]
  add('watch-room', drum, unit, [11, 34, 228, 3013], [3, 17, 95, 2094])
  add('watch-domes', crown, unit, [47, 427, 5686], [23, 165, 4612])
  add('optic', rotator, [lamp], [9, 28, 176, 3859], [0, 9, 75, 2374], { active: true, noCast: true })
  const pair = [0, PI].map((a) => pose(lamp.x, lamp.y, lamp.z, a))
  add('beam', shaftModel, pair, [626, 3683], [337, 2624], {
    active: true,
    noCast: true,
    fogLight: true,
    order: 4.01,
  })
  return (t, day) => {
    const a = (lamp.phase = flash(t))
    lamp.c = pair[0].c = cos(a)
    lamp.s = pair[0].s = sin(a)
    pair[1].s = -lamp.s
    pair[1].c = -lamp.c
    pair[0].hidden = pair[1].hidden = day > 0.971
  }
}
