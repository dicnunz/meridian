// The long clock on Saint Elmo trades the time with a shorter lantern
// at Stow. Both sets of brass hands follow the habitat's civil clock.
import {
  iron,
  slate,
  chalk,
  cream,
  pale,
  red,
  gilt,
  stone,
  amber,
  teal,
  sand,
  oiled,
  cedar,
} from './joiner.js'
import { quay, tau } from './book.js'
import { pose, streets, offset } from './lots.js'
const { sin, cos, PI } = Math
const copper = 0x448375,
  zinc = 0x26525e
export function roundel(f, x, y, z, r, col, mat, n) {
  for (let i = 0; i < n; i++) {
    const p = (t) => [x + r * sin((t * tau) / n), y + r * cos((t * tau) / n), z]
    f.quad(p(i), p(i + 1), [x, y, z], [x, y, z], col, mat, (r * tau) / n, r)
  }
}
const digits = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
const strokes = {
  I: [
    [0, -1, 0, 1],
    [-0.31, 1, 0.31, 1],
    [-0.31, -1, 0.31, -1],
  ],
  V: [
    [-0.51, 1, 0, -1],
    [0.51, 1, 0, -1],
  ],
  X: [
    [-0.5, 1, 0.5, -1],
    [0.5, 1, -0.5, -1],
  ],
}
function roman(f, j, y, z, a) {
  const word = digits[j],
    c = cos(a),
    s = sin(a)
  const point = (x, h) => [s * (2.551 + h * 0.201) + x * c, (2.551 + h * 0.201) * c - x * s + y, z]
  for (let i = 0; i < word.length; i++) {
    const x = (i + 0.5 - word.length * 0.5) * 0.192
    for (const [x1, h1, x2, h2] of strokes[word[i]])
      f.beam(point(x + x1 * 0.153, h1), point(x + x2 * 0.153, h2), 0.046, iron, 7)
  }
}
const dialY = 39.731,
  depth = 7.023
