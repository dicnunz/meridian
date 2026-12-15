import { rng } from '../../land.js'
import { M, jewel, tau } from '../../bell/iron.js'
import { turned, pipe } from '../../craft.js'
import { bm, chrome, ink, brass, walnut, pine, iron, black, verdigris, clinker } from './works.js'
const { cos, sin, floor } = Math
const slate = 0x30484b,
  ochre = 0xae7947,
  wood = 0x976138,
  soil = 0x442f20,
  leaf = 0x335e2b
function boxBed(sand) {
  return (b, k) => {
    const w = 2.211,
      d = 4.696
    b.box(0, 0.231, 0, w - 0.022, 0.462, d - 0.044, sand ? 0xd6b782 : clinker, sand ? M.block : M.brick)
    b.box(0, 0.401, 0, w + 0.024, 0.061, d - 0.004, sand ? 0x92613f : 0x745541, M.lime)
    b.box(0, 0.453, 0, w - 0.166, 0.037, d - 0.179, sand ? 0xc99c69 : soil, M.dirt)
    for (let e of bm) {
      b.box(1.039 * e, 0.464, 0, 0.143, 0.08, d, 0xddc59b, M.lime)
      b.box(0, 0.464, e * 2.281, 1.947, 0.08, 0.133, 0xddc59b, M.lime)
      if (k)
        for (let i = -5; i <= 5; i++)
          b.box(e * 1.041, 0.472, i * 0.411, 0.144, 0.067, 0.012, 0x988264, M.concrete)
    }
  }
}
function tanks(b, k) {
  b.box(0, 0.122, 0, 2.207, 0.244, 4.691, 0x275151, M.tile)
  for (let e of bm) {
    b.box(1.058 * e, 0.416, 0, 0.09, 0.363, 4.691, 0x275151, M.tile)
    b.box(0, 0.416, 2.295 * e, 2.028, 0.363, 0.092, 0x275151, M.tile)
  }
  for (let e of bm) {
    b.box(1.046 * e, 0.595, 0, 0.13, 0.091, 4.722, 0xcdb68c, M.lime)
    b.box(0, 0.595, e * 2.293, 1.977, 0.091, 0.132, 0xcdb68c, M.lime)
    b.box(e * 1.092, 0.126, 0, 0.063, 0.184, 4.711, 0x946a44, M.lime)
    if (k) {
      b.box(e * 1.103, 0.506, 0, 0.015, 0.038, 4.675, brass, M.brass)
      for (let i = -4; i <= 4; i++) b.box(e * 1.049, 0.598, 0.492 * i, 0.13, 0.092, 0.009, 0x8b7359, M.lime)
    }
  }
  if (k) {
    pipe(
      b,
      [
        [0.942, 0.553, 1.891],
        [0.942, 0.792, 1.891],
        [0.911, 0.868, 1.891],
        [0.791, 0.931, 1.891],
        [0.563, 0.937, 1.891],
        [0.51, 0.882, 1.891],
        [0.511, 0.822, 1.891],
      ],
      0.032,
      brass,
      M.copper,
      k === 2 ? 12 : 8,
    )
    b.tube(0.51, 0.797, 1.891, 0.042, 0.039, verdigris, M.copper, 9)
    b.tube(0.934, 0.679, 1.891, 0.044, 0.043, verdigris, M.copper, 8)
  }
}
function trestles(b, k) {
  b.box(0, 0.692, 0, 2.204, 0.163, 4.681, iron, M.iron)
  if (!k) b.box(0, 0.812, 0, 2.201, 0.102, 4.682, wood, M.wood)
  else
    for (let i = 0; i < 15; i++)
      b.box((i - 7) * 0.147, 0.817, 0, 0.14, 0.094, 4.706, i % 3 === 1 ? pine : wood, M.wood)
  for (let e of bm) {
    for (let z of [-2.196, 0, 2.196]) {
      b.box(1.013 * e, 0.318, z, 0.081, 0.732, 0.078, ink, M.iron)
      b.box(1.013 * e, 0.068, z, 0.119, 0.129, 0.115, black, M.iron)
      if (k) b.beam([1.013 * e, 0.237, z], [0.54 * e, 0.651, z], 0.048, ink, M.iron)
    }
    if (k) {
      b.box(1.094 * e, 0.759, 0, 0.066, 0.148, 4.715, walnut, M.wood)
      b.box(1.123 * e, 0.803, 0, 0.022, 0.017, 4.72, brass, M.brass)
      b.box(0.986 * e, 0.272, 0, 0.071, 0.086, 4.636, ink, M.iron)
    }
  }
}
function pot(b, k, glazed = false) {
  const body = glazed ? 0x365249 : 0x9d4927,
    lip = glazed ? 0x907643 : 0xc26a3f
  const m = glazed ? M.ceramic : M.block
  const hi = k === 2
  if (k) {
    turned(
      b,
      0,
      0,
      0,
      [
        [0.119, 0.002],
        [0.124, 0.003],
        [0.129, 0.027],
        [0.132, 0.067],
        [0.168, 0.238],
        [0.184, 0.239],
        [0.189, 0.247],
        [0.191, 0.291],
        [0.189, 0.308],
        [0.181, 0.312],
        [0.166, 0.312],
        [0.161, 0.307],
        [0.161, 0.269],
      ],
      body,
      m,
      hi ? 26 : 14,
    )
    b.tube(0, 0.239, 0, 0.193, 0.013, lip, m, hi ? 26 : 14)
    b.tube(0, 0.29, 0, 0.194, 0.017, lip, m, hi ? 26 : 14)
    if (hi) for (let y of [0.07, 0.088, 0.146, 0.182]) b.tube(0, y, 0, 0.125 + y * 0.204, 0.007, lip, m, 24)
  } else b.tube(0, 0.0, 0, 0.126, 0.307, body, m, 8, 0.19)
  b.tube(0, 0.275, 0, 0.166, 0.018, soil, M.dirt, k ? 17 : 7)
  if (k === 2) {
    const rnd = rng(9324)
    for (let j = 0; j < 13; j++) {
      const a = tau * rnd(),
        r = 0.128 * rnd(),
        h = rnd()
      jewel(
        b,
        r * sin(a),
        0.293,
        r * cos(a),
        0.013 + h * 0.013,
        0.008 + h * 0.007,
        j % 3 ? 0x70432c : 0x955c38,
        M.wood,
        6,
        3,
      )
    }
  }
}
function hangingPot(b, k) {
  pot(b, k, true)
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3,
      x = 0.191 * cos(a),
      z = 0.191 * sin(a)
    b.beam([x, 0.177, z], [0, 0.887, 0], 0.008, black, M.iron)
    if (k) b.box(x, 0.258, z, 0.028, 0.037, 0.02, brass, M.brass)
  }
  b.tube(0, 0.861, 0, 0.011, 0.146, brass, M.brass, 6)
  b.tube(0, 0.992, 0, 0.009, 0.116, ink, M.iron, 6)
  b.box(0, 1.074, 0, 0.754, 0.043, 0.062, ink, M.iron)
  b.tube(0, 1.05, 0, 0.026, 0.073, chrome, M.steel, 8)
}
function riser(b, k) {
  b.box(0, 0.106, 0, 0.668, 0.054, 4.56, walnut, M.wood)
  for (let z of [0, -2.052, 2.052]) b.box(0, 0.041, z, 0.611, 0.093, 0.066, ink, M.iron)
}
function grit(b, k) {
  const r = rng(34371)
  const stone = [0x926953, 0x9d7756, 0x554837, 0xc8ad8f, 0x978571, 0x8c6e41]
  for (let i = 0; i < [13, 43, 117][k]; i++) {
    const a = r() * tau,
      rad = i < 13 ? 0.063 + r() * 0.123 : 0.013 + 0.046 * r(),
      c = stone[floor(r() * 6)]
    let x = (r() - 0.5) * (1.91 - rad * 2),
      z = (r() - 0.5) * (4.337 - rad * 2)
    jewel(
      b,
      x,
      0,
      z,
      rad,
      rad * (0.337 + 0.581 * r()),
      c,
      M.lime,
      k === 2 && i < 13 ? 10 : 6,
      k === 2 && i < 13 ? 5 : 3,
    )
  }
}
function basketRod(b, k) {
  b.box(0, 4.041, 0, 0.073, 0.066, 31.184, ink, M.iron)
  for (let j = -6; j <= 6; j++) b.tube(0, 4.027, j * 2.6, 0.026, 0.249, metallic, M.iron, 7)
}
const metallic = 0x39584b
export const beds = {
  basketRod,
  clayPot: pot,
  orchidBowl: (b, k) => pot(b, k, true),
  scree: grit,
  hangingPot,
  orchidRack: riser,
  waterTank: tanks,
  pottingTable: trestles,
  sandBed: boxBed(true),
  soilBank: boxBed(false),
}
export function planterDraw(draw) {
  for (let [key, build] of Object.entries(beds))
    draw(key, build, [
      [2, 6.117, 3.34, 0, 0],
      [1, 22, 9, 8, 0],
      [0, 124, 56, 42, 18],
    ])
}
