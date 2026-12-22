import { trace, follow, connect, cornerAt } from './offset.js'
import { wrapDelta, cellX, cellZ, cell } from '../roads/frame.js'
const { min, max, abs } = Math
// Each side is a distinct, directed footway. Trace a continuous line
// around a block, always keeping the road on the same side. A corner
// sends a pedestrian into the open arm of the junction. At an arterial
// road, connect to the opposite pavement at the marked zebra.
const directory = new WeakMap()
function links(lanes) {
  const rows = [],
    local = []
  for (const e of lanes.edges) {
    const at = []
    local.push(at)
    for (const sign of [1, -1]) {
      let start = sign > 0 ? 0 : e.length
      for (let k = 0; k <= e.cuts.length; k++) {
        let c = null
        if (k < e.cuts.length) {
          c = e.cuts[sign > 0 ? k : e.cuts.length - 1 - k]
          if (c.side !== sign) continue
        }
        const goal = sign > 0 ? e.b : e.a
        const end = c ? c.t : sign > 0 ? e.length : 0
        const row = {
          id: rows.length,
          e,
          sign,
          start,
          end,
          cross: !c && !goal.lane,
          child: c,
          next: null,
          loop: null,
        }
        rows.push(row)
        at.push(row)
        start = end
      }
    }
  }
  for (const q of rows) {
    const { e, sign, child } = q
    if (child) {
      const dir = child.back ? -1 : 1
      q.next = local[child.edge].find((n) => n.sign === dir)
    } else if (q.cross) q.next = local[e.id].find((n) => n.sign === -sign)
    else {
      const joint = sign > 0 ? e.b : e.a
      q.next = local[joint.edge].find((n) => n.start === joint.t && n.sign === joint.side)
    }
    if (!q.next) throw Error('Open sidewalk at ' + e.id)
  }
  const loops = []
  for (const row of rows) {
    if (row.loop) continue
    const loop = { id: loops.length, legs: [], length: 0 }
    loops.push(loop)
    let q = row
    do {
      if (q.loop) throw Error('Converging sidewalk routes')
      loop.legs.push(q)
      q.loop = loop
      q = q.next
    } while (q !== row)
    loop.length = loop.legs.reduce((s, n) => s + Math.abs(n.end - n.start), 0)
  }
  return { local, loops, rows }
}
export function outlines(lanes) {
  if (!directory.has(lanes)) directory.set(lanes, links(lanes))
  return directory.get(lanes)
}
export const footWidth = 5.373
function passage(c) {
  const r = 1.619
  const { a, b } = c
  const fx = a.fz,
    fz = -a.fx
  const s = { x: a.x + r * (a.fx + fx), z: a.z + r * (a.fz + fz), fx, fz }
  const t = { x: b.x - r * (b.fx + fx), z: b.z - r * (b.fz + fz), fx, fz }
  return [connect(a, s), connect(s, t), connect(t, b)]
}
export function prepareFootway(d, loop) {
  if (loop.run) return loop
  for (const q of loop.legs) {
    const { e, sign, start, end } = q
    // The inner side of the zebra is kept for crossing. Leave room
    // for the two flows along the main walk where it is continuous.
    if (q.cross) {
      const r = sign > 0 ? e.b : e.a
      const row = d.walk.lines[r.edge]?.routes[r.side > 0 ? 1 : 0].find((n) => n.from <= r.t && r.t <= n.to)
      q.mainWalk = !!row
      if (row) {
        q.through = row
        q.junction = r
        ;(loop.yields ??= []).push(q)
      }
    }
    const trim = q.cross ? (q.mainWalk ? 7.457 : 8.019) : 7.122
    q.exit = trim
    q.next.entry = trim
  }
  let travel = 0
  for (const q of loop.legs) {
    const { e, sign, start, end } = q
    q.route = trace(e, sign, start + q.entry * sign, end - q.exit * sign, footWidth)
    if (q.route.length < 10) throw Error('Short footway')
  }
  for (const q of loop.legs) {
    const a = follow(q.route, q.route.length),
      b = follow(q.next.route, 0)
    const curves = q.cross ? passage({ a, b }) : [connect(a, b)]
    q.mark = travel
    q.turnAt = travel += q.route.length
    for (const part of curves) {
      part.first = travel
      travel += part.length
    }
    q.bends = curves
    q.until = travel
  }
  loop.run = travel
  loop.roadside = true
  return loop
}
export function walkLeg(loop, travel) {
  const a = loop.legs
  let i = 0,
    j = a.length
  while (j - i > 1) {
    const k = (i + j) >> 1
    if (a[k].mark <= travel) i = k
    else j = k
  }
  return a[i]
}
export function walkPoint(loop, travel, out = {}) {
  const q = walkLeg(loop, travel)
  out.leg = q
  out.crossing = false
  if (travel < q.turnAt) return follow(q.route, travel - q.mark, out)
  const curves = q.bends
  let h = curves[0]
  if (q.cross) {
    if (travel >= curves[2].first) h = curves[2]
    else if (travel >= curves[1].first) {
      h = curves[1]
      out.crossing = true
    }
  }
  out.station = q.end
  return cornerAt(h, travel - h.first, out)
}
// One logical visit per edge even on the hoop seam. The same lane
// grid bounds actor, traffic and tyre queries.
const stamps = new WeakMap()
export function localLanes(lanes, x, z, distance, visit) {
  let state = stamps.get(lanes)
  if (!state) {
    const n = lanes.edges.length
    state = {
      seen: new Uint32Array(n),
      lo: new Uint16Array(n),
      hi: new Uint16Array(n),
      order: new Uint16Array(n),
      code: 0,
    }
    stamps.set(lanes, state)
  }
  if (state.code >= 4294967295) {
    state.seen.fill(0)
    state.code = 0
  }
  let n = 0
  const { seen, order, lo, hi } = state,
    code = ++state.code
  const ix = cellX(x + distance),
    iz = cellZ(z + distance)
  for (let i = cellX(x - distance); i <= ix; i++)
    for (let j = cellZ(z - distance); j <= iz; j++) {
      const list = lanes.grid.get(cell(i, j))
      if (!list) continue
      for (let k = 0; k < list.length; k++) {
        const q = list[k],
          id = q.lane
        if (seen[id] === code && q.k >= lo[id] && q.k < hi[id]) continue
        if (
          abs(wrapDelta(q.x - x)) - abs(q.dx) > distance + 1.63 ||
          abs(q.z - z) - abs(q.dz) > distance + 1.63
        )
          continue
        if (seen[id] !== code) {
          seen[id] = code
          order[n++] = id
          lo[id] = q.k
          hi[id] = q.k + 1
        } else {
          lo[id] = min(lo[id], q.k)
          hi[id] = max(hi[id], q.k + 1)
        }
      }
    }
  for (let k = 0; k < n; k++) {
    const id = order[k]
    visit(lanes.edges[id], lo[id], hi[id])
  }
}
