// Directed road pairings at each junction. Each entry lane has one
// continuous exit and each exit belongs to exactly one entry. Cars
// therefore have stable registrations even after a long delay.
import { metre, angular, station, along, sample, atStation } from './chain.js'
import { apronAt, flareStart, ringRadius } from './headland.js'
import { wrapDelta, hermite, rise, bend } from './frame.js'

const { atan2, hypot, cos, tan, min, max, abs, PI, sqrt } = Math
export const trackWidth = 2.08
export const laneKey = (e, dir) => (e.id << 1) + (dir < 0 ? 1 : 0)
function arm({ edge: e, dir }) {
  const p = metre(e, dir > 0 ? 0 : e.length)
  return { x: dir * p.dx, z: dir * p.dz, key: laneKey(e, dir) }
}
// Deflection is the turning angle as seen from an entering vehicle.
// Favour direct movements and pairs of opposing directions. For the
// acute sector of a fork the left turn can cut through the centre.
function deflection(a, b) {
  return atan2(a.z * b.x - a.x * b.z, -a.x * b.x - a.z * b.z)
}
function loss(q) {
  const t = abs(q)
  return t * t + (q > 1.69 ? 50 + q * 30 : 0) + (t > 2.25 ? 2.65 : 0)
}
export function solve(n) {
  const arms = n.arms.map(arm)
  const count = arms.length
  if (count < 3)
    return arms.map((a, i) => ({
      entry: a.key ^ 1,
      exit: arms[count - 1 - i].key,
      delta: count === 1 ? PI : 0,
    }))
  const cost = arms.map((a) => arms.map((b) => loss(deflection(a, b))))
  const route = []
  let best = null,
    price = Infinity
  function tryTurn(i, used, weight) {
    if (price <= weight) return
    if (i === count) {
      let groups = count
      for (let j = 0; j < count; j++) if (route[j] > j && route[route[j]] === j) groups--
      if (groups > 4) return
      const total = weight + 0.53 * groups
      if (total < price) {
        price = total
        best = route.slice()
      }
      return
    }
    for (let j = 0; j < count; j++) {
      if (i === j || used & (1 << j)) continue
      route[i] = j
      tryTurn(i + 1, used | (1 << j), weight + cost[i][j])
    }
  }
  tryTurn(0, 0, 0)
  return arms.map((a, i) => {
    const b = arms[best[i]]
    return { entry: a.key ^ 1, exit: b.key, delta: deflection(a, b) }
  })
}

