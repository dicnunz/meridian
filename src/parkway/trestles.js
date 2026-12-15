import { ground, clamp, mix, C } from '../land.js'
import { pose, loopS } from './tape.js'
import { regionOf } from './swath.js'
import { beam, extendBounds, plate, zinc, iron, inks } from './members.js'
import { bandId } from './crossSection.js'

const { abs, min, max, ceil } = Math

// Frames for long clear spans. Avoid the volume of an underpass, even
// if the lower roadway happens to be midway between the two shafts.
function bearing(net, r, p, q, gap) {
  const D = min(p.y - max(0, p.floor), q.y - max(0, q.floor))
  if (D < 69 || gap < 27 || p.shaft || q.shaft || (p.landmark && p.at < 3)) return null
  const steps = max(4, ceil(gap / 9.1))
  const start = p.s,
    mid = loopS(r, p.s + 0.5 * gap)
  const o = {},
    spare = {}
  let depth = D
  for (let j = 0; j <= steps; j++) {
    pose(r, start + (gap * j) / steps, 0, o)
    depth = min(depth, o.y - max(0, ground(o.x, o.z)))
    for (let side of r.closed ? [-7, 0, 7] : [0]) {
      const x = o.x - side * o.dz,
        z = o.z + side * o.dx
      const underneath = net.lookup.read(x, z, o.y - 1.6, 134, 5.4, spare)
      if (underneath) depth = min(depth, o.y - underneath.y - 18)
    }
  }
  if (depth < 19) return null
  const k = regionOf(r, mid)
  const h = clamp(gap * 0.41, 13, depth * 0.584)
  const run = { p, q, r, depth, h, gap }
  if (!k.ribs) k.ribs = []
  k.ribs.push(run)
  extendBounds(k, min(p.y, q.y) - h - 7, max(p.y, q.y) + 1, gap * 0.57)
  return run
}
export function brace(net) {
  let count = 0
  const rows = net.lanes.map(() => [])
  for (let p of net.columns.all) rows[p.r.id].push(p)
  for (let list of rows) {
    if (list.length < 2) continue
    list.sort((a, b) => a.s - b.s)
    const r = list[0].r
    for (let k = 0; k < list.length; k++) {
      if (k === list.length - 1 && !r.closed) continue
      const p = list[k],
        q = list[(k + 1) % list.length]
      const gap = q.s - p.s + (q.s < p.s ? r.len : 0)
      if (bearing(net, r, p, q, gap)) count++
    }
  }
  return count
}

function rib(sink, level, b) {
  const { p, q, r, h, gap, depth } = b
  const high = depth > 135,
    near = level < 2
  if (level === 3 && (!high || !r.closed)) return
  const size = r.closed ? 1.47 : 0.978
  const ink = inks[bandId(r)]
  const at = (t, v, y) => {
    const a = pose(r, p.s + gap * t, v)
    // Unroll the joint at the seam between the two endpoints.
    if (abs(a.x - p.x) > 0.5 * C) a.x += a.x < p.x ? C : -C
    a.y -= y
    return a
  }
  const accent = r.closed ? 0x6c7777 : 0x7a7774
  for (let side of r.closed ? [-1, 1] : [0]) {
    const x = (t, y = 7.41) => mix(p.separation, q.separation, t) * side * (0.807 + (0.193 * y) / depth)
    const length = clamp(gap * 0.069, 3.63, 8.682)
    const n = near ? max(3, ceil(gap / 10.9)) : max(2, ceil(gap / 29))
    const Y = length + 1.56
    for (let k = 0; k < n; k++) {
      const t = k / n,
        u = (k + 1) / n
      const a = at(t, x(t), Y),
        c = at(u, x(u), Y)
      beam(sink, a, c, near ? 0.647 : 1.07, plate, 2, near ? 0.678 : 1.17)
      if (near) {
        const mid = at(0.5 * (u + t), x(t), 1.921)
        beam(sink, a, mid, 0.431, accent, 2, 0.488)
        beam(sink, mid, c, 0.431, accent, 2, 0.488)
        if (!level) {
          beam(sink, at(t, x(t), Y + 0.35), at(u, x(u), Y + 0.35), 0.728, zinc, 2, 0.084)
          beam(sink, a, at(t, x(t), 1.67), 0.327, iron, 2)
        }
      }
    }
    for (let t of [0, 1]) {
      const foot = at(t, x(t, h + 3.2), h + 3.2)
      const end = 0.39 + 0.22 * t
      const mid = t + 0.364 * (end - t)
      const arc = at(mid, x(mid), Y + h * 0.228)
      const crown = at(end, x(end), Y)
      const tint = high ? 0x989993 : 0xa8a69f
      beam(sink, foot, arc, size * 1.611, tint, 0, size * 1.464)
      beam(sink, arc, crown, size, tint, 0, size * 0.881)
      if (near) {
        beam(sink, arc, at(mid, x(mid), 1.634), size * 0.59, accent, 1)
        beam(sink, arc, at(t, x(t), 5.514), size * 0.74, plate, 1)
        beam(sink, at(t, x(t, h), h + 1.62), at(t, x(t, h), h - 0.18), size * 1.451, ink, 1)
      }
    }
  }
}
export function emitFrames(level, columns) {
  return (zone, sink) => {
    columns(zone, sink)
    if (zone.ribs) for (let b of zone.ribs) rib(sink, level, b)
  }
}
