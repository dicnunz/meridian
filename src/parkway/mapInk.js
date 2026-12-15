import { roundCorner } from './turns.js'
import { station } from './landfalls.js'
import { wrap, C, clamp } from '../land.js'
import { pose, loopS, bearing, available } from './tape.js'
import { crossings, landmark } from './crossings.js'
import { trafficSide } from './surface.js'
import { infrastructure } from './rightOfWay.js'
import { playerOnRoad, rejoin } from './drives.js'
import { passed } from './journal.js'

const { abs, min, max, sin, cos, round, hypot } = Math
const tau = 2 * Math.PI
const paper = '#f8edc7',
  night = '#112a37'
export function projection(x, z, s, w, h, a = 0, f = 0.5) {
  const c = cos(a),
    b = sin(a),
    cx = w * 0.5,
    cy = h * f
  const radius = hypot(cx, max(cy, h - cy)) / s
  function point(X, Z) {
    const u = wrap(X - x),
      v = Z - z
    return { x: cx + s * (u * c + v * b), y: cy + s * (v * c - u * b) }
  }
  function unroll(X, Z) {
    const u = (X - cx) / s,
      v = (Z - cy) / s
    return { x: wrap(x + u * c - v * b), z: z + v * c + u * b }
  }
  return { s, x, z, w, h, c, b, cx, cy, radius, point, unroll }
}

function stroke(g, path, ink, width) {
  g.lineWidth = width
  g.strokeStyle = ink
  g.stroke(path)
}
function inside(v, X, Z, pad = 0) {
  const dx = wrap(X - v.x),
    dz = Z - v.z,
    k = v.radius + pad
  return dx * dx + dz * dz <= k * k
}
function disc(g, x, y, r, a, b, l = 1) {
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  if (a) {
    g.fillStyle = a
    g.fill()
  }
  if (b) {
    g.lineWidth = l
    g.strokeStyle = b
    g.stroke()
  }
}
function drawZone(path, r, v, z, step) {
  const { a, b } = z
  let dx = wrap(r.x[a] - v.x),
    dz = r.z[a] - v.z
  const xs = v.s * v.c,
    zs = v.s * v.b
  path.moveTo(v.cx + dx * xs + dz * zs, v.cy + dz * xs - dx * zs)
  for (let j = a; j < b;) {
    j = min(b, j + step)
    const next = wrap(r.x[j] - v.x)
    dz = r.z[j] - v.z
    const x = v.cx + next * xs + dz * zs,
      y = v.cy + dz * xs - next * zs
    if (abs(next - dx) < C * 0.5) path.lineTo(x, y)
    else path.moveTo(x, y)
    dx = next
  }
}
function parts(r, v, path, step) {
  if (!r.closed && !inside(v, r.x[0], r.z[0], r.len + 40)) return false
  let visible = false
  for (let zone of r.chain) {
    if (!inside(v, zone.bounds.x, zone.bounds.z, zone.length * 0.527 + 50)) continue
    drawZone(path, r, v, zone, step)
    visible = true
  }
  return visible
}

function itinerary(g, net, v, plan, strokeWidth, high, dim, metres = 0, limit = Infinity) {
  if (!plan) return
  const back = new Path2D(),
    line = new Path2D()
  const meters = clamp(5.87 / v.s, 1.82, 112)
  const q = {}
  function trace(p, r, a, b) {
    if (b <= a) return
    const n = max(1, Math.ceil((b - a) / meters))
    let dx = -1e9
    for (let j = 0; j <= n; j++) {
      const t = a + ((b - a) * j) / n
      pose(r, leg.start + leg.dir * t, r.closed ? leg.dir * 6.4 : 0, q)
      const pt = v.point(q.x, q.z)
      const offset = wrap(q.x - v.x)
      if (abs(offset - dx) > C * 0.5) p.moveTo(pt.x, pt.y)
      else p.lineTo(pt.x, pt.y)
      dx = offset
    }
  }
  let leg
  for (leg of plan.legs) {
    if (leg.at > metres + limit) break
    const r = net.lanes[leg.id]
    const end = min(leg.length, Number.isFinite(limit) ? metres + limit - leg.at : r.len + 300)
    const t = clamp(metres - leg.at, 0, end)
    // A local inset covers less than one kilometre. Restrict the
    // stroke to its neighbourhood, even on an endless cruise.
    const start = max(0, metres - leg.at - limit * 0.62)
    if (start < end) {
      if (t > start) trace(back, r, start, t)
      trace(line, r, max(t, start), end)
    }
  }
  if (dim) {
    stroke(g, back, night, strokeWidth + 3)
    stroke(g, back, dim, strokeWidth)
  }
  stroke(g, line, night, strokeWidth + 3.6)
  stroke(g, line, high, strokeWidth)
}
function traces(g, net, v, ledger, width) {
  const line = new Path2D()
  const q = {}
  for (let r of net.lanes) {
    const track = ledger.measure[r.id]
    if (!track.metres) continue
    let drawing = false,
      last
    for (let k = 0; k <= track.cells; k++) {
      const used = k < track.cells && passed(track.bytes, k)
      if (used || drawing) {
        pose(r, k * track.step, 0, q)
        const a = v.point(q.x, q.z),
          u = wrap(q.x - v.x)
        if (!drawing || abs(u - last) > C * 0.5) line.moveTo(a.x, a.y)
        else line.lineTo(a.x, a.y)
        last = u
      }
      drawing = used
    }
  }
  stroke(g, line, night, width + 2.9)
  stroke(g, line, paper, width)
}

