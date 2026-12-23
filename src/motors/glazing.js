import { outsideWipers, insideReturn } from './rainRack.js'
import { shut } from './shut.js'
import {
  sin,
  PI,
  mix,
  sides,
  white,
  rubber,
  trim,
  paint,
  metal,
  glass,
  blend,
  plus,
  seq,
  clamp,
  bead,
} from './form.js'

// A real cut in the metal, with a separate transparent pane drawn after
// the cabin. The two fractions of each row left over become the pillars.
function aperture(d, at, flank, front, limits, edges, point, centre, chrome) {
  const { B, G, gt, high, sport, fine, near, utility } = d
  const [low, highV] = limits
  const H = fine ? (near ? 23 : 16) : 4,
    count = fine ? (near ? 21 : 13) : 5
  const pad = fine ? 5 : 1
  const rows = fine
    ? [0, 0.016, 0.044, 0.104, ...seq(8, 0.173, 0.813), 0.901, 0.951, 0.979, 0.994, 1]
    : [0, 0.33, 0.788, 1]
  const border = (v, bias = 0) => edges(v).map((a, i) => a + bias * (i ? -1 : 1))
  const unit = (t, v) => at(t, v)
  for (const side of sides) {
    const end = side > 0 ? 1 : 0
    const match = (u, v) => {
      const a = edges(v)[end]
      return at(mix(end, a, u), mix(low, highV, v))
    }
    B.patch(pad, rows, match, white, paint)
  }
  for (const s of [0, 1]) {
    const v = s ? highV : low
    const [a, b] = edges(s)
    const stops = [...seq(pad, 0, a), ...seq(H, a, b).slice(1), ...seq(pad, b, 1).slice(1)]
    B.patch(stops, fine ? 3 : 1, (u, w) => at(u, mix(s, v, w)), white, paint)
  }
  const pane = (u, v, h = 0) => {
    const [a, b] = edges(v)
    const p = point(mix(a, b, u), mix(low, highV, v))
    return [p[0] + h * p[3], p[1] + h * p[4], p[2] + h * p[5]]
  }
  const sheets = fine ? G : B
  const origin = sheets.uv.length
  sheets.patch(H, rows, (u, v) => pane(u, v), flank ? 0x586774 : 0x70858f, glass)
  if (fine && front) {
    // Projected front-glass coordinates are retained for the exterior
    // linkage. The rear heater uses the negative U range.
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i <= H; i++) {
        const index = origin + 2 * (j * (H + 1) + i)
        sheets.uv[index] = 2 + i / H
        sheets.uv[index + 1] = rows[j]
      }
  }
  if (fine && !flank && !front && !utility) {
    // This pane carries a printed demister. Preserve true normalised
    // position on even the nonuniform rows at the curved perimeter.
    for (let j = 0; j < rows.length; j++) {
      for (let i = 0; i <= H; i++) {
        const index = origin + 2 * (j * (H + 1) + i)
        sheets.uv[index] = i / H - 2
        sheets.uv[index + 1] = rows[j] + (high ? 2 : 0)
      }
    }
  }
  const vertical = flank ? 0.007 : 0.011
  const across = front ? 0.035 : flank ? 0.047 : 0.029
  const shadow = flank ? 0.009 : 0.018
  const seal = (u, v) => pane(u, v, 0.002)
  for (const i of [0, 1]) {
    if (fine) B.patch(1, rows, (t, v) => seal(mix(i, 1 - i, t * vertical), v), 0x13181b)
    B.patch(H, 1, (u, t) => seal(u, mix(i, 1 - i, t * across)), 0x13181b)
    if (!fine) continue
    const edging = flank && chrome
    const path = rows.map((v) => pane(i, v, 0.0009))
    bead(B, path, 0.0072, rubber, 60, 5)
    const hem = seq(H).map((u) => pane(u, i, 0.0012))
    bead(B, hem, 0.0075, rubber, 60, 5)
    if (edging) {
      const lip = seq(H).map((u) => pane(u, i, 0.006))
      bead(B, lip, i ? 0.0035 : 0.0053, 0x8b8c90, metal, 5)
      const post = rows.map((v) => pane(i, v, 0.006))
      bead(B, post, 0.0035, 0x8b8c90, metal, 5)
    }
  }
  if (flank) {
    // Reveal the rear quarter light behind a flush, smokey B pillar.
    if (!utility) {
      const split = (u, v, h) => {
        const [a, b] = edges(v)
        const t = mix(low, highV, v)
        const z = mix(utility ? 0.0 : sport ? -0.529 : -0.166, sport ? -0.466 : -0.196, t)
        const start = at(0, t)[2],
          end = at(1, t)[2]
        const x = clamp(((z - start) / (end - start) - a) / (b - a)) + u * (gt ? 0.008 : 0.018)
        return pane(x, v, h)
      }
      B.patch(
        fine ? [-1, -0.8, 0.8, 1] : [-1, 1],
        rows,
        (u, v) => split(u, v, 0.004 + 0.004 * (1 - u * u)),
        0x10151a,
        60,
      )
      if (fine)
        for (const e of sides)
          bead(
            B,
            rows.map((v) => split(e, v, 0.007)),
            0.003,
            0x171a1b,
            0,
            5,
          )
    }
    if (d.wagon && !d.hatch) {
      // One separate, bonded quarter light beyond the rear door.
      const join = (u, v) => {
        const [a, b] = edges(v)
        const t = mix(low, highV, v),
          z = mix(-1.176, d.high ? -1.128 : -1.257, v)
        const start = at(0, t)[2],
          end = at(1, t)[2]
        const x = clamp(((z - start) / (end - start) - a) / (b - a))
        return pane(x + (d.high ? 0.021 : 0.014) * u, v, 0.002 + 0.009 * (1 - u * u))
      }
      B.patch(fine ? [-1, -0.881, -0.8, 0.702, 0.909, 1] : [-1, 1], rows, join, 0x171b20, 60)
      if (fine) {
        for (const s of sides)
          bead(
            B,
            rows.map((t) => join(s * 0.776, t)),
            0.003,
            0x121516,
            0,
            5,
          )
      }
    }
    // Quarter at the A pillar is an opaque inner casting for the mirror.
    B.patch(3, 1, (t, v) => pane(mix(0.875 + 0.085 * v, 0.999, t), 0.016 + 0.259 * v, 0.0048), rubber, 60)
  } else if (fine) {
    if (front) {
      outsideWipers(B, d.variant, rows, H, pane)
      insideReturn(B, pane, high, d.lux)
    } else if (d.wagon) {
      const anchor = pane(0.251, 0.141, 0.007)
      const hinge = pane(0.475, 0.166, 0.023)
      B.rod(anchor, hinge, 0.0065, rubber, 0, 7)
      B.rod(pane(0.251, 0.141, 0.0007), anchor, 0.014, trim, 0, 6)
      const arm = seq(16).map((t) => pane(0.247 + 0.49 * t, 0.164 + 0.016 * t + 0.009 * sin(t * PI), 0.009))
      bead(B, arm, 0.006, rubber, 60, 6)
    }
  }
  return pane
}
export function surround(d) {
  const {
    B,
    G,
    gt,
    sport,
    lux,
    utility,
    wagon,
    high,
    hatch,
    fine,
    top,
    deck,
    front,
    nose,
    back,
    rear,
    height,
    roofLine,
    xx,
  } = d
  const edge = high ? 0.088 : gt ? 0.074 : 0.072
  const tech = gt ? 0.037 : high ? 0.016 : 0.026
  const roof = (a, x, h = 0) => {
    const z = mix(back, front, a)
    const lateral = top + tech * sin(PI * a) - 0.017 * a
    const camber = (high ? 0.035 : wagon && !hatch ? 0.039 : 0.062) * (a * 2 - 1) ** 2
    const sweep = mix(wagon ? -0.048 : -0.088, 0.085, a)
    const crown = height - camber - edge * (0.316 * x * x + 0.684 * x ** 8)
    return [x * lateral, crown + h, z + sweep * (1 - x * x)]
  }
  const pillarCurve = high ? 0.019 : gt ? 0.044 : 0.033
  const sideAt = (s, a, v, h = 0) => {
    const p = blend(deck(mix(rear, nose, a), s * roofLine), roof(a, s), v)
    return [p[0] + s * (pillarCurve * sin(PI * v) + h), p[1] + (gt ? 0.026 : 0.019) * sin(PI * v), p[2]]
  }
  const screen = (e, u, v, h = 0) => {
    const x = xx(u * roofLine) / xx(roofLine)
    const p = blend(deck(e > 0 ? nose : rear, u * roofLine), roof(e > 0 ? 1 : 0, x), v)
    return [
      p[0] + x * pillarCurve * sin(PI * v),
      p[1] + (gt ? 0.026 : 0.019) * sin(PI * v) + h * 0.805,
      p[2] + e * (h * 0.593 + (0.021 + 0.031 * (e > 0)) * (1 - x * x) * sin(PI * v)),
    ]
  }
  d.roof = roof
  d.sideAt = sideAt
  d.screen = screen
  const U = fine ? 20 : 3,
    V = fine ? seq(22, -1, 1) : seq(4, -1, 1)
  B.patch(U, V, roof, white, paint)
  for (const s of sides) {
    const point = (a, v) => [...sideAt(s, a, v), s, 0, 0]
    const at = (a, v) => sideAt(s, a, v)
    const lo = gt ? 0.057 : 0.049,
      hi = high ? 0.917 : 0.937
    const Bpost = gt ? 0.284 : sport ? 0.338 : 0.461
    const stop = high ? 0.099 : gt ? 0.186 : wagon ? 0.091 : 0.119
    const borders = (v) => {
      const left =
        stop +
        (gt ? 0.033 : 0.069) * (1 - v) ** 12 +
        (gt ? 0.075 : 0.051) * v ** 6 +
        (gt ? -0.041 : -0.027) * sin(v * PI)
      const right =
        (gt ? 0.942 : high ? 0.937 : 0.952) -
        0.032 * (1 - v) ** 8 -
        (gt ? 0.114 : 0.057) * v ** 8 +
        0.012 * sin(v * PI)
      return [left, right]
    }
    aperture(d, at, true, false, [lo, hi], borders, point, Bpost, !hatch && !utility)
    if (fine) {
      shut(B, seq(26), 0.0031, (a, q) => roof(a, s * 0.884 + q, 0.0021))
      // The inner faces of the posts remain dark in silhouette through the
      // opposite window, including the fabric on the lower door cards.
      B.patch(18, 1, (u, v) => plus(at(u, 0), -s * 0.021, v ? -0.014 : -0.132), 0x242221)
    }
  }
  for (const e of sides) {
    const ends = (u, v) => screen(e, u * 2 - 1, v)
    const point = (u, v) => [...ends(u, v), 0, 0.805, 0.593 * e]
    const borders = (v) => {
      const left = (high ? 0.064 : 0.052) + 0.013 * (1 - v) ** 12 + 0.047 * v ** 13
      return [left, 1 - left]
    }
    aperture(
      d,
      ends,
      false,
      e > 0,
      [e > 0 ? 0.041 : 0.064, e > 0 ? 0.951 : 0.913],
      borders,
      point,
      0.5,
      false,
    )
  }
  if (fine) {
    B.patch(9, 10, (a, t) => roof(0.031 + 0.938 * a, (t * 2 - 1) * 0.985, -0.019), 0x171817)
    B.patch(16, 2, (u, v) => deck(rear + 0.421 * v, (2 * u - 1) * roofLine, -0.019 - 0.024 * v), 0x222226)
    const cover = B.positions.length / 3
    B.patch(19, 4, (u, v) => deck(nose - v * 0.516, (2 * u - 1) * roofLine, -0.009 - 0.026 * v), 0x2a2626)
    if (d.parked) B.crashPad = [[cover, B.positions.length / 3]]
  }
}
