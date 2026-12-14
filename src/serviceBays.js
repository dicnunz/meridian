import { C, R, ground } from './land.js'

// Recessed technical ways on the inside of the two pressure bulkheads.
// All equipment clears the final road and the aircraft turnaround zone.
// One bay is a 1024th of a turn. The frame and painted deck lines share
// the same datum and are bent by the same projection as the terrain.
export const width = C / 1024,
  course = 40.96,
  rim = 49999.25
const iron = 0x303940,
  grey = 0x69767c,
  alloy = 0x879698,
  indigo = 0x2e444b,
  white = 0xc7c9bd,
  ochre = 0xb76234,
  orange = 0xe79f48,
  black = 0x172329,
  panel = 0xffe9bb,
  red = 0xff804d,
  deck = 35.495
export function colonnade(B) {
  B.box(0, course / 2, 0.972, 3.878, course + 0.012, 1.971, iron)
  for (const s of [-1, 1]) {
    B.box(1.836 * s, course / 2, 1.742, 0.562, course + 0.012, 1.991, alloy)
    B.box(1.836 * s, course / 2, 2.813, 0.838, course + 0.012, 0.167, grey)
    B.box(s * width * 0.25, course / 2, 0.323, 0.918, course + 0.014, 0.695, grey)
    B.box(s * width * 0.25, course / 2, 0.694, 1.073, course + 0.014, 0.138, alloy)
  }
  for (let j = 0; j < 4; j++) {
    const y = course * j * 0.25
    B.beam([-1.542, y, 2.276], [1.542, y + 5.12, 2.276], 0.255, grey)
    B.beam([1.542, y + 5.12, 2.276], [-1.542, y + 10.24, 2.276], 0.255, grey)
    B.box(0, y + 0.191, 2.441, 3.557, 0.354, 0.446, alloy)
  }
  for (let j = 0; j < 4; j++) {
    const x = width * ((j + 0.5) * 0.25 - 0.5)
    B.box(x, deck - 0.331, 1.824, width * 0.25, 0.579, 3.693, indigo)
    B.box(x, deck - 0.146, 3.738, width * 0.25, 0.257, 0.184, grey)
    B.box(x, deck - 0.031, 3.797, width * 0.25, 0.099, 0.149, white)
    B.beam([x, deck - 4, 0.262], [x, deck - 0.589, 3.54], 0.362, alloy)
    B.box(x, deck - 2.095, 0.242, 0.421, 4.139, 0.63, grey)
    B.box(x + 1.981, deck - 0.14, 3.832, 2.281, 0.132, 0.08, orange)
    B.box(x - 1.714, deck - 0.14, 3.832, 0.27, 0.132, 0.08, orange)
    B.box(x, deck + 1.092, 3.527, width * 0.25, 0.086, 0.082, alloy)
    B.box(x, deck + 4.127, 0.466, width * 0.25, 0.242, 0.952, iron)
  }
  B.box(0.5 * width - 0.51, course / 2, 0.84, 1.02, course + 0.018, 1.72, alloy)
  B.box(-0.5 * width + 0.51, course / 2, 0.84, 1.02, course + 0.018, 1.72, alloy)
}
export function fittings(B) {
  // Twin supply mains, flanges, landing lights, a caged ladder and the
  // rails facing out over the sea wall. This level draws on close passes.
  for (const s of [-1, 1]) {
    B.tube(s * 2.775, -0.001, 0.986, 0.312, course + 0.002, grey, 0, 9)
    B.tube(s * 3.48, -0.001, 0.614, 0.18, course + 0.002, ochre, 0, 7)
    for (let j = 0; j < 5; j++) {
      const y = (j + 0.223) * course * 0.2
      B.tube(s * 2.775, y, 0.986, 0.393, 0.178, white, 0, 8)
      B.tube(s * 3.48, y, 0.614, 0.266, 0.113, iron, 0, 7)
      B.box(s * 2.785, y - 0.069, 0.292, 0.82, 0.29, 0.693, black)
    }
  }
  for (let j = 0; j < 4; j++) {
    const x = width * ((j + 0.5) * 0.25 - 0.5)
    B.box(x, deck + 0.518, 3.527, width * 0.25, 0.052, 0.052, alloy)
    B.box(x, deck + 0.104, 3.527, width * 0.25, 0.192, 0.085, ochre)
    for (let i = 0; i < 11; i++) {
      const u = x + width * 0.25 * ((i + 0.5) / 11 - 0.5)
      B.box(u, deck + 0.493, 3.526, 0.068, 1.198, 0.064, grey)
    }
    B.box(x, deck - 1.047, 1.937, width * 0.25, 0.159, 0.206, grey)
    B.box(x, deck - 0.612, 3.61, width * 0.25, 0.127, 0.268, black)
    for (let i = -2; i <= 2; i++) {
      B.box(x + i * 4.288, deck - 0.849, 2.489, 0.176, 0.647, 2.448, grey)
    }
    for (const s of [-1, 1]) {
      B.box(x + s * 3.818, deck + 3.723, 0.988, 3.492, 0.427, 0.45, iron)
      B.box(x + s * 3.818, deck + 3.583, 1.08, 3.142, 0.23, 0.31, panel, 1)
      B.box(x + s * 7.471, deck - 1.124, 2.202, 0.217, 0.245, 2.883, iron)
      B.box(x + s * 7.471, deck - 1.137, 3.688, 0.149, 0.148, 0.164, red, 1)
    }
  }
  // Only one ladder per bay. It rests against a paired side rib with a
  // small landing every ten metres.
  const x = width * 0.25 + 1.962
  for (const s of [-1, 1]) B.box(x + s * 0.343, course / 2, 0.923, 0.093, course, 0.116, grey)
  for (let k = 0; k < 128; k++) B.box(x, 0.183 + (k * course) / 128, 0.909, 0.699, 0.047, 0.059, alloy)
  for (let k = 0; k < 8; k++) {
    const y = (course / 8) * (k + 0.312)
    B.box(x, y, 0.453, 0.858, 0.134, 0.916, iron)
    B.box(x, y + 1.871, 1.292, 1.371, 0.093, 1.688, grey)
    B.box(x, y + 1.979, 2.106, 1.437, 0.259, 0.162, ochre)
  }
}