// The large habitat chart, small motorway chart and live route dial
// use the same street geometry, with different paper and line weights.
export function ink(
  g,
  net,
  v,
  { style = 'habitat', plan, ledger, metres = 0, player = null, turning = null } = {},
) {
  const inset = style === 'dial',
    book = style === 'book',
    map = !inset && !book
  const cols = [0, 1, 2, 3].map(() => new Path2D())
  const slips = new Path2D()
  const s = v.s,
    detail = s > 0.363
  const step = s > 0.84 ? 1 : s > 0.177 ? 5 : s > 0.046 ? 15 : 48
  const wide = map ? clamp(s * 22, 5.4, 36) : inset ? max(6, s * 19) : clamp(3.287 + s * 7, 3.2, 26)
  const slim = map ? clamp(s * 5.7, 2.55, 13) : inset ? max(3.9, s * 4.82) : clamp(1.8 + s * 2, 1.84, 11)
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (let r of net.lanes) {
    if (r.closed) parts(r, v, cols[r.id], step)
    else if (inset || s > (map ? 0.058 : 0.019)) parts(r, v, slips, detail ? 1 : 3)
  }
  if (inset && s > 0.119) {
    for (let c of net.interchanges) {
      if (!inside(v, c.x, c.z, 320)) continue
      const service = new Path2D()
      const move = (x, z, first = false) => {
        const p = v.point(x, z)
        if (first) service.moveTo(p.x, p.y)
        else service.lineTo(p.x, p.y)
      }
      for (let t = -752; t <= 752; t += 16) {
        const p = station(c, 0, t, false)
        move(p.x, p.z, t === -752)
      }
      for (let sign of [-1, 1]) {
        const a = station(c, -12, 48 * sign, false),
          b = station(c, 12, 48 * sign, false)
        move(a.x, a.z, true)
        move(b.x, b.z)
      }
      stroke(g, service, '#0e2937', slim + 3.32)
      stroke(g, service, '#719090', slim + 0.975)
    }
  }
  const casing = map ? '#0d2027ed' : inset ? '#162e36' : '#0c202c'
  for (let n = 0; n < 4; n++) stroke(g, cols[n], casing, wide + (map ? 3.44 : 2.4))
  if (s > 0.018) {
    stroke(g, slips, casing, slim + (map ? 3.26 : 2))
    stroke(g, slips, inset ? '#819999' : book ? '#c4cfbb' : '#e6e6cb', slim)
  }
  for (let n of [0, 1, 2, 3]) {
    const color = net.roads[n].course.codeColour
    if (n === 3) stroke(g, cols[n], casing, wide + 1.81)
    stroke(g, cols[n], inset ? '#93aaa8' : color, wide)
    if (map && s > 0.326) stroke(g, cols[n], casing, max(1.86, s * 1.14))
  }
  if (ledger) traces(g, net, v, ledger, max(2.61, wide * 0.652))
  const active = inset ? 4.55 : map ? 8.25 : 5.04
  itinerary(
    g,
    net,
    v,
    plan,
    active,
    inset ? '#ffcf60' : map ? '#ffe79d' : '#fff4b9',
    '#7b938b',
    metres,
    inset ? v.radius * 2.72 : Infinity,
  )
  if (inset) {
    for (let loc of net.interchanges) {
      if (!inside(v, loc.x, loc.z, 14)) continue
      const a = v.point(loc.x, loc.z)
      disc(g, a.x, a.y, 5, paper, night, 1.66)
    }
  }
  if (turning) {
    const path = new Path2D()
    roundCorner(turning, (p) => {
      const u = v.point(p.x, p.z)
      path.lineTo(u.x, u.y)
    })
    stroke(g, path, '#112a37', 6.299)
    stroke(g, path, turning.waiting ? '#f58a56' : '#ffcd58', 3.822)
  }
  if (player) {
    const a = v.point(player.x, player.z)
    if (a.x >= 0 && a.y >= 0 && a.x <= v.w && a.y <= v.h) {
      g.save()
      g.translate(a.x, a.y)
      g.rotate((player.heading ?? player.yaw) - Math.atan2(v.b, v.c))
      g.lineWidth = 2
      g.fillStyle = '#fdf9e8'
      g.strokeStyle = '#0c2635'
      g.beginPath()
      g.moveTo(0, -11)
      g.lineTo(8.4, 8.6)
      g.lineTo(0, 5.7)
      g.lineTo(-8.4, 8.6)
      g.closePath()
      g.stroke()
      g.fill()
      g.restore()
    }
  }
  g.restore()
}

