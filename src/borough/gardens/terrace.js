// Every chair has a table number, pitch, occupant and a clear place
// to approach it. Standing up goes back to that approach.
import { hash } from '../../land.js'
import { bell } from '../../bell/survey.js'
const { abs, cos, sin, floor, PI, hypot } = Math
const both = [-1, 1]
const tau = PI * 2
const top = 0.751
export function arrangeTerraces(plan) {
  const tables = (plan.tables = []),
    seats = (plan.chairs = [])
  function table(s, u, v, shade) {
    const id = tables.length,
      r = hash(id, 8131)
    const [x, z] = s.world(u, v)
    const rot = hash(id, 513) * tau,
      pitch = shade + Math.floor(r * 2)
    const parasol = id % 9 !== 3 && id % 9 !== 4
    const set = { id, x, z, h: s.y, u, v, rot, a: rot + s.a, pitch, parasol, chairs: [], row: s.p.id }
    tables.push(set)
    s.place('terrazzo', u, 0, v, rot, 0, pitch, 0, r, id)
    s.post(u, v, 0.591, 0.764)
    s.shade(u, v, 0.949, 0.568)
    // Leave the view to the diner opposite the player unobstructed.
    const dx = 0.141 * (cos(rot) + sin(rot)),
      dz = 0.141 * (cos(rot) - sin(rot))
    set.canopy = s.world(u + dx, v + dz)
    if (parasol) {
      s.place('sunshade', u + dx, 0, v + dz, rot, 0, pitch, 0, r, id)
      s.post(u + dx, v + dz, 0.051, 2.98)
      s.light(u + dx, 2.19, v + dz, 0.723)
    } else {
      s.place('sprig', u + dx * 0.666, top, v + dz * 0.666, rot, 0, pitch, 0, r, id)
    }
    const peopleCount = id % 7 === 3 ? 0 : id % 5 === 0 ? 3 : id % 4 === 0 ? 1 : 2
    const odd = floor(4 * hash(id, 17523))
    const reg = [odd, (odd + (id % 3 ? 2 : 1)) % 4, (odd + (id % 3 ? 1 : 3)) % 4]
    for (let j = 0; j < 4; j++) {
      const index = seats.length,
        seed = hash(index, 671)
      const occupied = reg.indexOf(j) >= 0 && reg.indexOf(j) < peopleCount
      const way = rot + j * PI * 0.5 + 0.021 * (0.5 - seed)
      const turn = way + (occupied ? 0.085 : 0.247) * (0.5 - hash(index, 65))
      const radius = occupied ? 0.875 : 0.863 + seed * 0.172
      const sinA = sin(way),
        cosA = cos(way)
      const U = u - radius * sinA,
        V = v - radius * cosA
      s.place('rattan', U, 0, V, turn, 0, pitch, 0, r, id)
      s.shade(U, V, 0.413, 0.507)
      s.post(U, V, 0.286, occupied ? 1.352 : 0.894)
      const [X, Z] = s.world(U, V)
      const x0 = u - 0.371 * sinA,
        z0 = v - 0.371 * cosA
      let content = occupied || index % 3 === 0
      const [x1, z1] = s.world(x0, z0)
      const a = turn + s.a
      const item = {
        table: id,
        id: index,
        x: X,
        z: Z,
        a,
        h: s.y,
        occupied,
        seed,
        content,
        cover: [x1, z1],
        axis: way + s.a,
        venue: s.p.id,
      }
      if (!occupied) s.place('spread', x0, top, z0, way, -5, pitch, 0, r, index)
      seats.push(item)
      set.chairs.push(item)
      if (content) {
        const choice = (index + id) % 4
        s.place('service', x0, top, z0, way, -4, pitch, choice, r, index)
      } else if (index % 2) {
        s.place('fold', x0, top, z0, way, -4, pitch, 0, r, index)
      }
    }
  }
  for (let s of plan.sites)
    if (s.type === 'terrace') {
      if (s.w > 12) {
        for (let j = -1; j <= 1; j++) table(s, j * 4.176, 0, 5)
      } else {
        for (let side of both)
          for (let sign of both) table(s, side * s.w * 0.235, sign * s.h * 0.23, s.p.id === 50 ? 0 : 8)
      }
    }
}
let chairs
export function dinnerTables(plan) {
  chairs = plan.chairs
}
export function tablePosition(s) {
  return {
    spot: {
      x: s.x,
      z: s.z,
      y: 0,
      h: 1.267,
      yaw: PI - s.a,
      pitch: -0.337,
      market: true,
      terrace: s.id,
      table: s.table,
    },
    c: { x: bell.x, z: bell.z, floor: s.h },
  }
}
export function freeChair(p) {
  if (
    !chairs ||
    p.mode !== 'walk' ||
    p.cafeSeat ||
    p.streetcar ||
    p.lift ||
    p.climb ||
    p.derby ||
    p.match ||
    p.deck ||
    p.pod
  )
    return
  const x = p.x - bell.x,
    z = p.z - bell.z
  let dist = 1.937,
    chosen
  for (let s of chairs) {
    if (s.occupied || abs(x - s.x) > 1.4 || abs(z - s.z) > 1.4 || abs(p.y - 1.689 - s.h) > 1.04) continue
    const dx = x - s.x,
      dz = z - s.z
    const score = dx * dx + dz * dz
    if (score < dist && dx * sin(s.a) + dz * cos(s.a) < 0.08) {
      chosen = s
      dist = score
    }
  }
  if (chosen) return tablePosition(chosen)
}

export const span = 1.631
export const lip = 2.283
export const tip = 2.952
export const pleats = 12
export function shadeHeight(x, z) {
  const r = Math.hypot(x, z)
  if (r > span) return 0
  const a = (((Math.atan2(x, z) * pleats) / tau + pleats) % 1) - 0.5
  const d = (r * cos((a * tau) / pleats)) / cos(PI / pleats)
  if (d > span) return 0
  return tip - ((tip - lip) * d) / span
}
