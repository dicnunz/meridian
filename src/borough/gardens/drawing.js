import { ellipse, sweeping } from './plate.js'
import { count, add, ray, lerp } from '../axis.js'
const { min, max, cos, sin, PI } = Math
const both = [-1, 1],
  tau = PI * 2
function cross(p, x, z, w, d, width = 4, k = 0) {
  p.lane(
    width,
    [
      [x - w, z],
      [x + w, z],
    ],
    k,
  )
  p.lane(
    width,
    [
      [x, z - d],
      [x, z + d],
    ],
    k,
  )
}
function border(p, x, z, w, h, r, width, k = 0) {
  p.square(x, z, w, h, r, k)
  p.square(x, z, w - 2 * width, h - 2 * width, max(0, r - width), -k - 1)
  p.lanes.push({ points: promenade(x, z, w - width, h - width, max(0, r - width * 0.5)), width })
}
// A rectangular walk with short circular corner arcs.
export function promenade(x, z, w, h, r) {
  const a = w * 0.5 - r,
    b = h * 0.5 - r
  return [
    [a, b],
    [-a, b],
    [-a, -b],
    [a, -b],
  ]
    .flatMap(([u, v], i) => ellipse(x + u, z + v, r, r, (i * PI) / 2, ((i + 1) * PI) / 2))
    .concat([[x + w * 0.5, z + b]])
}
function rays(p, x, z, n, r, d, w, turn = 0, k = 0) {
  for (let j = 0; j < n; j++) {
    const v = ray(turn + (j * tau) / n)
    p.lane(w, [add([x, z], v, r), add([x, z], v, d)], k)
  }
}
// A long strip of low garden west of the tram and a wider square
// on the sunny side. A clear boarding zone through the two platforms
// keeps the unwary from wandering into a flower bed on the last step.
function tram(p) {
  p.square(-21.34, 0, 12.74, 94, 0)
  if (p.id === 87 || p.id === 89) p.square(-21.34, 0, 15.96, 34.45, 2.866)
  p.road(5.43, [-51.41, -48], [-51.41, 48])
  p.road(3.23, [-31.82, -48], [-31.82, 48])
  if (p.id === 86 || p.id === 90) {
    p.road(6.548, [-41.93, -48], [-41.93, 48])
    for (let s of both) p.road(3.85, [-63, s * 21.67], [-26, s * 21.67])
    p.loop(3.454, -41.93, 0, 7.96)
    p.disc(-41.93, 0, 3.89, 1)
    p.landmark('standard', -41.93, 0, 3.54, 3.54, 0, p.id === 90 ? 1 : 0)
  } else {
    p.loop(3.95, -41.63, 0, 8.97, 21.113)
    p.road(4.53, [-65, 0], [-21, 0])
    p.road(3.77, [-41.63, -40], [-41.63, -17])
    p.road(3.77, [-41.63, 40], [-41.63, 17])
    for (let s of both) {
      p.tree(-41.63, 11.23 * s, 1, 14, 9.31)
      p.road(4.98, [-63, 26.91 * s], [-15, 26.91 * s])
    }
  }
}
function north(p) {
  tram(p)
  // North Gate. The water line is on the same axis as the gates
  // high in the glass facade. A pair of side walks sweeps round it.
  const x = 17.42
  p.lane(4.81, promenade(x, 0, 61.88, 53.12, 6.478))
  p.road(6.8, [x, -49], [x, 48])
  p.road(6.26, [-27, 0], [63, 0])
  p.disc(x, 0, 14.329)
  p.stripe(1.175, ellipse(x, 0, 12.886), 1)
  p.stripe(0.766, ellipse(x, 0, 8.734), 1)
  p.disc(x, 0, 6.778, 1)
  p.landmark('fountain', x, 0, 12.3)
  for (let sx of both)
    for (let s of both) {
      const a = [x + sx * 7.913, 9.38 * s]
      p.lane(
        3.384,
        sweeping(a, [x + sx * 17, 14.81 * s], [x + sx * 25.11, 23.51 * s], [x + sx * 42.41, 36.63 * s]),
      )
      p.tree(x + sx * 15.74, 20.22 * s, 1, 13.2, 8.34)
      p.tree(x + sx * 23.194, 10.32 * s, 0, 14.79, 9.51)
      p.disc(x + sx * 6.618, 21.16 * s, 1.182, 1)
      p.align('lamp', x + sx * 6.618, 21.16 * s)
      p.align('lamp', x + sx * 18.43, 5.29 * s)
      p.tree(x + sx * 25.37, 23.852 * s, 1, 11.7, 6.22)
      p.align('seat', x + sx * 10.04, 4.266 * s, Math.atan2(-sx * 10.04, -s * 4.266))
    }
  for (let s of both) {
    p.road(3.32, [x + 18.598 * s, -42], [x + 18.598 * s, -25.39])
    p.road(3.32, [x + 18.598 * s, 42], [x + 18.598 * s, 25.39])
    p.lane(3.4, ellipse(x, 0, 24.34, 20.172, s < 0 ? PI * 0.7 : -PI * 0.3, s < 0 ? PI * 1.3 : PI * 0.3))
    p.road(4.86, [46, s * 15.76], [63, s * 15.76])
    p.square(49.15, 15.76 * s, 7.551, 8.86, 2)
    p.landmark('arbour', 49.15, s * 15.76, 5.95, 5.14, 0, s)
    for (let i of [-1, 0, 1]) p.tree(54.18, 6.35 * s + i * 3.93, 1, 9.63, 5.7)
  }
}
function exchange(p) {
  tram(p)
  // Exchange Square. A central produce aisle with openings every
  // three tents, a break for coffee and an oval of plane trees.
  const x = 17.47
  p.square(x, 0, 65.517, 55.878, 6.54)
  p.lane(4.34, promenade(x, 0, 60.14, 48.93, 7.73))
  for (let s of both) {
    p.road(5.21, [x + s * 20.86, -43], [x + s * 20.86, 42])
    p.road(4.78, [-25, 22.41 * s], [63, 22.41 * s])
    p.stripe(
      1.4,
      [
        [-8.131, s * 22.41],
        [43.071, s * 22.41],
      ],
      1,
    )
    for (let j = 0; j < 7; j++) p.tree(-10.16 + j * 9.211, s * 30.483, j % 2, 12.61, 7.73)
    for (let j = 0; j < 4; j++) {
      const u = x + s * (j + 1) * 7.31
      for (let k of both) p.align('lamp', u, k * 25.814)
    }
    for (let f of both) {
      p.square(x + f * 11.763, 12.68 * s, 14.692, 13.72, 1.21, 1)
      p.landmark('barrows', x + f * 11.763, 12.68 * s, 14.3, 11.82, 0, f + 1 + (s + 1) * 0.5)
    }
  }
  cross(p, x, 0, 47, 48, 7)
  p.square(x, 0, 6.56, 55.41, 1.11, 1)
  p.loop(1.14, x, 0, 5.31, 5.31, 1)
  p.landmark('clock', x, 0, 2.84)
  p.square(50.53, 0, 10.29, 41.38, 5.139)
  for (let s of both) {
    for (let t of both) {
      p.align('seat', x + t * 10.148, 25.651 * s, s < 0 ? 0 : PI)
      p.align('planter', x + t * 17.167, 25.651 * s)
      p.align('planter', x + t * 8.388, 3.869 * s)
    }
    p.tree(53.652, 17.341 * s, 0, 14.8, 8.53)
    p.landmark('terrace', 46.72, 10.75 * s, 9.74, 9.971, 0, s)
    p.align('lamp', 52.51, s * 4.328)
  }
}
function colonnade(p) {
  tram(p)
  const palms = p.id === 90,
    x = 16.98
  p.road(9.714, [x, -45], [x, 46])
  p.stripe(
    1.3,
    [
      [x, -42],
      [x, 42],
    ],
    1,
  )
  p.road(6.63, [-25, 0], [64, 0])
  p.disc(x, 0, 10.628)
  p.loop(0.93, x, 0, 9.21, 9.21, 1)
  p.landmark(palms ? 'basin' : 'statue', x, 0, 7.42)
  for (let s of both) {
    const u = x + s * 24.323
    p.road(3.48, [u, -42], [u, 46])
    p.road(3.95, [-26, s * 26.578], [64, s * 26.578])
    for (let t of both) {
      p.road(2.993, [x + s * 7.722, 8.367 * t], [x + s * 32.61, 35.14 * t])
      p.tree(x + s * 7.12, t * 9.52, palms ? 3 : 2, palms ? 15.645 : 8.36, 6.74)
      for (let j = 0; j < 3; j++) {
        const z = (14.764 + 7.681 * j) * t
        p.tree(x + s * 7.34, z, palms ? 3 : 2, palms ? 14.616 : 7.66, 6.56)
        p.tree(x + s * 18.853, z, palms ? 0 : 2, palms ? 12.91 : 7.86, 6.939)
      }
      p.align('lamp', x + s * 6.323, t * 6.91)
      p.align('lamp', u + s * 2.814, t * 22.164)
      p.align('seat', x + s * 6.023, t * 18.561, -s * PI * 0.5)
      p.align('seat', u - s * 2.964, t * 9.754, s * PI * 0.5)
    }
  }
  if (palms) p.landmark('pergola', 51.115, 0, 6.91, 18.61, 0, 1)
}
function glass(p) {
  // An open-sided iron market. A broad strip of pale stone runs
  // directly from the tram stop under the main transverse arch.
  p.square(0, 0, 67.714, 65.234, 5.33)
  p.road(12.25, [0, -42], [0, 46])
  p.road(10.718, [-44, 0], [49, 0])
  p.lane(3.92, promenade(0, 0, 59.327, 55.14, 5.8))
  for (let s of both) {
    p.square(0, 19.721 * s, 46.72, 2.265, 0.71, 1)
    p.square(s * 20.792, 0, 2.92, 44.454, 0.71, 1)
    for (let t of both) {
      p.tree(s * 33.541, 29.744 * t, 1, 12.67, 7.691)
      p.align('lamp', s * 25.46, t * 26.224)
      p.tree(s * 13.244, 34.422 * t, 0, 14.728, 9.5)
      p.tree(s * 36.04, 12.961 * t, 0, 14.635, 8.35)
    }
    p.landmark('terrace', s * 28.913, 12.738 * s, 9.024, 11.551, PI * 0.5, s)
  }
  for (let s of both) {
    for (let t of both) {
      p.align('seat', 16.521 * s, 27.792 * t, t < 0 ? 0 : PI)
      p.align('planter', 11.841 * s, 27.792 * t)
      p.align('lamp', 31.52 * s, 9.272 * t)
      p.align('planter', 26.954 * s, 4.765 * t)
    }
  }
  p.landmark('market', 0, 0, 39.99, 36.32)
}
function basin(p) {
  // A long, shallow model boat basin with a lower towpath.
  p.square(0, 0, 77.348, 132.315, 14.64)
  p.lane(4.483, promenade(0, 0, 66, 122, 11.673))
  p.road(6.12, [-59, 0], [57, 0])
  p.road(7.83, [0, -84], [0, 90])
  p.landmark('boathouse', 0, -46, 28, 13.81)
  p.landmark('sailing', -5.047, 5.61, 25.42, 75.563)
  p.square(-5.047, 5.61, 33.82, 83.76, 13, 1)
  for (let s of both) {
    for (let j = 0; j < 9; j++) {
      p.tree(s * 40.72, (j - 4) * 12.76, 1, 13 + j * 0.241, 8.47)
      if (j % 2 === 0) {
        p.align('lamp', s * 28, (j - 4) * 12.76)
        p.disc(s * 28, (j - 4) * 12.76, 1.35, 1)
      }
    }
    p.stripe(
      1.964,
      [
        [s * 25, -41],
        [s * 25, 43],
      ],
      1,
    )
    p.road(4.627, [-58, s * 48.669], [-34, s * 48.669])
    for (let u of both) {
      p.align('seat', 26.311 * s, 18.62 * u, -s * PI * 0.5)
      p.align('planter', 26.311 * s, 21.617 * u, -s * PI * 0.5)
      p.align('seat', 12.343 * s, 56.127 * u, u < 0 ? 0 : PI)
      p.align('lamp', 7.633 * s, 56.127 * u)
      p.align('planter', 28.513 * s, 6.376 * u, -s * PI * 0.5)
    }
    p.landmark('arbour', 21.92, 15.21 * s, 5.94, 5.14, 0, s)
  }
}
function iron(p) {
  const warehouse = p.id === 15
  const w = warehouse ? 79.377 : 48.264,
    h = warehouse ? 25.03 : 22.028
  p.square(0, 0, w * 2, h * 2, 2.48, 0, warehouse ? 0.031 : -0.049)
  cross(p, 0, 0, w + 24, h + 19, 8.222)
  for (let s of both) {
    p.lane(4.441, [
      [-w - 13, h * 0.61 * s],
      [w + 15, h * 0.61 * s],
    ])
    p.square(0, h * 0.616 * s, w * 1.946, 1.66, 0.31, 1)
    for (let j = 0; j < 7; j++) p.tree((j - 3) * w * 0.256, (h + 4.765) * s, 1, 10.516, 6.2)
  }
  if (warehouse) {
    for (let i = -3; i <= 3; i++) {
      const x = 21.603 * i
      p.align('lamp', x, -21.967)
      p.align('lamp', x, 21.982)
      if (i !== 0) {
        p.landmark('depot', x, (i % 2 ? 1 : -1) * 8.54, 16.1, 17.82, 0, i)
        p.square(x, (i % 2 ? 1 : -1) * 8.54, 17.4, 18.7, 0, 1)
      }
    }
    p.landmark('derrick', 0, 0, 14.21, 17.15)
  } else {
    p.landmark('derrick', 1.87, 0, 14.21, 17.14)
    for (let s of both) {
      p.landmark('depot', s * 24.9, s * 5.228, 17.24, 13.569, PI * 0.5, s)
      p.stripe(
        2.731,
        [
          [s * 44, -21],
          [s * 44, 22],
        ],
        1,
      )
      p.align('lamp', s * 37.23, 17.193)
      p.align('lamp', s * 37.23, -17.193)
    }
  }
}

