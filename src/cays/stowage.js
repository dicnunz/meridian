// Yards on the outer wall of Plover, Netloft and Long Wharf. The
// weigh-house looks into the yard. There is a clear crossing between
// the end of the rail and the numbered row of containers.
import { streets } from './lots.js'
import { freight, liveries, ladder, handrail } from './packet.js'
import { chalk, pale, slate, iron, gilt, amber, cream, red, glass } from './joiner.js'
import { chrome, halo } from './shipwright.js'
import { panel } from './placards.js'
const { PI, ceil } = Math
const white = 0xffffff,
  steel = 0x677473,
  black = 0x222526,
  lead = 0x353c3a,
  marble = 0xd6c7a1
function weigh(f, sign) {
  f.box(0, 3.057, 0, 13.92, 6.113, 6.276, pale, 4)
  f.box(0, 0.53, 0, 14.08, 1.063, 6.407, slate, 17)
  f.box(0, 6.242, 0, 14.683, 0.283, 6.902, white, -50)
  f.box(0, 6.438, 0, 13.891, 0.146, 6.288, steel, 7)
  if (!f.mid) return
  // A pressed metal shutter and day office share the public canopy.
  for (const k of [-1, 1]) {
    const root = f.pivot(0, 0, 0, k > 0 ? 0 : PI)
    f.wall(2.069, 0.063, 3.217, 6.02, 4.127, lead, 7)
    f.box(2.068, 4.406, 3.229, 6.183, 0.521, 0.472, white, -50)
    for (let j of [-1, 1]) {
      const x = 2.068 + j * 3.013
      f.box(x, 2.107, 3.201, 0.175, 4.216, 0.194, white, -50)
      f.box(x, 1.116, 3.336, 0.148, 2.171, 0.137, gilt, 50)
      if (f.detail)
        for (let i = 0; i < 5; i++) f.box(x, 0.24 + i * 0.397, 3.423, 0.149, 0.202, 0.044, black, 7)
    }
    f.box(2.069, 2.074, 3.248, 5.844, 4.128, 0.041, steel, 50)
    f.box(2.069, 0.152, 3.281, 5.844, 0.201, 0.122, lead, 7)
    if (f.detail) {
      for (let j = 0; j < 23; j++) f.box(2.069, 0.367 + j * 0.1667, 3.285, 5.81, 0.036, 0.062, slate, 7)
      for (let j = -1; j <= 1; j++) {
        const x = 2.069 + j * 1.738
        f.box(x, 2.827, 3.308, 1.489, 0.57, 0.081, black, 7)
        f.wall(x, 2.594, 3.359, 1.371, 0.473, glass, 55)
        f.box(x, 0.434, 3.324, 0.608, 0.062, 0.102, lead, 7)
      }
    }
    f.box(-3.876, 2.082, 3.156, 4.296, 1.762, 0.136, white, -50)
    f.box(-3.876, 2.082, 3.224, 4.043, 1.523, 0.094, glass, 55)
    for (let j = -2; j <= 2; j++) f.box(-3.876 + j * 1.001, 2.051, 3.303, 0.069, 1.591, 0.074, pale, 50)
    f.box(-3.876, 2.539, 3.298, 4.112, 0.066, 0.067, chalk, 1)
    f.box(-3.876, 1.169, 3.286, 4.596, 0.113, 0.358, marble, 17)
    f.box(-3.876, 3.274, 3.674, 5.13, 0.137, 1.261, white, -50)
    f.box(-3.876, 3.129, 4.282, 5.117, 0.188, 0.111, slate, 1)
    f.box(-3.876, 4.476, 3.208, 5.113, 1.227, 0.148, lead, 7)
    panel(f, sign, -3.876, 4.484, 3.291, 4.964, 1.087)
    if (f.detail) {
      f.box(-3.876, 3.171, 3.751, 2.221, 0.049, 0.242, cream, 3)
      f.light(-3.88, 3.02, 3.886, 2.751, amber)
      for (let j of [-1, 1]) {
        const x0 = -3.871 + j * 2.316
        f.beam([x0, 2.279, 3.13], [x0, 3.26, 4.075], 0.106, steel, 7)
        f.box(6.404 * j, 2.968, 3.171, 0.142, 5.971, 0.146, chrome, 1)
        for (let i = 0; i < 4; i++)
          f.box(6.404 * j, 0.642 + 1.526 * i, 3.213, 0.202, 0.097, 0.213, slate, 50)
      }
      f.box(6.01, 4.406, 3.264, 0.492, 0.334, 0.349, iron, 7)
      halo(f, 6.01, 4.739, 3.25, 0.162, amber)
      f.box(5.997, 1.528, 3.263, 0.49, 0.857, 0.136, pale, 50)
      f.box(5.997, 1.632, 3.346, 0.366, 0.243, 0.061, red, 50)
    }
    f.origin(...root)
    const old = f.pivot(0, 0, 0, k * PI * 0.5)
    f.box(0.728, 1.421, 6.941, 1.745, 2.803, 0.264, slate, 7)
    f.box(0.74, 1.391, 7.077, 1.551, 2.619, 0.094, white, -50)
    f.box(0.74, 1.839, 7.136, 1.269, 1.121, 0.061, glass, 55)
    f.box(1.354, 1.045, 7.232, 0.273, 0.053, 0.107, chrome, 1)
    f.box(0.73, 2.992, 7.428, 2.436, 0.136, 1.052, white, -50)
    f.box(0.73, 2.894, 7.428, 0.91, 0.061, 0.216, cream, 3)
    f.light(0.73, 2.801, 7.493, 1.757, cream)
    ladder(f, -2.271, 0.298, 7.241, 6.986, 0.643, gilt)
    panel(f, 41, 0.622, 4.586, 6.979, 3.064, 0.673)
    if (f.detail)
      for (let j = 0; j < 16; j++) f.box(0.73, 0.273 + 0.048 * j, 7.146, 1.34, 0.023, 0.03, iron, 1)
    f.origin(...old)
  }
  for (let x of [-2.11, 2.42]) {
    f.box(x, 7.085, -0.916, 2.866, 1.171, 2.103, marble, 50)
    f.box(x, 7.714, -0.916, 2.912, 0.131, 2.2, lead, 7)
    for (let j = -1; j <= 1; j += 2) f.box(x, 7.119, j * 1.066 - 0.916, 2.64, 0.866, 0.124, steel, 7)
    if (f.detail)
      for (let j = 0; j < 11; j++) f.box(x, 6.746 + 0.071 * j, 0.201, 2.598, 0.042, 0.071, lead, 7)
  }
  handrail(f, -3, 13.691, 6.473, 0.851, 11, steel)
  f.box(5.873, 8.091, 1.988, 0.139, 3.339, 0.166, slate, 7)
  f.box(5.873, 9.602, 1.998, 1.661, 0.132, 0.276, white, -50)
  halo(f, 5.873, 9.847, 1.999, 0.168, red)
}

