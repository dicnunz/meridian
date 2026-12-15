// The front of the pavilion faces +Z. The key bed, strings and cymbal
// heights below also supply the inverse-kinematics targets.
import { M, jewel, tau } from '../../bell/iron.js'
import { pipe, turned, pivot, patch, bevel, pathOf } from '../../craft.js'
import { bm, ink, black, iron, chrome, brass, gold, walnut } from './works.js'
import { bill } from './bill.js'
const { PI, abs, cos, sin, hypot, min, max } = Math
const maple = 0x99491a,
  butter = 0xd69948,
  ebony = 0x181714,
  tan = 0xd6b979,
  metal = 0xbbbdaf
const ash = 0x4b382c,
  skin = 0xe7daba,
  marine = 0x245262,
  bottle = 0x296854
export const chairs = [
  { role: 'playerVibes', x: -0.616, z: 0.577, a: 0.027 },
  { role: 'playerBass', x: -2.516, z: -0.889, a: 0.223 },
  { role: 'playerReed', x: 1.358, z: 1.217, a: -0.196 },
  { role: 'playerDrums', x: 1.826, z: -1.45, a: -0.306 },
]
export const vibGap = 0.221
export const pianoZ = 3.426
export function orchestra(s, id, deck) {
  for (let [i, { role, x, z, a }] of chairs.entries()) {
    const [co, si] = [cos(a), sin(a)]
    const extension = i === 0 ? vibGap : 0
    if (i !== 2) s.place(role, x + si * extension, deck, z + co * extension, a)
    s.post(x, z, 0.306, deck + 1.729, deck - 0.1)
    s.shade(x, z, 0.772, 0.506)
    if (i === 0)
      s.wall(
        x + (vibGap + 0.498) * si,
        z + (vibGap + 0.498) * co,
        2.076,
        0.613,
        deck + 1.014,
        a,
        deck - 0.105,
      )
    if (i === 1) {
      s.post(x + 0.241, z + 0.353, 0.284, deck + 1.978, deck - 0.083)
    }
    if (i === 3) {
      s.wall(x + 0.353 * si, z + 0.353 * co, 1.749, 1.01, deck + 1.11, a, deck - 0.054)
    }
  }
  s.place('guestPiano', 0, deck, pianoZ)
  s.place('guestKeys', 0, deck, pianoZ)
  s.wall(0, pianoZ, 1.399, 0.612, deck + 1.03)
  s.shade(0, pianoZ, 0.941, 0.517)
  for (let e of bm) {
    let x = e * 3.183,
      z = 1.676,
      a = -e * 0.23
    s.place('hornCase', x, deck, z, a)
    s.wall(x, z, 0.737, 0.557, deck + 1.23, a)
    s.shade(x, z, 0.72, 0.527)
    s.place('monitor', 2.859 * e, deck, -2.687, 0.314 * e)
    s.post(2.859 * e, -2.687, 0.443, deck + 0.575)
  }
  s.place('cables', 0, deck, 0)
  s.place('scoreStand', 0.36, deck, 1.937, 0.32)
  s.post(0.36, 1.937, 0.197, deck + 1.349)
}
const flat = [false, true, false, true, false, false, true, false, true, false, true, false]
let keybars = [...Array(90)].fill(null),
  index = 0
for (let i = 53; i <= 89; i++) {
  const accidental = flat[i % 12],
    slot = index - (accidental ? 0.5 : 0)
  keybars[i] = {
    x: (10.5 - slot) * 0.0847,
    y: accidental ? 1.03 : 0.967,
    z: accidental ? 0.635 : 0.436,
    accidental,
  }
  if (!accidental) index++
}
export const barAt = (n) => keybars[n]
export const uprightString = 0.247
export const snare = [0.261, 0.781, 0.379],
  hiHat = [0.617, 0.861, 0.423],
  ride = [-0.57, 1.064, 0.556],
  tom = [-0.267, 0.828, 0.453]
