import { PI, tau, C, M, deck, jewel, stud, plate, globeLamp } from '../iron.js'
import { moulding, grip, panel } from '../market/fixture.js'
import { print } from '../press.js'
import { pivot, turned, bevel, pipe, pathOf } from '../../craft.js'
import { engines } from './stock.js'
import { bench, height, half, pitch, radius, slot, span, cells } from './track.js'
const { cos, sin } = Math
const base = 0x4c291c,
  wood = 0x8f542e,
  maple = 0xb97640,
  green = 0x214e36,
  cream = 0xf3e5c4,
  moss = 0x567346
const antique = 0xd49a4a,
  black = 0x172728,
  roof = 0x943c29
function pine(B, x, y, z, h, c) {
  B.tube(x, y, z, (0.013 * h) / 0.154, h * 0.46, base, M.wood, 6)
  for (let j = 0; j < 3; j++)
    B.tube(x, y + h * (0.187 + j * 0.197), z, (0.354 - 0.065 * j) * h, h * 0.418, c, M.paint, 8, 0.009)
}
function island(B, house) {
  B.tube(0, 0.029, 0, 0.202, 0.008, 0x767447, M.iron, 22)
  B.tube(0, 0.037, 0, 0.197, 0.014, moss, M.paint, 22, 0.173)
  pine(B, -0.089, 0.046, 0.051, 0.198, 0x254d36)
  if (house) {
    B.box(0.06, 0.101, 0, 0.131, 0.102, 0.12, cream, M.lime)
    for (let k of [-1, 1]) {
      const a = k * 0.742,
        z = k * 0.038
      bevel(B, 0.06, 0.174, z, 0.159, 0.019, 0.113, 0.011, roof, M.paint, { tilt: a, coarse: true })
      B.box(0.06, 0.13, 0.062 * k, 0.14, 0.012, 0.006, base, M.wood)
      B.box(0.06, 0.09, 0.063 * k, 0.026, 0.07, 0.007, base, M.wood)
      for (let j of [-1, 1]) B.box(0.06 + j * 0.042, 0.105, k * 0.062, 0.024, 0.036, 0.008, C.lamp, M.lamp)
    }
    for (let j of [-1, 1]) {
      const x = 0.06 + 0.0656 * j
      B.quad([x, 0.15, -0.063], [x, 0.205, 0], [x, 0.205, 0], [x, 0.15, 0.063], cream, M.lime)
      B.box(x, 0.162, 0, 0.007, 0.019, 0.017, C.copper, M.wood)
    }
    B.box(0.018, 0.191, -0.022, 0.031, 0.052, 0.032, base, M.wood)
    B.box(0.06, 0.15, 0, 0.131, 0.069, 0.056, wood, M.wood)
    B.box(0.06, 0.051, 0.123, 0.04, 0.006, 0.107, cream, M.lime)
  } else {
    pine(B, 0.041, 0.045, -0.066, 0.238, 0x347553)
    pine(B, 0.112, 0.047, 0.061, 0.164, 0x548747)
    for (let i = 0; i < 6; i++)
      jewel(B, 0.152 * sin(i * 2.121), 0.061, 0.117 * cos(i * 2.121), 0.033, 0.026, 0x718439, M.paint, 5, 2)
  }
}
// Golden destinations are off the centre line, so the train passes
// through the same tile without clipping the enamel star.
function star(B) {
  B.tube(0, 0, 0, 0.067, 0.019, 0x5d341e, M.wood, 12, 0.061)
  B.tube(0, 0.019, 0, 0.061, 0.01, antique, M.brass, 16)
  B.tube(0, 0.029, 0, 0.057, 0.003, black, M.iron, 16)
  const at = (i) => {
    let r = i % 2 ? 0.024 : 0.056,
      a = (i * PI) / 5
    return [sin(a) * r, 0.034, -cos(a) * r]
  }
  for (let i = 0; i < 10; i += 2)
    B.quad([0, 0.042, 0], at(i - 1), at(i), at(i + 1), 0xffb632, 142, 0.091, 0.037)
}
// Removable scenery fills the six spare approaches. The lock and
// orchard are the same motifs as the real line down at the lakeside.
function bank(B, water) {
  bevel(
    B,
    0,
    0.027,
    0,
    0.542,
    0.016,
    0.349,
    0.012,
    water ? 0x1f7471 : 0x6f9238,
    water ? M.ceramic : M.paint,
    { coarse: true },
  )
  if (water) {
    for (let j = 0; j < 8; j++) {
      let x = 0.224 * sin(j * 17.381)
      B.box(
        x,
        0.036,
        0.033 * j - 0.134,
        0.026 + 0.031 * (1 + cos(j * 153)),
        0.0015,
        0.004,
        j === 0 ? C.mint : 0x6dada2,
        M.paint,
      )
    }
    for (let s of [-1, 1]) {
      B.tube(s * 0.144, 0.027, -0.111, 0.081, 0.021, 0x7c9745, M.paint, 12, 0.072)
      pine(B, s * 0.144, 0.044, -0.111, 0.113, 0x306245)
    }
    // A trestle with angled braces and a cream bridge deck.
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.058
      B.box(x, 0.084 + 0.035 * (1 - (x / 0.24) ** 2), 0.052, 0.054, 0.013, 0.116, 0xbb843e, M.wood)
      for (let s of [-1, 1]) {
        const z = 0.052 + s * 0.047
        if (i % 2 === 0) B.tube(x, 0.033, z, 0.008, 0.116 - 0.035 * (x / 0.24) ** 2, base, M.wood, 6)
        if (i)
          B.beam(
            [x - 0.058, 0.148 - 0.035 * ((x - 0.058) / 0.24) ** 2, z],
            [x, 0.148 - 0.035 * (x / 0.24) ** 2, z],
            0.009,
            cream,
            M.wood,
          )
      }
    }
  } else {
    B.box(-0.011, 0.036, -0.013, 0.519, 0.005, 0.046, 0xe3c480, M.lime)
    for (let j of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.146 + j * 0.017,
          z = j * 0.084
        B.tube(x, 0.031, z, 0.007, 0.072, base, M.wood, 6)
        jewel(B, x, 0.119, z, 0.058, 0.057, i === 0 ? 0x5d892c : 0x446f2f, M.paint, 9, 4)
        for (let n = 0; n < 4; n++) {
          let a = n * 1.612 + 0.091 * i + 0.333 * j
          jewel(
            B,
            x + 0.049 * sin(a),
            0.141,
            z + 0.049 * cos(a),
            0.013,
            0.013,
            n % 2 ? 0xd63e1d : 0xf48313,
            M.paint,
            5,
            3,
          )
        }
      }
    }
    for (let j of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        B.box(i * 0.119, 0.061, j * 0.154, 0.01, 0.056, 0.01, cream, M.wood)
      }
      B.box(0, 0.069, j * 0.154, 0.518, 0.011, 0.008, cream, M.wood)
    }
  }
}
const designs = {
  ...engines,
  lock: (B) => bank(B, true),
  orchard: (B) => bank(B, false),
  garden: (B) => island(B, false),
  cottage: (B) => island(B, true),
  star,
}
function cabinet(B, T, D) {
  B.block(0, 0.487, 0, 3.992, 0.997, 2.167)
  B.box(0, 0.511, 0, 3.723, 0.519, 1.947, base, M.wood)
  B.box(0, 0.236, 0, 3.786, 0.101, 1.989, wood, M.wood)
  for (let k of [-1, 1]) {
    for (let j of [-1, 1]) {
      turned(
        B,
        1.688 * k,
        0,
        j * 0.811,
        [
          [0.139, 0.0],
          [0.141, 0.074],
          [0.098, 0.09],
          [0.083, 0.114],
          [0.149, 0.161],
          [0.158, 0.265],
        ],
        wood,
        M.wood,
        9,
      )
      B.tube(1.688 * k, 0.032, j * 0.811, 0.143, 0.033, C.copper, M.brass, 10)
    }
    pivot(B, 0, 0.0, k * 0.971, k < 0 ? PI : 0, () => {
      for (let i of [-1, 0, 1]) {
        panel(B, 1.209 * i, 0.511, 0, 1.167, 0.502, wood, base)
        if (i) grip(B, 1.209 * i, 0.572, 0.071, 0.366)
        else print(B, 0, 0.513, 0.079, 0.981, 0.241, 'platform', true)
      }
    })
    pivot(B, k * 1.854, 0, 0, k * half, () => panel(B, 0, 0.531, 0, 1.747, 0.451, wood, base))
  }
  B.box(0, 0.804, 0, 3.927, 0.129, 2.123, wood, M.wood)
  B.box(0, 0.872, 0, 3.956, 0.031, 2.146, C.brass, M.brass)
  B.box(0, 0.898, 0, 3.917, 0.027, 2.08, black, M.iron)
  for (let k of [-1, 1]) {
    B.box(0, 0.927, k * 0.962, 3.886, 0.053, 0.141, wood, M.wood)
    B.box(0, 0.958, k * 0.989, 3.918, 0.021, 0.026, C.brass, M.brass)
    B.box(k * 1.909, 0.928, 0, 0.088, 0.063, 1.899, base, M.wood)
    B.box(k * 1.912, 0.963, 0, 0.022, 0.014, 1.938, C.brass, M.brass)
    for (let i = -8; i <= 8; i++) stud(T, i * 0.229, 0.953, 0.938 * k, 0.014)
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * pitch
      B.box(k * 1.569, 0.919, z, 0.579, 0.014, 0.383, 0x274c4e, M.paint)
      B.box(k * 1.568, 0.927, z, 0.528, 0.002, 0.311, green, M.paint)
    }
  }
  // The back edge carries four signal lamps and a row of switches.
  for (let k of [-1, 1]) {
    for (let x of [0.661, 1.711]) {
      T.tube(k * x, 0.957, -0.935, 0.056, 0.037, base, M.wood, 10, 0.043)
      T.tube(k * x, 0.994, -0.935, 0.014, 0.119, C.copper, M.brass, 8)
      globeLamp(T, k * x, 1.148, -0.935, 0.043)
    }
    for (let i = 0; i < 4; i++) {
      let x = (1.118 + i * 0.148) * k
      T.tube(x, 0.958, 0.937, 0.049, 0.012, black, M.iron, 9)
      T.tube(x, 0.969, 0.937, 0.043, 0.014, C.brass, M.brass, 9)
      T.tube(x, 0.981, 0.937, 0.036, 0.012, i & 1 ? 0xad2f1a : 0x176351, M.paint, 9)
    }
  }
  for (let i = 0; i < cells; i++) {
    const [x, z] = slot(i)
    pivot(B, x, height, z, 0, () => engines.ground(B))
  }
}
export function yardModel(stock, packs) {
  const { body, goods, fine } = packs
  for (let b of [body, goods, fine]) b.origin(...bench)
  cabinet(body, goods, fine)
  for (let b of [body, goods, fine]) b.origin(0, 0, 0)
  for (let [key, make] of Object.entries(designs)) {
    if (key === 'ground') continue
    const b = stock('toy-' + key, { trainset: key, live: true, cast: false, max: 77 })
    make(b)
  }
}
