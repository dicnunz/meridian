import { hash } from '../../land.js'
import { placement } from '../placements.js'
import { specimen } from '../planting.js'
import { vine, lilyTurf, perennial } from '../herbaceous.js'
import { potted, orchard, arcade, arches } from './grove.js'
import { dawn } from './design.js'
const { sin, cos, PI, round } = Math,
  tau = 2 * PI
const colours = [0.072, 0.216, 0.402, 0.549, 0.736, 0.934]
export function shrubberies(h, mast) {
  const sprays = [],
    grasses = [],
    vines = [],
    boxwood = []
  let seq = 0
  function plant(x, z, y, sw, sh, hue, grass) {
    const j = seq++
    const s = sw * (0.872 + 0.273 * hash(j, 728)),
      r = sh * (0.813 + 0.432 * hash(j, 124))
    const list = grass ? grasses : sprays
    list.push(placement(x, h + y, z, hash(j, 67) * tau, 0, hue, hash(j, 486), hash(j, 145), 0, s, r, s))
  }
  for (let [i, [x, z, r]] of orchard.entries()) {
    for (let l = 0; l < (r < 0.941 ? 1 : 2); l++) {
      let inner = l === 1
      let u = r * (inner ? 0.341 : r < 0.941 ? 0.594 : 0.691)
      const count = round((u * tau) / (inner ? 0.34 : 0.387))
      for (let j = 0; j < count; j++) {
        const a = (tau * (j + hash(i, 266) + l * 0.411)) / count
        const t = u + 0.106 * (hash(j, i, 477) - 0.5)
        const colour = colours[(i + (j % 4 === 1 ? 2 : 0) + l) % 6]
        plant(
          x + sin(a) * t,
          z + cos(a) * t,
          0.565,
          inner ? 1.109 : 0.948,
          inner ? 1.157 : 0.864,
          colour,
          inner ? j % 3 !== 0 : j % 5 === 3,
        )
      }
    }
  }
  for (let [i, [x, z]] of potted.entries()) {
    const trellis = i >= 4 && i < 10
    for (let j = 0; j < 4; j++) {
      const a = (tau * j) / 4 + hash(i, 91) * 5.441,
        r = j === 0 && !trellis ? 0.048 : 0.176
      plant(
        x + sin(a) * r,
        z + cos(a) * r,
        0.597,
        0.737,
        j === 0 ? 1.13 : 0.771,
        colours[(i + 1 + (j === 1 ? 3 : 0)) % 6],
        j === 0,
      )
    }
  }
  const [u, v] = mast
  for (let j = 0; j < 156; j++) {
    const a = (tau * j) / 156
    if (j % 6 === 0) {
      const x = u + 4.271 * sin(a),
        z = v + 4.271 * cos(a)
      boxwood.push(
        specimen(
          [x, z],
          h + 0.578,
          [7, 3, 11][(j / 6) % 3],
          1.42 + hash(j, 936) * 0.737,
          2.214 + hash(j, 611) * 1.37,
          hash(j, 421),
          0,
          a,
        ),
      )
    }
    const r = j % 2 ? 4.692 : 4.349
    plant(
      u + sin(a) * r,
      v + cos(a) * r,
      0.589,
      1.114,
      j % 2 ? 0.942 : 1.209,
      colours[(Math.floor(j / 6) + (j % 2 ? 2 : 1)) % 6],
      j % 7 < 2,
    )
  }
  function bind(x, z, y, a, w, l, breadth, light = false) {
    const n = seq++,
      u = hash(n, 642)
    const hue = light ? 0.124 : u < 0.238 ? 0.096 : u < 0.584 ? 0.407 : 0.565
    vines.push(
      placement(x, h + y, z, a, 0, hue, 0.337 + 0.656 * hash(n, 121), hash(n, 846), 0, w, l, breadth),
    )
  }
  const { x, z, length, width, height } = arcade
  for (let s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = x + (i / 3 - 0.5) * length,
        b = z + s * width * 0.5
      // Small tendrils wrap the uprights. Long flower clusters hang
      // clear of the bench backs and away from the electric lamps.
      for (let j = 0; j < 12; j++) {
        let t = (j + 0.6) / 12,
          f = t * 21
        bind(
          a + sin(f) * 0.185,
          b + cos(f) * 0.185,
          0.595 + 2.462 * t,
          f,
          0.456,
          0.492 + 0.39 * t,
          0.728,
          j % 7 === 2,
        )
      }
      for (let j = 0; j < 6; j++) {
        const c = z + (width * s * (j + 0.27)) / 12
        bind(a, c, height + 0.335, PI * 0.5, 0.857, 1.028, 1.221)
      }
    }
    for (let i = 0; i < 37; i++) {
      let u = x + (length + 0.514) * (i / 36 - 0.5)
      const b = z + s * (width * 0.5 + 0.197)
      const q = hash(i, s, 481)
      bind(
        u,
        b + 0.102 * cos(i * 1.347),
        height + 0.306,
        s < 0 ? PI : 0,
        0.826 + 0.293 * q,
        1.114 + hash(i, s, 17) * 0.417,
        1.25 + q * 0.579,
      )
      bind(
        u,
        b - 0.595 * s,
        height + 0.377,
        (i % 2 ? PI : 0) + sin(i) * 0.487,
        0.986,
        0.839 + 0.382 * q,
        1.639,
      )
      if (q > 0.357) bind(u, z + s * 0.978, height + 0.363, PI * 0.153 * cos(i), 1.112, 1.316, 1.217)
      if (i % 2 === 0 || q > 0.85)
        bind(
          u,
          b - 0.031 * s,
          height - 0.017,
          (s < 0 ? PI : 0) + 0.443 * cos(i * 2),
          0.824,
          q * 1.018 + 0.628,
          0.976,
        )
    }
  }
  const mid = (arches[0][0] + arches[1][0]) * 0.5,
    north = arches[0][1]
  for (let s of [-1, 1]) {
    for (let [x, z] of arches) {
      for (let j = 0; j < 11; j++) {
        const t = (j + 0.65) / 11,
          f = 31 * t
        // Keep the enamel direction plate exposed.
        if (x < 183 && t > 0.52 && t < 0.917) continue
        bind(
          x + 0.151 * cos(f),
          z + s * (1.633 + 0.15 * sin(f)),
          0.112 + t * 2.041,
          PI * 0.5 - f,
          0.446,
          0.457,
          0.609,
        )
      }
    }
    for (let j = 0; j <= 5; j++) {
      const a = (PI * j) / 10
      if (j === 5 && s > 0) continue
      const h = 2.138 + 1.177 * sin(a),
        z = north + 1.683 * cos(a) * s
      for (let i = 0; i < 9; i++) {
        const q = hash(j, i, s + 43)
        if (j > 2 && i > 0 && i < 8 && q < 0.389) continue
        const x = mid + (0.488 + 0.013 * j) * (i - 4)
        const f = (s < 0 ? PI : 0) + 0.641 * (q - 0.5)
        bind(
          x,
          z,
          h + 0.047 * sin(i * 3.6),
          f,
          0.866 + 0.169 * q,
          0.552 + 0.462 * sin(a) + q * 0.372,
          1.328,
        )
      }
    }
  }
  return { sprays, grasses, vines, boxwood }
}
export function wisteria(fixed, cover) {
  const { sprays, grasses, vines, boxwood } = shrubberies(dawn.top, dawn.mast)
  cover.trees.push(...boxwood)
  const low = [
    [2, 4.37, 1.71, 0, 0],
    [1, 12.44, 5.85, 6, 0],
    [0, 61, 27, 25, 12],
  ]
  fixed('flower', sprays, perennial, low, 0.17)
  fixed('liriope', grasses, lilyTurf, low, 0.17)
  fixed(
    'wisteria',
    vines,
    vine,
    [
      [2, 4.8, 2.51, 0, 0],
      [1, 11.39, 4.9, 4.37, 0],
      [0, 74, 32, 31, 13],
    ],
    0.134,
  )
}
