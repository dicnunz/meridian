// The courtyard lantern and two-sided passenger lift. All the exposed
// metalwork is built in metres. Positive room Z looks toward the view.
// The arcade is stretched between the back wall and the shaft.
import { print } from '../stores/press.js'
import { Slab } from '../../bell/slab.js'
import { BufferAttribute } from 'three'
import { meshFrom } from './model.js'
import { housePlan } from './census.js'
import {
  M,
  L,
  PI,
  tau,
  either,
  bevel,
  pivot,
  bead,
  soft,
  turned,
  disc,
  circle,
  pipe,
  patch,
  oval,
  jewel,
  front,
  horizontal,
  tint,
  pull,
  panel,
  lip,
  turnedLeg,
  roundPath,
  sin,
  cos,
  abs,
  min,
  max,
  sqrt,
  hash,
  ink,
  steel,
  iron,
  brass,
  gold,
  jet,
  walnut,
  oak,
  chestnut,
  white,
  slate,
  ivory,
  bronze,
  copper,
  ebony,
  cloud,
  teal,
  sage,
  ash,
  cream,
  rose,
} from './craft.js'
const leaf = 0xa7763e,
  ruby = 0x6f271d,
  patina = 0x324b44,
  honey = 0xd8a25f,
  wood = 0x713822
const { cabinDepth: D, gateWidth: W } = housePlan
export const corridorLength = 8.619
const LOBBY = corridorLength
const nominal = (B, x, y, z, w, h, n, m) => front(B, x, y, z, w, h, n << 16, m, 1 / w, 1 / h)