export function drum(f) {
  const shape = f.mid
    ? [
        [0.017, 0.396],
        [0.063, 0.411, lead, 7],
        [0.094, 0.394, white, -50],
        [0.293, 0.395, white, -50],
        [0.324, 0.409, white, -50],
        [0.351, 0.409, chrome, 1],
        [0.382, 0.395, white, -50],
        [0.624, 0.396, white, -50],
        [0.657, 0.409, white, -50],
        [0.691, 0.41, chrome, 1],
        [0.713, 0.396, white, -50],
        [0.972, 0.397, white, -50],
        [1.006, 0.416, chrome, 1],
        [1.049, 0.416, lead, 1],
        [1.039, 0.36, chrome, 1],
        [1.04, 0, white, -50],
      ]
    : [
        [0, 0.399],
        [1.041, 0.399, white, -50],
        [1.041, 0, white, -50],
      ]
  f.turned(0, 0, 0, shape, f.detail ? 23 : f.mid ? 12 : 8)
  if (f.detail) {
    f.turned(
      0.207,
      1.037,
      -0.13,
      [
        [0, 0.086],
        [0.021, 0.085, chrome, 1],
        [0.031, 0.06, lead, 7],
        [0.041, 0.061, lead, 7],
        [0.041, 0, steel, 1],
      ],
      11,
    )
    const o = f.pivot(0, 0.531, 0.396)
    f.wall(0, -0.111, 0.004, 0.186, 0.224, chalk, 50)
    for (let j = 0; j < 3; j++) f.wall(0, -0.054 + j * 0.031, 0.008, 0.146, 0.012, black, 7)
    f.wall(0, 0.051, 0.008, 0.148, 0.041, red, 7)
    f.origin(...o)
  }
}
function mesh(f) {
  for (let j of [-1, 1]) {
    const x = j * 1.842
    f.box(x, 0.824, 0, 0.162, 1.643, 0.172, white, -50)
    f.box(x, 0.139, 0, 0.403, 0.264, 0.564, slate, 7)
    f.box(x, 1.637, 0, 0.193, 0.094, 0.201, gilt, 50)
  }
  for (const y of [0.386, 1.418]) {
    f.box(0, y, 0, 3.876, 0.191, 0.139, chalk, 50)
    if (f.mid) for (let i = -4; i <= 4; i++) f.box(i * 0.403, y, 0.004, 0.193, 0.2, 0.147, red, 50)
  }
  if (!f.mid) return
  f.wall(0, 0.476, 0, 3.58, 0.896, iron, 18)
  f.box(0, 0.892, 0, 1.421, 0.396, 0.084, slate, 7)
  for (const k of [-1, 1]) {
    const o = f.pivot(0, 0.889, k * 0.054, k < 0 ? PI : 0)
    panel(f, 40, 0, 0, 0, 1.319, 0.316)
    f.origin(...o)
  }
}
function paintYard(f, o) {
  const { span: w, depth: d } = o
  const k = ceil(w * 0.2),
    l = ceil(d * 0.2)
  for (let j = 0; j < k; j++)
    for (let i = 0; i < l; i++)
      f.patch(
        ((2 * j + 1) / k - 1) * w,
        0.031,
        ((2 * i + 1) / l - 1) * d,
        (2 * w) / k,
        (2 * d) / l,
        0x8d8a7b,
        59,
      )
  if (!f.mid) return
  for (let s of [-1, 1]) {
    f.patch(0, 0.044, s * d * 0.883, w * 1.826, 0.179, gilt, 7)
    f.patch(s * 0.917 * w, 0.046, 0, 0.187, 1.77 * d, gilt, 7)
    f.patch(s * 9.567, 0.042, 8.91, 0.174, 24.248, gilt, 7)
    f.patch(0, 0.048, 1.474 + 1.24 * s, w * 1.695, 0.139, pale, 7)
    for (let i = 0; i < 11; i++) {
      f.patch(s * (i * 2.074 + 0.824), 0.047, 1.478, 0.92, 0.131, pale, 7)
      const z = d - 23.612 + 1.426 * i
      f.patch(s * 5.814, 0.049, z, 0.753, 0.273, iron, 7)
    }
    f.patch(s * 5.814, 0.055, d - 13.49, 0.313, 21.811, steel, 7)
    f.patch(s * 5.814, 0.058, d - 13.49, 0.16, 21.82, chrome, 1)
    if (f.detail) {
      for (let j = 0; j < 16; j++) {
        const z = d - 22.712 + 1.28 * j
        for (let x of [-0.273, 0.273]) f.box(s * 5.814 + x, 0.067, z, 0.187, 0.072, 0.179, iron, 7)
        const t = f.pivot(7.79 * s, 0.054, z, -s * 0.785398)
        f.patch(0, 0, 0, 1.517, 0.492, black, 7)
        f.patch(0.006, 0.001, 0.651, 1.517, 0.465, gilt, 7)
        f.origin(...t)
      }
    }
  }
}
export function stowage(add) {
  const { stores, stacks, tins, fences, yards } = streets().freight
  for (let i = 0; i < yards.length; i++) {
    const q = yards[i]
    add('wharf' + i, (f) => paintYard(f, q), [q], [34, 157, 825], [2, 84, 426], { noCast: true })
    add('depot' + i, (f) => weigh(f, [42, 42, 35, 43][i]), [stores[i]], [19, 84, 1172], [0, 33, 652])
  }
  add('drum', drum, tins, [12, 39, 226], [0, 19, 93])
  add('gate', mesh, fences, [16, 64, 403], [1, 24, 247])
  for (let logo = 36; logo < 40; logo++)
    for (let wide of [true, false]) {
      const actors = stacks.filter((o) => o.logo === logo && o.wide === wide)
      if (!actors.length) continue
      for (let o of actors) o.ink = liveries[o.livery]
      add(
        'crate' + (wide ? '40' : '20') + logo,
        (f) => freight(f, wide, white, logo),
        actors,
        [14, 97, 1624],
        [0, 42, 612],
      )
    }
}
