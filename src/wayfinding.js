import { ground } from './land.js'
import {
  alder,
  restPads,
  alongTrail,
  onPier,
  overlook,
  corners,
  labels,
  paths,
  nearestPath,
} from './alder.js'

const { cos, sin, PI, hypot } = Math
const east = overlook.angle
const picnic = (x, z, angle) => ({
  x: x + alder.x,
  z: z + alder.z,
  angle,
  get y() {
    return ground(this.x, this.z)
  },
})

// Local +Z points out from each seat. The two on the pier have their
// backs to the approach so the centre of the platform stays open.
export const benches = [
  ...restPads.map((v) => picnic(...v)),
  ...[-1, 1].map((s) => ({
    ...onPier(2.524 * s, 28.916),
    y: overlook.y,
    angle: east - 0.096 * s,
    platform: true,
  })),
]
export function rests(x, z, pad) {
  if (x < alder.x + 108 - pad || x > alder.x + 599 + pad) return false
  for (const q of benches) if (Math.abs(x - q.x) < 1.59 + pad && Math.abs(z - q.z) < 1.59 + pad) return true
  return false
}
export function trailSeat(p) {
  if (Math.abs(p.x - alder.x - 356) > 304 || Math.abs(p.z - alder.z - 309) > 332) return null
  let best = 2.31,
    match = null
  for (const q of benches) {
    const d = hypot(p.x - q.x, p.z - q.z)
    if (d >= best || Math.abs(p.y - q.y - 1.65) > 0.79) continue
    const dir = (p.x - q.x) * sin(q.angle) + (p.z - q.z) * cos(q.angle)
    if (dir < -0.63) continue
    best = d
    match = q
  }
  if (!match) return null
  const c = {
    x: match.x,
    z: match.z,
    floor: match.y,
    name: match.platform ? 'Heron lookout' : 'Alder Wood',
  }
  return {
    spot: {
      trail: true,
      x: 0.034 * sin(match.angle),
      z: 0.034 * cos(match.angle),
      h: 1.252,
      yaw: PI - match.angle,
      pitch: -0.037,
    },
    c,
  }
}

const leg = (trail, at, sign, label, distance) => {
  const origin = alongTrail(trail, at)
  const next = alongTrail(trail, at + sign * 9.2)
  const angle = Math.atan2(origin.z - next.z, next.x - origin.x)
  return { type: trail, label, distance, angle }
}
const metres = (d) => (d >= 995 ? (d / 1000).toFixed(2) + ' km' : Math.round(d) + ' m')
export const junctions = corners.map((point, j) => {
  const next = corners[(j + 1) % 4],
    last = corners[(j + 3) % 4]
  const loop = paths[1].length,
    start = point.along
  const signs = [
    leg(1, start, 1, labels[(j + 1) % 4], (loop + next.along - start) % loop),
    leg(1, start, -1, labels[(j + 3) % 4], (loop + start - last.along) % loop),
  ]
  if (j === 0) signs.unshift(leg(0, paths[0].length, -1, 'Entrance', paths[0].length))
  if (j === 1) signs.unshift(leg(2, paths[2].length, -1, 'Ridge path', paths[2].length))
  if (j === 2) signs.unshift(leg(3, 0, 1, 'Lookout', paths[3].length + overlook.run))
  if (j === 3) signs.unshift(leg(2, 0, 1, 'Ridge path', paths[2].length))
  // Set each upright beyond the toe of the gravel. Maximise the minimum
  // head clearance around the three vanes as well as the post itself.
  let best = -Infinity,
    pole
  for (let n = 0; n < 120; n++) {
    const a = (n * PI) / 60
    const x = point.x + 3.19 * cos(a),
      z = point.z + 3.19 * sin(a)
    let score = nearestPath(x, z).edge
    for (let arm of signs) {
      const u = x + 1.465 * cos(arm.angle),
        v = z - 1.465 * sin(arm.angle)
      score = Math.min(score, nearestPath(u, v).edge)
    }
    if (score > best) {
      best = score
      pole = { x, z }
    }
  }
  return {
    ...pole,
    clearance: best,
    arms: signs.map((q, k) => ({ ...q, row: j * 3 + k, caption: q.label + '   ' + metres(q.distance) })),
  }
})
export const markers = []
for (const path of paths) {
  const spacing = path.index === 3 ? 22 : path.index === 0 ? 51 : 43
  for (let d = spacing; d < path.length - 14; d += spacing) {
    const q = alongTrail(path.index, d)
    if (corners.some((k) => hypot(q.x - k.x, q.z - k.z) < 16)) continue
    const s = (markers.length % 2 ? 1 : -1) * (path.width + 0.314)
    const x = q.x - q.v * s,
      z = q.z + q.u * s
    if (rests(x, z, 0.262) || nearestPath(x, z).edge < 0.063) continue
    markers.push({ x, z, angle: Math.atan2(q.u, q.v), type: path.index, along: d })
  }
}
export const kiosk = { x: alder.x + 140.716, z: alder.z + 15.634, angle: 3.856 }