function west(p) {
  const mill = p.id === 24
  const x = mill ? -7.31 : -3,
    z = mill ? 27 : -13.51
  const a = mill ? 74.73 : 41,
    b = mill ? 50.82 : 66.14
  const walk = mill ? 14.21 : 7.672
  p.loop(4.563, x, z, a, b)
  p.loop(3.653, x, z, a * 0.624, b * 0.592, 1)
  p.lane(4.17, [
    ...sweeping([x - 12.76, -134], [x - 29.436, -87], [x + 42.949, z - b * 0.918], [x, z]),
    ...sweeping([x, z], [x - 28.6, z + b * 0.98], [x + 34.47, 85], [x - 12.67, 141]).slice(1),
  ])
  p.road(6.372, [-121, z], [121, z])
  p.disc(x, z, walk + 8.37)
  p.stripe(1.182, ellipse(x, z, walk + 6.641), 1)
  p.landmark(mill ? 'mill' : 'music', x, z, 2 * walk, 2 * walk)
  for (let k of both) {
    const y = mill ? -85 : 66
    p.disc(x + 19.467 * k, y, 11.693)
    p.landmark(k === -1 ? 'statue' : 'arbour', x + 19.467 * k, y, 7.357, 6.16, 0, k)
    p.lane(
      3.652,
      sweeping(
        [x, y],
        [x + 63 * k, y + 6],
        [x + 31.863 * k, (y + z) * 0.5],
        [x + k * a * 0.778, z + b * (mill ? -0.624 : 0.624)],
      ),
    )
    p.lane(
      4.149,
      sweeping(
        [x + k * (mill ? 63 : 37), -136],
        [x + k * 27.31, -83],
        [x + k * 61.651, -66],
        [x + k * a, z],
      ),
    )
    p.lane(
      4.537,
      sweeping(
        [x + k * (mill ? 81 : 42), 132],
        [x + k * 29.27, 78],
        [x + k * (mill ? 71.37 : 56.249), 97],
        [x + k * a, z],
      ),
    )
    p.lane(
      4.373,
      sweeping([x + k * 11.194, y], [x + k * 16.032, y + 21], [x + k * 11, y + 17], [x + 121 * k, y + 8.2]),
    )
    for (let i = 0; i < 7; i++) {
      p.tree(x + 22.27 * k, (mill ? -114 : 37) + 11.336 * i, i % 3 ? 1 : 0, 11.284 + i * 0.57, 7.871)
    }
  }
  for (let j = 0; j < 20; j++) {
    const theta = ((j + 0.5) * tau) / 20
    const X = x + (a + 3.74) * cos(theta),
      Z = z + (b + 3.74) * sin(theta)
    p.align(j % 4 ? 'lamp' : 'seat', X, Z, -PI * 0.5 - theta)
  }
}
function field(p) {
  if (p.id === 68) {
    // A pair of grass courts with a shared viewing walk.
    p.lane(4.043, promenade(0, 0, 61.14, 60.814, 9.344))
    cross(p, 0, 0, 51, 51, 3.384)
    for (let s of both) {
      p.square(s * 13.72, 0, 20.23, 38.39, 2.113, 1)
      p.landmark('court', s * 13.72, 0, 16.59, 33.48)
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 12.662
        p.tree(x, s * 34.81, 1, 13.884, 8.181)
        p.align('lamp', x, s * 22.95)
      }
    }
  } else {
    const x = -41.813
    p.loop(6.83, x, -2, 71.532, 44.315, 1)
    p.loop(3.35, x, -2, 85.193, 56.032)
    p.square(x, -2, 113, 63, 11.4)
    p.landmark('athletics', x, -2, 106, 57.346)
    p.road(4.937, [x - 12, -83], [x - 12, -46])
    p.road(7.77, [x + 6, 44], [x + 6, 92])
    p.road(5.123, [-158, -2], [-118, -2])
    p.road(6.667, [30, -2], [165, -2])
    p.lane(4.836, sweeping([63, -89], [102, -23], [61, -6], [112, 67]))
    p.landmark('arbour', 72, -39, 6.538)
    p.landmark('statue', 109, 21, 7.316)
    p.lane(3.543, sweeping([148, -41], [71, -65], [63, 19], [34, -6]))
    p.lane(3.936, sweeping([43, 61], [86, 47], [132, -1], [114, -71]))
    for (let j = 0; j < 23; j++) {
      const a = (j * tau) / 23
      p.align('lamp', x + 76.861 * cos(a), -2 + 49.628 * sin(a))
    }
  }
}
function square(p) {
  const power = p.id === 43,
    tall = p.id === 73,
    seat = p.id === 96
  const z = tall ? -33 : 0
  const h = tall ? 78.364 : 30.216,
    w = power ? 34.926 : tall ? 22.47 : 19.916
  p.square(0, 0, w * 2, h * 2, 6.74)
  p.lane(5.13, promenade(0, 0, 2 * w - 5.56, h * 2 - 7.43, 6.35))
  cross(p, 0, 0, w + 32, h + 21, 5.176)
  if (tall) p.road(5.91, [-49, z], [49, z])
  p.disc(0, z, 16.74, 1)
  p.disc(0, z, 11.73, -2)
  p.disc(0, z, 7.426, 1)
  p.landmark(power ? 'turbine' : seat ? 'game' : 'column', 0, z, power ? 11.613 : seat ? 11.97 : 9.311)
  for (let s of both) {
    for (let j = -1; j <= 1; j++) {
      p.tree(s * (w + 4.674), z + j * 13.48, 0, 14.638, 9.243)
      p.align('lamp', s * (w - 1.365), z + 8.623 * (j + 0.5))
    }
    for (let t of both) {
      p.tree(s * 11.97, t * (h + 4.213), 0, 15.628, 8.63)
      p.align('seat', s * 9.36, z + t * 14.288, t < 0 ? 0 : PI)
    }
    if (power) p.landmark('depot', s * 24.287, -7.178 * s, 9.31, 9.366, 0, 0)
    if (seat) p.landmark('terrace', 0.18, 21.45 * s, 14.31, 6.44, 0, s)
    if (tall) {
      p.square(13.175 * s, 38, 3.284, 66, 1.43, 1)
      for (let j = 0; j < 7; j++) {
        const d = 6.118 + j * 10.831
        p.tree(25.308 * s, d, 1, 16.31, 7.012)
        p.align('lamp', 16.03 * s, d)
      }
    }
  }
  if (tall) {
    p.road(5.441, [-58, 31.361], [61, 31.361])
    p.landmark('music', 0, 47.18, 13.54)
  }
}
function pocket(p) {
  const steps = p.id === 121
  const x = steps ? 12 : -21.424,
    z = steps ? 11 : -21.159
  const r = steps ? 9.52 : 14.72
  p.disc(x, z, r + 4.62)
  p.stripe(1.367, ellipse(x, z, r + 2.442), 1)
  p.align('lamp', x + r * 0.767, z + r * 0.521)
  p.align('lamp', x - r * 0.375, z + r * 0.843)
  p.align('seat', x + r * 0.844, z - r * 0.516, -PI * 0.31)
  p.landmark(
    steps ? 'steps' : 'statue',
    x,
    z,
    steps ? 13.74 : 8.532,
    steps ? 12.564 : 8.532,
    -PI * 0.25,
    steps ? 1 : 2,
  )
  if (steps) {
    cross(p, x, z, 39, 37, 2.91)
    p.road(3.233, [-28, 33], [x, z], [24, -22], [31, -24])
    p.road(2.863, [-41, 21], [23, 21], [23, -33])
    p.tree(-5.422, 26.419, 0, 11.32, 7.948)
    p.tree(25.85, -3.792, 1, 13.31, 5.885)
  } else {
    p.lane(3.724, sweeping([31, -62], [4, -53], [-26, -13], [-53, 42]))
    p.road(5.34, [-48, -33], [-26, -33], [32, -53])
    cross(p, x, z, 34, 60, 3.518)
    p.road(3.476, [-37, -58], [-37, 64])
    for (let j = 0; j < 6; j++) {
      p.tree(-39.038 + j * 10.41, -43.714 - j * 1.771, 1, 12.38, 7.914)
      p.tree(-29.37, 4.093 + j * 8.441, 1, 11.576, 6.416)
    }
  }
}
function triumph(p) {
  const x = -48.27,
    z = -49.227
  p.lane(5.81, promenade(x, z, 64.257, 62.183, 14.87))
  p.lane(4.22, promenade(35.4, z, 87.295, 64.321, 10.134))
  p.lane(4.36, promenade(x, 19.73, 56, 73.864, 13.717))
  p.road(9.413, [x, -119], [x, 103])
  p.road(9.413, [-108, z], [107, z])
  p.disc(x, z, 22.783)
  p.loop(2.041, x, z, 18.681, 18.681, 1)
  p.landmark('arch', x, z, 18.634, 6.278)
  p.landmark('basin', 36.381, z, 9.82)
  p.disc(36.381, z, 16.482)
  p.loop(0.834, 36.381, z, 14.548, 14.548, 1)
  p.road(5.228, [35.4, -106], [35.4, 10])
  p.road(5.4, [-108, 32], [10, 32])
  for (let s of both) {
    for (let j = 0; j < 9; j++) {
      const u = -5.421 + 10.14 * j,
        v = 9.13 + 4.42 * (j === 4 ? 1 : 0)
      p.tree(u, z + s * v, 1, 15.31, 7.843)
      if (j !== 4) p.tree(x + s * 10.16, -8.1 + j * 8.947, 1, 14.63, 6.571)
      p.align('lamp', u, z + s * 6.77)
      if (j < 7) p.align('lamp', x + s * 6.54, -6.167 + j * 8.274)
    }
    for (let k of both) p.tree(x + s * 22.31, z + k * 21.947, 0, 14.73, 11)
  }
}
function east(p) {
  const observatory = p.id === 129
  if (observatory) {
    const x = -7.31,
      z = 1.124
    p.loop(6.411, x, z, 84.65, 102.71)
    p.loop(4.134, x, z, 48.89, 51.89)
    p.loop(1.18, x, z, 39.93, 39.93, 1)
    p.disc(x, z, 29.38)
    p.disc(x, z, 23.63, 1)
    p.disc(x, z, 20.91, -2)
    rays(p, x, z, 8, 13, 198, 3.964)
    cross(p, x, z, 151, 158, 6.797)
    p.landmark('observatory', x, z, 34.63)
    for (let j = 0; j < 8; j++) {
      const a = ((j + 0.5) * tau) / 8
      p.disc(x + 70.638 * cos(a), z + 75.512 * sin(a), 9.166)
      p.landmark('planet', x + 70.638 * cos(a), z + 75.512 * sin(a), 6.11, 6.11, -a - PI * 0.5, j)
      p.road(3.4, [x + 46.343 * cos(a), z + 46.448 * sin(a)], [x + 99.648 * cos(a), z + 112.56 * sin(a)])
      for (let k of both) {
        const az = a + k * 0.167
        p.tree(x + 32.763 * cos(az), z + 32.763 * sin(az), 1, 16.371, 8.73)
        p.align('lamp', x + 45.16 * cos(az), z + 47.79 * sin(az))
        p.tree(x + 78.544 * cos(az), z + 95.17 * sin(az), 0, 16.64, 11.44)
      }
    }
    return
  }
  // Orchard, potting sheds and vegetable gardens on the eastern slope.
  p.lane(5.614, sweeping([-77, -135], [89, -73], [-53, -67], [1, 10]))
  p.lane(5.614, sweeping([1, 10], [33, 72], [-13, 45], [41, 148]))
  p.lane(3.841, sweeping([73, -148], [86, -19], [-60, 42], [-45, 144]))
  p.lane(3.586, sweeping([-92, -112], [-9, -87], [38, -79], [101, 39]))
  p.lane(4.561, sweeping([-108, 31], [5, -44], [28, 93], [117, 73]))
  p.road(3.436, [-31, 21], [-31, -153])
  p.road(3.141, [-78, -42], [43, -42], [75, -12])
  for (let i = 0; i < 4; i++) {
    let x = 19 + i * 12.47
    p.square(x, -91, 10.329, 41.76, 0.726)
    p.landmark('glasshouse', x, -91, 8.15, 33.948, 0, i)
    p.road(2.771, [x - 5.784, -149], [x - 5.784, -68])
  }
  p.road(4.133, [6.175, -68], [78, -68])
  p.road(3.837, [6.175, -111], [91, -111])
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      p.tree(12.653 + i * 9.174, -54.121 + j * 8.143, 2, 6.71 + (j % 3) * 0.41, 5.36)
    }
  p.landmark('depot', -33.86, 80.665, 12.51, 12.474, PI * 0.5, 0)
  p.disc(-33.86, 80.665, 11.518)
}
function island(p) {
  p.disc(0, 0, 8.604)
  p.loop(1.516, 0, 0, 15.761, 15.761, 1)
  p.landmark(p.id === 155 ? 'statue' : 'column', 0, 0, 9.213)
  for (let j = 0; j < 9; j++) {
    const a = (tau * j) / 9
    p.tree(11.917 * cos(a), 11.917 * sin(a), 1, 10.126, 6.132)
  }
}
const draw = {
  2: basin,
  15: iron,
  23: west,
  24: west,
  31: iron,
  43: square,
  50: glass,
  59: pocket,
  68: field,
  73: square,
  86: colonnade,
  87: north,
  89: exchange,
  90: colonnade,
  96: square,
  106: triumph,
  121: pocket,
  129: east,
  145: east,
  149: field,
  155: island,
  156: island,
}
export function drawPlot(p) {
  draw[p.id](p)
}