function dial(f) {
  const n = f.detail ? 64 : f.mid ? 36 : 20
  const ring = (r, w, z, m, c) => f.arc(0, dialY, z, r, r, w, f.mid ? 0.139 : 0, c, m, n, 0, tau)
  roundel(f, 0, dialY, depth + 0.194, 3.486, 0xffe1a7, 14, n)
  ring(3.26, 0.312, depth + 0.22, 7, zinc)
  if (!f.mid) return
  ring(3.224, 0.077, depth + 0.284, 1, gilt)
  ring(3.513, 0.141, depth + 0.284, 1, gilt)
  ring(2.156, 0.056, depth + 0.107, 7, zinc)
  ring(0.847, 0.028, depth + 0.105, 1, gilt)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    const bolt = (r) => [r * sin(a), dialY + r * cos(a), depth + 0.267]
    if (f.detail) {
      roman(f, i, dialY, depth + 0.248, a)
      for (let j = 1; j < 5; j++) {
        const b = a + (j * PI) / 30
        f.beam(
          [3 * sin(b), dialY + 3 * cos(b), depth + 0.268],
          [3.112 * sin(b), dialY + 3.112 * cos(b), depth + 0.268],
          0.041,
          zinc,
          7,
        )
      }
      f.beam(bolt(2.927), bolt(3.171), 0.106, iron, 7)
      f.beam(bolt(1.251), bolt(2.112), 0.038, gilt, 1)
      f.box(...[3.42 * sin(a), dialY + 3.42 * cos(a), depth + 0.392], 0.145, 0.162, 0.096, amber, 3)
    } else f.beam(bolt(2.57), bolt(3.131), 0.139, iron, 7)
  }
  roundel(f, 0, dialY, depth + 0.623, 0.26, gilt, 1, 12)
  roundel(f, 0, dialY, depth + 0.662, 0.168, red, 7, 12)
}
function hand(f, long) {
  const h = long ? 3.076 : 2.081,
    u = long ? 0.086 : 0.129
  f.beam([0, -0.624, 0], [0, h - 0.382, 0], u * 1.55, iron, 7)
  f.quad([0, h - 0.884, 0], [u * 1.621, h - 0.466, 0], [0, h, 0], [-u * 1.621, h - 0.466, 0], iron, 7)
  if (f.mid) {
    roundel(f, 0, -0.498, 0.032, u * 2.011, slate, 7, 16)
    roundel(f, 0, -0.498, 0.047, u * 1.216, gilt, 1, 16)
    roundel(f, 0, h - 0.541, 0.038, u * 0.853, gilt, 1, 10)
  }
}
function gate(f, h, w, z) {
  f.wall(0, 0.27, z, w * 2, h, 0x352921)
  roundel(f, 0, h + 0.255, z + 0.012, w, 0x372821, 2, f.detail ? 28 : 12)
  f.arc(0, h + 0.24, z, w, w, 0.561, 0.372, stone, 17, f.detail ? 32 : 14)
  for (let i of [-1, 1]) {
    f.box(i * (w + 0.282), h * 0.5 + 0.209, z + 0.16, 0.562, h + 0.262, 0.511, pale, 17)
    if (f.mid) {
      f.box(i * w * 0.487, h * 0.5 + 0.186, z + 0.092, w * 0.925, h - 0.171, 0.114, 0x773f24, 2)
      f.box(i * (w + 0.273), h + 0.137, z + 0.242, 0.881, 0.382, 0.584, chalk, 17)
      f.box(i * 0.17, 2.011, z + 0.264, 0.089, 0.511, 0.114, gilt, 1)
      if (f.detail) {
        f.box(i * 0.17, 2.011, z + 0.179, 0.185, 0.72, 0.073, iron, 7)
        for (let j = 0; j < 3; j++) {
          const y = 0.39 + ((h - 0.418) * (j + 0.5)) / 3
          f.box(i * w * 0.51, y, z + 0.171, w * 0.764, (h - 0.418) / 3 - 0.21, 0.084, oiled, 2)
          f.box(i * w * 0.51, y, z + 0.215, w * 0.61, (h - 0.418) / 3 - 0.413, 0.051, cedar, 2)
        }
        for (let s of [0.21, 0.81]) {
          f.box(i * w * s, h * 0.5 + 0.171, z + 0.204, 0.041, h - 0.25, 0.047, gilt, 1)
        }
      }
      f.box(i * (w + 1.514), 3.92, z + 0.127, 0.27, 1.209, 0.366, iron, 7)
      f.box(i * (w + 1.514), 3.971, z + 0.492, 0.418, 0.841, 0.413, cream, 3)
      for (let s of [3.45, 4.477]) f.box(i * (w + 1.514), s, z + 0.492, 0.624, 0.186, 0.621, slate, 7)
      f.light(i * (w + 1.514), 3.951, z + 0.593, 3.163)
    }
  }
  if (f.mid) {
    f.arc(0, h + 0.24, z + 0.17, w + 0.512, w + 0.512, 0.18, 0.314, pale, 17, f.detail ? 24 : 12)
    f.box(0, h + 0.243, z + 0.116, w * 2, 0.154, 0.331, gilt, 1)
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 12
      f.beam([0, h + 0.272, z + 0.097], [w * cos(a), h + 0.26 + w * sin(a), z + 0.097], 0.056, gilt, 1)
    }
    f.box(0, h + w + 0.667, z + 0.398, 0.548, 0.97, 0.326, chalk, 17)
  }
}
function belfry(f, high) {
  const n = f.mid ? 24 : 12
  const brick = high ? 0xb96b45 : 0xddbd83
  const dark = high ? 0x8a492e : 0x81704e
  f.box(0, 0.51, 0, 19.85, 1.017, 19.85, stone, 17)
  f.box(0, 6, 0, 18.724, 10.179, 18.724, brick, 17)
  f.box(0, 11.732, 0, 19.828, 1.44, 19.828, chalk, 17)
  f.box(0, 22.913, 0, 13.711, 21.772, 13.711, brick, 17)
  f.box(0, 33.874, 0, 15.336, 1.867, 15.336, pale, 17)
  f.box(0, 39.432, 0, 14.037, 9.657, 14.037, pale, 17)
  f.box(0, 45.377, 0, 15.616, 2.456, 15.616, brick, 17)
  for (let i = 0; i < 4; i++) {
    const old = f.pivot(0, 0, 0, i * PI * 0.5)
    dial(f)
    if (f.mid) {
      f.box(0, 5.33, 9.622, 10.471, 9.21, 0.597, brick, 17)
      f.box(0, 9.918, 9.657, 10.875, 0.379, 0.869, chalk, 17)
      gate(f, 5.195, 2.272, 9.943)
      for (let k of [-1, 1]) {
        f.box(k * 6.281, 6.151, 9.683, 1.181, 10.278, 1.01, pale, 17)
        f.box(k * 6.372, 6.101, 10.236, 0.142, 9.811, 0.139, dark, 17)
        f.box(k * 6.173, 23.226, 7.027, 0.871, 21.027, 0.813, stone, 17)
        f.box(k * 5.918, 39.381, 7.172, 0.984, 9.672, 0.681, brick, 17)
        f.box(k * 4.29, 39.381, 7.236, 0.133, 9.624, 0.47, gilt, 1)
        f.box(k * 6.33, 47.074, 6.294, 1.106, 2.089, 1.211, stone, 17)
        f.turned(
          k * 6.33,
          48.117,
          6.294,
          [
            [0, 0.616],
            [1.141, 0.227, teal, 7],
            [1.787, 0.071, gilt, 1],
          ],
          8,
        )
        for (let j = 0; j < 4; j++) {
          const y = 36.146 + j * 2.346
          f.box(k * 5.906, y, 7.57, 0.264, 0.723, 0.313, gilt, 1)
          f.box(k * 5.906, y, 7.772, 0.161, 0.516, 0.132, amber, 3)
        }
      }
      for (let k = -1; k <= 1; k++) {
        const x = k * 2.921
        f.wall(x, 16.371, 6.863, 1.467, 12.672, dark, 17)
        f.wall(x, 16.525, 6.912, 1.169, 12.498, 0x243337, 10)
        f.arc(x, 29.05, 6.893, 0.689, 1.72, 0.374, 0.49, pale, 17, 12)
        for (const sign of [-1, 1]) f.box(x + sign * 0.805, 22.701, 7.078, 0.327, 12.925, 0.38, stone, 17)
        if (f.detail)
          for (let k = 0; k < 16; k++) {
            f.box(x, 16.787 + 0.787 * k, 6.976, 1.37, 0.112, 0.173, dark, 7)
          }
      }
      f.box(0, 13.319, 7.432, 14.634, 0.419, 0.318, stone, 17)
      f.box(0, 32.764, 7.269, 14.669, 0.3, 0.661, gilt, 1)
      f.box(0, 45.09, 7.834, 15.331, 0.49, 0.162, gilt, 1)
      for (let j = -6; j <= 6; j++) {
        f.box(j * 1.002, 32.342, 7.318, 0.532, 0.889, 0.697, chalk, 17)
        f.box(j * 1.185, 10.398, 9.621, 0.49, 1.149, 0.961, sand, 17)
      }
    }
    f.origin(...old)
  }
  if (high) {
    f.turned(
      0,
      46.48,
      0,
      [
        [0, 7.65],
        [2.441, 5.21, copper, 7],
        [2.816, 5.361, gilt, 1],
        [3.019, 5.363, copper, 7],
        [3.036, 0, iron],
      ],
      n,
    )
    // Bell and clapper can be seen through a colonnaded gallery.
    f.turned(
      0,
      49.463,
      0,
      [
        [0.721, 0.48],
        [1.12, 0.721, gilt, 1],
        [1.719, 0.37, 0xbb7631, 1],
        [2.1, 0.18, iron, 7],
        [2.104, 2.961, iron, 1],
        [2.526, 2.73, 0xd79533, 1],
        [3.477, 2.123, 0x8a582b, 1],
        [5.63, 1.38, 0xdd9b4b, 1],
        [6.04, 0.68, gilt, 1],
        [6.373, 0.437, iron, 7],
      ],
      n,
    )
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4,
        x = 4.368 * sin(a),
        z = 4.368 * cos(a)
      f.turned(
        x,
        49.521,
        z,
        [
          [0, 0.618],
          [0.574, 0.586, pale, 17],
          [1.14, 0.442, gilt, 1],
          [5.811, 0.424, stone, 17],
          [6.564, 0.687, pale, 17],
        ],
        f.mid ? 9 : 5,
      )
    }
    f.turned(
      0,
      55.993,
      0,
      [
        [0, 5.631],
        [1.071, 5.639, pale, 17],
        [1.541, 5.859, gilt, 1],
        [3.587, 3.726, copper, 7],
        [11.971, 0.851, zinc, 7],
        [12.207, 1.198, gilt, 1],
        [13.134, 0.955, copper, 7],
        [15.743, 0.202, copper, 7],
        [19.244, 0.117, gilt, 1],
        [19.728, 0, red, 3],
      ],
      n,
    )
    if (f.mid)
      for (let k = 0; k < 8; k++) {
        const a = (k * PI) / 4
        f.beam(
          [3.794 * sin(a), 59.58, 3.794 * cos(a)],
          [0.917 * sin(a), 67.95, 0.917 * cos(a)],
          0.154,
          gilt,
          1,
        )
      }
    f.light(0, 75.69, 0, 4.206, red)
  } else {
    f.turned(
      0,
      46.484,
      0,
      [
        [0, 7.721],
        [1.616, 7.841, teal, 7],
        [2.02, 7.778, gilt, 1],
      ],
      n,
    )
    f.dome(0, 48.417, 0, 7.771, 9.158, zinc, 7, n, 8)
    f.turned(
      0,
      57.133,
      0,
      [
        [0, 1.492],
        [1.336, 1.392, gilt, 1],
        [2.438, 0.636, teal, 7],
        [3.14, 0.636, amber, 3],
        [4.071, 0.184, gilt, 1],
        [6.917, 0.091, gilt, 1],
        [7.329, 0, cream, 3],
      ],
      12,
    )
    f.light(0, 64.423, 0, 3.31)
  }
}
export function clockFaces() {
  const hours = [],
    minutes = [],
    clocks = []
  for (const o of streets().crown) {
    if (o.usage !== 'clock') continue
    const s = o.o.id === 12 ? 1 : 0.862
    const q = pose(o.x, quay, o.z, 0, 0xffffff, o.o.id, s, s, s)
    clocks.push(q)
    for (let j = 0; j < 4; j++) {
      const rot = j * PI * 0.5
      for (let i = 0; i < 2; i++) {
        const a = offset({ ...q, c: cos(rot), s: sin(rot) }, 0, s * (depth + 0.416 + i * 0.091), dialY * s)
        ;(i ? minutes : hours).push(pose(a.x, a.y, a.z, rot, 0xffffff, j, s, s, s))
      }
    }
  }
  function tick(hour) {
    for (let d of hours) d.roll = (-hour * PI) / 6
    for (let d of minutes) d.roll = -(hour % 1) * tau
  }
  return { hours, minutes, clocks, tick }
}
export function towers(add) {
  const { hours, minutes, clocks, tick } = clockFaces()
  for (const o of clocks)
    add('clock' + o.code, (f) => belfry(f, o.code === 12), [o], [79, 457, 4621], [26, 263, 3255])
  for (let i of [0, 1])
    add('clockHand' + i, (f) => hand(f, i), i ? minutes : hours, [123, 745], [52, 511], {
      active: true,
      noCast: true,
    })
  return tick
}
export { gate }
