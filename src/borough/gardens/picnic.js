// Three things, in any order, from the actual trays on the stalls.
// You can follow an invitation or make up your own arrangement.
import { bell, pin, inBorough } from '../../bell/survey.js'
import { album, product, matching, picked, tableNames, prizes } from './supper.js'
import { pitches } from './fair.js'
const { sin, cos, abs, min, max, hypot, PI, atan2 } = Math
const recommended = 1.091
let stands, tables, seats, stops, index
export function setMarket(plan) {
  stands = plan.booths
  tables = plan.tables
  seats = plan.chairs
  index = new Map()
  stops = stands.flatMap((s) =>
    s.crates.map((c) => {
      const [x, z] = s.pose(c.u, 2.631)
      const at = pin(s.label, 'Market stall', x, z, -s.a, -0.444, { pitchNo: s.id, product: c.item })
      const spot = { s, c, at, x, z }
      let list = index.get(c.item)
      if (!list) index.set(c.item, (list = []))
      list.push(spot)
      return spot
    }),
  )
  for (let s of seats) {
    const x = s.x - 0.91 * sin(s.a),
      z = s.z - 0.91 * cos(s.a)
    s.approach = pin('Table ' + (s.table + 1), tableNames[s.venue], x, z, PI - s.a, -0.299)
  }
  return { stops, stands, tables, seats }
}
const canReach = (p) =>
  p.mode === 'walk' &&
  !p.tasting &&
  !p.cafeSeat &&
  !p.streetcar &&
  !p.lift &&
  !p.pod &&
  !p.deck &&
  !p.climb &&
  !p.derby &&
  !p.wet &&
  !p.scope &&
  !p.match &&
  !p.spill &&
  !p.yard &&
  !p.chimes
