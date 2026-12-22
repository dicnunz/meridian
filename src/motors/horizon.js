import { sin, cos, tau, mix, sides, white, rubber, plus, seq } from './form.js'
// Silhouettes for the outermost band are taken from the same roof,
// shoulder and wheel stations as the full bodies.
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
    for (const e of sides) {
      const x = w + 0.018,
        z = e * 1.44
      // The six-pixel tyre silhouette is closed underneath and reaches
      // the road even in the last simplification band.
      const sidewall = (a, t) => [s * (x - 0.237 * t), 0.37 - 0.37 * cos(a), z + 0.37 * sin(a)]
      B.patch(6, 1, (t, v) => sidewall(t * tau, v), rubber, 0, true)
      B.patch(
        6,
        1,
        (t, v) =>
          v ? sidewall(t * tau, 0) : [s * x, 0.37 - 0.022 * cos(t * tau), z + 0.022 * sin(t * tau)],
        rubber,
        0,
        true,
      )
    }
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
    B.patch([-1, -0.614, 0, 0.614, 1], [0, 0.62, 1], bank, white, 49)
    const z = e > 0 ? nose : rear
    B.patch([-1, -0.614, 0, 0.614, 1], [0, 1], (q, t) => (t ? bank(q, 1) : deck(z, q)), white, 49)
    B.patch(
      [-1, 0, 1],
      [0, 1],
      (q, t) =>
        t ? [q * (top - (e > 0 ? 0.018 : 0)), height - 0.087 * q * q, e > 0 ? front : back] : deck(z, q),
      0x2c3641,
    )
    for (const s of sides) {
      B.patch(
        2,
        1,
        (u, t) => face(e, s * (0.38 + 0.421 * u), 0.596 + t * 0.195, 0.02),
        e > 0 ? 0xadb7b9 : 0x931814,
        e > 0 ? 54 : 52,
      )
    }
    if (e > 0) B.patch(2, 1, (t, v) => face(1, (t * 2 - 1) * 0.368, 0.129 + 0.42 * v, 0.022), 0x171d22)
  }
}
