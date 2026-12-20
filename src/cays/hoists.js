// A ship-to-shore gantry. The trolley rolls on two rails above the
// opening, with four falls paid out to the corners of a rigid spreader.
// The return travels above the highest stack on the coaster.
import { pose, streets } from './lots.js'
import { iron, pale, slate, gilt, red, cream, chalk, amber } from './joiner.js'
import { panel } from './placards.js'
import { ladder, handrail, freight } from './packet.js'
import { chrome, halo } from './shipwright.js'
import { roundel } from './towers.js'
import { railIn, railOut, flatbedY } from './capacity.js'
import { quay } from './book.js'
const { PI, min, max } = Math
const white = 0xffffff,
  coal = 0x1e292f,
  safety = 0xf2ae3c,
  primer = 0x8a3326
export const trolleyY = 36.258,
  sheaveY = 3.216
// Both halves of a shift are mirror images. Lock and unlock times have
// zero speed and acceleration. While an empty hook swings out to sea
// the consignment stays behind on the apron, independent of the lift.
export const travelY = 29.63
export const period = (o) => [152, 181, 147, 164][o.code]
export function stroke(o, t) {
  const phase = (t / period(o) + o.code * 0.2694) % 1
  const h = min(phase, 1 - phase) * 2
  const smooth = (x, y) => {
    const k = min(1, max(0, (h - x) / (y - x)))
    return k * k * k * (10 + k * (6 * k - 15))
  }
  const u = smooth(0.248, 0.479)
  const v = smooth(0.74, 0.931)
  const z = railIn + u * (railOut - railIn) + v * (22.158 + o.code * 0.328)
  const ship = smooth(0.937, 0.994)
  const carry =
    0.076 * (1 - smooth(0.006, 0.041)) + smooth(0.062, 0.233) - smooth(0.486, 0.674) + smooth(0.697, 0.849)
  const y = flatbedY + (travelY - flatbedY) * carry - 2.91 * ship
  const free = h < 0.048 || h > 0.687
  return { z, y, free, boxZ: free ? (h < 0.048 ? railIn : railOut) : z, boxY: free ? flatbedY : y }
}
export function hoistPositions(cranes, t, torque) {
  for (let j = 0; j < cranes.length; j++) {
    const q = cranes[j],
      step = stroke(q, t)
    for (let i = 0; i < 4; i++) {
      const o = torque[i][j],
        z = i === 3 ? step.boxZ : step.z
      o.x = q.x + q.s * z
      o.z = q.z + q.c * z
      o.y = quay + (i === 0 ? trolleyY : i === 1 ? step.y + sheaveY : i === 3 ? step.boxY : step.y)
      if (i === 1) o.sy = trolleyY - step.y - sheaveY
    }
  }
}
function platform(f) {
  f.box(0, 0.573, 0, 7.421, 1.453, 5.221, white, -50)
  f.box(0, 1.461, 0, 7.331, 0.389, 5.137, coal, 7)
  for (let s of [-1, 1]) {
    f.box(s * 2.13, 2.072, -0.143, 1.433, 1.436, 3.491, slate, 7)
    f.box(s * 2.13, 2.821, -0.139, 1.582, 0.236, 3.717, chalk, 50)
    if (!f.mid) continue
    for (let j of [-1, 1]) {
      f.box(2.823 * s, 0.514, 1.821 * j, 0.821, 0.791, 0.619, chrome, 7)
      const wheel = f.pivot(3.718 * s, 0.043, 1.73 * j, s * PI * 0.5)
      f.arc(0, 0, -0.163, 0.091, 0.091, 0.267, 0.306, iron, 1, f.detail ? 16 : 9, 0, 2 * PI)
      roundel(f, 0, 0, 0.102, 0.196, slate, 1, 10)
      roundel(f, 0, 0, 0.146, 0.093, chrome, 1, 8)
      f.origin(...wheel)
      f.box(s * 2.548, 0.169, 1.134 * j, 0.981, 0.264, 0.829, iron, 7)
      halo(f, s * 3.166, 1.62, 2.138 * j, 0.232, amber)
    }
    if (f.detail) handrail(f, 2.618 * s, 7.341, 1.652, 1, 6)
  }
}
function cables(f) {
  for (let k of [-1, 1])
    for (let j of [-1, 1]) {
      f.box(2.457 * k, 0.5, 1.131 * j, 0.064, 1, 0.064, coal, 7)
      if (f.mid) f.box(2.578 * k, 0.5, 1.131 * j, 0.041, 1, 0.041, chrome, 1)
    }
}
function grab(f) {
  f.box(0, 2.776, 0, 6.475, 0.369, 2.861, gilt, 50)
  f.box(0, 2.997, 0, 5.827, 0.114, 2.375, slate, 7)
  if (f.mid) {
    for (let s of [-1, 1]) {
      for (let i = -4; i <= 4; i++) f.box(0.725 * i, 2.735, s * 1.432, 0.317, 0.274, 0.047, blackPaint, 50)
      for (let k of [-1, 1]) {
        f.box(2.5 * s, 3.029, k * 1.107, 0.457, 0.561, 0.306, slate, 7)
        const old = f.pivot(2.54 * s, sheaveY, k * 1.118, PI * 0.5)
        roundel(f, 0, 0, 0.187, 0.339, primer, 7, 12)
        roundel(f, 0, 0, 0.238, 0.141, iron, 7, 10)
        f.origin(...old)
      }
    }
  }
}
const blackPaint = 0x242927
function edge(f, a, b, w, c, m = 50) {
  f.beam(a, b, w, c, c === white ? -m : m)
}
function operator(f) {
  const old = f.pivot(4.183, 23.846, 7.619)
  f.box(0, 0.037, 0, 3.657, 0.41, 4.627, white, -50)
  f.box(0, 0.759, 0, 3.268, 1.117, 4.139, chalk, 50)
  f.box(0, 2.233, 0, 3.354, 1.813, 4.197, 0x315365, 55)
  f.box(0, 3.16, 0, 3.691, 0.276, 4.512, white, -50)
  if (f.mid) {
    for (let i of [-1, 1]) {
      for (let j = -2; j <= 2; j++) {
        f.box(1.686 * i, 2.224, 1.026 * j, 0.096, 1.844, 0.123, chalk, 50)
        f.box(0.814 * j, 2.23, i * 2.098, 0.109, 1.826, 0.134, chalk, 50)
      }
      f.box(i * 1.71, 1.309, 0, 0.188, 0.147, 4.237, slate, 7)
      f.box(0, 1.312, i * 2.131, 3.532, 0.131, 0.191, slate, 7)
    }
    f.box(0, -0.171, 2.806, 4.081, 0.116, 1.003, slate, 7)
    handrail(f, 3.296, 4.062, -0.109, 1.116, 5, gilt)
    panel(f, 41, 0, 0.814, 2.101, 2.917, 0.639)
    halo(f, 0, 3.371, 0.416, 0.179, amber)
    if (f.detail) {
      f.turned(
        1.224,
        3.234,
        -1.128,
        [
          [0, 0.12],
          [1.364, 0.084, chrome, 1],
          [3.731, 0.033, blackPaint, 7],
          [3.819, 0, cream, 3],
        ],
        9,
      )
      f.box(-0.717, 3.672, -0.773, 1.687, 0.713, 1.956, pale, 50)
      for (let i = 0; i < 7; i++) f.box(-0.728, 3.461 + i * 0.073, 0.209, 1.391, 0.028, 0.047, coal, 7)
      for (let i of [-1, 1]) f.beam([i * 0.691, 1.241, 2.254], [i * 1.419, 2.96, 2.254], 0.041, iron, 7)
    }
  }
  f.origin(...old)
}
function wheel(f, x, z) {
  f.turned(
    x,
    0,
    z,
    [
      [0, 0.631],
      [0.423, 0.622, iron, 7],
      [1.046, 0.51, blackPaint, 7],
    ],
    8,
  )
  f.box(x, 1.184, z, 1.087, 1.211, 1.29, white, -50)
  if (!f.detail) return
  for (let j of [-1, 1]) {
    const a = f.pivot(x + j * 0.627, 0.767, z, j * PI * 0.5)
    roundel(f, 0, 0, 0, 0.586, iron, 7, 14)
    roundel(f, 0, 0, 0.066, 0.427, 0x8a8d7e, 1, 14)
    roundel(f, 0, 0, 0.137, 0.236, blackPaint, 7, 12)
    roundel(f, 0, 0, 0.154, 0.118, gilt, 1, 10)
    f.origin(...a)
  }
}
function chassis(f) {
  for (let s of [-1, 1]) {
    const x = s * 5.814
    // A foot on either side of the dray lane supports the entire span.
    f.box(x, 1.586, 0, 1.626, 1.713, 16.977, white, -50)
    f.box(x, 0.809, 0, 1.633, 0.338, 16.556, blackPaint, 7)
    for (let k of [-1, 1]) {
      const a = [x, 2.076, 6.749 * k],
        b = [s * 4.315, 19.236, 4.319 * k],
        c = [s * 4.315, 36.169, 4.319 * k]
      edge(f, a, b, 1.186, white)
      edge(f, b, c, 1.06, white)
      if (f.mid) {
        wheel(f, x, 7.65 * k)
        wheel(f, x, 6.197 * k)
        f.box(x, 0.053, 6.879 * k, 0.256, 0.113, 6.052, iron, 7)
        for (let j = 0; j < 7; j++)
          f.box(
            x * (1 - j * 0.009),
            2.633 + j * 0.354,
            (6.668 - j * 0.052) * k,
            1.282,
            0.139,
            1.27,
            j % 2 ? coal : safety,
            50,
          )
        f.box(x, 2.418, 6.516 * k, 1.512, 0.341, 1.806, pale, 50)
        f.box(x, 1.257, 8.488 * k, 0.982, 0.733, 0.292, blackPaint, 7)
        f.box(x, 1.359, 8.682 * k, 0.692, 0.209, 0.127, amber, 3)
        f.box(s * 4.361, 20.077, k * 4.286, 1.193, 1.082, 1.236, pale, 50)
        if (k > 0) f.light(x, 1.352, 8.714, 1.937)
        if (f.detail)
          for (let j = 0; j < 8; j++) {
            const t = 0.2 + j * 0.105
            for (let u of [-1, 1])
              f.box(
                a[0] + t * (b[0] - a[0]) + u * 0.388,
                a[1] + t * (b[1] - a[1]),
                a[2] + t * (b[2] - a[2]) + k * 0.558,
                0.159,
                0.163,
                0.137,
                slate,
                1,
              )
          }
      }
    }
    edge(f, [x, 2.411, -6.553], [4.417 * s, 19.647, 4.352], 0.451, white)
    edge(f, [x, 2.531, 6.553], [4.417 * s, 19.647, -4.352], 0.446, white)
    edge(f, [4.267 * s, 19.608, -4.381], [4.267 * s, 35.853, 4.379], 0.412, white)
    edge(f, [4.268 * s, 19.641, 4.381], [4.268 * s, 35.856, -4.373], 0.422, white)
    f.box(x, 2.65, 0, 0.858, 0.574, 13.516, white, -50)
    f.box(0, 19.473, s * 4.314, 9.13, 1.483, 0.981, white, -50)
    f.box(4.319 * s, 19.375, 0, 1.084, 1.18, 9.152, white, -50)
    // The longitudinal ties leave the full 7.4 m runway open below.
    edge(f, [4.322 * s, 21.452, 4.311], [4.314 * s, 35.683, 10.714], 0.518, white)
    edge(f, [4.324 * s, 21.397, -4.311], [4.314 * s, 35.817, -10.811], 0.521, white)
    if (f.mid) {
      f.box(0, 20.429, s * 4.361, 11.591, 0.27, 2.323, slate, 7)
      f.box(s * 4.313, 20.427, 0, 2.27, 0.267, 10.478, slate, 7)
      if (f.detail) handrail(f, s * 5.482, 11.422, 20.541, 1.192, 11, safety)
      f.box(0, 19.518, 4.383 * s, 5.591, 1.317, 1.017, coal, 7)
      const state = f.pivot(0, 19.518, 4.931 * s, s > 0 ? 0 : PI)
      panel(f, 40, 0, 0, 0, 5.217, 1.116)
      f.origin(...state)
    }
  }
  if (f.detail) {
    const old = f.pivot(-5.959, 2.776, -5.675, -PI * 0.5)
    ladder(f, 0, 0, 0, 9.741, 0.71)
    f.origin(...old)
    for (let j = 0; j < 2; j++) {
      f.box(-5.691 + j * 0.77, 10.567 + 9.951 * j, -3.491, 1.733, 0.147, 5.511, slate, 7)
      ladder(f, -5.446 + j * 0.722, 10.64 + 9.93 * j, -0.392, 9.941, 0.74, safety)
    }
    ladder(f, -4.451, 30.337, 4.771, 7.938, 0.619)
    f.box(-4.416, 30.277, 0, 1.771, 0.136, 10.782, slate, 7)
    for (let j = 0; j < 6; j++) {
      f.box(5.874, 2.58 + 2.113 * j, -0.028, 0.816, 0.633, 1.142, slate, 7)
      f.box(6.273, 2.58 + j * 2.113, -0.028, 0.037, 0.49, 0.964, 0x2f4145, 7)
    }
  }
  operator(f)
}

