// A two-headed arrow on the far side of a T. Local +X points up
// the terminating road, towards the driver. The panel has a continuous
// face. Even the black border and the arrow share the gold sheet's
// edges, so neither can turn into a flickering decal down the road.
export const centre = 1.947
const w = 0.846,
  h = 0.418,
  l = 0.082,
  front = 0.104,
  back = 0.087
const { max, abs, cos, sin, PI } = Math
const dark = 0x211d19,
  wash = 0xa5aaa8,
  zinc = 0x777f7c,
  steel = 0x4e5152
const corners = [[1, 0]]
for (let i = 1; i <= 4; i++) corners.push([cos((PI * i) / 8), sin((PI * i) / 8)])
corners[4][0] = 0
function corner(trim) {
  const a = w - l,
    b = h - l
  return [
    [w - trim, 0],
    ...corners.map(([x, y]) => [a + x * (l - trim), b + y * (l - trim)]),
    [0, h - trim],
  ]
}
const rims = [0, 0.018, 0.044].map(corner)
export function panelContact(o, x, y, z, r) {
  if (y < o.a.y + centre - h - 0.04 || y > o.a.y + centre + h + 1.17) return false
  const f = o.a.dx,
    g = o.a.dz
  const dx = x - o.a.x,
    dz = z - o.a.z
  const a = max(0, abs(dx * f + dz * g - 0.065) - 0.059)
  const b = max(0, abs(dx * g - dz * f) - w)
  return a * a + b * b < r * r
}
export function backboard(B, o) {
  const { a, seed } = o
  B.origin(a.x, a.y, a.z, Math.atan2(-a.dz, a.dx))
  // Ground socket, articulated flange and a perforated rolled channel.
  B.box(-0.006, 0.078, 0, 0.105, 0.398, 0.133, 0x716857, 902)
  B.box(-0.006, 0.264, 0, 0.123, 0.041, 0.153, zinc, 902)
  B.box(-0.008, centre * 0.5 + 0.191, 0, 0.046, centre + 0.111, 0.098, wash, 902)
  for (const s of [-1, 1]) {
    B.box(-0.036, centre * 0.5 + 0.191, s * 0.053, 0.065, centre + 0.106, 0.014, zinc, 902)
    B.box(-0.067, centre * 0.5 + 0.191, s * 0.048, 0.008, centre + 0.108, 0.024, steel, 902)
  }
  for (let k = 0; k < 14; k++) {
    B.box(0.017, 0.351 + k * 0.087, 0, 0.006, 0.021, 0.016, steel)
  }
  for (const s of [-1, 1]) {
    const y = centre + 0.198 * s
    B.box(0.026, y, 0, 0.022, 0.083, 0.206, steel, 902)
    B.box(0.063, y, 0, 0.047, 0.084, 1.451, zinc, 902)
    for (const j of [-1, 1]) {
      B.box(0.047, y + j * 0.037, 0, 0.018, 0.016, 1.471, wash, 902)
      B.box(0.018, y + j * 0.022, 0, 0.073, 0.009, 0.104, zinc, 902)
      const i = j * 0.516
      B.box(0.032, y, i, 0.025, 0.034, 0.039, steel, 902)
      B.box(0.021, y, i, 0.026, 0.018, 0.017, wash, 902)
      B.box(0.107, y, i, 0.011, 0.031, 0.031, 0x6d6150, 902)
      B.box(0.116, y, i, 0.012, 0.019, 0.018, wash, 902)
    }
  }
  const gold = [0xf2ac25, 0xffbc26, 0xefab32, 0xf8b526][seed & 3]
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const p = ([u, v], x = front) => [x, centre + t * v, -s * u]
      const face = (a, b, c, d, col, m = 0) => {
        if (s === t) B.quad(a, b, c, d, col, m)
        else B.quad(a, d, c, b, col, m)
      }
      const face2D = (a, b, c, d, col = gold) => face(p(a), p(b), p(c), p(d), col, col === dark ? 0 : 903)
      const inner = rims[2],
        outer = rims[0]
      for (let i = 1; i < outer.length; i++) {
        const u = outer[i - 1],
          v = outer[i]
        face(p(u), p(u, back), p(v, back), p(v), wash, 902)
        face(p([0, 0], back), p(v, back), p(u, back), p([0, 0], back), zinc, 902)
        for (let j = 0; j < 2; j++) {
          const a = rims[j],
            b = rims[j + 1]
          face2D(a[i - 1], a[i], b[i], b[i - 1], j ? dark : gold)
        }
      }
      // Crown of the half-arrow, with one recessed shoulder at the shaft.
      const q = 0.081,
        r = 0.284,
        tip = 0.702,
        neck = 0.475,
        blade = 0.376
      const end = w - 0.044,
        high = h - l
      face2D([0, 0], [neck, 0], [neck, q], [0, q], dark)
      face2D([neck, q], [neck, 0], [tip, 0], [blade, r], dark)
      face2D([0, q], [neck, q], [blade, r], [0, r])
      face2D([tip, 0], [end, 0], [end, r], [blade, r])
      face2D([0, r], [end, r], [end, high], [0, high])
      face2D([0, high], [w - l, high], [w - l, h - 0.044], [0, h - 0.044])
      for (let j = 2; j <= 5; j++) face2D([w - l, high], inner[j - 1], inner[j], [w - l, high])
    }
}
