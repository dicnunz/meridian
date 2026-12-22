// The old tower shell remains visible overhead and behind the new
// shopfront. Keep the face, sill, pane and shop fittings at separate
// depths so the mullions stand out from either end of the pavement.
import { joinery, underOpening } from './joinery.js'
import { counterPlan } from './display/plan.js'
import { enamelBoard, signSpan } from './composing.js'
import { panel } from '../counties/doors.js'
import { set, course, black } from './materials.js'
const { min, max, sin, cos, PI, round, floor } = Math
const pair = [-1, 1]
function closed(B, p, c, base) {
  const w = p.w - 0.033
  const h = p.h
  const l = p.lip
  course(B, 0, (p.top + base) * 0.5, l, w, p.top - base, l + 0.06, c.wall, c.casing)
  course(B, 0, h - 0.132, l + 0.118, w, 0.238, l + 0.139, c.chalk, 58)
  const n = max(1, round(w / 2.594))
  for (let k = 0; k < n; k++) {
    const u = ((k + 0.5 - n * 0.5) * w) / n
    const height = min(1.394, h - 0.503)
    course(B, u, h * 0.49, l + 0.121, w / n - 0.262, height, 0.141, c.mullion, 14)
    if (height > 0.686 && h > 1.56) {
      const sign = p.signVisible && k === floor(n / 2)
      const size = w / n - 0.473
      if (sign)
        enamelBoard(
          B,
          c.tenant,
          u,
          h * 0.49,
          l + 0.132,
          size,
          min(0.612, height - 0.112),
          0,
          c.colour,
          true,
        )
      else panel(B, u, h * 0.49, l + 0.13, size, height - 0.112, 0x494e4b, 9)
    }
  }
}
function head(B, x, p, c, details) {
  // The arch springs from the cap of the jamb. The reveal behind
  // the stone catches several strips of shadow near the glazing.
  const width = c.interval
  const l = p.lip + 0.067,
    rise = min(0.57, width * 0.263),
    base = c.line - rise
  const count = details ? 14 : 8
  const pos = (j, dr = 0) => {
    const phi = (j / count) * PI
    return [x - (width * 0.5 + dr) * cos(phi), base + (rise + 0.84 * dr) * sin(phi)]
  }
  if (!details) {
    for (let j = 0; j < count; j++) {
      const a = pos(j),
        b = pos(j + 1)
      B.quad(
        [a[0], a[1], l],
        [b[0], b[1], l],
        [b[0], c.line + 0.073, l],
        [a[0], c.line + 0.073, l],
        c.wall,
        c.casing,
        b[0] - a[0],
        rise,
      )
      B.quad(
        [a[0], a[1], l - 0.147],
        [b[0], b[1], l - 0.147],
        [b[0], b[1], l],
        [a[0], a[1], l],
        c.mullion,
        14,
      )
    }
    return
  }
  const face = l + 0.053
  for (let j = 0; j < count; j++) {
    const dr = min(0.158, c.jamb * 0.427)
    const a = pos(j + 0.013),
      b = pos(j + 0.987),
      s = pos(j + 0.987, dr),
      t = pos(j + 0.013, dr)
    B.quad(
      [...a, face],
      [...b, face],
      [...s, face],
      [...t, face],
      c.plaster,
      58,
      0.26,
      dr,
      0.941 + 0.082 * cos(j * 3.361),
    )
    B.quad([...s, face - 0.07], [...s, face], [...t, face], [...t, face - 0.07], c.chalk, 58, 0.26, 0.095)
    B.quad(
      [...b, face],
      [...a, face],
      [...a, face - 0.081],
      [...b, face - 0.081],
      c.chalk,
      58,
      0.26,
      0.081,
      0.72,
    )
  }
  course(B, x, c.line + 0.041, face + 0.077, 0.198, 0.361, 0.259, c.chalk, 58)
  if (p.style === 0) {
    for (let j = -2; j <= 2; j++) {
      const phi = (j * PI) / 6
      B.beam(
        [x, base - 0.033, l - 0.011],
        [x + sin(phi) * width * 0.496, base + cos(phi) * rise, l - 0.011],
        0.039,
        c.trim,
        14,
      )
    }
  }
}
export function masonry(B, t, wall, p, c, detail) {
  set(B, p)
  const { w, h, lip, top } = p
  const { line, back, step, jamb, glass, plinth, interval } = c
  const base = p.low - p.y - 0.411
  if (!detail) B.block(0, (base + h) * 0.5, lip * 0.5, w + 0.014, h - base, lip + 0.074)
  if (p.compact) {
    if (!detail) closed(B, p, c, base)
    return
  }
  if (!detail) {
    const bulk = p.w - 0.013
    underOpening(
      B,
      c,
      0,
      (plinth + base) * 0.5,
      lip + 0.069,
      bulk,
      plinth - base,
      lip + 0.145,
      p.style === 2 ? 0x745342 : 0x858178,
      61,
    )
    underOpening(B, c, 0, plinth, lip + 0.151, w + 0.013, 0.148, 0.292, c.chalk, 61)
    const w0 = w - jamb * 1.871
    const bottom = c.gate ? c.gate.sill + 0.003 : plinth
    // Leave the bay of glass unobstructed. A parallax interior
    // recedes behind the actual shelf, even at the broad detail level.
    B.quad(
      [-w0 * 0.5, bottom, back],
      [w0 * 0.5, bottom, back],
      [w0 * 0.5, line, back],
      [-w0 * 0.5, line, back],
      counterPlan(c.tenant),
      c.gate ? 926 : 925,
      w0,
      line - bottom,
      1,
    )
    course(B, 0, (line + top) * 0.5, lip + 0.012, bulk, top - line, lip + 0.081, c.wall, c.casing)
    course(B, 0, h - 0.026, lip + 0.265, w + 0.029, 0.201, lip + 0.297, c.plaster, c.arch ? 58 : 14)
    for (let k = 0; k <= c.count; k++) {
      const x = (k - 0.5 * c.count) * step
      const edge = !k || k === c.count
      const front = edge || c.arch ? lip + 0.116 : lip + 0.061
      const colour = edge || c.arch ? c.wall : c.mullion
      course(
        B,
        x,
        (line + plinth) * 0.5,
        front,
        jamb,
        line - plinth + 0.126,
        front + 0.056,
        colour,
        edge || c.arch ? c.casing : 14,
      )
    }
    // Keep a painted panel above a low row of windows when the
    // adjacent gallery sits high on its foundation.
    if (top - h > 0.318) {
      const h0 = (h + top) * 0.5
      course(B, 0, h0, lip + 0.047, w - 0.166, top - h - 0.157, 0.159, c.colour, 14)
      for (let k = 0; k < c.count; k++) {
        const x = (k + 0.5 - 0.5 * c.count) * step
        course(B, x, h0, lip + 0.084, interval - 0.241, top - h - 0.26, 0.148, c.chalk, 58)
      }
    }
    if (p.signVisible) {
      const height = min(0.741, (w - 0.713) * 0.25)
      const length = signSpan(c.tenant, w, height)
      const fascia = c.awning && (c.arcade || !p.awning)
      const face = fascia ? p.depth - 0.014 : lip + 0.268
      const a = line + (fascia ? height * 0.5 + 0.143 : (h - line) * 0.488)
      if (fascia) {
        B.box(0, a, face - 0.261, length + 0.14, height + 0.128, 0.133, c.colour, 14)
        for (let s of pair) {
          B.box(s * length * 0.332, line + 0.238, face - 0.179, 0.071, 0.713, 0.079, c.trim, 14)
          B.beam(
            [s * length * 0.327, line + 0.353, face - 0.297],
            [s * length * 0.327, line - 0.067, face - 0.841],
            0.054,
            c.mullion,
            14,
          )
        }
      }
      course(B, 0, a, face, length + 0.144, height + 0.133, 0.355, c.mullion, 14)
      enamelBoard(B, c.tenant, 0, a, face + 0.014, length, height, 0, c.colour)
    } else {
      course(B, 0, line + 0.241, lip + 0.064, w - 0.216, 0.316, 0.248, c.colour, 14)
    }
    const awning = c.awning && p.awning && !c.arcade
    if (c.awning && !awning) {
      course(
        B,
        0,
        line - 0.084,
        p.depth,
        w - 0.133,
        0.197,
        p.depth - lip + 0.178,
        c.arcade ? c.plaster : c.mullion,
        c.arcade ? 58 : 14,
      )
    }
  } else {
    underOpening(B, c, 0, plinth + 0.083, lip + 0.12, w - 0.027, 0.046, 0.17, c.trim, 14)
    course(B, 0, h - 0.183, lip + 0.185, w + 0.01, 0.048, 0.388, c.trim, 14)
    course(B, 0, h - 0.232, lip + 0.102, w - 0.112, 0.041, 0.211, black, 14)
    if (top - h > 0.56) {
      const n = min(21, round(w * 1.158))
      for (let k = 0; k < n; k++) {
        const x = w * ((k + 0.5) / n - 0.5)
        const high = top - h - 0.267
        course(B, x, (h + top) * 0.5, lip + 0.163, 0.194, high, 0.126, c.trim, 14)
      }
    }
    for (let k = 0; k <= c.count; k++) {
      const x = (k - 0.5 * c.count) * step
      course(
        B,
        x,
        (plinth + line) * 0.5,
        lip + 0.131,
        jamb * 0.41,
        line - plinth,
        0.146,
        c.arch ? c.plaster : c.mullion,
        c.arch ? 58 : 14,
      )
      course(B, x, plinth + 0.186, lip + 0.193, jamb + 0.074, 0.351, 0.281, c.chalk, 58)
      if (c.arch) {
        const spring = line - min(0.57, interval * 0.263)
        course(B, x, spring - 0.043, lip + 0.174, jamb + 0.093, 0.132, 0.3, c.plaster, 58)
        course(B, x, spring - 0.155, lip + 0.156, jamb + 0.036, 0.057, 0.276, c.trim, 14)
      } else {
        course(B, x, line - 0.081, lip + 0.138, jamb + 0.037, 0.156, 0.199, c.trim, 14)
      }
      if (p.style !== 1 && jamb > 0.204) {
        course(
          B,
          x,
          (line + plinth - 0.21) * 0.5,
          lip + 0.158,
          0.055,
          line - plinth - 0.965,
          0.095,
          c.trim,
          14,
        )
      }
    }
  }
  for (let k = 0; k < c.count; k++) {
    const x = (k + 0.5 - 0.5 * c.count) * step
    if (c.arch) head(B, x, p, c, detail)
    if (c.gate?.i === k) {
      joinery(B, p, c, detail)
      continue
    }
    if (!detail) {
      const bar = c.arch ? line - min(0.57, interval * 0.263) : line - 0.521
      course(B, x, bar, glass + 0.048, interval + 0.035, 0.084, 0.132, c.mullion, 14)
      if (!c.arch && interval > 1.88)
        course(B, x, (line + plinth) * 0.5, glass + 0.052, 0.056, line - plinth, 0.124, c.mullion, 14)
    } else {
      B.box(x, line - 0.052, back + (glass - back) * 0.417, interval * 0.572, 0.057, 0.106, 0xfff1be, 68)
      for (let s of pair) {
        const y = plinth + (line - plinth) * 0.5
        course(
          B,
          x + s * (interval * 0.5 - 0.019),
          y,
          glass + 0.084,
          0.043,
          line - plinth,
          0.164,
          c.trim,
          14,
        )
      }
    }
  }
}
export function floorplate(B, t, detail) {
  // Subsoil can fall away from an existing tower at the downhill
  // corner. Carry the footing past the deepest point beneath the slab.
  if (detail || t.bottom >= t.base - 0.046 || t.entry) return
  const h = t.base - t.bottom + 0.794
  const y = t.bottom + h * 0.5 - 0.736
  B.origin(t.a, y, t.b)
  if (!t.cut) {
    B.box(0, 0, 0, t.w - 0.018, h, t.d - 0.018, 0x706c65, 61)
    B.block(0, 0, 0, t.w, h, t.d)
  } else {
    B.box(0, 0, 0, t.w - 0.02, h, t.d - 2 * t.cut, 0x706c65, 61)
    B.box(0, 0, 0, t.w - 2 * t.cut, h - 0.014, t.d - 0.02, 0x817a72, 61)
    B.block(0, 0, 0, t.w, h, t.d - 2 * t.cut)
    B.block(0, 0, 0, t.w - 2 * t.cut, h, t.d)
  }
}
