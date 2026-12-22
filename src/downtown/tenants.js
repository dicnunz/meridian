// A terraced house is read at three scales. From the tram the party
// line, fire stops and roof silhouette come first. At the kerb the
// stone steps and rain goods catch the light. A visitor at the door
// can see through the fanlight, a worn brass flap and the latch.
import { hash, ground, rng } from '../land.js'
import { yard } from './backyard.js'
import { colours } from './brick.js'
import { streetAt } from './mews.js'
import { course } from './materials.js'
import { spray } from './verandah.js'
const { PI, cos, sin, hypot, abs, floor, max, min, round } = Math
const sides = [-1, 1]
const rail = 0x212a2b,
  cord = 0x171b1b,
  brass = 0xba9252,
  oak = 0x755039,
  lead = 0x5d6765,
  drip = 0x3d4141,
  buff = 0xd3c9b2,
  grey = 0x8a887a,
  lit = 0xffe8ac,
  glaze = 0x465454
const finish = [0xeed1c6, 0xca604c, 0xdfbe65, 0xd4b1b4, 0xc8c1e0, 0xedc852]
const metal = [0x1c2425, 0x394340, 0x2f4035, 0x493d32, 0x363c45, 0x534640]
const zinc = [0x7e7770, 0x464745, 0x4f544e, 0x4f7373]
const clay = [0xa77143, 0x96402a, 0x533327, 0x3a5c58, 0xddc099, 0x925132, 0x45423d, 0x53614f]
function plate(B, x, y, z, w, h, col, m = 14, shade = 1) {
  const l = x - w / 2,
    r = x + w / 2,
    b = y - h / 2,
    t = y + h / 2
  B.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z], col, m, w, h, shade)
}
function plateNumber(B, x, y, z, id, c) {
  const h = 0.053
  // Set three-figure addresses from the same type as the enamel
  // house plates. The trailing zero of 10 supplies the missing digit.
  const chars = String(id)
  plate(B, x, y, z - 0.003, 0.235, 0.108, c)
  const advance = chars.length > 2 ? 0.072 : 0.085
  for (let i = 0; i < chars.length; i++) {
    const digit = Number(chars[i]) || 10
    const u = x + advance * (i - chars.length * 0.5)
    const first = B.st.length
    B.quad(
      [u, y - h, z],
      [u + advance, y - h, z],
      [u + advance, y + h, z],
      [u, y + h, z],
      c,
      527 + digit,
      1,
      1,
    )
    if (B.st.length > first) {
      const lo = digit === 10 ? 0.498 : 0.268,
        hi = digit === 10 ? 0.924 : 0.732
      B.st[first] = B.st[first + 6] = lo
      B.st[first + 2] = B.st[first + 4] = hi
    }
  }
}
function strip(B, p, q, deep, c, m = 14) {
  const [x, y, z] = p,
    [u, v, w] = q
  B.quad(p, q, [u, v + deep, w], [x, y + deep, z], c, m, hypot(x - u, z - w, y - v), deep, 0.842)
}
function post(B, x, y, z, w, h, c, other = c) {
  plate(B, x, y + h * 0.5, z, w, h, c)
  B.quad(
    [x, y, z - w * 0.5],
    [x, y, z + w * 0.5],
    [x, y + h, z + w * 0.5],
    [x, y + h, z - w * 0.5],
    other,
    14,
    w,
    h,
    0.694,
  )
}
function ironArc(B, x, y, z, r, c, count) {
  const at = (a, f) => [x + r * f * cos(a), y + r * f * sin(a), z]
  for (let k = 0; k < count; k++) {
    const u = (PI * k) / count,
      v = (PI * (k + 1)) / count
    B.quad(at(u, 1), at(v, 1), at(v, 0.936), at(u, 0.936), c, 14)
    if (k % 3 === 0 && k) B.beam(at(u, 0.12), at(u, 0.934), 0.017, c, 14)
  }
}
// Solve for the toe on this street. Test the finished slope again at
// both corners rather than burying a flight on a falling pavement.
export function risers(b) {
  return b.flight
}
function stoop(B, b, c, fine) {
  const { s, steps, seed, door: x, d, w, bays, style, dir } = b
  const { tread, inset, reach, rise } = risers(b)
  const t = d * 0.5
  const height = rise * steps
  const edge = min(0.864, w / (bays * 2) - 0.112)
  const accent = style === 4 || style === 2 || style === 5 ? buff : c.trim
  const steel = metal[(seed >>> 9) % metal.length]
  if (!fine) {
    let z = 0
    for (let k = 0; k < steps; k++) {
      const l = k ? tread : inset,
        top = -rise * k
      const h = max(0.164, height + top + 0.249)
      const centre = t + z + l * 0.5
      B.block(x, top - h * 0.5, centre, edge * 2, h, l + 0.002)
      const u = t + z + l
      course(B, x, top - h * 0.5, u, edge * 2, h, l + 0.002, k ? grey : c.plinth, 61)
      B.quad(
        [x - edge, top + 0.006, t + z],
        [x - edge, top + 0.006, u + 0.019],
        [x + edge, top + 0.006, u + 0.019],
        [x + edge, top + 0.006, t + z],
        buff,
        14,
        l,
        edge * 2,
        0.783,
      )
      z += l
    }
    course(B, x, 1.184, t + 0.094, 1.342, 2.423, 0.131, accent)
    course(B, x, 1.15, t + 0.129, 1.12, 2.298, 0.057, rail)
    course(B, x, 1.142, t + 0.142, 1.032, 2.231, 0.04, c.door, 51)
    course(B, x, 2.382, t + 0.311, 1.61, 0.121, 0.362, c.trim)
    const canopy = style === 3 || style === 4 || seed % 9 === 2
    if (canopy) {
      B.box(x, 2.533, t + 0.54, edge * 2 + 0.101, 0.187, 1.243, accent, 14)
      B.box(x, 2.647, t + 0.567, edge * 2 + 0.162, 0.069, 1.274, lead, 14)
    }
    for (let side of sides) {
      const post = x + (edge - 0.089) * side
      if (canopy) {
        B.beam([post, 1.807, t + 0.113], [post, 2.473, t + 0.934], 0.072, steel, 14)
        B.box(post, 2.068, t + 0.16, 0.096, 0.76, 0.091, steel, 14)
      }
      if (steps < 3 && side !== dir) continue
      B.box(post, 0.41, t + inset - 0.121, 0.071, 0.94, 0.072, steel, 14)
      const end = t + reach - 0.133,
        tip = 0.864 - (steps - 1) * rise
      B.box(post, tip - 0.441, end, 0.059, 0.964, 0.067, steel, 14)
      B.beam([post, 0.88, t + 0.059], [post, 0.88, t + inset - 0.119], 0.052, steel, 14)
      B.beam([post, 0.88, t + inset - 0.119], [post, tip, end], 0.049, steel, 14)
      B.block(post, 0.412 - (steps - 1) * rise * 0.5, t + reach * 0.5, 0.058, 0.906, reach - 0.122)
    }
    return
  }
  const pane = t + 0.16
  const glass = seed % 3 !== 0
  const iron = seed % 5 === 3
  const accentMetal = (seed & 15) > 9 ? 0xafa796 : brass
  const formal = style === 0 || style === 5
  for (let sign of sides) {
    const u = x + sign * 0.255
    for (let j = 0; j < 2; j++) {
      const h = j ? 1.017 : 0.807,
        y = j ? 1.712 : 0.519
      plate(B, u, y, pane, 0.411, h, rail, 14, 0.835)
      plate(B, u, y, pane + 0.004, 0.377, h - 0.037, c.door, 51, 0.911)
      if (glass && j) {
        plate(B, u, y, pane + 0.013, 0.308, 0.884, glaze, 5, 0.82)
        plate(B, u, y, pane + 0.016, 0.318, 0.031, c.door)
        if (formal || iron) plate(B, u, y, pane + 0.023, 0.027, 0.909, c.door)
        if (iron) for (let s of sides) plate(B, u, y + s * 0.223, pane + 0.021, 0.312, 0.026, c.door)
      } else {
        course(B, u, y, pane + 0.021, 0.299, h - 0.121, 0.022, c.door, 51)
        plate(B, u, y, pane + 0.027, 0.254, h - 0.19, c.door, 51, 1.106)
      }
    }
    const edgePost = x + sign * (edge - 0.089)
    if (steps < 3 && sign !== dir) continue
    for (let j = 1; j < 6; j++) post(B, edgePost, 0, t + j * 0.117, 0.019, 0.862, steel)
    for (let j = 1; j < steps; j++)
      for (let n = 0; n < 2; n++) {
        const start = -rise * j,
          z = t + inset + tread * (j - 1) + 0.07 + 0.142 * n
        if (z >= t + reach - 0.181) continue
        post(B, edgePost, start, z, 0.022, 0.864 + rise * (0.4 - n * 0.47), steel)
      }
    B.tube(edgePost, 0.887, t + inset - 0.121, 0.069, 0.073, steel, 14, 7, 0.039)
    B.tube(edgePost, 0.901 - (steps - 1) * rise, t + reach - 0.133, 0.053, 0.073, steel, 14, 6, 0.032)
    if (sign === dir)
      for (let j = 0; j < steps; j++) {
        const z = t + inset + j * tread
        strip(
          B,
          [x - edge, -j * rise - 0.044, z + 0.019],
          [x + edge, -j * rise - 0.044, z + 0.019],
          0.051,
          accent,
        )
      }
  }
  course(B, x, 1.051, pane + 0.038, 0.342, 0.096, 0.071, accentMetal)
  plate(B, x, 1.039, pane + 0.041, 0.292, 0.034, rail)
  const knob = x - dir * 0.434
  B.box(knob, 1.054, pane + 0.027, 0.051, 0.227, 0.076, accentMetal, 14)
  if (iron) {
    B.box(knob, 1.103, pane + 0.076, 0.037, 0.041, 0.052, accentMetal, 14)
    B.tube(knob, 1.07, pane + 0.104, 0.036, 0.066, accentMetal, 14, 7, 0.031)
  } else B.box(knob + 0.044 * dir, 1.094, pane + 0.091, 0.134, 0.027, 0.096, accentMetal, 14)
  const address = x - dir * 0.813
  course(B, address, 1.524, t + 0.087, 0.269, 0.147, 0.095, accentMetal)
  plateNumber(B, address, 1.524, t + 0.097, b.number, rail)
  if (seed % 5 < 2) {
    B.box(x, 0.016, t + 0.46, 0.884, 0.028, 0.487, seed % 3 === 2 ? oak : 0x574338, 54)
    B.box(x, 0.035, t + 0.46, 0.789, 0.01, 0.392, 0x766344, 54)
  }
  const bell = x + dir * 0.627
  course(B, bell, 1.326, pane + 0.018, 0.082, 0.165, 0.096, steel)
  plate(B, bell, 1.344, pane + 0.023, 0.037, 0.043, brass)
  if (formal) {
    // A shallow fan of radial bars, inset between two stone pilasters.
    for (let k = 0; k < 14; k++) {
      const p = (k * PI) / 14,
        q = ((k + 1) * PI) / 14
      B.quad(
        [x, 2.431, t + 0.089],
        [x + 0.405 * cos(p), 2.431 + 0.405 * sin(p), t + 0.089],
        [x + 0.405 * cos(q), 2.431 + 0.405 * sin(q), t + 0.089],
        [x, 2.431, t + 0.089],
        glaze,
        5,
      )
    }
    ironArc(B, x, 2.431, t + 0.108, 0.423, accent, 15)
  }
  const shade = x - dir * 0.788
  const py = 1.988
  const lamp = style === 3 || seed % 4 === 0
  if (!lamp) return
  B.box(shade, py + 0.132, t + 0.147, 0.06, 0.056, 0.29, steel, 14)
  B.tube(shade, py - 0.111, t + 0.26, 0.083, 0.206, lit, 68, 6, 0.098)
  B.tube(shade, py + 0.095, t + 0.26, 0.14, 0.108, steel, 14, 7, 0.033)
  B.tube(shade, py - 0.158, t + 0.26, 0.066, 0.055, steel, 14, 6, 0.093)
}
function skyline(B, b, c, close) {
  const { w, d, h, ridge, pitched, gable, seed } = b
  const face = d * 0.5
  const side = b.dir
  const edge = (b.w * 0.5 - 0.17) * side
  const top = h + ridge
  const flashing = zinc[seed % zinc.length]
  const shaft = gable ? 0 : side * (w * 0.5 - 0.523)
  const along = gable ? -d * 0.39 : -0.677
  const pipe = c.plinth
  const chimney = pitched || seed % 5 < 2
  if (!close) {
    const lower = h - 0.171
    if (chimney) {
      const base = top + 0.824
      B.box(shaft, lower + (base - lower) * 0.5, along, 0.877, base - lower, 0.585, c.wall, 60)
      B.box(shaft, base, along, 1.047, 0.177, 0.761, c.plinth, 61)
      for (let u of sides)
        B.tube(shaft + u * 0.262, base + 0.02, along, 0.14, 0.417, 0x8d503a, 60, 6, 0.127)
    } else {
      const utility = seed & 1 ? 0x535858 : 0x9e9282
      B.box(shaft * 0.47, top + 0.416, -0.377, w * 0.42, 0.841, d * 0.31, utility, 9)
      B.box(shaft * 0.47, top + 0.877, -0.377, w * 0.42 + 0.26, 0.089, d * 0.31 + 0.26, lead, 14)
    }
    const spout = edge
    B.box(spout, h * 0.49, face + 0.078, 0.108, h * 1.02, 0.097, pipe, 14)
    B.box(spout, 0.418, face + 0.138, 0.137, 0.896, 0.171, drip, 14)
    if (pitched) {
      if (gable) {
        for (const k of sides)
          B.beam([k * w * 0.5, h, face + 0.358], [0, top, face + 0.358], 0.109, c.trim, 14)
        B.box(0, top, 0.0, 0.141, 0.096, d + 0.827, c.cap, 14)
      } else {
        B.box(0.0, top, 0, w, 0.133, 0.189, c.cap, 14)
        B.box(0.0, h - 0.139, face + 0.357, w, 0.119, 0.121, pipe, 14)
      }
    } else course(B, 0, top + 0.137, face + 0.094, w, 0.321, 0.233, c.wall, 60, false)
    course(B, 0, h - 0.126, face + 0.233, w, 0.184, 0.264, c.trim, 14, false)
    if (b.style === 2 || b.style === 5)
      course(B, 0, h - 0.349, face + 0.151, w, 0.101, 0.197, c.trim, 61, false)
    return
  }
  if (chimney)
    for (let k of sides) {
      B.tube(shaft + k * 0.262, top + 1.145, along, 0.164, 0.112, 0x925436, 60, 8, 0.161)
      B.tube(shaft + k * 0.262, top + 1.255, along, 0.126, 0.008, cord, 14, 8)
    }
  for (let a = 1.477; a < h - 0.439; a += 2.171)
    course(B, edge, a, face + 0.153, 0.157, 0.069, 0.132, lead, 14)
  if ((!gable && b.style === 0) || b.style === 5 || b.style === 4) {
    const n = round(w / 0.427)
    for (let k = 0; k < n; k++)
      course(B, w * ((k + 0.5) / n - 0.5), h - 0.244, face + 0.213, 0.132, 0.137, 0.222, c.trim, 14)
  }
  if (gable) {
    const y = h + ridge * 0.343,
      m = 0.288
    const z = face + 0.354
    for (let k = 0; k < 18; k++) {
      const turn = PI / 9
      const at = (u, r, dep) => [r * sin(u * turn), y + r * cos(u * turn), z + dep]
      B.quad(at(k, m, 0), at(k + 1, m, 0), [0, y, z], [0, y, z], glaze, 5)
      B.quad(
        at(k, m, 0.033),
        at(k + 1, m, 0.033),
        at(k + 1, m + 0.114, 0.033),
        at(k, m + 0.114, 0.033),
        c.trim,
        14,
        0.131,
        0.106,
      )
      B.quad(
        at(k, m + 0.114, 0.033),
        at(k + 1, m + 0.114, 0.033),
        at(k + 1, m + 0.114, -0.082),
        at(k, m + 0.114, -0.082),
        c.trim,
        14,
        0.131,
        0.116,
      )
    }
    course(B, 0, y, z + 0.061, 0.571, 0.026, 0.047, c.trim)
    course(B, 0, y, z + 0.059, 0.023, 0.572, 0.038, c.trim)
    if (b.style === 6) {
      for (let j = 0; j < 4; j++) {
        const u = 0.544 * (1 - j / 4) * w,
          v = h + ridge * (j / 4 + 0.073)
        const offset = Math.abs(v - y)
        if (offset > 0.504) course(B, 0, v, face + 0.431, u, 0.187, 0.183, c.trim, 61)
        else {
          const stop = Math.sqrt(0.508 ** 2 - offset ** 2)
          const piece = u * 0.5 - stop
          if (piece > 0.143)
            for (let k of sides)
              course(B, k * (stop + piece * 0.5), v, face + 0.431, piece, 0.187, 0.183, c.trim, 61)
        }
      }
    }
  }
  if ((seed & 7) < 3) {
    const foot = top + 0.323
    const high = foot + 1.013
    const mast = shaft * 0.115 - 1.067
    B.box(mast, (h + high) * 0.5, -0.85, 0.037, high - h, 0.037, lead, 14)
    B.box(mast, high, -0.85, 1.227, 0.029, 0.033, flashing, 14)
    for (let k = -2; k <= 2; k++)
      B.box(mast + 0.292 * k, high, -0.85, 0.024, 0.019, 0.82 - k * 0.071, flashing, 14)
  }
}

