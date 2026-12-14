import { orders } from '../orders.js'
import { sidewalks } from '../pavement.js'
import { local } from '../surveyor.js'
import { clamp } from '../axis.js'
import { streetEntry } from './decorate.js'
import { grade } from '../grade.js'
import { hash } from '../../land.js'
const { abs, sin, cos, floor, ceil, min, max, PI } = Math
const paving = (x, z) => grade(x, z) + 0.235
// These dimensions control both the geometry and the walk-through in
// the solid wall. The opening is wholly below the original fanlight.
export function entranceDimensions(b) {
  const q = b.facade
  const u = streetEntry(b)
  const [x, z] = local(q, u)
  const [, r, l, h, a] = orders[q.door]
  const bay = (2 * r * q.shopWidth) / 3.2
  const head = (b.lobby * (h - a)) / 3.2
  const market = q.market
  const freight = q.door === 41
  const type = market
    ? 'shop'
    : freight
      ? 'freight'
      : bay < 1.32 || q.door === 38 || q.door === 39
        ? 'single'
        : 'lobby'
  const width = market ? clamp(bay - 0.13, 1.215, 2.652) : bay - (freight ? 0.089 : 0.041)
  const height = market ? clamp((b.lobby * (h - a - 0.396)) / 3.2, 2.216, 2.773) : min(2.78, head - 0.182)
  return {
    id: b.id,
    wall: q,
    lot: b.lot,
    x,
    z,
    u,
    y: b.base + 0.018,
    yaw: q.yaw,
    c: cos(q.yaw),
    s: sin(q.yaw),
    width,
    height,
    bay,
    head,
    type,
    private: !market,
  }
}
export const position = (e, u, d) => [e.x + u * e.c + d * e.s, e.z - u * e.s + d * e.c]
// q.mid is the centre of the whole facade, e.x/z is the centre of
// the opening. Positive u along the street, positive d coming out.
function flight(e, aw, stairWidth, turn, depth, maxLength, surface, drawn) {
  const outer = turn ? aw * 0.5 : depth
  const tread = turn ? 0.298 : depth > 0.71 ? 0.291 : 0.271
  let count = 1,
    rise = 0,
    going = 0
  function at(x, z) {
    return turn
      ? position(e, (aw * 0.5 + z) * turn, depth - 0.5 * stairWidth - turn * x)
      : position(e, x, depth + z)
  }
  if (drawn) {
    count = drawn[4]
    rise = drawn[5]
    going = drawn[6]
  } else
    for (let i = 0; i < 14; i++) {
      going = count > 1 ? min(tread, (maxLength - outer) / (count - 1)) : tread
      if (going < 0.196) return null
      const foot = at(0, (count - 1) * going)
      const span = e.y - surface(...foot)
      rise = max(0.019, span / count)
      const required = max(1, ceil(span / 0.18))
      if (required <= count) break
      count = required
    }
  if (rise > 0.203) return null
  const angle = e.yaw + turn * PI * 0.5
  const pads = []
  let rail = count >= 3
  function slab(p, y, w, len, yaw) {
    let diff = 0
    if (drawn) diff = drawn[7 + pads.length]
    else
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          let x = i * w * 0.5,
            z = j * len * 0.5
          diff = max(
            diff,
            y - surface(p[0] + x * cos(yaw) + z * sin(yaw), p[1] - x * sin(yaw) + z * cos(yaw)),
          )
        }
    // A deep return down to the paving hides the open side on a hill.
    pads.push({ p, y, w, len, yaw, depth: max(0.161, diff + 0.134), c: cos(yaw), s: sin(yaw) })
  }
  slab(position(e, 0, depth * 0.5), e.y, aw, depth, e.yaw)
  for (let j = 1; j < count; j++) {
    let p = at(0, going * (j - 0.5))
    slab(p, e.y - rise * j, stairWidth, going, angle)
  }
  const length = (count - 1) * going
  return {
    pads,
    angle,
    turn,
    tread: going,
    length,
    width: stairWidth,
    aw,
    count,
    rise,
    depth,
    rail,
    at,
    touchdown: at(0, length + 0.563),
  }
}
export function stoop(e, b, surface = paving, walk = sidewalks()) {
  const q = b.facade
  const aw = min(q.shopWidth - 0.211, max(1.366, e.bay + 0.257), e.type === 'freight' ? 5.34 : 3.216)
  const span = e.y - surface(e.x, e.z)
  const road = span > 0.471 ? walk.nearest([e.x, e.z]) : null
  const maxDepth = min(4.017, road ? max(0.549, road.d - 0.553) : 4.017)
  const depth = min(maxDepth, span < 0.163 ? 0.403 : e.private ? 0.836 : 0.718)
  let path = flight(e, aw, aw, 0, depth, maxDepth, surface)
  if (!path) {
    let wide = min(maxDepth - 0.061, 1.396)
    const room = q.w * 0.5 - 0.286
    if (wide > 1.034) {
      // The public walk has priority over the stairs. Return the run
      // along a wall when a straight flight would reach into the path.
      for (let sign of [e.u > 0 ? -1 : 1, e.u > 0 ? 1 : -1]) {
        let limit = room - sign * e.u
        path = flight(e, aw, wide, sign, wide + 0.051, limit, surface)
        if (path) break
      }
    }
  }
  return path
}
// The doorway index supplies the slab surface and a short candidate
// list for occupancy, footsteps and the interactive door.
export function doorIndex() {
  const grid = new Map()
  const at = (x, z) => floor(x / 12) + 4096 * floor(z / 12)
  function register(e) {
    const key = at(e.x, e.z)
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        let k = key + 4096 * j + i
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(e)
      }
  }
  const none = []
  function near(x, z) {
    return grid.get(at(x, z)) || none
  }
  function surface(x, z, h = -1e6) {
    const list = near(x, z)
    for (let e of list) {
      const a = e.stair
      if (!a || e.y <= h) continue
      let dx = x - e.x,
        dz = z - e.z
      if (dx * dx + dz * dz > 48) continue
      let u = dx * e.c - dz * e.s,
        v = dx * e.s + dz * e.c
      if (abs(u) <= a.aw * 0.5 && v >= -0.146 && v <= a.depth) h = e.y
      else if (a.count > 1) {
        const along = a.turn ? a.turn * u - a.aw * 0.5 : v - a.depth
        const side = a.turn ? v - (a.depth - a.width * 0.5) : u
        if (along >= -0.00001 && along <= a.length && abs(side) <= a.width * 0.5) {
          h = max(h, e.y - a.rise * min(a.count - 1, floor(along / a.tread) + 1))
        }
      }
    }
    return h
  }
  return { grid, near, surface, register }
}
// The worker already has the immutable pavement, track deck and
// triangulated courts in memory. Store only the parameters which
// require a floor query. Avoid a second pavement search at startup.
export function prepareStairs(stock, surface) {
  const walk = sidewalks()
  const measurements = []
  for (let b of stock) {
    let e = entranceDimensions(b),
      a = stoop(e, b, surface, walk)
    if (!a) throw Error('Missing stoop at ' + b.id)
    measurements.push(a.aw, a.width, a.turn, a.depth, a.count, a.rise, a.tread)
    for (let p of a.pads) measurements.push(p.depth - 0.134)
  }
  return new Float32Array(measurements)
}
export function approaches(stock, surface = paving, walk, plans) {
  let i = 0
  const index = doorIndex(),
    records = [],
    lookup = new Map()
  for (let b of stock) {
    const e = entranceDimensions(b)
    if (plans) {
      let a = plans.subarray(i, i + 7 + plans[i + 4])
      e.stair = flight(e, a[0], a[1], a[2], a[3], null, null, a)
      i += a.length
    } else e.stair = stoop(e, b, surface, walk)
    if (!e.stair) continue
    e.mood = hash(e.id, 4763, 321)
    e.stone = b.paint.trim
    e.paint = b.paint.paint
    lookup.set(b.id, e)
    index.register(e)
    records.push(e)
  }
  if (plans && i !== plans.length) throw Error('Inconsistent stair survey')
  return { records, lookup, index }
}