export function signAt(r, metre, side = 1, known = null, tag = {}) {
  const t = loopS(r, metre)
  const mid = pose(r, t)
  const v = r.closed ? side * min(12.121, available(r, mid.k, mid.m, side) - 0.926) : 1.983
  const q = pose(r, t, v)
  const yaw = bearing(q, side)
  const name = known || landmark(r, t)?.name || r.course?.name || r.link.node.name
  return {
    x: wrap(q.x),
    z: q.z,
    yaw,
    pitch: -0.083,
    name,
    kind: 'Motorway',
    express: true,
    roadway: { r: r.id, s: t, v, mode: 'walk', heading: yaw },
    ...tag,
  }
}
export function expressPoint(x, z, zoom) {
  const net = infrastructure()
  if (!net || zoom < 9) return null
  const q = net.lookup.read(x, z, 1210, 1210, min(8.24, 249 / zoom))
  if (!q) return null
  const r = q.r
  if (!r.closed && (q.s < 19 || q.s > r.len - 19)) return null
  return signAt(r, q.s, trafficSide(q))
}
export function motorwayLayer(g, p, x, z, zoom, w, h) {
  const net = infrastructure()
  if (!net) return null
  const v = projection(x, z, (w * zoom) / C, w, h)
  const q = playerOnRoad(p)
  let plan = null
  if (q && p.mode === 'drive' && (p.highwayGoal != null || p.cruise?.motorway)) plan = rejoin(net, p, q)
  ink(g, net, v, {
    plan: plan && Number.isFinite(plan.distance) ? plan : null,
    metres: p.cruise?.travel || 0,
  })
  return v
}

export function atlasStops(g, v, targets, size, labels) {
  const net = infrastructure()
  if (!net || !v || v.s < 0.027) return
  function place(px, py, w, h) {
    if (px < w * 0.5 || py < h * 0.5 || px > v.w - w * 0.5 || py > v.h - h * 0.5) return false
    if (labels.some((t) => abs(t.x - px) < 0.5 * (w + t.w) + 9 && abs(t.y - py) < 0.5 * (h + t.h) + 7))
      return false
    if (targets.some((t) => abs(t.x - px) < w * 0.5 + t.size + 5 && abs(t.y - py) < h * 0.5 + t.size + 5))
      return false
    return true
  }
  function mark(r, m, x, z, label, site, name, meta) {
    if (!inside(v, x, z, 14)) return
    const a = v.point(x, z)
    if (!place(a.x, a.y, size * 1.1, size)) return
    const u = site !== -1
    const ink = r.course.codeColour
    const q = signAt(r, m, 1, label, meta)
    const rad = size * (u ? 0.801 : 0.572)
    disc(g, a.x, a.y, rad, ink, '#112733', 3.2)
    if (u) {
      g.font = 'bold ' + round(size * 0.788) + 'px Arial'
      g.fillStyle = night
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(name, a.x, a.y + 0.67)
    } else {
      g.save()
      g.translate(a.x, a.y)
      g.scale(rad * 0.092, rad * 0.092)
      g.lineWidth = 2.42
      g.strokeStyle = night
      g.beginPath()
      g.moveTo(-8, 3)
      g.lineTo(8, 3)
      g.moveTo(-5, 6)
      g.lineTo(-5, -6)
      g.quadraticCurveTo(0, 4, 5, -6)
      g.lineTo(5, 6)
      g.stroke()
      g.restore()
    }
    const node = { x: a.x, y: a.y, size: rad + 6, q }
    targets.push(node)
    if (v.s < 0.046) return
    g.font = 'bold ' + round(size * 0.903) + 'px Arial'
    const width = g.measureText(label).width + 13
    const y = a.y - (u ? 1 : -1) * size * 1.83,
      h = size * 1.33
    if (!place(a.x, y, width, h)) return
    node.rect = [a.x - width * 0.5, y - h * 0.5, width, h]
    g.fillStyle = '#132733e7'
    g.fillRect(...node.rect)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#fff2ce'
    g.fillText(label, a.x, y + 0.94)
    labels.push({ x: a.x, y, w: width, h })
  }
  g.save()
  for (let c of crossings) {
    const r = net.roads[c.route],
      p = pose(r, c.s)
    mark(r, c.s, p.x, p.z, c.name, -1, '', { span: c.id })
  }
  for (let r of net.roads)
    for (let e of r.exits) {
      if (e.stack) continue
      const { x, z, name, i } = e.k
      const p = pose(r, e.s)
      mark(r, e.s, p.x, p.z, name, i, String(e.number), { portal: i })
    }
  g.restore()
}
