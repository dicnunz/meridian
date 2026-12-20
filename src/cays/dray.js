// Battery yard shunter, on a common four-pin trailer. The lock plane
// is shared with the wire drum interpolation in hoists.js. Coordinates
// are centred on the bed of the vehicle. The cab faces +X.
import { flatbedY } from './capacity.js'
import { iron, chalk, slate, amber, gilt, cream, red } from './joiner.js'
import { streets } from './lots.js'
import { roundel } from './towers.js'
import { chrome, halo } from './shipwright.js'
import { panel } from './placards.js'
const coal = 0x15191a,
  white = 0xffffff,
  blue = 0x203e50
const { PI, sin, cos } = Math
function wheel(f, x, s) {
  const old = f.pivot(x, 0.564, 1.023 * s, s === 1 ? 0 : PI)
  const n = f.detail ? 22 : f.mid ? 12 : 8
  const ring = (r, w, z, h, c, m = 7) => f.arc(0, 0, z, r, r, w, h, c, m, n, 0, 2 * PI)
  const hub = (r, z, c, m = 1) => roundel(f, 0, 0, z, r, c, m, n)
  ring(0.096, 0.437, -0.218, 0.408, coal)
  hub(0.496, 0.192, coal, 7)
  if (f.mid) {
    ring(0.427, 0.053, 0.197, 0.019, iron, 7)
    ring(0.278, 0.041, 0.198, 0.017, chrome, 1)
    hub(0.271, 0.203, slate)
    hub(0.143, 0.224, chrome)
    if (f.detail) {
      ring(0.097, 0.061, 0.181, 0.062, steel, 1)
      hub(0.079, 0.252, slate)
      for (let i = 0; i < 9; i++) {
        const a = (i * 2 * PI) / 9
        roundel(f, sin(a) * 0.219, cos(a) * 0.219, 0.207, 0.027, coal, 7, 7)
        roundel(f, sin(a) * 0.123, cos(a) * 0.123, 0.249, 0.019, gilt, 7, 7)
      }
      for (let z of [-0.146, -0.056, 0.047, 0.142]) ring(0.509, 0.027, z, 0.013, iron)
    }
  }
  f.origin(...old)
}
const steel = 0x617276
function hitch(f, truck) {
  f.box(0, flatbedY - 0.127, 0, 6.623, 0.253, 2.522, slate, 7)
  f.box(0, 0.891, 0, 6.426, 0.628, 1.612, iron, 7)
  if (!f.mid) {
    for (let s of [-1, 1]) f.box(-0.242, 0.559, s * 0.978, 5.696, 1.011, 0.512, coal, 7)
    return
  }
  for (let s of [-1, 1]) {
    const loads = truck ? [-2.423, -1.174, 2.438] : [-2.487, -1.282, 1.282, 2.487]
    for (let x of loads) wheel(f, x, s)
    f.box(truck ? 0.643 : 0, 0.772, 0.94 * s, truck ? 2.102 : 1.169, 0.816, 0.422, steel, 7)
    f.box(truck ? 0.643 : 0, 0.756, 1.161 * s, truck ? 2.003 : 1.024, 0.721, 0.065, slate, 7)
    f.box(-0.006, flatbedY - 0.144, 1.252 * s, 6.643, 0.221, 0.083, gilt, 50)
    for (let j = -3; j <= 3; j++)
      f.box(j * 0.961, flatbedY - 0.136, 1.294 * s, 0.526, 0.161, 0.057, coal, 7)
    if (f.detail) {
      for (let x of loads) {
        const k = f.pivot(x, 0.563, 1.269 * s, s === 1 ? 0 : PI)
        f.arc(0, 0, -0.417, 0.566, 0.566, 0.054, 0.46, slate, 7, 14, 0.076 * PI, 0.924 * PI)
        f.origin(...k)
      }
      for (let z of [-0.83, 0.83]) f.box(3.304 * s, 1.257, z, 0.063, 0.167, 0.416, red, 3)
      for (let j of [-1, 1]) {
        f.box((truck ? 0.643 : 0) + j * 0.332, 0.908, 1.204 * s, 0.152, 0.046, 0.033, chrome, 1)
        f.box(3.066 * j, 1.328, 1.248 * s, 0.239, 0.21, 0.123, chrome, 1)
        f.box(2.91 * j, 0.462, 0.978 * s, 0.091, 0.779, 0.597, coal, 7)
      }
      for (let j = -2; j <= 2; j++) f.box(1.518 * j, 1.283, 1.343 * s, 0.168, 0.061, 0.04, amber, 3)
      for (let j = -9; j <= 9; j++) f.box(j * 0.351, 1.098, 0, 0.119, 0.166, 2.346, iron, 7)
    }
  }
  f.box(-3.341, 0.861, 0, 0.176, 0.187, 2.347, steel, 1)
  if (f.detail) {
    const k = f.pivot(-3.426, 0.847, 0, -PI * 0.5)
    panel(f, 83, 0, 0.017, 0.044, 0.69, 0.148)
    f.origin(...k)
  }
}
function dray(f) {
  hitch(f, true)
  f.box(4.741, 0.856, 0, 3.37, 0.683, 1.878, iron, 7)
  f.mould(5.345, 1.764, 0, 2.296, 1.183, 2.514, 0.112, chalk, 50)
  f.mould(5.341, 2.263, 0, 2.357, 0.313, 2.581, 0.093, white, -50)
  f.mould(5.291, 2.978, 0, 2.198, 1.117, 2.369, 0.173, blue, 55)
  f.mould(5.321, 3.574, 0, 2.322, 0.224, 2.489, 0.108, white, -50)
  f.mould(4.265, 2.463, 0, 0.277, 2.226, 2.454, 0.121, white, -50)
  f.mould(6.375, 0.741, 0, 0.415, 0.776, 2.671, 0.143, white, -50)
  if (!f.mid) {
    f.box(5.127, 0.562, 0, 1.255, 0.974, 2.453, coal, 7)
    return
  }
  f.mould(4.934, 3.801, 0, 1.17, 0.291, 1.863, 0.103, slate, 7)
  f.mould(6.234, 3.627, 0, 0.772, 0.094, 2.557, 0.043, coal, 7)
  f.box(4.071, 1.453, 0, 0.263, 0.891, 1.834, slate, 7)
  f.box(3.693, 0.861, 0, 0.732, 0.41, 1.111, head, 7)
  f.mould(6.483, 1.623, 0, 0.156, 0.742, 2.119, 0.065, iron, 7)
  f.mould(6.584, 0.627, 0, 0.076, 0.376, 1.434, 0.029, coal, 7)
  for (let s of [-1, 1]) {
    wheel(f, 5.049, s)
    f.mould(6.321, 2.935, s * 1.129, 0.146, 1.148, 0.172, 0.072, iron, 7, 2)
    f.box(5.016, 2.948, s * 1.147, 0.123, 1.097, 0.145, iron, 7)
    f.mould(5.417, 2.651, s * 1.217, 2.211, 0.496, 0.078, 0.034, white, -50)
    f.box(5.431, 2.953, s * 1.227, 2.236, 0.113, 0.073, coal, 7)
    f.box(6.329, 2.952, s * 1.367, 0.064, 0.817, 0.051, iron, 7)
    f.mould(6.33, 2.966, s * 1.465, 0.167, 0.624, 0.253, 0.074, slate, 7)
    f.box(6.231, 2.966, s * 1.476, 0.042, 0.512, 0.174, chrome, 55)
    f.box(6.271, 3.224, s * 1.288, 0.113, 0.089, 0.394, slate, 7)
    f.mould(6.531, 0.952, s * 0.937, 0.178, 0.318, 0.687, 0.057, iron, 7, 2)
    f.mould(6.62, 0.952, s * 0.904, 0.049, 0.173, 0.552, 0.023, cream, 3, 2)
    f.mould(6.603, 0.948, s * 1.217, 0.057, 0.193, 0.083, 0.018, amber, 3, 1)
    f.light(6.624, 0.916, s * 0.903, 1.422)
    f.box(6.032, 0.815, s * 1.031, 0.49, 0.743, 0.433, steel, 7)
    f.box(6.096, 0.697, s * 1.248, 0.384, 0.056, 0.167, chrome, 1)
    f.mould(5.139, 1.774, s * 1.268, 1.839, 0.742, 0.036, 0.02, white, -50)
    f.box(5.206, 2.085, s * 1.305, 0.262, 0.084, 0.069, chrome, 1)
    const panelOrigin = f.pivot(5.261, 1.714, s * 1.296, s > 0 ? 0 : PI)
    panel(f, 32, 0, 0, 0.013, 1.49, 0.261, chalk, 57)
    f.origin(...panelOrigin)
    f.box(4.561, 3.748, 0.882 * s, 0.384, 0.211, 0.433, iron, 7)
    halo(f, 4.561, 3.924, 0.882 * s, 0.114, amber)
    if (f.detail) {
      f.box(6.084, 1.035, 1.141 * s, 0.262, 0.183, 0.344, slate, 7)
      f.box(6.297, 0.557, 1.334 * s, 0.211, 0.109, 0.027, amber, 3)
      f.box(6.346, 2.421, 0.991 * s, 0.169, 0.119, 0.116, iron, 7)
      f.box(6.614, 0.963, s * 0.768, 0.061, 0.16, 0.034, steel, 1)
      f.box(6.614, 0.963, s * 0.963, 0.061, 0.16, 0.033, steel, 1)
      f.box(6.617, 0.894, s * 0.896, 0.069, 0.044, 0.527, chrome, 1)
      f.box(6.199, 1.906, s * 1.252, 0.06, 0.468, 0.043, slate, 7)
      for (let j = 0; j < 6; j++) f.box(4.376 + j * 0.141, 2.672, s * 1.261, 0.067, 0.294, 0.024, coal, 7)
      for (let j = 0; j < 5; j++) f.box(4.508 + j * 0.348, 1.474, s * 1.301, 0.022, 0.022, 0.016, chrome, 1)
      for (let j = 0; j < 2; j++) f.box(5.97 - j * 0.771, 1.91, s * 1.321, 0.053, 0.113, 0.069, chrome, 1)
      f.box(5.189, 1.282, s * 1.29, 1.758, 0.077, 0.058, chrome, 1)
      f.box(5.24, 1.358, s * 1.288, 1.896, 0.049, 0.044, iron, 7)
      f.box(6.572, 1.592, s * 0.886, 0.034, 0.619, 0.072, coal, 7)
      f.box(6.497, 2.291, s * 0.862, 0.074, 0.053, 0.427, chrome, 1)
      f.box(6.501, 0.427, s * 0.968, 0.107, 0.083, 0.612, coal, 7)
      f.box(4.333, 3.477, s * 1.197, 0.244, 0.091, 0.051, amber, 3)
      f.box(4.144, 1.439, s * 1.184, 0.261, 0.711, 0.156, steel, 7)
      f.box(4.124, 1.469, s * 1.267, 0.166, 0.487, 0.072, red, 3)
      f.box(5.889, 0.421, s * 1.249, 0.592, 0.068, 0.18, steel, 7)
      f.box(5.047, 1.211, s * 1.23, 1.853, 0.14, 0.214, iron, 7)
      const k = f.pivot(5.051, 0.564, 1.298 * s, s === 1 ? 0 : PI)
      f.arc(0, 0, -0.417, 0.551, 0.551, 0.066, 0.441, white, -50, 16, 0.021 * PI, 0.976 * PI)
      f.origin(...k)
      f.beam([6.402, 2.452, s * 0.091], [6.433, 2.781, s * 0.457], 0.032, coal, 7)
      f.beam([6.432, 2.698, s * 0.126], [6.432, 2.902, s * 0.869], 0.036, iron, 7)
    }
  }
  if (f.detail) {
    for (let j = 0; j < 6; j++) f.box(6.589, 1.33 + j * 0.092, 0, 0.041, 0.044, 1.837, chrome, 1)
    const t = f.pivot(6.631, 2.116, 0, PI * 0.5)
    roundel(f, 0, 0, 0, 0.124, chrome, 1, 24)
    roundel(f, 0, 0, 0.009, 0.097, coal, 7, 18)
    for (let k of [-1, 1]) f.beam([0.064 * k, -0.054, 0.014], [0, 0.076, 0.014], 0.021, chrome, 1)
    f.box(0, -0.014, 0.013, 0.093, 0.019, 0.018, white, 1)
    panel(f, 81, 0, -1.497, 0.014, 0.817, 0.17)
    f.origin(...t)
    for (let j = -3; j <= 3; j++) f.box(5.048, 3.769, j * 0.24, 1.177, 0.16, 0.062, iron, 7)
    f.box(4.584, 4.263, 1.157, 0.027, 1.419, 0.033, chrome, 1)
  }
}
const head = 0x232830
export function drays(add) {
  const { trucks, trailers } = streets().freight
  add('tractor', dray, trucks, [24, 116, 628], [4, 58, 402])
  add('wheels', (f) => hitch(f, false), trailers, [16, 91, 491], [0, 42, 277])
}
