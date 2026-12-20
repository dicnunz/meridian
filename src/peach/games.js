import { tau } from './bearings.js'
import { stalls } from './sites.js'
import { item } from './wares.js'
import { ink as C, finish as M, inc } from './iron.js'
import {
  hoop,
  wire,
  cap,
  skin,
  front,
  recede,
  rise,
  stop,
  height,
  paper,
  rubber,
  dance,
  marks,
} from './throw.js'
const { sin, cos, PI, max } = Math
const g = M.brass,
  b = C.brass,
  k = C.gold,
  r = C.red,
  i = C.cream,
  w = C.white
const rack = 1.031
function plinth(F, darts) {
  F.box(0, 0.63, -0.071, 3.962, 0.796, 3.514, C.wood, M.wood)
  F.box(0, 1.011, 0.077, 3.994, 0.036, 3.424, darts ? C.cobalt : C.spruce, M.velvet)
  for (let s of [-1, 1]) {
    const x = 2.253 * s
    F.box(x, 0.604, -1.189, 0.683, 0.86, 0.61, C.oak, M.wood)
    for (let j = 0; j < 3; j++) {
      let y = rack - 0.037 + j * 0.612
      F.box(x, y, -1.166, 0.658, 0.074, 0.543, C.wood, M.wood)
      if (F.relief) {
        F.box(x, y, -0.889, 0.681, 0.061, 0.033, k, g)
        F.beam([x, y, -1.141], [x, y - 0.171, -1.539], 0.037, b, g)
      }
    }
    F.box(x, 1.898, -1.523, 0.676, 1.881, 0.213, C.deep, M.velvet)
    if (F.relief) F.box(x, 2.805, -1.319, 0.791, 0.093, 0.52, b, g)
  }
  if (!F.relief) return
  for (let s of [-1, 1]) {
    const x = s * 1.917
    F.beam([x, 1.029, paper + 0.025], [x, 2.814, paper + 0.025], 0.074, b, g)
    F.bulbs(
      [x, 1.047, paper + 0.087],
      [x, 2.768, paper + 0.087],
      F.joinery ? 12 : 8,
      0.054,
      C.bulb,
      3,
      0.875,
      s * 0.11,
    )
    F.box(x, 1.084, 0.089, 0.042, 0.12, 3.247, b, g)
    F.rod([s * 2.408, 1.773, 1.788], [s * 2.408, 2.062, 1.824], 0.035, C.wood, M.wood, 8, false)
    for (let j = 0; j < 3; j++) F.tube(s * 2.324, 1.144 + j * 0.114, 1.861, 0.112, 0.129, i, 0, 12, 0.072)
  }
}
function glassCourt(F) {
  plinth(F, false)
  for (let j = 0; j < 3; j++) {
    let v = front - j * recede,
      y = stop + j * rise,
      h = y - 0.976
    F.box(0, y - 0.5 * h, v, 3.856, h, recede, w, M.tint)
    F.box(0, y - 0.021, v + 0.414, 3.861, 0.041, 0.058, C.wood, M.wood)
    if (!F.relief) continue
    F.box(0, y - 0.026, v + 0.437, 3.867, 0.036, 0.024, b, g)
    F.box(0, y - 0.096, v + 0.426, 3.86, 0.035, 0.04, i)
    F.bulbs(
      [-1.791, y - 0.063, v + 0.464],
      [1.791, y - 0.063, v + 0.464],
      F.joinery ? 25 : 14,
      0.027,
      C.honey,
      2,
      0.497,
      j * 0.43,
    )
    if (F.joinery)
      for (let k = -4; k <= 4; k++) F.box(0.438 * k, y - 0.073, v + 0.432, 0.011, 0.102, 0.022, i)
  }
  F.box(0, 2.089, -1.678, 3.772, 1.455, 0.23, C.claret, M.velvet)
  const n = F.joinery ? 58 : F.relief ? 28 : 12
  // Printed rays and bevelled sun at the far side of the bottle deck.
  for (let j = 0; j < 19; j++) {
    let x = (j - 9) * 0.211
    F.quad(
      [x * 0.07, 1.472, -1.551],
      [(x + 0.066) * 0.07, 1.472, -1.551],
      [x + 0.084, 2.809, -1.551],
      [x, 2.809, -1.551],
      C.red,
      M.velvet,
    )
  }
  F.ring([0, 2.263, -1.53], 0.275, 0.304, k, g, n)
  F.ring([0, 2.263, -1.536], 0, 0.244, b, M.brassLit, n)
  if (F.relief)
    for (let j = 0; j < 22; j++) {
      let s = sin((tau * j) / 22),
        c = cos((tau * j) / 22)
      F.bulb([0.347 * s, 2.263 + 0.347 * c, -1.52], 0.043, C.bulb, 2, 0.843, j / 22)
    }
}
function balloonCourt(F) {
  plinth(F, true)
  F.box(0, 1.917, paper - 0.119, 3.831, 1.758, 0.238, 0x954028, M.wood)
  if (!F.relief) return
  for (let j = 0; j < 14; j++) {
    F.box((j - 6.5) * 0.271, 1.91, paper, 0.266, 1.693, 0.017, j % 2 ? 0x80411f : 0x884523, M.wood)
    if (F.joinery)
      for (let y of [1.117, 2.714])
        F.rod(
          [(j - 6.5) * 0.271, y, paper],
          [(j - 6.5) * 0.271, y, paper + 0.019],
          0.012,
          C.nickel,
          M.steel,
          7,
        )
  }
  for (let y of [1.08, 2.729]) {
    F.box(0, y, paper + 0.021, 3.839, 0.071, 0.059, k, g)
    F.bulbs(
      [-1.84, y, paper + 0.052],
      [1.84, y, paper + 0.052],
      F.joinery ? 27 : 17,
      0.044,
      C.bulb,
      2,
      0.614,
    )
  }
  F.box(0, 1.019, 0.144, 3.713, 0.046, 3.584, C.claret, M.velvet)
}
function bottle(F, gold) {
  const high = F.joinery,
    mid = F.relief
  const tint = gold ? M.brassLit : M.cloudTint
  const glass = gold ? C.gold : w
  const n = high ? 21 : mid ? 11 : 6
  if (!mid) {
    F.spin(
      [0, 0, 0],
      [
        [0, skin],
        [0.257, skin],
        [0.319, cap],
        [height, cap],
      ],
      glass,
      tint,
      n,
    )
    return
  }
  F.spin(
    [0, 0, 0],
    [
      [0, 0.071],
      [0.011, 0.085],
      [0.038, skin],
      [0.059, skin],
      [0.062, skin, i],
      [0.163, skin, i],
      [0.17, skin, b, g],
      [0.217, skin],
      [0.231, 0.085],
      [0.256, 0.071],
      [0.284, 0.047],
      [0.311, 0.035],
      [0.37, 0.03],
      [0.391, 0.031],
      [0.394, 0.035, b, g],
      [0.407, 0.035, i],
      [0.417, 0.031],
      [0.421, cap],
      [0.438, cap],
      [height, 0.033],
      [height, 0.024, C.ivory],
      [0.403, 0.022, C.claret],
      [0.395, 0, C.black],
    ],
    glass,
    tint,
    n,
  )
  F.ring([0, 0.115, 0.089], 0, 0.04, C.spruce, M.paint, 16)
  if (gold) F.bulb([0, 0.374, 0.057], 0.036, C.honey, 3, 0.892)
  if (!high) return
  F.ring([0, 0.115, 0.09], 0.037, 0.039, b, g, 21)
  medal(F, [0, 0.115, 0.092], 0.033, k)
  for (let j = 1; j <= 3; j++) {
    F.rim([0, 0.318 + j * 0.013, 0], 0.034, 0.002, C.ivory, g, 16, 4, 0, tau, 'y')
  }
  // Strong softbox reflections on the shoulder are baked into a
  // narrow strip of enamel so the glass still reads at night.
  F.rod([-0.031, 0.239, 0.075], [-0.019, 0.29, 0.037], 0.003, C.ivory, M.lit, 5, false)
  F.rod([0.011, 0.294, 0.037], [0.01, 0.354, 0.03], 0.0017, C.cream, M.lit, 5, false)
}
function medal(F, p, r, col) {
  const at = (j, u = 0) => {
    const a = (j * PI) / 5,
      d = j % 2 ? 0.421 : 1
    return inc(p, d * r * sin(a), r * d * cos(a), u)
  }
  for (let j = 0; j < 10; j++) F.quad(p, at(j), at(j + 1), p, col, M.brassLit, 0.73 * r, r)
}
function balloon(F, gold) {
  const n = F.joinery ? 24 : F.relief ? 14 : 7
  const k = F.joinery ? 13 : F.relief ? 8 : 5
  F.ellipsoid([0, 0, 0], rubber, rubber / 0.887, rubber / 1.07, w, M.cloudTint, n, k)
  if (gold) medal(F, [0, 0, rubber / 1.07 + 0.004], 0.119, 0x9c1721)
  if (!F.relief) return
  F.rod([0, -0.237, 0], [0, -0.177, 0], 0.027, w, M.tint, 8, true, 0.009)
  F.rod([0, -0.216, 0], [0, -0.271, -0.187], 0.004, C.cream, 0, 5, false)
  F.ellipsoid(
    [-0.069, 0.103, 0.141],
    0.032,
    0.016,
    0.009,
    C.white,
    M.lit,
    10,
    5,
    -PI * 0.5,
    PI * 0.5,
    0.498,
  )
  if (!F.joinery) return
  F.ellipsoid([-0.046, 0.129, 0.134], 0.011, 0.009, 0.013, C.white, M.lit, 9, 5)
  F.rim([0, -0.213, 0], 0.021, 0.005, C.gold, g, 12, 4, 0, tau, 'y')
}
function ring(F) {
  const n = F.joinery ? 55 : F.relief ? 24 : 13
  F.rim([0, 0, 0], hoop, wire, w, M.cloudTint, n, F.joinery ? 10 : 5, 0, tau, 'y')
  if (F.relief)
    for (let j = 0; j < 4; j++) {
      const d = j * PI * 0.5
      F.rim([0, 0, 0], hoop, wire + 0.0009, C.cream, M.velvet, 5, 6, d, d + 0.346, 'y')
      if (F.joinery) F.rim([0, 0, 0], hoop, wire + 0.0017, k, g, 2, 6, d + 0.126, d + 0.204, 'y')
    }
}
function dart(F) {
  const n = F.joinery ? 12 : 6
  F.rod([0, 0, 0], [0, 0, 0.106], 0.001, C.nickel, M.steel, n, false, 0.009)
  F.rod([0, 0, 0.1], [0, 0, 0.224], 0.021, b, g, n, false, 0.018)
  F.rod([0, 0, 0.216], [0, 0, 0.379], 0.012, C.steel, M.steel, n, false, 0.008)
  for (let j = 0; j < 4; j++) {
    const q = (tau * j) / 4
    const p = (r, z) => [r * cos(q), r * sin(q), z]
    F.quad(p(0, 0.254), p(0.051, 0.301), p(0.052, 0.382), p(0, 0.358), w, M.tint, 0.093, 0.054)
    if (F.relief) F.beam(p(0.052, 0.311), p(0.052, 0.38), 0.006, k, g)
  }
  if (F.joinery) for (let j = 0; j < 5; j++) F.rim([0, 0, 0.123 + 0.016 * j], 0.02, 0.003, b, g, 12, 4)
}
function streamer(F) {
  F.quad(
    [-0.014, -0.024, 0],
    [0.014, -0.024, 0],
    [0.014, 0.024, 0.01],
    [-0.014, 0.024, 0.01],
    w,
    M.cloudTint,
    0.028,
    0.048,
  )
}
function set(q, o, x, y, z, yaw = 0, tilt = 0) {
  o.x = q.x + x * q.c + z * q.s
  o.y = q.y + y
  o.z = q.z + z * q.c - x * q.s
  o.c = cos(yaw + q.a)
  o.s = sin(yaw + q.a)
  o.tilt = tilt
}
export function playPlan(add) {
  const glass = stalls[4],
    stars = stalls[5]
  add('glass', glassCourt, [glass], [9, 21, 74], [7, 14, 47])
  add('stars', balloonCourt, [stars], [9, 21, 74], [7, 14, 47])
  const bottles = marks(false),
    balloons = marks(true)
  const object = (q, m) => item(q, m.x, m.y, m.z, m.ink)
  const necks = bottles.map((m) => item(glass, m.x, m.y - height, m.z, m.ink))
  const rounds = balloons.map((m) => object(stars, m))
  for (let v of [false, true]) {
    add(
      v ? 'brassBottle' : 'bottle',
      (F) => bottle(F, v),
      necks.filter((_, i) => bottles[i].valuable === v),
      [6.11, 13, 37],
      [4.492, 9.426, 27],
    )
    add(
      v ? 'balloonStar' : 'balloon',
      (F) => balloon(F, v),
      rounds.filter((_, i) => balloons[i].valuable === v),
      [6.812, 15, 45],
      [5.624, 9.41, 27],
    )
  }
  const colours = [0xd73221, 0x006392, 0x079185, 0xe14586, 0xff7129, 0x8655aa]
  const throwing = Array.from({ length: 5 }, (_, j) => item(glass, 0, 0, 0, colours[j]))
  const arrows = Array.from({ length: 6 }, (_, j) => item(stars, 0, 0, 0, colours[j]))
  const bits = Array.from({ length: 132 }, (_, j) => item(stars, 0, 0, 0, j % 3 ? colours[j % 6] : k))
  add('ring', ring, throwing, [6.3, 13, 28], [5.6, 10, 17])
  add('dart', dart, arrows, [6.3, 13, 28], [5.6, 10, 17])
  add('bits', streamer, bits, [0, 0, 27], [0, 0, 19], { noCast: true })
  function aim(slot, t) {
    const c = slot?.index === 4 ? slot : null,
      other = slot?.index === 5 ? slot : null
    const list = other?.list || balloons
    let pieces = 0
    for (let m of list) {
      if (!other) dance(m, t)
      let o = rounds[m.id]
      o.hidden = !!m.hits
      if (!o.hidden) {
        set(stars, o, m.x, m.y, m.z)
        continue
      }
      const age = other.now - m.cleared
      if (age < 0 || age > 0.909) continue
      for (let j = 0; j < 22; j++) {
        let q = bits[pieces++]
        const a = j * 2.3914 + m.id,
          rate = 0.814 + 0.818 * cos(4.665 * j)
        const dx = sin(a) * rate,
          dz = cos(a) * rate
        const x = m.x + dx * age
        const y = m.y + (1.663 + sin(a * 3.047)) * age - 4.83 * age * age
        const z = m.z + (0.464 + Math.abs(dz)) * age
        q.hidden = y < 1.094 || Math.abs(x) > 1.937 || y > 2.923
        set(stars, q, x, y, z, age * dx * 28 + a, age * rate * 11)
        q.scale = max(0.031, (1 - age / 0.912) * 1.372)
      }
    }
    while (pieces < bits.length) bits[pieces++].hidden = true
    for (let j = 0; j < 6; j++) {
      let a = arrows[j]
      let d = other?.shots[j]
      if (d) set(stars, a, d.x, d.y, d.z, d.yaw, d.pitch)
      else set(stars, a, -1.471 + j * 0.101, 1.201, 1.757, -0.18, 0.741)
      if (j >= 5) continue
      a = throwing[j]
      const s = c?.shots[j]
      if (s) set(glass, a, s.x, s.y, s.z, s.yaw, s.pitch)
      else set(glass, a, -1.348, 1.052 + j * 0.0361, 1.782, 0.217 * j, 0)
    }
  }
  aim(null, 0)
  return aim
}
