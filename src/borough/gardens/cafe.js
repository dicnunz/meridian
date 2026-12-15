import { atSlot } from './arrangement.js'
import { span, lip, tip, pleats } from './terrace.js'
export { shadeHeight } from './terrace.js'
import { bevel, pipe, pathOf, turned, pivot, patch } from '../../craft.js'
import { M, jewel, arc, tau, blade } from '../../bell/iron.js'
import { S } from '../patina.js'
const { sin, cos, PI, sqrt, max, floor } = Math
const both = [-1, 1]
const cane = 0xcf965f,
  ash = 0xbf8848,
  dark = 0x1f342f,
  iron = 0x254639,
  red = 0x964023,
  brass = 0xd39d57,
  cream = 0xffedc3,
  linen = 0xf1e2c8,
  graphite = 0x292e27,
  marble = 0xe9dfc7,
  umber = 0x793f22
export function rattan(b, k) {
  if (!k) {
    for (let x of both) {
      b.box(0.153 * x, 0.42, -0.153, 0.037, 0.84, 0.037, umber, M.wood)
      b.box(0.153 * x, 0.205, 0.153, 0.037, 0.41, 0.037, ash, M.wood)
    }
    b.box(0, 0.788, -0.178, 0.407, 0.153, 0.06, cane, 131)
    b.tube(0, 0.395, 0, 0.228, 0.071, cream, 131, 7)
    return
  }
  const n = k > 1 ? 24 : 12
  for (let side of both) {
    const rec = (x, y, z) => [x * side, y, z]
    const foot = rec(0.161, 0.022, 0.153)
    pipe(b, [foot, rec(0.153, 0.181, 0.132), rec(0.125, 0.43, 0.121)], 0.021, ash, M.wood, k === 2 ? 10 : 6)
    const frame = [
      rec(0.172, 0.009, -0.224),
      rec(0.164, 0.263, -0.167),
      rec(0.143, 0.464, -0.147),
      rec(0.147, 0.678, -0.178),
      rec(0.186, 0.827, -0.155),
    ]
    pipe(b, frame, 0.024, umber, M.wood, k === 2 ? 10 : 6)
    if (k === 2) {
      pipe(
        b,
        [
          rec(0.138, 0.372, 0.127),
          rec(0.183, 0.343, 0.109),
          rec(0.204, 0.332, 0.002),
          rec(0.203, 0.394, -0.087),
          rec(0.181, 0.512, -0.136),
          rec(0.159, 0.652, -0.171),
        ],
        0.013,
        ash,
        M.wood,
        6,
      )
      for (let f of [foot, frame[0]]) {
        b.tube(f[0], -0.008, f[2], 0.027, 0.043, dark, M.iron, 9, 0.023)
        b.tube(f[0], 0.021, f[2], 0.027, 0.017, brass, M.brass, 10)
      }
      for (let i = 0; i < 4; i++) {
        const u = 0.299 + i * 0.014
        b.tube(0.16 * side, u, -0.163, 0.0248, 0.009, cane, M.wood, 7)
        b.tube(0.138 * side, u, 0.13, 0.0228, 0.009, red, M.wood, 7)
      }
    }
  }
  pipe(
    b,
    pathOf(n, (t) => [
      0.197 * sin(t * tau),
      0.259 + 0.014 * cos(2 * t * tau),
      0.193 * cos(t * tau) - 0.024,
    ]),
    0.014,
    ash,
    M.wood,
    k === 2 ? 8 : 4,
  )
  turned(
    b,
    0,
    0,
    0,
    [
      [0.165, 0.383],
      [0.221, 0.392],
      [0.232, 0.408],
      [0.231, 0.433],
      [0.218, 0.447],
      [0.195, 0.454],
    ],
    umber,
    M.wood,
    n,
  )
  turned(
    b,
    0,
    0,
    0,
    [
      [0.212, 0.438],
      [0.213, 0.452],
      [0.201, 0.471],
      [0.148, 0.48],
      [0.074, 0.482],
      [0, 0.473],
    ],
    cream,
    131,
    n,
  )
  const frame = (t, h) => [
    sin(t * 1.142) * 0.218,
    0.802 - 0.046 * t * t + h * 0.096,
    -0.035 - 0.198 * cos(t * 1.142),
  ]
  const count = k === 2 ? 12 : 6
  patch(
    b,
    count,
    1,
    (u, v) => {
      const t = u * 2 - 1
      return [frame(t, v), [sin(t * 1.142), 0, -cos(t * 1.142)], u * 0.493, v * 0.096]
    },
    cream,
    131,
  )
  for (let i of [0, 1])
    pipe(
      b,
      pathOf(count, (t) => frame(t * 2 - 1, i)),
      0.02,
      ash,
      M.wood,
      k === 2 ? 9 : 5,
    )
  pipe(
    b,
    pathOf(count * 2, (t) => [
      0.136 * cos(t * PI),
      0.468 + 0.339 * sin(t * PI),
      -0.168 - 0.051 * sin(t * PI),
    ]),
    0.018,
    cane,
    M.wood,
    k === 2 ? 8 : 4,
  )
  if (k === 2) {
    for (let side of both) {
      const bolt = frame(side * 0.84, 0.5)
      jewel(b, ...bolt, 0.017, 0.018, brass, M.brass, 9)
      pipe(b, [frame(side, 0), frame(side, 1)], 0.023, ash, M.wood, 9)
    }
    turned(
      b,
      0,
      0,
      0,
      [
        [0.232, 0.417],
        [0.232, 0.426],
      ],
      cane,
      M.wood,
      21,
    )
  }
}
export function table(b, k) {
  const n = k === 2 ? 44 : k ? 18 : 9
  if (!k) {
    b.tube(0, 0, 0, 0.309, 0.076, iron, M.iron, 7, 0.241)
    b.tube(0, 0.073, 0, 0.081, 0.638, iron, M.iron, 6)
    b.tube(0, 0.7, 0, 0.585, 0.051, marble, S.marble, n)
    return
  }
  for (let j = 0; j < 3; j++)
    pivot(b, 0, 0, 0, (j * tau) / 3, () => {
      const path = [
        [0, 0.023, 0.388],
        [0, 0.084, 0.363],
        [0, 0.098, 0.292],
        [0, 0.088, 0.201],
        [0, 0.116, 0.145],
        [0, 0.224, 0.072],
      ]
      pipe(b, path, 0.037, iron, M.iron, k === 2 ? 9 : 5)
      if (k === 2) {
        pipe(
          b,
          [
            [0, 0.101, 0.322],
            [0, 0.122, 0.248],
            [0, 0.346, 0.063],
          ],
          0.016,
          iron,
          M.iron,
          7,
        )
        jewel(b, 0, 0.019, 0.379, 0.048, 0.036, brass, M.brass, 11, 4)
        pipe(
          b,
          [
            [0, 0.51, 0.054],
            [0, 0.671, 0.231],
          ],
          0.019,
          iron,
          M.iron,
          7,
        )
      }
    })
  turned(
    b,
    0,
    0,
    0,
    [
      [0.09, 0.06],
      [0.137, 0.097],
      [0.101, 0.174],
      [0.073, 0.212],
      [0.09, 0.251],
      [0.081, 0.29],
      [0.059, 0.339],
      [0.047, 0.51],
      [0.066, 0.581],
      [0.121, 0.629],
      [0.191, 0.681],
    ],
    iron,
    M.iron,
    k === 2 ? 16 : 8,
  )
  b.tube(0, 0.66, 0, 0.29, 0.027, iron, M.iron, k === 2 ? 23 : 12)
  for (let [r, y] of [
    [0.094, 0.222],
    [0.072, 0.319],
    [0.068, 0.572],
  ])
    b.tube(0, y, 0, r, 0.024, brass, M.brass, k === 2 ? 19 : 9)
  turned(
    b,
    0,
    0,
    0,
    [
      [0, 0.685],
      [0.551, 0.685],
      [0.584, 0.699],
      [0.591, 0.728],
      [0.585, 0.748],
      [0.571, 0.751],
      [0, 0.751],
    ],
    marble,
    S.marble,
    n,
  )
  turned(
    b,
    0,
    0,
    0,
    [
      [0.589, 0.709],
      [0.596, 0.713],
      [0.596, 0.736],
      [0.588, 0.738],
    ],
    brass,
    M.brass,
    k === 2 ? 43 : 18,
  )
  if (k === 2)
    turned(
      b,
      0,
      0,
      0,
      [
        [0.542, 0.7519],
        [0.538, 0.7519],
      ],
      brass,
      M.brass,
      n,
    )
}
export function sunlight(b, k) {
  const size = k === 2 ? 11 : k ? 6 : 4
  b.tube(0, 0.742, 0, 0.034, tip - 0.75, ash, M.wood, size)
  b.tube(0, 0.751, 0, 0.055, 0.02, brass, M.brass, size)
  if (k) {
    b.tube(0, 1.877, 0, 0.052, 0.117, brass, M.brass, size)
    b.tube(0, 2.734, 0, 0.042, 0.23, graphite, M.iron, size)
    b.tube(0, 2.93, 0, 0.126, 0.094, ash, M.wood, size, 0.047)
    jewel(b, 0, 3.047, 0, 0.046, 0.082, brass, M.brass, 10, 5)
    for (let r of [0.781, 0.918, 1.803]) b.tube(0, r, 0, 0.042, 0.023, iron, M.iron, 9)
  }
  const n = k === 2 ? 7 : k ? 4 : 2
  const arc = tau / pleats
  for (let j = 0; j < pleats; j++) {
    const a = j * arc,
      c = j % 2 ? cream : 0xffffff
    const point = (t, v, trim = 0) => {
      const x = span * (sin(a) * (1 - t) + sin(a + arc) * t) * v
      const z = span * (cos(a) * (1 - t) + cos(a + arc) * t) * v
      return [x, tip - (tip - lip) * v - 0.064 * sin(t * PI) * v + 0.025 * sin(v * PI) - trim, z]
    }
    const edge = (t) => point(t, 1, 0.116 + 0.087 * sin(t * PI))
    for (let i = 0; i < n; i++) {
      const f = i / n,
        g = (i + 1) / n
      b.quad(point(f, 0.001), point(g, 0.001), point(g, 1), point(f, 1), c, S.cotton)
      b.quad(point(f, 1), point(g, 1), edge(g), edge(f), c, S.cotton)
    }
    if (k) {
      const end = point(0, 0.995, 0.016)
      pipe(b, [[0, tip - 0.068, 0], point(0, 0.494, 0.058), end], 0.015, cane, M.wood, k === 2 ? 7 : 4)
      pipe(b, [[0, 1.918, 0], point(0, 0.495, 0.055)], 0.011, brass, M.brass, k === 2 ? 6 : 4)
      if (k === 2) {
        pipe(b, pathOf(n, edge), 0.009, cream, M.wood, 6)
        pipe(
          b,
          pathOf(n, (t) => point(t, 1.002)),
          0.0075,
          cream,
          M.wood,
          5,
        )
        jewel(b, ...end, 0.025, 0.039, brass, M.brass, 8, 3)
      }
    }
  }
  if (k > 0) {
    for (let i = 0; i < 6; i++) {
      let t = (i * PI) / 3
      jewel(b, sin(t) * 0.559, 2.309, cos(t) * 0.559, 0.038, 0.088, 0xffe0ad, M.bulb, 7, 4)
    }
  }
}
export function napkin(b, k) {
  b.box(-0.025, 0.006, 0.008, 0.132, 0.009, 0.221, linen, M.lime)
  if (!k) return
  b.box(-0.037, 0.013, 0.013, 0.107, 0.006, 0.214, cream, M.lime)
  for (let i = 0; i < 2; i++)
    b.box(-0.037, 0.016, 0.102 - i * 0.008, 0.107, 0.0018, 0.0033, 0xd6b28d, S.enamel)
  if (k === 2) {
    b.box(-0.022, 0.022, 0.009, 0.008, 0.008, 0.106, brass, M.brass)
    b.box(-0.022, 0.021, -0.055, 0.016, 0.011, 0.047, brass, M.brass)
    b.box(-0.022, 0.02, 0.061, 0.024, 0.004, 0.016, brass, M.brass)
    for (let i = -1; i <= 1; i++)
      b.box(-0.022 + i * 0.01, 0.023, 0.084, 0.0036, 0.0039, 0.029, brass, M.brass)
  }
}
export function coffee(b, k) {
  const n = k === 2 ? 24 : k ? 12 : 6
  const x = 0.047
  if (!k) {
    b.tube(x, 0.002, 0.022, 0.117, 0.013, linen, S.porcelain, n)
    b.tube(x, 0.012, 0.022, 0.048, 0.077, cream, S.enamel, n, 0.063)
    return
  }
  pivot(b, x, 0, 0.015, 0.041, () => {
    turned(
      b,
      0,
      0,
      0,
      [
        [0.069, 0.001],
        [0.084, 0.003],
        [0.116, 0.02],
        [0.119, 0.028],
        [0.114, 0.029],
        [0.079, 0.014],
        [0.044, 0.012],
        [0, 0.013],
      ],
      linen,
      S.porcelain,
      n,
    )
    turned(
      b,
      0,
      0,
      0,
      [
        [0.028, 0.014],
        [0.029, 0.024],
        [0.048, 0.034],
        [0.056, 0.055],
        [0.059, 0.097],
        [0.054, 0.097],
        [0.049, 0.065],
      ],
      cream,
      S.enamel,
      n,
    )
    if (k === 2) {
      turned(
        b,
        0,
        0,
        0,
        [
          [0.056, 0.065],
          [0.061, 0.096],
          [0.059, 0.1],
          [0.053, 0.102],
          [0.053, 0.092],
          [0.05, 0.065],
        ],
        linen,
        S.porcelain,
        n,
      )
      turned(
        b,
        0,
        0,
        0,
        [
          [0.061, 0.091],
          [0.061, 0.096],
        ],
        brass,
        M.brass,
        n,
      )
      turned(
        b,
        0,
        0,
        0,
        [
          [0.106, 0.025],
          [0.103, 0.025],
        ],
        brass,
        M.brass,
        n,
      )
    }
    const ring = pathOf(k > 1 ? 15 : 6, (t) => [
      0.051 + 0.033 * sin(t * PI),
      0.056 + 0.026 * cos(t * PI),
      0.005,
    ])
    pipe(b, ring, 0.0067, cream, S.enamel, k === 2 ? 8 : 5)
    // Top of the espresso is in a continuous local UV frame.
    const at = (t) => [0.054 * sin(t * tau), 0.085, 0.054 * cos(t * tau)]
    for (let j = 0; j < n; j++) {
      const a = at(j / n),
        d = at((j + 1) / n)
      b.quad([0, 0.085, 0], a, d, [0, 0.085, 0], cream, 132)
      const l = b.st.length
      b.st.splice(
        l - 8,
        8,
        0.5,
        0.5,
        0.5 + a[0] / 0.108,
        0.5 + a[2] / 0.108,
        0.5 + d[0] / 0.108,
        0.5 + d[2] / 0.108,
        0.5,
        0.5,
      )
    }
  })
  b.box(-0.113, 0.003, 0.016, 0.071, 0.005, 0.201, cream, M.lime)
  for (let i of both) b.box(-0.112, 0.008, 0.016 + 0.072 * i, 0.073, 0.002, 0.006, 0xefd7ac, S.enamel)
  if (k > 1) {
    b.tube(-0.098, 0.008, 0.093, 0.012, 0.007, brass, M.brass, 12)
    jewel(b, -0.112, 0.016, 0.069, 0.014, 0.006, brass, M.brass, 11, 4)
    b.box(-0.112, 0.016, 0.014, 0.006, 0.004, 0.104, brass, M.brass)
    b.box(-0.112, 0.018, -0.053, 0.01, 0.005, 0.043, brass, M.brass)
    for (let j of both) {
      const y = 0.021 + j * 0.009
      turned(
        b,
        0.012 + j * 0.002,
        y,
        -0.089,
        [
          [0.004, 0.001],
          [0.023, 0.001],
          [0.029, 0.004],
          [0.03, 0.009],
          [0.026, 0.016],
          [0.019, 0.018],
          [0, 0.018],
        ],
        j === 1 ? 0xde9546 : 0xb47032,
        M.lime,
        18,
      )
      if (j === 1)
        for (let i = 0; i < 7; i++)
          b.tube(
            0.014 + 0.019 * sin(i * 2.19),
            0.047,
            -0.089 + 0.013 * cos(i * 1.69),
            0.004,
            0.003,
            umber,
            M.lime,
            5,
          )
    }
  }
}
export function sprig(b, k) {
  const n = k === 2 ? 18 : k ? 9 : 6
  turned(
    b,
    0,
    0,
    0,
    [
      [0.054, 0],
      [0.071, 0.012],
      [0.083, 0.073],
      [0.076, 0.132],
      [0.039, 0.183],
      [0.031, 0.207],
      [0.04, 0.223],
    ],
    0xf3ebcf,
    S.enamel,
    n,
  )
  if (k)
    for (let y of [0.048, 0.057, 0.204]) b.tube(0, y, 0, y > 0.16 ? 0.034 : 0.083, 0.006, brass, M.brass, n)
  for (let i = 0; i < 7; i++) {
    const t = i * 2.401
    const r = 0.11 + 0.04 * sin(i * 0.862)
    const q = [sin(t) * r, 0.293 + 0.071 * (i % 3) * 0.5, cos(t) * r]
    const u = [0.013 * sin(t), 0.218, 0.013 * cos(t)]
    pipe(b, [u, q], 0.003, 0x356021, M.leaf, 4)
    if (k) {
      let m = [u[0] * 0.5 + q[0] * 0.5, (u[1] + q[1]) * 0.5, u[2] * 0.5 + q[2] * 0.5]
      for (let j of both)
        b.quad(
          u,
          [m[0] + sin(t) * 0.033, m[1] + 0.039, m[2]],
          [u[0] + j * 0.058 * cos(t), u[1] + 0.016, u[2] + 0.08 * sin(t)],
          [m[0], m[1] - 0.025, m[2]],
          0x5b8632,
          M.leaf,
        )
    }
    const dye = i % 3 === 0 ? cream : 0xe97371
    jewel(b, ...q, 0.032, 0.032, dye, M.flat, k === 2 ? 9 : 5, k === 2 ? 5 : 3)
    if (k === 2) {
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7
        jewel(
          b,
          q[0] + 0.022 * cos(a),
          q[1] + 0.016,
          q[2] + 0.031 * sin(a),
          0.018,
          0.026,
          dye,
          M.flat,
          6,
          3,
        )
      }
      jewel(b, q[0], q[1] + 0.036, q[2], 0.017, 0.013, 0xe2bd2c, M.flat, 8, 4)
    }
  }
}
export function furnishings(draw) {
  draw('spread', setting, [
    [2, 1.538, 1.112, 0, 0],
    [0, 2.248, 2.237, 1.342, 1.118],
  ])
  draw('terrazzo', table, [
    [2, 8, 3, 0, 0],
    [1, 28, 14, 12, 0],
    [0, 255, 124, 67, 31],
  ])
  draw('rattan', rattan, [
    [2, 5.334, 2.621, 0, 0],
    [1, 17.719, 7.35, 6.73, 0],
    [0, 184, 83, 59, 22],
  ])
  draw('sunshade', sunlight, [
    [2, 13, 5, 0, 0],
    [1, 38, 16, 12, 0],
    [0, 354, 213, 131, 63],
  ])
  draw('service', coffee, [
    [2, 2.774, 1.474, 0, 0],
    [1, 7.635, 3.415, 0, 0],
    [0, 36.78, 15.687, 11.1, 4.5],
  ])
  draw('fold', napkin, [
    [2, 2.338, 1.219, 0, 0],
    [1, 8, 4, 0, 0],
    [0, 24, 10, 0, 0],
  ])
  draw('sprig', sprig, [
    [2, 4.761, 2.32, 0, 0],
    [1, 14.67, 7, 3.45, 0],
    [0, 58, 22, 14.39, 6],
  ])
}

