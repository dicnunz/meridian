import {
  abs,
  seq,
  PI,
  tau,
  sin,
  cos,
  bead,
  mix,
  sides,
  paint,
  metal,
  trim,
  polished,
  rubber,
  white,
} from './form.js'
import { pierce, valance } from './pierce.js'
import { hallmark } from './nose.js'

// Laminated, independent rear clusters. The reflector, flute bands and
// clear cover are separate surfaces inside an aperture in the quarter.
function cluster(d, bowl, s) {
  const { pt, ring, inset } = bowl
  const { B, G, variant, fine, hatch, high } = d
  const estate = variant === 2
  ring(
    [
      [1, 1, 0],
      [0.983, 0.95, 0.002],
      [0.958, 0.908, -0.004],
      [0.941, 0.869, -0.047],
    ],
    trim,
    60,
  )
  inset(0.945, 0.894, -0.046, 0x461414, 60, fine ? 12 : 5)
  const channel = (a, b, fn, id = 128, col = 0xcb181c) => {
    B.patch(seq(fine ? 21 : 7, a, b), 1, (u, v) => pt(...fn(u, v), -0.009), col, id)
  }
  if (high) {
    for (const t of [0.412, -0.057, -0.533]) {
      channel(-0.806, 0.792, (x, v) => [x, t + 0.158 * v + 0.152 * x * x], t > 0 ? 128 : 130)
      if (fine) channel(-0.828, 0.807, (x, v) => [x, t - 0.049 + 0.069 * v + 0.153 * x * x], 121, 0x85372c)
    }
    channel(-0.57, 0.59, (y, v) => [0.792 + 0.089 * v, y], 128)
  } else if (hatch) {
    // Lozenge lenses around an annular stop light.
    for (const [h, f, id] of [
      [0.883, 0.611, 128],
      [0.531, 0.297, 130],
    ]) {
      B.patch(
        fine ? 40 : 12,
        2,
        (u, v) => {
          const a = u * tau,
            r = mix(h, f, v)
          return pt(0.723 * r * cos(a) - 0.062, r * 0.817 * sin(a) + 0.066, -0.012 + 0.005 * sin(v * PI))
        },
        0xc81a22,
        id,
        true,
      )
    }
    channel(-0.61, 0.54, (y, v) => [0.699 + 0.111 * v, y], 57, 0xe48129)
    if (fine) {
      const p = pt(-0.062, 0.066, -0.021)
      B.oval(...p, 0.028, 0.023, 0.016, 0x919285, polished, 17, 9)
    }
  } else {
    const shift = estate ? -0.023 : 0.132
    const shape = (x) => 0.517 - 0.361 * abs(x - 0.368) ** 1.3 + shift
    channel(-0.875, 0.821, (x, v) => [x, shape(x) + 0.153 * v])
    channel(-0.696, 0.684, (x, v) => [x, shape(x) - 0.453 + 0.131 * v], 130)
    if (estate) channel(-0.717, 0.528, (y, v) => [0.811 + 0.083 * v - 0.079 * y, y])
    else channel(-0.716, 0.461, (y, v) => [0.647 + 0.114 * v + 0.196 * y, y])
  }
  if (!fine) return
  for (let j = 0; j < 14; j++) {
    const x = -0.863 + j * 0.127
    B.patch(
      1,
      4,
      (u, v) => pt(x + 0.057 * u, -0.749 + 0.782 * v, -0.027 + 0.008 * sin(PI * v) + 0.006 * u),
      j >= 10 ? 0xcd8043 : 0x7d2025,
      j >= 10 ? 57 : 130,
    )
  }
  channel(-0.771, -0.21, (x, v) => [x, -0.671 + 0.13 * v], 121, 0xcfcfc7)
  inset(0.991, 0.974, 0.004, 0xbd201b, 127, 23, 0.017, G)
  if (estate || high) {
    // An upright D-pillar light that follows the slope of the rear glass.
    const start = high ? 0.165 : 0.034,
      height = high ? 0.582 : 0.789
    const ribbon = (v, x, h) => {
      const t = start + v * height
      const width = 0.072 - 0.024 * t
      return d.screen(-1, s * (0.921 + width * x), t, h)
    }
    B.patch(17, 5, (v, u) => ribbon(v, 2 * u - 1, 0.003 + 0.008 * sin(PI * u)), 0x521817, 60)
    B.patch(
      19,
      2,
      (v, u) => ribbon(0.047 + v * 0.899, -0.61 + 0.932 * u, 0.012 + 0.004 * sin(PI * u)),
      0xac121b,
      128,
    )
    for (let j = 0; j < 13; j++) {
      B.patch(
        1,
        1,
        (a, b) => ribbon(0.038 + 0.067 * j + 0.019 * a, -0.766 + b * 1.31, 0.016),
        0x781b1a,
        130,
      )
    }
  }
}
function valanceStrip(d) {
  const { B, fine, high, hatch, fascia } = d
  const at = (x, v, h = 0) => {
    const fac = 1 - x ** 4
    const t = 0.021 + 0.041 * x ** 6 + (0.133 + 0.051 * fac + (high ? 0.036 : 0)) * v
    return fascia(-1, x, t, 0.006 + 0.023 * fac + h)
  }
  B.patch(
    fine ? 54 : 15,
    [0, 0.216, 0.833, 0.961, 1],
    (u, v) => at(2 * u - 1, v, 0.021 * sin(PI * v)),
    hatch ? 0x34383c : trim,
    60,
  )
  if (!fine) return
  if (high) {
    // Underbody plate and its pressed channels.
    B.patch(
      28,
      [0, 0.126, 0.796, 0.976, 1],
      (u, v) => at((u * 2 - 1) * (0.431 + 0.045 * v), v * 0.831, 0.038 + 0.008 * sin(PI * v)),
      0x777875,
      polished,
    )
    for (let j = -3; j <= 3; j++) {
      B.patch(
        6,
        3,
        (t, k) => at(0.102 * j + (k - 0.5) * 0.019, 0.11 + t * 0.571, 0.048 + 0.011 * sin(PI * k)),
        0x26282a,
        60,
      )
    }
  } else {
    const line = seq(36, -0.859, 0.859).map((x) => at(x, 0.931, 0.009))
    bead(B, line, 0.006, hatch ? 0x6a747c : 0x989996, metal)
  }
  for (const s of sides) {
    B.patch(
      9,
      3,
      (u, v) => at(s * (0.537 + 0.26 * u), 0.423 + 0.194 * v, 0.024 + 0.004 * sin(v * PI)),
      0xb41b19,
      130,
    )
    for (const q of [0.315, 0.771]) {
      const p = at(q * s, 0.841, 0.011)
      B.oval(...p, 0.012, 0.012, 0.007, 0x232628, 60, 9, 5)
    }
  }
}
function lift(d) {
  const { B, variant, fine, high, hatch, wagon, fascia, face, deck, rear, join } = d
  if (!fine) return
  const start = high ? 0.722 : hatch ? 0.665 : 0.624
  const gate = (x, y, h = 0.004) => fascia(-1, x, y, h)
  const [_, y, z] = gate(0, 0.789, 0.017)
  hallmark(B, -1, z, y, high ? 0.049 : 0.038)
  const stroke = (u, t) => gate((1 - 2 * u) * (hatch ? 0.102 : 0.16), 0.633 + t * 0.069, 0.007)
  B.patch(14, 4, stroke, 0xb7b7ae, 136 + variant)
  const foot = high ? 0.511 : 0.486
  const sill = high ? 0.264 : 0.236
  for (const s of sides) {
    const split = seq(6, rear, -join).map((a) => deck(a, s * start, 0.002))
    split.push(...seq(6, 0.993, 0.911).map((v) => face(-1, start * s, v, 0.003)))
    bead(B, split, 0.003, rubber, 0, 5)
    const run = (v) => gate(s * mix(foot, start, v * v), sill + 0.032 + (0.277 - (high ? 0.065 : 0)) * v)
    const bottom = seq(14).map(run)
    const link = seq(7).map((t) =>
      gate((foot - 0.04 + 0.04 * cos(t * PI * 0.5)) * s, sill + 0.032 - 0.032 * sin(t * PI * 0.5)),
    )
    bead(B, bottom, 0.00272, rubber, 0, 5)
    bead(B, link, 0.00272, rubber, 0, 5)
    for (const q of [0.183, 0.514]) {
      const [x, y, z] = gate(s * q, 0.264, 0.005)
      B.oval(x, y, z, 0.014, 0.014, 0.006, trim, 60, 9, 6)
    }
  }
  bead(
    B,
    seq(33, 0.04 - foot, foot - 0.04).map((q) => gate(q, sill)),
    0.00291,
    rubber,
    0,
    5,
  )
  if (!hatch) {
    // A knuckle-wide alloy release on the edge of the upper lip.
    const lip = seq(28, -0.257, 0.257).map((q) => gate(q, 0.917 - 0.086 * q * q, 0.009))
    bead(B, lip, 0.008, 0x939292, metal, 7)
  }
}
export function splitRear(d, licence) {
  const { B, rails, heights, high, hatch, wagon, variant, face } = d
  const centre = rails.filter((q) => abs(q) <= 0.447001)
  const outside = rails.filter((q) => q >= 0.446999)
  const estate = variant === 2
  const bowl = (x, y) => [x * ((high ? 0.296 : 0.282) + 0.027 * y), 0.449 + 0.126 * y + 0.022 * (1 - x * x)]
  licence(d, pierce(d, -1, centre, heights, bowl, 0.221, 0.489))
  for (const s of sides) {
    const q = outside.map((v) => s * v)
    const lantern = (x, y) => {
      if (high) return [s * (0.751 + 0.147 * x - 0.019 * y), 0.688 + 0.207 * y + 0.031 * x]
      if (hatch) return [s * (0.679 + 0.152 * x + 0.029 * y), 0.713 + 0.174 * y + 0.037 * x]
      if (estate)
        return [s * (0.701 + 0.204 * x + 0.026 * y), 0.778 + 0.111 * y + 0.039 * x + 0.037 * x * y]
      return [s * (0.674 + 0.203 * x + 0.012 * y), 0.737 + 0.123 * y + 0.058 * x + 0.021 * x * y]
    }
    const edge = heights.find((v) => v >= 0.234 && v < 0.4) ?? 0.147
    const upper = heights.filter((v) => v >= edge)
    B.patch(
      q,
      heights.filter((v) => v <= edge),
      (x, v) => face(-1, x, v),
      white,
      paint,
    )
    cluster(
      d,
      pierce(d, -1, q, upper, lantern, hatch ? 0.734 : 0.158, hatch ? 0.716 : high ? 0.236 : 0.412),
      s,
    )
  }
  valance(d, -1)
  valanceStrip(d)
  lift(d)
}
