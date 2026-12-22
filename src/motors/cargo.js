// Utility box. The outside lip of the tray shares the cab, sides and
// tailgate vertices. A pressed insert extends down to the loading floor.
// The roll at each wheel sits over the same round well as the body.
import {
  blend,
  bead,
  seq,
  sin,
  cos,
  PI,
  abs,
  max,
  mix,
  sides,
  white,
  paint,
  metal,
  rubber,
  trim,
  polished,
} from './form.js'
import { plate } from './nose.js'
import { pierce, rolled } from './pierce.js'

const floor = 0.627,
  centre = -1.477,
  depth = 0.667,
  width = 0.759
const liner = 0x303236
export function pickupBed(d) {
  const { B, fine, rails, deck, join, rear, side } = d
  const points = []
  const longSide = seq(fine ? 32 : 12, -join, rear)
  for (const q of rails.slice(0, -1)) {
    const p = deck(-join, q)
    points.push([p, p[0] / deck(-join, 1)[0], -1])
  }
  for (const z of longSide.slice(0, -1)) {
    const p = deck(z, 1)
    points.push([p, 1, (2 * (z + join)) / (rear + join) - 1])
  }
  for (const q of rails.slice(1).reverse()) {
    const p = deck(rear, q)
    points.push([p, p[0] / deck(rear, 1)[0], 1])
  }
  for (const z of longSide.slice(1).reverse()) {
    const p = deck(z, -1)
    points.push([p, -1, (2 * (z + join)) / (rear + join) - 1])
  }
  points.push(points[0])
  const rim = points.map(([p, x, y]) => {
    const [u, v] = rolled(x, y, 0.083, 0.086)
    return [p, [width * u, 1.162 + 0.009 * v + 0.009 * (1 - v * v), centre + depth * v]]
  })
  const edges = points.map((x, i) => i)
  const wheelCover = (z) => floor + 0.014 + 0.256 * Math.pow(max(0, 1 - ((z + 1.44) / 0.581) ** 4), 1.54)
  const cross = (spec, colour, id) => {
    B.patch(
      edges,
      spec.map((_, k) => k),
      (i, k) => {
        const [t, h, wall] = spec[k],
          [p, q] = rim[i]
        const a = blend(p, q, t)
        if (wall) {
          // Exactly the same side samples as the shoulder on the well.
          a[2] = q[2]
          a[1] = wall - floor + wheelCover(q[2]) - 0.016
        } else a[1] += h
        return a
      },
      colour,
      id,
      true,
    )
  }
  cross(
    fine
      ? [
          [0, 0],
          [0.22, 0.002],
          [0.64, 0.001],
          [1, 0],
        ]
      : [
          [0, 0],
          [1, 0],
        ],
    white,
    paint,
  )
  cross(
    fine
      ? [
          [0.088, 0.001],
          [0.123, 0.011],
          [0.201, 0.015],
          [0.944, 0.011],
          [1, 0.006],
          [1.021, -0.005],
          [1.018, -0.028],
        ]
      : [
          [0.1, 0.006],
          [1.018, 0.007],
          [1.018, -0.028],
        ],
    trim,
    60,
  )
  cross(
    [
      [1.018, -0.028],
      [1, -0.064],
      [1, 0, floor + 0.026],
      [1.033, 0, floor],
    ],
    liner,
    149,
  )
  // A sealed box protects the wheel wells. Sloped sides include the
  // shallow gutter under the removable liner. Press marks run lengthwise.
  B.quad(
    [-0.546, floor, centre - depth],
    [0.546, floor, centre - depth],
    [0.546, floor, centre + depth],
    [-0.546, floor, centre + depth],
    0x252728,
    149,
  )
  for (const s of sides) {
    const span = fine ? [0, 0.098, 0.764, 0.872, 0.927, 0.974, 1] : [0, 0.832, 1]
    const cover = fine
      ? [
          [0, 0.967],
          [0.053, 0.99],
          [0.125, 1],
          [0.842, 1],
          [0.92, 0.976],
          [0.981, 0.942],
          [1, 0.897],
        ]
      : [
          [0, 0.989],
          [1, 0.956],
        ]
    const stations = seq(longSide.length - 1, centre - depth, centre + depth)
    const profile = (u, j) => {
      const [q, h] = cover[j]
      return [s * (0.76 - q * 0.199), mix(floor, wheelCover(u), h), u]
    }
    const arc = stations
    B.patch(
      arc,
      cover.map((_, i) => i),
      profile,
      liner,
      149,
    )
    B.patch(
      arc,
      span,
      (u, v) => blend(profile(u, cover.length - 1), [s * 0.546, floor, u], v),
      0x2c3032,
      149,
    )
    if (!fine) continue
    // A side rail with countersunk cleats and tether rings.
    B.bar(s * 0.749, 1.056, centre, 0.016, 0.061, 1.223, 0x1d2022, 149)
    for (const t of [-0.023, 0.023])
      B.rod(
        [s * 0.736, 1.056 + t, centre - 0.612],
        [s * 0.736, 1.056 + t, centre + 0.612],
        0.0054,
        0x7e8382,
        metal,
        6,
      )
    for (const z of [-2.01, -1.47, -0.954]) {
      B.bar(s * 0.737, 1.055, z, 0.032, 0.083, 0.074, rubber)
      const loop = seq(12).map((t) => [
        s * (0.714 - 0.049 * sin(PI * t)),
        1.054 - 0.028 * sin(PI * t),
        z + 0.021 * cos(t * PI),
      ])
      bead(B, loop, 0.0057, 0x949494, metal, 7)
      for (const h of [-0.027, 0.027])
        B.oval(s * 0.719, 1.055 + h, z, 0.004, 0.005, 0.005, 0x8d8a80, metal, 7, 4)
    }
    // Separation between cab and bed, finished short of the wheel opening.
    const joint = seq(24).map((t) => side(s, -0.674 + 0.017 * t, t, 0.002))
    bead(B, joint, 0.0044, 0x1f1f1f, 0, 5, [s, 0, 0])
    for (const z of [-0.866, -2.038]) {
      const y = z < -1.7 ? 1.166 : 1.178
      B.bar(s * 0.805, y, z, 0.052, 0.009, 0.08, rubber)
      B.bar(s * 0.805, y + 0.002, z, 0.034, 0.008, 0.063, 0x161516, 0)
    }
  }
  if (!fine) return
  const ribs = [
    [-0.027, 0],
    [-0.022, 0.011],
    [-0.017, 0.014],
    [0.017, 0.014],
    [0.022, 0.011],
    [0.027, 0],
  ]
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.0714
    B.patch(
      [0, 0.019, 0.057, 0.939, 0.985, 1],
      ribs.map((_, j) => j),
      (t, j) => {
        const [a, h] = ribs[j]
        return [x + a, floor + 0.0008 + h * Math.min(1, t * 37, (1 - t) * 29), centre + 0.614 * (t * 2 - 1)]
      },
      0x383a3b,
      149,
    )
    for (const s of sides) {
      const z = centre + s * depth
      B.patch(
        [0, 0.104, 0.961, 1],
        ribs.map((_, j) => j),
        (t, j) => {
          const [a, h] = ribs[j]
          return [x + a, 0.675 + 0.351 * t, z - s * (0.001 + h * Math.min(1, t * 11, (1 - t) * 12))]
        },
        0x343739,
        149,
      )
    }
  }
  // High-mounted stop light and cargo lamps at the back edge of the cab.
  const p = d.screen(-1, 0, 0.964)
  const y = p[1],
    z = p[2]
  B.bar(0, y, z - 0.009, 0.398, 0.051, 0.059, rubber, 60)
  for (const s of sides) B.bar(s * 0.16, y, z - 0.039, 0.061, 0.033, 0.013, 0xa9a59d, polished)
  B.bar(0, y, z - 0.042, 0.236, 0.027, 0.011, 0x9e1113, 128)
}