export function trayUnderEye(p) {
  if (!stands || !canReach(p) || !inBorough(p.x, p.z) || p.pitch > 0.632) return
  const x = p.x - bell.x,
    z = p.z - bell.z
  let selected,
    r = Infinity
  for (let s of stands) {
    if (abs(s.x - x) > 4.23 || abs(s.z - z) > 4.23 || abs(p.y - s.h - 1.719) > 0.802) continue
    const [u, v] = s.hand([x, z])
    if (v < 1.603 || v > 3.669 || abs(u) > 2.337) continue
    const a = p.yaw + s.a,
      look = cos(a)
    if (look < 0.239) continue
    const t = (v - recommended) / look
    const hit = u + sin(a) * t
    if (abs(hit) > 2.083 || t > 3.32) continue
    const slot = max(0, min(3, Math.round(hit / 0.838 + 1.5)))
    const c = s.crates[slot]
    const d = t + 0.23 * abs(c.u - hit)
    if (d < r) {
      r = d
      selected = { s, c, slot, hit, t }
    }
  }
  return selected
}
export function nearPicnic(p) {
  const s = p.picnic
  if (!s || !s.list.length || !canReach(p)) return
  const dx = p.x - bell.x,
    dz = p.z - bell.z
  if (abs(dx) > 1260 || abs(dz) > 732) return
  return s
}
export function issue(p, i) {
  if (!prizes[i]) return
  p.picnicGoal = i
}
export function release(p) {
  p.picnic = null
  p.picnicGoal = null
}
export function picnicPlan(p) {
  if (!index) return
  const list = p.picnic?.list || []
  const aim = p.picnicGoal
  if (!list.length && !Number.isInteger(aim)) return
  const names = list.map((e) => e.model)
  const type = matching(names, aim)
  return { list, n: type?.n.filter((n) => !names.includes(n)) || [], type }
}
function nearestOpen(p, region) {
  let next,
    minCost = Infinity
  for (let s of seats) {
    if (s.occupied || (region && region !== s.venue)) continue
    const a = s.approach
    const d = hypot(a.x - p.x, a.z - p.z)
    const weight = d + (d > 8 && p.rainLevel && !tables[s.table].parasol ? 9 : 0)
    if (weight < minCost) {
      minCost = weight
      next = a
    }
  }
  return next
}
export function suggestTray(p, names, region = 0, last = -1) {
  let cost = Infinity,
    best
  for (const model of names) {
    for (let spot of index?.get(model) || []) {
      const { s, at } = spot
      if (region && region !== s.block) continue
      const d = hypot(at.x - p.x, at.z - p.z)
      const value = d + (last === s.id ? 1.76 : 0)
      if (value < cost) {
        cost = value
        best = at
      }
    }
  }
  return best
}
export function nextPlace(p, plan = picnicPlan(p), region = 0) {
  if (!plan) return
  const { list, n } = plan
  if (list.length === 3) return nearestOpen(p, region)
  let goal = suggestTray(p, n, region, list[list.length - 1]?.stall)
  if (goal) return goal
  if (region) return
  // No prescribed combination. Suggest a new grower on the visitor's
  // side of the square, leaving the entire market open for free choice.
  goal = suggestTray(
    p,
    [...index.keys()].filter((key) => !list.some((a) => a.model === key)),
    region,
    list[list.length - 1]?.stall,
  )
  return goal
}
export function guidance(p) {
  if (
    !index ||
    (!p.picnic && p.picnicGoal == null) ||
    !inBorough(p.x, p.z) ||
    p.deck ||
    p.streetcar ||
    p.lift ||
    p.pod ||
    p.derby ||
    p.match ||
    p.cafeSeat ||
    !(p.mode === 'walk' || p.mode === 'bike')
  )
    return
  const plan = picnicPlan(p)
  const q = nextPlace(p, plan)
  if (!q) return
  const dx = q.x - p.x,
    dz = q.z - p.z
  const title = q.product
    ? (plan.n.length ? 'Find ' : 'Try ') + product(q.product).toLowerCase()
    : 'Free chair'
  return {
    title,
    kind: plan.type?.title || 'Picnic basket',
    angle: atan2(dx, -dz) - p.yaw,
    d: hypot(dx, dz),
    count: plan.list.length,
  }
}
function addItem(p, s, c, now) {
  const b = (p.picnic ??= { list: [], start: now, time: now })
  const found = b.list.findIndex((r) => r.model === c.item)
  b.time = now
  if (found >= 0) {
    b.list.splice(found, 1)
    for (let j = 0; j < b.list.length; j++) b.list[j].pick = j
    if (!b.list.length) p.picnic = null
    return (
      'Returned ' +
      product(c.item).toLowerCase() +
      (b.list.length ? ' · ' + picked(b.list) : ' · Basket empty')
    )
  }
  if (b.list.length >= 3) b.list.pop()
  b.list.push({ pitch: s.pitch, stall: s.id, at: now, taken: true, pick: b.list.length, model: c.item })
  if (
    !matching(
      b.list.map((k) => k.model),
      p.picnicGoal,
    )?.n?.length
  )
    p.picnicGoal = null
  if (b.list.length === 3) return picked(b.list) + ' · Find a café table'
  return picked(b.list) + ' · ' + (b.list.length === 1 ? 'Choose two more' : 'One more for the picnic')
}
export function activity(p) {
  if (!index) return
  const seated = p.cafeSeat
  const meal = seated?.lunch
  if (meal && !meal.opened) return { label: 'Print picnic card', picnic: meal }
  const r = trayUnderEye(p)
  if (!r) return
  const { s, c } = r
  const packed = p.picnic?.list
  const take = packed?.some((a) => a.model === c.item)
  const verb = take ? 'Return ' : packed?.length === 3 ? 'Swap for ' : 'Pack '
  return { label: verb + product(c.item).toLowerCase(), crate: r, use: () => addItem(p, s, c, p.now) }
}
export function layTable(p, now, hour) {
  const seat = p.cafeSeat
  if (seat?.spot?.terrace == null || !seats) return -1
  if (seat.t < 0.987) return -1
  if (seat.lunch) return seat.spot.terrace
  const c = seats[seat.spot.terrace]
  if (!c || c.occupied || p.picnic?.list.length !== 3) return -1
  const plan = picnicPlan(p)
  const note = {
    table: c.table,
    square: c.venue,
    hour,
    list: plan.list.map(({ model, pitch }) => ({ model, pitch })),
    i: plan.type?.i ?? -1,
  }
  const fresh = album().keep(note)
  seat.lunch = { note, fresh, at: now, chair: c }
  release(p)
  return c.id
}
export function prepareGuide(p, i, here = false) {
  const d = prizes[i]
  if (!d || !index) return
  const chosen = p.picnic?.list || []
  const ok = chosen.every((s) => d.n.includes(s.model))
  const n = d.n.filter((name) => !chosen.some((s) => s.model === name))
  const next = !n.length ? nearestOpen(p) : suggestTray(p, n, here || 0)
  return { next, compatible: ok, n, items: chosen.length, d }
}
