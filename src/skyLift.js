import { Batch } from './batch.js'
import { info } from './decks.js'
import { south } from './south.js'
import {
  rim,
  shell,
  milk,
  blue,
  slate,
  enamel,
  carbon,
  soot,
  amber,
  ice,
  copper,
  orange,
  nickel,
  brass,
} from './shuttle.js'

const { PI } = Math
const sides = [-1, 1]

function lobby(b, y) {
  const h = -0.194
  b.origin(0, y, -south.offset)
  // A slightly sloped verge at the west edge meets the road shoulder.
  b.box(-3.495, -0.66, -1.61, 24.417, 0.94, 15.381, slate, 2)
  for (let side of sides) {
    b.box(-9.181, h + 0.012, -3.8 + side * 1.924, 12.675, 0.022, 0.129, amber, 6)
    b.box(-9.228, h + 0.012, -3.8 + side * 1.751, 12.431, 0.022, 0.042, milk, 5)
    b.box(side * 6.9, 2.713, 1.11, 1.267, 5.814, 1.243, shell, 2)
    b.box(side * 6.9, 1.136, 0.46, 0.772, 2.623, 0.178, blue, 5)
    b.box(side * 6.9, 1.427, 0.362, 0.119, 2.677, 0.103, ice, 7)
    b.box(side * 6.9, 4.013, 0.411, 1.121, 2.967, 0.231, slate, 17)
    b.box(side * 6.9, 5.344, 1.112, 1.831, 0.449, 1.658, copper, 5)
    b.beam([side * 6.938, 3.895, 1.127], [side * 6.938, 5.446, -5.83], 0.278, slate, 5)
    b.beam([side * 6.938, 3.895, 1.127], [side * 6.938, 5.446, 4.329], 0.278, slate, 5)
    b.box(side * 5.359, 5.734, -1.426, 6.579, 0.328, 12.192, shell, 2)
    b.box(side * 5.39, 5.923, -1.426, 6.561, 0.123, 12.237, slate, 5)
    b.box(side * 5.388, 5.487, -2.637, 6.233, 0.278, 0.218, carbon, 5)
    b.box(side * 5.388, 5.336, -2.637, 6.19, 0.089, 0.117, ice, 7)
    for (let k of [-1, 1]) {
      b.box(side * 5.389, 5.694, -1.416 + k * 6.179, 6.639, 0.341, 0.157, carbon)
      b.box(side * 5.392, 5.598, -1.416 + k * 6.283, 6.647, 0.079, 0.057, amber, 6)
    }
  }
  b.box(0, 5.736, -4.794, 4.118, 0.348, 5.441, shell, 2)
  b.box(0, 5.93, -4.794, 4.11, 0.119, 5.45, slate, 5)
  b.box(0, 4.616, -5.611, 7.792, 1.748, 0.397, soot)
  b.quad(
    [3.761, 3.998, -5.828],
    [-3.761, 3.998, -5.828],
    [-3.761, 5.329, -5.828],
    [3.761, 5.329, -5.828],
    milk,
    37,
  )
  b.box(-8.617, 4.777, -1.64, 0.321, 1.468, 7.44, soot)
  b.quad(
    [-8.802, 4.163, -5.135],
    [-8.802, 4.163, 1.855],
    [-8.802, 5.413, 1.855],
    [-8.802, 5.413, -5.135],
    milk,
    37,
  )
  b.box(0, -0.202, 0, 4.18, 0.331, 3.58, carbon, 12)
  b.box(0, 1.702, 1.72, 4.007, 3.488, 0.34, blue, 17)
  b.box(0, 1.491, 1.491, 3.866, 2.962, 0.148, shell, 2)
  b.box(0, 1.49, 1.397, 0.054, 2.983, 0.056, slate, 5)
  b.box(0, 3.227, 1.38, 3.526, 0.104, 0.124, ice, 7)
  b.origin(0, 0, 0)
}

