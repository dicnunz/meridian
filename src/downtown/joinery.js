// Recessed closed doors at businesses without a through-arcade.
// All heights below the transom are local to the surveyed threshold.
// Glass is part of the same reflecting sheet as the case beside it.
import { course, steel, brass, ebony, black } from './materials.js'
import { transfer } from './composing.js'
import { slope } from './blocks.js'
const pair = [-1, 1]
const { abs, min, max } = Math
const paints = [0x4e3324, 0x355353, 0x873c31, 0x293335, 0xb17b4a, 0x425c45, 0x694036, 0x22292d]
export function underOpening(B, c, x, y, z, w, h, d, ink, m) {
  const gate = c.gate
  if (!gate) return course(B, x, y, z, w, h, d, ink, m)
  for (let side of pair) {
    const edge = x + w * 0.5 * side
    const split = gate.x + side * (gate.span * 0.5 - 0.037)
    course(B, (edge + split) * 0.5, y, z, abs(edge - split), h, d, ink, m)
  }
}
// Pulls have two offset mounts, a sleeve, collar and a rounded hollow
// tube. The end grain and the strike plate catch different highlights.
function pull(B, c, x, y, z, sliding) {
  const { design } = c.gate
  const metal = design === 1 || design === 7 ? steel : brass
  const length = sliding ? 0.722 : design === 4 ? 0.297 : 0.459
  const r = sliding ? 0.014 : 0.022
  const post = (a, h, d, s, dist) => B.box(a, h, d, s, s, dist, metal, 14)
  B.box(x, y, z, 0.069, length + 0.176, 0.024, ebony, 14)
  for (let s of pair) {
    const h = y + s * length * 0.5
    post(x, h, z + 0.042, 0.033, 0.093)
    B.box(x, h, z + 0.019, 0.058, 0.093, 0.021, metal, 14)
    B.box(x, h + s * 0.044, z + 0.076, 2 * r, 2 * r, 0.039, metal, 14)
  }
  B.tube(x, y - length * 0.5 - 0.066, z + 0.081, r, length + 0.132, metal, 14, 10)
  if (!sliding) {
    B.tube(
      x,
      y - 0.114,
      z + 0.081,
      r + 0.005,
      0.24,
      design < 3 ? 0x5b3122 : 0x292821,
      design < 3 ? 51 : 14,
      10,
    )
    for (let s of pair) B.tube(x, y + s * 0.113, z + 0.081, r + 0.006, 0.013, metal, 14, 10)
  }
  const latch = y - length * 0.5 - 0.157
  B.box(x, latch, z + 0.023, 0.063, 0.085, 0.021, metal, 14)
  B.box(x, latch, z + 0.039, 0.011, 0.024, 0.014, black, 14)
}
function hours(B, c, x, y, z, w) {
  // A fired enamel sign hangs from one fixing. Use the original
  // printshop for small caps, old serif numerals and keylines.
  const { design } = c.gate
  const red = 0x773e33,
    cream = 0xede2c1
  const dark = design & 2 ? red : 0x223634
  const width = min(w * 0.776, 0.322)
  const ink = design === 1 ? cream : dark
  const tag = ink === cream ? 918 : 916
  for (let i of pair) {
    B.beam([x, y + 0.266, z - 0.024], [x + i * width * 0.379, y + 0.062, z], 0.004, steel)
  }
  B.box(x, y + 0.262, z - 0.029, 0.021, 0.021, 0.022, brass, 14)
  course(B, x, y, z, width + 0.017, 0.159, 0.019, cream, 914)
  course(B, x, y, z + 0.008, width, 0.142, 0.012, ink, 914)
  const place = (u, v, d) => [x + u, v, d]
  const speciality = c.tenant.genre
  const schedule = ['coffee', 'tea', 'produce', 'bakery', 'pastry'].includes(speciality)
    ? '7 to 5'
    : design & 4
      ? '10 to 7'
      : '9 to 6'
  transfer(B, place, 'HOURS', y + 0.027, 0.807 * width, 0.047, z + 0.016, 1, 0.113, ink, tag)
  transfer(B, place, schedule, y - 0.035, width * 0.687, 0.036, z + 0.017, 0, 0.066, ink, tag)
}
export function joinery(B, p, c, detail) {
  const gate = c.gate
  const { x, sill, top, height, paired, span, design, number } = gate
  const span2 = 0.5 * span
  const wall = c.glass
  const split = wall - 0.071
  const cap = sill + height
  const mid = sill + height * 0.5
  const sliding = design === 1 || design === 3 || design === 7
  const metal = sliding ? steel : design === 6 ? 0x905f3f : brass
  const color = design === 5 || design === 2 ? c.colour : paints[design]
  const urethane = design === 0 || design === 4 || design === 6 ? 51 : 14
  const sides = paired ? pair : [1]
  const weight = sliding ? 0.051 : 0.092
  const leaf = (span - 0.142) / sides.length
  const rail = sliding ? 0.189 : design === 2 ? 0.722 : 0.493
  const margin = max(0.003, (c.interval - span) * 0.5)
  if (!detail) {
    // The arch head still occupies its original course above the door.
    course(B, x, top, wall + 0.052, c.interval + 0.019, 0.116, 0.157, c.mullion, 14)
    course(B, x, cap, wall + 0.066, span + 0.121, 0.167, 0.279, color, urethane)
    course(B, x, sill - 0.147, wall + 0.243, span + 0.037, 0.294, wall + 0.063, c.chalk, 61)
    course(B, x, sill + 0.012, wall + 0.218, span - 0.019, 0.041, wall + 0.061, metal, 14)
    for (const s of pair) {
      const u = x + s * (span2 - 0.023)
      course(B, u, mid, wall + 0.093, 0.116, height + 0.062, 0.331, color, urethane)
      if (margin > 0.09)
        course(
          B,
          x + s * (span2 + margin * 0.5),
          c.plinth + 0.029,
          wall + 0.013,
          margin - 0.052,
          0.051,
          0.164,
          c.mullion,
          14,
        )
    }
  } else {
    const crest = cap + 0.025
    const chest = design & 1 ? 0x1a2529 : 0x573e26
    const tone = design & 2 ? 915 : 916
    if (top - cap > 0.313) {
      const h0 = (top - cap) * 0.5
      for (let i of pair)
        course(B, x + i * 0.321 * span, cap + h0, split + 0.022, 0.029, h0 * 2 - 0.116, 0.076, c.trim, 14)
    }
    course(B, x, crest, wall + 0.081, 0.454, 0.131, 0.018, metal, 14)
    course(B, x, crest, wall + 0.089, 0.437, 0.117, 0.011, chest, 914)
    transfer(
      B,
      (u, y, z) => [x + u, y, z],
      String(number),
      crest,
      0.35,
      0.074,
      wall + 0.097,
      0,
      0.079,
      chest,
      tone,
    )
    for (let s of pair) {
      const side = x + s * (span2 + 0.007)
      course(B, side, mid, wall + 0.112, 0.017, height - 0.157, 0.024, metal, 14)
      if (margin > 0.19)
        course(
          B,
          x + s * (span2 + margin * 0.693),
          0.5 * (c.plinth + top),
          wall + 0.024,
          0.036,
          top - c.plinth,
          0.113,
          c.trim,
          14,
        )
      for (let yy of [0.18, 0.691, 0.887])
        B.tube(side - s * 0.062, sill + height * yy, wall + 0.032, 0.013, 0.103, metal, 14, 7)
    }
    const mat = span * 0.857
    const effect = design & 1 ? 0x604732 : 0x383232
    for (let row = 0; row < 2; row++) {
      const v0 = wall + 0.256 + 0.261 * row,
        v1 = v0 + 0.261
      const pt = (u, v) => [x + u, slope(p, x + u, v) + 0.058, v]
      const col = row ? effect : 0x493934
      B.quad(
        pt(-mat * 0.5, v1),
        pt(mat * 0.5, v1),
        pt(mat * 0.5, v0),
        pt(-mat * 0.5, v0),
        col,
        56,
        mat,
        0.261,
      )
    }
  }
  for (const s of sides) {
    const u = x + (paired ? leaf * s * 0.5 : 0)
    const meeting = u - (leaf * 0.5 - weight * 0.5) * s
    if (!detail) {
      for (let k of pair)
        course(
          B,
          u + k * (leaf * 0.5 - weight * 0.5),
          mid,
          split + 0.047,
          weight,
          height - 0.047,
          0.115,
          color,
          urethane,
        )
      course(B, u, cap - 0.096, split + 0.053, leaf, 0.147, 0.116, color, urethane)
      course(
        B,
        u,
        sill + 0.026 + rail * 0.5,
        split + 0.041,
        leaf - 1.26 * weight,
        rail,
        0.128,
        color,
        urethane,
      )
      if (sliding || design === 5)
        course(
          B,
          u,
          sill + 0.996,
          split + 0.046,
          leaf - 0.015,
          sliding ? 0.106 : 0.078,
          0.083,
          color,
          urethane,
        )
      if (!sliding) {
        const top = sill + rail + 0.023
        const count = design === 2 || design === 6 ? 3 : 2
        const light = leaf - weight * 2
        for (let k = 1; k < count; k++)
          course(
            B,
            u + light * (k / count - 0.5),
            mid + 0.144,
            split + 0.021,
            0.025,
            height - 0.339,
            0.042,
            color,
            14,
          )
        if (design === 2 || design === 6 || design === 4) {
          for (let y = top + 0.481; y < cap - 0.315; y += design === 2 ? 0.363 : 0.614)
            course(B, u, y, split + 0.029, light + 0.015, 0.029, 0.047, color, 14)
        }
      }
      continue
    }
    if (!sliding) {
      const rise = rail - 0.162
      const width = leaf - 2 * weight - 0.049
      const centre = sill + rail * 0.5 + 0.042
      course(B, u, centre, split + 0.054, width, rise, 0.036, ebony, 14)
      course(B, u, centre, split + 0.069, width - 0.04, rise - 0.048, 0.043, color, urethane)
      for (let a of pair) {
        course(
          B,
          u + a * (width * 0.5 - 0.014),
          centre,
          split + 0.084,
          0.022,
          rise - 0.019,
          0.038,
          c.trim,
          14,
        )
        course(
          B,
          u,
          centre + a * (rise - 0.028) * 0.5,
          split + 0.082,
          width - 0.024,
          0.024,
          0.047,
          c.trim,
          14,
        )
      }
    }
    course(B, u, sill + 0.087, split + 0.093, leaf - 0.069, 0.084, 0.025, metal, 14)
    if (design === 3 || design === 5) {
      course(B, u, sill + 1.49, split + 0.016, leaf - 2 * weight, 0.029, 0.014, metal, 14)
      course(B, u, sill + 1.435, split + 0.016, leaf - 2 * weight, 0.018, 0.014, metal, 14)
    }
    if (s > 0 && design !== 3 && design !== 5) hours(B, c, u, sill + 1.673, split + 0.079, leaf)
    pull(B, c, meeting, sill + 1.112, split + 0.097, sliding)
  }
}
