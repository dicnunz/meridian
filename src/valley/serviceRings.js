import {
  steel,
  white,
  silver,
  coal,
  amber,
  vermilion,
  blue,
  orange,
  iron,
  enamel,
  paint,
  signal,
  digit,
  slotted,
  side,
  asLeg,
} from '../civil/pile.js'

// Pair the collars above the rollers with the appropriate positions on
// the tapered leg. Every anchor moves with the upper deck as the span
// contracts on high ground. The lower trims stay on grade.
export function inspection(B) {
  for (const k of side) {
    risers(B, k)
    for (const i of [1, 4, 7, 9]) {
      const t = i / 10
      const [h, z] = asLeg(t, k)
      B.pin(1 - t)
      for (const s of side) isolator(B, h, k, s)
      const x = 35.37,
        d = 36.96,
        e = 10.17,
        y = h + 5.574
      const plan = [
        [-x + e, d],
        [x - e, d],
        [x, d - e],
        [x, -d + e],
        [x - e, -d],
        [-x + e, -d],
        [-x, -d + e],
        [-x, d - e],
      ]
      for (let j = 0; j < 8; j++) {
        const a = plan[j],
          b = plan[(j + 1) % 8]
        const at = (u, v) => [a[0] + (b[0] - a[0]) * u, y + v, z + a[1] + (b[1] - a[1]) * u]
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.82)
        // Load bearing angles and a light-coloured top rail help the eye
        // read scale from the other side of the water.
        B.beam(at(0, 0.092), at(1, 0.092), 0.158, blue, iron)
        B.beam(at(0, 0.63), at(1, 0.63), 0.073, silver, paint)
        B.beam(at(0, 1.167), at(1, 1.167), 0.106, white, paint)
        for (let r = 0; r < n; r++) {
          B.beam(at(r / n, 0), at(r / n, 1.17), r ? 0.087 : 0.16, r ? steel : orange, r ? iron : enamel)
        }
        if (j % 2 === 0) {
          const [x0, h0, z0] = at(0, 1.191)
          const stand = (up, width) => [x0, h0 + up, z0, width, width, width * 0.281]
          B.box(x0, h0 - 0.023, z0, 0.328, 0.157, 0.328, coal, iron)
          B.collar(stand(0.046, 0.296), stand(0.115, 0.343), silver, paint, false)
          B.collar(stand(0.112, 0.321), stand(0.315, 0.289), amber, signal, false)
          B.collar(stand(0.309, 0.349), stand(0.371, 0.237), steel, iron)
        }
      }
    }
  }
}

// Cable ducts at the four jambs of each leg. Both ends terminate inside
// the octagonal shoes, clear of the train and the moving cabin.
function risers(B, k) {
  for (const sideZ of side) {
    for (const s of side) {
      const x = 13.28 * s
      const at = (u, dx, dr) => [
        x + dx,
        83 + 890 * u,
        k * (129.5 - 88.92 * u) + sideZ * (30.5 - 6 * u + dr),
      ]
      B.between(88, 969, 1, 0)
      const lo = 0.042,
        hi = 0.951
      const profile = [
        [-0.734, -0.143, coal],
        [-0.721, 0.391, steel],
        [-0.599, 0.53, silver],
        [-0.488, 0.533, blue],
        [-0.419, 0.212, blue],
        [0.42, 0.212, coal],
        [0.486, 0.504, silver],
        [0.591, 0.504, steel],
        [0.719, 0.42, coal],
        [0.739, -0.117],
      ]
      for (let i = 1; i < profile.length; i++) {
        const [a, b, c] = profile[i - 1],
          [d, e] = profile[i]
        B.quad(
          at(lo, a, b),
          at(lo, d, e),
          at(hi, d, e),
          at(hi, a, b),
          c,
          iron,
          Math.hypot(a - d, b - e),
          890 * (hi - lo),
        )
      }
      for (let a of [-1, 1]) {
        B.beam(
          at(lo, a * 0.192, 0.404),
          at(hi, a * 0.192, 0.404),
          0.255,
          a === s ? orange : white,
          a === s ? enamel : paint,
        )
      }
      for (let j = 2; j <= 27; j++) {
        const u = (j + 0.377) / 29
        const [x, h, z] = at(u, 0, 0.357)
        B.pin(1 - (h - 88) / 881)
        B.box(x, h, z, 1.926, 0.394, 0.852, steel, iron)
        if (j % 4 === 2) {
          B.box(x, h - 0.653, z, 1.599, 0.896, 0.724, blue, iron)
          B.box(x, h - 0.615, z + sideZ * 0.379, 1.386, 0.492, 0.17, vermilion, enamel)
        }
      }
    }
  }
}

// The upper side of a maintenance landing carries a local isolator and
// its post number, readable from the base of the outer light column.
function isolator(B, h, k, s) {
  const y = h + 5.6045
  const z = k * (160 - (94.92 * (y - 83)) / 890 + 1.655)
  const plate = (x, v, u, d, b, w, c, m = iron) => B.box(x * s, y + v, z + s * u, d, b, w, c, m)
  plate(4.749, 1.319, 0, 0.471, 2.37, 1.643, steel)
  plate(4.81, 2.547, 0, 0.696, 0.134, 1.88, silver)
  plate(4.997, 1.32, 0, 0.138, 2.223, 1.551, white, paint)
  plate(5.061, 2.02, 0.112, 0.11, 0.656, 1.173, blue)
  B.panel(0, s, 5.137 * s, y + 2.027, z + s * 0.112, 1.112, 0.556, digit)
  plate(5.08, 1.353, 0.11, 0.094, 0.369, 1.149, blue, slotted)
  plate(5.132, 1.347, -0.249, 0.051, 0.077, 0.282, amber, signal)
  plate(5.132, 1.347, 0.17, 0.05, 0.213, 0.445, steel)
  plate(5.174, 1.352, 0.178, 0.112, 0.054, 0.379, coal)
  plate(5.071, 0.592, 0.49, 0.11, 0.377, 0.33, orange, enamel)
  plate(5.156, 0.58, 0.49, 0.097, 0.251, 0.209, vermilion)
  for (const a of [-1, 1]) {
    plate(4.732, 1.264, a * 1.032, 0.209, 2.701, 0.191, silver)
    for (const v of [0.31, 1.024, 2.322]) plate(4.743, v, a * 1.032, 0.472, 0.081, 0.357, steel)
  }
}
