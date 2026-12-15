// The little factories are open sheds. Foundry rails run through from
// one apron to the next, with walkable aisles between the exhibits.
import { S } from '../patina.js'
import { M, jewel, blade } from '../../bell/iron.js'
import { pipe, pivot, turned } from '../../craft.js'
const { abs, max, min, sin, floor, PI } = Math
export const oxide = 0x873323,
  primer = 0xb3572b,
  black = 0x202528,
  iron = 0x394748,
  ink = 0x153b3c,
  verdigris = 0x367773,
  brass = 0xbb8846,
  gold = 0xf2ba47,
  chrome = 0xb8b6a5,
  clinker = 0x995139,
  grey = 0x6d7472,
  chalk = 0xe7daba,
  glass = 0x54747f,
  flame = 0xffdc92,
  oatmeal = 0xb3a68b,
  rope = 0xa4906e,
  walnut = 0x6f4227,
  pine = 0xbe8b58
export const bm = [-1, 1]
export const works = [
  ['Copper', 0, 'cable', 'kettle', 'cable', 'lathe', 'spokes', 'kettle'],
  ['Wheelwright', 1, 'spokes', 'lathe', 'spokes', 'cable', 'spokes', 'barrels'],
  ['Machine shop', 2, 'lathe', 'spokes', 'headers', 'kettle', 'lathe', 'headers'],
  ['Cordage', 3, 'cable', 'barrels', 'cable', 'cable', 'headers', 'lathe'],
  ['Foundry', 1, 'headers', 'kettle', 'headers', 'spokes', 'kettle', 'lathe'],
  ['Cooperage', 0, 'barrels', 'barrels', 'lathe', 'cable', 'barrels', 'barrels'],
  ['The forge', 3, 'headers', 'spokes', 'lathe', 'kettle', 'headers', 'spokes'],
  ['Bell founders', 0, 'kettle', 'lathe', 'kettle', 'barrels', 'kettle', 'spokes'],
  ['Windings', 1, 'cable', 'kettle', 'lathe', 'cable', 'spokes', 'cable'],
  ['Converters', 2, 'lathe', 'spokes', 'headers', 'headers', 'cable', 'lathe'],
  ['Pump house', 3, 'barrels', 'headers', 'kettle', 'lathe', 'spokes', 'barrels'],
]
function worksId(s) {
  if (s.p.id === 15) return s.data < 0 ? 3 + s.data : 2 + s.data
  if (s.p.id === 31) return s.data < 0 ? 6 : 7
  if (s.p.id === 43) return s.pad.x < 0 ? 8 : 9
  return 10
}
export function paintGables({ sheet, type, outline, rect, local }) {
  sheet(
    60,
    '#171c1a',
    () => {
      works.forEach(([name, tone], i) =>
        local(256 * (i % 4), 85 * floor(i / 4), 1, 1, () => {
          const c = ['#7c2e20', '#175652', '#264459', '#494235'][tone],
            t = '#ffdf9b'
          rect(0, 0, 256, 85, c)
          outline(6, 6, 244, 73, 3, t, 1.62)
          type('No. ' + String(i + 1).padStart(2, '0'), 128, 30, 13, t, 'Georgia', 700, 112, 2.34)
          type(name.toUpperCase(), 128, 59, 25, '#fff2d4', 'Arial', 800, 222, 1.08)
          for (let x of [23, 173]) rect(x, 24, 60, 1.62, t)
        }),
      )
      local(768, 170, 1, 1, () => {
        const ink = '#131e22',
          sun = '#ffc463'
        rect(0, 0, 256, 85, ink)
        outline(5, 6, 246, 73, 2, sun, 2)
        type('LIFT CONTROL', 128, 39, 27, sun, 'Arial', 700, 222, 1.2)
        type('SIGN IN HERE', 128, 65, 15, '#fff7db', 'Arial', 600, 199, 3.7)
      })
    },
    2,
  )
}
const monitor = 1.926,
  peak = 9.97
