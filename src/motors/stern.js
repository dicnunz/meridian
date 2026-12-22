import {
  sin,
  cos,
  PI,
  tau,
  abs,
  sign,
  mix,
  sides,
  soot,
  trim,
  paint,
  metal,
  carbon,
  polished,
  lens,
  plus,
  seq,
  ease,
  bead,
} from './form.js'
import { pierce, valance } from './pierce.js'
import { splitRear } from './lantern.js'
import { hallmark, plate } from './nose.js'

// Rolled, double-walled tail pipes. Each is sunk into a real recess in
// the valance with a conical, soot-darkened inner wall.
function pipe(d, x, y, z, r = 1) {
  const { B, fine, near } = d
  const c = (profile, col, id, n = fine ? 26 : 9) => {
    B.patch(
      n,
      profile.map((p, k) => k),
      (u, k) => {
        const [a, b, h] = profile[k]
        const dx = r * cos(u * tau) * a
        return [x + dx, y + r * sin(u * tau) * b, z - h + 0.22 * dx * sign(x) + 0.011 * sin(u * tau)]
      },
      col,
      id,
      true,
    )
  }
  c(
    [
      [0.063, 0.048, -0.093],
      [0.064, 0.048, 0.011],
      [0.064, 0.046, 0.018],
      [0.06, 0.043, 0.022],
      [0.054, 0.039, 0.021],
      [0.052, 0.038, 0.018],
      [0.052, 0.038, -0.012],
    ],
    0x929698,
    metal,
  )
  c(
    [
      [0.052, 0.038, 0.004],
      [0.047, 0.034, -0.048],
      [0.001, 0.001, -0.066],
    ],
    soot,
    0,
  )
  if (near)
    c(
      [
        [0.064, 0.047, 0.009],
        [0.0645, 0.047, 0.008],
        [0.0645, 0.047, 0.004],
      ],
      0x454547,
      polished,
    )
}
function exhaust(d, pocket, s) {
  const { B, fine, gt, sport, high, utility, lux } = d
  const { pt, ring, inset } = pocket
  ring(
    [
      [1, 1, 0],
      [0.993, 0.96, 0.002],
      [0.961, 0.862, -0.014],
      [0.91, 0.794, -0.087],
    ],
    0x242628,
    sport ? carbon : 60,
  )
  inset(0.915, 0.811, -0.086, 0x13181a, 125)
  if (!fine) return
  ring(
    [
      [0.992, 0.96, 0.006],
      [0.964, 0.92, 0.004],
      [0.954, 0.889, -0.004],
    ],
    0x44484c,
    polished,
  )
  const c = pt(-0.11, -0.093)
  if (utility || d.hatch) {
    B.patch(11, 1, (u, t) => pt(0.82 * (u * 2 - 1), 0.083 * t, -0.039), 0x777776, polished)
    return
  }
  if (gt || lux)
    for (const a of sides) {
      const q = pt(-0.096 + a * 0.416, -0.092)
      pipe(d, q[0], q[1], q[2] + 0.008, 0.911)
    }
  else pipe(d, ...pt(-0.026, 0.009), high ? 1.22 : 1.039)
}
function signal(d, lantern) {
  const { B, G, gt, high, sport, fine, variant, lux } = d
  const { ring, inset, pt } = lantern
  ring(
    [
      [1, 1, 0],
      [0.991, 0.966, 0.001],
      [0.985, 0.896, -0.006],
      [0.97, 0.877, -0.047],
    ],
    0x131718,
    60,
  )
  inset(0.977, 0.887, -0.045, 0x2b0f0b, 60, fine ? 46 : 19)
  const all = gt || lux || variant === 7
  for (const s of sides) {
    const start = all ? 0.046 : 0.321
    const wave = (x, u) => {
      const lead = high ? 0.732 : 0.572
      const line = sport ? 0.556 : 0.372
      return line - 0.201 * ease(0.478, 1, x) + u * (high ? 0.139 : 0.19)
    }
    const range = seq(fine ? 29 : 10, start, 0.954)
    B.patch(range, 1, (x, v) => pt(x * s, wave(x, v), -0.011), 0xae1111, 128)
    B.patch(
      seq(fine ? 23 : 8, all ? 0.094 : 0.403, 0.942),
      1,
      (x, v) => pt(s * x, wave(x, v * 0.65) - 0.416 - 0.219 * ease(0.401, 0.96, x), -0.012),
      0x721113,
      130,
    )
    if (fine) {
      // The visible depth between each cell breaks up the ribbon at rest.
      const count = high ? 11 : sport ? 16 : 14
      for (let i = 0; i < count; i++) {
        const x = 0.452 + i * (0.448 / count)
        const r = (0.73 * 0.448) / count
        B.patch(
          1,
          2,
          (u, t) => pt((x + r * u - 0.011 * t) * s, -0.725 + 0.376 * t, -0.028 + 0.012 * t),
          i > count - 5 ? 0xad6a42 : 0xbc2021,
          i > count - 5 ? 57 : 130,
        )
      }
      B.patch(4, 1, (u, v) => pt((0.281 + u * 0.132) * s, -0.542 + 0.199 * v, -0.021), 0x828886, polished)
      const beadline = seq(24, all ? 0.068 : 0.307, 0.946).map((u) => pt(u * s, -0.788, -0.018))
      bead(B, beadline, high ? 0.007 : 0.0035, 0x7a2630, polished, 5)
    }
  }
  if (fine) {
    inset(0.994, 0.973, 0.0028, 0xc42119, 127, 52, 0.009, G)
    if (all) {
      const [, y, z] = pt(0, 0.035)
      hallmark(B, -1, z - 0.021, y, 0.044)
    }
  }
}
function licence(d, bowl) {
  const { B, fine, high, gt, utility } = d
  const { pt, ring, inset } = bowl
  ring(
    [
      [1, 1, 0],
      [0.981, 0.966, -0.009],
      [0.887, 0.832, -0.051],
      [0.836, 0.773, -0.056],
    ],
    0xbbb9b6,
    paint,
  )
  inset(0.852, 0.78, -0.057, 0x66666b, paint)
  const [, y, z] = pt(0, 0.023, -0.023)
  plate(d, -1, y, z + 0.012, high ? 0.466 : 0.446)
  if (fine) {
    const profile = [
      [-0.021, -0.001],
      [0, 0.004],
      [0.037, 0.008],
      [0.066, 0.002],
    ]
    B.patch(
      16,
      profile.map((_, i) => i),
      (u, k) => pt(0.816 * (u * 2 - 1), 0.885 + profile[k][0], profile[k][1]),
      trim,
      60,
    )
    for (const s of sides) {
      const p = pt(s * 0.466, 0.741, -0.021)
      B.bar(...p, 0.075, 0.012, 0.019, 0xc1b79d, 63)
    }
  }
}
function diffuser(d) {
  const { B, gt, high, lux, fine, fascia } = d
  const width = high ? 0.419 : 0.431
  const c = (u, v, h) => fascia(-1, u * width, mix(0.013, 0.159, v) + 0.053 * u * u, h)
  B.patch(fine ? 22 : 8, [0, 0.187, 0.511, 0.77, 1], (u, v) => c(u * 2 - 1, v, 0.011), 0x272b2d, carbon)
  if (!fine) return
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.222
    const blade = (u, t) => {
      const p = c(x + 0.014 * u, 0.861 * t, 0.016 + 0.044 * (1 - t))
      p[1] -= 0.061 * (1 - t)
      return p
    }
    for (const u of [0, 1]) B.patch(4, 1, (t, k) => plus(blade(u, t), 0, 0, 0.152 * k), 0x17191b, carbon)
    B.patch(1, 5, blade, 0x36373a, polished)
  }
}
function boot(d) {
  const {
    B,
    gt,
    lux,
    high,
    fine,
    roofLine,
    stern,
    rails,
    heights,
    inverse,
    deck,
    face,
    sport,
    rear,
    variant,
    utility,
    fascia,
  } = d
  const x = high ? 0.671 : 0.58
  for (const s of sides) {
    if (!fine) continue
    const line = stern.map((z) => deck(z, s * (x + 0.049 * ease(-1.954, rear, z)), 0.002)).reverse()
    bead(B, line, 0.0023, 0x15161a, 0, 5)
    bead(
      B,
      seq(12, 0.923, 1).map((v) => face(-1, s * x, v, 0.0017)),
      0.0023,
      0x191b1b,
      0,
      5,
    )
    const line2 = seq(17, 0.302, 0.72).map((t, i) =>
      fascia(-1, s * (0.409 + 0.127 * ease(0.318, 0.715, t)), t, 0.002),
    )
    bead(B, line2, 0.0023, 0x17191a, 0, 5)
    const corner = seq(7).map((t) =>
      fascia(-1, s * (0.374 + 0.035 * cos(PI * 0.5 * t)), 0.302 - 0.041 * sin(PI * 0.5 * t), 0.002),
    )
    bead(B, corner, 0.0024, 0x17191a, 0, 5)
    // Small separate reflex lens below the tailgate.
    B.patch(
      12,
      2,
      (u, v) =>
        fascia(-1, s * (0.616 + 0.221 * u), 0.292 + 0.038 * v + 0.043 * u, 0.007 + 0.003 * sin(v * PI)),
      0x772020,
      130,
    )
  }
  if (fine) {
    bead(
      B,
      seq(32, -0.374, 0.374).map((q) => fascia(-1, q, 0.261, 0.002)),
      0.0023,
      0x17191a,
      0,
      5,
    )
    // The stencil lives outside the plate rows in the same texture.
    const pos = (u, v) => fascia(-1, (1 - 2 * u) * 0.132, 0.616 + 0.069 * v, 0.005)
    B.patch(12, 3, pos, 0xbcbcb7, 136 + variant)
  }
}
export function rearPanel(d) {
  if (d.wagon || d.variant === 0) return splitRear(d, licence)
  const { B, gt, fine, variant, high, sport, wagon, lux, rails, heights } = d
  const lamp = (x, y) => [
    x * (high ? 0.854 : 0.879),
    0.769 + (high ? 0.081 : 0.072) * y + 0.03 * x * x + 0.02 * y * x * x,
  ]
  const low = heights.filter((x) => x <= 0.591001)
  const top = heights.filter((x) => x >= 0.590999)
  const main = rails.filter((q) => abs(q) < 0.447001)
  const out = rails.filter((q) => q > 0.446999)
  signal(d, pierce(d, -1, rails, top, lamp, 0.073, 0.652))
  const frame = (x, y) => [x * (0.298 + 0.021 * y), 0.453 + 0.142 * y + 0.016 * (1 - x * x)]
  licence(d, pierce(d, -1, main, low, frame, 0.132, 0.304))
  for (const s of sides) {
    const lower = (x, y) => [s * (0.639 + 0.171 * x + 0.013 * y), 0.162 + 0.112 * y + 0.017 * x]
    exhaust(
      d,
      pierce(
        d,
        -1,
        out.map((q) => s * q),
        low,
        lower,
        0.32,
        0.66,
      ),
      s,
    )
  }
  valance(d, -1)
  diffuser(d)
  boot(d)
}