function transmission(b, y) {
  // Actual guide rails run the full height. A small number of intermediate
  // landings pass the car along the way. All stay clear of the entrance.
  b.origin(0, 0, -south.offset)
  const H = -y
  const rungs = 118
  for (const s of sides) {
    b.box(2.219 * s, y * 0.5, 0.438, 0.377, H + 6.19, 3.176, slate, 5)
    b.box(2.462 * s, y * 0.5, 0.49, 0.229, H + 6.08, 1.401, shell, 2)
    b.box(2.123 * s, y * 0.5, -1.356, 0.49, H + 6.08, 0.386, carbon, 5)
    b.box(2.133 * s, y * 0.5, -1.532, 0.253, H + 6.08, 0.173, brass, 5)
    b.box(2.246 * s, y * 0.5, 2.53, 0.717, H + 6.08, 1.216, enamel, 5)
    b.box(2.256 * s, y * 0.5, 3.062, 0.491, H + 6.08, 0.411, carbon)
    b.box(1.875 * s, y * 0.5, 1.58, 0.119, H + 6.09, 0.223, nickel, 5)
    b.box(2.606 * s, y * 0.5, 0.671, 0.091, H + 6.06, 0.28, ice, 7)
    b.box(1.403 * s, y * 0.5, 3.147, 0.36, H - 5.108, 0.29, nickel, 5)
    for (let k = 0; k < rungs; k++) {
      const h = y + (H * (k + 0.5)) / rungs
      b.box(2.416 * s, h, 1.057, 0.513, 1.129, 4.687, slate, 5)
      b.box(2.681 * s, h, 0.438, 0.117, 0.754, 3.117, orange, 5)
      if (k % 2 === 0) b.box(2.695 * s, h, -1.402, 0.186, 0.441, 0.281, 0xf44419, 23)
      if (k % 5 === 1) {
        b.box(3.017 * s, h - 1.48, 1.208, 1.458, 0.307, 5.041, carbon)
        b.box(3.352 * s, h + 0.318, 1.209, 0.197, 3.514, 4.866, enamel, 2)
        b.box(3.47 * s, h + 0.293, 1.21, 0.127, 2.311, 3.134, blue, 5)
        b.beam([2.392 * s, h - 5.037, 1.209], [3.489 * s, h - 1.522, 1.209], 0.322, shell, 5)
        b.box(3.479 * s, h - 1.604, 1.21, 0.239, 0.211, 4.921, amber, 6)
      }
    }
  }
  for (let k = 0; k < rungs * 2; k++) {
    const h = y + (H * (k + 0.5)) / (rungs * 2)
    b.beam([2.317, h - H / (rungs * 4), 2.456], [-2.317, h + H / (rungs * 4), 2.456], 0.29, slate)
    b.beam([-2.317, h - H / (rungs * 4), 2.667], [2.317, h + H / (rungs * 4), 2.667], 0.239, enamel, 5)
    b.box(0, h, 2.216, 4.49, 0.336, 0.346, nickel, 5)
    b.box(0, h, 2.02, 3.372, 0.181, 0.082, k % 5 === 0 ? amber : ice, k % 5 === 0 ? 6 : 7)
  }
  for (let s of sides) {
    b.box(2.127 * s, 1.673, 0.986, 0.367, 4.334, 4.71, shell, 2)
    b.box(2.149 * s, 3.097, -1.452, 0.423, 0.451, 0.297, amber, 6)
  }
  b.box(0, 4.019, 0.73, 5.26, 0.817, 4.981, carbon)
  b.box(0, 4.419, 0.73, 5.541, 0.37, 5.151, milk, 5)
  b.box(0, 3.899, -1.846, 4.711, 0.136, 0.027, ice, 7)
  b.box(0, 1.603, 2.797, 3.761, 2.676, 0.309, carbon, 24)
  for (let k = 0; k < 8; k++)
    b.box(0, 0.399 + k * 0.33, 2.939, 3.282, 0.307, 0.343, k > 0 && k < 7 ? slate : orange, 24)
  b.origin(0, 0, 0)
}
function anchors(b) {
  // Trusses transfer the load of the concourse to the pressure bulkhead.
  const dx = (x, h, d, s) => [s * x, h, d]
  const beam = (left, right, width, c) => b.beam(left, right, width, c, 5)
  for (let s of sides) {
    for (let k = 0; k < 4; k++) {
      const x = s * (4 + k * 12)
      if (k > 0) b.box(x, -2.663, 5.61, 2.411, 3.479, 57.734, enamel, 2)
      b.beam([x, -3.004, -22.837], [x, -17.667, 35.911], 1.434, carbon, 5)
      for (let j = 0; j < 4; j++) {
        const z = j * 13.129 - 18.431
        b.beam([x, -2.78, z], [x, -4.016 - j * 3.276, z], 0.804, shell, 5)
        b.beam([x, -2.769, z + 12.677], [x, -4.116 - j * 3.276, z], 0.73, nickel, 5)
      }
      b.box(x, -8.317, 35.674, 5.977, 22.176, 3.463, slate, 2)
      b.box(x, -8.317, 34.018, 4.882, 20.594, 0.923, carbon)
      b.box(x, -10.123, 33.516, 0.376, 8.917, 0.24, amber, 6)
      b.box(x, 2.121, 51.751, 7.684, 22.718, 34.779, enamel, 2)
    }
    b.box(s * 50.276, 4.231, 4.706, 1.58, 14.991, 55.188, slate, 2)
    b.box(s * 51.027, 3.924, 4.066, 0.195, 10.761, 53.679, shell, 2)
    b.box(s * 51.251, 4.378, 4.071, 0.397, 1.324, 54.099, blue, 5)
    b.box(s * 51.451, 4.349, 4.071, 0.105, 0.138, 54.293, ice, 7)
    for (let j = 0; j < 7; j++) {
      b.box(s * 50.716, 4.104, j * 8.961 - 22.709, 1.792, 14.772, 1.896, carbon, 5)
      b.box(s * 51.682, 4.327, j * 8.961 - 22.723, 0.297, 12.427, 0.811, enamel, 5)
      b.box(s * 51.641, 11.841, j * 8.961 - 22.728, 0.371, 0.491, 0.516, 0xff3421, 23)
    }
    beam(dx(51.479, 12.82, -23.721, s), dx(43.924, 22.039, 34.072, s), 1.177, shell)
    b.box(s * 43.91, 19.492, 35.024, 7.67, 9.913, 4.448, slate, 5)
    b.box(s * 43.91, 19.492, 51.028, 8.713, 10.563, 31.992, carbon)
  }
  b.box(0, -3.102, -23.328, 99.17, 4.411, 2.347, slate, 17)
  b.box(0, -3.155, -24.532, 99.047, 2.991, 0.267, shell, 2)
  b.box(0, -4.843, -24.592, 98.775, 0.279, 0.617, blue, 5)
  b.box(0, -4.841, -24.942, 98.764, 0.119, 0.155, ice, 7)
  b.box(0, 5.187, 69.621, 97.01, 32.79, 5.931, slate, 2)
}
export function skyLift() {
  const b = new Batch()
  const bottom = info(south).bottom - south.top
  transmission(b, bottom)
  lobby(b, bottom)
  anchors(b)
  return b
}
