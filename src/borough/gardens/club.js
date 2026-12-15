// Rowing Basin. Through the centre bay you can look from the park
// gates through to the regatta. The ground falls across the club floor.
import { M, tau, arc, circle, disc, jewel } from '../../bell/iron.js'
import { patch, pathOf, pivot, pipe, turned } from '../../craft.js'
import { bm, brass, black, flame, grey, gold, rope } from './works.js'
import { boatMark } from './pennant.js'
import { board } from '../engraving.js'
import { S } from '../patina.js'
const { abs, max, hypot, sin, cos, PI } = Math
export const navy = 0x19394a,
  bone = 0xf4e9ca,
  cedar = 0xaa5d29,
  spar = 0xfbd581,
  scarlet = 0xbf3923,
  seagreen = 0x26797b,
  brindle = 0x654128,
  azure = 0x337da5,
  ox = 0x922f22,
  teak = 0xd89852
const bellMetal = 0xbc8751,
  kelp = 0x265752,
  slate = 0x4c6265,
  plaster = 0xf6deb1
const arcWidth = 4.391,
  apex = 8.327,
  eaves = 5.421
export function clubSite(s) {
  s.place('rowingClub')
  s.wall(0, 0, 27.704, 13.68, 8.344, 0, 5.308)
  for (let e of bm) {
    const a = e === 1 ? 0 : PI
    s.place('rowingPorch', 0, 0, 6.164 * e, a)
    s.place('rowingClock', 0, 7.294, 6.909 * e, a, 0, 0, 0, 0, 0, 0.686, 0.686, 0.686)
    s.wall(0, 6.211 * e, 27.12, 0.611, 8.187, 0, 3.386)
    s.wall(13.195 * e, 0, 0.414, 12.507, 6.876, 0, -0.437)
    s.wall(7.79 * e, 0, 1.673, 3.861, 3.182, 0, 2.684)
    for (let x of [-13.17, -arcWidth, arcWidth, 13.17]) {
      s.wall(x, 6.097 * e, 0.786, 0.981, 5.509, 0, -0.473)
      s.shade(x, e * 6.132, 0.78, 0.827)
      s.light(x, 3.279, 6.806 * e, 0.934)
      s.level('rowingRing', x, e * 6.151, a)
    }
    s.wall(10.711 * e, 0, 1.743, 9.869, 3.754, 0, -0.479)
    s.level('rowingRack', 10.711 * e, 0, PI * 0.5 * (e + 1))
    s.level('rowingBench', 4.927 * e, 0, a)
    s.wall(4.927 * e, 0, 1.446, 7.634, s.surface(4.927 * e, 0) + 1.347, 0, -0.478)
    s.shade(4.927 * e, 0, 2.068, 0.687)
    for (let f of bm) {
      s.shade(e * 4.924, 2.34 * f, 1.621, 0.663)
      s.shade(e * 10.713, 2.275 * f, 2.157, 0.686)
      s.level('rowingOars', 7.814 * e, 3.421 * f, a)
      s.wall(7.814 * e, 3.421 * f, 2.117, 0.717, s.surface(7.814 * e, 3.421 * f) + 3.198, 0, -0.486)
      s.shade(e * 7.791, 3.421 * f, 1.454, 0.683)
      s.light(7.751 * e, 3.5, 3.761 * f, 0.831)
      s.light(2.214 * e, 3.826, 2.841 * f, 0.872)
    }
  }
  s.canopy = {
    w: 14.086,
    d: 6.898,
    at(x, z) {
      let a = abs(x),
        b = abs(z)
      if (a > 14.086 || b > 6.898) return 0
      const main = apex - ((apex - eaves) * b) / 6.895
      const ridge = a < 7.311 && b < 1.67 ? 10.306 - b * 0.473 : 0
      return max(main, ridge, b > 1.336 && a < 4.58 ? 8.436 - a * 0.627 : 0)
    },
  }
}
function roof(b, width, depth, y, peak, tint, k, extra) {
  const dx = width * 0.5
  for (let t of bm)
    pivot(b, 0, 0, 0, t === 1 ? 0 : PI, () => {
      const h = peak - y
      const len = hypot(depth, h)
      b.quad([-dx, y, depth], [dx, y, depth], [dx, peak, 0], [-dx, peak, 0], tint, M.shingle, width, len)
      if (k) {
        b.quad(
          [-dx, y - 0.127, depth],
          [dx, y - 0.127, depth],
          [dx, peak - 0.127, 0],
          [-dx, peak - 0.127, 0],
          cedar,
          S.staves,
          width,
          len,
        )
      }
      b.box(0, y - 0.052, depth, width + 0.081, 0.237, 0.148, bone, M.wood)
      if (!k) return
      b.box(0, y - 0.171, depth - 0.048, width + 0.111, 0.092, 0.139, navy, M.wood)
      b.box(0, y - 0.144, depth + 0.107, width + 0.126, 0.078, 0.086, brass, M.brass)
      for (let e of bm) {
        b.beam([dx * e, y, depth], [dx * e, peak, 0], 0.163, bone, M.wood)
        b.beam([dx * e, y - 0.172, depth], [dx * e, peak - 0.172, 0], 0.118, navy, M.wood)
      }
      const n = extra ? 13 : 24
      if (k === 2)
        for (let i = 0; i < n; i++) {
          const x = width * ((i + 0.5) / n - 0.5)
          b.beam(
            [x, y - 0.187, depth - 0.07],
            [x, peak - 0.17, 0.03],
            extra ? 0.147 : 0.178,
            brindle,
            M.wood,
          )
          b.beam([x, y - 0.097, depth + 0.11], [x, y - 0.34, depth - 0.94], 0.104, navy, M.wood)
          b.beam([x, y + 0.03, depth], [x, peak + 0.03, 0.0], 0.041, slate, M.iron)
        }
    })
  b.box(0, peak, 0, width + 0.336, 0.174, 0.21, navy, M.wood)
}
function endWall(b, k) {
  // Raised porthole, vent and four deep windows on each elevation.
  b.box(0, 1.611, 0, 12.423, 4.167, 0.297, ox, S.clap)
  b.box(0, 4.571, 0, 12.568, 1.834, 0.297, ox, S.clap)
  b.quad(
    [-6.21, 5.27, 0.162],
    [6.21, 5.27, 0.162],
    [0.01, 8.184, 0.162],
    [-0.01, 8.184, 0.162],
    ox,
    S.clap,
    12.42,
    3.21,
  )
  b.box(0, 1.031, 0.0, 12.493, 0.229, 0.454, bone, M.wood)
  b.box(0, 5.109, 0, 12.786, 0.222, 0.452, bone, M.wood)
  b.box(0, 0.042, 0, 12.521, 0.907, 0.418, slate, S.stack)
  b.box(0, 0.566, 0.0, 12.63, 0.176, 0.544, navy, M.wood)
  const n = k === 2 ? 31 : k ? 19 : 9
  disc(b, 0, 6.467, 0.223, 0.781, navy, M.wood, n)
  if (!k) return
  circle(b, 0, 6.467, 0.249, 0.834, 0.172, 0.352, bone, M.wood, n)
  circle(b, 0, 6.467, 0.363, 0.711, 0.064, 0.11, gold, M.brass, n)
  for (let t = -4; t <= 4; t++) {
    b.box(0, 6.467 + t * 0.129, 0.301, 1.324 * Math.sqrt(1 - (t * 0.183) ** 2), 0.069, 0.128, slate, M.iron)
  }
  for (let e of bm) {
    b.box(0, 3.547, 0.164 * e, 12.47, 0.305, 0.219, ox, S.clap)
    b.box(0, 4.315, 0.165 * e, 12.482, 1.573, 0.079, ox, S.clap)
    for (let j of [-2, -1, 0, 1, 2]) {
      const x = j * 2.484
      b.box(x, 2.907, 0.216 * e, 2.087, 3.224, 0.062, bone, M.wood)
      b.box(x, 2.911, 0.269 * e, 1.887, 3.031, 0.084, navy, M.wood)
      b.box(x, 2.903, 0.317 * e, 1.746, 2.848, 0.041, 0x678588, S.lattice)
      b.box(x, 2.919, 0.36 * e, 0.081, 2.873, 0.073, bone, M.wood)
      b.box(x, 3.632, 0.36 * e, 1.789, 0.091, 0.073, bone, M.wood)
      b.box(x, 1.248, 0.282 * e, 2.226, 0.187, 0.449, bone, M.wood)
      if (k === 2) {
        b.box(x, 4.578, 0.261 * e, 2.336, 0.171, 0.336, bone, M.wood)
        for (let z of bm) {
          b.box(x + z * 0.427, 2.907, e * 0.347, 0.047, 2.843, 0.043, plaster, M.wood)
          b.box(x + z * 0.976, 2.913, e * 0.286, 0.039, 3.149, 0.093, cedar, M.wood)
        }
        for (let t = -2; t <= 2; t++)
          b.box(x, 2.916 + 0.499 * t, e * 0.34, 1.789, 0.047, 0.033, plaster, M.wood)
      }
    }
  }
}
function gabledWindows(b, k) {
  b.box(0, 8.798, 0, 14.291, 1.247, 3.026, navy, M.wood)
  for (let e of bm) {
    b.box(0, 8.729, 1.551 * e, 14.208, 1.236, 0.099, 0x718886, S.lattice)
    b.box(0, 8.136, 1.595 * e, 14.306, 0.181, 0.206, plaster, M.wood)
    b.box(0, 9.298, 1.584 * e, 14.444, 0.167, 0.217, bone, M.wood)
    if (k)
      for (let i = -8; i <= 8; i++) b.box(0.881 * i, 8.731, 1.646 * e, 0.086, 1.133, 0.091, bone, M.wood)
    b.box(e * 7.142, 8.861, 0, 0.174, 1.536, 3.176, ox, S.clap)
    pivot(b, e * 7.144, 9.373, 0, PI * 0.5 * e, () => {
      b.quad(
        [-1.584, 0.0, 0.101],
        [1.584, 0.0, 0.101],
        [0.01, 0.832, 0.101],
        [-0.01, 0.832, 0.101],
        ox,
        M.wood,
      )
    })
  }
  roof(b, 14.623, 1.671, 9.516, 10.306, kelp, k, true)
}
function vane(b, k) {
  b.tube(0, 10.276, 0, 0.078, 3.874, navy, M.iron, k ? 16 : 6)
  b.tube(0, 10.312, 0, 0.208, 0.427, brass, M.brass, k ? 16 : 6)
  jewel(b, 0, 14.176, 0, 0.166, 0.212, gold, M.brass, k ? 12 : 5, 4)
  const n = k === 2 ? 27 : k ? 11 : 4,
    m = k === 2 ? 10 : k ? 4 : 1
  patch(
    b,
    n,
    m,
    (u, v) => {
      const x = 0.037 + u * 3.828,
        y = 12.837 + (v - 0.5) * (1 - 0.963 * u) * 1.816
      return [[x, y, 0], [0, 0, 1], u, v]
    },
    (i, j) => (i < n * 0.18 ? navy : i < n * 0.31 || (i > n * 0.683 && i < n * 0.774) ? bone : scarlet),
    S.burgee,
  )
  if (k) {
    for (let e of bm) {
      b.beam([e * 0.123, 10.247, 0.087], [e * 0.029, 12.691, 0], 0.045, brass, M.brass)
      b.beam([e * 3.971, 10.347, 0], [0, 11.363, 0], 0.021, black, M.iron)
    }
    jewel(b, 0, 11.448, 0, 0.124, 0.211, brass, M.brass, 12, 4)
  }
}
function trusses(b, k, x) {
  b.box(x, 5.248, 0, 0.221, 0.214, 12.887, navy, M.wood)
  b.box(x, 6.607, 0, 0.185, 2.834, 0.183, bone, M.wood)
  for (let t of bm) {
    b.beam([x, 5.258, 6.23 * t], [x, 8.018, 0], 0.212, bone, M.wood)
    b.beam([x, 5.256, 0], [x, 6.691, 3.02 * t], 0.147, navy, M.wood)
    b.beam([x, 5.256, 3.04 * t], [x, 6.671, 3.04 * t], 0.147, navy, M.wood)
    b.beam([x, 5.19, 6.12 * t], [x, 3.678, 6.12 * t], 0.233, navy, M.wood)
    b.beam([x, 4.109, 6.12 * t], [x, 5.24, 4.516 * t], 0.164, bone, M.wood)
    if (k === 2) {
      for (let y of [5.242, 6.618]) {
        b.box(x, y, 3 * t, 0.251, 0.289, 0.321, grey, M.iron)
        for (let e of bm) jewel(b, x + e * 0.136, y, 3 * t, 0.042, 0.042, gold, M.brass, 6, 3)
      }
      b.beam([x, 6.55, 0], [x, 5.289, 3.04 * t], 0.051, grey, M.iron)
    }
  }
}
function club(b, k) {
  for (let e of bm) {
    pivot(b, 13.196 * e, 0, 0, e * PI * 0.5, () => endWall(b, k))
    const x = e * 7.791
    b.beam([x, 2.802, -1.882], [x, 2.802, 1.882], 0.163, navy, M.wood)
    b.beam([x + 0.732, 3.124, -1.882], [x - 0.732, 3.124, 1.882], 0.113, spar, M.wood)
  }
  roof(b, 28.136, 6.894, eaves, apex, kelp, k, false)
  gabledWindows(b, k)
  vane(b, k)
  if (!k) return
  for (let i = -3; i <= 3; i++) trusses(b, k, arcWidth * i)
  for (let e of bm)
    for (let f of bm)
      for (let a of [2.214, 7.863]) {
        const x = a * e,
          z = 2.864 * f
        b.tube(x, 4.296, z, 0.031, 2.685, black, M.iron, 5)
        turned(
          b,
          x,
          3.974,
          z,
          [
            [0.408, 0.461],
            [0.41, 0.571],
            [0.123, 0.754],
            [0.082, 0.911],
          ],
          navy,
          M.iron,
          k === 2 ? 19 : 9,
        )
        jewel(b, x, 4.262, z, 0.263, 0.296, flame, M.bulb, k === 2 ? 13 : 7, k === 2 ? 6 : 3)
        if (k === 2) {
          b.tube(x, 3.992, z, 0.237, 0.068, brass, M.brass, 15)
          for (let i = 0; i < 8; i++) {
            const t = (tau * i) / 8
            b.tube(x + 0.252 * cos(t), 4.014, z + 0.252 * sin(t), 0.012, 0.464, grey, M.iron, 4)
          }
        }
      }
}