function rack(b, k) {
  const edge = (x, y, z, w, h, d, c = ebony, m = M.iron) => b.box(x, y, z, w, h, d, c, m)
  for (let e of bm) {
    edge(0.974 * e, 0.918, 0.517, 0.093, 0.122, 0.626, walnut, M.wood)
    for (let z of [0.266, 0.774]) {
      let x = e * 0.944
      edge(x, 0.514, z, 0.055, 0.812, 0.056, metal, M.steel)
      b.beam([x, 0.12, z], [x, 0.881, z], 0.048, 0.048, metal, M.steel)
      b.tube(x, 0.004, z, 0.053, 0.105, ebony, M.rubber, 8)
      if (k) b.tube(x, 0.622, z, 0.036, 0.043, black, M.iron, 7)
    }
    edge(e * 0.939, 0.16, 0.514, 0.071, 0.071, 0.639)
    edge(0, 0.872, 0.512 + 0.208 * e, 1.891, 0.071, 0.069)
    edge(0.967 * e, 0.583, 0.516, 0.054, 0.046, 0.556, ebony, M.iron)
  }
  edge(0, 0.194, 0.573, 1.916, 0.043, 0.048)
  edge(0, 0.073, 0.369, 0.187, 0.025, 0.282, metal, M.steel)
  b.beam([0, 0.081, 0.298], [0, 0.902, 0.542], 0.027, 0.027, ebony, M.iron)
  edge(0, 0.829, 0.791, 1.956, 0.151, 0.043, marine, M.paint)
  if (k) bill(b, 14, 0, 0.835, 0.815, 0.266, 0.133)
  for (let n = 53; n <= 89; n++) {
    const { x, y, z, accidental } = keybars[n]
    const h = 0.607 - 0.0087 * (n - 53)
    const d = accidental ? 0.264 : 0.337 - 0.0021 * (n - 53)
    const w = accidental ? 0.068 : 0.0791
    if (k === 2) {
      bevel(b, x, y - 0.013, z, w, 0.028, d, 0.005, accidental ? 0x988971 : 0xdaba7f, M.brass, {
        coarse: true,
      })
      for (let e of bm) b.tube(x, y + 0.0007, z + e * d * 0.291, 0.005, 0.003, ebony, M.iron, 6)
    } else edge(x, y - 0.013, z, w, 0.027, d, accidental ? 0xa78e6f : 0xe6cb8d, M.brass)
    const rz = z + (accidental ? 0.012 : -0.017)
    b.tube(x, 0.844 - h, rz, 0.033, h, gold, M.brass, k === 2 ? 14 : k ? 9 : 5)
    if (k) {
      b.tube(x, 0.843 - h, rz, 0.036, 0.018, brass, M.brass, 8)
      b.tube(x, 0.839, rz, 0.034, 0.047, ebony, M.iron, k === 2 ? 12 : 8)
      b.tube(x, 0.899, rz, 0.034, 0.019, metal, M.steel, 8)
    }
  }
}
function bass(b, k) {
  const X = uprightString,
    Z = 0.324
  b.tube(X, 0.014, Z, 0.014, 0.341, metal, M.steel, 8)
  b.tube(X, 0.003, Z, 0.027, 0.071, ebony, M.rubber, 7)
  // The two bouts, narrow waist and spruce shoulders form a single
  // closed shell with an arched soundboard and bound edges.
  const rows = [
    [0.183, 0.031],
    [0.196, 0.131],
    [0.211, 0.19],
    [0.262, 0.24],
    [0.345, 0.277],
    [0.443, 0.291],
    [0.526, 0.273],
    [0.607, 0.216],
    [0.641, 0.211],
    [0.669, 0.225],
    [0.69, 0.164],
    [0.72, 0.142],
    [0.761, 0.134],
    [0.826, 0.137],
    [0.866, 0.158],
    [0.889, 0.199],
    [0.906, 0.189],
    [0.976, 0.209],
    [1.064, 0.204],
    [1.126, 0.177],
    [1.169, 0.144],
    [1.229, 0.111],
    [1.263, 0.066],
    [1.284, 0.047],
  ]
  const shape = k ? rows : rows.filter(([h], i) => [0, 2, 5, 8, 11, 14, 17, 19, 22, 23].includes(i))
  const p = shape.map(([y, w]) => [y, w, 0.087 * min(1, w * 10)])
  const n = k === 2 ? 36 : k ? 18 : 10
  patch(
    b,
    n,
    p.length - 1,
    (s, t, i, j) => {
      const [y, w, d] = p[j],
        a = s * tau,
        si = sin(a),
        co = cos(a)
      const z = Math.sign(co) * abs(co) ** 0.456 * d
      const lo = p[max(0, j - 1)],
        hi = p[min(j + 1, p.length - 1)]
      const dx = si * abs(si) ** 2.8,
        dz = co
      const dy = (-(hi[1] - lo[1]) / (hi[0] - lo[0])) * si * dx
      const m = hypot(dx, dy, dz) || 1
      return [[X + si * w, y, Z + z], [dx / m, dy / m, dz / m], s, t]
    },
    maple,
    M.wood,
  )
  b.beam([X, 0.913, Z + 0.07], [X, 1.842, Z + 0.052], 0.057, 0.047, ebony, M.wood)
  b.beam([X, 1.237, Z + 0.019], [X, 1.836, Z + 0.028], 0.051, 0.064, butter, M.wood)
  b.box(X, 0.763, Z + 0.097, 0.148, 0.096, 0.027, 0xe1aa63, M.wood)
  b.beam([X, 0.214, Z + 0.084], [X, 0.466, Z + 0.126], 0.072, 0.036, ebony, M.wood)
  b.box(X, 0.438, Z + 0.125, 0.153, 0.076, 0.024, ebony, M.wood)
  b.box(X, 1.879, Z + 0.043, 0.081, 0.21, 0.097, maple, M.wood)
  jewel(b, X, 1.977, Z + 0.063, 0.056, 0.067, maple, M.wood, k === 2 ? 19 : 9, k ? 8 : 5)
  if (k)
    for (let e of bm) {
      for (let t = 0; t < 2; t++) {
        let y = 1.83 + 0.087 * t
        b.beam([X, y, Z + 0.04], [X + e * 0.091, y, Z + 0.04], 0.013, 0.014, gold, M.brass)
        jewel(b, X + e * 0.094, y, Z + 0.05, 0.022, 0.023, brass, M.brass, 9, 6)
      }
      pipe(
        b,
        [
          [X + 0.112 * e, 0.712, Z + 0.069],
          [X + 0.084 * e, 0.633, Z + 0.092],
          [X + 0.114 * e, 0.591, Z + 0.079],
        ],
        0.008,
        ebony,
        M.iron,
        6,
      )
      pipe(
        b,
        [
          [X + 0.105 * e, 0.793, Z + 0.082],
          [X + 0.095 * e, 0.752, Z + 0.079],
          [X + 0.112 * e, 0.712, Z + 0.069],
        ],
        0.008,
        ebony,
        M.iron,
        6,
      )
      if (k === 2)
        for (let side of bm)
          pipe(
            b,
            p.map(([y, w, d]) => [X + e * w * 0.952, y, Z + side * d * 0.596]),
            0.008,
            0x6a3316,
            M.wood,
            6,
          )
    }
  if (k)
    for (let j = -1.5; j < 2; j++) {
      const x = X + j * 0.023
      const route = [
        [X + j * 0.032, 0.431, Z + 0.139],
        [X + j * 0.032, 0.808, Z + 0.134],
        [x, 1.836, Z + 0.086],
      ]
      pipe(b, route, 0.00182, metal, M.steel, 5)
    }
}
function shells(b, k) {
  function stand(x, z, y) {
    b.tube(x, 0.051, z, 0.014, y, chrome, M.steel, k ? 9 : 6)
    for (let i = 0; i < 3; i++)
      b.beam(
        [x, 0.289, z],
        [x + 0.166 * sin((tau * i) / 3), 0.023, z + 0.166 * cos((tau * i) / 3)],
        0.018,
        0.016,
        chrome,
        M.steel,
      )
    b.tube(x, y * 0.66, z, 0.023, 0.047, black, M.iron, 8)
  }
  function drum([x, y, z], r, h, c) {
    const n = k === 2 ? 25 : k ? 16 : 9
    b.tube(x, y - h, z, r, h, c, M.paint, n)
    b.tube(x, y - 0.014, z, r + 0.004, 0.017, skin, M.wood, n)
    if (!k) return
    for (let h0 of [y - 0.021, y - h]) b.tube(x, h0, z, r + 0.013, 0.023, chrome, M.steel, n)
    for (let i = 0; i < 9; i++) {
      let a = (tau * i) / 9
      b.tube(x + r * sin(a), y - h, z + r * cos(a), 0.008, h, metal, M.steel, 6)
    }
  }
  b.tube(0, 0.421, 0, 0.163, 0.093, black, M.seat, 16)
  stand(0, 0, 0.462)
  stand(snare[0], snare[2], snare[1] - 0.12)
  drum(snare, 0.176, 0.153, iron)
  drum(tom, 0.151, 0.181, marine)
  stand(tom[0], tom[2], tom[1] - 0.117)
  drum([-0.457, 0.684, -0.044], 0.197, 0.31, marine)
  for (let e of bm) b.tube(-0.449 + e * 0.129, 0.023, -0.041, 0.013, 0.48, chrome, M.steel, 6)
  // The front bass drum axis is horizontal.
  const count = k === 2 ? 32 : k ? 19 : 11
  const Z = 0.741,
    R = 0.306
  const point = (angle, z, r = R) => [r * cos(angle), 0.322 + r * sin(angle), Z + z]
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count,
      c = (tau * (i + 1)) / count
    b.quad(point(a, -0.201), point(c, -0.201), point(c, 0.201), point(a, 0.201), marine, M.paint)
    for (let e of bm) {
      let z = 0.201 * e
      b.quad(
        point(a, z),
        point(c, z),
        point(c, z, 0.001),
        point(a, z, 0.001),
        e > 0 ? 0xdac299 : 0x95896b,
        M.wood,
      )
      if (k)
        b.quad(
          point(a, z, 0.297),
          point(c, z, 0.297),
          point(c, z + 0.018 * e, 0.317),
          point(a, z + 0.018 * e, 0.317),
          chrome,
          M.steel,
        )
    }
  }
  if (k) {
    bill(b, 14, 0, 0.404, 0.945, 0.24, 0.12)
    for (let i = 0; i < 10; i++)
      b.beam(
        point((tau * i) / 10, -0.19, 0.316),
        point((tau * i) / 10, 0.19, 0.316),
        0.017,
        0.027,
        chrome,
        M.steel,
      )
  }
  for (let [x, y, z] of [hiHat, ride]) {
    const hi = x > 0,
      r = hi ? 0.177 : 0.242
    stand(x, z, y + 0.063)
    for (let j = 0; j < (hi && k ? 2 : 1); j++)
      turned(
        b,
        x,
        y - j * 0.031,
        z,
        [
          [r, -0.004],
          [r, 0],
          [r * 0.362, 0.018],
          [0.049, 0.031],
          [0.034, 0.046],
          [0.014, 0.048],
        ],
        j ? brass : gilt,
        M.brass,
        k === 2 ? 32 : k ? 17 : 10,
      )
    b.tube(x, y + 0.042, z, 0.017, 0.035, black, M.rubber, 8)
  }
  for (let e of bm) {
    b.box(e * 0.222, 0.032, 0.323, 0.112, 0.031, 0.284, ebony, M.iron)
    b.box(e * 0.222, 0.053, 0.323, 0.088, 0.011, 0.161, chrome, M.steel)
  }
}
const gilt = 0xe4ac45
function piano(b, k) {
  b.box(0, 0.881, 0, 1.396, 0.222, 0.534, ebony, M.paint)
  b.box(0, 0.963, -0.142, 1.368, 0.172, 0.263, ash, M.wood)
  const m = k === 2 ? 16 : k ? 10 : 6
  for (let e of bm)
    for (let f of bm) {
      const x = e * 0.597,
        z = f * 0.209
      b.tube(x, 0, z, 0.031, 0.866, metal, M.steel, m, 0.041)
      b.tube(x, 0, z, 0.037, 0.064, ebony, M.rubber, m)
      b.tube(x, 0.668, z, 0.041, 0.057, ebony, M.rubber, m)
    }
  b.box(0, 0.878, 0.253, 1.431, 0.204, 0.049, walnut, M.wood)
  b.box(0, 0.995, 0.012, 1.353, 0.066, 0.101, iron, M.iron)
  b.box(0, 0.821, 0.283, 1.412, 0.009, 0.016, brass, M.brass)
  if (k) {
    b.box(0, 1.01, 0.037, 1.296, 0.031, 0.007, 0x7c1f18, M.seat)
    if (k === 2) {
      b.box(-0.294, 1.049, -0.107, 0.121, 0.004, 0.06, marine, M.paint)
      for (let j = 0; j < 5; j++) {
        b.box(-0.329 + j * 0.018, 1.053, -0.11, 0.011, 0.005, 0.022, 0xf4db92, M.bulb)
        b.box(0.144 + j * 0.037, 1.05, -0.112, 0.024, 0.007, 0.086, 0x392817, M.iron)
        b.box(0.144 + j * 0.037, 1.06, -0.127 + 0.01 * sin(2 * j), 0.021, 0.019, 0.023, chrome, M.steel)
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = 0.362 + i * 0.038
      b.tube(x, 1.047, -0.113, 0.013, 0.029, black, M.iron, 7)
      b.tube(x, 1.072, -0.113, 0.011, 0.006, chrome, M.steel, 7)
    }
    bill(b, 14, 0, 0.887, 0.281, 0.283, 0.141)
  }
  for (let e of bm) {
    let x = e * 0.646
    b.box(x, 0.977, 0.063, 0.072, 0.133, 0.427, walnut, M.wood)
    b.beam([x - 0.033 * e, 0.693, -0.187], [0.143 * e, 0.141, 0.186], 0.018, 0.022, chrome, M.steel)
  }
}
export function keyJoinery(b, register = () => {}) {
  let key = 36
  function build(x, y, z, w, h, d, c, m, black) {
    const low = b.p.length / 3
    bevel(b, x, y, z, w, h, d, 0.0021, c, m, { coarse: true })
    const high = b.p.length / 3
    const colour = 0x47362a
    b.box(x, 1.039, -0.027, 0.008, 0.024, 0.006, colour, M.paint)
    register({ key: key++, black, low, high, last: b.p.length / 3, was: 0 })
  }
  for (let i = 0; i < 37; i++) {
    const x = (i - 18) * 0.034
    build(x, 0.988, 0.15, 0.032, 0.054, 0.21, skin, M.ceramic, false)
    if (![2, 6].includes(i % 7) && i < 36)
      build(x + 0.017, 1.024, 0.103, 0.021, 0.053, 0.133, ebony, M.paint, true)
  }
}
function amp(b, k) {
  b.box(0, 0.508, 0, 0.734, 1.016, 0.542, black, M.wood)
  b.box(0, 0.538, 0.256, 0.688, 0.93, 0.043, 0x313131, M.iron)
  b.box(0, 0.969, 0.277, 0.668, 0.087, 0.022, walnut, M.wood)
  if (k)
    for (let [y, r] of [
      [0.326, 0.223],
      [0.733, 0.141],
    ]) {
      const n = k === 2 ? 33 : 17
      const point = (a, r, z) => [r * cos(a), y + r * sin(a), z]
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          d = ((i + 1) * tau) / n
        b.quad(
          point(a, r, 0.294),
          point(d, r, 0.294),
          point(d, r * 0.367, 0.281),
          point(a, r * 0.367, 0.281),
          0x1c2123,
          M.paint,
        )
        b.quad(
          point(a, r, 0.295),
          point(d, r, 0.295),
          point(d, r * 0.913, 0.296),
          point(a, r * 0.913, 0.296),
          iron,
          M.steel,
        )
      }
      jewel(b, 0, y, 0.263, r * 0.307, r * 0.312, black, M.iron, 13, 6)
    }
  if (k)
    for (let i = 0; i < 8; i++) b.box(0.073 + i * 0.032, 0.968, 0.296, 0.023, 0.026, 0.028, chrome, M.steel)
  b.box(-0.288, 0.97, 0.293, 0.029, 0.029, 0.013, 0xf6b227, M.bulb)
}
function cases(b, k) {
  b.box(0, 0.266, 0, 0.81, 0.48, 0.517, ink, M.paint)
  b.box(0, 0.453, 0, 0.838, 0.038, 0.531, metal, M.steel)
  for (let e of bm) {
    b.box(0.403 * e, 0.27, 0, 0.022, 0.473, 0.527, metal, M.steel)
    b.box(0.243 * e, 0.416, 0.268, 0.073, 0.111, 0.026, brass, M.brass)
    for (let z of bm) b.tube(e * 0.341, 0.004, z * 0.18, 0.043, 0.062, black, M.rubber, 8)
  }
  b.box(0, 0.551, 0, 0.28, 0.06, 0.089, black, M.rubber)
}
function wires(b, k) {
  if (!k) return
  for (let e of bm) {
    const links = pathOf(42, (u) => [
      3.19 * e * (1 - u) + 0.184 * sin(u * PI * 6),
      0.011,
      1.755 + u * 1.682 + 0.162 * sin(u * PI * 5),
    ])
    pipe(b, links, 0.011, ebony, M.rubber, k === 2 ? 8 : 4)
    const back = pathOf(51, (u) => [
      e * (3.14 + 0.347 * sin(PI * u) + 0.098 * cos(3 * PI * u)),
      0.009,
      1.63 - u * 4.134,
    ])
    pipe(b, back, 0.009, black, M.rubber, k === 2 ? 7 : 4)
  }
}
function musicRest(b, k) {
  b.tube(0, 0.061, 0, 0.017, 1.102, chrome, M.steel, 9)
  b.tube(0, 0.684, 0, 0.026, 0.053, black, M.rubber, 8)
  for (let i = 0; i < 3; i++)
    b.beam(
      [0, 0.16, 0],
      [0.174 * sin((i * tau) / 3), 0.017, 0.174 * cos((i * tau) / 3)],
      0.018,
      0.023,
      chrome,
      M.steel,
    )
  b.box(0, 1.164, 0, 0.528, 0.389, 0.021, black, M.paint)
  b.box(0, 0.973, 0, 0.54, 0.037, 0.091, black, M.iron)
  if (k) pivot(b, 0, 1.188, 0, PI, () => bill(b, 15, 0, 0, 0.016, 0.476, 0.318))
}
export const backline = {
  playerVibes: rack,
  playerDrums: shells,
  playerBass: bass,
  guestPiano: piano,
  hornCase: amp,
  monitor: cases,
  cables: wires,
  scoreStand: musicRest,
}
export function backlineDraw(draw) {
  for (let [key, build] of Object.entries(backline)) {
    const short = key === 'cables'
    if (short) {
      draw(key, build, [
        [2, 6.312, 3.18, 0, 0],
        [1, 24.82, 12.617, 0, 0],
      ])
      continue
    }
    draw(key, build, [
      [2, 5.18, 2.287, 0, 0],
      [1, 19.13, 8.614, 9.528, 4.517],
      [0, 107, 46, 43, 18],
    ])
  }
}
