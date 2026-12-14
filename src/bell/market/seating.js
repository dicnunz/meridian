import { bell, inGarden } from '../survey.js'
import { hallPt, counters, atCounter } from './address.js'

const pi = Math.PI,
  half = pi * 0.5
export const benches = [
  [-6.021, 0, 35.146, half],
  [-5.712, 0, 18.727, half],
  [-5.654, 0, -12.213, half],
  [-5.683, 0, -29.623, half],
  [5.533, 0, 34.957, -half],
  [5.496, 0, 15.339, -half],
  [5.49, 0, -16.383, -half],
  [5.496, 0, -35.687, -half],
  [-10.832, 0, 35.199, -half],
  [-10.587, 0, 18.311, -half],
  [-10.619, 0, -12.557, -half],
  [-10.606, 0, -29.441, -half],
  [-16.142, 0, 14.824, -half],
  [-16.142, 0, -14.855, -half],
  [-16.142, 0, 33.173, -half],
  [-16.142, 0, -33.221, -half],
  [-25.832, 0, 18.647, half],
  [-25.832, 0, -18.013, half],
  [18.982, bell.gallery, -38.281, half],
  [24.953, bell.gallery, -38.324, -half],
  [17.888, bell.gallery, 39.041, half],
  [24.96, bell.gallery, 39.107, -half],
]
export const tables = [],
  chairs = []
function table(x, h, z, t, layout = 0) {
  const p = [x, h, z, t]
  tables.push(p)
  const offsets = layout === 1 ? [0, pi, half] : layout === 2 ? [0, pi, -half, half] : [0, pi]
  for (let a of offsets) chairs.push(hallPt(p, -0.824 * Math.sin(a), 0, -0.824 * Math.cos(a), a))
}
for (let k of [-1, 1]) {
  for (let z of [-1.881, 1.668]) {
    table(...hallPt(counters.luna, k * 6.826, 0, z, k * 0.443), z < 0 ? 0 : 1)
  }
}
for (let k of [-1, 1]) {
  for (let n of [0, 1, 2]) {
    table(17.622, 6.24, k * (21.798 + n * 5.498), k * (n - 1) * 0.309, n === 1 ? 0 : 1)
    table(24.194, 6.24, k * (21.998 + n * 5.364), k * (n - 1) * 0.267, n === 1 ? 2 : 0)
  }
}
table(21.298, 6.24, -2.788, 0.17, 2)
table(21.298, 6.24, 2.741, -0.24, 2)
const seats = []
function spot(fit, kind, i) {
  const [x, h, z, t] = fit
  const yaw = pi - t
  const data = {
    x,
    y: h,
    z,
    h: h + (kind === 'bench' ? 1.258 : 1.274),
    yaw,
    pitch: kind === 'bench' ? -0.035 : -0.331,
    market: true,
    court: true,
    kind,
    index: i,
  }
  seats.push({ fit, spot: data, c: { x: bell.x, z: bell.z, floor: bell.top } })
}
benches.forEach((fit, i) => {
  spot(hallPt(fit, -0.636, 0, 0.071), 'bench', i)
  spot(hallPt(fit, 0.636, 0, 0.071), 'bench', i)
})
chairs.forEach((fit, i) => spot(fit, 'chair', i))
export const staffSeats = []
// Seats occupied by the regulars are reserved. The other end of
// each of their benches remains available to a visitor.
for (let [i, count] of [
  [3, 1],
  [4, 0],
  [8, 1],
  [14, 1],
  [19, 0],
  [22, 0],
  [27, 1],
  [33, 1],
  [36, 1],
  [39, 1],
  [48, 0],
  [54, 1],
  [63, 0],
  [74, 1],
  [82, 0],
  [88, 0],
]) {
  const s = seats[i]
  if (s) {
    s.reserved = true
    staffSeats.push({ ...s, style: count })
  }
}
export { seats as lounge }
export function guestSeat(p) {
  if (
    !inGarden(p.x, p.z) ||
    p.streetcar ||
    p.tram ||
    p.y > bell.top + 9.01 ||
    (Math.abs(p.y - bell.top - 1.72) > 1.053 && Math.abs(p.y - bell.top - bell.gallery - 1.72) > 1.053)
  )
    return
  let best = 1.639,
    chosen
  for (let o of seats) {
    if (o.reserved) continue
    const dx = p.x - bell.x - o.fit[0],
      dz = p.z - bell.z - o.fit[2]
    if (Math.abs(dx) > 1.648 || Math.abs(dz) > 1.648 || Math.abs(p.y - bell.top - o.fit[1] - 1.72) > 1.06)
      continue
    let d = Math.hypot(dx, dz)
    if (d >= best) continue
    const q = atCounter(p, o.fit)
    if (o.spot.kind === 'bench') {
      if (q.z < 0.034 || Math.abs(q.x) > 1.179) continue
    } else if (q.z > 0.577 || Math.abs(q.x) > 1.17) continue
    best = d
    chosen = o
  }
  return chosen || null
}
