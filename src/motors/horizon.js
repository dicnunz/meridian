import { wheelAtSpeed } from './alloy.js'
import { plate } from './nose.js'
import { cos, PI, mix, sides, white, rubber, blend, seq, reflect, fair, gradient, sorted } from './form.js'
// Silhouettes for the outermost band are taken from the same roof,
// shoulder and wheel stations as the full bodies.
// Each end reuses a projection of that car's actual trim, luminaires and
// paint masks. The mask is stored with the registration marks. The local
// curve here and a separate number plate still determine depth.
const plateCentre = [
  [0.433, 0.54],
  [0.459, 0.361],
  [0.454, 0.578],
  [0.437, 0.56],
  [0.577, 0.655],
  [0.328, 0.534],
  [0.398, 0.563],
  [0.392, 0.545],
]
export function endMasks(d, far = false) {
  const { B, variant, face, rails, heights } = d
  for (const e of sides) {
    const begin = B.uv.length
    const qs = far ? [-1, -0.647, 0, 0.647, 1] : rails
    const levels = far ? [0, 0.787, 1] : heights
    B.patch(qs, levels, (q, v) => face(e, q, v), white, far ? 158 : 157)
    for (let i = begin; i < B.uv.length; i += 2) {
      const j = i * 1.5
      B.uv[i] = (192 * variant + 96 + 81 * B.positions[j]) / 2048
      B.uv[i + 1] = ((e < 0 ? 128 : 0) + 4 + 97 * B.positions[j + 1]) / 1024
    }
    const y = plateCentre[variant][e > 0 ? 0 : 1]
    let z = 0
    for (const v of levels) {
      const p = face(e, 0, v)
      z = Math.max(z, e * p[2])
    }
    plate(d, e, y, e * (z + 0.002), e > 0 ? 0.468 : d.high ? 0.466 : 0.446)
  }
}
export function outline(d) {
  const {
    B,
    top,
    w,
    base,
    height,
    rear,
    back,
    front,
    nose,
    belt,
    side,
    deck,
    face,
    high,
    utility,
    roofLine,
  } = d
  const shoulder = [-1, -0.647, 0, 0.647, 1]
  const cap = 0.087
  const roof = (q, t) => [q * (top - 0.018 * t), height - cap * q * q, mix(back, front, t)]
  const foot = d.L - d.r - 0.022,
    heel = d.L + d.r + 0.022
  const opening = seq(4).map((t) => d.L - d.r * cos(PI * t))
  const seam = [-d.join, rear, (rear + nose) / 2, nose, d.join]
  const stations = sorted([...reflect([0, foot, ...opening, heel, d.join]), ...seam])
  for (const s of sides) {
    const at = (z, t) => side(s, z, t)
    const arc = (z, t) => mix(d.inverse((d.archHeight(z) - base) / (d.crown(z) - base)), 1, t)
    const upper = (z) => {
      // Keep the simplified upper shoulder welded to the cab in profile.
      const i = Math.max(
        1,
        seam.findIndex((v) => v >= z),
      )
      const a = seam[i - 1],
        b = seam[i]
      return blend(deck(a, s), deck(b, s), (z - a) / (b - a))
    }
    fair(
      B,
      stations,
      [0, 0.787, 1],
      (z, t) => (t === 1 ? upper(z) : at(z, arc(z, t))),
      white,
      49,
      (z, t) => gradient(at, z, arc(z, t)),
    )
    // Bonded dark windows between painted pillars. The top and lower
    // seams are shared with the bonnet and the curved edge of the roof.
    const line = (u, t) => blend(deck(mix(rear, nose, u), s), roof(s, u), t)
    const sideGlass = (u, t) => line(mix(0.104 + 0.008 * t, 0.944 - 0.024 * t, u), 0.094 + 0.836 * t)
    B.patch([0, 0.5, 1], 1, (u, t) => sideGlass(u, t), 0x434d56, 159)
    for (const i of [0, 1]) {
      B.patch(1, 1, (v, t) => blend(line(i, t), sideGlass(i, t), v), white, 49)
      B.patch(2, 1, (u, t) => blend(line(u, i), sideGlass(u, i), t), white, 49)
    }
    if (!utility)
      B.patch(
        1,
        1,
        (u, t) => {
          const p = sideGlass((d.sport ? 0.398 : 0.518) + 0.046 * (u - 0.5), t)
          p[0] += s * 0.019
          return p
        },
        0x171a1d,
      )
    for (const e of sides) {
      // Recess the wheel into a real arch even at distance.
      const hub = [s * (w - 0.243), 0.34, d.L * e]
      const edge = stations.filter((z) => z * e >= foot && z * e <= heel).map((z) => at(z, arc(z, 0)))
      for (let i = 1; i < edge.length; i++) B.triangle(edge[i - 1], edge[i], hub, rubber)
      wheelAtSpeed(B, s, e, w - 0.011, d.variant, true)
    }
  }
  B.patch(1, 1, (u, v) => [(2 * u - 1) * (w - 0.21), base, (2 * v - 1) * d.join], rubber)
  B.patch(shoulder, 1, roof, white, 49)
  for (const e of sides) {
    const z = e > 0 ? nose : rear
    B.patch(
      shoulder,
      [0, 1],
      (q, t) => (t ? face(e, q, 1) : deck(z, q)),
      utility && e < 0 ? 0x41403f : white,
      utility && e < 0 ? 0 : 49,
    )
    const plane = (q, t) => blend(deck(z, q), roof(q, e > 0 ? 1 : 0), t)
    const screen = (q, t) => plane(0.899 * q, 0.073 + 0.842 * t)
    B.patch(shoulder, 1, screen, 0x586775, 159)
    for (const s of sides) {
      B.patch(1, 1, (u, t) => blend(plane(s, t), screen(s, t), u), white, 49)
      const y = s > 0 ? 1 : 0
      B.patch(shoulder, 1, (q, t) => blend(plane(q, y), screen(q, y), t), white, 49)
    }
  }
  endMasks(d, true)
}
