import { Frame } from './airframe.js'
const { PI, sin, cos } = Math
const tau = PI * 2
const sides = [-1, 1]
const black = 0x101817,
  iron = 0x374042,
  zinc = 0x89999a,
  alloy = 0xc4bbb1
const navy = 0x243636,
  cream = 0xd8c8a8,
  pearl = 0xeee6d2,
  orange = 0xed7938,
  red = 0xaf3433
const walnut = 0x583929,
  smoke = 0x292d2d,
  teal = 0x26474d
const paint = 1,
  metal = 3,
  plastic = 4,
  seat = 16,
  rubber = 17,
  handle = 25

function square(B, x, y, z, w, h, c, m) {
  B.quad(
    [x - w * 0.5, y - h * 0.5, z],
    [x + w * 0.5, y - h * 0.5, z],
    [x + w * 0.5, y + h * 0.5, z],
    [x - w * 0.5, y + h * 0.5, z],
    c,
    m,
  )
}
function dial(B, x, y, r, id) {
  // An engraved plate beneath a stepped ring and four black fasteners.
  B.box(x, y, -0.786, r * 2.16, r * 2.13, 0.027, iron, plastic)
  B.rod([x, y, -0.782], [x, y, -0.762], r * 1.059, black, plastic, 47, r * 1.007)
  B.rod([x, y, -0.762], [x, y, -0.755], r * 1.016, zinc, metal, 48, r * 0.963)
  B.rod([x, y, -0.755], [x, y, -0.748], r * 0.962, black, plastic, 48, r * 0.921)
  square(B, x, y, -0.7461, r * 1.84, r * 1.84, pearl, 40 + id)
  for (const i of sides)
    for (const j of sides) {
      const u = x + i * r * 0.925,
        v = y + j * r * 0.921
      B.disk(u, v, -0.771, 0.0046, alloy, metal, 10)
      B.box(u, v, -0.77, 0.007, 0.0017, 0.002, smoke, plastic)
    }
}
function yoke(B) {
  const x = -0.316,
    y = 1.726,
    z = -0.469
  B.rod([x, y, -0.812], [x, y, -0.49], 0.032, black, plastic, 14, 0.024)
  B.rod([x, y, -0.666], [x, y, -0.484], 0.022, alloy, metal, 14)
  B.rod([x, y, -0.532], [x, y, z], 0.047, iron, handle, 21, 0.056)
  B.rod([x, y, z], [x, y, z + 0.014], 0.043, black, handle, 21)
  for (let s of sides) {
    let point = [x, y, z - 0.021]
    const segments = [
      [0.064, -0.012, 0.004, 0.021],
      [0.127, -0.026, 0.027, 0.018],
      [0.152, -0.02, 0.034, 0.021],
      [0.161, 0.015, 0.034, 0.022],
      [0.153, 0.078, 0.026, 0.021],
      [0.141, 0.096, 0.021, 0.018],
      [0.139, 0.108, 0.019, 0.016],
    ]
    for (const [dx, dy, dz, r] of segments) {
      const next = [x + s * dx, y + dy, z + dz]
      const col = dx < 0.149 && dy < 0.01 ? iron : smoke
      B.rod(point, next, r, col, handle, 10)
      B.bead(...next, r, r, r, col, handle, 9, 6)
      point = next
    }
    B.bead(x + s * 0.138, y + 0.128, z + 0.016, 0.011, 0.01, 0.012, s < 0 ? red : cream, handle, 9, 6)
    for (let j = 0; j < 5; j++)
      B.bead(
        x + s * 0.161,
        y + 0.019 + j * 0.013,
        z + 0.05 - j * 0.001,
        0.015,
        0.008,
        0.01,
        black,
        handle,
        9,
        5,
      )
    B.bead(x + s * 0.026, y, z + 0.017, 0.005, 0.005, 0.005, alloy, handle, 6, 4)
  }
  B.box(x, y, z + 0.016, 0.036, 0.009, 0.004, orange, handle)
}
function chair(B, s) {
  const x = s * 0.313
  const trim = 0x744c38
  B.box(x, 1.289, 0.117, 0.484, 0.238, 0.458, iron, plastic)
  B.box(x, 1.355, 0.036, 0.477, 0.164, 0.513, trim, seat)
  B.bead(x, 1.422, 0.023, 0.293, 0.089, 0.332, trim, seat, 20, 10)
  B.box(x, 1.721, 0.342, 0.481, 0.644, 0.091, trim, seat)
  B.bead(x, 1.714, 0.33, 0.287, 0.411, 0.074, trim, seat, 18, 10)
  for (let j = -5; j <= 5; j++) {
    B.bead(x + 0.04 * j, 1.753, 0.278, 0.024, 0.313, 0.023, j % 2 ? 0x956b4b : 0x8c6144, seat, 10, 8)
    B.bead(x + 0.04 * j, 1.484, 0.029, 0.024, 0.028, 0.257, 0x825636, seat, 9, 7)
  }
  for (let k of sides) {
    B.rod([x + 0.078 * k, 1.974, 0.328], [x + 0.078 * k, 2.178, 0.35], 0.019, alloy, metal, 9)
    B.bead(x + 0.23 * k, 1.678, 0.258, 0.064, 0.372, 0.05, trim, seat)
    B.rod([x + 0.255 * k, 1.495, 0.263], [x + 0.232 * k, 2.027, 0.306], 0.006, cream, seat, 6)
  }
  B.bead(x, 2.186, 0.353, 0.202, 0.129, 0.085, trim, seat, 20, 10)
}

