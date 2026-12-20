import { slate, iron, stone, sand, chalk, gilt, cream, pale, amber } from './joiner.js'
import { tau, quay } from './book.js'
import { pose, streets } from './lots.js'
import { gate, roundel } from './towers.js'
const { PI, cos, sin } = Math
const glass = [0xa13e28, 0x3b82a7, 0x3c8082, 0xde9043, 0xb94552, 0x485889, 0xf7b259, 0x2c5762]
const roof = 0x347f78,
  shale = 0x245052
function rosette(f, x, y, z, r) {
  const old = f.pivot(x, y, z)
  roundel(f, 0, 0, 0, r, 0x143957, 10, f.detail ? 44 : 20)
  f.arc(0, 0, 0, r, r, r * 0.152, 0.124, pale, 17, 32, 0, tau)
  if (!f.mid) {
    f.origin(...old)
    return
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      c = cos(a),
      s = sin(a)
    const co = (x, y, z) => [r * (x * c + y * s), r * (y * c - x * s), z]
    const q = i % 3 === 0
    const petal = (a, b, w, d, ink) => {
      const p = co(0, a, 0.039),
        e = co(w, b, d),
        l = co(0, 0.923, d),
        k = co(-w, b, d)
      f.quad(p, e, l, k, ink, 14)
      if (f.detail) {
        for (const side of [e, k]) {
          f.beam(p, side, 0.063, gilt, 1)
          f.beam(side, l, 0.063, gilt, 1)
        }
      }
    }
    petal(0.217, 0.67, 0.123, 0.09, glass[(i + 2) % 8])
    if (f.detail) {
      f.beam(co(0.013, 0.365, 0.142), co(0, 0.794, 0.142), 0.071, q ? cream : glass[(i + 6) % 8], 14)
      f.beam(co(-0.117, 0.443, 0.107), co(-0.238, 0.937, 0.107), 0.058, stone, 17)
      const dot = co(0.1, 0.323, 0.143)
      roundel(f, ...dot, 0.107, amber, 3, 7)
    }
  }
  roundel(f, 0, 0, 0.161, r * 0.243, amber, 14, 18)
  roundel(f, 0, 0, 0.173, r * 0.137, 0xa9472b, 14, 12)
  f.arc(0, 0, 0.066, r * 0.246, r * 0.246, r * 0.057, 0.092, gilt, 1, 23, 0, tau)
  f.arc(0, 0, 0.064, r * 1.118, r * 1.118, r * 0.107, 0.173, gilt, 1, 32, 0, tau)
  f.origin(...old)
}
function vault(f) {
  const n = 16,
    k = PI / n
  const velvet = 0xe8d0af
  const x = 15.79 * cos(k),
    w = 15.79 * sin(k)
  const circles = f.detail ? 64 : f.mid ? 48 : 24
  f.turned(
    0,
    0,
    0,
    [
      [0, 16.057],
      [0.518, 16.056, stone, 17],
      [1.127, 15.725, pale, 17],
      [23.271, 15.714, velvet, 17],
      [23.944, 16.859, stone, 17],
      [24.425, 16.855, gilt, 1],
      [24.97, 16.464, pale, 17],
      [25.538, 16.477, stone, 17],
      [31.864, 10.921, roof, 7],
      [32.474, 10.834, gilt, 1],
      [32.612, 0, slate, 7],
    ],
    n * 2,
  )
  for (let j = 0; j < n; j++) {
    const a = (j * tau) / n,
      front = j % 4 === 0
    const start = f.pivot(0, 0, 0, a)
    // Each bay is faceted. The recessed choir windows and outer
    // buttresses sit on opposite sides of the polygon's tangent.
    f.wall(0, 1.051, x + 0.23, 2 * w, 22.04, j % 4 === 0 ? 0xf3e3c9 : 0xd8c4a4, 17, 6.15, 18.321)
    if (j % 4 === 0) rosette(f, 0, 14.245, 15.781, 2.886)
    else if (f.mid) {
      const s = (j % 3) * 0.13
      f.wall(0, 6.461, 15.774, 3.281, 11.72, 0x2c3946, 10)
      f.arc(0, 18.14, 15.813, 1.674, 2.874, 0.327, 0.329, pale, 17, 16)
      for (let l of [-1, 1]) f.box(l * 1.837, 12.322, 15.934, 0.341, 11.877, 0.413, stone, 17)
      for (let k = 0; k < (f.detail ? 27 : 6); k++) {
        const i = (k % 3) - 1,
          h = f.detail ? 1.174 : 5.271,
          y = 6.69 + Math.floor(k / 3) * (h + 0.153)
        f.wall(i * 1.031, y, 15.813, 0.814 + 0.051 * s, h, glass[(j + k) % 8], 14)
        if (f.detail) {
          f.beam([i * 1.031 - 0.437, y, 15.861], [i * 1.031 + 0.437, y + h, 15.861], 0.038, gilt, 1)
          f.beam([i * 1.031 + 0.437, y, 15.861], [i * 1.031 - 0.437, y + h, 15.861], 0.038, gilt, 1)
          f.box(i * 1.031, y + h * 0.497, 15.886, 0.236, 0.237, 0.047, 0xffd573, 14)
        }
      }
      f.box(0, 6.251, 16.041, 4.359, 0.327, 0.566, pale, 17)
      f.box(0, 5.769, 16.004, 3.916, 0.664, 0.582, stone, 17)
      if (f.detail) {
        rosette(f, 0, 19.056, 15.894, 1.09)
        for (let j = -2; j <= 2; j++) {
          f.box(j * 0.703, 3.009, 15.892, 0.465, 4.199, 0.281, stone, 17)
        }
      }
    }
    if (f.mid) {
      if (front) gate(f, 5.741, 2.196, 16.084)
      if (front) f.box(0, 5.24, 15.831, 7.782, 9.774, 0.471, chalk, 17)
      f.box(0, 22.784, 15.943, 5.259, 0.766, 0.68, pale, 17)
      for (let i = -2; i < 3; i++) f.box(i * 1.014, 22.174, 16.063, 0.511, 0.532, 0.681, sand, 17)
      const old = f.pivot(0, 0, 0, k)
      f.turned(
        0,
        0,
        15.808,
        [
          [0, 0.979],
          [2.18, 0.874, stone, 17],
          [2.71, 0.765, gilt, 1],
          [3.02, 0.648, sand, 17],
          [20.964, 0.483, stone, 17],
          [21.921, 0.813, pale, 17],
          [22.411, 0.976, gilt, 1],
          [24.257, 0.871, stone, 17],
        ],
        f.detail ? 14 : 7,
      )
      f.turned(
        0,
        25.411,
        15.796,
        [
          [0, 0.968],
          [1.887, 0.933, pale, 17],
          [2.038, 0.957, gilt, 1],
          [3.977, 0.224, roof, 7],
          [5.311, 0, gilt, 1],
        ],
        9,
      )
      f.beam([0, 25.497, 16.241], [0, 31.812, 10.972], 0.126, gilt, 1)
      if (f.detail) {
        for (let i = 0; i < 4; i++) {
          const arm = f.pivot(0, 0, 15.81, (-1.5 + i) * 0.679)
          f.box(0, 12.033, 0.584, 0.088, 17.135, 0.099, pale, 17)
          f.origin(...arm)
        }
      }
      f.light(0, 2.28, 16.666, 3.733, amber)
      f.origin(...old)
    }
    f.origin(...start)
  }
  f.turned(
    0,
    31.903,
    0,
    [
      [0, 11.21],
      [0.727, 11.168, gilt, 1],
      [1.253, 11.216, pale, 17],
      [2.469, 9.918, pale, 17],
      [11.325, 9.886, 0x435856, 10],
      [11.998, 11.78, stone, 17],
      [12.661, 11.815, chalk, 17],
      [13.214, 11.446, gilt, 1],
    ],
    circles,
  )
  for (let j = 0; j < 24; j++) {
    const old = f.pivot(0, 0, 0, (tau * j) / 24)
    f.turned(
      0,
      33.421,
      10.374,
      [
        [0, 0.711],
        [0.672, 0.651, pale, 17],
        [1.037, 0.447, stone, 17],
        [9.273, 0.393, stone, 17],
        [9.634, 0.678, gilt, 1],
        [10.201, 0.711, pale, 17],
      ],
      f.mid ? 9 : 5,
    )
    if (f.mid) {
      f.wall(1.259, 35.024, 9.873, 1.381, 6.332, glass[(j + 2) % 8], 14)
      for (let k = 0; k < 3; k++) f.box(1.239, 36.081 + k * 1.961, 9.975, 1.573, 0.211, 0.247, iron, 7)
      if (j % 2 === 0) f.light(0, 42.641, 11.318, 4.179, cream)
    }
    f.origin(...old)
  }
  f.dome(0, 45.022, 0, 11.421, 15.838, roof, 7, circles, f.mid ? 15 : 8)
  if (f.mid) {
    const count = f.detail ? 17 : 9
    for (let j = 0; j < 24; j++) {
      const a = (j * PI) / 12,
        point = (i) => [
          11.526 * cos((i * PI * 0.5) / count) * sin(a),
          45.036 + 15.947 * sin((i * PI * 0.5) / count),
          11.526 * cos((i * PI * 0.5) / count) * cos(a),
        ]
      for (let i = 0; i < count; i++)
        f.beam(point(i), point(i + 1), j % 3 === 0 ? 0.224 : 0.137, j % 3 === 0 ? gilt : shale, 1)
    }
  }
  f.turned(
    0,
    60.046,
    0,
    [
      [0, 2.911],
      [0.982, 2.628, shale, 7],
      [1.337, 2.814, gilt, 1],
      [2.474, 2.314, stone, 17],
      [2.625, 2.316, gilt, 1],
      [5.127, 2.138, amber, 14],
      [5.683, 2.471, shale, 7],
      [7.775, 1.271, roof, 7],
      [7.912, 1.261, gilt, 1],
      [10.3, 0.487, roof, 7],
      [12.576, 0.129, gilt, 1],
      [12.886, 0.09, cream, 3],
      [12.923, 0, cream, 3],
    ],
    f.mid ? 24 : 12,
  )
  if (f.mid)
    for (let i = 0; i < 12; i++)
      f.turned(
        2.314 * sin((i * PI) / 6),
        62.422,
        2.314 * cos((i * PI) / 6),
        [
          [0, 0.149],
          [3.124, 0.166, stone, 17],
        ],
        6,
      )
  f.light(0, 72.847, 0, 3.923, cream)
}
export function vespers(add) {
  const q = streets().crown.find((o) => o.usage === 'cupola')
  add('vespers', vault, [pose(q.x, quay, q.z)], [57, 461, 5732], [18, 298, 4368])
}
