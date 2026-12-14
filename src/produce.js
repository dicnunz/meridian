import { ground, hash } from './land.js'
import { square, stands, dining, groceriesByName, produceByStand as ranges } from './market.js'

const oak = 0xc6925c,
  endgrain = 0xba8046,
  steel = 0x4b5152,
  ink = 0x293331,
  milk = 0xf4eee1
const pair = [-1, 1]
function tag(B, x, y, z, item) {
  const id = 185 + Object.keys(groceriesByName).indexOf(item)
  const r = 0.128,
    h = 0.064
  B.box(x, y, z - 0.018, 0.274, 0.149, 0.025, 0xecd196, 1)
  B.box(x, y, z - 0.005, 0.264, 0.136, 0.009, ink)
  B.quad(
    [x - r, y - h, z + 0.002],
    [x + r, y - h, z + 0.002],
    [x + r, y + h, z + 0.002],
    [x - r, y + h, z + 0.002],
    0xf7edd4,
    id,
  )
}
function tray(B, x, item) {
  B.box(x, 0.036, 1.016, 0.629, 0.036, 0.704, 0xc39564, 1)
  B.box(x, 0.067, 1.016, 0.548, 0.036, 0.614, ink, 14)
  for (let s of pair) {
    for (let j = 0; j < 2; j++) {
      B.box(x + s * 0.305, 0.062 + j * 0.073, 1.016, 0.017, 0.061, 0.716, j ? oak : endgrain, 1)
      B.box(x, 0.062 + j * 0.073, 1.016 + s * 0.352, 0.619, 0.06, 0.017, j ? oak : endgrain, 1)
    }
    for (let t of pair) {
      B.box(x + s * 0.279, 0.091, 1.016 + t * 0.328, 0.036, 0.177, 0.036, endgrain, 1)
      B.box(x + s * 0.264, 0.136, 1.016 + t * 0.362, 0.014, 0.011, 0.013, steel, 15)
    }
  }
  tag(B, x, 0.156, 1.421, item)
}
export function display(B, d) {
  B.origin(d.a, d.table, d.b, d.turn)
  const { type } = d
  if (type < 3 || type === 4) {
    for (let k = -2; k <= 2; k++) tray(B, k * 0.661, ranges[type][k + 2])
  } else if (type === 7) {
    // Porcelain cake stands on turned wooden feet.
    for (let k = -2; k <= 2; k++) {
      const x = k * 0.662
      B.tube(x, 0.003, 0.945, 0.121, 0.033, milk, 0, 17)
      B.tube(x, 0.035, 0.945, 0.069, 0.106, milk, 0, 16, 0.037)
      B.tube(x, 0.139, 0.945, 0.211, 0.017, milk, 0, 24, 0.252)
      B.tube(x, 0.155, 0.945, 0.252, 0.017, milk, 0, 24, 0.267)
      B.tube(x, 0.171, 0.945, 0.267, 0.007, 0xb38754, 15, 24, 0.269)
      B.tube(x, 0.177, 0.945, 0.263, 0.011, milk, 0, 24, 0.273)
      B.box(x, 0.019, 1.337, 0.398, 0.034, 0.199, oak, 1)
      tag(B, x, -0.047, 1.472, k === 0 ? 'buns' : k % 2 ? 'carrot' : 'chocolate')
    }
  } else if (type === 3) {
    tag(B, 0.0, -0.047, 1.472, 'glaze')
    B.box(0, 0.133, 0.803, 3.283, 0.268, 0.374, endgrain, 1)
    B.box(0, 0.274, 0.801, 3.328, 0.037, 0.386, oak, 1)
    for (let j = -5; j <= 5; j++) {
      const u = 0.297 * j
      const col = [0xd1cbb0, 0x344b49, 0x558392, 0x955438, 0xeddebe][(j + 5) % 5]
      B.tube(u, 0.002, 1.209, 0.051, 0.026, col, 15, 13, 0.062)
      B.tube(u, 0.024, 1.209, 0.064, 0.089, col, 15, 14, 0.116)
      B.tube(u, 0.111, 1.209, 0.116, 0.008, 0xedc483, 15, 14, 0.116)
      B.tube(u, 0.118, 1.209, 0.106, 0.001, 0x4e4844, 0, 14)
    }
  } else if (type === 6) {
    tag(B, 0.0, -0.047, 1.472, 'gazania')
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.457
      B.tube(x, 0, 0.946, 0.126, 0.328, steel, 15, 14, 0.161)
      B.tube(x, 0.321, 0.946, 0.166, 0.019, 0x9a9f98, 15, 14)
      B.tube(x, 0.337, 0.946, 0.159, 0.003, 0x41433c, 0, 14)
      for (let k = 0; k < 7; k++) {
        const r = hash(i, k, 11)
        B.beam(
          [x, 0.326, 0.946],
          [x + 0.14 * Math.cos(k), 0.594 + r * 0.076, 0.946 + 0.136 * Math.sin(k)],
          0.006,
          0x697130,
        )
      }
    }
  }
  if (type !== 5) {
    B.box(-1.383, 0.083, -1.174, 0.265, 0.207, 0.27, 0x69846b, 14)
    B.box(-1.383, 0.236, -1.174, 0.372, 0.036, 0.293, 0xbbc3c0, 15)
    B.tube(-1.383, 0.253, -1.174, 0.155, 0.079, 0x8d9a9b, 15, 11, 0.249)
    for (const k of pair) B.box(-1.383 + 0.063 * k, 0.081, -1.035, 0.066, 0.024, 0.017, 0xffdca7, 68)
  }
}
// Use measured diameters rather than applying a common scale to all
// scans. Pack in offset rows and settle the second layer in the gaps.
function fruits(place, records, d) {
  for (let k = -2; k <= 2; k++) {
    const name = ranges[d.type][k + 2]
    const size = records(name).dims
    const width = Math.max(size[0], size[2])
    const scale = (name === 'ginger' ? 0.125 : name === 'lychee' ? 0.068 : 0.104) / width
    const rows = name === 'lychee' ? 6 : name === 'ginger' ? 4 : 5
    const pitch = name === 'lychee' ? 0.088 : name === 'ginger' ? 0.133 : 0.111
    for (let layer = 0; layer < 2; layer++) {
      const count = rows - layer
      for (let a = 0; a < count; a++)
        for (let j = 0; j < count; j++) {
          const pick = hash(200 * d.n + 43 * k, a * 10 + j, 9 + layer)
          if (layer && (pick < 0.194 || name === 'ginger' || (a == 0 && pick < 0.49))) continue
          const turn = hash(a + j * 21, k + d.n, 211)
          const radius = scale * (0.803 + 0.207 * turn)
          const h = size[1] * radius
          const u = (a + 0.5 - count / 2) * pitch + (pick - 0.5) * 0.017
          const v = (j + 0.5 - count / 2) * pitch + (turn - 0.5) * 0.019
          place(name, 0.661 * k + u, 0.081 + layer * h * 0.776, 1.016 + v, pick * 6.28, radius)
        }
    }
  }
}
function flowers(place, seed) {
  for (let i = -3; i <= 3; i++) {
    const species = ['gazania', 'periwinkle', 'heliophila'][(i + 4 + seed) % 3]
    for (let n = 0; n < 3; n++) {
      const a = n * 2.096 + seed * 1.011
      place(
        species,
        i * 0.457 + 0.068 * Math.cos(a),
        0.319,
        0.946 + 0.068 * Math.sin(a),
        a,
        (species === 'periwinkle' ? 2.137 : 1.821) + 0.244 * n,
      )
    }
  }
}
export function groceries(add, lookup) {
  for (const d of stands) {
    const { type, turn, n } = d
    const place = (name, x, y, z, rot, scale = 1) => {
      const [a, b] = d.point(x, z)
      add(name, a, d.table + y, b, rot + turn, scale)
    }
    const floor = (name, x, z, rot, scale = 1) => {
      const [a, b] = d.point(x, z)
      add(name, a, ground(a, b) - 0.02, b, rot + turn, scale)
    }
    if (type < 3 || type === 4) fruits(place, lookup, d)
    if (type === 5) {
      floor('coffee', 0.0, 0.991, 0)
      floor('rack', 1.289, -0.674, -0.203, 0.803)
      floor('stool', -1.303, -0.223, 0.096)
      floor('bag', 1.381, 0.651, 0.471, 0.565)
    } else {
      if (type === 6) flowers(place, n)
      if (type === 3)
        for (let i = -4; i <= 4; i++)
          place(i % 2 ? 'pitcher' : 'glaze', i * 0.351, 0.294, 0.821, i * 1.73, i % 2 ? 2.02 : 1.127)
      if (type === 7)
        for (let i = -2; i <= 2; i++) {
          place(
            i % 2 ? 'carrot' : 'chocolate',
            i * 0.662,
            0.187,
            0.945,
            n + i * 1.034,
            i % 2 ? 1.937 : 1.816,
          )
          for (let j = -1; j <= 1; j++)
            place('buns', i * 0.662 + 0.121 * j, 0.038, 1.336, i + j * 0.536, 1.033)
        }
      const back = 'trug'
      const shelf = (name, x, a, s = 1) => place(name, x, d.floor + 0.897 - d.table, -1.106, a, s)
      shelf(type === 6 ? 'watering' : 'trays', 1.24, 0.041, 0.98)
      shelf(type === 3 ? 'pitcher' : back, 0.39, 0.261, 1.7)
      shelf(type === 7 ? 'enamel' : 'jug', -0.357, 0.594, 1.15)
      const left = n % 2 ? -1 : 1
      floor(n % 3 ? 'trays' : 'crate', left * 1.47, -0.396, 1.264, n % 3 ? 1.16 : 0.72)
      floor(n % 2 ? 'stool' : 'dolly', -left * 1.347, -0.423, -0.329, n % 2 ? 1 : 0.83)
    }
    for (let s of pair) {
      const x = s * 1.839,
        z = 1.812
      const [a, b] = d.point(x, z)
      const y = ground(a, b)
      if (s < 0 && n % 2) continue
      add('pot', a, y - 0.036, b, n, 1.393)
      add(n % 2 ? 'heliophila' : 'gazania', a, y + 0.212, b, 1.241 * n, 1.968)
    }
  }
  for (let [x, z, rot] of dining) {
    const a = x + square.x,
      b = z + square.z
    add('folding', a, ground(a, b) - 0.018, b, rot)
  }
  for (let q of pair)
    for (let s of pair) {
      const a = square.x + q * 20.389,
        b = square.z + 3.353 * s
      const y = ground(a, b)
      add('pot', a, y - 0.056, b, 1.174 * s, 2.976)
      add('shrub', a, y + 0.41, b, 0.804 * q, 7.11)
      add('chair', a - 0.689 * q, ground(a - 0.689 * q, b - 0.577 * s) - 0.016, b - 0.577 * s, -q * 0.917)
    }
}
