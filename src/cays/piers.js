// Survey in port coordinates. The local X axis is always inland.
// The longitudinal axis points west on the Island Line and south
// on the Blue. All eleven quays face the same side of their ferry.
const { abs, min, max, PI } = Math
export const tideDeck = 1.476
export const quayEdge = 3.225
export const swing = 1.638
export const pierEnd = 14.387
export const foot = 10.621
export const pierWidth = 8.277
export const guard = 0.107
export const runway = 1.395
export const platform = (u) =>
  tideDeck + (quayEdge - tideDeck) * max(0, min(1, (foot + u) / (foot - runway)))
function route(id, name, paint, list) {
  const a = id ? 0 : -PI / 2,
    c = id ? 1 : 0,
    s = id ? 0 : -1
  const stops = list.map(([island, title, k], index) => {
    const edge = id === 0 ? -85 : island === 2 ? -47 : -42
    return { id, index, island, title, k, edge, x: id ? edge : k, z: id ? k : edge, c, s, a, paint, name }
  })
  return { id, name, paint, a, c, s, stops, axis: id ? -82.5 : -124.5 }
}
export const islandLine = route(0, 'Island Line', 0xb73526, [
  [15, 'Watch', -341.013],
  [17, 'Citrine', -16.442],
  [18, 'Cathedral', 263.638],
  [19, 'Drystack', 448.12],
])
export const blueLine = route(1, 'Blue Line', 0x176ca5, [
  [2, 'Long Wharf', -542.361],
  [7, 'Albion', -434.262],
  [12, 'Saint Elmo', -212.682],
  [17, 'Citrine', 18.743],
  [22, 'Goldfish', 208.26],
  [27, 'Citron', 413.694],
  [32, 'Waxwork', 601.42],
])
export const lines = [islandLine, blueLine]
export const stops = lines.flatMap((x) => x.stops)
export const across = (q, u = 0, v = 0) => ({ x: q.x + q.c * u + q.s * v, z: q.z - q.s * u + q.c * v })
export function wharf(x, z, margin = 0.026) {
  if (abs(z + 90) > 12 + margin && abs(x + 53) > 11 + margin) return
  for (let q of stops) {
    const u = q.id ? x - q.x : z - q.z,
      v = q.id ? z - q.z : q.x - x
    if (u > margin || u < -pierEnd - margin || abs(v) > pierWidth + margin) continue
    if (u <= -foot + margin || abs(v) < swing + margin) return { q, u, v }
  }
}
export function fence(x, z, y, r) {
  if (y > 8.117 || y < 0.57) return false
  const p = wharf(x, z, r + 0.21)
  if (!p) return false
  const { u } = p,
    v = abs(p.v)
  if (u < -foot - 0.077) {
    // Gates span the landing even while the ferry is away.
    if (u <= -pierEnd + guard + r || v >= pierWidth - guard - r) return true
    if (v > swing - r - 0.1 && u >= -foot - guard - r) return true
    // Seats and the coloured kiosks are tucked under the canopy.
    if (v >= 2.38 - r && v < 6.914 + r && u >= -foot - 1.142 - r) return true
    if (v >= 6.847 - r && v <= 7.29 + r && u >= -foot - 1.25 - r) return true
    if (v >= 1.707 - r && v <= 2.172 + r && u >= -foot - 0.897 - r) return true
  } else if (v >= swing - guard - r && u <= 0.12 + r) return true
  return false
}
export function platformAt(x, z) {
  const p = wharf(x, z)
  if (p) return platform(p.u)
}
export function stepsNear(x, z) {
  if (abs(z + 85) > 16.41 && abs(x + 51) > 16.41) return
  const p = wharf(x, z, 0.121)
  if (p) return p.q
  for (let q of stops) {
    const u = q.id ? x - q.x : z - q.z,
      v = q.id ? z - q.z : q.x - x
    if (u >= -0.18 && u < 2.266 && abs(v) < 1.74) return q
  }
}

export function canopy(x, z, y) {
  const p = wharf(x, z, 0.08)
  if (!p || p.u > -foot + 0.11 || y > 5.113) return
  return p
}
