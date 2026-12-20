import { inc, radial, along, ink as C, finish as M } from './iron.js'
import { keepsakes, plush, ribbon } from './plush.js'
import { tau, dressing } from './bearings.js'
import { stalls, toField } from './sites.js'
import { tickets } from './press.js'
import { curl } from './carving.js'
const { cos, sin, PI } = Math
const b = C.brass,
  g = M.brass,
  r = C.red,
  k = C.gold,
  i = C.cream,
  u = C.ocean,
  w = C.white
const lip = 1.029
export function item(q, x, y, z, col = 0, scale = 1, spin = 0, index = 0) {
  const [u, v] = toField(q, x, z)
  return { ...dressing(u, q.y + y, v, q.a + spin, col, index), flat: true, scale }
}
function shelves(F) {
  const mid = F.relief,
    fine = F.joinery
  for (let row of [0, 1]) {
    const y = lip + row * 0.778
    F.box(0, y - 0.048, -1.546, 5.244, 0.097, 0.597, C.wood, M.wood)
    if (!row) F.box(0, 0.514, -1.583, 5.277, 0.939, 0.523, C.wood, M.wood)
    if (!mid) continue
    F.box(0, y - 0.036, -1.237, 5.282, 0.068, 0.051, k, g)
    if (fine)
      for (let s of [-1, 1])
        for (let j = 0; j < 3; j++) {
          let x = s * (0.437 + j * 0.856)
          F.beam([x, y - 0.042, -1.287], [x, y - 0.474, -1.866], 0.046, C.gun, M.steel)
        }
  }
  for (let s of [-1, 1]) F.box(2.573 * s, 1.89, -1.539, 0.11, 1.774, 0.577, C.wood, M.wood)
  if (!mid) return
  // Cast register with rounded shoulders, a price drum, keys that
  // lift to a second row, a front handle and a divided change tray.
  const x = 2.041,
    z = 1.743
  F.box(x, 1.116, z, 0.555, 0.164, 0.409, C.slate, M.steel)
  F.box(x, 1.166, z, 0.509, 0.169, 0.388, b, g)
  F.box(x, 1.273, z + 0.049, 0.476, 0.236, 0.294, C.ocean)
  F.box(x, 1.433, z + 0.067, 0.412, 0.103, 0.192, C.deep)
  F.box(x, 1.458, z + 0.17, 0.344, 0.074, 0.025, C.cream, M.lit)
  if (!fine) return
  F.rod([x - 0.231, 1.335, z + 0.073], [x + 0.231, 1.335, z + 0.073], 0.131, b, g, 20)
  for (let j = -3; j <= 3; j++) {
    for (let h = 0; h < 2; h++) {
      let u = x + j * 0.067,
        v = 1.228 + 0.036 * h
      F.tube(u, v, z - 0.126 + 0.047 * h, 0.019, 0.031, C.black, 0, 8)
      F.tube(u, v + 0.032, z - 0.126 + 0.047 * h, 0.017, 0.006, C.cream, 0, 8)
    }
    if (j > -3 && j < 3) F.box(x + j * 0.055, 1.449, z + 0.187, 0.026, 0.051, 0.007, C.black)
  }
  F.rod([x + 0.25, 1.318, z + 0.078], [x + 0.331, 1.318, z + 0.078], 0.029, k, g, 9)
  F.rod([x + 0.323, 1.318, z + 0.078], [x + 0.323, 1.137, z - 0.135], 0.017, k, g, 8, false)
  F.rod([x + 0.322, 1.137, z - 0.135], [x + 0.429, 1.137, z - 0.135], 0.028, C.gun, 0, 7)
  F.box(x - 0.521, 1.052, z, 0.399, 0.048, 0.237, C.wood, M.wood)
  for (let a of [-1, 1]) F.box(x - 0.521 + 0.18 * a, 1.073, z, 0.035, 0.047, 0.237, b, g)
  for (let j = 0; j < 9; j++)
    F.tube(
      x - 0.612 + 0.141 * sin(j * 0.822),
      1.075 + 0.004 * j,
      z + 0.07 * cos(j),
      0.026,
      0.004,
      j % 2 ? k : C.nickel,
      g,
      10,
    )
}
function preserve(F) {
  const n = F.joinery ? 16 : 8
  if (!F.relief) {
    F.box(0, 0.144, 0, 0.203, 0.288, 0.211, C.white, M.tint)
    return
  }
  F.spin(
    [0, 0, 0],
    [
      [0, 0.084],
      [0.011, 0.103, w, M.tint],
      [0.057, 0.112, w, M.cloudTint],
      [0.072, 0.112, k, g],
      [0.211, 0.112, i],
      [0.221, 0.113, k, g],
      [0.261, 0.111, w, M.tint],
      [0.304, 0.088, w, M.cloudTint],
      [0.312, 0.098, b, g],
      [0.344, 0.098, k, g],
      [0.349, 0.0, b, g],
    ],
    i,
    0,
    n,
  )
  if (F.joinery) {
    F.ellipsoid([0, 0.141, 0.108], 0.047, 0.046, 0.013, w, M.tint, n, 7)
    F.rim([0, 0.141, 0.111], 0.051, 0.006, k, g, n, 6)
    F.rod([0, 0.173, 0.117], [0.041, 0.217, 0.116], 0.005, u, 0, 6, true, 0.015)
    for (let j = 0; j < 12; j++) {
      const q = radial(0.099, (j * PI) / 6, 0.321)
      F.tube(...q, 0.005, 0.013, b, g, 5)
    }
  }
}
function syrup(F) {
  const mid = F.relief,
    fine = F.joinery,
    n = fine ? 16 : 9
  if (!mid) {
    F.box(0, 0.201, 0, 0.114, 0.402, 0.124, w, M.tint)
    return
  }
  F.spin(
    [0, 0, 0],
    [
      [0, 0.057],
      [0.022, 0.067],
      [0.091, 0.066],
      [0.096, 0.068, k, g],
      [0.207, 0.068, i],
      [0.216, 0.068, k, g],
      [0.26, 0.066],
      [0.278, 0.061],
      [0.313, 0.041],
      [0.343, 0.028],
      [0.418, 0.021],
      [0.424, 0.027, r],
      [0.439, 0.027, r],
      [0.442, 0, C.cream],
    ],
    w,
    M.cloudTint,
    n,
  )
  if (fine) {
    F.ring([0, 0.151, 0.069], 0, 0.033, w, M.tint, 14)
    F.ring([0, 0.151, 0.07], 0.036, 0.039, b, g, 16)
    F.ring([0, 0.151, 0.071], 0, 0.019, k, g, 12)
    F.rod([-0.038, 0.224, 0.052], [-0.018, 0.326, 0.026], 0.003, C.white, M.lit, 5)
  }
}
function cotton(F) {
  if (F.relief) F.rod([0, 0, 0], [0, 0.496, 0], 0.014, 0xf9c895, M.wood, 8)
  F.ellipsoid([0, 0.468, 0], 0.14, 0.199, 0.131, w, M.velvetTint, F.joinery ? 18 : 8, F.joinery ? 9 : 5)
  if (!F.joinery) return
  for (let j = 0; j < 18; j++) {
    const a = j * 2.4435
    const y = (j - 8.5) / 9
    const x = Math.sqrt(1 - y * y) * 0.104
    F.ellipsoid(
      radial(x, a, 0.469 + y * 0.164),
      0.057,
      0.065,
      0.065,
      j % 2 ? C.enamel : w,
      M.velvetTint,
      8,
      5,
    )
  }
}
function poster(F) {
  F.box(0, 0.172, 0, 0.527, 0.343, 0.047, C.oak, M.wood)
  F.board(0, 0.172, 0.027, 0.502, 0.314, tickets.view, 1, M.portraits)
  if (F.relief) for (let s of [-1, 1]) F.box(0, 0.172 + s * 0.167, 0.028, 0.557, 0.016, 0.018, b, g)
}
function latticePie(F) {
  const fine = F.joinery
  const n = fine ? 28 : 14
  F.spin(
    [0, 0, 0],
    [
      [0, 0.147],
      [0.054, 0.191, C.nickel, M.steel],
      [0.064, 0.204, b, g],
      [0.075, 0.182, 0xd49041],
      [0.083, 0.148, 0x94262c],
      [0.086, 0, 0xb61d2c],
    ],
    C.oak,
    0,
    n,
  )
  if (!F.relief) return
  F.rim([0, 0.084, 0], 0.172, 0.022, 0xc77931, 0, n, 5, 0, tau, 'y')
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.046,
      z = Math.sqrt(0.172 ** 2 - x * x)
    F.box(x, 0.088, 0, 0.029, 0.012, 2 * z, 0xf4ae64)
    F.box(0, 0.096, x, 2 * z, 0.013, 0.029, 0xd58b43)
  }
  if (fine)
    for (let j = 0; j < 27; j++) {
      F.ellipsoid(radial(0.178, (j * tau) / 27, 0.089), 0.021, 0.022, 0.021, 0xde8845, 0, 8, 5)
    }
}
export function twist(F) {
  const x = 0.176,
    h = 0.123,
    z = 0.056
  const plan = [
    [-0.102, -0.113, z],
    [-0.089, -0.036, z],
    [0.025, 0.022, z * 0.48],
    [0.113, 0.122, 0],
    [x, h * 0.467, 0],
    [0.161, -0.065, 0],
    [0.071, -0.11, 0],
    [0, -0.117, 0],
    [-0.071, -0.113, 0],
    [-0.161, -0.079, 0],
    [-x, 0.051, 0],
    [-0.122, 0.125, 0],
    [-0.026, 0.029, -0.019],
    [0.083, -0.043, 0],
    [0.112, -0.103, 0.027],
  ]
  if (!F.relief) {
    F.box(0, 0.018, 0, 0.251, 0.184, 0.071, 0xe59432)
    return
  }
  curl(F, plan, 0.033, 0xc56820, 0, F.joinery ? 9 : 6, F.joinery ? 4 : 1, 0.786)
  if (F.joinery)
    for (let j = 0; j < 35; j++) {
      const t = (j * 0.3934) % 1
      const a = j % 14
      const p = along(plan[a], plan[a + 1], t)
      F.box(p[0], p[1], p[2] + 0.033, 0.011, 0.009, 0.009, 0xfce2b5)
    }
}
function corn(F) {
  const prep = F.joinery,
    n = prep ? 28 : 14
  const huge = F.relief
  const tan = 0xefbe67
  if (!huge) {
    F.box(0, 0.185, 0, 0.291, 0.37, 0.283, r)
    return
  }
  F.spin(
    [0, 0, 0],
    [
      [0, 0.124],
      [0.018, 0.13],
      [0.302, 0.178],
      [0.31, 0.181],
    ],
    i,
    0,
    n,
  )
  F.rim([0, 0.3, 0], 0.18, 0.012, i, 0, n, 4, 0, tau, 'y')
  for (let j = 0; j < 14; j += 2)
    F.spin(
      [0, 0, 0],
      [
        [0, 0.131],
        [0.302, 0.181],
      ],
      r,
      0,
      2,
      (j * PI) / 7,
      ((j + 1) * PI) / 7,
    )
  F.ellipsoid([0, 0.319, 0], 0.171, 0.101, 0.176, tan, 0, n, 6)
  if (!prep) return
  for (let j = 0; j < 53; j++) {
    const a = j * 0.369347 * tau,
      d = Math.sqrt(j / 53)
    const p = radial(0.17 * d, a, 0.344 + 0.072 * Math.sqrt(1 - d * d) + 0.014 * sin(j))
    F.ellipsoid(p, 0.028, 0.029, 0.026, j % 3 ? i : tan, 0, 6, 4)
  }
}
function dog(F) {
  if (!F.relief) {
    F.box(0, 0.236, 0, 0.097, 0.322, 0.102, 0xe78021)
    return
  }
  F.rod([0, 0, 0], [0, 0.241, 0], 0.011, 0xc77841, M.wood, 6)
  F.spin(
    [0, 0.142, 0],
    [
      [0, 0],
      [0.021, 0.049],
      [0.07, 0.061],
      [0.274, 0.059],
      [0.312, 0.051],
      [0.334, 0.003],
    ],
    0xc05d21,
    0,
    12,
  )
  const at = (t) => [0.042 * sin(14 * t), 0.451 - 0.261 * t, 0.051 + 0.011 * cos(14 * t)]
  for (let j = 0; j < 14; j++) F.rod(at(j / 14), at((j + 1) / 14), 0.0088, 0xffcf41, 0, 5, false)
}
export function lemon(F) {
  const n = F.joinery ? 16 : 9
  F.spin(
    [0, 0, 0],
    [
      [0, 0.074],
      [0.021, 0.08],
      [0.208, 0.115],
      [0.22, 0.117, i],
    ],
    u,
    0,
    n,
  )
  F.ellipsoid([0, 0.216, 0], 0.107, 0.082, 0.109, 0xffe594, M.cloud, n, 5)
  if (!F.relief) return
  F.rod([0, 0.09, 0], [0.181, 0.496, 0], 0.012, r, 0, 7)
  if (F.joinery) {
    for (let j = 0; j < 8; j++) {
      const a = j * 0.026
      F.rod([0.078 + 0.447 * a, 0.263 + a, 0], [0.084 + 0.447 * a, 0.277 + a, 0], 0.013, i, 0, 7, false)
    }
    const p = [-0.086, 0.234, 0.064]
    F.ring(p, 0, 0.076, 0xf9cd3c, 0, 18)
    F.ring(inc(p, 0, 0, 0.003), 0.064, 0.072, i, 0, 18)
    for (let j = 0; j < 8; j++)
      F.beam(
        inc(p, 0, 0, 0.01),
        inc(p, 0.063 * sin((j * PI) / 4), 0.063 * cos((j * PI) / 4), 0.011),
        0.004,
        i,
      )
  }
}