export function cockpitBody() {
  const B = new Frame()
  for (const s of sides) {
    chair(B, s)
    B.box(s * 0.607, 1.506, 0.061, 0.044, 0.438, 1.127, teal, plastic)
    B.box(s * 0.586, 1.599, 0.087, 0.048, 0.092, 0.508, smoke, rubber)
    B.box(s * 0.573, 1.618, 0.079, 0.019, 0.041, 0.362, alloy, metal)
    B.rod([s * 0.569, 2.536, -0.463], [s * 0.557, 2.107, -1.033], 0.014, black, rubber, 10)
    B.rod([s * 0.592, 2.503, -0.112], [s * 0.592, 2.503, 0.251], 0.018, 0x5b5551, rubber)
    for (let z of [-0.125, 0.246]) B.rod([s * 0.586, 2.498, z], [s * 0.582, 2.588, z], 0.013, smoke, rubber)
  }
  B.box(0, 1.192, 0.074, 1.118, 0.09, 2.683, smoke, rubber)
  B.box(0, 1.868, 1.441, 1.18, 1.065, 0.066, teal, plastic)
  B.box(0, 1.722, -0.991, 1.173, 0.692, 0.368, iron, plastic)
  B.box(0, 2.058, -0.974, 1.216, 0.061, 0.473, navy, rubber)
  B.rod([-0.579, 2.058, -0.733], [0.579, 2.058, -0.733], 0.036, navy, rubber, 19)
  B.box(0, 1.802, -0.807, 1.196, 0.461, 0.044, 0x384544, plastic)
  const px = [-0.488, -0.316, -0.144]
  for (let n = 0; n < 6; n++) dial(B, px[n % 3], n < 3 ? 1.929 : 1.748, 0.077, n)
  // Centre stack, rotary controls and status lamps.
  B.box(0.036, 1.829, -0.787, 0.164, 0.36, 0.043, black, rubber)
  for (let j = 0; j < 3; j++) {
    const y = 1.962 - 0.078 * j
    B.box(0.036, y, -0.762, 0.148, 0.062, 0.028, iron, plastic)
    B.box(0.035, y + 0.006, -0.743, 0.097, 0.026, 0.008, black, rubber)
    for (const s of sides) {
      B.rod([0.035 + s * 0.061, y, -0.757], [0.035 + s * 0.061, y, -0.718], 0.014, black, rubber, 12)
      B.disk(0.035 + s * 0.061, y, -0.717, 0.0097, alloy, metal, 10)
    }
    for (let i = 0; i < 4; i++)
      B.box(0.007 + 0.0188 * i, y + 0.009, -0.738, 0.011, 0.006, 0.0011, i === 0 ? orange : mint, 18)
  }
  // Terrain display with a soft key strip under the bezel.
  B.box(0.292, 1.903, -0.786, 0.336, 0.246, 0.073, smoke, plastic)
  B.box(0.292, 1.903, -0.749, 0.312, 0.222, 0.014, black, rubber)
  square(B, 0.292, 1.903, -0.741, 0.295, 0.201, mint, 48)
  for (let j = -3; j <= 3; j++) {
    const x = 0.291 + j * 0.04
    B.box(x, 1.746, -0.751, 0.033, 0.024, 0.027, iron, plastic)
    B.box(x, 1.749, -0.733, 0.011, 0.003, 0.004, cream, 18)
  }
  dial(B, 0.525, 1.951, 0.051, 6)
  dial(B, 0.525, 1.828, 0.051, 7)
  square(B, 0.525, 1.68, -0.773, 0.114, 0.117, black, 13)
  B.box(0.302, 1.653, -0.757, 0.302, 0.083, 0.043, vinyl, rubber)
  square(B, 0.302, 1.653, -0.733, 0.261, 0.061, pearl, 49)
  for (let k = 0; k < 9; k++) {
    const x = -0.539 + 0.052 * k
    B.rod([x, 1.612, -0.792], [x, 1.612, -0.758], 0.016, ink, plastic, 10)
    B.rod([x, 1.612, -0.751], [x, 1.614 + (k % 3 ? 0.014 : -0.014), -0.718], 0.005, alloy, metal, 7)
    B.bead(
      x,
      1.614 + (k % 3 ? 0.014 : -0.014),
      -0.718,
      0.008,
      0.012,
      0.008,
      k === 8 ? red : cream,
      plastic,
      6,
      5,
    )
    B.box(x, 1.641, -0.772, 0.017, 0.006, 0.014, k % 3 ? mint : orange, 18)
  }
  // Throttle quadrant and engine controls.
  B.box(0.026, 1.469, -0.517, 0.184, 0.391, 0.476, smoke, plastic)
  for (let k = 0; k < 3; k++) {
    const x = -0.028 + k * 0.056
    B.box(x, 1.672, -0.511, 0.026, 0.02, 0.349, ink, rubber)
    B.rod([x, 1.683, -0.54], [x, 1.812, -0.46], 0.009, alloy, k === 0 ? 26 : metal)
    B.rod(
      [x - 0.021, 1.812, -0.46],
      [x + 0.021, 1.812, -0.46],
      0.029,
      [ink, 0x326692, red][k],
      k === 0 ? 26 : plastic,
      13,
    )
  }
  for (let j = 0; j < 13; j++) B.box(-0.048, 1.686, -0.651 + 0.023 * j, 0.011, 0.004, 0.006, cream, 18)
  yoke(B)
  return B.build()
}
const mint = 0x84d0b8,
  ink = 0x101819,
  vinyl = 0x323435

