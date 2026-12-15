import { placement } from '../placements.js'
import { C, M, jewel, spline } from '../../bell/iron.js'
import { pivot, turned, pipe } from '../../craft.js'
import { plinth, collar } from '../signalBox.js'
import { cable, arm, copper, messenger } from './contact.js'
import { lerp } from '../axis.js'
const { atan2, hypot, PI } = Math
const green = 0x24413d,
  bronze = 0xb78843,
  oxide = 0x386863

export function registration(B, k) {
  plinth(B, k, true)
  const z = arm
  const y = 6.516
  if (!k) {
    B.box(0, 3.659, 0, 0.184, 6.679, 0.184, C.iron, M.iron)
    B.beam([0, 6.271, 0], [0, 6.438, z + 0.271], 0.107, green, M.iron)
    B.beam([0, 4.641, 0], [0, 5.201, z], 0.073, C.iron, M.iron)
    B.box(0, 5.477, z, 0.052, 1.377, 0.052, C.iron, M.iron)
    return
  }
  const n = k === 1 ? 7 : 14
  B.tube(0, 0.654, 0, 0.105, 6.307, green, M.iron, n, 0.081)
  B.box(0, y, z * 0.511, 0.102, 0.121, z + 0.424, green, M.iron)
  // Insulated outrigger under the span wire. The shoe runs directly
  // beneath the clamp. The stay below the arm clears both deck edges.
  B.beam([0, 6.927, 0], [0, y, z + 0.161], 0.048, C.copper, M.copper)
  B.beam([0, 4.354, 0], [0, 5.218, z], 0.072, green, M.iron)
  B.beam([0, 5.278, 0.007], [0, 5.09, z], 0.049, C.iron, M.iron)
  B.beam([0, y - 0.05, z], [0, 4.819, z], 0.036, C.night, M.iron)
  B.tube(0, y - 0.515, z, 0.071, 0.479, C.light, M.ceramic, 9)
  B.box(0, 4.821, z, 0.146, 0.064, 0.096, C.copper, M.brass)
  for (let h of [4.331, 5.251, y - 0.119, y + 0.296]) collar(B, 0, h, 0, 0.13, 0.077, n, bronze, M.brass)
  for (let h of [5.246, 5.292, 5.338]) B.tube(0, h, z, 0.094, 0.028, C.cream, M.ceramic, 9)
  if (k === 1) return
  for (let h of [1.031, 1.888, 3.765, 4.214, 4.511, 5.144, 5.421, 6.492, 6.881])
    collar(B, 0, h, 0, h < 2 ? 0.128 : 0.117, 0.027, n, C.mould, M.brass)
  B.tube(0, 6.955, 0, 0.136, 0.064, C.night, M.iron, 12, 0.088)
  jewel(B, 0, 7.078, 0, 0.084, 0.105, bronze, M.brass, 10, 7)
  turned(
    B,
    0,
    5.977,
    z,
    [
      [0.022, 0],
      [0.027, 0.083],
      [0.102, 0.093],
      [0.114, 0.104],
      [0.06, 0.116],
      [0.055, 0.139],
      [0.106, 0.156],
      [0.114, 0.172],
      [0.05, 0.181],
      [0.049, 0.205],
      [0.107, 0.224],
      [0.092, 0.24],
      [0.029, 0.256],
      [0.027, 0.512],
    ],
    C.cream,
    M.ceramic,
    11,
  )
  for (let s of [-1, 1]) {
    B.box(s * 0.056, 4.849, z, 0.018, 0.136, 0.058, bronze, M.copper)
    B.box(s * 0.058, y + 0.038, 1.759, 0.018, 0.029, 3.601, oxide, M.copper)
    B.box(s * 0.071, y - 0.069, z, 0.016, 0.244, 0.081, bronze, M.brass)
    B.tube(s * 0.048, 4.821, z, 0.012, 0.061, C.steel, M.steel, 6)
  }
  pivot(B, 0, 0, 0, -PI / 2, () => {
    // Little curled web cast into the triangular bracket.
    spline(
      B,
      [0.074, 5.429, 0],
      [0.341, 6.101, 0],
      [0.608, 6.451, 0],
      [1.243, 6.463, 0],
      0.047,
      green,
      M.iron,
      9,
      5,
    )
    spline(
      B,
      [0.438, 6.033, 0],
      [0.389, 6.274, 0],
      [0.062, 6.023, 0],
      [0.336, 5.962, 0],
      0.029,
      bronze,
      M.brass,
      9,
      5,
    )
    jewel(B, 0.541, 6.122, 0, 0.048, 0.065, bronze, M.brass, 7, 5)
  })
  // Service hatch, numbered lug, rivet, loop and grounding conduit.
  B.box(0, 1.339, 0.094, 0.137, 0.283, 0.044, C.night, M.iron)
  B.box(0, 1.339, 0.121, 0.111, 0.257, 0.022, green, M.iron)
  B.box(0, 1.401, 0.136, 0.088, 0.032, 0.007, C.mould, M.brass)
  jewel(B, 0.029, 1.296, 0.142, 0.011, 0.014, C.steel, M.steel, 6, 4)
  pipe(
    B,
    [
      [0, 0.278, -0.134],
      [0, 0.776, -0.159],
      [0.006, 0.824, -0.127],
      [0, 1.126, -0.111],
      [0, 4.13, -0.111],
      [0, 4.254, -0.25],
      [0, 4.342, -0.245],
      [0, 4.366, -0.101],
    ],
    0.014,
    C.copper,
    M.copper,
    6,
  )
  for (let h of [1.291, 2.477, 3.673]) B.box(0, h, -0.113, 0.056, 0.023, 0.048, C.mould, M.iron)
}