export const slots = [1024, 160]
export function visitBays(eye, fast, close, place) {
  const { x, y, z } = eye
  const gap = rim - Math.abs(z)
  const limit = close ? (fast ? 81 : 192) : fast ? 693 : 1011
  if (gap >= limit || y > 5750) return
  const sign = Math.sign(z)
  const x0 = Math.round(x / width),
    y0 = Math.floor(y / course)
  const a = Math.ceil((limit * 1.6) / width) + 1
  const b = Math.ceil(limit / course) + 1
  for (let i = x0 - a; i <= x0 + a; i++) {
    const u = width * i
    const sx = (u - x) * (1 - y / R)
    if (Math.abs(sx) > limit + width * 0.5) continue
    const top = y <= limit + 474 ? Math.max(154, ground(u, sign * 49990) + 43) : 154
    const angle = (u - x) / R
    const s = Math.sin(angle),
      c = Math.cos(angle)
    for (let j = Math.max(0, y0 - b); j <= y0 + b; j++) {
      const v = course * j
      if (v >= top && (v < 415 || v + course > 1292) && (v < 4503 || v + course > 4797)) continue
      const radial = R - v - 0.5 * course
      const dx = radial * s,
        dy = R - y - radial * c,
        dz = sign * (gap - 1.99)
      const r = Math.hypot(dx, dy, dz)
      if (r >= limit) continue
      const f = Math.min(1, (limit - r) / (limit * 0.294))
      place(u, v, sign, f * f * (3 - 2 * f), dx, dy, dz, r)
    }
  }
}