// The pilot is drawn only for chase and dock-side views.
export function airbornePilot() {
  const B = new Frame(),
    skin = 0xad714d,
    sleeve = 0xb85829,
    hair = 0x40332c
  const x = -0.316
  B.bead(x, 1.796, 0.092, 0.226, 0.337, 0.137, sleeve, plastic, 18, 12)
  B.rod([x, 2.035, 0.044], [x, 2.178, 0.039], 0.077, skin, seat)
  B.bead(x, 2.241, 0.036, 0.105, 0.139, 0.112, skin, seat, 20, 15)
  B.bead(x, 2.287, 0.056, 0.113, 0.125, 0.123, hair, rubber, 16, 14)
  B.bead(x, 2.324, 0.017, 0.127, 0.098, 0.136, navy, seat, 18, 8)
  B.bead(x, 2.332, -0.089, 0.113, 0.013, 0.124, navy, seat)
  B.rod([x - 0.109, 2.31, 0.019], [x + 0.109, 2.31, 0.019], 0.025, black, plastic, 11)
  for (const s of sides) {
    B.bead(x + s * 0.117, 2.246, 0.024, 0.036, 0.064, 0.057, black, plastic)
    B.bead(x + s * 0.146, 2.246, 0.024, 0.018, 0.044, 0.04, teal, plastic)
    B.bead(x + s * 0.043, 2.266, -0.074, 0.052, 0.032, 0.019, navy, metal)
    const shoulder = [x + s * 0.19, 1.989, 0.044],
      elbow = [x + s * 0.249, 1.681, -0.139],
      hand = [x + s * 0.156, 1.748, -0.439]
    B.rod(shoulder, elbow, 0.086, sleeve, plastic, 12, 0.068)
    B.bead(...elbow, 0.068, 0.072, 0.068, sleeve, plastic)
    B.rod(elbow, hand, 0.069, sleeve, plastic, 12, 0.043)
    B.bead(...hand, 0.048, 0.072, 0.05, skin, seat)
    B.rod([x + s * 0.104, 1.552, 0.089], [x + s * 0.116, 1.563, -0.328], 0.104, navy, seat)
    B.rod([x + s * 0.116, 1.563, -0.328], [x + s * 0.132, 1.238, -0.484], 0.098, navy, seat)
  }
  return B.build()
}
