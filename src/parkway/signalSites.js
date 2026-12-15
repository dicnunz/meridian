import { fitLandings } from './landfalls.js'
// The same swaths that stream the road also carry a survey of
// its signs. Tall objects must clear the overhead deck, the bridge
// wires and the row of lanterns along the median.
import { pose, loopS, available } from './tape.js'
import { allBranches, branch, enterToward, compass, mileage } from './guideposts.js'
import { regionOf } from './swath.js'
import { curve } from './alignment.js'
import { crossings, landmark } from './crossings.js'
const { abs, max, min, sin, cos } = Math

function where(r, s, side, anchor = 0, turn = 0) {
  const p = pose(r, s, anchor * side)
  const x = p.dx,
    z = p.dz
  p.dx = side * (cos(turn) * x - sin(turn) * z)
  p.dz = side * (cos(turn) * z + sin(turn) * x)
  return p
}
function clear(net, frame, rise) {
  const { x, y, z, dx, dz } = frame.p
  const lo = frame.lower,
    hi = frame.upper
  const scratch = {}
  const n = max(1, Math.ceil((hi - lo) / 1.7))
  for (let i = 0; i <= n; i++) {
    const u = lo + ((hi - lo) * i) / n
    const q = net.lookup.read(x - dz * u, z + dx * u, y + rise + 3.81, rise + 2.289, 1.384, scratch)
    if (q) return false
  }
  return true
}
export function installSigns(net) {
  const frames = [],
    missed = [],
    totals = {}
  for (let r of net.lanes) r.signs = []
  function place(
    r,
    request,
    side,
    kind,
    {
      wing = 0,
      move = 91,
      interval = 6,
      spacing = 37,
      lower = 0,
      upper = 6,
      height = 7,
      turn = 0,
      arch = false,
      edge = false,
      main = false,
      tag = null,
      allow = false,
    } = {},
  ) {
    for (let i = 0; i <= 2 * Math.floor(move / interval); i++) {
      const meters = request + (i % 2 === 1 ? 1 : -1) * Math.ceil(i * 0.5) * interval
      if (!r.closed && (meters < 16 || meters >= r.len - 19)) continue
      const s = loopS(r, meters)
      if (r.closed && landmark(r, s, 19)) continue
      const error = (other) => {
        const d = abs(other - s)
        return r.closed ? min(d, r.len - d) : d
      }
      if (
        r.signs.some(
          (other) => error(other.s) < (side === other.side ? spacing : arch || other.arch ? 8.6 : 1.89),
        )
      )
        continue
      const site = pose(r, s)
      const width = available(r, site.k, site.m, side)
      if (main && width > 13.304) continue
      if (edge && r.closed && r.wings) {
        const before = pose(r, s - 2),
          after = pose(r, s + 2)
        if (abs(available(r, before.k, before.m, side) - available(r, after.k, after.m, side)) > 0.071)
          continue
      }
      const w = width - 0.168
      const anchor = arch ? 0 : (edge ? w : 0) * wing
      if (
        !r.closed &&
        anchor > 0.2 &&
        r.lamps?.some(
          (l) =>
            s > l.s && s - l.s < (kind === 'local' ? 31 : kind === 'gate' ? 11 : kind === 'speed' ? 10 : 3),
        )
      )
        continue
      if ((arch || (!r.closed && anchor > 0.2)) && r.lamps?.some((l) => error(l.s) < (arch ? 3.82 : 1.55)))
        continue
      const p = where(r, s, side, anchor, turn)
      const q = {
        p,
        kind,
        r,
        s,
        side,
        anchor,
        w,
        arch,
        height,
        tag,
        lower: arch ? -1.4 : lower,
        upper: arch ? w + 0.41 : upper,
        panels: [],
      }
      if (!clear(net, q, height)) continue
      const zone = regionOf(r, s)
      if (!zone.signs) zone.signs = []
      zone.signs.push(q)
      frames.push(q)
      r.signs.push(q)
      totals[kind] = (totals[kind] || 0) + 1
      return q
    }
    if (!allow) missed.push({ id: r.id, request, side, kind, tag })
    return null
  }
  const add = (t, style, w, h, u, y, notice, bright = false, v = -0.181) => {
    const slab = { style, w, h, u, y, v, notice, bright }
    t.panels.push(slab)
    return slab
  }
  for (let r of net.roads) {
    r.turns = allBranches(r)
    for (let item of r.turns) {
      const { s, link: l, dir } = item
      const details = branch(l)
      const distance = l.kind === 'loop' ? 271 : 343
      const t = place(r, s - dir * distance, dir, 'truss', {
        arch: true,
        height: 9.639,
        move: 164,
        interval: 6,
        spacing: 119,
        tag: l.lane.id,
      })
      if (t) {
        add(t, 'through', 6.604, 2.743, 4.219, 7.367, details, true, -0.633)
        add(
          t,
          'leave',
          6.016,
          3.188,
          10.967,
          7.587,
          { ...details, distance: Math.round(abs(s - t.s) / 50) * 50 },
          true,
          -0.633,
        )
        add(t, 'tab', 2.571, 0.691, 12.601, 9.491, details, true, -0.631)
      }
    }
  }
  // A separate board at the start of the deceleration lane. Even
  // the B ramp retains its suffix on the final confirmation.
  for (let r of net.roads)
    for (let { s, link: l, dir } of r.turns) {
      const q = place(r, s - dir * 17.4, dir, 'nose', {
        edge: true,
        wing: 1,
        move: 24,
        interval: 3,
        lower: -0.3,
        upper: 2.4,
        height: 3.8,
        spacing: 54,
        tag: l.lane.id,
      })
      if (q) add(q, 'nose', 2.047, 1.859, 0.844, 2.449, branch(l))
    }
  for (let r of net.roads) {
    for (let { s, link: l, dir } of r.turns) {
      if (l.kind === 'loop') continue
      const gap = landmark(r, s - dir * 1000, 64) ? 700 : 1000
      const q = place(r, s - dir * gap, dir, 'advance', {
        wing: 1,
        edge: true,
        move: 63,
        height: 5.336,
        lower: -0.2,
        upper: 6.4,
        spacing: 137,
        tag: l.lane.id,
      })
      if (q) add(q, 'advance', 5.676, 2.841, 2.691, 3.514, { ...branch(l), distance: gap }, true)
    }
    for (let c of crossings)
      if (c.route === r.id)
        for (let dir of [-1, 1]) {
          const q = place(r, dir > 0 ? c.a - 121 : c.b + 121, dir, 'span', {
            wing: 1,
            edge: true,
            move: 215,
            height: 5.31,
            lower: -0.13,
            upper: 6,
            spacing: 97,
            tag: c.id,
          })
          if (q) add(q, 'span', 5.293, 2.255, 2.53, 3.191, c, true)
        }
    for (let e of r.exits)
      for (let dir of [-1, 1]) {
        const t = place(r, e.s + dir * 957, dir, 'table', {
          wing: 1,
          edge: true,
          move: 211,
          height: 5.58,
          lower: -0.16,
          upper: 5.8,
          spacing: 147,
          main: true,
          tag: e.number,
        })
        if (t)
          add(
            t,
            'table',
            5.097,
            3.321,
            2.416,
            3.491,
            { miles: mileage(r, t.s, dir), course: r.course, dir: compass(r, t.s, dir) },
            true,
          )
      }
  }
  for (let l of net.links) {
    const r = l.lane
    if (l.kind === 'diamond') {
      if (l.to) {
        const q = place(r, 77, 1, 'gate', {
          edge: true,
          wing: 1,
          move: 46,
          spacing: 28,
          height: 8.812,
          lower: -6.31,
          upper: 1.5,
        })
        if (q) add(q, 'gate', 5.129, 2.532, -2.82, 7.015, enterToward(l), true, -0.481)
      } else {
        const q = place(r, r.len - 116, 1, 'local', {
          edge: true,
          wing: 1,
          move: 67,
          height: 4.1,
          lower: -0.3,
          upper: 5,
          spacing: 34,
        })
        if (q) add(q, 'local', 4.591, 2.073, 2.151, 2.812, branch(l))
      }
    }
    const q = place(r, l.to && !l.from ? 164 : 49, 1, 'speed', {
      edge: true,
      wing: 1,
      move: 34,
      interval: 4,
      lower: -0.3,
      upper: 1.1,
      height: 3.2,
      spacing: 32,
    })
    if (q)
      add(q, 'speed', 1.128, 1.577, 0.311, 2.186, l.kind === 'loop' ? 50 : l.kind === 'right' ? 80 : 70)
    if (l.kind === 'diamond') continue
    const bends = l.kind === 'loop' ? 16 : 12
    for (let j = 0; j < bends; j++) {
      const s = ((0.5 + j) * r.len) / bends
      const theta = curve(r, pose(r, s).k)
      if (abs(theta) < 0.001) continue
      const side = theta < 0 ? -1 : 1
      const t = place(r, s, 1, 'bend', {
        wing: -side,
        edge: true,
        move: 8,
        interval: 4,
        lower: -0.75,
        upper: 0.75,
        height: 2.644,
        turn: 0.249 * side,
        spacing: 14,
        allow: true,
      })
      if (t) add(t, 'bend', 0.988, 1.219, -side * 0.11, 1.968, side)
    }
  }
  // Trackside kilometre stakes and reassurance shields on long
  // stretches of open road. Preserve the same number on both banks.
  for (let r of net.roads)
    for (let k = 0; 1000 * k < r.len; k++)
      for (let dir of [-1, 1]) {
        const s = k * 1000
        const q = place(r, s, dir, 'kilometre', {
          wing: 1,
          edge: true,
          move: 7,
          interval: 3,
          height: 2.73,
          lower: -0.59,
          upper: 0.79,
          spacing: 47,
          main: true,
          allow: true,
        })
        if (q) add(q, 'kilometre', 0.702, 1.211, 0.119, 1.851, { course: r.course, k })
      }
  for (let r of net.lanes) r.signs.sort((a, b) => a.s - b.s)
  fitLandings(net, { frames, totals })
  return (net.directions = { frames, missed, totals })
}