function stack(d, bowl) {
  const { B, G, fine } = d
  const { pt, inset, ring } = bowl
  ring(
    [
      [1, 1, 0],
      [0.984, 0.992, 0.004],
      [0.94, 0.959, 0.001],
      [0.895, 0.951, -0.042],
    ],
    0x20212a,
    60,
  )
  inset(0.914, 0.955, -0.041, 0x411b16, 0, 8)
  for (const [y, h, id, col] of [
    [0.538, 0.358, 128, 0xc82520],
    [-0.109, 0.217, 57, 0x9f5c36],
    [-0.698, 0.255, 130, 0xbb1813],
  ]) {
    // The raised surrounds wrap each prism and return to the reflector.
    const at = (a, x, t) => {
      const [u, v] = rolled(x * a, t * a, 0.52, 0.41)
      return [0.81 * u, y + h * v]
    }
    if (!fine) {
      B.patch(4, 2, (u, v) => pt(...at(0.94, u * 2 - 1, v * 2 - 1), -0.001), col, id)
      continue
    }
    const rim = []
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 10; k++) {
        const s = k / 5 - 1
        rim.push(
          [
            [s, -1],
            [1, s],
            [-s, 1],
            [-1, -s],
          ][i],
        )
      }
    rim.push(rim[0])
    const prism = (profile, c, index) => {
      B.patch(
        rim.map((_, i) => i),
        profile.map((_, i) => i),
        (i, j) => {
          const [a, z] = profile[j]
          return pt(...at(a, ...rim[i]), z)
        },
        c,
        index,
        true,
      )
    }
    prism(
      [
        [1.07, -0.028],
        [1, 0.001],
        [0.92, 0.003],
        [0.868, -0.003],
      ],
      0x777170,
      53,
    )
    prism(
      [
        [0.923, 0.001],
        [0.771, -0.002],
        [0.627, -0.016],
        [0.581, -0.023],
      ],
      col,
      id,
    )
    B.patch(10, 6, (u, v) => pt(...at(0.647, u * 2 - 1, v * 2 - 1), -0.026), col, id)
    const [x, k, z] = pt(0, y, -0.027)
    B.oval(x, k, z, 0.034, 0.043, 0.018, col, id, 10, 7)
    for (let n = -4; n <= 4; n++) {
      const t = n * 0.146
      B.patch(
        4,
        1,
        (u, v) => pt(0.96 * (u - 0.5), y + h * (t + v * 0.047), -0.005 + 0.003 * v),
        0x89817b,
        121,
      )
    }
  }
  if (fine) {
    inset(0.996, 0.994, 0.008, 0xae1418, 127, 14, 0.022, G)
    B.patch(7, 2, (u, t) => pt(u * 1.578 - 0.789, -0.424 + 0.093 * t, -0.007), 0xb4b3ab, 53)
    B.patch(7, 1, (u, t) => pt(u * 1.672 - 0.836, -0.428 + 0.013 * t, 0.018), 0x221e18, 121)
  }
}
function gate(d, bowl) {
  const { B, fine, fascia, variant } = d
  const { pt, inset, ring } = bowl
  ring(
    [
      [1, 1, 0],
      [0.961, 0.913, -0.0014],
      [0.935, 0.849, -0.008],
      [0.875, 0.767, -0.048],
    ],
    0x19191b,
  )
  inset(0.882, 0.773, -0.047, 0x151619, 60, 11)
  B.patch(
    fine ? 12 : 5,
    3,
    (t, v) => pt(1.662 * (t - 0.5), 0.316 * v + 0.237, 0.012 + 0.009 * sin(v * PI)),
    0x494846,
    60,
  )
  if (!fine) return
  B.patch(14, 1, (t, v) => pt(1.663 * (t - 0.5), 0.049 * v + 0.278, 0.023), 0x969598, metal)
  const [x, y, z] = pt(-0.728, -0.344, 0.009)
  B.oval(x, y, z, 0.0145, 0.0145, 0.0076, 0x757579, 53)
  B.oval(x, y, z - 0.005, 0.009, 0.009, 0.004, 0x181c21, 60)
  const at = (q, t, h = 0.0019) => fascia(-1, q, t, h)
  const badge = (u, t) => at((1 - 2 * u) * 0.262, 0.474 + 0.146 * t, 0.011)
  B.patch(24, 5, badge, 0x696a70, 136 + variant)
  for (const s of sides) {
    const points = seq(18, 1, 0.82)
      .map((v) => d.face(-1, 0.568 * s, v, 0.004))
      .concat(seq(15, 0.906, 0.343).map((v) => at(0.568 * s, v, 0.003)))
    for (let j = 1; j <= 6; j++) {
      const a = (j * PI) / 12
      points.push(at(s * (0.542 + 0.026 * cos(a)), 0.343 - 0.039 * sin(a)))
    }
    bead(B, points, 0.0039, rubber)
    B.patch(6, 4, (u, v) => at(s * (0.417 + u * 0.089), 0.339 + 0.027 * v, 0.009), 0x494c4b, polished)
  }
  bead(
    B,
    seq(33, -0.542, 0.542).map((q) => at(q, 0.304)),
    0.004,
    rubber,
  )
  for (const t of [0.393, 0.667]) {
    B.patch(
      38,
      2,
      (u, v) => at((2 * u - 1) * 0.529, t + 0.018 * v, 0.001 + 0.005 * sin(PI * v)),
      white,
      paint,
    )
  }
}
function workStep(d) {
  const { B, fine, rails, fascia } = d
  // Rolled steel step with rubber undercut, reflectors, hitch and parking sensors.
  const at = (x, t, h) => fascia(-1, x, t, h)
  const cap = fine
    ? [
        [0.001, 0.001],
        [0.068, 0.004],
        [0.091, 0.018],
        [0.094, 0.172],
        [0.084, 0.234],
        [0.057, 0.267],
        [0.001, 0.266],
        [-0.009, 0.258],
      ]
    : [
        [0.001, 0.001],
        [0.079, 0.022],
        [0.079, 0.22],
        [0.001, 0.268],
      ]
  B.patch(
    rails,
    cap.map((_, i) => i),
    (q, i) => {
      const [h, t] = cap[i]
      return at(q, t, h * (1 - 0.696 * q ** 4))
    },
    0x353637,
    60,
  )
  const [_, py, pz] = at(0, 0.141, 0.124)
  plate(d, -1, py, pz, 0.423)
  for (const s of sides) {
    B.patch(
      fine ? 22 : 5,
      2,
      (u, v) =>
        at(
          s * (0.239 + 0.625 * u),
          0.031 + 0.128 * v,
          0.099 * (1 - 0.696 * (0.239 + 0.625 * u) ** 4) + 0.009 * sin(PI * v),
        ),
      0x92908d,
      53,
    )
    if (!fine) continue
    B.patch(
      10,
      2,
      (u, v) => at(s * (0.549 + 0.17 * u), 0.191 + 0.031 * v, 0.086 - 0.012 * u),
      0x841614,
      130,
    )
    for (const q of [0.334, 0.77]) {
      const [x, y, z] = at(s * q, 0.091, 0.108 * (1 - q ** 4 * 0.696))
      B.oval(x, y, z, 0.021, 0.021, 0.012, rubber, 60, 10, 6)
      B.oval(x, y, z - 0.008, 0.014, 0.014, 0.008, 0x717273, polished, 8, 5)
    }
    for (let i = 0; i < 3; i++)
      B.patch(18, 1, (u, v) => at(s * (0.207 + 0.497 * u), 0.269, 0.011 + i * 0.014 + 0.009 * v), rubber)
    const [x, y, z] = at(s * 0.226, 0.211, 0.101)
    B.bar(x, y, z, 0.019, 0.064, 0.02, rubber)
    B.bar(x - s * 0.009, y, z, 0.01, 0.047, 0.011, 0xc5ba97, 63)
  }
  if (!fine) return
  const z = at(0, 0, 0.135)[2]
  B.bar(0, 0.193, z + 0.136, 0.215, 0.085, 0.142, 0x212223)
  B.bar(0, 0.162, z + 0.091, 0.083, 0.079, 0.179, 0x262a30)
  B.bar(0, 0.162, z, 0.096, 0.093, 0.013, 0x373837)
  B.bar(0, 0.162, z - 0.007, 0.069, 0.067, 0.003, 0x0c0d0e)
  for (const s of sides) {
    const shackle = seq(12).map((t) => [
      s * (0.079 + 0.031 * cos(PI * t)),
      0.169 - 0.034 * sin(PI * t),
      z + 0.073,
    ])
    bead(B, shackle, 0.007, 0x555657, polished, 6)
  }
}
export function tailgate(d) {
  const { rails, face, heights, B } = d
  const q = rails.find((a) => a > 0.55)
  const opening = rails.filter((a) => abs(a) <= q)
  const end = rails.filter((a) => a >= q)
  const split = heights.find((a) => a >= 0.14)
  const top = heights.filter((a) => a >= split)
  const low = heights.filter((a) => a <= split)
  B.patch(rails, low, (q, v) => face(-1, q, v), white, paint)
  const latch = (x, y) => [0.122 * x, 0.837 + 0.057 * y]
  gate(d, pierce(d, -1, opening, top, latch, 0.219, 0.52))
  for (const s of sides) {
    const lamp = (x, y) => [s * (0.765 + x * 0.128 + y * 0.011), 0.62 + y * 0.271]
    stack(
      d,
      pierce(
        d,
        -1,
        end.map((a) => a * s),
        top,
        lamp,
        0.347,
        0.118,
      ),
    )
  }
  workStep(d)
}
