// A last with a raised heel, a welt following the toe, and curved
// quarters. The two shoes share leather and face the same end of the
// shelf, but sit a few inches apart so both collars are visible.
import { ink, ivory, ash, gilt, plum, tea, shadow, pair, pick, paper } from './kit.js'
const { PI } = Math
const hide = [0x483631, 0xad6237, 0x78432a, 0x282d2f, 0x463431, 0x815331, 0x6a3730, 0x604637]
function shoe(S, x, y, z, face, colour, boot, sport) {
  const heel = boot ? 0.414 : 0.22
  const cut = [
    [-0.226, 0.033, 0.106],
    [-0.218, 0.068, heel * 0.837],
    [-0.174, 0.083, heel],
    [-0.118, 0.089, heel * 0.907],
    [-0.057, 0.087, heel * 0.83],
    [-0.007, 0.091, 0.224],
    [0.087, 0.1, 0.151],
    [0.162, 0.098, 0.139],
    [0.224, 0.069, 0.121],
    [0.252, 0.017, 0.071],
  ]
  const outsole = sport ? ivory : 0x1d1919
  const sole = boot ? 0.06 : 0.045
  const at = (i, j) => {
    const [u, w, h] = cut[i]
    const s =
      j === 0 || j === 6
        ? 0
        : j === 1 || j === 5
          ? sole
          : j === 2 || j === 4
            ? sole + (h - sole) * 0.638
            : h
    return [x + face * u, y + s, z + w * [0.963, 1, 0.873, 0, -0.873, -1, -0.963][j]]
  }
  for (let i = 0; i < cut.length - 1; i++) {
    for (let j = 0; j < 6; j++) {
      const colourHere = j === 0 || j === 5 ? outsole : i === 7 && sport ? ivory : colour
      S.quad(
        at(i, j),
        at(i + 1, j),
        at(i + 1, j + 1),
        at(i, j + 1),
        colourHere,
        j === 0 || j === 5 ? 14 : 55,
        0.096,
        0.087,
        [0.81, 0.915, 1.117, 1.138, 0.863, 0.722][j],
      )
    }
    const a = at(i, 1),
      b = at(i + 1, 1)
    S.bar(a[0], a[1] + 0.009, b[0], b[1] + 0.009, z + 0.102, 0.006, sport ? plum : ash)
  }
  for (let i of [0, 9])
    for (let j = 0; j < 3; j++) S.quad(at(i, j), at(i, j + 1), at(i, 5 - j), at(i, 6 - j), shadow)
  if (boot) {
    S.lip(x - face * 0.137, y + 0.327, z + 0.072, 0.172, 0.21, 0.146, colour, 55)
    S.lip(x - face * 0.136, y + 0.438, z + 0.084, 0.188, 0.037, 0.166, shadow)
    S.face(x - face * 0.134, y + 0.365, z + 0.079, 0.016, 0.123, gilt)
    S.face(x - face * 0.062, y + 0.465, z + 0.041, 0.03, 0.066, colour)
  }
  if (sport) {
    S.bar(x - face * 0.154, y + 0.141, x + face * 0.025, y + 0.079, z + 0.097, 0.023, ivory)
    S.bar(x - face * 0.046, y + 0.134, x + face * 0.077, y + 0.078, z + 0.099, 0.017, S.paint)
  }
  const n = boot ? 6 : 3
  for (let j = 0; j < n; j++) {
    const u = x + face * (0.069 - 0.038 * Math.min(j, 3)),
      high = y + 0.151 + j * (boot ? 0.044 : 0.023)
    S.disc(u, high, z + 0.079, 0.009, gilt, 14, 6)
    S.beam([u, high, z + 0.074], [u + face * 0.033, high + 0.015, z - 0.036], 0.011, sport ? ivory : ash)
  }
}
export function casework(S, x, y, z, w, h, d, key, hand) {
  const a = pick(hide, key),
    b = key % 3 ? 0x40342b : ink
  S.lip(x, y + 0.49 * h, z, w - 0.019, h - 0.016, d, a, 55)
  S.lip(x, y + h * 0.882, z + 0.013, w, h * 0.202, d + 0.025, a, 55)
  S.face(x, y + h * 0.777, z + 0.024, w, 0.014, b)
  for (let sign of pair) {
    const u = x + sign * w * 0.331
    S.lip(u, y + h * 0.5, z + 0.025, 0.039, h, 0.036, b, 55)
    S.lip(u, y + h * 0.717, z + 0.047, 0.064, 0.081, 0.034, gilt)
    S.face(u, y + h * 0.733, z + 0.056, 0.044, 0.033, shadow)
    S.lip(u, y + h - 0.003, z + 0.018, 0.041, 0.012, d + 0.04, b)
    for (let f of [0, 1]) {
      S.lip(x + w * 0.44 * sign, y + (f ? h - 0.031 : 0.031), z + 0.028, w * 0.119, 0.072, 0.083, b)
      S.disc(x + w * 0.453 * sign, y + (f ? h - 0.031 : 0.031), z + 0.037, 0.008, gilt, 14, 6)
    }
    S.lip(x + sign * 0.145, y + h, z - d * 0.497, 0.046, 0.07, 0.064, S.trim)
  }
  S.lip(x, y + h * 0.549, z + 0.029, w * 0.123, 0.056, 0.024, tea)
  const v = y + h + 0.027
  S.arc(x, v, z - d * 0.5, 0.166, hand ? 0.187 : 0.099, 0.028, b, 13, 0, PI)
  if (hand) {
    S.arc(x, v, z - d * 0.3, 0.159, 0.202, 0.021, a, 12, 0, PI)
    S.lip(x, y + h * 0.498, z + 0.036, w * 0.487, 0.329 * h, 0.049, a, 55)
    S.face(x, y + h * 0.621, z + 0.041, w * 0.449, 0.013, gilt)
  }
}
export function leather(S) {
  const k = S.variant
  const h = 0.131 + 0.159 * S.r()
  S.stand(0, h, 1.842, 0.582)
  if (S.card.genre === 'shoes') {
    const reverse = (S.key & 32) !== 0
    const shelves = k % 3 ? 2 : 3
    S.poles(h + 0.691 * (shelves - 1))
    for (let j = 0; j < shelves; j++) {
      const v = h + j * 0.687
      if (j) S.table(0, v, 1.823, 0.067, 0.583)
      for (let sign of pair) {
        const x = sign * 0.422,
          face = reverse ? -1 : 1
        const id = k + j + sign + 1
        if (j === 0 && (shelves === 3 || k === 1)) {
          const size = 7 + (id % 6)
          S.pack(x, v, 0.151, 0.61, 0.22, 0.313, pick(paper, id), S.card.brand, 'No. ' + size)
          S.lip(x, v + 0.241, 0.166, 0.627, 0.048, 0.346, shadow)
        } else {
          const sport = id % 3 === 0
          const high = id % 3 === 1
          const colour = pick(hide, S.key + id + 2 * j)
          if (j === 1 || sign === 1) shoe(S, x - 0.127, v, -0.128, face, colour, high, sport)
          shoe(S, x + 0.118, v, 0.103, face, colour, high, sport)
        }
      }
      S.ticket(0.028, v, 0.259, S.key + j, 47, 131)
    }
  } else if (k === 1 || k === 4 || k === 5) {
    const high = h + 0.752
    S.poles(high + 0.189)
    S.table(0, high, 1.843, 0.062, 0.551)
    for (let j of pair) {
      casework(S, 0.416 * j, h, 0.14, 0.689, 0.446, 0.314, j + S.key, false)
      casework(S, 0.429 * j, high, 0.129, 0.551, 0.367, 0.256, j + S.key + 3, true)
    }
  } else {
    const s = k === 3 ? 1 : -1
    const main = s * 0.353
    casework(S, main, h, 0.168, 0.904, 0.526, 0.413, S.key, false)
    casework(S, main - 0.043 * s, h + 0.541, 0.143, 0.681, 0.412, 0.311, S.key + 3, true)
    const x = -s * 0.537
    S.stand(x, h + 0.289, 0.667, 0.459)
    casework(S, x, h + 0.291, 0.123, 0.533, 0.468, 0.242, S.key + 4, k !== 0)
    S.lip(x, h + 0.779, -0.191, 0.037, 1.578, 0.066, S.trim)
    if (k === 0 || k === 6) S.plaque(x, h + 1.296, -0.136, 0.342, 0.649, 664 + ((S.key >>> 4) & 15))
    else {
      S.lip(x, h + 1.287, -0.156, 0.54, 0.487, 0.057, S.trim)
      S.stencil(x, h + 1.287, -0.142, 0.491, 0.457, S.card.brand, ink, 916)
    }
    S.ticket(main, h, 0.251, S.key, 110, 184)
  }
}
