import {
  sin,
  cos,
  PI,
  abs,
  max,
  sign,
  sqrt,
  hypot,
  mix,
  sides,
  white,
  rubber,
  soot,
  trim,
  paint,
  glass,
  blend,
  seq,
  sorted,
  reflect,
  bell,
  ease,
  bez,
  fair,
  gradient,
} from './form.js'
import { axle, wheelAtSpeed } from './alloy.js'

// Hard points, from the plinth upwards. The spring line and side glazing
// use the same stations as the bonnet and the rear deck.
const lines = [
  // half beam, sill, shoulder, height, back glass foot/head, windscreen head/foot, half roof
  [0.963, 0.165, 0.978, 1.49, -1.66, -0.949, 0.282, 1.087, 0.684],
  [1.006, 0.231, 1.144, 1.825, -0.671, -0.547, 0.578, 1.189, 0.77],
  [0.978, 0.172, 1.019, 1.591, -1.928, -1.664, 0.343, 1.106, 0.722],
  [0.946, 0.172, 0.974, 1.552, -1.913, -1.636, 0.418, 1.217, 0.683],
  [1.009, 0.224, 1.117, 1.803, -1.933, -1.778, 0.493, 1.168, 0.795],
  [0.991, 0.137, 0.928, 1.381, -1.735, -0.951, 0.087, 0.964, 0.631],
  [0.99, 0.168, 1.008, 1.536, -1.753, -1.118, 0.382, 1.116, 0.69],
  [0.987, 0.149, 0.954, 1.423, -1.763, -1.014, 0.193, 0.99, 0.635],
]
const neck = (v) => (9 * v - v ** 9) * 0.125
function inverse(t) {
  let a = 0,
    b = 1
  if (t <= 0) return 0
  if (t >= 1) return 1
  for (let k = 0; k < 16; k++) {
    const u = 0.5 * (a + b)
    if (neck(u) < t) a = u
    else b = u
  }
  return 0.5 * (a + b)
}
export function stamp(B, G, variant, tier, parked) {
  const [w, base, belt, height, rear, back, front, nose, top] = lines[variant]
  const gt = variant === 5,
    utility = variant === 1,
    hatch = variant === 3,
    high = utility || variant === 4,
    sport = gt || variant === 7,
    wagon = variant === 2 || variant === 4 || hatch,
    lux = variant === 6
  const fine = tier >= 2,
    near = fine && gt
  const r = high ? 0.444 : gt ? 0.406 : sport ? 0.414 : 0.423
  const L = 1.44,
    join = 1.954
  const rib = high ? 0.849 : gt ? 0.741 : sport ? 0.766 : 0.796
  const span = high ? 0.109 : gt ? 0.147 : sport ? 0.126 : 0.112
  const roofLine = gt ? 0.803 : high ? 0.814 : 0.79
  // The cross section starts vertical, rolls into a hard upper shoulder
  // and becomes horizontal where the hood presses against the flanks.
  const crown = (z) => {
    const wave =
      (sport ? 0.035 : 0.024) * bell(z, -1.447, 0.592) + (sport ? 0.044 : 0.029) * bell(z, 1.321, 0.389)
    const rake = (high ? 0.0073 : gt ? 0.019 : 0.012) * z
    const lead = (high ? 0.073 : gt ? 0.126 : sport ? 0.142 : 0.119) * ease(1.361, 2.386, z)
    const leave =
      (utility ? 0.024 : wagon ? (high ? 0.009 : 0.027) : sport ? 0.047 : 0.061) * ease(1.859, 2.382, -z)
    const tail = sport ? 0.047 * ease(1.753, 2.239, -z) : lux ? 0.017 * ease(1.53, 2.28, -z) : 0
    return belt + wave - rake - lead - leave + tail
  }
  function beam(z, v) {
    const d = abs(z)
    const t = neck(v)
    const y = mix(base, crown(z), t)
    const radial = hypot(d - L, max(0, y - 0.37))
    const arch = 0.017 * bell(radial, r + 0.048, 0.083)
    const flare = ease(0.441, 1.298, d) * (1 - ease(1.672, 2.372, d))
    const hollow = 1 - ease(0.486, 1.18, d)
    const waist = (high ? 0.013 : sport ? 0.043 : 0.023) * (1 - flare)
    const radius = (sport ? 0.037 : 0.024) * ease(1.782, 2.235, d)
    const rearHaunch = sport ? 0.018 * bell(z, -1.411, 0.512) : 0
    const drip = 0.021 * (1 - t) ** 1.54
    const rim = span * v ** 13
    const scallop = (sport ? 0.035 : 0.015) * hollow * bell(t, 0.417 + 0.057 * z, 0.194)
    const line = rib - 0.018 * z
    const light =
      (0.0071 * bell(t, line - 0.083, 0.084) - 0.0051 * bell(t, line, 0.044)) * (1 - 0.914 * flare)
    const heel = (high ? 0.022 : 0.031) * (1 - ease(0.077, 0.271, t)) * (1 - 0.476 * flare)
    const drag = 0.023 * hollow * bell(t, 0.19 - 0.036 * z, 0.038)
    return w + rearHaunch + arch - waist - radius - drip - rim - scallop - light - heel + drag
  }
  // Deck camber is lower between the two front fenders. A positive
  // return at the rear catches a line of sky along the trailing edge.
  function bonnetHeight(z, x) {
    const u = abs(x)
    const fore = ease(0.416, 1.37, z)
    const ridge = (sport ? 0.024 : 0.014) * bell(u, 0.654 + 0.047 * (z - 0.91), 0.125)
    const channel = (sport ? 0.024 : 0.012) * bell(u, 0.741 + 0.063 * (z - 1), 0.065)
    const dish = (1 - u * u) ** 2
    const recess = gt ? 0.072 : sport ? 0.069 : high ? 0.011 : 0.039
    const aft = ease(0.418, 1.435, -z)
    const upsweep = sport ? 0.027 * bell(z, -2.232, 0.092) : 0
    return (
      crown(z) +
      (0.022 - recess * fore - (sport ? 0.041 : 0.017) * aft) * dish +
      (ridge - channel) * ease(1.079, 1.544, z) * ease(1, 0.823, u) * (1 - ease(1.685, 2.178, z)) +
      upsweep * (1 - u * u)
    )
  }
  // Parameterise both noses with the same edge as the corresponding
  // wheel arch. q = +/-1 is tangent to the parallel side presses.
  const xx = (q) => sign(q) * bez(0, high ? 0.403 : 0.474, 1, 1, abs(q))
  function endZone(e, q) {
    const l =
      e > 0 ? (gt ? 2.323 : high ? 2.328 : hatch ? 2.239 : 2.291) : gt ? 2.297 : hatch ? 2.211 : 2.297
    const k = high ? 0.264 : gt ? 0.579 : wagon && e < 0 ? 0.252 : 0.483
    return e * (l - (l - join) * (k * q * q + (1 - k) * q ** 6))
  }
  function deck(z, q, h = 0) {
    const u = xx(q),
      e = z < 0 ? -1 : 1
    const stop = e > 0 ? nose : -rear
    const into = ease(stop, join, abs(z))
    const foot = ease(0.109, stop, abs(z)) * (1 - into)
    // Upright tailgates end close to the cut line. Keep the base of
    // the backlight parallel to the rolled end rather than a horizontal boot.
    const lift = e < 0 && wagon
    const run = lift ? into + foot * (hatch ? 0.847 : high ? 0.892 : 0.81) : into
    const r =
      z + (endZone(e, q) - e * join) * run + (lift ? 0 : e * foot * (1 - u * u) * (high ? 0.084 : 0.144))
    return [u * beam(r, 1), bonnetHeight(r, u) + h, r]
  }
  const side = (s, z, v, h = 0) => [s * (beam(z, v) + h), mix(base, crown(z), neck(v)), z]
  const waist = (s, z, t, h = 0) => side(s, z, inverse(t), h)
  function face(e, q, v, h = 0) {
    const u = xx(q),
      z = endZone(e, q)
    const t = neck(v),
      y = mix(base, bonnetHeight(z, u), t)
    const curl = e > 0 ? (gt ? 0.098 : high ? 0.049 : 0.088) : high ? 0.053 : 0.081
    const turn = (1 - q ** 4) ** 2
    const cliff = curl * (1 - v ** 11)
    const reveal = high ? 0.021 : 0.033
    const edge = -(high ? 0.064 : sport ? 0.048 : 0.064) * (1 - ease(0.016, 0.181, t))
    const groove = -reveal * bell(t, e > 0 ? 0.501 : 0.46, e > 0 ? 0.251 : 0.156)
    const radius = (e > 0 ? 0.022 : 0.029) * bell(t, e > 0 ? 0.671 : 0.366, 0.175)
    const bulge = (sport ? 0.041 : 0.018) * bell(abs(u), 0.81, 0.108) * bell(t, 0.32, 0.255)
    const shape = cliff + edge + groove + radius + bulge
    const X = u * beam(z, v) + h * q ** 3
    const Z = z + e * (shape * turn + h * (1 - 0.57 * q * q))
    return [X, y, Z]
  }
  const fascia = (e, q, t, h = 0) => face(e, q, inverse(t), h)
  function archHeight(z) {
    const d = abs(abs(z) - L)
    if (d >= r + 0.022) return base
    if (d >= r) return mix(0.37, base, (d - r) / 0.022)
    return 0.37 + sqrt(max(0, r * r - d * d))
  }
  const ring = seq(fine ? 32 : 6).map((t) => L - r * cos(PI * t))
  const arch = fine
    ? [L - r - 0.022, L - r - 0.009, ...ring, L + r + 0.009, L + r + 0.022]
    : [L - r - 0.022, ...ring, L + r + 0.022]
  const stations = reflect(
    sorted([...(fine ? seq(10, 0, 0.943) : [0, 0.793]), ...arch, L + r + 0.038, join]),
  )
  const heights = fine
    ? [
        0, 0.037, 0.079, 0.127, 0.168, 0.204, 0.262, 0.334, 0.401, 0.472, 0.539, 0.591, 0.628, 0.646, 0.671,
        0.702, 0.732, 0.781, 0.84, 0.88, 0.913, 0.944, 0.965, 0.983, 0.995, 1,
      ]
    : [0, 0.209, 0.561, 0.741, 0.895, 1]
  const toArc = new Map(stations.map((z) => [z, inverse((archHeight(z) - base) / (crown(z) - base))]))
  const rails = reflect(
    fine
      ? [...seq(12, 0, 0.447), ...seq(11, 0.447, roofLine).slice(1), ...seq(5, roofLine, 1).slice(1)]
      : [0, 0.171, 0.354, 0.542, 0.683, roofLine, 1],
  )
  const opening = rails.filter((x) => abs(x) <= roofLine + 1e-7)
  const ends = rails.filter((x) => x >= roofLine - 1e-7)
  const fore = seq(fine ? 23 : 3, nose, join)
  const stern = seq(fine ? (wagon ? 4 : 7) : 2, -join, rear)
  const between = seq(fine ? 25 : 4, rear, nose)
  return {
    B,
    G,
    variant,
    tier,
    fine,
    near,
    parked,
    w,
    base,
    belt,
    height,
    rear,
    back,
    front,
    nose,
    top,
    r,
    L,
    gt,
    utility,
    hatch,
    high,
    sport,
    wagon,
    lux,
    join,
    rib,
    span,
    roofLine,
    crown,
    beam,
    bonnetHeight,
    xx,
    endZone,
    deck,
    side,
    waist,
    face,
    fascia,
    archHeight,
    ring,
    arch,
    stations,
    heights,
    toArc,
    rails,
    opening,
    ends,
    fore,
    stern,
    between,
    inverse,
  }
}
export function shell(d) {
  const {
    B,
    w,
    base,
    side,
    archHeight,
    waist,
    deck,
    face,
    variant,
    gt,
    sport,
    high,
    near,
    fine,
    join,
    r,
    L,
    rail,
    arch,
    stations,
    toArc,
    heights,
    rails,
    fore,
    stern,
    ends,
    between,
  } = d
  for (const s of sides) {
    const sideAt = (z, t) => side(s, z, t)
    const lookup = (z, v) => mix(toArc.get(z), 1, v)
    fair(
      B,
      stations,
      heights,
      (z, v) => sideAt(z, lookup(z, v)),
      white,
      paint,
      fine ? (z, v) => gradient(sideAt, z, lookup(z, v)) : null,
    )
    for (const e of sides) {
      const lip = arch.map((z) => e * z)
      const deep = w - 0.394
      const inner = (z) => [s * deep, archHeight(z), z]
      const at = (z) => sideAt(z, toArc.get(z))
      B.patch(lip, fine ? [0, 0.121, 1] : [0, 1], (z, k) => blend(at(z), inner(z), k), rubber)
      B.patch(lip, [0, 1], (z, k) => [s * deep, mix(base - 0.011, archHeight(z), k), z], soot)
      if (fine) {
        // A folded sheet edge with a return into each well. The outer
        // stamping is wider on the off-road models.
        const edge = (z, t) => {
          const p = at(z)
          const x = z - e * L,
            y = max(0, p[1] - 0.37),
            m = hypot(x, y)
          const offset = (high ? 0.046 : 0.0125) * t
          const q = z + (offset * x) / m,
            yy = p[1] + (offset * y) / m
          return waist(
            s,
            q,
            (yy - base) / (d.crown(q) - base),
            0.0015 + 0.004 * sin(PI * t) + 0.006 * (high ? 1 : 0),
          )
        }
        B.patch(lip, [0, 0.28, 0.61, 0.89, 1], edge, high ? trim : 0xdddddd, high ? 0 : paint)
        axle(B, s, e, w - 0.011, variant, near ? 3 : 2)
      } else wheelAtSpeed(B, s, e, w - 0.011, variant)
    }
    for (const [a, b] of [
      [-join, -L - r - 0.022],
      [-L + r + 0.022, L - r - 0.022],
      [L + r + 0.022, join],
    ]) {
      const zs = stations.filter((z) => z >= a - 1e-6 && z <= b + 1e-6)
      B.patch(zs, [0, 1], (z, t) => blend([s * (w - 0.395), base, z], side(s, z, 0), t), rubber)
    }
    B.patch(between, ends, (z, u) => deck(z, s * u), white, paint)
  }
  B.quad(
    [w - 0.394, base, -join],
    [0.394 - w, base, -join],
    [0.394 - w, base, join],
    [w - 0.394, base, join],
    rubber,
  )
  for (const e of sides) {
    const end = (q, v) => face(e, q, v)
    for (let i = 1; i < rails.length; i++) {
      const a = rails[i - 1],
        b = rails[i]
      const foot = (q) => [q * (w - 0.394), base, e * join]
      if (i === 1) B.triangle(foot(b), end(b, 0), end(a, 0), rubber)
      else if (i === rails.length - 1) B.triangle(foot(a), end(b, 0), end(a, 0), rubber)
      else B.quad(foot(a), foot(b), end(b, 0), end(a, 0), rubber)
    }
    if (e > 0 || !d.utility || !fine)
      B.patch(e > 0 ? fore : stern, rails, (z, q) => deck(z, q), white, paint)
  }
}