export function shedCover(x, z) {
  const u = abs(x),
    v = abs(z)
  if (u > 7.689 || v > 8.073) return 0
  return u <= monitor && v <= 7.904 ? peak - 0.24 * u : 8.876 - 0.3024 * u
}
export function workshop(plan, s) {
  const i = worksId(s)
  const sx = s.w / 15.742,
    sz = s.h / 16.662,
    sy = 0.581 + 0.404 * min(1.041, sx)
  const tone = [0.346, 0.965, 0.15, 0.732][works[i][1]]
  const h = s.margin[1] * 0.382
  s.place('workshop', 0, h, 0, 0, 0, 0.582, 0, tone, i, sx, sy, sz)
  s.canopy = {
    w: 7.689 * sx,
    d: 8.073 * sz,
    at: (x, z) => {
      const q = shedCover(x / sx, z / sz)
      return q > 0 ? q * sy + h : 0
    },
  }
  s.wall(0, 0, 15.13 * sx, 15.623 * sz, h + 9.97 * sy, 0, h + 6.252 * sy)
  const displays = []
  for (let a of bm) {
    s.wall(a * 7.052 * sx, 0, 1.003 * sx, 15.473 * sz, h + 6.74 * sy, 0, -1.08)
    const angle = (-a * PI) / 2
    for (let e of bm) {
      s.wall(a * 5.734 * sx, e * 7.324 * sz, 2.623 * sx, 0.619 * sz, h + 4.951 * sy, 0, -0.802)
      s.wall(a * 4.289 * sx, e * 7.312 * sz, 0.332 * sx, 0.482 * sz, h + 5.3 * sy, 0, -0.801)
      s.shade(a * 6.548 * sx, e * 7.38 * sz, 1.616 * sx, 0.59)
      s.light(a * 4.36 * sx, h + 4.588 * sy, e * 7.93 * sz, 0.693)
    }
    for (let j = -1; j <= 1; j++) {
      const x = a * 5.129 * sx,
        z = 4.676 * j * sz
      const n = (a === 1 ? 4 : 1) + j
      const key = works[i][n + 2]
      const yaw = angle + 0.068 * sin(34.841 * i + 11.38 * n)
      const w = min(1.124, sz) * (0.944 + 0.073 * sin(n * 7.986)),
        t = min(1.067, sx)
      const v = max(0.817, 0.593 + 0.391 * min(sx, sz))
      s.level(key, x, z, yaw, tone, i, w, v, t)
      s.wall(
        x,
        z,
        3.627 * w,
        2.621 * t,
        (key === 'lathe' ? 2.831 : 2.346) * v + s.surface(x, z),
        yaw,
        -0.898,
      )
      s.shade(x, z, 2.367 * max(w, t), 0.512)
      s.light(x * 0.726, 4.834 * sy + h, z, 0.384)
      displays.push({ x, z, yaw, key, w, t, v })
    }
    s.light(0, 5.553 * sy + h, 3.573 * sz * a, 0.724)
  }
  s.level('rails', 0, 0, 0, tone, i, sx, 1, sz)
  ;(plan.works ??= []).push({ s, i, name: works[i][0], sx, sy, sz, h, displays })
}
function craneShoe(b, k, x, z) {
  b.box(x, 2.83, z, 0.745, 7.036, 0.752, clinker, S.stack)
  b.box(x, 0.405, z, 0.898, 2.198, 0.916, grey, M.concrete)
  if (k) {
    b.box(x, 1.518, z, 0.965, 0.18, 0.957, oatmeal, M.lime)
    b.box(x, 5.894, z, 0.87, 0.22, 0.867, oatmeal, M.lime)
    b.box(x, 6.172, z, 1.087, 0.236, 0.969, iron, M.iron)
    for (let e of bm) {
      const a = x + e * 0.381
      b.box(a, 3.754, z, 0.061, 4.332, 0.231, iron, M.iron)
      if (k === 2) {
        for (let t of bm) b.box(a, 3.727, z + 0.122 * t, 0.076, 4.233, 0.028, black, M.iron)
        for (let j = 0; j < 12; j++)
          b.tube(x + e * 0.349, 1.599 + j * 0.337, z, 0.049, 0.129, grey, M.iron, 6)
      }
    }
  }
}
function truss(b, k, z) {
  const main = (p, q, w, c, m) => b.beam([p[0], p[1], z], [q[0], q[1], z], w, c, m)
  main([-7.296, 6.104], [7.296, 6.104], 0.213, iron, M.iron)
  main([0, 6.181], [0, 8.465], 0.114, black, M.iron)
  for (let e of bm) {
    main([0.0, 8.545], [e * 7.315, 6.327], 0.177, iron, M.iron)
    if (k) {
      for (let j = 0; j < 5; j++) {
        const x = e * 1.392 * j,
          v = x + 1.392 * e
        const high = 8.571 - abs(x) * 0.302
        main([x, high], [v, 6.14], 0.105, 0xf5e3b4, S.glaze)
        if (j > 0) main([x, high], [x, 6.14], 0.098, iron, M.iron)
        if (k === 2)
          for (let f of bm) {
            b.box(x, 6.195, z + 0.121 * f, 0.341, 0.409, 0.028, iron, M.iron)
            for (let j of bm)
              jewel(b, x + j * 0.11, 6.24, z + 0.139 * f, 0.027, 0.027, chrome, M.steel, 6, 3)
          }
      }
      main([e * 5.738, 6.069], [e * 6.89, 4.486], 0.142, iron, M.iron)
      if (k === 2) b.box(0, 6.024, z, 0.251, 0.079, 0.258, gold, M.brass)
    }
  }
}
// Cream steel frames. Deep blue-green glazing reflects the fields
// overhead and the workshop lights take over towards dusk.
function bays(b, k, s) {
  const x = s * 7.08
  for (let i = 0; i < 4; i++) craneShoe(b, k, x, 4.86 * (i - 1.5))
  b.box(x, 1.268, 0, 0.364, 3.992, 14.554, clinker, S.stack)
  b.box(x, 4.172, 0, 0.222, 3.932, 14.522, 0x9db7bb, S.lattice)
  if (!k) return
  b.box(x, 3.109, 0, 0.562, 0.346, 14.563, oatmeal, M.concrete)
  b.box(x, 6.018, 0, 0.458, 0.508, 14.487, clinker, S.stack)
  b.box(x, 5.143, 0, 0.377, 0.092, 14.516, iron, M.iron)
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 4.86
    b.box(x, 4.524, z, 0.26, 2.573, 0.177, iron, M.iron)
    if (k === 2) {
      for (let j of bm) {
        const a = x + j * 0.202
        b.box(a, 2.131, z, 0.082, 0.124, 4.197, stoneRim, M.concrete)
        for (let m = 0; m < 4; m++)
          b.box(a, 2.781, z + (m - 1.5) * 0.983, 0.112, 0.322, 0.715, grey, S.louver)
      }
      for (let v = -3; v <= 3; v++)
        if (v !== 0) b.box(x, 4.613, z + 0.549 * v, 0.261, 2.773, 0.041, iron, M.iron)
    }
  }
  // Roof water runs down into a pair of cast drains.
  for (let e of bm) {
    const at = (q, y, z) => [(7.074 + q) * s, y, e * (7.315 + z)]
    pipe(
      b,
      [at(0.387, -0.827, 0), at(0.387, 5.519, 0), at(0.538, 5.952, 0), at(0.539, 6.467, 0)],
      0.104,
      black,
      M.iron,
      k === 2 ? 11 : 6,
    )
    if (k === 2) {
      for (let h = 0.47; h <= 5.513; h += 0.871)
        b.tube(s * 7.461, h, 7.315 * e, 0.133, 0.088, grey, M.steel, 10)
      b.box(s * 7.556, 2.12, 7.31 * e, 0.036, 0.55, 0.074, pale, M.paint)
    }
  }
}
export const pale = 0xebe5c1,
  stoneRim = 0x877c68
