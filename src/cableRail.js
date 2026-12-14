import { Batch } from './batch.js'
import { alignCar, cable, gangway, setback } from './zenith.js'
import { R } from './land.js'

const graphite = 0x33404a,
  ink = 0x19272d,
  bone = 0xe0dfd2,
  alloy = 0x879093
const edge = 0xb87844,
  light = 0xffdfa1,
  pin = 0x78ece1,
  teal = 0x16525c
const leftRight = [1, -1]
// Cantilevered platform on the open end of the existing train terrace.
// Coordinates in this part of the scene use arc metres at the ground.
export function apron(d) {
  const B = new Batch()
  B.origin(d.x, d.top, d.z + gangway)
  B.box(-72.117, -0.732, 0, 14.209, 1.457, 5.198, graphite, 1)
  B.box(-72.151, -0.153, 0, 14.147, 0.296, 5.247, bone, 0)
  B.box(-78.328, -0.081, 0, 1.715, 0.169, 3.081, 0x9f9a85, 10)
  B.box(-77.377, 0.014, 0, 0.132, 0.027, 4.717, edge, 9)
  for (let j = 0; j < 19; j++) B.box(-66.08 - 0.616 * j, 0.007, 0, 0.011, 0.012, 4.913, alloy, 1)
  for (const s of leftRight) {
    const z = s * 2.421
    B.box(-72.181, -0.247, z, 14.121, 0.143, 0.481, teal, 1)
    B.box(-72.188, 0.127, z, 13.997, 0.256, 0.282, graphite, 1)
    B.box(-72.221, 0.206, z, 14.047, 0.069, 0.304, light, 7)
    B.box(-72.241, 1.154, z, 13.954, 0.103, 0.121, edge, 9)
    B.box(-72.167, 0.596, z, 13.972, 0.042, 0.058, alloy, 1)
    B.box(-72.167, 0.846, z, 13.972, 0.042, 0.058, alloy, 1)
    B.box(-72.167, 0.069, 1.288 * s, 13.904, 0.019, 0.073, 0xcf943c, 9)
    for (let j = 0; j <= 9; j++) {
      let x = -65.379 - 1.483 * j
      B.box(x, 0.693, z, 0.097, 1.301, 0.093, ink, 1)
      B.box(x, 0.178, z, 0.33, 0.337, 0.298, teal, 0)
      B.box(x, 1.296, z, 0.115, 0.138, 0.111, light, 7)
      if (j % 3 === 1) B.beam([x, 0.129, z], [x + 1.462, 1.129, z], 0.056, alloy, 1)
      B.box(x, 0.022, s * 1.648, 0.8, 0.031, 0.148, s > 0 ? teal : edge, 0)
    }
    B.beam([-79.048, -1.13, z], [-59.63, -4.96, z], 0.739, alloy, 1)
    B.beam([-78.971, -1.2, z], [-83.356, -18.17, s * 18.661], 0.746, graphite, 1)
    B.box(-75.667, 1.914, s * 2.017, 0.426, 3.981, 0.423, teal, 0)
    B.box(-75.407, 2.104, s * 2.02, 0.17, 3.423, 0.226, alloy, 1)
    B.box(-75.314, 2.599, s * 2.03, 0.081, 2.04, 0.162, light, 7)
    B.box(-75.207, 0.788, s * 1.811, 0.433, 1.412, 0.606, graphite, 1)
    B.box(-75.191, 1.456, s * 1.808, 0.495, 0.247, 0.681, alloy, 1)
    B.box(-74.952, 1.481, s * 1.809, 0.124, 0.072, 0.462, pin, 7)
    B.box(-78.882, 0.864, s * 1.425, 0.321, 1.854, 0.261, teal, 1)
    B.box(-78.86, 1.756, s * 1.425, 0.361, 0.149, 0.311, light, 7)
  }
  B.box(-75.45, 3.762, 0, 0.971, 1.134, 4.918, ink, 1)
  B.box(-75.33, 3.796, 0, 0.854, 0.989, 4.811, bone, 0)
  B.box(-75.361, 3.169, 0, 0.457, 0.081, 3.493, light, 7)
  B.quad(
    [-74.884, 3.396, 2.307],
    [-74.884, 3.396, -2.307],
    [-74.884, 4.175, -2.307],
    [-74.884, 4.175, 2.307],
    0xffffff,
    23,
  )
  // The main yoke stands outside the path of the car and guide rollers.
  const s = d.line === 1 ? 1 : -1
  const base = -setback
  B.box(base, -1.997, 0, 11.18, 2.228, 16.412, graphite, 0)
  B.box(base, -0.918, 0, 11.42, 0.187, 16.471, alloy, 1)
  for (const q of leftRight) {
    const u = base + q * 4.787
    B.box(u, 7.424, -s * 7.976, 1.182, 18.29, 1.187, graphite, 1)
    B.box(u, 8.072, -s * 7.448, 0.357, 14.798, 0.302, alloy, 1)
    B.box(u, 15.776, -s * 7.922, 1.671, 0.293, 1.724, 0xe84530, 7)
    for (let m = 0; m < 6; m++) B.box(u, m * 2.82, -s * 7.976, 1.54, 0.237, 1.513, edge, 1)
    B.beam([u, 10.033, -s * 7.844], [base + q * 1.33, 13.557, -s * 2.117], 0.637, alloy, 1)
    B.beam([u, 15.71, -s * 7.844], [base + q * 1.33, 13.557, -s * 1.212], 0.429, alloy, 1)
    B.beam([u, -2.371, -s * 7.844], [base + q * 2.14, -10.62, -s * 7.844], 0.738, alloy, 1)
  }
  B.box(base, 15.949, -s * 7.964, 11.655, 1.113, 1.823, teal, 0)
  B.box(base, 15.443, -s * 7.462, 8.695, 0.257, 1.227, light, 7)
  return B.build()
}

// The rails are expressed in fixed station Cartesian coordinates. At
// any fraction of the journey the centre of the carriage is 13.5 m
// below their contact line in the local direction of gravity.
export function railPoint(f, offset = 0, h = 13.5) {
  const k = alignCar(f),
    angle = k.x / R
  const s = Math.sin(angle),
    c = Math.cos(angle)
  return [(k.radius - h) * s + offset * c, -(k.radius - h) * c + offset * s, k.z]
}
export function catenary() {
  const B = new Batch()
  const n = Math.ceil(cable / 92)
  for (let j = 0; j < n; j++) {
    const a = j / n,
      b = (j + 1) / n
    for (const s of leftRight) {
      B.beam(railPoint(a, s * 1.096), railPoint(b, s * 1.096), 0.361, alloy, 1)
      B.beam(railPoint(a, s * 1.096, 13.259), railPoint(b, s * 1.096, 13.259), 0.091, edge, 9)
    }
    B.beam(railPoint(a, -1.297, 14.038), railPoint(a, 1.297, 14.038), 0.319, graphite, 1)
    if (j % 2 === 1) {
      B.beam(railPoint(a, -1.71, 14.319), railPoint(a, 1.71, 14.319), 0.192, j % 8 === 1 ? pin : light, 7)
    }
  }
  return B.build()
}