// A car on the outer tyre line travels farther than a car on the inside.
// For a parallel curve dL = ds - distance * change in heading. This
// remains well conditioned even on Haven's 155 degree switchbacks.
const bearing = (e, u) => e.f.orientation * Math.atan(sample(e, u, 1))
const left = (l, d) => (l.dir > 0 ? d : l.edge.length - d)
export function beside(l, u) {
  const e = l.edge
  return left(l, along(e, u)) - trackWidth * (bearing(e, u) - l.bearing)
}
export function chainage(l, s) {
  const e = l.edge
  if (s <= 0) return l.dir > 0 ? e.lo : e.hi
  if (s >= l.span) return l.dir > 0 ? e.hi : e.lo
  let d = s
  const n = e.f.fine ? 3 : 2
  for (let k = 0; k < n; k++) {
    const u = station(e, left(l, d))
    const error = d - trackWidth * (bearing(e, u) - l.bearing) - s
    if (abs(error) < 0.00000001) return u
    d -= error / (1 - trackWidth * l.dir * angular(e, u))
  }
  return station(e, left(l, d))
}
function lane(e, dir) {
  const source = dir > 0 ? e.a : e.b,
    target = dir > 0 ? e.b : e.a
  const first = dir > 0 ? e.lo : e.hi
  const l = {
    key: laneKey(e, dir),
    edge: e,
    dir,
    source,
    target,
    bearing: bearing(e, first),
    span: 0,
    start: 0,
    finish: 0,
    length: 0,
    prev: null,
    next: null,
    from: null,
    to: null,
  }
  l.span = e.length - trackWidth * (bearing(e, dir > 0 ? e.hi : e.lo) - l.bearing)
  return l
}
function roadway(l, s, p = {}) {
  const { edge, dir } = l
  const u = chainage(l, s)
  atStation(edge, u, trackWidth * dir, p)
  const k = dir * angular(edge, u)
  p.fx = dir * p.dx
  p.fz = dir * p.dz
  p.curve = k / (1 - trackWidth * k)
  p.turn = null
  return p
}
function lengthRate(c, t) {
  const u = 1 - t,
    base = t * (3 * t - 4) + 1,
    tip = t * (3 * t - 2),
    scale = 6 * t * u
  return hypot(c.ux * base + c.vx * tip + c.dx * scale, c.uz * base + c.vz * tip + c.dz * scale)
}
export function measure(c) {
  // Simpson integration is only needed once per turn. The arc table
  // stores the true spacing of successive tyre positions on the bend.
  const steps = Math.max(5, Math.ceil(11 * abs(c.delta)))
  const data = (c.arc = new Float64Array(steps + 1))
  let maxCurve = 0
  let a = lengthRate(c, 0)
  for (let i = 1; i <= steps; i++) {
    const middle = (i - 0.5) / steps
    const speed = lengthRate(c, middle)
    const b = lengthRate(c, i / steps)
    data[i] = data[i - 1] + (a + 4 * speed + b) / (6 * steps)
    a = b
    maxCurve = max(maxCurve, abs(curvature(c, middle)))
  }
  c.length = data[steps]
  c.maxCurve = maxCurve
  c.mid = c.length * 0.5
  return c
}
function curvature(c, t) {
  const x = rise(0, c.dx, c.ux, c.vx, t),
    z = rise(0, c.dz, c.uz, c.vz, t)
  const xx = bend(0, c.dx, c.ux, c.vx, t),
    zz = bend(0, c.dz, c.uz, c.vz, t)
  const rr = x * x + z * z
  return (x * zz - z * xx) / (rr * sqrt(rr))
}
function parameter(c, d) {
  const v = c.arc,
    n = v.length - 1
  if (d <= 0) return 0
  if (d >= c.length) return 1
  let k = min(n - 1, Math.floor((n * d) / c.length))
  while (v[k] > d) k--
  while (v[k + 1] < d) k++
  const a = lengthRate(c, k / n) / n,
    b = lengthRate(c, (k + 1) / n) / n
  const t = (d - v[k]) / (v[k + 1] - v[k])
  return (k + t - (hermite(v[k], v[k + 1], a, b, t) - d) / rise(v[k], v[k + 1], a, b, t)) / n
}
function flare(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    length = hypot(dx, dz)
  const q = {
    x: a.x,
    z: a.z,
    dx,
    dz,
    ux: a.fx * length,
    uz: a.fz * length,
    vx: b.fx * length,
    vz: b.fz * length,
    delta: 1.87,
  }
  return measure(q)
}
function turnBack(c, l, r) {
  const e = l.edge,
    dir = l.dir
  const origin = dir > 0 ? e.hi : e.lo
  const pin = atStation(e, origin - dir * apronAt)
  const u = origin - dir * flareStart
  const entry = beside(l, u),
    leave = beside(r, u)
  const fx = dir * pin.dx,
    fz = dir * pin.dz
  const b = { x: pin.x - fz * ringRadius, z: pin.z + fx * ringRadius, fx, fz }
  const a = { x: pin.x + fz * ringRadius, z: pin.z - fx * ringRadius, fx: -fx, fz: -fz }
  c.cut = l.span - entry
  c.outCut = leave
  c.radius = ringRadius
  c.inlet = flare(roadway(l, entry), b)
  c.outlet = flare(a, roadway(r, leave))
  c.round = { x: pin.x, z: pin.z, fx, fz }
  c.length = c.inlet.length + c.outlet.length + PI * ringRadius
  c.mid = c.length * 0.5
  c.maxCurve = max(1 / ringRadius, c.inlet.maxCurve, c.outlet.maxCurve)
}
function returnLane(c, d, p) {
  const into = c.inlet.length
  const out = into + PI * c.radius
  if (d < into) roundTurn(c.inlet, d, p)
  else if (d > out) roundTurn(c.outlet, d - out, p)
  else {
    const q = c.round
    const a = (d - into) / c.radius,
      b = Math.sin(a),
      h = Math.cos(a)
    p.x = q.x + c.radius * (q.fx * b - q.fz * h)
    p.z = q.z + c.radius * (q.fz * b + q.fx * h)
    p.fx = q.fx * h + q.fz * b
    p.fz = q.fz * h - q.fx * b
    p.curve = -1 / c.radius
  }
  p.turn = c
  return p
}
export function roundTurn(c, d, p) {
  if (c.dead) return returnLane(c, d, p)
  const t = parameter(c, d)
  const x = rise(0, c.dx, c.ux, c.vx, t),
    z = rise(0, c.dz, c.uz, c.vz, t)
  const rate = sqrt(x * x + z * z)
  p.x = c.x + hermite(0, c.dx, c.ux, c.vx, t)
  p.z = c.z + hermite(0, c.dz, c.uz, c.vz, t)
  p.fx = x / rate
  p.fz = z / rate
  p.curve = curvature(c, t)
  p.turn = c
  return p
}
export function atLane(l, s, p = {}) {
  if (l.from.length && s < l.start) return roundTurn(l.from, s + l.from.mid, p)
  if (l.to.length && s > l.finish) return roundTurn(l.to, s - l.finish, p)
  return roadway(l, s + l.offset, p)
}

