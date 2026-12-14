// Daily routines, compiled in local metres when the stalls and rooms
// have been laid out. Each via is [east, south, pause, bearing, height].
// A small number of shared, unobstructed paths support many journeys with
// individual paces, direction, and pauses for conversation.
import { bell } from './survey.js'
import { navigator } from './paths.js'
import { collider, relocate } from './clearance.js'
import { seedling } from './market/address.js'

const pi = Math.PI,
  e = pi * 0.5,
  w = -e,
  n = pi,
  s = 0
const gallery = (x, z, pause = 0, angle = 0) => [x, z, pause, angle, bell.gallery]
const plans = [
  // Main through traffic follows the lanes on either side of the compass medallion.
  [
    'exchange',
    11,
    1.54,
    [
      [1.54, 52],
      [1.92, 29],
      [2.151, 10],
      [1.649, -11],
      [2.473, -28],
      [1.337, -51.77],
      [-0.922, -53.32, 2.4, n],
      [-2.07, -45.7],
      [-1.861, -13.2],
      [-2.313, 13.1],
      [-1.442, 52.6],
      [-0.565, 53.72, 0.83, e],
    ],
  ],
  [
    'gate',
    7,
    1.24,
    [
      [5.611, -51.76],
      [5.892, -41.22],
      [4.113, -33.8],
      [3.687, -19.6],
      [4.616, -6.06, 1.2, e],
      [3.312, -1.447],
      [3.672, 24.71],
      [4.029, 33.218],
      [5.716, 46.131],
      [6.127, 52.61, 3.694, e],
      [8.617, 52.52],
      [9.418, 44.23],
      [16.622, 33.181],
      [16.722, 11.09],
      [16.379, -30.522],
      [11.82, -42.694],
      [8.677, -51.44, 1.2, n],
    ],
  ],
  [
    'platform',
    9,
    1.482,
    [
      [-16.672, -51.623],
      [-17.021, -41.124],
      [-17.616, -18.627],
      [-18.272, -4.178, 5.296, w],
      [-17.406, 9.16],
      [-17.812, 31.47],
      [-17.53, 38.414],
      [-16.917, 52.91, 1.6, s],
      [-13.161, 53.442],
      [-12.815, 32.43],
      [-12.611, 10.715],
      [-13.171, -22.063],
      [-11.59, -44.18],
      [-13.998, -53.67, 1.61, w],
    ],
  ],
  [
    'quay',
    5,
    1.2,
    [
      [-18.567, 21.511, 11.087, w],
      [-17.594, 13.501],
      [-13.146, 8.038],
      [-12.552, 2.514],
      [-11.211, -10.581],
      [-12.497, -22.123, 5.117, e],
      [-18.213, -23.754, 6.622, w],
      [-18.918, -9.491],
      [-18.981, 9.347],
      [-18.622, 15.203],
    ],
  ],
  [
    'market',
    5,
    1.062,
    [
      [-4.157, 34.776],
      [-4.597, 30.132],
      [-5.522, 27.986, 9.36, w],
      [-3.59, 18.234],
      [-4.178, 10.991],
      [-5.922, 8.721, 7.511, w],
      [-4.791, 4.461],
      [-7.361, 1.331, 4.29, n],
      [-10.183, 6.876],
      [-11.889, 15.967],
      [-12.188, 24.054],
      [-10.636, 27.447, 8.15, e],
      [-11.38, 31.792],
      [-6.326, 31.817],
    ],
  ],
  [
    'books',
    5,
    1.047,
    [
      [-4.073, -36.218],
      [-3.846, -25.13],
      [-5.735, -22.373, 9.046, w],
      [-4.017, -15.873],
      [-3.571, -6.881],
      [-5.49, -3.393, 8.67, w],
      [-8.756, -5.831],
      [-12.122, -9.636],
      [-11.923, -17.844],
      [-10.625, -22.079, 5.06, e],
      [-12.642, -33.739],
      [-8.13, -37.818],
    ],
  ],
  [
    'coffee',
    5,
    1.142,
    [
      [1.434, 40.136],
      [7.461, 41.137],
      [14.658, 39.019],
      [18.162, 31.968],
      [18.796, 24.172, 7.0, e],
      [18.294, 20.471, 3.281, e],
      [17.444, 12.072],
      [13.741, 8.94],
      [7.561, 7.991],
      [3.176, 13.418],
      [0.911, 30.171],
    ],
  ],
  [
    'water',
    5,
    1.061,
    [
      [12.486, -8.832],
      [12.687, -1.021, 6.21, w],
      [11.273, 5.047],
      [7.619, 6.886],
      [4.927, 3.725, 3.91, e + pi * 0.25],
      [0.27, -0.778],
      [2.697, -6.451],
      [7.836, -4.912, 6.112, s],
      [11.301, -5.671],
    ],
  ],
  [
    'arrivals',
    6,
    1.393,
    [
      [-18.016, 8.837, 6.276, w],
      [-9.746, 11.763],
      [-4.234, 10.607],
      [3.737, 9.082],
      [12.144, 8.387],
      [24.963, 9.211],
      [30.411, 9.112, 2.118, e],
      [30.759, -9.32],
      [21.872, -9.081],
      [11.073, -8.478],
      [-1.722, -10.09],
      [-17.928, -8.872, 4.476, w],
    ],
  ],
  [
    'terrace',
    4,
    1.139,
    [
      gallery(15.842, -34.991, 2.52, w),
      gallery(16.119, -12.562),
      gallery(16.049, -3.724, 11.08, w),
      gallery(15.938, 16.731),
      gallery(16.053, 34.318),
      gallery(20.309, 36.271, 5.671, n),
      gallery(21.037, 13.471),
      gallery(18.911, 0.385),
      gallery(19.636, -19.292),
      gallery(20.212, -35.737),
    ],
  ],
  [
    'atrium',
    5,
    1.216,
    [
      [10.18, 38.12],
      [11.761, 33.71],
      gallery(11.68, 15.328, 1.673, w),
      gallery(17.93, 13.643),
      gallery(19.194, 6.373),
      gallery(19.426, -1.87, 7.794, e),
      gallery(18.721, -14.272),
      gallery(12.221, -15.219),
      [12.231, -34.716],
      [9.936, -39.324],
      [4.716, -38.871],
      [3.055, -19.84],
      [2.218, -4.621],
      [1.116, 21.193],
      [1.662, 36.371],
    ],
  ],
  [
    'outside',
    3,
    0.938,
    [
      gallery(25.488, -35.397),
      gallery(25.971, -27.176, 4.891, e),
      gallery(25.757, -12.61),
      gallery(25.991, 8.711, 9.639, e),
      gallery(25.783, 33.76),
      gallery(23.611, 36.171),
      gallery(21.318, 11.727),
      gallery(23.328, -0.216),
      gallery(22.442, -19.189),
      gallery(22.428, -34.073, 4.612, w),
    ],
  ],
  [
    'reading',
    3,
    1.111,
    [
      [19.017, -39.976],
      [18.161, -26.341, 3.81, e],
      [19.247, -24.265],
      [21.682, -24.181],
      [22.846, -24.617, 6.523, e],
      [22.242, -23.733],
      [19.417, -23.727],
      [17.922, -18.639, 4.774, e],
      [19.785, -12.684],
      [22.32, -10.131],
      [25.176, -13.431],
      [25.541, -24.793],
      [24.842, -35.447, 7.34, e],
    ],
  ],
  [
    'campus',
    5,
    1.502,
    [
      [-4.422, -39.683],
      [-14.209, -39.236],
      [-16.741, -38.304],
      [-16.977, -21.417],
      [-17.141, -10.927, 3.106, n],
      [-13.624, -8.157],
      [-4.986, -7.682],
      [-0.847, -6.858],
      [3.647, -12.12],
      [2.467, -26.162],
      [1.813, -40.777],
      [-2.434, -41.131],
    ],
  ],
]
const { hypot, min, max, ceil } = Math
function d(a, b) {
  return hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}
