import {
  M,
  L,
  PI,
  tau,
  either,
  bead,
  turned,
  pipe,
  pathOf,
  patch,
  oval,
  jewel,
  front,
  tint,
  pivot,
  sampled,
  sin,
  cos,
  sqrt,
  abs,
  min,
  max,
  pow,
  hash,
  ink,
  brass,
  gold,
  bronze,
  walnut,
  oak,
  chestnut,
  steel,
  cream,
  white,
  ivory,
  teal,
  sage,
  clay,
  ash,
} from './craft.js'
import { occlusion } from './collect.js'
import { dresser } from './plan.js'

function vase(B, x, z, s, colour, deep) {
  pivot(B, x, 0, z, 0, () => {
    const glaze = (i, k) => (k > 7 ? 0x7c502e : k === 3 ? brass : k === 2 ? 0x293d35 : colour)
    const profile = [
      [0.263, 0.021],
      [0.281, 0.032],
      [0.287, 0.081],
      [0.299, 0.129],
      [0.304, 0.144],
      [0.35, 0.465],
      [0.373, 0.476],
      [0.373, 0.554],
      [0.337, 0.57],
      [0.331, 0.543],
      [0.319, 0.381],
      [0.123, 0.156],
    ]
    B.tube(0, 0.006, 0, 0.313 * s, 0.034 * s, 0x704333, L.clay, 20, 0.337 * s)
    turned(
      B,
      0,
      0,
      0,
      profile.map(([r, h]) => [s * r, s * h]),
      glaze,
      (i, k) => (k === 3 ? M.brass : deep ? L.glaze : L.clay),
      27,
    )
    B.tube(0, s * 0.471, 0, 0.326 * s, 0.03 * s, 0x36241a, L.stone, 22)
    for (let j = 0; j < 34; j++) {
      const a = j * 2.4,
        r = 0.303 * sqrt(j / 34) * s
      const h = 0.013 + s * 0.021 * hash(j, 991)
      oval(
        B,
        r * sin(a),
        s * 0.497,
        r * cos(a),
        h,
        0.009,
        h * 0.719,
        tint(0x75543d, 0.627 + 0.477 * hash(j, 4)),
        L.stone,
        5,
        3,
      )
    }
    for (let h of [0.496, 0.522])
      turned(
        B,
        0,
        h * s,
        0,
        [
          [0.374 * s, 0],
          [0.374 * s, 0.005 * s],
        ],
        ivory,
        L.glaze,
        27,
      )
    occlusion(B, 0, 0, 0, 0.389 * s, 0.389 * s, 0, 0.626)
  })
}
// Each leaf follows a bent midrib. Width tapers independently on
// either side, with a slight return at the tip.
function leaf(B, at, angle, pitch, twist, len, width, droop, col, kind = L.foliage) {
  const [x, y, z] = at,
    C = cos(angle),
    S = sin(angle),
    A = cos(pitch),
    P = sin(pitch)
  const top = kind === L.split
  function position(u, v) {
    const side = 2 * u - 1
    const edge =
      width * pow(max(0.000027, sin(PI * v)), top ? 0.491 : 0.759) * (top ? 1.247 - 0.481 * v : 1.001)
    const span = side * edge
    const roll = twist * (0.537 + v * 0.732)
    const linear = v * len
    const slip = sin(v * PI) * 0.047 * len * twist
    const h = span * sin(roll) + width * (abs(side) * 0.287 - 0.286 * pow(side, 4)) * sin(v * PI)
    const ax = span * cos(roll) + slip
    const az = A * linear - P * h
    return [x + ax * C + az * S, y + P * linear + A * h - droop * v * v, z + az * C - ax * S]
  }
  sampled(B, top ? 8 : 2, top ? 10 : 4, position, col, kind)
  if (top)
    pipe(
      B,
      pathOf(9, (t) => {
        const p = position(0.5, t * 0.908)
        return [p[0], p[1] + 0.0014, p[2]]
      }),
      (t) => 0.0034 * (1 - t * 0.76),
      0x7a9b39,
      L.foliage,
      5,
    )
}
const bark = 0x65432d
function fork(B, list, base, end) {
  pipe(B, list, (v) => base + (end - base) * v, bark, L.grain, base > 0.018 ? 9 : 5)
}
export const citrus = [-4.531, -1.373]
function oranges(B) {
  const [x, z] = citrus
  pivot(B, x, 0, z, 0.098, () => {
    vase(B, 0, 0, 1, clay, false)
    const trunk = [
      [-0.08, 0.47, 0.02],
      [0.04, 0.601, -0.01],
      [0.027, 0.818, -0.012],
      [-0.066, 0.987, 0.029],
      [-0.09, 1.21, 0.043],
      [0.022, 1.387, 0.011],
      [0.126, 1.657, -0.039],
      [0.113, 1.828, -0.037],
    ]
    fork(B, trunk, 0.059, 0.019)
    for (let j = 0; j < 5; j++) {
      let a = j * tau * 0.2
      fork(
        B,
        [
          [0.191 * sin(a), 0.489, 0.199 * cos(a)],
          [0.068 * sin(a), 0.561, 0.061 * cos(a)],
          [0.023, 0.687, 0.012],
        ],
        0.021,
        0.03,
      )
    }
    const fruit = [0xc9ad32, 0xe48d21, 0xe78815, 0xcc9424]
    const shades = [0x405813, 0x618123, 0x6b8d2a, 0x4d6b21, 0x476c19, 0x344f17]
    for (let j = 0; j < 12; j++) {
      const a = j * 2.39996,
        rx = sin(a),
        rz = cos(a)
      const [u, v, w] = trunk[3 + Math.floor((j * 5) / 12)]
      const l = (j > 8 ? 0.314 : 0.516) + 0.172 * hash(j, 44),
        h = 0.397 + hash(j, 57) * 0.262 + (j > 8 ? 0.274 : 0)
      const at = (t) => [
        u + rx * l * t + 0.046 * sin(t * PI) + t * 0.048,
        v + h * t + 0.066 * sin(t * tau * 0.681),
        w + rz * l * t * 0.864,
      ]
      fork(B, pathOf(6, at), 0.0184, 0.004)
      for (let i = 0; i < 6; i++) {
        let k = j * 7 + i
        let [x0, y0, z0] = at(0.272 + (0.728 * i) / 5)
        const angle = a + (i % 2 ? 0.992 : -1.294)
        const dl = 0.162 + 0.128 * hash(k, 617)
        const vy = hash(k, 379) * 0.292 - 0.024
        const pos = (t) => [x0 + dl * sin(angle) * t, y0 + vy * t, z0 + cos(angle) * dl * t * 0.817]
        fork(B, [pos(0), pos(0.58), pos(1)], 0.0069, 0.0025)
        for (let n = 0; n < 6; n++) {
          let it = hash(k, 71, n)
          const arm = angle + (n % 2 ? -1 : 1) * (0.441 + 0.91 * it)
          let s = 0.13 + 0.104 * hash(k, 139, n),
            d = hash(k, 238, n)
          leaf(
            B,
            pos(0.156 + (0.844 * n) / 5),
            arm,
            0.17 + 0.833 * it - 0.334 * d,
            1.81 * (it - 0.5),
            s,
            0.227 * s,
            0.071 + 0.063 * d,
            shades[Math.floor(hash(n, k, 855) * 6)],
          )
        }
        if (hash(j, i, 991) > 0.639) {
          const [u, v, w] = pos(0.803)
          const r = 0.041 + 0.021 * hash(k, 57)
          bead(B, [u, v, w], [u, v - 0.066, w], 0.0028, 0x5b6828, L.foliage, 5)
          oval(
            B,
            u,
            v - 0.052 - r,
            w,
            r,
            r * 1.057,
            r,
            tint(fruit[k % 4], 0.976 + 0.101 * hash(k, 23)),
            M.fruit,
            10,
            6,
            0.016,
          )
        }
      }
    }
  })
}
function elephantEar(B) {
  pivot(B, 3.182, 0, -5.448, 0, () => {
    vase(B, 0, 0, 0.715, teal, true)
    for (let j = 0; j < 12; j++) {
      let a = j * 2.399 + 0.41,
        t = j / 12,
        k = hash(j, 73)
      const x = 0.074 * (k - 0.5),
        z = 0.065 * sin(a * 2)
      const x1 = 0.128 + 0.136 * k,
        y1 = 0.431 + t * 0.661
      const pts = pathOf(5, (s) => [
        x + s * sin(a) * x1,
        0.338 + s * (y1 - 0.338) + 0.068 * sin(s * PI),
        z + cos(a) * s * x1,
      ])
      pipe(B, pts, (v) => 0.011 - v * 0.0064, 0x607533, L.foliage, 7)
      leaf(
        B,
        pts[5],
        a,
        0.461 + 1.153 * t - 0.231 * k,
        0.644 * (k - 0.5),
        0.381 + 0.083 * k,
        0.177 + 0.053 * k,
        0.186 + 0.164 * k,
        tint(0x276334, 0.78 + k * 0.449),
        L.split,
      )
    }
  })
}
function trailing(B) {
  const { x, y, z, rise } = dresser
  pivot(B, x + 0.323, y + rise * 3 + 0.112, z + 1.579, PI * 0.5, () => {
    vase(B, 0, 0, 0.524, 0x849a87, true)
    for (let j = 0; j < 9; j++) {
      const h = hash(j, 47),
        drip = 0.528 + 0.592 * h,
        arm = hash(j, 23) * 0.42 - 0.189
      const at = (t) => [
        arm * t + 0.064 * sin(t * 3.69 + j),
        0.262 + sin(PI * min(1, t * 2.4)) * 0.117 - drip * max(0, t - 0.256),
        0.017 + 0.348 * min(1, t * 3.83) + sin(t * 6.193 + j) * 0.044,
      ]
      pipe(B, pathOf(12, at), (t) => 0.005 - 0.003 * t, 0x5d781c, L.foliage, 5)
      for (let k = 0; k < 12; k++) {
        let s = hash(j, k, 131),
          t = k / 12
        leaf(
          B,
          at(t),
          k % 2 ? 1.243 : -1.014,
          0.667 - t * 0.874,
          0.467 * (s - 0.5),
          0.083 + s * 0.057,
          0.044,
          0.056,
          tint(0x677e17, 0.81 + s * 0.527),
        )
      }
    }
  })
}
export function trees(B) {
  oranges(B)
  elephantEar(B)
  trailing(B)
}
