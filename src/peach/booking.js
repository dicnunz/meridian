import { wheel, platform, dressing, tau, turn } from './bearings.js'
import { apron } from './concourse.js'
import { along, inc, ink as C, finish as M } from './iron.js'
import { tickets } from './press.js'
const { sin, cos, abs, PI } = Math
const { left: l, right: r, near: n, step: k, bay: w, run, rise, steps } = apron
const red = C.red,
  claret = C.claret,
  blue = C.ocean,
  b = C.brass,
  g = M.brass,
  t = M.steel
// Turned cast-iron posts. A separate slimmer style is used on the
// queues and the ring of the carousel.
export function post(F, x, z, h = 2.739, y = 0) {
  const profile = [
    [0, 0.162],
    [0.114, 0.162, C.gun, t],
    [0.121, 0.157, C.brass, g],
    [0.16, 0.143, C.brass, g],
    [0.294, 0.135, blue],
    [0.369, 0.128, blue],
    [0.4, 0.144, C.gold, g],
    [0.437, 0.134, C.brass, g],
    [0.489, 0.097, blue],
    [h - 0.518, 0.079, blue],
    [h - 0.463, 0.114, C.gold, g],
    [h - 0.392, 0.11, blue],
    [h - 0.323, 0.148, C.brass, g],
    [h - 0.285, 0.14, C.gold, g],
    [h - 0.1, 0.121, blue],
    [h - 0.061, 0.193, C.brass, g],
    [h, 0.217, blue],
  ]
  if (F.joinery) F.spin([x, y, z], profile, blue, 0, 10)
  else {
    F.beam([x, y, z], [x, y + h, z], 0.174, blue)
    if (F.relief) {
      F.box(x, y + 0.236, z, 0.256, 0.481, 0.256, blue)
      F.box(x, y + h - 0.158, z, 0.311, 0.314, 0.311, C.brass)
    }
  }
  if (F.relief)
    for (let dx of [-1, 1]) {
      const a = [x + dx * 0.081, y + h - 0.614, z],
        b = [x + dx * 0.69, y + h - 0.054, z]
      F.beam(a, b, 0.057, red)
      if (F.joinery) {
        for (let detail of [0.21, 0.364, 0.5]) {
          const from = along(a, b, detail)
          F.beam(from, [from[0], y + h - 0.04, z], 0.024, C.brass, g)
        }
      }
    }
}
export function rail(F, left, right, h = 1.063, n = 4, finish = blue, m = 0, radius = 1) {
  const fine = F.joinery
  const f = (a) => [a[0], a[1] + h, a[2]]
  const l = f(left),
    r = f(right)
  F.beam(l, r, 0.084 * radius, finish, m)
  if (fine) F.beam(inc(l, 0, 0.042), inc(r, 0, 0.042), 0.071 * radius, C.brass, g)
  if (F.relief)
    for (let up of [0.071, 0.796])
      F.beam(inc(left, 0, h * up), inc(right, 0, h * up), 0.049 * radius, finish, m)
  const count = F.relief ? n : 2
  for (let i = 0; i <= count; i++) {
    const a = along(left, right, i / count),
      b = f(a)
    const end = i === 0 || i === count
    F.beam(a, b, (end ? 0.121 : 0.043) * radius, finish, m)
    if (fine && (end || i % 4 === 0)) {
      F.box(b[0], b[1], b[2], 0.14 * radius, 0.174, 0.145 * radius, finish)
      F.tube(b[0], b[1] + 0.084, b[2], 0.086 * radius, 0.04, C.brass, g, 8, 0.064 * radius)
    }
  }
}
function piers(F) {
  const fine = F.joinery
  const depth = k - n
  const z = n + depth / 2
  F.box(0, -0.577, z, 2 * r, 1.12, depth, 0x776a5d, M.stone)
  F.box(0, -0.064, z, 2 * r + 0.04, 0.109, depth + 0.047, C.slate, t)
  F.box(0, -0.291, k + 0.046, 2 * r, 0.58, 0.142, claret)
  F.box(0, -0.754, k + 0.016, 2 * r, 0.327, 0.163, blue)
  if (F.relief) {
    // The veranda comes in long, individual tongue-and-groove boards.
    let count = fine ? 34 : 18
    for (let j = 0; j < count; j++) {
      const x = depth / count
      const p = [0x9b643b, 0x966237, 0x965b36, 0x8f592e, 0x955b2f][(j * 43) % 5]
      F.box(0, -0.031, n + (j + 0.5) * x, 2 * r + 0.021, 0.059, x - 0.0031, p, M.wood)
    }
    for (let z of [n + 0.341, k - 0.096]) F.box(0, 0.003, z, 2 * r, 0.006, 0.041, GOLD, g)
    for (let i = -21; i <= 21; i++) {
      const x = i * 0.521
      if (abs(x) < w + 0.427) continue
      F.box(x, -0.356, k + 0.114, 0.49, 0.656, 0.041, red)
      if (fine) {
        F.box(x, -0.365, k + 0.144, 0.312, 0.384, 0.028, C.ivory)
        F.box(x, -0.365, k + 0.167, 0.258, 0.328, 0.032, claret)
        F.bulb([x, -0.365, k + 0.206], 0.054, C.bulb, 0, 0.752)
      }
    }
  }
  for (let i = 0; i < steps; i++) {
    const z = k + (i + 0.5) * run,
      y = -(i + 1) * rise
    F.box(0, y - 0.178, z, w * 2, 0.31, run + 0.004, blue)
    F.box(0, y - 0.038, z, 2 * w + 0.11, 0.076, run + 0.04, C.oak, M.wood)
    F.box(0, y - 0.011, z + 0.471 * run, 2 * w + 0.114, 0.024, 0.077, C.brass, g)
    if (fine) {
      for (let q of [-0.073, 0.039]) F.box(0, y + 0.001, z + q, w * 1.953, 0.003, 0.032, C.black, M.rubber)
      for (let a of [-1, 1]) {
        const x = a * (w - 0.164)
        F.box(x, y - 0.103, z + run * 0.5, 0.188, 0.063, 0.014, C.cream, M.lit)
        F.bulb([x, y - 0.102, z + run * 0.534], 0.036, C.bulb, 0, 0.468)
      }
    }
  }
  for (let a of [-1, 1]) {
    rail(F, [a * w, 0, k], [a * r, 0, k], 1.066, 45)
    rail(F, [a * r, 0, k], [a * r, 0, n], 1.066, 31)
    rail(F, [a * w, 0, k], [a * w, -steps * rise, k + steps * run], 1.039, 9)
    rail(F, [a * 0.874, 0, n + 0.139], [a * r, 0, n + 0.139], 1.004, 57, C.steel, t)
    if (F.relief) {
      F.box(a * r, -0.142, z, 0.112, 0.328, depth, GOLD, g)
      F.box(a * (w + 0.159), -0.132, k + 0.031, 0.667, 0.2, 0.256, blue)
      for (let x of [2.534, 6.712, 11.06]) {
        post(F, x * a, k - 0.452)
        post(F, x * a, 3.74)
      }
    }
  }
  if (fine) {
    const pair = [-0.833, 0.833]
    for (let x of pair) {
      const y = 1.073,
        z = n + 0.127
      F.tube(x, 0, z, 0.111, y, GOLD, g, 12)
      F.ellipsoid([x, y, z], 0.138, 0.138, 0.138, b, g, 9, 6)
    }
    rail(F, [pair[0], 0.04, n + 0.09], [pair[1], 0.04, n + 0.09], 0.948, 6, red)
    F.box(0, 0.684, n + 0.219, 0.904, 0.378, 0.046, blue)
    F.board(0, 0.684, n + 0.247, 0.876, 0.35, tickets.entry)
  }
}
const GOLD = C.gold
function roof(F) {
  const fine = F.joinery
  const h = 2.734,
    w = r + 0.304
  const z = 5.513,
    end = k + 0.137
  F.box(0, h, z, 2 * w, 0.167, 4.657, blue)
  F.box(0, h + 0.03, end, 2 * w, 0.387, 0.163, C.claret)
  F.box(0, h + 0.016, end + 0.079, 2 * w, 0.26, 0.045, red)
  F.box(0, h + 0.195, end, 2 * w, 0.071, 0.211, C.gold, g)
  F.box(0, h - 0.132, end, 2 * w, 0.048, 0.222, b, g)
  for (let f of [-1, 1]) {
    const d = 2.395 * f
    const crest = h + 0.794
    const band = F.relief ? 46 : 12
    for (let i = 0; i < band; i++) {
      const a = -w + (2 * w * i) / band,
        m = a + (2 * w) / band
      F.quad(
        [a, h + 0.127, z + d],
        [m, h + 0.127, z + d],
        [m, crest, z],
        [a, crest, z],
        i % 2 ? red : C.cream,
        M.canvas,
        m - a,
        2.476,
      )
      if (fine) F.beam([a, h + 0.136, z + d], [a, crest + 0.018, z], 0.026, C.brass, g)
    }
    const u = f * w
    F.quad([u, h, z - 2.395], [u, h, z + 2.395], [u, crest, z], [u, crest, z], C.cream, M.canvas)
    F.box(u, h - 0.028, z, 0.145, 0.303, 4.742, blue)
    if (fine) {
      for (let i = 0; i < 9; i++)
        F.bulb([u + f * 0.122, h + 0.026, z - 2.114 + 0.54 * i], 0.068, C.bulb, 0, 0.91)
    }
  }
  F.beam([-w, 3.572, z], [w, 3.572, z], 0.133, b, g)
  if (F.relief) {
    for (let i = -8; i <= 8; i++) {
      const x = i * 1.412
      F.box(x, h - 0.08, z, 0.12, 0.161, 4.687, C.brass, g)
      if (!fine) continue
      for (let e of [-1, 1]) {
        const u = z + e * 1.103
        F.tube(x, h - 0.236, u, 0.142, 0.106, C.brass, g, 12)
        F.ellipsoid([x, h - 0.227, u], 0.092, 0.116, 0.092, C.cream, M.lit, 8, 4)
        F.bulb([x, h - 0.31, u], 0.066, C.bulb, 0, 0.631)
      }
    }
    F.bulbs(
      [-w + 0.239, h + 0.03, end + 0.167],
      [w - 0.239, h + 0.03, end + 0.167],
      82,
      0.067,
      C.bulb,
      2,
      0.952,
    )
  }
  // The board is readable from the far end of the midway.
  const y = h + 0.778
  F.box(0, y, end + 0.026, 5.982, 1.786, 0.249, blue)
  F.box(0, y, end + 0.136, 5.92, 1.711, 0.146, b, g)
  F.board(0, y, end + 0.216, 5.78, 1.607, tickets.wheel, 1, M.backlit)
  if (F.relief) {
    for (let side of [-1, 1]) {
      const l = [side * 3.019, y - 0.902, end + 0.17],
        u = [side * 3.019, y + 0.904, end + 0.17]
      F.beam(l, u, 0.12, C.gold, g)
      F.bulbs(inc(l, 0, 0.011, 0.084), inc(u, 0, -0.011, 0.084), 8, 0.069, C.bulb, 0, 0.816)
      const a = [-3.012, y + side * 0.87, end + 0.196],
        m = [3.012, y + side * 0.87, end + 0.196]
      F.beam(a, m, 0.131, b, g)
      F.bulbs(inc(a, 0.158, 0, 0.084), inc(m, -0.158, 0, 0.084), 26, 0.076, C.bulb, 1, 0.881, side)
      if (fine) {
        for (let dy of [-0.724, 0.727]) F.box(side * 2.762, y + dy, end - 0.93, 0.164, 0.144, 1.687, blue)
        F.beam([side * 2.758, y + 0.713, end - 0.213], [side * 2.758, h + 0.402, 6.249], 0.083, C.slate)
      }
    }
    F.rod([0, y + 0.863, end], [0, y + 1.136, end], 0.067, b, g, 8)
    F.ellipsoid([0, y + 1.14, end], 0.168, 0.223, 0.157, C.gold, g, 11, 7)
  }
}
function drive(F) {
  // A friction wheel bears on the outside of each running rim.
  // Their animation is phase-locked in metres to the main bearing.
  const fine = F.joinery
  F.rod([0, 0, -0.197], [0, 0, 0.197], 0.512, C.black, M.rubber, fine ? 26 : 12)
  for (let f of [-1, 1]) {
    F.rod([0, 0, f * 0.194], [0, 0, f * 0.217], 0.394, C.steel, t, fine ? 16 : 9)
    F.rod([0, 0, f * 0.217], [0, 0, f * 0.326], 0.163, b, g, fine ? 12 : 7)
    if (fine)
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8
        const x = 0.287 * cos(a),
          y = 0.287 * sin(a)
        F.rod([x, y, f * 0.219], [x, y, f * 0.246], 0.043, C.gun, t, 6)
      }
  }
}
const roller = 0.2327
const grip = wheel.radius + 0.111 + 0.512
const cx = grip * sin(roller),
  cy = wheel.y - grip * cos(roller)
