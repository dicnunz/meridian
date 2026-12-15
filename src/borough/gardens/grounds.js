// North Common. The two surfaces follow the surveyed park. Each
// goal mouth has a small level apron so the crossbar is horizontal.
import { M, tau, jewel } from '../../bell/iron.js'
import { turned, pivot, pipe } from '../../craft.js'
import { bm, ink, chrome, black, iron, grey, brass, flame } from './works.js'
import { bill } from './bill.js'
const { sin, cos, PI, hypot, max, min, floor, abs } = Math
export const endLine = 46,
  halfPitch = 23.47,
  goal = 3.66,
  crossbar = 2.44,
  postSize = 0.058,
  penalty = 11
export const east = 71.532,
  north = 44.315,
  laneCount = 6,
  laneWidth = 1.107,
  trackWidth = laneCount * laneWidth
const chalk = 0xeeeade,
  oxideRed = 0xa83226,
  blue = 0x235777,
  cream = 0xedd9af,
  vermilion = 0xe0441b,
  marine = 0x164550
const smooth = (t) => {
  const v = max(0, min(1, t))
  return v * v * (3 - 2 * v)
}
export const rearNet = (y) =>
  1.976 - 0.551 * max(0, min(1, y / crossbar)) + 0.048 * sin((PI * y) / crossbar)
