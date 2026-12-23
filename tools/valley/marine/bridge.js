// Fixed hardware is occluded in the hull casting. The wheel and
// throttle have their own castings, articulated about their spindles.
import {
  Shed,
  F,
  X,
  Y,
  Z,
  mul,
  plus,
  add,
  norm,
  sin,
  cos,
  TAU,
  sides,
  soft,
  list,
  at,
  nickel,
  steel,
  navy,
  lead,
  black,
  indigo,
  teak,
  deep,
  gold,
  brass,
  red,
  white,
} from './draw.js'
import { helmHub as hub, helmTilt } from '../../../src/helmPose.js'
import { plotPoint as pt, swivelAt, throttleGrip } from '../../../src/valley/keel/pattern.js'

const seat = 0xe1d6c2
const up = norm([0, 1, -0.367]),
  face = norm([0, 0.367, 1])
const axis = [0, -sin(helmTilt), cos(helmTilt)]
const x = hub[0]
function chair(B) {
  // Anodised pedestal, extending ram, split clamp and locking lever.
  B.turn(
    [x, 0.332, 0.243],
    Y,
    [
      [0, 0.149],
      [0.009, 0.148],
      [0.016, 0.124],
      [0.033, 0.071],
      [0.069, 0.062],
      [0.262, 0.062],
      [0.267, 0.077, black, F.tyre],
      [0.293, 0.077],
      [0.295, 0.049],
      [0.414, 0.046],
      [0.427, 0.113],
      [0.45, 0.113],
    ],
    steel,
    F.chrome,
    21,
  )
  B.round([x, 0.824, 0.249], [0.298, 0.079, 0.274], 0.32, indigo, F.hide)
  B.round([x, 0.879, 0.23], [0.301, 0.079, 0.257], 0.4, seat, F.hide)
  B.round([x, 1.076, 0.468], [0.302, 0.367, 0.074], 0.41, seat, F.hide)
  B.detail(1, () => {
    for (let j = -2; j <= 2; j++) {
      const a = x + j * 0.093,
        b = 0.012 * cos(j * 0.732)
      B.round([a, 0.922, 0.236], [0.048, 0.038, 0.208 + b], 0.51, seat, F.hide, 16, 6)
      B.round([a, 1.168, 0.407 - b], [0.048, 0.232, 0.034], 0.513, seat, F.hide, 16, 8)
    }
    for (let k of sides) {
      B.round([x + 0.264 * k, 1.166, 0.449], [0.047, 0.26, 0.085], 0.427, indigo, F.hide, 16, 9)
      B.rod([x + k * 0.239, 0.781, 0.254], [x + k * 0.239, 0.882, 0.46], 0.027, steel, F.chrome, 14)
      B.rod([x + k * 0.239, 0.882, 0.46], [x + k * 0.238, 1.266, 0.49], 0.027, steel, F.chrome, 14)
      B.rod([x + 0.19 * k, 0.768, 0.27], [x, 0.768, 0.27], 0.021, lead, F.iron, 12)
    }
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8
      B.screw([x + 0.128 * cos(a), 0.347, 0.243 + 0.128 * sin(a)], 0.012, Y, nickel, F.chrome, j * 0.71)
    }
    B.rod([x, 0.621, 0.24], [x + 0.169, 0.628, 0.139], 0.009, steel, F.chrome, 10)
    B.round([x + 0.183, 0.628, 0.132], [0.031, 0.019, 0.019], 0.739, black, F.tyre, 12, 7)
    B.rope(
      list(43, (t) => [
        x + 0.299 * soft(cos(t * TAU), 0.397),
        0.853,
        0.252 + 0.261 * soft(sin(t * TAU), 0.336),
      ]),
      0.0042,
      brass,
      F.stitch,
      6,
    )
  })
}
function shaft(B) {
  B.turn(
    hub,
    axis,
    [
      [-0.329, 0.075],
      [-0.271, 0.077],
      [-0.26, 0.084, nickel, F.chrome],
      [-0.249, 0.071],
      [-0.221, 0.066],
      [-0.207, 0.056, lead, F.iron],
      [-0.126, 0.054, nickel, F.chrome],
      [-0.116, 0.06],
      [-0.111, 0.058],
      [-0.106, 0.06],
      [-0.097, 0.058],
      [-0.094, 0.049, brass, F.bronze],
      [-0.088, 0.046],
      [-0.046, 0.045, nickel, F.chrome],
      [-0.034, 0.039],
    ],
    black,
    F.tyre,
    32,
  )
  for (let j = 0; j < 4; j++) {
    const d = -0.199 + j * 0.017
    B.turn(
      hub,
      axis,
      [
        [d, 0.054],
        [d + 0.003, 0.058],
        [d + 0.011, 0.059],
        [d + 0.014, 0.055],
      ],
      deep,
      F.tyre,
      22,
    )
  }
}
function plotter(B) {
  // The extrusion wraps the electronics. Pips on the keys are physically
  // raised so they still catch a little deck light with the plotter off.
  const shell = 0x263639
  const radius = 0.0246
  function flange(a, b, c, m) {
    // Each face of the rectangular lip and each quarter circle sampled
    // separately. No lost corners or slanted strips crossing the display.
    const point = (k, t, w) => {
      const [x, y, z] = w
      const phase = ((k + t) * TAU) / 4
      return pt(
        x * (k === 0 || k === 3 ? 1 : -1) + radius * cos(phase),
        y * (k < 2 ? 1 : -1) + radius * sin(phase),
        z,
      )
    }
    for (let k = 0; k < 4; k++) {
      B.patch(9, 1, (u, v) => point(k, u, v ? b : a), c, m)
      B.patch(1, 1, (u, v) => point(u ? (k + 1) % 4 : k, 1 - u, v ? b : a), c, m)
    }
  }
  const stack = [
    [0.193, 0.106, -0.071],
    [0.214, 0.125, -0.058],
    [0.22, 0.128, -0.042],
    [0.22, 0.128, -0.013],
    [0.218, 0.126, -0.011],
    [0.22, 0.128, -0.009],
    [0.219, 0.127, 0.001],
    [0.214, 0.126, 0.008],
    [0.207, 0.118, 0.011],
    [0.188, 0.103, 0.011],
    [0.184, 0.099, 0.006],
  ]
  for (let i = 1; i < stack.length; i++)
    flange(
      stack[i - 1],
      stack[i],
      [lead, deep, shell, black, lead, shell, black, shell, deep, 0x0e191e][i - 1],
      i < 3 || i === 9 ? F.iron : F.tyre,
    )
  B.plate(pt(0, 0, -0.064), mul(X, 0.419), mul(up, 0.26), F.tyre, black)
  B.plate(pt(0, 0, -0.001), mul(X, 0.419), mul(up, 0.26), F.tyre, black)
  for (const k of sides) {
    const y = 0.125 * k
    for (const s of sides) B.screw(pt(0.211 * s, y, 0.011), 0.0042, face, steel, F.chrome, k * s * 0.5)
    B.rod(pt(0.171 * k, -0.13, -0.039), [0.32 + 0.171 * k, 0.868, -0.578], 0.019, steel, F.chrome, 11)
    B.turn(
      pt(0.21 * k, 0.025, -0.029),
      mul(X, k),
      [
        [0, 0.023],
        [0.059, 0.024],
        [0.061, 0.021],
        [0.066, 0.021, indigo, F.enamel],
        [0.067, 0],
      ],
      black,
      F.tyre,
      11,
    )
    B.rod(pt(0.259 * k, 0.025, -0.029), pt(0.259 * k, -0.128, -0.029), 0.009, lead, F.iron, 11)
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.0471
    B.turn(
      pt(x, -0.136, 0.01),
      face,
      [
        [0, 0.0096],
        [0.004, 0.0094],
        [0.0056, 0.0081],
        [0.0056, 0, j === 3 ? red : 0x485a5d, F.ink],
      ],
      black,
      F.tyre,
      16,
    )
    const a = pt(x, -0.136, 0.0159)
    B.plate(a, mul(X, 0.0079), mul(up, 0.0016), F.ink, nickel)
    if (j === 2 || j === 3) B.plate(plus(a, face, 0.00018), mul(X, 0.0016), mul(up, 0.006), F.ink, nickel)
  }
  B.rod(pt(-0.224, 0.088, 0.01), pt(-0.224, 0.088, 0.012), 0.003, 0x54baa3, F.glow, 10)
  for (let j = -4; j <= 4; j++) {
    B.rod(pt(0.218, 0.043 + j * 0.009, 0.011), pt(0.23, 0.043 + j * 0.009, 0.011), 0.002, black, F.tyre, 7)
  }
}
function quadrant(B) {
  const [x, y, z] = swivelAt
  const a = x - 0.031
  // A throttle mounted on the starboard gunwale was 38 cm beyond
  // the skipper's reach. Take the linkage through this centre locker.
  B.round([a, 0.529, 0.072], [0.137, 0.197, 0.356], 0.224, 0xe2d6c5, F.hide, 38, 16)
  B.round([a, 0.706, 0.072], [0.144, 0.021, 0.358], 0.198, indigo, F.tyre, 32, 9)
  B.round([a, 0.728, 0.069], [0.147, 0.019, 0.357], 0.207, teak, F.teak, 38, 12)
  B.round([a, 0.773, 0.306], [0.134, 0.05, 0.112], 0.343, seat, F.hide, 27, 13)
  B.rope(
    list(42, (t) => [a + 0.133 * soft(cos(t * TAU), 0.39), 0.772, 0.306 + 0.111 * soft(sin(t * TAU), 0.4)]),
    0.0044,
    brass,
    F.stitch,
    7,
  )
  for (let s of sides) {
    B.rod([a + 0.112 * s, 0.704, 0.303], [a + 0.112 * s, 0.726, 0.172], 0.008, lead, F.chrome, 7)
    B.rod([a + 0.112 * s, 0.726, 0.172], [a + 0.112 * s, 0.77, 0.232], 0.0095, steel, F.chrome, 9)
    B.screw([a + 0.119 * s, 0.749, 0.127], 0.007, Y, nickel, F.chrome, 1.2 * s + 0.18)
  }
  B.turn(
    [a - 0.019, 0.747, 0.067],
    Y,
    [
      [0, 0.068],
      [0.012, 0.07],
      [0.016, 0.063],
      [0.012, 0.059, black, F.tyre],
      [0.011, 0, black, F.tyre],
    ],
    steel,
    F.chrome,
    28,
  )
  B.rod([a - 0.019, 0.7585, 0.067], [a - 0.019, 0.76, 0.067], 0.049, deep, F.tyre, 23)
  B.round([x - 0.019, y + 0.001, z], [0.106, 0.049, 0.124], 0.29, navy, F.ink, 25, 12)
  B.round([x - 0.019, y + 0.038, z], [0.106, 0.014, 0.124], 0.282, nickel, F.chrome, 24, 9)
  B.round([x, y + 0.052, z], [0.031, 0.005, 0.074], 0.216, lead, F.iron, 28, 9)
  B.round([x, y + 0.054, z], [0.024, 0.005, 0.068], 0.211, black, F.tyre, 26, 7)
  for (let k of sides) {
    for (let j = -3; j <= 3; j++) {
      B.box(
        x + 0.044 * k,
        y + 0.052,
        z - 0.017 * j,
        j ? 0.012 : 0.02,
        0.0026,
        j ? 0.0027 : 0.004,
        j ? black : red,
        F.enamel,
      )
    }
    for (let i of sides)
      B.screw([x - 0.018 + 0.081 * k, y + 0.051, z + 0.093 * i], 0.006, Y, steel, F.chrome, k * i * 0.74)
  }
  // Safety switch with the coiled lanyard hanging over the starboard lip.
  B.turn(
    [a + 0.136, 0.676, -0.064],
    X,
    [
      [-0.013, 0.019],
      [0.008, 0.024],
      [0.013, 0.017],
      [0.021, 0.013, red, F.enamel],
      [0.021, 0, red, F.enamel],
    ],
    steel,
    F.chrome,
  )
  const key = [a + 0.16, 0.675, -0.065]
  B.rod(key, plus(key, X, 0.019), 0.005, red, F.tyre)
  const cable = list(82, (t) => [
    a + 0.178 + 0.012 * cos(t * TAU * 7),
    0.675 - 0.194 * t,
    -0.065 + 0.012 * sin(t * TAU * 7),
  ])
  B.rope(cable, 0.0034, 0xc1431b, F.tyre, 7, Y)
  B.rod(plus(key, X, 0.018), cable[0], 0.0038, red, F.tyre, 6)
  const end = cable.at(-1)
  B.rod(end, at(end, -0.036), 0.004, 0xc1431b, F.tyre, 7)
  B.rope(
    list(15, (t) => [end[0], end[1] - 0.046 + 0.01 * cos(t * TAU), end[2] + 0.009 * sin(t * TAU)]),
    0.0027,
    steel,
    F.chrome,
    6,
    X,
  )
  B.round(at(end, -0.066), [0.005, 0.014, 0.01], 0.277, lead, F.iron, 8, 4)
}
function transom(B) {
  for (const k of sides) {
    B.rod([k * 0.847, 0.78, 2.291], [k * 0.847, 0.075, 2.291], 0.028, nickel, F.chrome, 12)
    B.rod([k * 0.43, 0.79, 2.286], [k * 0.827, 0.79, 2.286], 0.027, steel, F.chrome, 12)
    B.rod([k * 0.683, 0.824, 2.153], [k * 0.683, 1.024, 2.153], 0.019, steel, F.chrome, 10)
    B.turn(
      [k * 0.683, 1.017, 2.153],
      Y,
      [
        [0, 0.021],
        [0.01, 0.041],
        [0.028, 0.041, white, F.glow],
        [0.035, 0.039],
        [0.037, 0],
      ],
      nickel,
      F.chrome,
      14,
    )
    B.box(k * 0.648, 0.529, 2.278, 0.406, 0.216, 0.04, brass, F.bronze)
    for (let u of sides)
      for (let v of sides)
        B.screw([k * 0.648 + 0.195 * u, 0.529 + v * 0.098, 2.298], 0.0062, Z, nickel, F.chrome, k * v)
    B.turn(
      [k * 0.418, 0.925, 2.227],
      Z,
      [
        [-0.084, 0.054],
        [0.047, 0.047],
        [0.056, 0.036, nickel, F.chrome],
        [0.068, 0.029, white, F.glow],
        [0.076, 0.021, white, F.glow],
        [0.081, 0, white, F.glow],
      ],
      deep,
      F.iron,
      16,
    )
  }
}
export function bridge(B) {
  chair(B)
  B.detail(1, () => {
    shaft(B)
    quadrant(B)
    transom(B)
    plotter(B)
    B.turn(
      [0.46, 1.27, -0.78],
      Y,
      [
        [0, 0.074],
        [0.014, 0.074],
        [0.017, 0.068],
        [0.017, 0.061],
        [0.002, 0.061, black, F.tyre],
      ],
      brass,
      F.bronze,
      37,
    )
    B.rod([0.46, 1.28, -0.852], [0.46, 1.295, -0.852], 0.0029, 0xff794a, F.glow, 8)
  })
}
export function throttle() {
  const B = new Shed()
  B.rod([0, 0.046, 0], [0, 0.208, 0], 0.014, nickel, F.chrome, 21, 0.011)
  B.round([0, 0.076, 0], [0.019, 0.033, 0.019], 0.412, black, F.tyre, 18, 9)
  for (let j = 0; j < 4; j++) {
    const a = 0.069 + j * 0.011
    B.turn(
      [0, a, 0],
      Y,
      [
        [0, 0.019],
        [0.003, 0.024],
        [0.008, 0.024],
        [0.009, 0.019],
      ],
      lead,
      F.tyre,
      19,
    )
  }
  B.turn(
    [0, 0.206, 0],
    Y,
    [
      [-0.029, 0.012],
      [-0.026, 0.016],
      [-0.022, 0.017],
      [0, 0.02],
      [0.016, 0.017],
      [0.017, 0],
    ],
    steel,
    F.chrome,
    16,
  )
  const grip = [throttleGrip[0], throttleGrip[1], 0]
  for (let s of sides) {
    const end = s > 0 ? 0.086 : 0.067
    B.turn(
      grip,
      mul(X, s),
      [
        [0, 0.0186],
        [0.031, 0.018],
        [0.047, 0.0183],
        [0.054, 0.0196],
        [0.056, 0.0199, s === 1 ? brass : nickel, F.bronze],
        [0.058, 0.0205, black, F.tyre],
        [0.062, 0.022, nickel, F.chrome],
        [end, 0.022, steel, F.chrome],
        [end + 0.004, 0.019, steel, F.chrome],
        [end + 0.004, 0.012, black, F.tyre],
        [end + 0.008, 0.01, s > 0 ? gold : red, F.enamel],
        [end + 0.009, 0, s > 0 ? gold : red, F.enamel],
      ],
      teak,
      F.oak,
      26,
    )
  }
  return B.made()
}
