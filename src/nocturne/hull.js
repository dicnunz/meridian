// The section through a single aircraft. All four motors clear the
// 132 mm diffuser. The light is below the disk of the propellers and
// the legs sit outside the dome, with room to set down on a flat deck.
import { Batch } from '../batch.js'
import { tau } from './fleet.js'
const { cos, sin, PI } = Math
const hub = 0.1462
const rotor = 0.1064
const jet = 0x222a2d,
  stainless = 0x96a4ad,
  satin = 0x8a8f91,
  ceramic = 0xf4eddd
const honey = 0xf0a53c,
  rubber = 0x21212a
export function airframe(fine) {
  const B = new Batch()
  // Material 1 is the light itself, 2 is anodised alloy, 3 a light
  // pipe and 4 a metallic foil on the carbon arms.
  const detail = fine ? 28 : 10
  function ring(x, y, z, r, s, h, paint, m = 0, n = detail) {
    const end = y + h
    let u = 0,
      v = 1
    for (let k = 1; k <= n; k++) {
      const a = (k * tau) / n,
        dx = sin(a),
        dz = cos(a)
      B.quad(
        [x + u * r, y, z + v * r],
        [x + dx * r, y, z + dz * r],
        [x + dx * s, end, z + dz * s],
        [x + u * s, end, z + v * s],
        paint,
        m,
      )
      u = dx
      v = dz
    }
  }
  let a = 0,
    r = 0.00001,
    h = -0.0635
  for (let i = 1, n = fine ? 9 : 4; i <= n; i++) {
    a = -PI * 0.5 + (1.963 * i) / n
    const y = 0.0635 * sin(a),
      radius = 0.066 * cos(a)
    ring(0, h, 0, r, radius, y - h, 0xffffff, 1)
    h = y
    r = radius
  }
  ring(0, h, 0, r, 0.0698, 0.0028, jet, 2)
  ring(0, h + 0.0028, 0, 0.0698, 0.0704, 0.009, stainless, 2)
  ring(0, 0.0338, 0, 0.0704, 0.074, 0.009, jet)
  ring(0, 0.0428, 0, 0.075, 0.076, 0.029, ceramic)
  ring(0, 0.0718, 0, 0.076, 0.071, 0.007, ceramic)
  ring(0, 0.0788, 0, 0.071, 0.062, 0.003, jet)
  ring(0, 0.0818, 0, 0.062, 0.052, 0.014, ceramic)
  ring(0, 0.0958, 0, 0.052, 0.0001, 0.003, ceramic)
  if (fine) {
    ring(0, 0.058, 0, 0.077, 0.077, 0.0037, jet)
    ring(0, 0.063, 0, 0.077, 0.077, 0.002, stainless, 2)
    ring(0, 0.019, 0, 0.067, 0.067, 0.0026, ceramic, 3)
    B.tube(0, 0.098, 0, 0.034, 0.006, jet, 0, 16, 0.033)
    B.tube(0, 0.104, 0, 0.029, 0.002, stainless, 2, 16)
    B.tube(0, 0.106, 0, 0.028, 0.003, ceramic, 0, 16, 0.022)
    for (let i = 0; i < 20; i++) {
      B.origin(0, 0, 0, (i * tau) / 20)
      B.box(0, 0.048, 0.0753, 0.011, 0.0041, 0.0017, rubber)
    }
    B.origin(0, 0, 0)
    // Small gold receiver traces and a slotted port.
    B.box(0.019, 0.092, 0.051, 0.016, 0.008, 0.002, jet)
    B.box(0.019, 0.092, 0.0525, 0.011, 0.003, 0.002, honey, 4)
    B.box(0, 0.071, 0.075, 0.041, 0.009, 0.002, jet)
    for (let k = 0; k < 5; k++) B.box(0.006 * k - 0.012, 0.071, 0.076, 0.0038, 0.003, 0.002, ceramic, 3)
  }
  for (let i = 0; i < 4; i++) {
    const yaw = PI * (0.25 + i * 0.5)
    const u = hub * Math.SQRT2
    B.origin(0, 0, 0, yaw)
    B.beam([0, 0.053, 0.035], [0, 0.069, u], 0.0245, jet)
    B.beam([0, 0.047, 0.081], [0, -0.071, 0.157], 0.0084, ceramic)
    if (fine) {
      B.beam([0, 0.067, 0.053], [0, 0.083, u], 0.0051, satin, 2)
      B.beam([0, 0.059, 0.061], [0, 0.075, u], 0.0188, ceramic)
      B.box(0, -0.072, 0.16, 0.0135, 0.009, 0.022, rubber)
      B.box(0, -0.066, 0.153, 0.014, 0.0053, 0.015, jet)
      B.beam([0, 0.063, u - 0.011], [0, -0.043, 0.139], 0.0037, satin, 2)
      for (let sign of [-1, 1]) {
        B.beam([sign * 0.012, 0.053, 0.082], [sign * 0.012, 0.067, 0.182], 0.0027, honey, 4)
        B.box(sign * 0.012, 0.061, 0.131, 0.0045, 0.011, 0.013, jet)
      }
      B.tube(0, 0.05, u, 0.022, 0.036, jet, 2, 12)
      B.tube(0, 0.078, u, 0.023, 0.004, honey, 4, 12)
      B.tube(0, 0.085, u, 0.019, 0.013, stainless, 2, 12, 0.015)
      B.tube(0, 0.098, u, 0.014, 0.006, jet, 0, 12, 0.003)
      B.tube(0, 0.045, u, 0.017, 0.009, ceramic, 3, 12)
      ring(0, 0.044, u, 0.002, 0.017, 0.001, ceramic, 3, 12)
      // Thin ducts with raised collars. The blade path doesn't touch
      // the ribs or stop tabs even when the stem banks with the craft.
      const edge = rotor + 0.0081
      ring(0, 0.083, u, edge, edge, 0.018, jet, 2, 34)
      ring(0, 0.101, u, edge, edge + 0.002, 0.003, ceramic, 0, 34)
      ring(0, 0.081, u, edge - 0.003, edge, 0.002, ceramic, 0, 34)
      for (let k of [0, 1, 2, 3]) {
        const a = (tau * k) / 4
        const x = edge * sin(a),
          z = u + edge * cos(a)
        B.beam([0, 0.059, u], [x, 0.083, z], 0.0041, jet, 2)
        B.box(x, 0.09, z, 0.005, 0.012, 0.004, ceramic)
      }
      B.box(0, 0.092, u + edge, 0.028, 0.015, 0.004, jet)
      B.box(0, 0.092, u + edge + 0.003, 0.021, 0.006, 0.003, i === 0 || i === 3 ? 0xf24c27 : 0x38cf98, 4)
    } else {
      B.tube(0, 0.046, u, 0.021, 0.051, satin, 2, 6, 0.016)
      ring(0, 0.084, u, 0.115, 0.115, 0.015, jet, 2, 12)
    }
  }
  return B.build()
}
export function disks() {
  const B = new Batch()
  for (let i = 0; i < 4; i++) {
    B.origin(0, 0, 0, PI * (0.25 + i * 0.5))
    const h = 0.094,
      u = hub * Math.SQRT2,
      r = rotor
    B.quad([-r, h, u + r], [r, h, u + r], [r, h, u - r], [-r, h, u - r], 0xffffff, i)
  }
  return B.build()
}
