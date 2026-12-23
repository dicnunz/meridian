// Small fittings on the side of a house most often seen from a
// garden. Leave the centre of each sill aligned with the parallax room.
import { place, stone, zinc } from './shell.js'
import { backLot, grade, clearanceOf } from './scullery.js'
import { grounds } from './grounds.js'
import { serviceDoor } from './serviceDoor.js'
import { course } from '../downtown/materials.js'
import { panel, garden } from './doors.js'
import { can } from '../downtown/backyard.js'
const { min, max, abs, round } = Math
const steel = 0x474f51,
  pipe = 0x4b4740,
  pale = 0xb8b3a5,
  gray = 0x696862,
  black = 0x1b2627
const earth = 0x43352a
const sides = [-1, 1]
function gully(B, lot, fine) {
  const { b, shop, works, c } = lot
  const { w, h, seed } = b
  const color = seed & 4 ? steel : seed & 128 ? c.chalk : pipe
  const metal = works || shop
  const gutter = b.roof !== 0
  const line = h - (gutter ? 0.213 : 0.159)
  if (!fine) course(B, 0, line, 0.349, w + 0.316, 0.117, 0.173, color, 14)
  for (let side of sides) {
    if (side > 0 && seed & 32 && w < 15) continue
    const x = side * (w * 0.5 - 0.205)
    const gl = grade(b, x, 0.193)
    const low = gl + 0.176
    if (low > line - 0.31) continue
    const breadth = metal ? 0.136 : 0.099
    const v = 0.201
    if (!fine) {
      B.box(x, (line + low) * 0.5, v, breadth, line - low, breadth, color, metal ? 9 : 14)
      continue
    }
    B.box(x, line - 0.093, 0.197, 0.195, 0.192, 0.25, color, 14)
    B.beam([x, low + 0.08, v], [x, gl + 0.086, 0.388], breadth + 0.017, color, 14)
    B.box(x, gl + 0.036, 0.427, 0.222, 0.077, 0.324, zinc, 61)
    for (let j = low + 0.448; j < line - 0.291; j += 2.234) {
      B.box(x, j, v * 0.65, 0.072, 0.067, 0.271, gray, 14)
      B.box(x, j, v, breadth + 0.028, 0.059, breadth + 0.041, zinc, 9)
    }
  }
  if (fine && gutter) {
    course(B, 0, line + 0.042, 0.361, w + 0.324, 0.032, 0.045, zinc, 14)
    const clips = round(w / 1.547)
    for (let j = 0; j <= clips; j++) {
      const x = w * (j / clips - 0.5)
      course(B, x, line, 0.372, 0.032, 0.138, 0.254, color, 14)
    }
  }
}
function sashLine(B, lot, fine) {
  const { b, shop, home, c, door, trim, window: width, spacing, n, high } = lot
  const { seed, floors } = b
  const seam = seed % 7 === 3 ? steel : c.ink
  const plank = c.sash === 394 || (c.sash === 390 && b.kind !== 'shops')
  const yStart = shop ? b.first : high
  const yStep = shop ? (b.h - b.first) / max(1, floors - 1) : high
  for (let i = 0; i < n; i++) {
    const k = seed + 11491 * i
    const u = spacing * (i + 0.5 - n * 0.5)
    const bottom = grade(b, u, 0.19)
    const shutters = plank && seed & 4
    for (let j = 0; j < (fine ? min(floors, 4) : 1); j++) {
      if (door && !j && i === door.place) continue
      const h = j ? yStep : high
      const start = j ? yStart + yStep * (j - 1) : 0
      const base = start + trim * h
      const top = start + (1 - trim) * h
      const y = (base + top) * 0.5
      const light = top - base
      if (bottom > top - 0.347) continue
      const chalk = shop && j === 0 ? c.ink : c.chalk
      if (!fine) {
        if (base > bottom + 0.044)
          course(
            B,
            u,
            base - 0.062,
            0.187,
            width + 0.249,
            0.112,
            0.214,
            plank ? chalk : stone,
            plank ? 51 : 61,
          )
        continue
      }
      if (j && base > bottom + 0.046)
        course(
          B,
          u,
          base - 0.058,
          0.159,
          width + 0.217,
          0.106,
          0.194,
          plank ? chalk : stone,
          plank ? 51 : 61,
        )
      if (j >= 2) continue
      if ((seed & 3) !== 0 || j === 0)
        course(B, u, top + 0.058, 0.105, width + 0.221, 0.111, 0.123, chalk, plank ? 51 : 61)
      for (let s of sides) {
        const x = u + s * (width * 0.5 + 0.029)
        course(B, x, y, 0.053, 0.06, light + 0.041, 0.057, chalk, plank ? 51 : 14)
        if (shutters) {
          const d = spacing * 0.5 - width * 0.5 - 0.159
          const f = u + s * (width * 0.5 + d * 0.5 + 0.09)
          if (d < 0.206) continue
          course(B, f, y, 0.083, d, light + 0.072, 0.105, seam, 51)
          if (j === 0) {
            panel(B, f, y, 0.09, d - 0.055, light - 0.131, black, 14)
            for (let i = 0; i < 9; i++)
              course(B, f, y + (i - 4) * light * 0.094, 0.109, d - 0.067, light * 0.082, 0.038, c.ink, 51)
          }
        }
      }
      if (j && home && k % 3 === 1 && i % 2 === 0) {
        const w = width * 0.826
        course(B, u, base + 0.063, 0.324, w, 0.183, 0.271, c.ink, 51)
        course(B, u, base + 0.148, 0.349, w + 0.039, 0.044, 0.336, plank ? seam : pale, 14)
        course(B, u, base + 0.166, 0.285, w - 0.043, 0.028, 0.219, earth, 8)
        garden(B, k, u, base + 0.169, 0.208, w - 0.071, 0)
      }
    }
  }
}
function kitchen(B, t, fine) {
  const { door, home, b, n, spacing, depth, c } = t
  const { seed } = b
  const side = door ? (door.x < 0 ? 1 : -1) : seed & 64 ? 1 : -1
  const w = side * (n - 1) * spacing * 0.5
  if (!home && depth > 0.856) {
    const bins = depth > 1.34 && seed & 8 ? 2 : 1
    for (let i = 0; i < bins; i++) {
      const x = w + (i - (bins - 1) * 0.5) * 0.662
      const y = grade(b, x, 0.51)
      if (abs(grade(b, x + 0.318, 0.503) - grade(b, x - 0.318, 0.503)) < 0.143)
        can(B, x, y + 0.014, 0.493, seed + i * 103, fine)
    }
  }
  // The pipe runs on a wall pier, avoiding doors and downpipes.
  const u = w - side * spacing * 0.5
  const y = grade(b, u, 0.133)
  const span = min(0.385, spacing * t.margin * 1.287)
  if (!fine) {
    course(B, u, y + 1.193, 0.247, span, 0.49, 0.266, seed & 16 ? gray : c.chalk, 14)
    B.box(u, y + 0.511, 0.106, 0.07, 1.102, 0.074, zinc, 9)
    return
  }
  course(B, u, y + 1.411, 0.263, span + 0.036, 0.056, 0.272, zinc)
  const width = span - 0.059
  course(B, u, y + 1.182, 0.253, width, 0.351, 0.024, zinc)
  course(B, u, y + 1.241, 0.273, width * 0.756, 0.092, 0.026, black)
  panel(B, u, y + 1.242, 0.277, width * 0.535, 0.061, 0xaba577, 14)
  course(B, u, y + 1.067, 0.276, 0.039, 0.034, 0.026, seed & 4 ? 0x9d4033 : 0x435042)
  B.box(u, y + 0.143, 0.113, 0.131, 0.081, 0.127, steel, 14)
  for (let h of [0.324, 0.771]) course(B, u, y + h, 0.169, 0.146, 0.037, 0.184, steel, 14)
  if (seed & 4096) {
    const h = min(t.b.h - 0.541, y + 2.641)
    if (h > y + 1.553) B.box(u, (y + 1.386 + h) * 0.5, 0.082, 0.037, h - y - 1.386, 0.035, zinc, 9)
  }
}
export function rear(B, b, p, edge, fine) {
  const depth = clearanceOf(p, edge, b)
  const lot = backLot(b, depth)
  B.x = b.x - b.d * 0.5 * b.b
  B.z = b.z - b.d * 0.5 * b.a
  B.y = b.y
  B.a = -b.a
  B.b = -b.b
  serviceDoor(B, lot, fine)
  gully(B, lot, fine)
  sashLine(B, lot, fine)
  kitchen(B, lot, fine)
  grounds(B, lot, fine)
  place(B, b)
}
