import { wheelAtSpeed } from './alloy.js'
import { plate } from './nose.js'
import { sin, cos, tau, mix, sides, white, rubber, plus, seq } from './form.js'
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
    const levels = far ? [0, 0.547, 1] : heights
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
  const stations = [-d.join, rear, -0.14, nose, d.join]
  const roof = (s, v) => [s * (top - 0.018 * v), height - (high ? 0.091 : 0.087), mix(back, front, v)]
  for (const s of sides) {
    B.patch(stations, [0, 0.668, 1], (z, v) => side(s, z, v), white, 49)
    B.quad(deck(rear, s), deck(nose, s), roof(s, 1), roof(s, 0), 0x2c363f)
    const split = utility ? 0.811 : 0.463
    B.quad(
      ...[0, 1].flatMap((k) => {
        const a = k ? [split + 0.026, split - 0.026] : [split - 0.026, split + 0.026]
        return a.map((t) => plus(k ? roof(s, t) : deck(mix(rear, nose, t), s), s * 0.018, 0, 0))
      }),
      0x222426,
    )
    for (const e of sides) wheelAtSpeed(B, s, e, w, d.variant, true)
  }
  B.patch(
    seq(4, -1, 1),
    1,
    (x, a) => [x * (top - 0.018 * a), height - 0.087 * x * x, mix(back, front, a)],
    white,
    49,
  )
  for (const e of sides) {
    const bank = (q, v) => face(e, q, v)
    const z = e > 0 ? nose : rear
    B.patch([-1, -0.647, 0, 0.647, 1], [0, 1], (q, t) => (t ? bank(q, 1) : deck(z, q)), white, 49)
    B.patch(
      [-1, 0, 1],
      [0, 1],
      (q, t) =>
        t ? [q * (top - (e > 0 ? 0.018 : 0)), height - 0.087 * q * q, e > 0 ? front : back] : deck(z, q),
      0x2c3641,
    )
  }
  endMasks(d, true)
}