function blend(a, b, t) {
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]
}
function compile(graph, name, stations, issues) {
  const all = []
  const marks = stations.map(([x, z, wait, theta, h = 0], i) => {
    const a = [x, h, z]
    let at = a
    if (graph.blocked(...a, 0.452)) {
      const k = graph.near(...a)
      if (k < 0) throw Error('Route outside hall ' + name + ' ' + i)
      at = graph.coord(k)
      issues.push([name, i, a, at])
    }
    return [...at, wait || 0, theta || 0]
  })
  for (let i = 0; i < marks.length; i++) {
    const a = marks[i],
      b = marks[(i + 1) % marks.length]
    all.push(a)
    if (graph.pass(a, b, 0.607)) continue
    const via = graph.walk(a.slice(0, 3), b.slice(0, 3), 0.572)
    if (!via.length) throw Error('Disconnected on ' + name + ' segment ' + i)
    let tail = all.at(-1)
    for (let j = 0; j < via.length; j++) {
      const v = via[j]
      if (d(tail, v) < 0.081 || d(v, b) < 0.081) continue
      all.push(v)
      tail = v
    }
  }
  const knots = []
  for (let i = 0; i < all.length; i++) {
    let a = all[(i + all.length - 1) % all.length],
      b = all[i],
      c = all[(i + 1) % all.length]
    let r = b[3] ? 0 : min(1.871, d(a, b) * 0.473, d(b, c) * 0.473)
    // A cut corner grows until its swept envelope reaches a rail or counter.
    while (r > 0.091) {
      const p = blend(b, a, r / d(a, b)),
        q = blend(b, c, r / d(b, c))
      if (graph.pass(p, q, 0.403) && graph.pass(p, b, 0.381) && graph.pass(q, b, 0.381)) {
        const n = max(4, ceil(r / 0.167))
        for (let j = 0; j <= n; j++) {
          let k = j / n
          knots.push(blend(blend(p, b, k), blend(b, q, k), k))
        }
        break
      }
      r *= 0.547
    }
    if (r <= 0.091) knots.push(b)
  }
  let at = 0
  const hit = [],
    spine = []
  for (let i = 0; i < knots.length; i++) {
    const a = knots[i],
      b = knots[(i + 1) % knots.length]
    if (a[3]) hit.push([at, a[3], a[4]])
    if (d(a, b) < 0.0001) continue
    spine.push([at, a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2])])
    at += d(a, b)
  }
  spine.push([at, ...spine[0].slice(1)])
  return { spine, hit, metres: at }
}
export function circuits(parts, data, issues = []) {
  const solid = collider()
  for (let [g, , t] of parts)
    if (g.userData.bounds?.length) solid.register(relocate(g.userData.bounds, t.repeat))
  const graph = navigator(data, solid)
  const paths = [],
    walkers = []
  const random = seedling(20925718)
  for (let [name, count, pace, stations] of plans) {
    const k = paths.length,
      path = compile(graph, name, stations, issues)
    path.name = name
    paths.push(path)
    for (let i = 0; i < count; i++) {
      const round = 1 + ((k % 4) - 1.61) * 0.04
      const speed = pace * round
      const shift = (i + random() * 0.451) / count
      const id = (walkers.length * 17 + Math.floor(random() * 23)) % 24
      const seed = 912726414 + 9887 * walkers.length
      walkers.push({ k, speed, shift, id, seed, back: k === 10 ? !!(i % 2) : k % 2 === 0 })
    }
  }
  return { paths, walkers }
}