export function setting(b, k) {
  const n = k === 2 ? 26 : k ? 18 : 9
  b.box(0, 0.002, 0, 0.454, 0.004, 0.201, linen, M.lime)
  for (let side of both) {
    b.box(0.215 * side, 0.0047, 0, 0.004, 0.001, 0.202, 0xb97d63, S.enamel)
    b.box(0, 0.0047, 0.092 * side, 0.439, 0.001, 0.003, brass, M.brass)
  }
  for (let j of [-1, 0, 1]) {
    const [u, v] = atSlot(j)
    turned(
      b,
      u,
      0.004,
      v,
      [
        [0.032, 0],
        [0.054, 0.001],
        [0.068, 0.009],
        [0.069, 0.017],
        [0.067, 0.018],
        [0.058, 0.011],
        [0.051, 0.009],
        [0, 0.009],
      ],
      linen,
      S.porcelain,
      n,
    )
    turned(
      b,
      u,
      0.004,
      v,
      [
        [0.066, 0.017],
        [0.062, 0.0158],
      ],
      0xf4c271,
      M.brass,
      n,
    )
    turned(
      b,
      u,
      0.004,
      v,
      [
        [0.06, 0.0138],
        [0.058, 0.012],
      ],
      0x297065,
      M.iron,
      n,
    )
  }
}