function skylight(b, k) {
  const roof = (x, y, z, w, v, d, c, m) => {
    const A = [x, y, -d],
      B = [w, v, -d],
      C = [w, v, d],
      D = [x, y, d]
    b.quad(A, B, C, D, c, m, abs(w - x), 2 * d)
    if (k)
      for (let e of bm) {
        b.beam([x, y, d * e], [w, v, d * e], 0.152, iron, M.iron)
        b.beam([x, y - 0.104, d * e], [w, v - 0.104, d * e], 0.186, chrome, M.steel)
      }
  }
  for (let e of bm) {
    roof(1.684 * e, 8.367, 0, 7.689 * e, 6.551, 8.073, 0x79736a, S.seam)
    roof(0, 9.97, 0, 1.926 * e, 9.508, 7.904, 0x665647, S.seam)
    b.box(1.727 * e, 8.937, 0, 0.249, 1.307, 15.68, glass, S.lattice)
    b.box(7.515 * e, 6.407, 0, 0.368, 0.241, 16.168, ink, M.iron)
    if (k) {
      b.box(e * 1.755, 8.362, 0, 0.387, 0.157, 15.742, iron, M.iron)
      b.box(e * 1.755, 9.492, 0, 0.39, 0.165, 15.824, iron, M.iron)
      for (let z = -7.68; z <= 7.721; z += 0.96)
        b.box(1.715 * e, 8.891, z, 0.283, 1.199, 0.091, iron, M.iron)
      if (k === 2) {
        for (let z = -7.811; z <= 7.986; z += 0.863) {
          b.beam([1.783 * e, 8.367, z], [7.677 * e, 6.597, z], 0.039, grey, M.steel)
          b.beam([0, 10.002, z], [1.926 * e, 9.548, z], 0.037, grey, M.steel)
        }
        for (let j = 0; j < 4; j++)
          b.box((2.26 + j * 1.376) * e, 8.033 - j * 0.416, 0, 0.169, 0.183, 15.81, iron, M.iron)
      }
    }
  }
  b.box(0, 9.949, 0, 0.284, 0.197, 15.997, black, M.iron)
}
function nameboard(b, k) {
  if (!k) return
  b.box(0, 5.426, 7.713, 4.917, 1.616, 0.251, ink, M.iron)
  b.box(0, 5.426, 7.819, 4.826, 1.536, 0.121, chrome, M.steel)
  b.quad(
    [-2.365, 4.698, 7.897],
    [2.365, 4.698, 7.897],
    [2.365, 6.157, 7.897],
    [-2.365, 6.157, 7.897],
    0xffffff,
    S.gable,
  )
  for (let a of bm) {
    b.box(a * 1.674, 6.061, 7.619, 0.164, 1.226, 0.116, black, M.iron)
    if (k === 2) {
      b.beam([a * 1.676, 6.377, 7.434], [a * 1.676, 6.377, 7.993], 0.052, black, M.iron)
      b.box(a * 1.684, 6.371, 7.998, 0.832, 0.137, 0.118, iron, M.iron)
      b.box(a * 1.684, 6.316, 7.992, 0.791, 0.063, 0.097, flame, M.bulb)
    }
  }
}
function endWall(b, k) {
  b.quad(
    [-7.035, 6.17, 7.413],
    [7.035, 6.17, 7.413],
    [1.663, 8.253, 7.413],
    [-1.663, 8.253, 7.413],
    glass,
    S.lattice,
  )
  b.box(0, 8.822, 7.614, 3.356, 1.423, 0.381, grey, S.louver)
  b.quad([-1.839, 9.419, 7.8], [1.839, 9.419, 7.8], [0.061, 9.97, 7.8], [-0.061, 9.97, 7.8], black, M.iron)
  b.box(0, 6.168, 7.382, 14.469, 0.752, 0.622, clinker, S.stack)
  for (let a of bm) {
    b.box(a * 5.679, 2.609, 7.323, 2.659, 6.636, 0.619, 0xe7d8a3, S.glaze)
    b.box(a * 4.289, 2.611, 7.321, 0.346, 6.653, 0.546, iron, M.iron)
    if (!k) continue
    const x = a * 4.29
    b.box(x, 1.066, 7.606, 0.364, 3.012, 0.111, gold, M.paint)
    for (let y = 0.06; y < 2.47; y += 0.449) {
      blade(b, [x - 0.184, y, 7.678], [x + 0.184, y + 0.17, 7.678], 0.038, 0.182, black, M.iron)
    }
    b.box(a * 5.651, 5.166, 7.664, 2.166, 0.788, 0.077, glass, S.lattice)
    if (k === 2) {
      for (let i = -6; i <= 6; i++) {
        let x = a * 5.679 + i * 0.174
        b.box(x, 2.328, 7.642, 0.023, 4.702, 0.029, 0xcdbaa3, S.glaze)
        b.box(x, 2.328, 7.009, 0.024, 4.702, 0.029, 0xb8a42c, S.glaze)
      }
      b.box(a * 5.632, 4.781, 7.718, 2.442, 0.104, 0.125, chrome, M.steel)
      b.box(a * 5.633, 1.241, 7.011, 2.532, 0.078, 0.116, ink, M.iron)
      for (let j = -3; j <= 3; j++) {
        jewel(b, a * 5.63 + j * 0.283, 4.559, 7.669, 0.026, 0.026, iron, M.steel, 5, 3)
        jewel(b, a * 5.63 + j * 0.283, 0.327, 7.668, 0.026, 0.026, grey, M.steel, 5, 3)
      }
      b.box(a * 5.641, 1.581, 7.632, 2.217, 0.297, 0.063, iron, M.iron)
      b.box(a * 4.916, 1.576, 7.701, 0.07, 0.418, 0.112, chrome, M.steel)
      for (let j of [-1, 0, 1]) {
        const x = a * 5.666 + j * 0.733
        b.box(x, 5.17, 7.706, 0.045, 0.789, 0.051, black, M.iron)
        if (!j) continue
        const a0 = [a * 5.676 + j * 0.927, 2.994, 7.666]
        const a1 = [a * 5.676 - j * 0.927, 4.469, 7.666]
        b.beam(a0, a1, 0.108, ink, M.iron)
      }
    }
    for (let j = 0; j <= 5; j++) {
      const x = 1.031 * j,
        y = 8.93 - 0.39 * x
      if (k === 2) b.box(a * x, (y + 6.489) * 0.5, 7.404, 0.113, y - 6.489, 0.129, iron, M.iron)
    }
    b.beam([a * 1.685, 8.189, 7.423], [a * 6.714, 6.361, 7.423], 0.151, iron, M.iron)
    b.box(a * 1.697, 8.844, 7.679, 0.142, 1.469, 0.271, black, M.iron)
    if (k === 2) {
      b.box(a * 4.467, 4.398, 7.754, 0.226, 0.408, 0.213, black, M.iron)
      b.box(a * 4.467, 4.362, 7.872, 0.16, 0.293, 0.112, flame, M.bulb)
    }
  }
  nameboard(b, k)
}
export function factory(b, k) {
  skylight(b, k)
  for (let e of bm) {
    bays(b, k, e)
    pivot(b, 0, 0, 0, e === 1 ? 0 : PI, () => endWall(b, k))
  }
  if (!k) return
  for (let i = -1.5; i <= 1.5; i++) {
    const z = i * 4.86
    truss(b, k, z)
    if (abs(i) === 1.5) continue
    for (let x of [-3.893, 0, 3.893]) {
      pipe(
        b,
        [
          [x, 6.103, z],
          [x, 5.083, z],
        ],
        0.029,
        iron,
        M.iron,
        5,
      )
      b.tube(x, 4.974, z, 0.232, 0.256, black, M.iron, k === 2 ? 18 : 8)
      jewel(b, x, 4.925, z, 0.189, 0.271, flame, M.bulb, k === 2 ? 12 : 7, k === 2 ? 6 : 4)
      if (k === 2)
        turned(
          b,
          x,
          0,
          z,
          [
            [0.387, 4.858],
            [0.375, 4.928],
            [0.213, 5.067],
            [0.143, 5.234],
          ],
          ink,
          M.iron,
          17,
        )
    }
  }
}
export function track(b, k) {
  for (let a of bm) {
    const x = a * 1.353
    b.box(x, -0.012, 0, 0.186, 0.083, 16.367, black, M.iron)
    b.box(x, 0.036, 0, 0.114, 0.025, 16.373, grey, M.steel)
    if (k)
      for (let j = -9; j <= 9; j++) {
        let z = 0.844 * j
        b.box(x, 0.011, z, 0.374, 0.037, 0.207, iron, M.iron)
        for (let w of bm) b.tube(x + w * 0.128, 0.027, z, 0.029, 0.022, chrome, M.steel, 6)
      }
    if (k)
      for (let m of bm) {
        b.box(a * 3.167, 0.011, 4.188 * m, 0.069, 0.017, 6.216, gold, M.paint)
        b.box(a * 4.755, 0.014, 7.276 * m, 3.238, 0.022, 0.083, gold, M.paint)
      }
  }
}
export function factoryDraw(draw) {
  draw('workshop', factory, [
    [2, 22, 11, 0, 0],
    [1, 76, 33, 53, 27],
    [0, 612, 296, 241, 132],
  ])
  draw('rails', track, [
    [1, 15, 7, 0, 0],
    [0, 108, 47, 39, 22],
  ])
}