export function lanePoint(theta, offset = 0) {
  const x = cos(theta),
    z = sin(theta)
  const nx = north * x,
    nz = east * z,
    L = hypot(nx, nz)
  return [x * east + (offset * nx) / L, z * north + (offset * nz) / L]
}
export function runningLanes() {
  const points = 512
  const tracks = []
  for (let i = 0; i < laneCount; i++) {
    const offset = (i - (laneCount - 1) * 0.5) * laneWidth
    let arc = [0],
      prev = lanePoint(0, offset),
      length = 0
    for (let j = 1; j <= points; j++) {
      const p = lanePoint((tau * j) / points, offset)
      length += hypot(p[0] - prev[0], p[1] - prev[1])
      arc.push(length)
      prev = p
    }
    // Keep horizontal speed constant around the tighter ends.
    const angle = (dist) => {
      let u = dist - length * floor(dist / length),
        a = 0,
        b = points
      while (b - a > 1) {
        const c = (a + b) >> 1
        if (arc[c] <= u) a = c
        else b = c
      }
      return ((a + (u - arc[a]) / (arc[b] - arc[a])) * tau) / points
    }
    tracks.push({ i, offset, length, angle, at: (dist) => lanePoint(angle(dist), offset) })
  }
  return tracks
}
export function footballGround(plan, s) {
  const pad = bm.map((e) => s.surface(e * endLine, 0) + 0.213)
  // Cache the unmodified grade before adding this pitch to the
  // walker height function. The surface query itself uses that list.
  const W = 217,
    H = 117,
    heights = new Float32Array(W * H)
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) heights[i + j * W] = s.surface(i * 0.5 - 54, j * 0.5 - 29)
  const grade = (x, z) => {
    if (abs(x) > 53.999 || abs(z) > 28.999) return s.surface(x, z)
    let u = (x + 54) * 2,
      v = (z + 29) * 2,
      i = floor(u),
      j = floor(v),
      k = i + W * j
    u -= i
    v -= j
    return (
      (heights[k] * (1 - u) + heights[k + 1] * u) * (1 - v) +
      (heights[k + W] * (1 - u) + heights[k + W + 1] * u) * v
    )
  }
  const y = (x, z) => {
    const land = grade(x, z)
    if (abs(x) > 52.877 || abs(z) > 28.12) return land + 0.025
    const sloping = land + 0.077
    const blend =
      smooth((abs(x) - 36.81) / 6.992) *
      smooth((52.871 - abs(x)) / 4.02) *
      smooth((10.413 - abs(z)) / 6.314)
    const level = pad[x < 0 ? 0 : 1]
    return sloping + (max(level, land + 0.054) - sloping) * blend
  }
  const setup = { s, y, grade, pad, lanes: runningLanes() }
  s.ground = (x, z) => (abs(x) <= 52.87 && abs(z) <= 28.12 ? y(x, z) : null)
  s.place('pitch')
  s.place('athletics', 0, 0, 0, 0, 0, 0, 0, 0, 1)
  plan.pitch = setup
  function base(key, x, z, w, h, depth, angle = 0) {
    const base = y(x, z)
    s.place(key, x, base, z, angle)
    s.wall(x, z, w, depth, base + h, angle, base - 0.361)
    s.shade(x, z, 1.732, 0.414)
  }
  for (let e of bm) {
    const Y = pad[e > 0 ? 1 : 0],
      a = e * PI * 0.5
    s.place('crossbar', endLine * e, Y, 0, a)
    s.place('goalNet', endLine * e, Y, 0, a, 0, 0, 0, 0, e)
    s.wall((endLine + 1.989) * e, 0, 0.101, 7.58, Y + 2.41, 0, Y - 0.19)
    for (let b of bm) {
      const z = b * (goal + postSize)
      s.post(endLine * e, z, 0.078, Y + crossbar + 0.122, Y - 0.212)
      s.wall((endLine + 0.978) * e, z, 2.018, 0.119, Y + crossbar + 0.051, 0, Y - 0.107)
      s.shade(endLine * e, z, 0.435, 0.45)
      s.light(e * (endLine - 2), 2.213, b * 5.151, 0.799)
      const h = y(endLine * e, halfPitch * b)
      s.place('pennon', endLine * e, h, halfPitch * b, a + 0.61 * b)
      s.post(endLine * e, halfPitch * b, 0.055, h + 1.653, h - 0.221)
      const x = 37.314 * e,
        v = 27.398 * b
      s.level('towerFlood', x, v, Math.atan2(-x, -v))
      s.post(x, v, 0.289, s.surface(x, v) + 12.783, s.surface(x, v) - 0.32)
      for (let k of [-1, 0, 1]) s.light(e * (36.331 + 9.21 * k), 6.41, b * 15.113, 0.937)
    }
    base(e === 1 ? 'coachRed' : 'coachBlue', e * 11.63, 26.418, 8.661, 2.572, 2.169, PI)
    base('fixtures', e * 12.608, -26.216, 2.267, 2.312, 0.291)
    s.light(e * 11.62, 2.428, 25.49, 1.08)
    s.light(e * 12.53, 2.03, -25.327, 0.96)
    for (let i = -3; i <= 3; i++) {
      const z = -26.524,
        x = e * 25.31 + i * 0.836
      s.level('cone', x, z)
    }
    for (let b of bm) {
      const x = e * 4.581,
        z = b * 25.225
      base('benchbag', x, z, 1.393, 0.627, 0.671, 0.017 * e)
    }
  }
  for (let e of bm) {
    for (let i = 0; i < 16; i++) {
      const t = (tau * (i + 0.35)) / 16,
        [x, z] = lanePoint(t, e * (trackWidth * 0.5 + 0.042))
      s.shade(x, z, 0.61, 0.171)
    }
  }
  for (let e of bm) {
    const x = -5.781,
      z = north + e * (trackWidth * 0.5 + 0.541)
    const h = s.surface(x, z)
    s.level('finishPost', x, z, 0)
    s.post(x, z, 0.197, h + 2.322, h - 0.328)
    s.light(x, 1.882, z, 0.765)
  }
  s.canopies = bm.map((e) => ({
    u: e * 11.63,
    v: 26.418,
    h: y(e * 11.63, 26.418),
    w: 4.397,
    d: 1.214,
    at: (a, b) => (abs(a) < 4.39 && abs(b + 0.041) < 1.154 ? 2.507 : 0),
  }))
}
// Use the sampled grid for the real playing surface. The same
// ground function supplies the collision and run heights.
export function pitchMesh(b, k, site) {
  const X = 52.87,
    Z = 28.119,
    n = k === 2 ? 123 : k ? 72 : 36,
    m = k === 2 ? 61 : k ? 34 : 17
  const at = (i, j) => {
    const x = X * ((2 * i) / n - 1),
      z = Z * ((2 * j) / m - 1)
    return [x, site.y(x, z), z]
  }
  let prior = Array.from({ length: n + 1 }, (_, i) => at(i, 0))
  for (let j = 0; j < m; j++) {
    const next = Array.from({ length: n + 1 }, (_, i) => at(i, j + 1))
    for (let i = 0; i < n; i++) b.quad(next[i], next[i + 1], prior[i + 1], prior[i], chalk, 0)
    prior = next
  }
}
export function ovalMesh(b, k, site) {
  const n = k === 2 ? 411 : k ? 243 : 142
  for (let i = 0; i < n; i++) {
    const m = k === 2 ? 4 : k ? 3 : 2
    for (let j = 0; j < m; j++) {
      const point = (s, t) => {
        const [x, z] = lanePoint((tau * s) / n, (t / m - 0.5) * (trackWidth + 0.116))
        return [x, site.s.surface(x, z) + 0.066, z]
      }
      const a = point(i, j),
        d = point(i, j + 1),
        c = point(i + 1, j + 1),
        e = point(i + 1, j)
      b.quad(a, e, c, d, chalk, 0)
    }
  }
}
function frame(b, k) {
  const R = postSize,
    y = crossbar + R
  const w = goal + R
  const n = k === 2 ? 13 : k ? 8 : 4
  for (let e of bm) {
    pipe(
      b,
      [
        [e * w, 0.021, 0],
        [e * w, y, 0],
      ],
      R,
      chalk,
      M.paint,
      n,
    )
    pipe(
      b,
      [
        [e * w, 0, 0],
        [e * w, 0.024, 2.07],
      ],
      0.035,
      chalk,
      M.paint,
      n,
    )
    pipe(
      b,
      [
        [e * w, 0, 2.07],
        [e * w, 0.104, 2.07],
        [e * w, y * 0.733, 1.91],
        [e * w, y, 1.461],
        [e * w, y, 0],
      ],
      0.033,
      chrome,
      M.iron,
      n,
    )
    if (k) {
      jewel(b, e * w, y, 0, R * 1.014, R * 1.017, chalk, M.paint, n, 6)
      turned(
        b,
        e * w,
        0,
        0,
        [
          [0.122, -0.13],
          [0.122, 0.021],
          [0.087, 0.027],
          [0.074, 0.071],
          [0.051, 0.081],
        ],
        grey,
        M.iron,
        n,
      )
      pipe(
        b,
        [
          [e * w, 0.091, 1.119],
          [e * w, 1.22, 1.988],
        ],
        0.024,
        ink,
        M.iron,
        n,
      )
      for (let i = 0; i <= 12; i++) b.box(e * w, (y * i) / 12, 0.061, 0.047, 0.022, 0.054, chrome, M.iron)
      for (let z of [0.165, 0.373, 1.689, 1.887]) b.box(e * w, 0.058, z, 0.096, 0.092, 0.11, iron, M.iron)
    }
  }
  pipe(
    b,
    [
      [-w, y, 0],
      [w, y, 0],
    ],
    R,
    chalk,
    M.paint,
    n,
  )
  pipe(
    b,
    [
      [-w, y, 1.477],
      [w, y, 1.477],
    ],
    0.025,
    chrome,
    M.iron,
    k ? 8 : 4,
  )
  pipe(
    b,
    [
      [-w, 0.042, 2.047],
      [w, 0.042, 2.047],
    ],
    0.041,
    chalk,
    M.paint,
    k ? 9 : 4,
  )
  if (k === 2)
    for (let i = -18; i <= 18; i++) b.box(0.196 * i, y, 0.069, 0.026, 0.051, 0.046, chrome, M.iron)
}
export function netMesh(b, k) {
  const n = k ? 52 : 16,
    m = k ? 20 : 7,
    r = k ? 12 : 4,
    w = goal + postSize
  const h = crossbar + postSize
  // A knotted nylon pocket. Coordinates are width, height and
  // depth in metres so strands meet at all three corner seams.
  const back = (i, j) => {
    const x = w * ((i * 2) / n - 1),
      y = (h * j) / m
    const d = rearNet(y) + 0.089 * (1 - (x / w) ** 2) * sin((PI * j) / m)
    return [x, y, d]
  }
  const top = (i, j) => {
    const x = w * ((i * 2) / n - 1),
      d = (rearNet(h) * j) / r
    const y = h - 0.159 * (1 - (x / w) ** 2) * sin((PI * j) / r)
    return [x, y, d]
  }
  const wing = (i, j, s) => {
    const y = (h * i) / m,
      d = (rearNet(y) * j) / r
    const x = s * (w + 0.034 * sin((PI * i) / m) * sin((PI * j) / r))
    return [x, y, d]
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++)
      b.quad(back(i, j), back(i + 1, j), back(i + 1, j + 1), back(i, j + 1), chalk, 1)
    for (let j = 0; j < r; j++) b.quad(top(i, j), top(i + 1, j), top(i + 1, j + 1), top(i, j + 1), chalk, 2)
  }
  for (let e of bm)
    for (let i = 0; i < m; i++)
      for (let j = 0; j < r; j++)
        b.quad(wing(i, j, e), wing(i + 1, j, e), wing(i + 1, j + 1, e), wing(i, j + 1, e), chalk, 3)
}
function pennon(b, k) {
  turned(
    b,
    0,
    0,
    0,
    [
      [0.059, -0.128],
      [0.05, 0.131],
      [0.024, 0.21],
      [0.023, 1.613],
      [0.005, 1.646],
    ],
    chalk,
    M.paint,
    k ? 9 : 4,
  )
  if (k) jewel(b, 0, 1.644, 0, 0.027, 0.034, oxideRed, M.paint, 9, 5)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 7; i++) {
      const p = (u, v) => [u * 0.076, 1.597 - v * 0.197 - u * 0.016, 0.062 * sin(u * 0.83 + v * 0.28)]
      b.quad(
        p(i, j + 1),
        p(i + 1, j + 1),
        p(i + 1, j),
        p(i, j),
        i < 4 !== !!j ? vermilion : 0xf3bf36,
        M.paint,
      )
    }
}
function flood(b, k) {
  const n = k === 2 ? 13 : k ? 9 : 5
  turned(
    b,
    0,
    0,
    0,
    [
      [0.379, -0.396],
      [0.36, 0.411],
      [0.307, 0.451],
      [0.19, 0.66],
      [0.101, 10.919],
      [0.091, 12.674],
      [0.0, 12.677],
    ],
    marine,
    M.iron,
    n,
  )
  b.box(0, 11.76, 0, 0.141, 1.676, 0.349, chrome, M.iron)
  for (let j = 0; j < 2; j++) {
    const y = 11.466 + j * 0.847
    b.box(0, y, 0, 3.459, 0.146, 0.13, iron, M.iron)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.764
      b.box(x, y, 0.265, 0.721, 0.694, 0.391, ink, M.iron)
      b.box(x, y - 0.019, 0.469, 0.616, 0.562, 0.076, 0xffebbb, M.bulb)
      if (k) for (let e of bm) b.box(x, y + e * 0.323, 0.469, 0.721, 0.061, 0.287, black, M.iron)
      if (k === 2)
        for (let r = -4; r <= 4; r++) b.box(x + r * 0.067, y, 0.509, 0.009, 0.586, 0.026, iron, M.iron)
    }
  }
  if (k) {
    for (let d of bm)
      pipe(
        b,
        [
          [0.238 * d, 0.784, -0.18],
          [0.238 * d, 11.08, -0.18],
        ],
        0.026,
        chrome,
        M.iron,
        6,
      )
    for (let j = 0; j < 33; j++) b.box(0, 0.861 + j * 0.307, -0.18, 0.491, 0.037, 0.041, grey, M.iron)
    for (let u of [0.6, 4.381, 8.211]) b.box(0, u, 0, 0.52, 0.081, 0.441, ink, M.iron)
  }
}
function cone(b, k) {
  b.box(0, 0.047, 0, 0.371, 0.098, 0.37, black, M.iron)
  const n = k ? 13 : 6
  turned(
    b,
    0,
    0,
    0,
    [
      [0.157, 0.079],
      [0.153, 0.119],
      [0.041, 0.438],
      [0.019, 0.438],
      [0.019, 0.413],
    ],
    vermilion,
    M.seat,
    n,
  )
  turned(
    b,
    0,
    0,
    0,
    [
      [0.109, 0.249],
      [0.077, 0.343],
    ],
    chalk,
    M.seat,
    n,
  )
}
function cooler(b, k) {
  b.box(0, 0.281, 0, 1.052, 0.57, 0.567, blue, M.seat)
  for (let s of bm) b.box(s * 0.517, 0.327, 0, 0.073, 0.169, 0.249, chalk, M.paint)
  b.box(0, 0.565, 0, 1.134, 0.098, 0.627, chalk, M.paint)
  b.box(0, 0.603, 0, 0.971, 0.058, 0.544, cream, M.seat)
  if (!k) return
  for (let j = -2; j <= 2; j++) {
    const x = 0.169 * j
    turned(
      b,
      x,
      0.63,
      0.076,
      [
        [0.056, 0],
        [0.057, 0.218],
        [0.048, 0.237],
        [0.022, 0.271],
        [0.021, 0.318],
      ],
      j % 2 === 0 ? vermilion : chalk,
      M.paint,
      k === 2 ? 11 : 6,
    )
    turned(
      b,
      x,
      0.63,
      0.076,
      [
        [0.024, 0.301],
        [0.029, 0.308],
        [0.027, 0.347],
        [0.01, 0.352],
      ],
      ink,
      M.iron,
      k === 2 ? 9 : 5,
    )
  }
  for (let s of bm) b.box(s * 0.324, 0.521, 0.311, 0.074, 0.164, 0.026, chrome, M.iron)
}
function teamBench(b, k, red) {
  const dye = red ? oxideRed : marine
  b.box(0, 0.054, 0, 8.631, 0.253, 2.086, grey, M.concrete)
  b.box(0, 1.271, -0.982, 8.539, 2.312, 0.101, dye, M.seat)
  b.box(0, 2.451, 0.041, 8.781, 0.11, 2.31, chalk, M.paint)
  b.box(0, 2.301, 1.167, 8.797, 0.249, 0.083, dye, M.seat)
  for (let t of bm) {
    b.box(t * 4.241, 1.316, 0, 0.115, 2.342, 2.139, ink, M.iron)
    b.box(t * 4.169, 1.799, 0.211, 0.085, 0.962, 1.641, dye, M.seat)
  }
  if (!k) {
    b.box(0, 0.384, -0.311, 8.277, 0.466, 0.63, dye, M.seat)
    return
  }
  for (let i = -4; i <= 4; i++) {
    const x = 0.863 * i
    b.box(x, 0.37, -0.381, 0.115, 0.489, 0.363, iron, M.iron)
    b.box(x, 0.571, -0.33, 0.762, 0.145, 0.674, dye, M.seat)
    b.box(x, 1.063, -0.678, 0.744, 0.871, 0.163, dye, M.seat)
    b.box(x, 1.399, -0.578, 0.521, 0.121, 0.061, cream, M.seat)
    b.box(x - 0.381, 0.826, -0.181, 0.053, 0.065, 0.615, black, M.iron)
    b.box(x - 0.381, 0.731, -0.149, 0.032, 0.212, 0.075, iron, M.iron)
    if (k === 2) {
      for (let v = -2; v <= 2; v++) b.box(x + 0.118 * v, 1.078, -0.592, 0.013, 0.476, 0.011, iron, M.seat)
      for (let d of bm) b.box(x + 0.305 * d, 0.493, -0.329, 0.06, 0.124, 0.477, ink, M.iron)
    }
  }
  for (let j = -2; j <= 2; j++) {
    const x = 1.987 * j
    b.box(x, 1.832, -0.911, 0.128, 1.216, 0.09, chrome, M.iron)
    b.beam([x, 1.869, -0.897], [x, 2.382, 0.784], 0.074, chrome, M.iron)
  }
  for (let j of bm) {
    bill(b, red ? 6 : 7, j * 2.501, 1.91, -0.867, 1.4, 0.699)
    pivot(b, j * 2.641, 1.39, -1.064, PI, () => bill(b, red ? 6 : 7, 0, 0, 0, 2.884, 1.439))
  }
}
function fixture(b, k) {
  for (let e of bm) b.box(e * 0.827, 1.041, 0, 0.111, 2.364, 0.124, ink, M.iron)
  b.box(0, 1.721, 0, 2.334, 1.163, 0.154, marine, M.seat)
  b.box(0, 2.326, 0, 2.417, 0.089, 0.301, brass, M.brass)
  if (k) {
    bill(b, 8, 0, 1.721, 0.081, 2.284, 1.153)
    pivot(b, 0, 1.721, -0.088, PI, () => bill(b, 8, 0, 0, 0, 2.272, 1.146))
  }
}
function flagPost(b, k) {
  turned(
    b,
    0,
    0,
    0,
    [
      [0.184, -0.13],
      [0.184, 0.17],
      [0.09, 0.221],
      [0.053, 2.328],
      [0.0, 2.37],
    ],
    chalk,
    M.paint,
    k ? 12 : 6,
  )
  for (let j = 0; j < 3; j++) b.box(0, 1.211 + 0.236 * j, 0, 0.117, 0.111, 0.119, vermilion, M.seat)
  b.box(0, 2.047, 0, 0.241, 0.306, 0.243, ink, M.iron)
  for (let t of bm) b.box(0.126 * t, 2.081, 0, 0.017, 0.124, 0.156, flame, M.bulb)
}
export const stands = {
  crossbar: frame,
  pennon,
  towerFlood: flood,
  cone,
  coachRed: (b, k) => teamBench(b, k, true),
  coachBlue: (b, k) => teamBench(b, k, false),
  fixtures: fixture,
  benchbag: cooler,
  finishPost: flagPost,
}
