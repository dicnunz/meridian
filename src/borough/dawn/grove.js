import { bell } from '../../bell/survey.js'
const { PI, abs, sin, cos, hypot, min, max } = Math

// All measurements on the planted deck in metres. Planters are large
// enough to shade the paths but set back from the open sightlines.
export const orchard = [
  [181.529, -32.916, 1.137, 8, 4.96, 5.29],
  [182.176, -39.649, 1.315, 5, 5.29, 6.17],
  [182.369, -50.545, 1.495, 0, 6.474, 6.243],
  [180.921, -54.156, 0.916, 9, 3.971, 3.877],
  [188.937, -39.446, 1.047, 1, 4.946, 4.841],
  [195.763, -38.619, 1.253, 4, 5.052, 5.084],
  [208.607, -34.73, 1.455, 0, 6.711, 5.579],
  [205.221, -32.516, 0.756, 7, 2.293, 3.325],
  [210.552, -52.45, 1.17, 1, 5.237, 6.314],
  [207.313, -54.442, 0.967, 5, 4.733, 5.66],
  [187.602, -49.542, 0.938, 7, 2.315, 3.115],
]
// Two rows of vine posts. The north beams throw a stripe of shade
// over a pair of back-to-back benches.
export const arcade = { x: 196.827, z: -53.627, length: 14.246, width: 4.187, height: 3.27 }
export const pool = { x: 192.378, z: -32.559, straight: 8.147, r: 1.314, level: 0.496 }
export const windmill = [209.338, -55.101]
export const valve = [187.02, -32.559]
export const arches = [
  [181.262, -35.991, -PI / 2],
  [185.018, -35.991, -PI / 2],
]
export const seats = [
  [183.681, -44.947, -PI / 2, 1],
  [183.912, -47.912, -1.023, 0],
  [191.889, -54.438, PI, 2],
  [191.889, -53.607, 0, 1],
  [196.886, -54.438, PI, 0],
  [196.886, -53.607, 0, 2],
  [201.607, -53.607, 0, 3],
  [201.607, -54.438, PI, 1],
  [209.452, -47.286, PI / 2, 0],
  [209.452, -44.653, PI / 2, 2],
  [205.106, -36.011, 0, 1],
  [191.872, -38.446, 0, 3],
]
export const lampPosts = [
  [180.193, -38.426, 0],
  [181.596, -47.898, 0],
  [183.88, -54.053, PI],
  [196.277, -48.802, PI / 2],
  [208.44, -50.015, PI / 2],
  [209.857, -38.417, 0],
  [200.106, -36.425, 0],
  [184.667, -32.267, 0],
]
export const potted = [
  [183.177, -37.929],
  [185.986, -41.878],
  [185.229, -48.958],
  [184.652, -53.773],
  [189.704, -55.7205],
  [199.20133333, -55.7205],
  [203.95, -55.7205],
  [203.95, -51.5335],
  [194.45266666, -51.5335],
  [189.704, -51.5335],
  [209.241, -48.998],
  [209.317, -42.733],
  [205.081, -39.214],
  [198.593, -33.478],
  [193.647, -38.408],
  [190.117, -38.413],
]
export function plantPlan(d) {
  const a = d.avoid
  const post = (x, z, r, h = 3) => a.circle([x, z], d.top, r, h)
  const rect = (x, z, w, h, v, angle = 0) => a.block([x, z], d.top, w, h, v, angle)
  for (let [x, z, r] of orchard) post(x, z, r)
  for (let [x, z] of lampPosts) post(x, z, 0.171, 3.34)
  for (let [x, z] of potted) post(x, z, 0.397, 1.448)
  post(...windmill, 0.196, 4.175)
  for (let [x, z, k] of arches)
    for (let t of [-1, 1]) post(x + cos(k) * 1.63 * t, z - sin(k) * 1.63 * t, 0.149)
  const { width, length } = arcade
  for (let i = 0; i < 4; i++)
    for (let j of [-1, 1]) {
      const x = arcade.x + (i / 3 - 0.5) * length
      const z = arcade.z + width * 0.5 * j
      if (!potted.some(([u, v]) => hypot(u - x, v - z) < 0.05)) post(x, z, 0.139)
    }
  const { x, z, r, straight } = pool
  for (let t of [-1, 1]) post(x + t * straight * 0.5, z, r, 0.611)
  rect(x, z, straight, 0.591, r * 2)
  post(...valve, 0.306, 1.044)
  for (let b of seats) {
    const [x, z, k] = b
    rect(x, z, 2.47, 1.079, 0.765, k)
  }
  post(...d.mast, 5.173, 1.346)
}
// Use one half of a bench at a time. Occupancy bits follow the finish
// of the bench when a visitor is placed. All sofas allow a rest.
export const occupied = (i, j) => (seats[i][3] === 1 && j === 0) || (seats[i][3] === 2 && j === 1)
export function cushion(i, j) {
  const [x, z, a] = seats[i]
  const u = j === 0 ? -0.556 : 0.556,
    v = 0.133
  return { x: x + cos(a) * u + sin(a) * v, z: z + cos(a) * v - sin(a) * u, a, yaw: PI - a }
}
export function gardenSeat(p) {
  if (!p.deck?.observatory || p.mode !== 'walk' || p.lift || p.scope || p.tasting) return null
  let nearest = 1.821,
    spot = null
  const x = p.x - bell.x,
    z = p.z - bell.z
  for (let i = 0; i < seats.length; i++) {
    const [u, v, a] = seats[i]
    const dz = (x - u) * sin(a) + (z - v) * cos(a)
    if (dz < 0.09) continue
    for (let j = 0; j < 2; j++) {
      if (occupied(i, j)) continue
      const q = cushion(i, j)
      const d = hypot(q.x - x, q.z - z)
      if (d >= nearest) continue
      nearest = d
      spot = {
        x: q.x,
        z: q.z,
        yaw: q.yaw,
        pitch: -0.074,
        h: 1.25,
        trail: true,
        garden: true,
        index: i,
        side: j,
      }
    }
  }
  return spot ? { spot, c: { x: bell.x, z: bell.z, floor: p.deck.top } } : null
}