function corner(n, c, l, r) {
  const t = abs(c.delta)
  c.node = n
  c.mid = c.radius = c.cut = c.length = c.maxCurve = 0
  c.dead = n.arms.length === 1
  if (c.dead) return turnBack(c, l, r)
  if (t < 0.0006) return
  // The two directions of a through corner straddle one circle.
  // On a tighter fork use the space within the intersection.
  const right = max(5.33, min(24, 1.73 / max(0.001, 1 - cos(0.5 * t))))
  c.radius =
    c.delta > 0
      ? right
      : c.opposite
        ? right + 2 * trackWidth
        : min(right + 2 * trackWidth, 5.073 / (1 - cos(0.5 * t)))
  const cut = min(26, max(3.72, (c.radius + Math.sign(c.delta) * trackWidth) * tan(0.5 * t)))
  c.cut = cut
  const a = roadway(l, l.span - cut)
  const b = roadway(r, cut)
  const x = wrapDelta(b.x - a.x),
    z = b.z - a.z
  const reach = (2 * hypot(x, z)) / (1 + cos(t * 0.5))
  Object.assign(c, {
    x: a.x,
    z: a.z,
    dx: x,
    dz: z,
    ux: a.fx * reach,
    uz: a.fz * reach,
    vx: b.fx * reach,
    vz: b.fz * reach,
  })
  measure(c)
}
export function movements(net) {
  if (net.movements) return net.movements
  const lanes = new Array(net.edges.length * 2),
    crossings = new Array(net.nodes.length)
  for (const e of net.edges) {
    lanes[e.id * 2] = lane(e, 1)
    lanes[e.id * 2 + 1] = lane(e, -1)
  }
  for (const n of net.nodes)
    if (n) {
      const turns = solve(n)
      for (const c of turns) {
        const other = turns.find((b) => b.entry === (c.exit ^ 1))
        c.opposite = other.exit === (c.entry ^ 1) && other !== c ? other : null
        const l = lanes[c.entry],
          r = lanes[c.exit]
        l.next = r
        r.prev = l
        l.to = r.from = c
        corner(n, c, l, r)
      }
      crossings[n.key] = turns
    }
  for (const l of lanes) {
    fitLane(l)
  }
  return (net.movements = { lanes, crossings })
}
function fitLane(l) {
  l.start = l.from.mid
  l.offset = (l.from.outCut ?? l.from.cut) - l.start
  l.finish = l.span - l.to.cut - l.offset
  l.length = l.finish + l.to.mid
}

// A continuous run across the cylinder can turn at a junction where
// scheduled local traffic branches off. Keep the public lane table
// immutable and reuse its measured arcs wherever the turns agree.
export function turnAngle(l, r) {
  if (l.next === r) return l.to.delta
  return deflection(arm({ edge: l.edge, dir: -l.dir }), arm({ edge: r.edge, dir: r.dir }))
}
export function carriageway(path) {
  if (!path.length) return null
  const sequence = path.map((l) => lane(l.edge, l.dir))
  let length = 0
  for (let j = 0; j < path.length; j++) {
    const i = (j + 1) % path.length
    const a = path[j],
      b = path[i],
      l = sequence[j],
      r = sequence[i]
    if (a.target !== b.source) throw Error('Disconnected road itinerary')
    let c = a.to
    if (a.next !== b) {
      c = {
        entry: a.key,
        exit: b.key,
        signal: a.to.signal,
        sector: a.to.sector,
        axis: a.to.axis,
        delta: turnAngle(a, b),
        rightOfWay: a.to.rightOfWay,
      }
      corner(l.target, c, l, r)
    }
    l.to = r.from = c
    l.next = r
    r.prev = l
  }
  for (const l of sequence) {
    fitLane(l)
    l.roadStart = length
    length += l.length
  }
  return { sequence, length }
}
