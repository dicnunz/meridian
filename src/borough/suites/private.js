import {
  M,
  L,
  PI,
  tau,
  either,
  pivot,
  bevel,
  pipe,
  pathOf,
  bead,
  jewel,
  hash,
  tint,
  front,
  horizontal,
  soft,
  disc,
  circle,
  sin,
  cos,
  turned,
  abs,
  max,
  min,
  sqrt,
  pow,
  oval,
  sampled,
  patch,
  panel,
  pull,
  roundPath,
  lip,
  turnedLeg,
  brass,
  chalk,
  iron,
  ivory,
  jet,
  steel,
  ink,
  slate,
  gold,
  bronze,
  walnut,
  ash,
  oak,
  cream,
  white,
  cloud,
  ebony,
  teal,
  chestnut,
  cloth,
} from './craft.js'
import { housePlan } from './census.js'
import { wash, bed } from './plan.js'
import { basinTap, tap, worktop } from './hearth.js'
import { spread, cushion, seatPad } from './wool.js'
const { mezzanine: m, height: h, width: w, depth: d } = housePlan
const H = h - m
function duvet(B) {
  // Round a flat quilt over the three exposed mattress edges. Extra
  // fabric collects at the two foot corners, tight across the band.
  function sheet(u, v, second = false) {
    const a = 2 * u - 1,
      b = 1 - v
    const X = abs(a) * (second ? 1.273 : 1.344)
    const Z = (second ? 0.691 : 1.941) * b + (second ? 0.219 : -0.658)
    const q = max(0, X - 0.929),
      r = max(0, Z - 1.009)
    const side = min(PI * 0.5, q * 10.216),
      end = min(PI * 0.5, r * 10.216)
    const ex = max(0, q - 0.154),
      ez = max(0, r - 0.154)
    const ripple =
      0.011 * sin(Z * 17.78 + a * 5.714) + 0.009 * sin(Z * 27.174) + 0.006 * sin(X * 52.16 + Z * 8.462)
    const folds = 0.013 * sin(18 * a + cos(Z * 6.81)) + 0.009 * cos(48 * a + Z * 9.11)
    const roll = Math.exp(-pow((v - 0.899) * 29, 2)) * 0.048
    const draw = Math.exp(-pow((X - 0.868) * 11, 2)) * 0.018 * cos(Z * 13.82)
    const x = min(X, 0.929) + 0.098 * sin(side) + 0.214 * ex + ex * (0.122 * sin(32 * Z + 3.4) + r * 0.66)
    const z = min(Z, 1.009) + 0.098 * sin(end) + 0.253 * ez + ez * (0.188 * sin(25 * a) + q * 0.83)
    // Round both sides and gather the surplus into triangular flutes.
    const drop = Math.hypot(ex, ez) + 0.098 * (1 - min(cos(side), cos(end)))
    const uplift = second ? 0.061 + 0.014 * cos(v * 18) : 0.0
    const y = 0.717 - drop + uplift + roll + draw + ripple + folds - 0.016 * cos(Z * 4.19 + a)
    return [(a < 0 ? -1 : 1) * x, y, z + 0.034 * sin(3.8 * a) * v * v]
  }
  function bedLayer(above, c, m) {
    const shape = (u, v) => sheet(u, v, above)
    sampled(B, 62, above ? 20 : 43, shape, c, m, 2.53, above ? 0.659 : 1.938)
    const hem = (n, pts) => pipe(B, pathOf(n, pts), above ? 0.009 : 0.006, tint(c, 0.848), m, 6)
    for (let t of [0, 1]) {
      hem(57, (u) => shape(u, t))
      hem(39, (v) => shape(t, v))
      const edge = above ? 0.014 : 0.033
      let sink = (u, v) => {
        const [x, y, z] = shape(u, t)
        return [x, y - (edge + 0.016) * v, z + (t - 0.5) * 0.101 * (v * v - v)]
      }
      sampled(B, 57, 2, sink, tint(c, 0.866), m, 2.51, edge)
    }
  }
  bedLayer(false, 0xe5dccc, L.bed)
  bedLayer(true, 0x577465, L.printed)
}
function bedframe(B) {
  const { x, z, w, d } = bed
  pivot(B, x, m, z, 0, () => {
    // Upholstered headboard, three visible seams in each padded bay.
    soft(B, 0, 0.673, -1.198, 2.338, 1.277, 0.151, 0.036, walnut, L.oak)
    for (let j = -3; j <= 3; j++) {
      bevel(B, j * 0.312, 0.818, -1.123, 0.319, 0.941, 0.16, 0.049, 0x8f5337, L.leather, { plump: 0.019 })
      for (let y of [0.814, 1.13]) jewel(B, j * 0.312, y, -1.033, 0.014, 0.014, bronze, M.brass, 9, 4)
    }
    for (let a of either)
      for (let s of either) turnedLeg(B, a * 0.891, 0.02, s * 1.015, 0.061, 0.263, chestnut)
    B.box(0, 0.201, 0, 2.017, 0.108, 2.268, ebony, L.grain)
    bevel(B, 0, 0.294, 0, w, 0.217, d, 0.041, walnut, L.oak)
    B.box(0, 0.267, d * 0.5, 2.037, 0.018, 0.008, brass, M.brass)
    seatPad(B, 0, 0.491, 0.028, 2.011, 0.263, 2.177, 0.066, ivory, L.linen, 0.013)
    duvet(B)
    for (let s of either) {
      pivot(B, s * 0.474, 0.774, -0.762, -s * 0.017, () => {
        cushion(B, 0, 0, -0.016, 0.981, 0.651, 0.271, ivory, L.bed, {
          tilt: -1.001,
          roll: 0.077 * s,
          flange: 0.012,
          seed: 11 + s,
        })
        cushion(B, 0.013, 0.067, 0.141, 0.833, 0.523, 0.217, 0xe0c894, L.linen, {
          tilt: -0.651,
          roll: -0.056 * s,
          seed: s + 29,
        })
      })
    }
    cushion(B, -0.281, 0.858, -0.336, 0.57, 0.311, 0.184, teal, L.chenille, {
      tilt: -0.6,
      roll: -0.082,
      seed: 36,
    })
    for (let f of either) {
      pivot(B, f * 1.549, 0, -0.96, 0, () => {
        for (let a of either) for (let s of either) turnedLeg(B, a * 0.246, 0.019, 0.248 * s, 0.041, 0.331)
        B.box(0, 0.448, 0, 0.683, 0.369, 0.594, chestnut, L.grain)
        for (let j of [0.372, 0.528]) {
          panel(B, 0, j, 0.308, 0.653, 0.156, walnut, L.grain, 0.024)
          pull(B, 0, j, 0.318, 0.144)
        }
        soft(B, 0, 0.641, 0, 0.714, 0.041, 0.624, 0.015, 0xe0d0b5, L.marble)
      })
    }
  })
  spread(B, x, m + 0.003, -9.384, 4.224, 3.039, 0xb6835a, L.damask)
}
function linenCloset(B) {
  pivot(B, -5.76, m, -9.694, PI * 0.5, () => {
    const length = 3.093
    B.box(0, 1.373, 0.024, length, 2.737, 0.084, ebony, L.grain)
    for (let x of [-1.528, -0.711, 0.689, 1.528]) {
      B.box(x, 1.373, 0.364, 0.078, 2.737, 0.711, walnut, L.grain)
      B.box(x, 1.373, 0.719, 0.023, 2.708, 0.019, brass, M.brass)
    }
    for (let y of [0.109, 2.163, 2.691]) B.box(0, y, 0.364, length, 0.088, 0.711, chestnut, L.grain)
    for (let i = 0; i < 14; i++) {
      const x = -1.423 + 0.219 * i
      B.box(x, 2.624, 0.718, 0.009, 0.103, 0.012, bronze, M.brass)
    }
    B.box(0, 2.104, 0.553, 2.976, 0.026, 0.114, cream, L.light)
    // Hanging coats, walnut hangers and a set of linen drawers.
    for (let s of either) {
      const x = 1.115 * s
      bead(B, [x - 0.35, 2.006, 0.349], [x + 0.35, 2.006, 0.349], 0.019, brass, M.brass, 11)
      B.box(x, 0.393, 0.351, 0.735, 0.489, 0.641, walnut, L.grain)
      for (let v of [0.273, 0.505]) {
        panel(B, x, v, 0.689, 0.679, 0.213, 0x526357, L.panel, 0.027)
        pull(B, x, v, 0.708, 0.226)
      }
      for (let j = 0; j < 4; j++) {
        const u = x + (j - 1.5) * 0.164
        const a = 0.09 * (hash(j, s) - 0.5)
        const c = (
          s === 1 ? [0x414040, 0xc9b9a3, 0xd1a17d, 0x493839] : [0x455568, 0x915a35, 0x6c5947, 0xe3d8c6]
        )[j]
        pivot(B, u, 0, 0.351, PI * 0.5 + a, () => {
          pipe(
            B,
            [
              [0, 1.848, 0],
              [0, 1.934, 0],
              [-0.053, 1.993, 0],
              [-0.031, 2.036, 0],
              [0.026, 2.036, 0],
              [0.054, 1.987, 0],
            ],
            0.0045,
            gold,
            M.brass,
          )
          for (let t of either) bead(B, [0, 1.879, 0], [0.21 * t, 1.759, 0], 0.019, walnut, L.oak)
          const low = 0.739 + hash(j + s, 619) * 0.391
          const h = 1.802 - low
          bevel(B, 0, low + h * 0.5, 0, 0.409, h, 0.087, 0.041, c, L.linen, {
            wave: 0.011,
            tilt: a,
            plump: 0.009,
          })
          for (let t of either) {
            bevel(B, t * 0.186, 1.422, 0.008, 0.114, 0.677, 0.103, 0.044, tint(c, 0.944), L.linen, {
              roll: 0.132 * t,
              tilt: a,
              wave: 0.009,
            })
            oval(B, t * 0.063, 1.784, 0.012, 0.047, 0.089, 0.068, tint(c, 1.061), L.linen, 8, 4, t * -0.54)
          }
          B.box(0, 1.354, 0.052, 0.021, 0.694, 0.009, tint(c, 0.838), L.linen)
          for (let i = 0; i < 4; i++) disc(B, 0, 1.262 + i * 0.096, 0.061, 0.008, 0xd8c2a1, M.bone, 8)
        })
      }
    }
    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) * 0.467
      soft(B, u, 2.398, 0.35, 0.426, 0.341, 0.574, 0.016, 0x9c815f, L.canework)
      B.box(u, 2.35, 0.641, 0.114, 0.064, 0.011, brass, M.brass)
      B.box(u, 2.35, 0.649, 0.083, 0.04, 0.011, ivory, L.paper)
    }
    soft(B, 0, 1.136, 0.605, 1.377, 2.012, 0.105, 0.054, brass, M.brass)
    front(B, 0, 1.142, 0.661, 1.283, 1.91, 0x858d86, L.mirror)
  })
}

