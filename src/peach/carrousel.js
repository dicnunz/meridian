import { dressing, roundabout, tau } from './bearings.js'
import { inc, radial, ink as C, finish as M } from './iron.js'
import { tickets } from './press.js'
import { canopy, cornice, plane, ways, portrait } from './canopy.js'
import { mare, horsecolours } from './mares.js'
import { horseAt } from './riding.js'
import { post } from './booking.js'
const { PI, sin, cos, tan } = Math
export const entrance = 1.393 * PI
export const rim = 7.533
const red = C.red,
  ocean = C.ocean,
  cream = C.cream,
  b = C.brass,
  wine = C.claret,
  gold = C.gold,
  g = M.brass,
  t = M.steel
const plate = [0, 0, 0]
function deck(F) {
  const fine = F.joinery,
    medium = F.relief
  const d = roundabout.span
  const bands = [
    [-0.84, 8.299],
    [-0.429, 8.299, C.steel, M.stone],
    [-0.412, 8.314, b, g],
    [-0.39, 8.314, gold, g],
    [-0.386, 8.02, C.spruce],
    [-0.223, 8.02, C.spruce],
    [-0.192, 8.023, gold, g],
    [-0.189, 7.742, C.wood, M.wood],
    [-0.054, 7.742, ocean],
    [-0.024, 7.753, b, g],
    [-0.02, 7.541, C.oak, M.wood],
    [-0.087, 7.541, C.gun, t],
    [-0.112, 7.312, C.black],
  ]
  F.spin(plate, medium ? bands : [bands[0], bands[2], bands[5], bands[10]], ocean, 0, medium ? 84 : 42)
  if (!medium) return
  for (let j = 0; j < 56; j++) {
    let u = (j * tau) / 56
    if (j % 2 === 0) {
      const a = radial(8.016, u, -0.305)
      F.bulb(a, 0.038, C.bulb, 0, 0.621)
      if (fine) {
        F.rod(radial(8.012, u, -0.305), radial(8.036, u, -0.305), 0.06, cream, M.lit, 8)
      }
    }
    if (fine)
      for (let [r, y] of [
        [8.185, -0.386],
        [7.918, -0.187],
      ])
        F.beam(radial(r + 0.11, u, y), radial(r - 0.117, u, y), 0.008, C.slate)
  }
  // Four cast walk-through piers. The ticket board faces the
  // tangent path down to the Sun Wheel. Leave the central avenue open.
  for (let s of [-1, 1]) {
    const a = entrance + s * 0.31
    const [x, y, z] = radial(7.487, a, -0.013)
    F.origin(x, y, z, a)
    post(F, 0, 0, 3.236)
    F.origin(0, 0, 0)
  }
}
function gallery(F) {
  const fine = F.joinery,
    medium = F.relief
  const span = 4.297,
    y = 3.362
  F.box(0, y, 0, span, 0.94, 0.142, wine)
  F.box(0, y, 0.079, span - 0.08, 0.908, 0.089, b, g)
  F.board(0, y, 0.132, span - 0.158, 0.873, tickets.carousel, 1, M.backlit)
  for (let s of [-1, 1]) {
    F.box(s * 2.099, y - 0.529, -0.37, 0.172, 0.152, 0.912, ocean)
    F.box(s * 2.099, y + 0.452, -0.379, 0.172, 0.135, 0.92, b, g)
    if (medium) {
      F.bulbs([s * 2.126, y - 0.454, 0.146], [s * 2.126, y + 0.454, 0.146], 6, 0.044, C.bulb, 0, 0.651)
      F.bulbs([-2.012, y + s * 0.45, 0.172], [2.012, y + s * 0.45, 0.172], 22, 0.047, C.bulb, 2, 0.733)
    }
    if (fine) {
      F.tube(s * 2.083, y + 0.471, -0.021, 0.068, 0.342, b, g, 9, 0.038)
      F.ellipsoid([s * 2.083, y + 0.794, -0.021], 0.139, 0.174, 0.139, ocean, 0, 12, 8)
      F.bulb([s * 2.083, y + 0.939, -0.021], 0.076, C.bulb, 0, 1)
    }
  }
}
function promenade(F) {
  const fine = F.joinery,
    medium = F.relief
  const stock = [0x855338, 0x955034, 0x9f603e, 0xb47342, 0x9c5933, 0x9d602e]
  const d = medium ? 112 : 42
  // Form the wood deck in fitted radial boards.
  for (let j = 0; j < d; j++) {
    const a = (j * tau) / d,
      b = ((j + 1) * tau) / d
    if (!medium) {
      F.ring(plate, 0, 7.496, stock[j % 6], M.wood, 1, a, b)
      continue
    }
    const seg = fine ? 4 : 1
    const seam = 0.014 * (j % 2)
    for (let m = 0; m < seg; m++) {
      const inner = 1.72 + ((7.498 - 1.72) * m) / seg + (m ? seam : 0)
      const outer = 1.72 + ((7.498 - 1.72) * (m + 1)) / seg + (m + 1 === seg ? 0 : seam)
      F.quad(
        radial(inner, a),
        radial(outer, a),
        radial(outer, b),
        radial(inner, b),
        stock[(m * 37 + j * 13 + (j % 7)) % 6],
        M.wood,
        outer - inner,
        (b - a) * (inner + outer) * 0.5,
      )
    }
    if (fine) {
      F.beam(radial(1.983, a), radial(7.481, a), 0.006, C.gun, t)
      if (j % 2 === 0)
        for (let r of [3.174, 4.641, 6.067, 7.378])
          F.tube(...radial(r, a, 0.001), 0.012, 0.003, C.steel, t, 6)
    }
  }
  F.spin(
    plate,
    [
      [-0.171, 7.417],
      [-0.113, 7.496, C.wood, M.wood],
      [-0.077, 7.496, b, g],
      [-0.006, 7.496, red],
      [0.004, 7.496, b, g],
    ],
    red,
    0,
    d,
  )
  if (medium)
    for (let r of [2.15, 3.271, 5.188, 6.748, 7.194, 7.342]) {
      const h = r < 5 ? 0.049 : 0.024
      F.ring([0, 0.006, 0], r - h, r + h, r > 7.25 ? C.cream : b, g, d, 0, tau, 'y')
    }
  F.tube(0, 0, 0, 1.974, 3.62, C.spruce, 0, 28)
  const bands = [
    [0.0, 2.212],
    [0.114, 2.217, wine],
    [0.143, 2.222, gold, g],
    [0.154, 2.183, C.brass, g],
    [0.213, 2.141, ocean],
    [0.313, 2.152, C.cream],
    [0.412, 2.103, red],
    [0.433, 2.168, gold, g],
    [0.57, 2.147, wine],
    [0.611, 2.172, gold, g],
    [0.64, 2.131, C.brass, g],
    [0.646, 1.957, C.brass, g],
    [2.831, 1.957, ocean],
    [2.838, 2.157, C.brass, g],
    [2.961, 2.136, gold, g],
    [3.081, 2.283, red],
    [3.204, 2.377, wine],
    [3.296, 2.516, C.cream],
    [3.342, 2.627, C.brass, g],
    [3.489, 2.713, wine],
    [3.553, 2.742, gold, g],
    [4.61, 1.986, ocean],
    [4.962, 1.186, b, g],
  ]
  F.spin(
    plate,
    medium ? bands : [bands[0], bands[7], bands[11], bands[12], bands[16], bands[20]],
    red,
    0,
    medium ? 56 : 28,
  )
  if (medium) {
    for (let j = 0; j < 42; j++) {
      const a = (j * tau) / 42
      F.bulb(radial(2.201, a, 0.506), 0.044, C.bulb, 2, 0.763, j / 42)
      F.bulb(radial(2.412, a, 3.171), 0.062, C.bulb, 2, 0.853, j / 42)
    }
  }
}
// One bank of mechanical pipes, flanked by striped pillars.
function fluted(F) {
  const fine = F.joinery,
    mid = F.relief
  const left = -2.036 * tan(PI / ways)
  F.box(0, 1.756, 0, -left * 2.04, 2.247, 0.129, 0x183734, M.velvet)
  F.box(0, 1.757, 0.057, -left * 1.761, 2.084, 0.076, wine)
  if (!mid) {
    F.box(0, 1.831, 0.096, 0.68, 1.413, 0.164, b, g)
    return
  }
  for (let i = -3; i <= 3; i++) {
    let h = 0.983 + 0.511 * cos(0.594 * i),
      x = i * 0.096
    F.tube(x, 1.15, 0.166, 0.034, h, b, g, fine ? 11 : 6, 0.041)
    F.tube(x, 1.156 + h, 0.169, 0.038, 0.082, gold, g, fine ? 10 : 5, 0.046)
    if (fine) {
      F.tube(x, 1.103, 0.167, 0.032, 0.128, C.steel, t, 8, 0.017)
      F.box(x, 1.373, 0.205, 0.057, 0.045, 0.013, C.gun)
      F.box(x, 1.397, 0.212, 0.069, 0.008, 0.03, C.nickel, t)
      F.tube(x, 1.065, 0.167, 0.014, 0.13, C.nickel, t, 7)
    }
  }
  const n = fine ? 12 : 7
  F.spin(
    [left, 0, 0.053],
    [
      [0.471, 0.081],
      [0.713, 0.084, b, g],
      [0.746, 0.059, cream],
      [0.819, 0.072, b, g],
      [0.886, 0.058, gold, g],
      [2.563, 0.041, red],
      [2.715, 0.068, C.brass, g],
      [2.791, 0.06, cream],
      [2.94, 0.098, b, g],
    ],
    red,
    0,
    n,
  )
  if (fine) {
    const at = (i) => [left + 0.054 * sin(i * 0.842), 0.877 + i * 0.048, 0.055 + 0.054 * cos(i * 0.842)]
    for (let i = 0; i < 35; i++) F.beam(at(i), at(i + 1), 0.022, gold, g)
    for (let i = -3; i <= 3; i++) {
      F.box(i * 0.091, 1.111, 0.243, 0.082, 0.04, 0.086, C.cream)
    }
    for (let i = 0; i < 4; i++) F.bulb([left, 1.01 + 0.442 * i, 0.117], 0.034, C.bulb, 0, 0.812)
  }
  portrait(F, 0, 0.871, 0.207, 0.281, 0.179, fine ? 24 : 13, 0.021)
  F.box(0, 1.123, 0.222, 0.783, 0.084, 0.164, ocean)
}
function mast(F) {
  const high = F.joinery,
    medium = F.relief
  const tube = (y, r, h, c, m = g, n = high ? 12 : 7, end = r) => F.tube(0, y, 0, r, h, c, m, n, end)
  if (!medium) {
    F.box(0, 1.723, 0, 0.069, 3.446, 0.069, b, g)
    return
  }
  tube(0, 0.116, 0.047, C.steel, t)
  tube(0.046, 0.096, 0.118, b, g, 9, 0.083)
  tube(0.162, 0.082, 0.056, gold)
  tube(0.218, 0.047, 3.146, C.brass)
  tube(3.166, 0.083, 0.251, red, 0, 9, 0.139)
  tube(3.09, 0.061, 0.124, gold)
  if (high) {
    const p = (k) => radial(0.048, k * 0.5123, 0.241 + k * 0.0273)
    for (let i = 0; i < 103; i++) F.beam(p(i), p(i + 1), 0.013, C.cream)
    for (let s of [-1, 1]) F.tube(s * 0.078, 0.047, 0, 0.014, 0.017, C.gun, t, 6)
    tube(0.208, 0.059, 0.043, red, 0)
    tube(3.077, 0.08, 0.019, wine, 0)
  }
}
function mounts(F) {
  const high = F.joinery,
    medium = F.relief
  const step = tau / 28
  const rim = 7.274
  const depth = 3.421
  for (let i = 0; i < 28; i++) {
    const a = i * step,
      v = (i + 1) * step
    const join = radial(2.31, a, 3.313)
    const edge = radial(rim, a, depth)
    F.beam(join, edge, 0.114, red)
    if (medium) {
      F.beam(inc(join, 0, -0.076), inc(edge, 0, -0.076), 0.056, b, g)
      F.beam(join, radial(4.146, v, depth), 0.057, cream)
    }
    if (high) {
      F.bulbs(inc(join, 0, -0.141), inc(edge, 0, -0.141), 13, 0.049, C.bulb, 1, 0.541, i / 28)
    }
  }
  if (medium)
    for (let r of [6.379, 4.811, 3.026]) {
      F.spin(
        [0, depth - 0.134, 0],
        [
          [0, r - 0.114],
          [0.0, r, b, g],
          [0.22, r, red],
          [0.24, r + 0.04, gold, g],
        ],
        ocean,
        0,
        56,
      )
    }
}
export function carrousel(add) {
  const { x, y, z } = roundabout
  const flat = (x, y, z, a = 0, index = 0, ink, scale = 1) => ({
    ...dressing(x, y, z, a, ink, index),
    flat: true,
    scale,
  })
  const drum = flat(x, y, z),
    fixed = flat(x, y, z)
  const offset = (r, a, i, dy = 0) => flat(x + r * sin(a), y + dy, z + r * cos(a), a, i)
  const booths = [],
    columns = [],
    horses = [],
    bars = []
  for (let k = 0; k < ways; k++) {
    const a = (k * tau) / ways + entrance
    booths.push(offset(plane, a, k))
    columns.push(offset(2.005, a, k))
  }
  for (let j = 0; j < 28; j++) {
    const scale = j >= 14 ? 0.758 : 1
    horses.push(flat(x, y, z, 0, j, horsecolours[(j * 7 + 3) % horsecolours.length], scale))
    bars.push(flat(x, y, z, 0, j))
  }
  const sign = offset(8.001, entrance, 0)
  add('facade', cornice, booths, [9.46, 28, 411], [5.14, 17, 182])
  add('entry', gallery, [sign], [16, 48, 342], [8.5, 41, 191])
  add('crown', canopy, [fixed], [21, 68, 478], [11, 48, 297])
  add('stage', deck, [fixed], [18, 59, 384], [11, 29, 181])
  add('floor', promenade, [drum], [14, 49, 396], [8, 21, 217])
  add('riders', mounts, [drum], [12, 28, 162], [9, 17, 84])
  add('pipes', fluted, columns, [9.77, 21, 117], [6.1, 12, 67])
  add('pony', mare, horses, [5.131, 13.27, 163], [3.572, 9.12, 97])
  add('shaft', mast, bars, [5.627, 12.89, 195], [3.95, 8.45, 103])
  return (time) => {
    const angle = (time * tau) / roundabout.period
    drum.c = cos(angle)
    drum.s = sin(angle)
    for (let i = 0; i < ways; i++) {
      const a = angle + (i * tau) / ways
      const q = columns[i]
      q.c = cos(a)
      q.s = sin(a)
      q.x = x + q.s * 2.007
      q.z = z + q.c * 2.007
    }
    for (let i = 0; i < 28; i++) {
      const q = horseAt(time, i, horses[i])
      const b = bars[i]
      const reach = q.scale * 0.458
      b.c = q.c
      b.s = q.s
      b.x = q.x - reach * q.c
      b.z = q.z + reach * q.s
    }
  }
}