function stretch(rows, a, b, width) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2]
  const c = hypot(dx, dz)
  const p = placement(
    (a[0] + b[0]) * 0.5,
    (a[1] + b[1]) * 0.5,
    (a[2] + b[2]) * 0.5,
    c ? atan2(dx, dz) : 0,
    -3,
    0,
    atan2(dy, c),
    0,
    0,
    width,
    width,
    hypot(c, dy) + 0.006,
  )
  rows.push(p)
}
export function copperTape(B) {
  B.box(0, 0, 0, 0.031, 0.034, 1, 0x835234, M.copper)
}
export function suspension(B) {
  B.box(0, 0, 0, 0.024, 0.024, 1, 0x29312e, M.iron)
}
export function dropper(B, k) {
  B.box(0, 0, 0, 0.069, 0.053, 0.067, C.mould, M.brass)
  if (k) {
    B.box(0, 0.036, 0, 0.033, 0.071, 0.033, green, M.iron)
    for (let i of [-1, 1]) B.tube(0, -0.019, i * 0.022, 0.008, 0.049, C.steel, M.steel, 5)
  }
}

export function hangLine(solid, field) {
  const wires = cable()
  const rows = { pole: [], wire: [], suspension: [], grip: [] }
  for (let m of wires.list) {
    const [x, z] = m.stand
    rows.pole.push(placement(x, m.height, z, m.angle))
    solid.circle(m.stand, m.height - 0.181, 0.224, 7.317)
    field.shade(x, z, 0.615, 0.52)
  }
  for (let sp of wires.spans) {
    const { a, b, n, sag } = sp
    const base = [a.p[0], a.height + copper, a.p[1]]
    const end = [b.p[0], b.height + copper, b.p[1]]
    stretch(rows.wire, base, end, 1)
    const angle = atan2(b.p[0] - a.p[0], b.p[1] - a.p[1])
    let last = [a.p[0], a.height + messenger, a.p[1]]
    for (let j = 1; j <= n; j++) {
      const t = j / n,
        [x, z] = lerp(a.p, b.p, t)
      const h = a.height + (b.height - a.height) * t
      const high = [x, h + messenger - 4 * sag * t * (1 - t), z]
      stretch(rows.suspension, last, high, 1)
      if (j < n) {
        const lower = [x, h + copper + 0.024, z]
        stretch(rows.suspension, lower, high, 0.638)
        rows.grip.push(placement(x, lower[1] + 0.014, z, angle))
      }
      last = high
    }
  }
  return { wires, rows }
}
