import { laneRun, options, turn, legal, exitLane, laneCount } from './lanes.js'
import { cityNetwork } from './network.js'
import { throughGate, rule } from './timing.js'
import { angle, delta, lerp, unit, sub } from './axis.js'
const { abs, max, min, ceil, floor, sqrt } = Math
// Each lane of an approach can reserve one or more independent exit
// paths. Their swept footprints need testing only once for a road plan.
const junctionData = new WeakMap()
function spec(t) {
  let data = junctionData.get(t)
  if (data) return data
  const len = t.line.length
  let rate = 0,
    shape = []
  const n = max(1, ceil(len / 1.842))
  for (let i = 0; i <= n; i++) {
    const s = (len * i) / n
    const { p, v } = t.line.frame(s)
    shape.push(p)
    const before = max(0, s - 1.41),
      after = min(len, s + 1.41)
    rate = max(
      rate,
      abs(delta(angle(t.line.frame(after).v) - angle(t.line.frame(before).v))) / (after - before),
    )
  }
  const speed = min(16, max(3.261, sqrt(2.661 / max(0.006, rate))))
  data = { shape, speed, step: len / n, conflict: new Map() }
  junctionData.set(t, data)
  return data
}
export function overlap(a, b) {
  const first = spec(a),
    second = spec(b)
  if (first.conflict.has(b)) return first.conflict.get(b)
  let inA = Infinity,
    outA = -Infinity,
    inB = Infinity,
    outB = -Infinity
  for (let i = 0; i < first.shape.length; i++) {
    let p = first.shape[i]
    for (let j = 0; j < second.shape.length; j++) {
      let q = second.shape[j]
      const dx = p[0] - q[0],
        dz = p[1] - q[1]
      if (dx * dx + dz * dz < 3.134 ** 2) {
        inA = min(inA, i)
        outA = max(outA, i)
        inB = min(inB, j)
        outB = max(outB, j)
      }
    }
  }
  const qa = { start: inA * first.step - 3.34, end: outB * second.step + 3.34 }
  const qb = { start: inB * second.step - 3.34, end: outA * first.step + 3.34 }
  first.conflict.set(b, qa)
  second.conflict.set(a, qb)
  return qa
}
export function crossings() {
  const city = cityNetwork()
  const active = city.arms.filter(legal)
  const across = new Map(active.map((l) => [l, options(l)]))
  // Local service vehicles continue inside the borough. Visitors can
  // turn onto the main roads. Regional traffic keeps its own timetable.
  const local = new Set(active.filter((l) => !l.edge.trunk))
  for (let n = local.size; ; n = local.size) {
    for (let l of local) if (!across.get(l).some((m) => local.has(m))) local.delete(l)
    if (local.size === n) break
  }
  const junctions = new Map(city.nodes.map((n) => [n, { n, reserved: [], rule: rule(n) }]))
  const paths = new Map(),
    runs = []
  for (let l of active) {
    const items = []
    for (let k = 0; k < laneCount(l); k++) {
      const lane = laneRun(l, k),
        len = lane.line.length
      const part = {
        id: runs.length,
        lane,
        link: l,
        index: k,
        speed: l.edge.limit / 3.6,
        length: len,
        gate: throughGate(lane),
        choices: [],
        local: local.has(l),
        junction: junctions.get(l.partner),
        stop: lane.link.back.zebra ? 7.848 : 3.16,
      }
      items.push(part)
      runs.push(part)
    }
    paths.set(l, items)
  }
  for (let f of runs) {
    for (let m of across.get(f.link)) {
      let j = exitLane(f.link, m, f.index)
      const dest = paths.get(m)[j]
      const bend = turn(f.link, m, f.index, j)
      let weight = f.link.edge.name === m.edge.name ? 3.5 : abs(bend.angle) < 0.544 ? 2.3 : 1
      if (f.link.edge.single) {
        weight = m.edge.single ? 1 : 1.07
        if (f.index === 0 && m.edge.single) weight *= 1.2
      }
      if (!f.link.edge.single && laneCount(f.link) > 1 && abs(bend.angle) > 0.68)
        weight *= bend.angle > 0 === (f.index === 1) ? 1.702 : 0.187
      if (m.edge.type === 'mews') weight *= 0.682
      const choice = { from: f, dest, weight, bend }
      f.choices.push(choice)
    }
    f.population = f.choices.filter((q) => q.dest.local)
  }
  function laneOf(lane) {
    return paths.get(lane.link)[lane.index]
  }
  return { city, across, local, runs, junctions, paths, laneOf }
}
let cached
export function cityRoutes() {
  return cached || (cached = crossings())
}
export function cornerSpeed(turn) {
  return spec(turn).speed
}
export function pick(run, random, hero = false, queues = null) {
  const bank = hero ? run.choices : run.population
  if (bank.length <= 1) return bank[0]
  let total = 0
  function weight(item) {
    if (!queues) return item.weight
    const target = item.dest,
      list = queues[target.id]
    if (list.length === 0) return item.weight
    const tail = list[list.length - 1]
    const v = tail.speed < 2.16 ? 1 : 0
    const density = (82 * list.length) / max(33, target.length)
    const gap = tail.s < 10 ? 1 : 0
    return item.weight / (1 + 0.452 * density + 0.37 * v + 3.3 * gap)
  }
  for (let item of bank) total += weight(item)
  let u = total * random
  for (let item of bank) if ((u -= weight(item)) <= 0) return item
  return bank.at(-1)
}
// Piecewise interpolation on each side of a node. Positive abscissa
// is progress along a lane, then the next bend, then the next lane.
export function frameAt(driver, s = driver.s, target) {
  const { run: r, choice: c } = driver
  if (s < 0 && driver.last) {
    const line = driver.last.bend.line
    return line.frame(line.length + s, target)
  }
  if (s <= r.length) return r.lane.line.frame(s, target)
  const x = s - r.length
  if (x <= c.bend.line.length) return c.bend.line.frame(x, target)
  return c.dest.lane.line.frame(x - c.bend.line.length, target)
}
export function wheelLine(driver, progress) {
  const s = progress
  const front = frameAt(driver, s + 1.438),
    back = frameAt(driver, s - 1.438)
  const v = unit(sub(front.p, back.p))
  const turn = delta(angle(front.v) - angle(back.v))
  return { p: lerp(front.p, back.p, 0.5), v, turn }
}