// Mechanisms, tongs, price pegs and a narrow shelf behind the trays.
function hotwell(F) {
  F.box(0, 0.064, 0, 0.881, 0.134, 0.397, C.wood, M.wood)
  F.box(0, 0.134, 0, 0.906, 0.033, 0.41, C.nickel, M.steel)
  if (!F.relief) return
  for (let j of [-1, 1]) {
    F.box(j * 0.427, 0.387, -0.169, 0.035, 0.466, 0.035, b, g)
    F.box(j * 0.431, 0.573, 0, 0.031, 0.029, 0.411, b, g)
    F.box(j * 0.431, 0.369, 0.172, 0.038, 0.469, 0.031, b, g)
    F.rod([j * 0.299, 0.06, 0.193], [j * 0.299, 0.06, 0.231], 0.042, C.gun, M.steel, 9)
  }
  F.box(0, 0.619, 0, 0.922, 0.088, 0.458, w, M.tint)
  F.box(0, 0.583, 0.229, 0.942, 0.023, 0.026, k, g)
  F.box(0, 0.53, -0.036, 0.714, 0.051, 0.067, C.bulb, M.lit)
  F.bulbs([-0.238, 0.487, -0.019], [0.238, 0.487, -0.019], 3, 0.038, C.bulb)
  if (F.joinery)
    for (let j = -3; j <= 3; j++) {
      F.box(j * 0.102, 0.061, 0.201, 0.078, 0.026, 0.016, i)
      if (!j) continue
      F.tube(j * 0.112, 0.156, -0.055, 0.051, 0.014, C.brass, g, 10)
    }
}
function kettle(F) {
  const n = F.joinery ? 32 : 14
  const metal = M.steel
  F.box(0, 0.131, 0, 0.447, 0.251, 0.369, C.red)
  F.spin(
    [0, 0.228, 0],
    [
      [0, 0.168],
      [0.024, 0.168, b, g],
      [0.031, 0.241],
      [0.091, 0.241],
      [0.126, 0.308],
      [0.262, 0.341],
      [0.281, 0.347, b, g],
      [0.302, 0.338, k, g],
      [0.307, 0.323],
      [0.266, 0.31],
      [0.125, 0.27],
      [0.109, 0.073],
      [0.182, 0.054, r],
      [0.193, 0, i],
    ],
    C.nickel,
    metal,
    n,
  )
  if (!F.relief) return
  F.box(0, 0.104, 0.196, 0.286, 0.109, 0.043, C.slate)
  for (let u of [-0.073, 0.073]) {
    F.rod([u, 0.106, 0.217], [u, 0.106, 0.253], 0.03, u < 0 ? C.fire : C.steel, u < 0 ? M.lit : metal, 12)
  }
  for (let j = 0; j < 4; j++) {
    let x = sin(j * PI * 0.5),
      z = cos(j * PI * 0.5)
    F.tube(x * 0.194, 0.23, z * 0.134, 0.029, 0.049, C.black, M.rubber, 6)
  }
}
function crusher(F) {
  const n = F.joinery ? 26 : 12
  F.spin(
    [0, 0, 0],
    [
      [0, 0.148],
      [0.081, 0.148],
      [0.12, 0.181, b, g],
      [0.193, 0.181, u],
      [0.229, 0.142, b, g],
      [0.39, 0.229],
      [0.62, 0.235],
      [0.643, 0.237, i],
      [0.655, 0.258, r],
      [0.68, 0.199, b, g],
      [0.725, 0.061, r],
      [0.727, 0, k, g],
    ],
    C.nickel,
    M.steel,
    n,
  )
  for (let a of [-1, 1]) {
    let x = 0.193 * a
    F.rod([x, 0, 0], [x, 0.721, 0.016], 0.033, k, g, F.joinery ? 10 : 5)
    F.tube(x, 0.0, 0, 0.076, 0.032, b, g, 10)
  }
  if (!F.relief) return
  F.spin(
    [0, 0.289, 0.026],
    [
      [0, 0.196],
      [0.167, 0.248],
    ],
    0xffb11e,
    M.canvasLit,
    n,
    PI * 1.669,
    PI * 2.331,
  )
  F.rod([0, 0.413, 0.171], [0, 0.392, 0.341], 0.032, b, g, 11)
  F.tube(0, 0.326, 0.334, 0.036, 0.173, C.steel, M.steel, 9)
  F.tube(0, 0.469, 0.334, 0.064, 0.048, C.ocean, 0, 10)
  if (F.joinery) for (let j = -4; j <= 4; j++) F.box(j * 0.026, 0.121, 0.174, 0.011, 0.041, 0.027, i)
}
function rosette(F) {
  ribbon(F, [0, 0, 0], 0.166, 0x295d83)
}
function rack(F) {
  F.box(0, 0.047, 0, 1.817, 0.094, 0.426, C.wood, M.wood)
  F.box(0, 0.096, 0.207, 1.916, 0.052, 0.036, b, g)
  for (let j of [-1, 1]) {
    F.box(j * 0.892, 0.102, 0, 0.047, 0.119, 0.454, b, g)
  }
}
export function goodsPlan(add) {
  const work = stalls.filter((q) => !q.game)
  add('shelves', shelves, work, [7.23, 26, 66], [4.812, 15, 39])
  const names = [
    'ice',
    'floss',
    'soda',
    'dog',
    'buckles',
    'stands',
    'corn',
    'jam',
    'pie',
    'hare',
    'bread',
    'prints',
  ]
  const designs = [
    lemon,
    cotton,
    syrup,
    dog,
    rosette,
    rack,
    corn,
    preserve,
    latticePie,
    null,
    twist,
    poster,
  ]
  const count = [15, 12, 21, 19, 0, 0, 9, 14, 10, 9, 11, 8]
  const items = Array.from({ length: 12 }, () => [])
  const toys = [[], [], [], []]
  const counters = [[], [], []]
  const palette = [
    [0xf9d747, 0xf57183, 0x77ba5f],
    [0xffb4c1, 0xb3e8f2, 0xe2aedc, 0xefefca],
    [0x61293e, 0x18795c, 0x69271e, 0xed781e],
    [0xe69437],
    [0x2f628e],
    [0xc72626],
    [0xce3126],
    [0xf8962f, 0xb42339, 0x762138, 0x8cad3c],
    [0xf8b456],
    [w],
    [0xd88836],
    [0xd2893c],
  ]
  function offer(q, x, y, z, id, choice, scale, rotation = 0) {
    let suit = choice % 4
    let colours = palette[id]
    let tint = id === 9 ? keepsakes[suit].ink : colours[choice % colours.length]
    let pack = id === 9 ? toys[suit] : items[id]
    pack.push(item(q, x, y, z, tint, scale, rotation, choice % 8))
  }
  for (let q of work) {
    const id = q.index
    for (let j = 0; j < 2; j++) {
      const n = count[id] - (j && count[id] > 10 ? 3 : 0)
      for (let v = 0; v < n; v++) {
        if ((v + 3 * j + 2 * id) % 13 === 1) continue
        const y = lip + j * 0.778 + (id === 10 ? 0.177 : 0)
        const x = ((v - (n - 1) * 0.5) * 4.82) / n
        const scale = id === 9 ? 0.667 : id === 8 ? 1.051 : 0.841 + 0.178 * cos(v * 1.054)
        offer(q, x, y, -1.462 + 0.021 * sin(v * 1.249), id, 2 * j + v, scale, 0.126 * sin(v * 1.814))
      }
    }
    const hot = id === 3 || id === 10 || id === 6 || id === 8
    const churn = id === 1
    const crush = id === 0 || id === 2
    const left = -1.032
    const y = lip + 0.003,
      z = 1.78
    if (hot || churn || crush) counters[hot ? 0 : churn ? 1 : 2].push(item(q, left, y, z, q.ink))
    else items[5].push(item(q, -0.956, y, z, q.ink, 0.82))
    const n = churn ? 4 : crush ? 6 : hot ? 3 : 4
    for (let j = 0; j < n; j++) {
      const size = hot ? 0.623 : churn ? 0.716 : crush ? 0.803 : 0.673
      const x = left + (j - 0.5 * (n - 1)) * (hot ? 0.248 : churn ? 0.211 : crush ? 0.242 : 0.311)
      const lift = hot ? 0.154 + (id === 10 ? 0.145 : 0) : 0.084
      if (churn || crush) continue
      offer(q, x, y + lift, z, id, j + 6, size, 0.121 * sin(0.82 * j))
    }
    const k = id === 9 ? 2 : id === 11 ? 2 : id === 6 ? 3 : 4
    const food = id === 1 || id === 2 || id === 0 || id === 3 || id === 7
    const pitch = food ? 0.233 : 0.328
    for (let j = 0; j < k; j++) {
      let x = 0.741 + (j - (k - 1) * 0.5) * pitch
      const h = id === 10 ? 0.137 : 0
      let size = id === 9 ? 0.654 : id === 11 ? 0.69 : id === 1 ? 0.812 : 0.765
      offer(q, x, y + h, z + 0.013 * sin(1.121 * j), id, j + 3, size, 0.21 * cos(0.8 * j))
    }
    if (id === 7)
      for (let j = 0; j < 4; j++) {
        items[4].push(item(q, (j - 1.5) * 1.188, 2.473, -1.169))
      }
  }
  for (let q of [stalls[4], stalls[5]]) {
    for (let j of [-1, 1])
      for (let h of [0, 1, 2]) {
        offer(q, j * 2.258, lip + 0.612 * h, -1.112, 9, (j + 1) * 0.5 + h, 0.514, 0.187 * -j)
      }
  }
  for (let j = 0; j < 4; j++) {
    add('plush' + j, (F) => plush(F, j), toys[j], [4.71, 11, 35], [3.518, 8, 24])
  }
  for (let j = 0; j < designs.length; j++)
    if (designs[j]) add(names[j], designs[j], items[j], [4.16, 8.72, 25], [2.97, 6.425, 14])
  for (let [id, fn] of [hotwell, kettle, crusher].entries())
    add('machine' + id, fn, counters[id], [5.78, 16, 39], [3.641, 9, 21])
}