function washroom(B) {
  const {
    left,
    right,
    front: z,
    gap: [a, b],
  } = wash
  const w = right - left,
    q = (left + right) * 0.5
  const D = d + z,
    v = -d + D * 0.5
  for (let x of [left, right]) {
    B.box(x, m + H * 0.5, v, 0.137, H, D, ivory, L.plaster)
    B.box(x + (x === left ? 1 : -1) * 0.069, m + 1.008, v, 0.019, 2.016, D, 0x657f79, L.zellige)
    B.box(x + (x === left ? 1 : -1) * 0.068, m + 2.018, v, 0.027, 0.036, D, gold, M.brass)
  }
  B.box(q, m + 1.006, -d + 0.068, w, 0.0 + 2.012, 0.136, 0x658376, L.zellige)
  B.box(q, m + 2.017, -d + 0.131, w, 0.043, 0.049, gold, M.brass)
  for (let [u, l] of [
    [left - 0.067, a],
    [b, right + 0.067],
  ]) {
    B.box((u + l) * 0.5, m + H * 0.5, z, l - u, H, 0.124, ivory, L.plaster)
    B.box((u + l) * 0.5, m + 0.374, z + 0.067, l - u, 0.746, 0.044, walnut, L.grain)
    B.box((u + l) * 0.5, m + 0.759, z + 0.096, l - u, 0.032, 0.031, brass, M.brass)
  }
  B.box((a + b) * 0.5, m + 2.869, z, b - a, 1.396, 0.117, ivory, L.plaster)
  for (let x of [a, b]) {
    B.box(x, m + 1.139, z, 0.096, 2.266, 0.196, walnut, L.oak)
    B.box(x, m + 1.133, z + 0.104, 0.031, 2.26, 0.009, brass, M.brass)
  }
  B.box((a + b) * 0.5, m + 2.189, z, b - a, 0.147, 0.194, chestnut, L.oak)
  horizontal(B, q, m + 0.015, v, w, D, 0xe0d5c5, L.tile)
  // Lipped bath in matte enamel with a fluted surround.
  const tub = (u, r, h) => [3.173 + 0.451 * r * sin(u), m + h, -10.061 + 0.981 * r * cos(u)]
  const curve = [
    [0.819, 0.014],
    [0.84, 0.043],
    [0.911, 0.234],
    [1, 0.637],
    [1, 0.675],
    [0.987, 0.686],
    [0.904, 0.686],
    [0.88, 0.665],
    [0.709, 0.25],
    [0.656, 0.207],
    [0.56, 0.184],
    [0.004, 0.184],
  ]
  for (let j = 1; j < curve.length; j++) {
    const [a, y] = curve[j - 1],
      [b, g] = curve[j]
    patch(
      B,
      38,
      1,
      (u, v) => {
        const p = tau * u
        return [
          tub(p, a + (b - a) * v, y + (g - y) * v),
          [2.17 * sin(p) * (g - y), a - b, cos(p) * (g - y)],
          u * 5.037,
          y + (g - y) * v,
        ]
      },
      ivory,
      L.glaze,
    )
  }
  B.tube(3.173, m + 0.183, -10.441, 0.04, 0.01, steel, M.steel)
  B.tube(3.173, m + 0.04, -11.132, 0.026, 0.996, brass, M.brass, 14)
  pipe(
    B,
    [
      [3.173, m + 0.837, -11.132],
      [3.173, m + 1.003, -11.132],
      [3.173, m + 1.044, -11.082],
      [3.173, m + 1.044, -10.809],
      [3.173, m + 1.022, -10.783],
      [3.173, m + 0.977, -10.781],
    ],
    0.019,
    brass,
    M.brass,
    12,
  )
  for (let s of either)
    bead(B, [3.173, m + 0.873, -11.132], [3.173 + s * 0.113, m + 0.873, -11.132], 0.014, bronze, M.brass)
  // Floating vanity and circular mirror, lit from the rim.
  B.box(1.934, m + 0.508, -11.014, 1.31, 0.436, 0.53, chestnut, L.oak)
  for (let i = 0; i < 2; i++) {
    const u = 1.934 + 0.646 * (i - 0.5)
    panel(B, u, m + 0.513, -10.73, 0.632, 0.416, walnut, L.oak)
    pull(B, u, m + 0.599, -10.716, 0.23)
  }
  worktop(B, 1.933, basinTap.y, -11.003, 1.397, 0.602, 0.156, basinTap, 0xf2e5ce, L.marble)
  tap(B, basinTap, true)
  const X = basinTap.x,
    Y = m + 1.836
  disc(B, X, Y, -11.201, 0.466, gold, M.brass, 48)
  disc(B, X, Y, -11.181, 0.447, cloud, L.mirror, 48)
  circle(B, X, Y, -11.183, 0.463, 0.017, 0.043, gold, M.brass, 48)
  circle(B, X, Y, -11.194, 0.481, 0.008, 0.029, cream, L.light, 48)
  // A wall-hung porcelain fixture.
  bevel(B, 0.796, m + 0.51, -11.167, 0.413, 0.832, 0.162, 0.063, ivory, L.glaze)
  soft(B, 0.796, m + 0.951, -11.167, 0.428, 0.049, 0.187, 0.021, ivory, L.glaze)
  oval(B, 0.796, m + 0.243, -10.848, 0.217, 0.197, 0.338, ivory, L.glaze, 20, 9)
  soft(B, 0.796, m + 0.443, -10.819, 0.415, 0.043, 0.596, 0.021, cloud, L.enamel)
  B.tube(0.796, m + 0.97, -11.167, 0.031, 0.009, steel, L.nickel)
  bead(B, [0.511, m + 1.249, -8.723], [1.441, m + 1.249, -8.723], 0.013, brass, M.brass, 12)
  for (let a of either) {
    bevel(B, 0.964 + a * 0.197, m + 0.98, -8.725, 0.364, 0.559, 0.073, 0.029, ivory, L.bed, { wave: 0.004 })
  }
  // A bench at the stair head.
  pivot(B, 4.828, m, -10.999, 0, () => {
    for (let s of either) for (let k of either) turnedLeg(B, s * 0.682, 0, k * 0.202, 0.042, 0.455)
    B.box(0, 0.37, 0, 1.631, 0.163, 0.532, chestnut, L.oak)
    seatPad(B, 0, 0.519, 0, 1.679, 0.158, 0.577, 0.058, teal, L.chenille)
    cushion(B, 0.46, 0.724, -0.069, 0.411, 0.376, 0.122, cloth, L.printed, { roll: 0.176 })
  })
}
export function bedroom(B) {
  bedframe(B)
  linenCloset(B)
  washroom(B)
}