function sills(B, b, c, fine) {
  const { d, h, w, levels, seed, style, group, dir, bays, s } = b
  const z = d * 0.5,
    step = h / levels,
    span = w / bays
  const iron = metal[style % metal.length]
  const accent = style === 1 ? 0xf1e7cf : c.trim
  const jamb = style === 3 ? 0.25 : style === 1 ? 0.116 : style === 4 ? 0.128 : 0.201
  const half = span * (0.5 - jamb)
  const gap = step * (style === 3 ? 0.189 : style === 1 ? 0.168 : style === 4 ? 0.141 : 0.202)
  const lip = style === 1 ? 0.157 : 0.214
  const first = dir > 0 ? bays - 1 : 0
  if (!fine) {
    if (style === 3 || style === 1 || style === 2) {
      const space = step - 0.111
      course(B, 0, space, z + 0.147, w, 0.164, 0.166, c.trim, 14, false)
      if (style === 1 && levels > 2)
        course(B, 0, step * 2 - 0.152, z + 0.131, w, 0.129, 0.169, c.trim, 14, false)
    }
    for (let index = 0; index < bays; index++) {
      const x = span * (index + 0.5) - w * 0.5
      for (let j = 0; j < levels; j++) {
        if (j === 0 && index === first) continue
        const y = step * j
        const over = style === 0 || style === 4 || style === 5
        const pos = y + gap - 0.088
        course(B, x, pos, z + lip, 2 * half + 0.376, 0.129, lip + 0.051, accent, 14)
        if (over)
          course(B, x, y + step - gap + 0.093, z + 0.109, half * 2 + 0.348, 0.123, 0.117, c.trim, 61)
        const frost = j === 1 && (style === 5 || style === 2 || ((seed & 7) < 3 && index === first))
        if (frost) {
          const len = half * 2 + 0.191
          B.box(x, pos + 0.541, z + 0.373, len, 0.054, 0.05, iron, 14)
          B.box(x, pos + 0.078, z + 0.371, len + 0.121, 0.061, 0.489, iron, 14)
          for (let e of sides)
            B.box(x + e * len * 0.5, pos + 0.523, z + 0.184, 0.046, 0.067, 0.415, iron, 14)
        }
      }
    }
    return
  }
  const heavy = style === 0 || style === 5
  const sash = seed % 5 === 1
  for (let k = 0; k < bays; k++) {
    const x = span * (k + 0.5) - w * 0.5
    for (let j = 0; j < levels; j++) {
      if (k === first && j === 0) continue
      const y = step * j
      const pos = y + gap - 0.088
      const frost = j === 1 && (style === 5 || style === 2 || ((seed & 7) < 3 && k === first))
      if (frost) {
        const n = round((half * 2 + 0.191) / 0.141)
        for (let l = 0; l <= n; l++)
          post(B, x + (l / n - 0.5) * (half * 2 + 0.191), pos + 0.067, z + 0.374, 0.021, 0.463, iron)
        if (k === first || k === 1) {
          B.box(x, pos + 0.258, z + 0.222, 0.973, 0.289, 0.221, clay[seed & 7], 58)
          plate(B, x, pos + 0.414, z + 0.321, 1.04, 0.069, clay[seed & 7])
          for (let i = -1; i < 2; i++)
            spray(
              B,
              x + i * 0.284,
              pos + 0.378,
              z + 0.19,
              0.33,
              seed + j + k * 7171 + i,
              false,
              null,
              0.217,
            )
        }
      }
      if ((style === 3 || style === 6 || (sash && heavy)) && half < span * 0.321) {
        for (let side of sides) {
          const width = min(0.345, span * 0.5 - half - 0.127)
          const u = x + side * (half + 0.096 + width * 0.5)
          const high = step - gap * 2
          course(B, u, y + 0.5 * step, z + 0.067, width, high, 0.078, c.door, 51)
          for (let q = 0; q < 2; q++)
            plate(
              B,
              u,
              y + gap + (q + 0.5) * high * 0.5,
              z + 0.079,
              width * 0.656,
              high * 0.411,
              c.door,
              51,
              0.668,
            )
        }
      }
      if (j === 0 && style !== 1 && style !== 6) {
        plate(B, x, 0.218, z + 0.033, 0.692, 0.291, rail)
        for (let q = -2; q <= 2; q++) plate(B, x, 0.218 + q * 0.046, z + 0.043, 0.665, 0.023, lead)
      }
    }
  }
}
function street(B, b, c, fine) {
  const { x, y, z, w, d, h, seed, style, door, dir, s, group } = b
  const height = (u, f) => ground(x + u * s, z + f * s) - y
  const rand = rng(seed)
  const t = d * 0.5
  const plant = rand() > 0.23
  const edge = -dir * (w * 0.5 - 0.456)
  const sign = -dir
  const lane = t + 2.41
  const foot = height(edge, lane)
  const span = abs(edge - door) - 1.441
  const bite = door + sign * 1.267
  const middle = (bite + edge) * 0.5
  const steel = metal[(group >>> 1) % metal.length]
  const screen = hash(group, 116) > 0.35
  if (!fine) {
    const floor = height(bite, lane)
    const top = max(foot, floor) + 0.487
    if (screen) {
      const base = min(foot, floor) - 0.247
      const width = abs(edge - bite)
      B.box(middle, 0.5 * (top + base) - 0.137, lane, width, top - base - 0.274, 0.198, c.plinth, 61)
      B.box(middle, top - 0.235, lane, width + 0.11, 0.117, 0.344, c.trim, 14)
      B.block(middle, 0.5 * (top + base), lane, width, 0.853 + top - base, 0.226)
      B.beam([edge, top + 0.363, lane], [bite, top + 0.363, lane], 0.062, steel, 14)
      for (const u of [edge, bite]) {
        const h = height(u, lane)
        B.box(u, 0.5 * (h + top) + 0.157, lane, 0.274, top + 0.649 - h, 0.312, c.wall, 60)
        B.box(u, top + 0.481, lane, 0.346, 0.131, 0.391, c.trim, 14)
      }
    }
    // Pavers under the gate follow the measured slope of the pavement.
    let last = t + 0.727
    const point = (k, f) => [door + k * 0.923, height(door + k * 0.923, f) + 0.031, f]
    const reach = t + 3.337
    for (let k = 1; k <= 4; k++) {
      const f = t + 0.727 + (reach - t - 0.727) * k * 0.25
      B.quad(point(-1, last), point(1, last), point(1, f), point(-1, f), c.trim, 61, 1.849, f - last, 0.983)
      last = f
    }
    return
  }
  if (screen) {
    const floor = height(bite, lane)
    const top = max(foot, floor) + 0.487
    const count = round(abs(bite - edge) / 0.172)
    for (let k = 1; k < count; k++) {
      const pos = bite + ((edge - bite) * k) / count
      const n = k % 5 === 0
      post(B, pos, top - 0.207, lane, n ? 0.037 : 0.017, n ? 0.697 : 0.624, steel)
    }
    strip(B, [edge, top + 0.218, lane], [bite, top + 0.218, lane], 0.046, steel)
    plate(B, bite, top + 0.149, lane + 0.165, 0.257, 0.144, brass)
    plateNumber(B, bite, top + 0.149, lane + 0.174, b.number, steel)
  }
  if (plant) {
    const n = 2 + floor(rand() * 3)
    for (let j = 0; j < n; j++) {
      const u = bite + sign * (0.419 + (span * (j + 0.63)) / (n + 1))
      const f = t + 0.907 + rand() * 0.853
      const y = height(u, f)
      const pot = clay[(seed + j) & 7]
      const rad = 0.166 + 0.178 * rand()
      B.tube(u, y - 0.133, f, rad * 0.78, rad * 1.873 + 0.095, pot, 58, 7, rad)
      B.tube(u, y + rad * 1.873 - 0.071, f, rad + 0.032, 0.075, pot, 14, 7)
      B.tube(u, y + rad * 1.873 + 0.008, f, rad * 0.926, 0.015, 0x342519, 63, 8)
      const crown = y + rad * 1.873 + 0.034
      spray(B, u, crown, f, rad * 2.419, (seed + j) >>> 0, j === 1, finish[seed % 6], 0.023)
      if (j !== 1) spray(B, u, crown, f, rad * 1.719, (seed + j + 66) >>> 0, false, null, 0.33)
    }
  }
}
export function occupy(B, site, fine) {
  for (const row of streetAt(site)) {
    for (const b of row.houses) {
      B.origin(b.x, b.y, b.z, b.s === 1 ? 0 : PI)
      const c = colours(b)
      stoop(B, b, c, fine)
      sills(B, b, c, fine)
      skyline(B, b, c, fine)
      street(B, b, c, fine)
      yard(B, b, c, fine)
    }
  }
}
export function stampHouses(map, site) {
  for (const row of streetAt(site)) {
    for (const b of row.houses) map.stamp(b.x, b.z, 1, 0, b.w * 0.5, b.d * 0.5, 0.573, 2.719)
  }
}
