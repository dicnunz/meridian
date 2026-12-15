import {
  M,
  L,
  either,
  PI,
  tau,
  bevel,
  blade,
  disc,
  pivot,
  pipe,
  turned,
  bead,
  pathOf,
  tint,
  jewel,
  sampled,
  oval,
  patch,
  horizontal,
  roundPath,
  hash,
  sin,
  cos,
  abs,
  max,
  min,
  soft,
  brass,
  gold,
  bronze,
  steel,
  chalk,
  slate,
  ebony,
  cream,
  ivory,
  chestnut,
  white,
  walnut,
  ash,
  oak,
  iron,
  ink,
  cloth,
  teal,
} from './craft.js'
import { lounge, side, tea } from './plan.js'
import { cushion, seatPad, woolThrow, spread } from './wool.js'

function sofa(B) {
  const { x, z, w, d } = lounge
  pivot(B, x, 0, z, 0, () => {
    const fabric = 0xa2643d
    // Splayed walnut runners. Front edge laps the full width of the frame.
    for (let s of either) {
      const u = (w * 0.5 - 0.239) * s
      for (let f of either) {
        const v = 0.389 * f
        B.beam([u + 0.067 * s, 0.031, v + 0.053 * f], [u, 0.221, v - 0.017 * f], 0.072, walnut, L.oak)
        B.box(u + s * 0.066, 0.046, v + 0.047 * f, 0.075, 0.045, 0.076, brass, M.brass)
      }
      B.box(u, 0.142, 0, 0.093, 0.078, 0.948, chestnut, L.oak)
    }
    soft(B, 0, 0.193, 0, w - 0.101, 0.093, d - 0.111, 0.039, walnut, L.grain)
    B.box(0, 0.188, 0.517, w - 0.199, 0.012, 0.016, brass, M.brass)
    bevel(B, 0, 0.294, 0, w, 0.192, d - 0.031, 0.069, fabric, L.leather, { wave: 0.002 })
    bevel(B, 0, 0.628, -0.471, w - 0.011, 0.653, 0.175, 0.067, fabric, L.leather, {
      tilt: -0.083,
      plump: 0.008,
    })
    for (let s of either) {
      const u = s * (w * 0.5 - 0.135)
      bevel(B, u, 0.541, 0.037, 0.279, 0.409, 0.983, 0.098, fabric, L.leather, {
        plump: 0.012,
        wave: 0.002,
      })
      for (let a of either) {
        const v = roundPath(0.274, 0.962, 0.076, 6)
        pipe(
          B,
          v.map(([k, q]) => [u + k, 0.559 + 0.089 * a, 0.037 + q]),
          0.005,
          chestnut,
          L.leather,
          5,
        )
      }
    }
    for (let i = -1; i <= 1; i++) {
      const u = i * 0.921
      seatPad(B, u, 0.448, 0.094, 0.931, 0.198, 0.911, 0.067, 0xb27045, L.leather, 0.015)
      bevel(B, u, 0.742, -0.278, 0.94, 0.584, 0.251, 0.11, 0xb26e42, L.leather, {
        plump: 0.044,
        wave: 0.004,
        tilt: -0.177,
      })
      const shape = roundPath(0.921, 0.569, 0.094, 7)
      pipe(
        B,
        shape.map(([a, v]) => [u + a, 0.742 + 0.985 * v, -0.278 - 0.176 * v]),
        0.006,
        0x915432,
        L.leather,
        7,
      )
      for (let a of either) jewel(B, u + 0.19 * a, 0.807, -0.124, 0.015, 0.015, 0x955439, L.leather, 10, 5)
    }
    pivot(B, -1.12, 0.772, 0.051, 0.391, () =>
      cushion(B, 0, 0, 0, 0.563, 0.589, 0.211, teal, L.chenille, {
        tilt: -0.313,
        roll: 0.145,
        seed: 714,
        flange: 0.011,
      }),
    )
    pivot(B, -0.856, 0.706, 0.199, 0.093, () =>
      cushion(B, 0, 0, 0, 0.5, 0.349, 0.168, 0xd4a86c, L.damask, { tilt: -0.321, roll: -0.166, seed: 274 }),
    )
    pivot(B, 1.031, 0.779, 0.011, -0.202, () =>
      cushion(B, 0, 0, 0, 0.576, 0.592, 0.209, ivory, L.plaid, { tilt: -0.344, roll: -0.148, seed: 25 }),
    )
    woolThrow(B, 1.46, 0.746, 0.024, 0xdaaa79, L.plaid)
  })
}
function recliner(B) {
  pivot(B, side.x, 0, side.z, side.a, () => {
    // Tensioned sling on a bentwood seat. Cover the end grain with
    // a knurled pin and a recessed washer on each side.
    const fabric = 0xd6c7a5
    for (let s of either) {
      const x = s * 0.451
      pivot(B, x, 0, 0, -PI * 0.5, () => {
        for (let a of either) {
          const u = a * 0.376
          blade(B, [u, 0.029, 0], [0.22 * a, 0.61, 0], 0.077, 0.067, walnut, L.grain)
          B.tube(u, 0.022, 0, 0.047, 0.03, brass, M.brass, 9, 0.042)
          B.tube(u, 0.018, 0, 0.042, 0.007, ink, M.rubber, 9)
          for (let h of [0.331, 0.438]) {
            const at = a * (0.376 - (h - 0.029) * 0.27)
            bead(B, [at, h, -0.043], [at, h, 0.043], 0.0195, brass, M.brass, 12)
          }
        }
        soft(B, -0.023, 0.632, 0, 0.917, 0.062, 0.123, 0.029, chestnut, L.grain)
        soft(B, 0.025, 0.658, 0, 0.639, 0.041, 0.116, 0.019, 0x784733, L.leather)
        for (let f of either) B.tube(0.027 + 0.253 * f, 0.676, 0, 0.012, 0.006, brass, M.brass, 8)
      })
    }
    for (let z of [-0.329, 0.324]) {
      B.box(0, 0.317, z, 0.891, 0.091, 0.087, walnut, L.grain)
      B.box(0, 0.34, z, 0.772, 0.031, 0.131, 0x5a3522, L.leather)
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.082
      B.box(x, 0.359, 0, 0.063, 0.016, 0.736, cloth, L.linen)
    }
    for (let s of either) {
      const x = s * 0.358
      B.beam([x, 0.316, -0.267], [x, 0.975, -0.517], 0.052, walnut, L.oak)
    }
    for (let y of [0.518, 0.923])
      B.box(0, y, -0.275 - (y - 0.316) * 0.39, 0.777, 0.07, 0.068, chestnut, L.oak)
    bevel(B, 0, 0.436, 0.037, 0.811, 0.164, 0.816, 0.079, fabric, L.linen, { tilt: 0.096, plump: 0.022 })
    bevel(B, 0, 0.709, -0.288, 0.835, 0.589, 0.181, 0.087, fabric, L.linen, {
      tilt: -0.343,
      plump: 0.032,
      wave: 0.003,
    })
    cushion(B, -0.074, 0.599, -0.123, 0.61, 0.267, 0.162, teal, L.printed, {
      tilt: -0.341,
      roll: 0.062,
      seed: 387,
    })
  })
}
function table(B) {
  const { x, z, w, d } = tea
  pivot(B, x, 0, z, 0, () => {
    for (let s of either) {
      const u = s * 0.607
      turned(
        B,
        u,
        0,
        0,
        [
          [0.183, 0.024],
          [0.195, 0.028],
          [0.195, 0.041],
          [0.179, 0.049],
          [0.156, 0.141],
          [0.142, 0.266],
          [0.128, 0.372],
          [0.173, 0.404],
        ],
        walnut,
        L.oak,
        24,
      )
      B.tube(u, 0.023, 0, 0.194, 0.012, bronze, M.brass, 24)
      B.tube(u, 0.071, 0, 0.177, 0.018, brass, M.brass, 24, 0.171)
      for (let i = 0; i < 34; i++) {
        const q = (i * tau) / 34
        B.beam(
          [u + 0.168 * sin(q), 0.092, 0.168 * cos(q)],
          [u + 0.132 * sin(q), 0.373, 0.132 * cos(q)],
          0.021,
          tint(chestnut, 0.939 + 0.152 * hash(i, 43)),
          L.oak,
        )
      }
    }
    // A polished vein-cut elliptical slab with rolled brass reveal.
    const sample = (u, s, h) => [w * 0.5 * s * sin(tau * u), h, d * 0.5 * s * cos(tau * u)]
    const edge = [
      [0.944, 0.387],
      [0.966, 0.397],
      [0.97, 0.404],
      [0.982, 0.411],
      [1, 0.418],
      [1, 0.437],
      [0.995, 0.443],
      [0.981, 0.446],
    ]
    for (let j = 1; j < edge.length; j++) {
      const [a, v] = edge[j - 1],
        [b, t] = edge[j]
      patch(
        B,
        60,
        1,
        (u, f) => {
          const p = sample(u, a + (b - a) * f, v + (t - v) * f)
          return [
            p,
            [(sin(u * tau) * (t - v) * 2) / w, a - b, (cos(u * tau) * (t - v) * 2) / d],
            u * 4.26,
            p[1],
          ]
        },
        j < 3 ? brass : 0xe2d2b5,
        j < 3 ? M.brass : L.marble,
      )
    }
    for (let stage of [
      [0.944, 0.387],
      [0.981, 0.446],
    ]) {
      const [r, h] = stage
      for (let i = 0; i < 60; i++) {
        let a = sample(i / 60, r, h),
          b = sample((i + 1) / 60, r, h),
          p = [0, h, 0]
        if (h < 0.41) [a, b] = [b, a]
        B.quad(p, a, b, p, h < 0.41 ? brass : 0xead8bd, h < 0.41 ? M.brass : L.marble)
      }
    }
  })
}
function endTable(B) {
  const x = -3.018,
    z = -4.592
  turned(
    B,
    x,
    0,
    z,
    [
      [0.183, 0.024],
      [0.231, 0.031],
      [0.239, 0.044],
      [0.231, 0.054],
      [0.156, 0.083],
      [0.073, 0.166],
      [0.048, 0.259],
      [0.046, 0.401],
      [0.051, 0.52],
      [0.127, 0.62],
      [0.273, 0.656],
    ],
    brass,
    M.brass,
    26,
  )
  B.tube(x, 0.64, z, 0.358, 0.046, walnut, L.oak, 34)
  B.tube(x, 0.686, z, 0.361, 0.008, gold, M.brass, 34)
  B.tube(x, 0.694, z, 0.348, 0.004, 0x693e29, L.leather, 36)
  for (let i = 0; i < 5; i++) B.tube(x, 0.395 + 0.012 * i, z, 0.05, 0.004, bronze, M.brass, 22)
}
export function parlour(B) {
  spread(B, -0.664, 0.005, -3.254, 5.173, 4.502, 0xac653c)
  sofa(B)
  recliner(B)
  table(B)
  endTable(B)
}
