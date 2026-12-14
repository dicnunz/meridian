// A hardtail trail bicycle. Use joint transforms for the two wheels,
// handlebar, chainset, and opposing platform pedals. Local +Z is forward.
import { Figure } from './figure.js'
import { wheelRadius, axle, front, rear, crank } from './cycle.js'
const tau = 2 * Math.PI
const tyre = 0x202223,
  rim = 0x242c30,
  paint = 0x21636b,
  lacquer = 0x28888c,
  reflex = 0xf29946,
  alloy = 0xb5bbba,
  steel = 0x767d7d,
  cream = 0xeadcba
export const steerZ = 0.409,
  gripX = 0.342,
  gripY = 1.071,
  gripZ = 0.441
function hoop(B, x, y, z, r, w, h, c, m = 4, n = 48, yaw = 0) {
  const ring = []
  for (let j = 0; j <= 10; j++) {
    const a = (tau * j) / 10
    const point = h * Math.cos(a)
    ring.push([point, r + w * Math.sin(a), r + w * Math.sin(a)])
  }
  B.rest(x, y, z, 0, yaw, Math.PI * 0.5)
  B.shell(ring, c, m, n)
  B.rest()
}
function spindle(B, x, y, z, r, long, c, m = 5) {
  B.rest(x, y, z, 0, 0, Math.PI * 0.5)
  B.shell(
    [
      [-long, 0.0001],
      [-long, r * 0.869],
      [-long * 0.887, r],
      [long * 0.887, r],
      [long, r * 0.869],
      [long, 0.0001],
    ],
    c,
    m,
    18,
  )
  B.rest()
}
function wheel(B, i) {
  B.joint = i
  hoop(B, 0, 0, 0, wheelRadius - 0.029, 0.029, 0.032, tyre, 4, 72)
  hoop(B, 0, 0, 0, 0.309, 0.017, 0.017, rim, 5, 72)
  spindle(B, 0, 0, 0, 0.023, 0.064, steel)
  for (let s of [-1, 1]) {
    hoop(B, s * 0.023, 0, 0, 0.332, 0.01, 0.005, 0x927354, 4, 72)
    hoop(B, s * 0.015, 0, 0, 0.309, 0.004, 0.003, 0xa9a597, 5)
    spindle(B, s * 0.037, 0, 0, 0.032, 0.006, rim)
  }
  for (let j = 0; j < 32; j++) {
    const q = (tau * j) / 32,
      s = j % 2 ? 1 : -1,
      t = q + (j % 4 < 2 ? 1.184 : -1.184)
    B.beam(
      [s * 0.039, 0.023 * Math.cos(t), 0.023 * Math.sin(t)],
      [0, 0.302 * Math.cos(q), 0.302 * Math.sin(q)],
      0.00114,
      0.00114,
      steel,
      5,
      4,
    )
    if (j === 3 || j === 19) {
      B.rest(0, 0.267 * Math.cos(q), 0.267 * Math.sin(q), q)
      B.box(0, 0, 0, 0.007, 0.016, 0.075, reflex, 3)
      B.rest()
    }
  }
  for (let j = 0; j < 84; j++) {
    const a = (tau * j) / 84
    B.rest(
      0,
      (wheelRadius - 0.003) * Math.cos(a),
      (wheelRadius - 0.003) * Math.sin(a),
      a,
      j % 2 ? 0.12 : -0.12,
    )
    B.box(0, 0, 0, 0.029, 0.007, 0.011, 0x232628, 4)
    B.rest()
  }
  hoop(B, 0.047, 0, 0, 0.071, 0.009, 0.003, alloy, 5, 32)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    B.beam(
      [0.047, 0.014 * Math.cos(a), 0.014 * Math.sin(a)],
      [0.047, 0.067 * Math.cos(a + 0.35), 0.067 * Math.sin(a + 0.35)],
      0.004,
      0.002,
      alloy,
      5,
    )
  }
}
function handlebar(B) {
  B.joint = 3
  const dz = gripZ - steerZ
  for (const s of [-1, 1]) {
    // Handlebar rise, lock-on grips and brake levers.
    B.beam([0, 1.017, 0], [s * 0.13, 1.03, 0.109], 0.023, 0.02, tyre, 5, 10)
    B.beam([s * 0.13, 1.03, 0.109], [s * 0.222, 1.057, 0.077], 0.014, 0.014, steel, 5, 10)
    B.beam([s * 0.222, 1.057, 0.077], [s * 0.4, gripY, dz - 0.016], 0.013, 0.013, steel, 5, 11)
    B.beam([s * 0.264, 1.063, 0.05], [s * 0.403, gripY, dz - 0.016], 0.021, 0.021, tyre, 4, 12)
    for (let k = 0; k < 16; k++) {
      let x = 0.272 + 0.008 * k
      hoop(
        B,
        x * s,
        1.064 + 0.05 * (x - 0.267),
        0.046 - 0.293 * (x - 0.267),
        0.02,
        0.0016,
        0.0015,
        rim,
        4,
        9,
        0.285 * s,
      )
    }
    B.ellipse(s * 0.402, gripY, dz - 0.017, 0.007, 0.02, 0.02, paint, 5, 9, 5)
    B.beam([s * 0.254, 1.056, 0.06], [s * 0.264, 1.023, 0.091], 0.007, 0.007, rim, 5)
    B.beam([s * 0.264, 1.023, 0.091], [s * 0.369, 1.021, 0.077], 0.005, 0.005, alloy, 5)
    B.ellipse(s * 0.37, 1.021, 0.077, 0.007, 0.007, 0.007, alloy, 5, 8, 4)
    let wire = [s * 0.251, 1.041, 0.082]
    for (let j = 1; j <= 12; j++) {
      const u = j / 12
      const next = [
        s * (0.251 - 0.285 * u),
        1.04 - 0.281 * u,
        0.082 + 0.136 * Math.sin(u * Math.PI) - 0.012 * u,
      ]
      B.beam(wire, next, 0.0025, 0.0025, tyre, 4, 5)
      wire = next
    }
    // Fork and stanchions.
    const end = [s * 0.06, wheelRadius, front - steerZ]
    B.beam(end, [s * 0.06, 0.604, 0.108], 0.023, 0.023, tyre, 5, 14)
    B.ellipse(s * 0.061, wheelRadius, front - steerZ, 0.016, 0.019, 0.019, rim, 5, 9, 5)
    B.beam([s * 0.06, 0.49, 0.136], [s * 0.06, 0.526, 0.126], 0.024, 0.024, reflex, 4, 11)
    B.beam([s * 0.06, 0.585, 0.113], [s * 0.06, 0.739, 0.068], 0.017, 0.017, alloy, 5, 12)
    B.beam([s * 0.06, 0.72, 0.069], [0, 0.746, 0.065], 0.027, 0.022, rim, 5, 10)
  }
  B.beam([0, 0.729, 0.069], [0, 1.032, -0.006], 0.019, 0.018, rim, 5, 14)
  B.beam([0, 1.006, 0.003], [0, 1.031, 0.102], 0.024, 0.022, rim, 5, 11)
  B.beam([-0.142, 1.031, 0.102], [0.142, 1.031, 0.102], 0.015, 0.015, steel, 5, 11)
  // Brass bell, headlamp and its bracket.
  B.ellipse(0.208, 1.081, 0.09, 0.03, 0.019, 0.03, 0xc99955, 5, 14, 8)
  B.beam([0.207, 1.079, 0.09], [0.25, 1.071, 0.03], 0.006, 0.006, rim, 5)
  B.ellipse(0.25, 1.071, 0.03, 0.01, 0.01, 0.01, tyre, 4, 8, 5)
  B.ellipse(0, 0.937, 0.055, 0.033, 0.031, 0.051, rim, 5, 13, 7)
  B.ellipse(0, 0.937, 0.096, 0.029, 0.026, 0.018, 0xfff6e5, 5, 12, 7)
}
function chainset(B) {
  const x = axle.z,
    y = axle.y
  B.joint = 0
  spindle(B, 0, y, x, 0.033, 0.067, paint)
  for (let j = 0; j < 6; j++)
    spindle(B, -0.032 - j * 0.006, wheelRadius, rear, 0.076 - j * 0.008, 0.003, rim)
  for (const s of [-1, 1]) {
    B.beam([-0.061, wheelRadius + s * 0.038, rear], [-0.061, y + s * 0.089, x], 0.0048, 0.0035, steel, 5, 5)
  }
  B.beam([-0.068, wheelRadius, rear], [-0.069, 0.233, rear + 0.081], 0.017, 0.018, rim, 5)
  spindle(B, -0.066, 0.233, rear + 0.081, 0.027, 0.008, rim)
  B.joint = 4
  hoop(B, -0.062, 0, 0, 0.084, 0.007, 0.004, steel, 5, 46)
  hoop(B, -0.065, 0, 0, 0.076, 0.006, 0.004, rim, 5, 46)
  for (let i = 0; i < 5; i++) {
    let a = (tau * i) / 5
    B.beam([-0.062, 0, 0], [-0.062, 0.08 * Math.cos(a), 0.08 * Math.sin(a)], 0.009, 0.005, tyre, 5)
  }
  for (let k = 0; k < 2; k++) {
    const s = k * 2 - 1
    B.joint = 4
    B.beam([s * 0.078, 0, 0], [s * 0.085, s * crank, 0], 0.014, 0.012, rim, 5, 9)
    spindle(B, s * 0.075, 0, 0, 0.022, 0.011, steel)
    B.joint = 5 + k
    spindle(B, -0.019 * s, 0, 0, 0.012, 0.046, steel)
    B.box(0, 0, 0, 0.091, 0.017, 0.086, tyre, 5)
    for (const t of [-1, 1]) B.box(0, 0.001, 0.043 * t, 0.066, 0.01, 0.004, reflex, 3)
  }
}
function triangle(B) {
  B.joint = 0
  const head = [0, 0.938, steerZ + 0.018],
    crown = [0, 0.75, steerZ + 0.06]
  const tube = [0, 0.76, -0.192],
    bottom = [0, axle.y, axle.z]
  B.beam(head, crown, 0.032, 0.029, lacquer, 5, 17)
  B.beam([0, 0.88, steerZ + 0.034], tube, 0.023, 0.026, paint, 5, 13)
  B.beam([0, 0.792, steerZ + 0.054], bottom, 0.036, 0.029, lacquer, 5, 15)
  B.beam(tube, bottom, 0.021, 0.021, paint, 5, 13)
  B.beam([0, 0.747, -0.188], [0, 0.915, -0.231], 0.015, 0.015, rim, 5, 12)
  B.beam([0, 0.763, -0.193], [0, 0.788, -0.198], 0.024, 0.024, rim, 5, 13)
  B.ellipse(0, 0.91, -0.232, 0.087, 0.026, 0.111, tyre, 4, 18, 8)
  B.ellipse(0, 0.914, -0.107, 0.037, 0.017, 0.091, rim, 4, 15, 7)
  B.ellipse(0, 0.879, -0.29, 0.032, 0.017, 0.018, 0xcf3831, 5, 10, 5)
  for (let s of [-1, 1]) {
    const end = [0.068 * s, wheelRadius, rear]
    B.beam(end, [s * 0.011, 0.717, -0.184], 0.012, 0.011, lacquer, 5, 9)
    B.beam(end, [s * 0.037, 0.302, -0.088], 0.015, 0.013, paint, 5, 10)
    B.beam([s * 0.051, 0.443, -0.462], [s * 0.047, 0.48, -0.429], 0.013, 0.012, reflex, 4, 9)
    B.beam([s * 0.015, 0.793, 0.037], [s * 0.015, 0.866, 0.396], 0.009, 0.011, lacquer, 5, 8)
    for (let j = 0; j < 4; j++) {
      const yy = 0.577 + j * 0.027,
        zz = 0.225 + j * 0.03
      B.beam(
        [s * 0.025, yy - 0.013, zz + 0.014],
        [s * 0.025, yy + 0.015, zz - 0.017],
        0.005,
        0.006,
        cream,
        3,
        5,
      )
    }
  }
  // Down-tube bottle with a black cage.
  B.rest(0, 0.446, -0.008, 0.825)
  B.shell(
    [
      [-0.073, 0.002],
      [-0.07, 0.034],
      [0.032, 0.034],
      [0.041, 0.028],
      [0.076, 0.03],
      [0.089, 0.018],
      [0.102, 0.017],
      [0.103, 0.001],
    ],
    cream,
    4,
    13,
  )
  B.shell(
    [
      [0.078, 0.03],
      [0.102, 0.02],
      [0.108, 0.01],
      [0.118, 0.009],
      [0.118, 0.001],
    ],
    reflex,
    4,
    13,
  )
  B.shell(
    [
      [-0.054, 0.038],
      [-0.042, 0.038],
    ],
    rim,
    5,
    13,
  )
  B.rest()
  handlebar(B)
}
export function bicycle() {
  const B = new Figure(2)
  wheel(B, 1)
  wheel(B, 2)
  triangle(B)
  chainset(B)
  return B.finish()
}