function dynamic(B, move, fn) {
  const from = B.count
  fn()
  B.runs.push([from, B.count, move])
}
function lamp(B, x, y, z, s) {
  pivot(B, x, y, z, 0, () => {
    for (let side of either) {
      const v = side * 0.414 * s
      B.box(0, v, 0.019 * s, 0.206 * s, 0.146 * s, 0.069 * s, bronze, M.brass)
      B.box(0, v, 0.098 * s, 0.094 * s, 0.079 * s, 0.184 * s, brass, M.brass)
      for (let f of either) disc(B, 0.068 * f * s, v, 0.057 * s, 0.012 * s, gold, M.brass, 8)
    }
    turned(
      B,
      0,
      0,
      0.187 * s,
      [
        [0.008, -0.498],
        [0.113, -0.478],
        [0.121, -0.411],
        [0.099, -0.367],
        [0.099, 0.367],
        [0.124, 0.411],
        [0.113, 0.478],
        [0.008, 0.498],
      ].map(([u, v]) => [s * u, s * v]),
      (i, k) => (k === 3 ? cream : brass),
      (i, k) => (k === 3 ? L.opal : M.brass),
      15,
    )
    for (let i = 0; i < 5; i++) {
      let a = tau * i * 0.2 + 0.611
      B.tube(
        s * 0.104 * sin(a),
        -0.411 * s,
        s * (0.187 + 0.104 * cos(a)),
        0.0075 * s,
        0.822 * s,
        bronze,
        M.brass,
        6,
      )
    }
    for (let a of either) {
      B.tube(0, a * 0.334 * s - 0.016 * s, 0.187 * s, 0.106 * s, 0.032 * s, leaf, M.brass, 15)
      B.tube(0, a * 0.492 * s - 0.04 * s, 0.187 * s, 0.057 * s, 0.089 * s, honey, M.brass, 12)
    }
  })
}
function entry(B) {
  pivot(B, 0, 0, 0, PI, () => {
    // Project both leaves in front of the fallback opening. A narrow
    // vestibule disguises their slide behind the bronze reveals.
    const width = 2.213,
      door = width * 0.5
    for (let side of either) {
      const x = side * door * 0.5
      dynamic(B, -side * 1.097, () => {
        pivot(B, x, 0, 0.141, 0, () => {
          B.box(0, 1.326, 0, door, 2.654, 0.097, 0x1a2727, L.panel)
          for (let y of [0.212, 1.308, 2.427]) {
            let h = y === 1.308 ? 1.814 : 0.282
            panel(B, 0, y, 0.061, door - 0.145, h, 0x3d5043, L.panel, 0.048)
            lip(B, 0, y, 0.072, door - 0.225, h - 0.084, 5, 0.019, brass, M.brass, 0.007)
          }
          B.box(0, 1.312, 0.065, door - 0.266, 1.65, 0.031, 0x48605b, L.glass)
          // Mullions pick up the flutes in the bronze transom.
          for (let k = -2; k <= 2; k++) B.box(k * 0.126, 1.312, 0.086, 0.014, 1.614, 0.017, leaf, M.brass)
          for (let t of either) {
            for (let j = 0; j < 3; j++) {
              let v = 0.438 + j * 0.072
              B.beam([0.398 * t, 1.312 + v, 0.09], [0, 1.312 + v - 0.291, 0.09], 0.019, brass, M.brass)
              B.beam([0.398 * t, 1.312 - v, 0.09], [0, 1.312 - v + 0.291, 0.09], 0.019, brass, M.brass)
            }
          }
          for (let f of either) {
            B.box(f * (door * 0.5 - 0.019), 1.32, 0.052, 0.021, 2.618, 0.02, brass, M.brass)
            B.box(f * (door * 0.5 - 0.018), 1.32, -0.052, 0.019, 2.599, 0.02, brass, M.brass)
          }
          B.box(0, 0.078, 0.061, door - 0.068, 0.141, 0.019, bronze, L.brushed)
          B.box(0, 2.562, 0.061, door - 0.068, 0.139, 0.019, leaf, M.brass)
          B.box(0, 1.312, -0.062, door - 0.236, 1.882, 0.031, 0x405441, L.glass)
          for (let z of [-0.083, 0.094]) {
            const u = -side * (door * 0.5 - 0.095)
            for (let t of [0.911, 1.413]) B.box(u, t, z * 1.111, 0.064, 0.083, 0.108, bronze, M.brass)
            B.tube(u, 0.858, z * 1.748, 0.024, 0.61, honey, M.brass, 11)
          }
        })
      })
      // Fluted jamb, stepped socle, and projecting lantern.
      const cx = side * 1.468
      B.box(cx, 1.731, 0.121, 0.681, 3.478, 0.244, 0xcab99a, L.marble)
      for (let v of [0.132, 0.357, 2.747, 3.329]) {
        let h = v === 0.132 ? 0.259 : 0.082
        B.box(
          cx,
          v,
          0.169,
          0.749,
          h,
          0.319,
          v === 0.357 || v === 2.747 ? bronze : ivory,
          v === 0.357 || v === 2.747 ? M.brass : L.marble,
        )
      }
      for (let j = 0; j < 4; j++) {
        let x = side * (1.143 + 0.044 * j)
        B.box(x, 1.549, 0.274, 0.042, 2.667, 0.09, bronze, M.brass)
        B.box(x, 1.549, 0.326, 0.019, 2.649, 0.027, gold, M.brass)
      }
      for (let y of [0.646, 0.993, 1.34, 1.687, 2.034, 2.381])
        B.box(side * 1.57, y, 0.246, 0.402, 0.005, 0.007, 0x73543c, L.brushed)
      B.box(side * 1.565, 1.789, 0.275, 0.208, 1.472, 0.077, teal, L.panel)
      lamp(B, side * 1.565, 1.805, 0.317, 1.023)
      for (let i = 0; i < 3; i++) {
        const y = 2.928 + i * 0.123
        B.box(cx, y, 0.255, 0.373, 0.108, 0.054, brass, M.brass)
        B.box(cx, y, 0.289, 0.263, 0.02, 0.027, 0x71411e, M.brass)
      }
      B.box(side * 1.043, 1.278, 0.019, 0.14, 2.561, 0.061, iron, L.brushed)
      B.box(side * 1.052, 1.307, -0.019, 0.121, 2.632, 0.024, patina, L.panel)
    }
    // Name in enamel with a separate gilded bead around the sign.
    B.box(0, 2.994, 0.113, 2.581, 0.756, 0.389, patina, L.panel)
    B.box(0, 2.651, 0.164, 2.539, 0.094, 0.424, leaf, M.brass)
    B.box(0, 2.694, 0.359, 2.262, 0.021, 0.051, gold, M.brass)
    B.box(0, 3.426, 0.213, 3.763, 0.134, 0.471, ivory, L.marble)
    B.box(0, 3.513, 0.192, 3.958, 0.077, 0.558, bronze, M.brass)
    B.box(0, 3.479, 0.463, 3.887, 0.034, 0.056, brass, M.brass)
    B.box(0, 3.334, 0.372, 2.008, 0.035, 0.147, bronze, M.brass)
    B.box(0, 3.309, 0.393, 1.768, 0.017, 0.058, white, L.light)
    B.box(0, 3.017, 0.324, 2.091, 0.611, 0.041, brass, M.brass)
    nominal(B, 0, 3.017, 0.349, 2.007, 0.568, 0, L.crest)
    B.box(0, 0.013, 0.133, 2.463, 0.041, 0.367, bronze, M.brass)
    for (let j = 0; j < 4; j++) B.box(0, 0.036, 0.078 + j * 0.046, 2.355, 0.012, 0.012, gold, M.brass)
  })
}
function gallery(B) {
  const mid = LOBBY * 0.5
  // Marble floor with a green border and ochre double line.
  horizontal(B, 0, 0.006, mid, 3.181, LOBBY + 0.039, ivory, L.tile)
  for (let s of either) {
    B.box(s * 1.391, 0.009, mid, 0.271, 0.006, LOBBY, patina, L.marble)
    for (let a of [1.189, 1.231, 1.511]) B.box(s * a, 0.012, mid, 0.026, 0.009, LOBBY, gold, M.brass)
  }
  // Coved coffered plaster ceiling; hoops share the actual arch.
  function arch(t, h = 0) {
    const a = PI * t
    return [cos(a) * (1.562 - h), 2.498 + sin(a) * (0.768 - h)]
  }
  patch(
    B,
    24,
    2,
    (u, v) => {
      const [x, y] = arch(u)
      return [[x, y, v * LOBBY], [cos(PI * u), 2 * sin(PI * u), 0], u * 3.65, v * LOBBY]
    },
    0xe1c69a,
    L.plaster,
  )
  for (let j = 0; j <= 4; j++) {
    const a = j * (LOBBY - 0.29) * 0.25 + 0.145
    const path = (h) => Array.from({ length: 25 }, (_, i) => [...arch(i / 24, h), a])
    pipe(B, path(0.031), 0.069, chestnut, L.grain, 7)
    pipe(B, path(0.099), 0.019, gold, M.brass, 6)
    for (let s of either) {
      const x = 1.527 * s
      B.box(x, 1.289, a, 0.136, 2.572, 0.166, chestnut, L.oak)
      B.box(x - 0.067 * s, 1.283, a, 0.041, 2.451, 0.092, bronze, M.brass)
      B.box(x, 2.421, a, 0.279, 0.111, 0.252, brass, M.brass)
      B.box(x, 0.202, a, 0.225, 0.39, 0.244, patina, L.marble)
    }
    if (j === 4) continue
    const z = a + (LOBBY - 0.29) / 8
    B.tube(0, 2.986, z, 0.016, 0.289, gold, M.brass, 10)
    B.tube(0, 3.185, z, 0.113, 0.082, walnut, L.grain, 13)
    turned(
      B,
      0,
      2.772,
      z,
      [
        [0.018, -0.133],
        [0.124, -0.093],
        [0.239, -0.057],
        [0.338, 0.05],
        [0.326, 0.123],
        [0.239, 0.16],
        [0.116, 0.192],
        [0.056, 0.231],
      ],
      (i, k) => (k === 3 || k > 5 ? gold : white),
      (i, k) => (k === 3 || k > 5 ? M.brass : L.opal),
      23,
    )
    B.tube(0, 2.611, z, 0.029, 0.073, brass, M.brass, 11)
  }
  for (let s of either) {
    const x = 1.565 * s
    pivot(B, x, 0, mid, -s * PI * 0.5, () => {
      front(B, 0, 1.281, 0, LOBBY, 2.567, 0x39705f, L.panel)
      B.box(0, 0.472, 0.019, LOBBY, 0.953, 0.038, oak, L.oak)
      B.box(0, 0.077, 0.041, LOBBY, 0.144, 0.116, bronze, M.brass)
      B.box(0, 0.954, 0.041, LOBBY, 0.071, 0.109, walnut, L.grain)
      B.box(0, 0.999, 0.049, LOBBY, 0.021, 0.077, gold, M.brass)
      B.box(0, 2.491, 0.037, LOBBY, 0.103, 0.086, bronze, M.brass)
      B.box(0, 2.528, 0.058, LOBBY, 0.026, 0.121, cream, L.light)
      for (let j = 0; j < 4; j++) {
        const u = (j - 1.5) * (LOBBY - 0.29) * 0.25
        panel(B, u, 0.557, 0.063, 1.792, 0.681, walnut, L.grain)
        if (j === 1 && s === 1) {
          B.box(u, 1.698, 0.026, 1.738, 1.134, 0.08, leaf, L.brushed)
          B.box(u, 1.698, 0.058, 1.669, 1.072, 0.046, 0x795138, L.grain)
          B.box(u, 1.698, 0.083, 1.579, 0.985, 0.017, 0x9f7859, L.wicker)
          // The concierge has pinned up editions of the local paper,
          // two contact prints and clippings from the Exchange.
          for (let [x, y, w, h, t] of [
            [-0.509, 1.73, 0.397, 0.633, 60],
            [-0.093, 1.861, 0.343, 0.398, 63],
            [0.334, 1.873, 0.425, 0.363, 36],
            [-0.164, 1.442, 0.281, 0.34, 61],
            [0.167, 1.471, 0.312, 0.266, 35],
            [0.536, 1.493, 0.324, 0.359, 62],
          ]) {
            B.box(u + x, y, 0.102, w + 0.014, h + 0.014, 0.01, ivory, L.paper)
            print(B, u + x, y, 0.11, w, h, t)
            disc(B, u + x, y + h * 0.468, 0.115, 0.016, bronze, M.brass, 9)
          }
        } else if (j === 1) {
          B.box(u, 1.698, 0.026, 1.769, 1.171, 0.062, iron, L.iron)
          for (let n = 0; n < 4; n++)
            for (let k = 0; k < 6; k++) {
              const X = u + (k - 2.5) * 0.276,
                Y = 1.706 + (n - 1.5) * 0.268
              B.box(X, Y, 0.076, 0.267, 0.257, 0.042, hash(n, k) > 0.811 ? copper : leaf, L.brushed)
              B.box(X, Y + 0.057, 0.099, 0.191, 0.017, 0.011, jet, M.rubber)
              B.box(X, Y + 0.072, 0.105, 0.213, 0.012, 0.028, gold, M.brass)
              nominal(B, X, Y - 0.032, 0.101, 0.082, 0.074, (3 - n) * 6 + k + 1, L.level)
              disc(B, X + 0.087, Y - 0.063, 0.103, 0.019, ink, L.iron, 8)
              disc(B, X + 0.087, Y - 0.063, 0.104, 0.013, brass, M.brass, 8)
            }
        } else if (j === 2) {
          B.box(u, 1.69, 0.058, 1.628, 1.106, 0.094, walnut, L.grain)
          B.box(u, 1.69, 0.106, 1.538, 1.024, 0.009, brass, M.brass)
          if (s === 1) nominal(B, u, 1.689, 0.117, 1.503, 0.972, 0, L.portrait)
          else {
            B.box(u, 1.695, 0.119, 1.484, 0.966, 0.026, ivory, L.paper)
            print(B, u, 1.695, 0.134, 1.247, 0.897, 32, 8, 3)
          }
          B.box(u, 2.29, 0.15, 1.019, 0.048, 0.197, bronze, M.brass)
          B.box(u, 2.264, 0.188, 0.984, 0.016, 0.059, white, L.light)
        } else {
          panel(B, u, 1.736, 0.017, 1.816, 1.323, patina, L.panel, 0.073)
          lamp(B, u, 1.772, 0.041, 0.717)
          for (let f of either) {
            const a = u + f * 0.411
            for (let t of either) {
              B.beam([a, 1.436, 0.034], [a + 0.176 * t, 1.787, 0.034], 0.014, gold, M.brass)
              B.beam([a + 0.176 * t, 1.787, 0.034], [a, 2.139, 0.034], 0.014, gold, M.brass)
            }
          }
        }
      }
    })
  }
  for (let s of either) {
    // Returns to the entrance and the lift jambs.
    B.box(s * 1.262, 1.537, 0.022, 0.677, 3.101, 0.058, patina, L.panel)
    B.box(s * 1.238, 1.498, LOBBY - 0.046, 0.702, 3.011, 0.109, patina, L.panel)
    B.box(s * 1.026, 1.226, LOBBY - 0.107, 0.176, 2.452, 0.083, walnut, L.grain)
    B.box(s * 0.961, 1.237, LOBBY - 0.164, 0.042, 2.464, 0.036, gold, M.brass)
  }
  B.box(0, 2.853, LOBBY - 0.037, 3.158, 0.848, 0.077, patina, L.panel)
  pivot(B, 0, 2.801, LOBBY - 0.134, PI, () => {
    B.box(0, 0, 0, 1.968, 0.453, 0.096, brass, M.brass)
    nominal(B, 0, 0, 0.051, 1.92, 0.421, 2, L.letter)
  })
  // A closed arch above the opening and a flat bronze call plate.
  B.box(0, 3.012, 0.019, 3.211, 0.757, 0.063, slate, L.iron)
  B.box(0, 2.987, 0.067, 2.116, 0.577, 0.068, brass, M.brass)
  nominal(B, 0, 2.987, 0.102, 2.054, 0.544, 1, L.letter)
  pivot(B, -1.293, 1.23, LOBBY - 0.152, PI, () => callPlate(B))
}
function callPlate(B) {
  soft(B, 0, 0, 0, 0.143, 0.287, 0.041, 0.017, brass, M.brass)
  disc(B, 0, 0.011, 0.023, 0.051, ink, L.gloss, 21)
  disc(B, 0, 0.011, 0.028, 0.039, cream, L.light, 21)
  disc(B, 0, 0.011, 0.031, 0.031, bronze, M.brass, 21)
  for (let s of either) disc(B, 0, s * 0.108, 0.022, 0.006, ink, M.brass, 8)
}
function carriage(B) {
  const half = D * 0.5
  B.box(0, -0.038, 0, 2.766, 0.074, D, ink, L.marble)
  horizontal(B, 0, 0.002, 0, 2.681, D, 0xdfbf8c, L.tile)
  B.box(0, 2.626, 0, 2.756, 0.124, D, ebony, L.grain)
  B.box(0, 2.551, 0, 2.424, 0.058, 1.984, brass, M.brass)
  B.box(0, 2.522, 0, 2.372, 0.019, 1.946, ivory, L.opal)
  for (let j = -4; j <= 4; j++) B.box(j * 0.243, 2.509, 0, 0.024, 0.021, 1.967, patina, L.brushed)
  for (let y of [-0.677, 0, 0.677]) B.box(0, 2.504, y, 2.384, 0.031, 0.019, bronze, L.brushed)
  for (let s of either) {
    const x = s * 1.357
    pivot(B, x, 0, 0, -s * PI * 0.5, () => {
      B.box(0, 1.29, 0, D, 2.655, 0.047, teal, L.panel)
      B.box(0, 1.191, 0.031, D - 0.05, 2.346, 0.022, walnut, L.grain)
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.567
        panel(B, x, 1.658, 0.037, 0.551, 1.199, 0x69361e, L.oak, 0.038)
        panel(B, x, 0.551, 0.037, 0.551, 0.791, 0x794628, L.oak, 0.043)
        for (let u of either) {
          B.beam([x, 1.399, 0.073], [x + 0.188 * u, 1.671, 0.073], 0.011, brass, M.brass)
          B.beam([x + 0.188 * u, 1.671, 0.073], [x, 1.944, 0.073], 0.011, brass, M.brass)
        }
        disc(B, x, 1.671, 0.072, 0.047, brass, M.brass, 16)
        disc(B, x, 1.671, 0.077, 0.035, patina, L.panel, 16)
      }
      B.box(0, 2.366, 0.046, D - 0.074, 0.088, 0.114, bronze, M.brass)
      B.box(0, 2.342, 0.113, D - 0.213, 0.029, 0.019, cream, L.light)
      B.box(0, 0.091, 0.056, D - 0.106, 0.161, 0.074, leaf, L.brushed)
      for (let x of [-0.951, 0.0, 0.951]) B.box(x, 0.936, 0.119, 0.046, 0.117, 0.133, bronze, M.brass)
      bead(B, [-1.081, 0.936, 0.176], [1.081, 0.936, 0.176], 0.029, gold, M.brass, 13)
    })
    const z = s * half
    pivot(B, 0, 0, z, s === 1 ? 0 : PI, () => {
      B.box(0, 0.001, -0.034, 2.442, 0.016, 0.254, bronze, L.brushed)
      for (let j = 0; j < 4; j++) B.box(0, 0.014, -0.125 + 0.039 * j, 2.441, 0.008, 0.015, gold, M.brass)
      for (let f of either) {
        const u = f * 1.118
        B.box(u, 1.271, -0.087, 0.456, 2.603, 0.077, patina, L.panel)
        B.box(u, 1.262, -0.138, 0.343, 2.423, 0.036, walnut, L.oak)
        B.box(u, 1.552, -0.172, 0.303, 1.288, 0.037, bronze, L.brushed)
        B.box(u, 1.547, -0.194, 0.271, 1.211, 0.014, ink, L.gloss)
        B.box(u, 1.912, -0.219, 0.232, 0.242, 0.024, brass, M.brass)
        pivot(B, u, 1.912, -0.237, PI, () => {
          nominal(B, 0, 0, 0, 0.187, 0.197, 47, L.level)
        })
        for (let j = 0; j < 2; j++) {
          const y = 1.528 - j * 0.183
          pivot(B, u, y, -0.21, PI, () => {
            circle(B, 0, 0, 0.009, 0.049, 0.005, 0.014, honey, M.brass, 20)
            disc(B, 0, 0, 0.019, 0.043, ivory, L.signal, 20)
            nominal(B, 0, 0, 0.024, 0.069, 0.061, j ? 0 : 46, L.level)
          })
        }
        for (let k = 0; k < 6; k++) B.box(u, 1.061 + 0.023 * k, -0.209, 0.133, 0.011, 0.014, slate, L.iron)
        for (let j of [-0.912, -1.318]) B.box(-f * j, 1.253, -0.168, 0.034, 2.457, 0.033, gold, M.brass)
        // The two leaves slide on the shaft side. The outer face
        // and the inner have different castings and handles.
        dynamic(B, s * f * (s === 1 ? 2 : 3), () => {
          const u = f * 0.463
          B.box(u, 1.221, -0.016, 0.926, 2.44, 0.052, bronze, L.brushed)
          for (let a of either) {
            const v = a * 0.029 - 0.016
            B.box(u, 1.213, v, 0.874, 2.331, 0.014, 0xb48652, L.brushed)
            for (let k = 0; k < 6; k++)
              B.box(u + (k - 2.5) * 0.111, 1.206, v + a * 0.012, 0.027, 2.18, 0.014, 0x7d4d2d, L.brushed)
            for (let c of either) {
              B.box(u + c * 0.393, 1.217, v + a * 0.009, 0.019, 2.263, 0.016, gold, M.brass)
              B.box(u, 1.213 + c * 1.134, v + a * 0.01, 0.808, 0.027, 0.021, gold, M.brass)
              for (let j = 0; j < 2; j++)
                for (let k of either) {
                  const p = 0.541 + j * 0.088
                  B.beam(
                    [u + 0.377 * c, 1.289, v + a * 0.025],
                    [u, 1.289 + p * k, v + a * 0.025],
                    0.033,
                    bronze,
                    M.brass,
                  )
                }
            }
            B.box(u, 1.28, v + a * 0.038, 0.417, 0.418, 0.034, leaf, L.brushed)
            B.box(u, 1.281, v + a * 0.061, 0.38, 0.375, 0.021, patina, L.panel)
            if (a === 1) nominal(B, u, 1.283, v + 0.077, 0.32, 0.32, 0, L.alcove)
            else
              pivot(B, u, 1.284, v - 0.077, PI, () => {
                for (let n = 0; n < 8; n++) {
                  const t = (n * tau) / 8,
                    span = n % 2 ? 0.116 : 0.163
                  const x = span * sin(t),
                    y = span * cos(t)
                  B.beam([0, 0, 0.011], [x, y, 0.011], 0.011, brass, M.brass)
                  disc(B, x, y, 0.018, 0.009, gold, M.brass, 7)
                }
                disc(B, 0, 0, 0.024, 0.082, brass, M.brass, 24)
                disc(B, 0, 0, 0.027, 0.066, teal, L.panel, 22)
                disc(B, 0, 0, 0.032, 0.031, gold, M.brass, 15)
                circle(B, 0, 0, 0.018, 0.119, 0.006, 0.008, leaf, M.brass, 27)
              })
          }
        })
      }
      B.box(0, 2.495, -0.037, 2.767, 0.156, 0.159, bronze, L.brushed)
      B.box(0, 2.367, -0.154, 1.828, 0.237, 0.103, teal, L.panel)
      pivot(B, 0, 2.363, -0.209, PI, () => nominal(B, 0, 0, 0.0, 1.112, 0.203, s === 1 ? 2 : 1, L.letter))
      if (s === 1) {
        B.box(0, 0, 0.129, 1.862, 0.029, 0.261, brass, M.brass)
        for (let k of either) {
          B.box(k * 0.947, 1.24, 0.145, 0.097, 2.493, 0.281, walnut, L.grain)
          B.box(k * 0.933, 1.24, 0.253, 0.049, 2.495, 0.081, gold, M.brass)
          B.box(k * 0.941, 1.211, 0.299, 0.097, 2.424, 0.024, bronze, L.brushed)
        }
        B.box(0, 2.462, 0.126, 1.977, 0.109, 0.247, walnut, L.oak)
        B.box(0, 2.65, 0.269, 1.998, 0.448, 0.091, gold, M.brass)
        nominal(B, 0, 2.65, 0.318, 1.928, 0.415, 0, L.crest)
        pivot(B, -1.184, 1.29, 0.418, 0, () => callPlate(B))
      }
    })
  }
}
export function vestibule(kind) {
  const b = new Slab({})
  b.runs = []
  ;[entry, gallery, carriage][kind](b)
  b.seal()
  const g = meshFrom(b)
  const key = new Float32Array(b.count * 4)
  for (let [start, end, k] of b.runs) key.fill(k, start * 4, end * 4)
  g.setAttribute('slide', new BufferAttribute(key, 1))
  return g
}