function runway(f, h) {
  const min = -21.38,
    max = 44.393
  // Painted side trusses leave the operator a clear view down the slot.
  for (let k of [-1, 1]) {
    const x = k * 4.337
    f.box(x, 35.862, (min + max) * 0.5, 0.834, 1.217, max - min, white, -50)
    f.box(k * 3.854, 35.811, (min + max) * 0.5, 0.637, 0.265, max - min, coal, 7)
    f.box(x, 39.16, (min + max) * 0.5, 0.491, 0.572, max - min, white, -50)
    const n = 18
    const p = (i, y) => [x, y, min + ((max - min) * i) / n]
    for (let j = 0; j < n; j++) {
      if (f.mid || j % 2 === 0) edge(f, p(j, 35.981), p(j, 39.093), 0.324, white)
      edge(f, p(j, j % 2 === 1 ? 36.047 : 39.093), p(j + 1, j % 2 === 1 ? 39.093 : 36.047), 0.251, white)
    }
    edge(f, p(n, 35.974), p(n, 39.171), 0.518, white)
    const peak = [k * 3.901, h, 0.61]
    for (let s of [-1, 1]) {
      edge(f, [x, 39.03, 4.117 * s], peak, 0.881, white)
      f.beam([x, 39.252, 5.531 * s], peak, 0.219, pale, 7)
    }
    for (let j of [min + 0.913, 24.361, max - 1.814]) {
      const t = [x, 39.1, j]
      if (f.mid) {
        f.cable(peak, t, 0.283, 0.137, chrome, 1, 9)
        f.cable([peak[0] - k * 0.355, h, 0.691], [x - 0.381 * k, 39.173, j], 0.368, 0.089, slate, 7, 7)
        f.box(x, 39.691, j, 0.926, 1.153, 1.328, slate, 7)
      } else f.beam(peak, t, 0.174, chrome, 1)
    }
    f.box(k * 3.91, h + 0.12, 0.631, 1.211, 0.931, 1.681, white, -50)
    halo(f, k * 3.9, h + 0.621, 0.649, 0.317, red)
    f.light(x, 36.182, max + 0.13, 2.247, red)
    if (!f.mid) continue
    f.box(k * 5.253, 35.481, 10.466, 1.246, 0.196, 67.732, slate, 7)
    f.box(k * 5.882, 36.601, 10.466, 0.092, 0.083, 67.732, gilt, 1)
    for (let j = 0; j <= 28; j++) {
      const z = -23.376 + j * 2.417
      f.box(k * 5.873, 36.019, z, 0.082, 1.232, 0.076, gilt, 1)
      if (j % 3 === 1) f.beam([k * 4.458, 35.145, z], [k * 5.786, 35.418, z], 0.103, iron, 7)
      if (j % 6 === 1) {
        f.box(x, 35.141, z, 0.913, 0.319, 2.177, slate, 7)
        f.box(x, 34.961, z, 0.816, 0.097, 1.927, cream, 3)
        f.light(x, 34.776, z, 5.27)
      }
    }
    const root = f.pivot(k * 4.806, 38.198, 5.293, k * PI * 0.5)
    f.box(0, -0.26, 0.026, 12.719, 2.667, 0.138, coal, 7)
    panel(f, 32, 0, -0.288, 0.127, 11.216, 1.861, creamWhite, 57)
    f.origin(...root)
    if (f.detail) {
      f.box(k * 5.855, 36.174, 10.592, 0.066, 0.061, 67.517, gilt, 1)
      f.box(k * 4.303, 36.583, 10.412, 0.839, 0.161, 67.699, white, -50)
      f.box(k * 4.273, 35.191, 10.423, 0.876, 0.154, 67.631, white, -50)
      for (let i = -6; i <= 13; i++) {
        f.box(k * 4.738, 35.791, 3.139 * i, 0.114, 1.486, 0.281, white, -50)
        for (let j of [35.546, 36.14]) f.box(k * 4.83, j, 3.139 * i, 0.117, 0.139, 0.147, slate, 7)
      }
      const old = f.pivot(4.366 * k, 39.352, -0.24, k * PI * 0.5)
      ladder(f, 0, 0, 0, h - 39.186, 0.96, safety)
      f.origin(...old)
    }
  }
  f.box(0, 35.89, max, 9.441, 1.472, 0.903, white, -50)
  f.box(0, 35.473, min, 10.933, 2.001, 1.865, white, -50)
  f.box(0, 38.257, min + 1.824, 10.221, 4.026, 5.253, slate, 7)
  f.box(0, 40.452, min + 1.757, 10.313, 0.398, 5.529, pale, 50)
  f.box(0, h + 0.133, 0.617, 8.712, 0.718, 1.01, white, -50)
  if (!f.mid) return
  for (let j = 0; j < 6; j++) {
    const q = (h - 39.284) / 6
    const y = 39.311 + j * q
    f.beam([-3.994, y, 0.07], [3.917, y + q, 0.076], 0.275, white, -50)
    f.beam([3.995, y, 0.073], [-3.984, y + q, 0.08], 0.276, white, -50)
    if (j % 2 === 1) f.box(0, y, 0.02, 8.241, 0.33, 0.446, white, -50)
  }
  f.box(0, h + 0.651, 0.697, 9.173, 0.372, 3.111, slate, 7)
  handrail(f, 2.177, 9.177, h + 0.837, 1.226, 7, gilt)
  handrail(f, -0.793, 9.177, h + 0.837, 1.226, 7, gilt)
  f.box(-1.207, h + 2.394, 0.704, 0.138, 5.417, 0.134, chrome, 1)
  halo(f, -1.207, h + 5.079, 0.714, 0.212, red)
  f.box(0, 38.257, min - 0.887, 9.321, 1.911, 0.16, 0x2f4753, 10)
  for (let i = -4; i <= 4; i++) f.box(i * 1.135, 38.247, min - 0.991, 0.21, 2.062, 0.267, white, -50)
  for (let j = 0; j < 9; j++)
    f.box(-4.05 + j * 1.037, 35.94, max + 0.512, 0.57, 1.347, 0.073, j % 2 === 0 ? coal : gilt, 7)
}
const creamWhite = 0xffe7c7
function gantry(f, h) {
  chassis(f)
  runway(f, h)
  if (f.mid) {
    f.box(5.824, 8.014, -0.036, 0.257, 10.911, 0.281, slate, 7)
    f.box(5.495, 13.376, -0.093, 0.902, 0.337, 1.433, slate, 7)
    f.box(5.313, 16.595, -0.079, 0.238, 5.877, 0.234, chrome, 1)
    f.box(5.091, 19.193, -0.079, 0.814, 0.172, 0.381, slate, 7)
    f.box(4.231, 23.826, 6.143, 1.361, 0.632, 6.523, white, -50)
    f.beam([4.272, 20.186, 4.223], [4.281, 23.682, 8.728], 0.233, slate, 7)
  }
}
export function hoists(add) {
  const { cranes } = streets().freight,
    sets = []
  for (const o of cranes) {
    add('gantry' + o.code, (f) => gantry(f, o.mast), [o], [43, 209, 4653], [0, 106, 3108])
  }
  const actors = () => cranes.map((o) => pose(o.x, o.y, o.z, o.a, o.ink, o.code))
  const names = ['trolley', 'lifting-wire', 'spreader', 'suspended']
  const cargo = (f) => freight(f, false, white, 38)
  for (let i = 0; i < 4; i++) {
    const group = actors()
    if (i === 3) for (let j = 0; j < 4; j++) group[j].ink = [0x315f62, 0xc07634, 0x983826, 0x374c65][j]
    sets.push(group)
    add(names[i], [platform, cables, grab, cargo][i], group, [51, 214, 1290], [2, 144, 783], {
      active: true,
    })
  }
  const motion = (t) => hoistPositions(cranes, t, sets)
  motion(0)
  return motion
}