function arch(b, k, side) {
  const n = k === 2 ? 26 : k ? 14 : 7
  const width = 4.105,
    height = side ? 1.638 : 1.322
  const y = 3.357,
    r = PI * 0.5
  const edge = (u, h, z) => [sin(u) * width, y + cos(u) * height + h, z]
  arc(b, 0, y, 0.0, width, height, 0.341, 0.428, -r, r, navy, M.wood, n)
  // Fill the spandrel right up to the eave. The centre arch is lower
  // to allow room for the club sign and its pair of glazed lanterns.
  const h = side ? 5.257 : 5.223
  patch(
    b,
    n,
    1,
    (u, v) => {
      let p = edge((u - 0.5) * PI, 0.0, 0.072)
      p[1] += v * (h - p[1])
      return [p, [0, 0, 1], 4.105 + p[0], p[1]]
    },
    ox,
    S.clap,
  )
  if (!k) return
  for (let e of bm)
    arc(b, 0, y, e * 0.222, width - 0.014, height - 0.014, 0.112, 0.094, -r, r, bone, M.wood, n)
  b.box(0, 5.17, 0.074, 8.658, 0.258, 0.324, navy, M.wood)
  b.box(0, 5.092, 0.246, 8.616, 0.077, 0.118, spar, M.wood)
  for (let e of bm) {
    b.box(e * 3.483, 4.868, 0.247, 0.127, 0.572, 0.123, bone, M.wood)
    b.box(e * 3.833, 4.653, 0.256, 0.137, 0.877, 0.144, bone, M.wood)
    b.box(e * 4.061, 4.288, 0.089, 0.148, 1.524, 0.308, bone, M.wood)
    b.beam([e * 4.031, 4.09, 0.293], [e * 3.568, 5.083, 0.293], 0.094, navy, M.wood)
    if (k === 2) jewel(b, e * 3.95, 4.963, 0.336, 0.083, 0.083, brass, M.brass, 9, 4)
  }
  if (k === 2) {
    arc(b, 0, y, 0.196, width - 0.131, height - 0.159, 0.047, 0.038, -r, r, brass, M.brass, n)
    for (let j = 0; j < 17; j++) {
      const a = (j / 16 - 0.5) * PI
      jewel(b, ...edge(a, 0.112, 0.242), 0.038, 0.038, brass, M.brass, 6, 3)
    }
  }
  if (!side) return
  const line = (t) => [(t - 0.5) * 8.257, 3.62 - 2.428 * t * (1 - t), 0.142]
  pipe(b, pathOf(k === 2 ? 21 : 11, line), 0.013, rope, M.wood, 4)
  for (let j = 0; j < 15; j++) {
    const w = (j + 0.5) / 15,
      p = line(w),
      c = [bone, azure, scarlet, spar, seagreen][j % 5]
    const f = k === 2 ? 4 : 1
    patch(
      b,
      f,
      f,
      (u, v) => {
        const x = w + 0.05 * (u - 0.5) * (0.061 + 0.939 * v),
          q = line(x)
        return [[q[0], q[1] - 0.537 * (1 - v), 0.139], null, u, v]
      },
      (i, m) => (j % 3 === 1 && k === 2 && m === 2 ? bone : c),
      S.bunting,
    )
  }
}
function porch(b, k) {
  for (let j of [-1, 0, 1]) pivot(b, j * arcWidth * 2, 0, 0, 0, () => arch(b, k, j))
  for (let i of [-3, -1, 1, 3]) {
    const x = i * arcWidth
    b.box(x, 2.341, -0.062, 0.53, 5.743, 0.563, navy, M.wood)
    b.box(x, 0.432, -0.062, 0.721, 1.782, 0.732, ox, S.stack)
    b.box(x, 1.306, -0.062, 0.78, 0.132, 0.781, bone, M.wood)
    b.box(x, 3.316, -0.062, 0.857, 0.332, 0.796, bone, M.wood)
    b.box(x, 4.327, -0.062, 0.637, 1.621, 0.821, bone, M.wood)
    if (!k) continue
    b.box(x, 0.083, -0.062, 0.814, 0.732, 0.786, slate, S.marble)
    b.box(x, 3.109, -0.062, 0.729, 0.117, 0.722, scarlet, M.wood)
    b.box(x, 3.541, -0.062, 0.936, 0.089, 0.914, navy, M.wood)
    b.box(x, 4.314, 0.308, 0.448, 1.421, 0.168, navy, M.wood)
    b.box(x, 4.314, 0.398, 0.217, 1.132, 0.094, ox, M.wood)
    for (let f of bm) {
      b.box(x + 0.202 * f, 2.218, 0.216, 0.047, 1.691, 0.049, teak, M.wood)
      if (k === 2) {
        for (let z of bm) b.box(x + 0.263 * f, 2.163, z * 0.177, 0.064, 1.617, 0.069, navy, M.wood)
        jewel(b, x, 4.321 + 0.47 * f, 0.468, 0.053, 0.053, gold, M.brass, 8, 4)
      }
    }
    b.box(x, 3.574, 0.478, 0.127, 0.106, 0.829, black, M.iron)
    b.tube(x, 3.393, 0.849, 0.103, 0.278, brass, M.brass, 8)
    b.tube(x, 3.333, 0.849, 0.24, 0.085, navy, M.iron, 13)
    jewel(b, x, 3.12, 0.849, 0.178, 0.239, flame, M.bulb, k === 2 ? 16 : 8, k === 2 ? 7 : 4)
    if (k === 2) {
      b.tube(x, 2.913, 0.849, 0.179, 0.061, navy, M.iron, 13)
      for (let f of bm) b.tube(x + f * 0.184, 2.941, 0.849, 0.022, 0.421, black, M.iron, 5)
    }
  }
  // The projecting pediment above the shelter, with a timepiece
  // facing the race and a second timepiece looking into the park.
  b.quad(
    [-4.418, 5.242, 0.561],
    [4.418, 5.242, 0.561],
    [0.01, 8.38, 0.561],
    [-0.01, 8.38, 0.561],
    ox,
    S.staves,
    8.836,
    3.138,
  )
  b.box(0, 5.192, 0.212, 9.346, 0.313, 0.79, navy, M.wood)
  for (let e of bm) {
    b.quad(
      [4.58 * e, 5.478, 0.751],
      [0, 8.414, 0.751],
      [0, 8.414, -4.848],
      [4.58 * e, 5.478, -4.848],
      kelp,
      M.shingle,
      5.413,
      5.59,
    )
    b.beam([4.741 * e, 5.204, 0.742], [0, 8.449, 0.742], 0.231, bone, M.wood)
    if (k) {
      b.beam([4.134 * e, 5.211, 0.698], [0, 8.152, 0.698], 0.117, navy, M.wood)
      b.beam([4.55 * e, 5.224, 0.853], [0, 8.369, 0.853], 0.074, brass, M.brass)
      b.box(e * 3.636, 5.557, 0.576, 0.143, 0.623, 0.207, bone, M.wood)
      b.box(e * 1.942, 6.531, 0.581, 0.129, 0.813, 0.176, bone, M.wood)
      b.box(e * 1.671, 6.724, 0.57, 0.061, 0.818, 0.121, bone, M.wood)
    }
  }
  b.box(0, 5.744, 0.739, 5.557, 1.366, 0.269, bone, M.wood)
  boatMark(b, 0, 0, 5.744, 0.886, 5.439, 1.271)
  b.box(0, 7.294, 0.622, 1.247, 1.304, 0.142, navy, M.wood)
  board(b, 25, 0, 7.294, 0.706, 1.156, 1.156, true)
  circle(b, 0, 7.294, 0.722, 0.572, 0.084, 0.108, bellMetal, M.copper, k === 2 ? 42 : k ? 24 : 11)
  if (k) {
    circle(b, 0, 7.294, 0.741, 0.628, 0.042, 0.104, bone, M.wood, k === 2 ? 42 : 23)
    b.tube(0, 8.49, 0.736, 0.047, 0.472, brass, M.brass, 8)
    jewel(b, 0, 8.906, 0.737, 0.123, 0.194, gold, M.brass, 12, 6)
    b.box(0, 5.081, 0.684, 5.971, 0.094, 0.571, navy, M.wood)
    b.box(0, 6.449, 0.653, 5.876, 0.089, 0.453, navy, M.wood)
    b.box(0, 6.539, 0.629, 5.737, 0.091, 0.526, plaster, M.wood)
  }
  if (k === 2)
    for (let e of bm) {
      for (let f of bm) {
        jewel(b, e * 2.66, 5.75 + f * 0.581, 0.902, 0.036, 0.036, brass, M.brass, 6, 4)
        b.beam([e * 3.347, 5.169, 0.511], [e * 2.392, 6.532, 0.511], 0.043, brass, M.brass)
      }
    }
}
// Rope droops between four web straps. No black texture cutout or
// opaque backing behind the centre.
export function ring(b, k) {
  const n = k === 2 ? 40 : k ? 24 : 12,
    m = k === 2 ? 10 : k ? 7 : 4
  b.box(0, 2.207, 0.336, 0.133, 0.119, 0.392, black, M.iron)
  patch(
    b,
    n,
    m,
    (u, v) => {
      const a = tau * u,
        h = tau * v
      const r = 0.372 + 0.108 * cos(h)
      return [
        [r * sin(a), 1.917 + r * cos(a), 0.438 + 0.108 * sin(h)],
        [sin(a) * cos(h), cos(a) * cos(h), sin(h)],
        u,
        v,
      ]
    },
    (i) => (i % (n / 4) < n * 0.061 ? bone : 0xe75126),
    M.paint,
  )
  if (!k) return
  const line = pathOf(n, (t) => {
    const a = t * tau + 0.138,
      f = 0.5 - 0.5 * cos(4 * a - 0.646)
    const r = 0.491 + 0.071 * f
    return [sin(a) * r, 1.917 + cos(a) * r - 0.076 * f, 0.467]
  })
  pipe(b, line, 0.019, rope, M.wood, k === 2 ? 7 : 4)
  if (k === 2)
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5 + 0.168
      pipe(
        b,
        pathOf(12, (v) => [
          sin(a) * (0.409 + 0.096 * cos(v * tau)),
          1.917 + cos(a) * (0.409 + 0.096 * cos(v * tau)),
          0.454 + 0.121 * sin(v * tau),
        ]),
        0.019,
        0xece5ba,
        M.lime,
        5,
      )
    }
}
export const clubShapes = { rowingClub: club, rowingPorch: porch, rowingRing: ring }
export function installClub(draw, hands) {
  for (let [key, shape] of Object.entries(clubShapes)) {
    const big = shape !== ring
    draw(key, shape, [
      [2, big ? 33 : 6.619, big ? 11 : 3.078, 0, 0],
      [1, big ? 121 : 26.168, big ? 49 : 11.362, big ? 46 : 9.584, big ? 19 : 3.677],
      [0, big ? 816 : 115, big ? 417 : 39, big ? 239 : 24, big ? 93 : 12],
    ])
  }
  draw('rowingClock', hands, [
    [1, 25, 9, 0, 0],
    [0, 110, 53, 0, 0],
  ])
}