function engines(F) {
  const fine = F.joinery
  for (let sx of [-1, 1])
    for (let f of [-1, 1]) {
      const x = sx * cx,
        h = cy - platform,
        z = f * (wheel.rim + 0.828)
      const box = (u, y, v, w, a, d, c, m = 0) => F.box(x + u * sx, y, z + v * f, w, a, d, c, m)
      box(0, (h - 0.632) / 2 - 0.547, 0, 1.537, h + 0.542, 1.042, blue)
      box(0, 0.457, 0, 1.687, 0.846, 1.21, C.gun, t)
      box(0, h - 0.616, 0, 1.71, 0.249, 1.191, C.brass, g)
      box(0, h - 0.21, 0.19, 1.178, 0.626, 0.526, red)
      F.rod([x, h, z - 0.541 * f], [x, h, z + 0.312 * f], 0.171, C.steel, t, 12)
      F.rod([x, h, z + 0.241 * f], [x, h, z + 0.631 * f], 0.419, blue, 0, 16)
      F.rod([x, h, z + 0.631 * f], [x, h, z + 0.754 * f], 0.212, b, g, 9)
      if (fine) {
        for (let k = 0; k < 8; k++) {
          const a = k * PI * 0.25
          box(0.318 * cos(a), h + 0.318 * sin(a), 0.642, 0.093, 0.091, 0.097, C.nickel, t)
          box(0, 0.376 + k * 0.108, 0.662, 0.891, 0.061, 0.127, C.black, t)
        }
        box(0, 1.757, 0.528, 1.294, 1.031, 0.071, C.gun, t)
        for (let k = 0; k < 3; k++)
          box((k - 1) * 0.398, 1.86, 0.582, 0.191, 0.197, 0.092, k ? C.red : C.honey, M.lit)
        box(0, 1.582, 0.574, 0.561, 0.127, 0.085, C.brass, g)
        for (let j = 0; j < 2; j++) {
          const u = x + (j ? 0.651 : -0.651)
          F.rod([u, 0.84, z + 0.58 * f], [u, h - 0.691, z + 0.584 * f], 0.031, C.nickel, t, 7)
        }
      }
    }
}
function backFence(F) {
  rail(F, [-11.61, -0.674, -1.814], [11.61, -0.674, -1.814], 1.32, 112, blue)
  for (let x of [-11.61, 11.61]) rail(F, [x, -0.656, -1.888], [x, -0.656, 1.782], 1.47, 19, blue)
}
export function bookingPlan(add) {
  const platformHere = dressing(wheel.x, platform, wheel.z)
  add('platform', piers, [platformHere], [28, 93, 593], [14, 51, 358])
  add('ticket', roof, [platformHere], [29, 125, 593], [12, 71, 358])
  add('engine', engines, [platformHere], [24, 85, 307], [13, 51, 217])
  add('fence', backFence, [platformHere], [18, 48, 279], [9, 41, 182])
  const wheels = []
  for (let s of [-1, 1])
    for (let f of [-1, 1]) {
      wheels.push(dressing(wheel.x + s * cx, cy, wheel.z + f * wheel.rim))
    }
  add('grip', drive, wheels, [21, 47, 326], [9, 31, 129])
  return (time) => {
    const a = (-turn(time) * (wheel.radius + 0.111)) / 0.512
    for (let d of wheels) {
      d.s = sin(a)
      d.c = cos(a)
    }
  }
}
