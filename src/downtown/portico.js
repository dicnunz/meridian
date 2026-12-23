import { flagstone } from '../counties/flagstones.js'
import { shift } from '../land.js'
import { facePoint, slope } from './blocks.js'
import { course, set, ebony, linen } from './materials.js'
import { border } from '../counties/borders.js'
const { abs, min, max, ceil, round, sin, cos, PI } = Math
const pair = [-1, 1]
export function columnBases(p, c) {
  if (!c.arcade) return []
  const r = c.count % 2 === 0 && p.w > 12.733 ? [0] : []
  for (let s of pair) r.push((p.w * 0.5 - 0.43) * s)
  return r
}
// Contact at the bottom is sampled under each foot. A stone column may
// be taller at one end of a row by more than an entire step.
function columns(B, p, c, detail) {
  const d = p.depth - 0.313
  for (let x of columnBases(p, c)) {
    const base = slope(p, x, d) - 0.146
    const roof = c.line - 0.133
    const h = roof - base
    const fluted = p.style === 0
    if (!detail) {
      B.block(x, base + h * 0.5, d, 0.47, h, 0.47)
      B.box(x, base + 0.328, d, 0.524, 0.672, 0.551, c.chalk, 61)
      if (fluted) B.tube(x, base + 0.529, d, 0.194, h - 0.642, c.plaster, 58, 8, 0.176)
      else B.box(x, base + h * 0.5, d, 0.361, h, 0.412, c.wall, c.casing)
      B.box(x, roof - 0.12, d, 0.581, 0.251, 0.517, c.plaster, 58)
    } else {
      for (let y of [base + 0.618, roof - 0.431]) {
        B.box(x, y, d, 0.562, 0.139, 0.563, c.trim, 14)
        B.box(x, y + 0.093, d, 0.492, 0.079, 0.477, c.plaster, 58)
      }
      if (fluted)
        for (let j = 0; j < 8; j++) {
          const theta = j * PI * 0.25,
            co = 0.194 * cos(theta),
            si = 0.194 * sin(theta)
          B.beam(
            [x + co, base + 0.733, d + si],
            [x + co * 0.917, roof - 0.488, d + si * 0.917],
            0.029,
            c.chalk,
            58,
          )
        }
    }
  }
}
function awning(B, p, c, detail) {
  if (!c.awning) return
  const x = p.w * 0.5 - 0.113,
    z = p.depth,
    y = c.line
  const canvas = p.awning && !c.arcade
  if (!detail) {
    // Folded or fixed canopies shelter walkers during rain.
    const centre = facePoint(p, 0, 0.5 * z)
    B.x = centre.x
    B.z = centre.z
    B.y = p.low - 0.094
    B.shelter(x * 2, y + p.y - B.y - 0.217, z)
    set(B, p)
  }
  if (canvas) {
    const folds = max(9, 2 * round(x / 0.353) - 1)
    if (!detail) {
      for (let i = 0; i < folds; i++) {
        const s = -x + (2 * x * i) / folds,
          t = -x + (2 * x * (i + 1)) / folds
        const stripe = i % 2 === 0 || p.seed % 5 === 1 ? c.colour : linen
        B.quad(
          [s, y + 0.007, p.lip],
          [s, y - 0.329, z],
          [t, y - 0.329, z],
          [t, y + 0.007, p.lip],
          stripe,
          56,
          z - p.lip,
          t - s,
        )
        B.quad(
          [s, y - 0.537, z],
          [t, y - 0.537, z],
          [t, y - 0.329, z],
          [s, y - 0.329, z],
          stripe,
          56,
          t - s,
          0.208,
        )
      }
      B.beam([-x, y - 0.304, z], [x, y - 0.304, z], 0.079, c.trim, 14)
    } else {
      const ribs = ceil(p.w / 2.724)
      for (let k = 0; k <= ribs; k++) {
        const u = x * ((1.968 * k) / ribs - 0.984)
        B.beam([u, y - 0.836, p.lip + 0.137], [u, y - 0.362, z - 0.037], 0.054, c.mullion, 14)
        B.beam([u, y - 0.079, p.lip + 0.183], [u, y - 0.368, z - 0.031], 0.052, c.trim, 14)
        B.box(u, y - 0.823, p.lip + 0.186, 0.139, 0.216, 0.141, c.mullion, 14)
      }
    }
  } else if (!detail) {
    course(B, 0, y - 0.189, z + 0.049, x * 2 + 0.146, 0.098, 0.369, c.trim, 14)
  } else {
    const pitch = min(3.644, p.w / c.count)
    for (let i = 0; i < c.count; i++) {
      const r = (i + 0.5 - 0.5 * c.count) * c.step
      const a = 0.5 * (p.lip + z)
      B.box(r, y - 0.183, a, pitch * 0.43, 0.053, 0.158, 0xffe8a9, 68)
      if (i === 0 || i === c.count - 1) {
        B.beam([r, y - 0.071, z - 0.13], [r, p.h - 0.119, p.lip + 0.219], 0.042, c.trim, 14)
      }
    }
    course(B, 0, y - 0.134, z + 0.071, x * 2 + 0.261, 0.041, 0.243, ebony, 14)
  }
  if (c.arcade) columns(B, p, c, detail)
}
function target(t, wall, p, u) {
  if (!wall.main) return 19.946 - t.d * 0.5
  const point = facePoint(p, u, 0)
  return 23.941 - t.w * 0.5 + wall.s * (shift(point.z) - shift(t.b))
}
function paving(B, t, wall, p, c, fine) {
  // Take paving to within the back half of the sidewalk. Keep the
  // building in its own plot when two roads are at different angles.
  const x = p.w * 0.5 - 0.013
  const deep = !p.compact || c.arcade || p.signVisible
  const length = deep ? p.howFar : p.depth + 0.673
  const material = p.style === 2 ? 60 : p.style === 1 ? 58 : 61
  const col = p.style === 2 ? 0xb69b7a : p.style === 1 ? 0x969595 : p.style === 4 ? 0xacaba1 : 0xb6aea4
  const span = {
    tint: col,
    seed: p.seed,
    material: p.style === 2 ? 3 : p.style === 4 ? 4 : 1,
    width: 2 * x,
    centre: 0,
    base: 0.056,
    shelter: Math.max(0, (c.awning ? p.depth : p.lip) - 0.056),
  }
  const N = max(2, ceil(length / 1.587)),
    M = max(2, ceil(p.w / 1.679))
  const lane = (u, k) => {
    let end = target(t, wall, p, u)
    if (!deep) end = min(p.depth + 0.648, end)
    const v = 0.056 + (end - 0.056) * k
    return [u, slope(p, u, v) + 0.033, v]
  }
  function strip(u0, u1, c0, m, offset) {
    let a = lane(u0, 0),
      b = lane(u1, 0)
    const left = lane(u0, 1)[2],
      right = lane(u1, 1)[2]
    a[1] += offset
    b[1] += offset
    for (let v = 1; v <= N; v++) {
      const d = lane(u0, v / N),
        e = lane(u1, v / N)
      d[1] += offset
      e[1] += offset
      if (!fine) flagstone(B, span, d, e, b, a, left, right)
      else
        B.quad(
          d,
          e,
          b,
          a,
          c0,
          m,
          u1 - u0,
          (e[2] - b[2] + d[2] - a[2]) * 0.5,
          0.864 + 0.104 * sin(4.631 * v + u0),
        )
      a = d
      b = e
    }
  }
  if (!fine) {
    for (let i = 0; i < M; i++) {
      const u = x * ((2 * i) / M - 1)
      strip(u, u + (2 * x) / M, col, material, 0)
    }
    return
  }
  for (let s of pair) {
    const e = s > 0 ? x - 0.19 : -x + 0.07
    strip(e, e + 0.127, c.weather, 14, 0.017)
  }
}
// Pocket gardens are outside the column line and clear of the market
// windows. Each patch has actual blades with a vein and a moving tip.
function boxwood(B, t, wall, p, c, fine) {
  if (c.arcade || p.compact || p.w < 5.5 || p.seed % 5 === 2) return
  const s = p.seed % 2 ? 1 : -1
  const wide = min(3.115, p.w * 0.32)
  let x = (p.w * 0.5 - wide * 0.5 - 0.49) * s
  if (c.gate) {
    const keep = (c.gate.span + wide) * 0.5 + 0.417
    if (abs(x - c.gate.x) < keep) x = -x
    if (abs(x - c.gate.x) < keep) return
  }
  const v = p.lip + 0.931
  if (v + 0.746 > p.depth) return
  const y = slope(p, x, v)
  if (abs(y - slope(p, x + wide * 0.5, v)) > 0.234 || abs(y - slope(p, x - wide * 0.5, v)) > 0.234) return
  const cut = c.plinth > 0.496 ? 0.398 : 0.277
  if (!fine) {
    B.box(x, y + cut * 0.5 - 0.177, v, wide, cut + 0.331, 0.749, c.chalk, 58)
    B.box(x, y + cut + 0.031, v, wide + 0.035, 0.127, 0.801, c.wall, c.casing)
    B.box(x, y + cut + 0.081, v, wide - 0.147, 0.061, 0.632, 0x49352a, 51)
    B.block(x, y + cut * 0.5, v, wide, cut + 0.21, 0.762)
  } else {
    border(B, x, v, wide - 0.414, p.seed, 1.147, y + cut + 0.079)
  }
}
export function terrace(B, t, wall, p, c, fine) {
  set(B, p)
  paving(B, t, wall, p, c, fine)
  awning(B, p, c, fine)
  boxwood(B, t, wall, p, c, fine)
}
