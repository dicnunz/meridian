import { crossingParties } from './footways/cross.js'
import { crossingReserved } from './semaphore.js'
import { hash } from '../land.js'
import { bell } from '../bell/survey.js'
import { grade } from './grade.js'
import { roadBlocks, incidents, obstruction, claimed, capitalKey } from '../motors/claims.js'
import { clamp } from './axis.js'
import { state, stopAtRail, gateClosed } from './timing.js'
import { cityRoutes, overlap, cornerSpeed, pick, frameAt, wheelLine } from './routes.js'
const { min, max, abs, sqrt, floor } = Math
export const instant = 0.1
const spacing = 6.58
const random = (id, k) => hash(id, 331673, k * 13 + 393)
function next(d, population = null) {
  const choice =
    d.itinerary?.[d.visits] ||
    pick(d.run, random(d.id, d.visits), d.hero && !d.run.population.length, population)
  if (!choice) throw Error('No open street ' + d.run.id)
  d.choice = choice
  d.corner = cornerSpeed(choice.bend)
  d.end = d.run.length + choice.bend.line.length
  d.granted = false
  d.tGate = false
  d.pause = 0
}
export function driver(r, id, s, speed, hero = false, itinerary = null) {
  const v = {
    id,
    run: r,
    visits: 0,
    s,
    speed,
    brake: false,
    wait: 0,
    stopped: 0,
    travel: s,
    hero,
    itinerary,
    roll: 0,
    acceleration: 0,
    increment: 0,
    braked: 0,
    oldSpeed: speed,
    scale: hero ? 1 : 0.863 + 0.214 * random(id, 713),
    style: floor(hash(id, 99243) * 512),
    last: null,
  }
  next(v)
  return v
}
export const carProgress = (d, frac) => d.s - (1 - frac) * d.increment
export function pose(d, frac) {
  const s = carProgress(d, frac),
    { p, v, turn } = wheelLine(d, s)
  return {
    p,
    v,
    turn,
    brake: d.brake || d.speed < 0.17,
    travel: d.travel + s - d.s,
    speed: d.oldSpeed + frac * (d.speed - d.oldSpeed),
  }
}
function wanted(d, t, walkers) {
  if (d.granted || (d.arrival && d.visits === d.arrival.visit)) return false
  const f = d.run
  const lead = f.length - f.stop - d.s
  const range = clamp(2.14 * d.speed, 3.67, 23.47)
  if (lead > range) return false
  if (f.gate && !d.tGate && d.s < f.gate.where - 0.024 && gateClosed(t, f.gate.pass)) return false
  if (walkers.has(f.link.back) || walkers.has(d.choice.dest.link)) return false
  if (crossingReserved(f.link.back, t) || crossingReserved(d.choice.dest.link, t)) return false
  const signal = state(f.link.back, t)
  d.yieldTurn =
    !signal &&
    d.wait > 1.272 &&
    !f.junction.rule.major &&
    d.choice.bend.angle > 0.913 &&
    d.choice.bend.angle < 1.884
  if ((!signal && !d.yieldTurn) || (signal === 1 && lead > max(-0.01, d.speed * 0.619))) return false
  if (stopAtRail(d.choice.bend, t)) return false
  return true
}
// Hold a reservation across a node until the rear of the vehicle has
// cleared the exit. Compatible movements can use it simultaneously.
function canPass(d, population, locks) {
  const c = d.choice,
    list = locks[d.run.link.partner.ordinal]
  const cars = population[c.dest.id]
  if (cars.length) {
    const rear = cars[cars.length - 1]
    if (rear.s < 8.63) return false
  }
  for (let seat of list) {
    const b = seat.driver
    if (b === d) continue
    const turn = seat.link
    const inTurn = seat.visit === b.visits
    const along = inTurn ? b.s - b.run.length : turn.bend.line.length + b.s
    if (turn === c) {
      if (along + d.run.length - d.s < 9.674) return false
      continue
    }
    const area = overlap(c.bend, turn.bend)
    if (along < area.end) return false
  }
  return true
}
function allow(d, locks) {
  d.granted = true
  const list = locks[d.run.link.partner.ordinal]
  list.push({ driver: d, link: d.choice, visit: d.visits })
}
function prune(list) {
  let j = 0
  for (let i = 0; i < list.length; i++) {
    const entry = list[i],
      d = entry.driver,
      n = d.visits - entry.visit
    if (!d.removed && (n <= 0 || (n === 1 && d.s < min(4.182, d.run.length - d.run.stop - 1.17))))
      list[j++] = entry
  }
  list.length = j
}
function approach(d, viewer) {
  if (!viewer || d.hero || viewer.air) return Infinity
  const r = d.run
  const head = r.link.junction.p,
    tail = r.link.partner.p
  if (
    abs(viewer.x - (head[0] + tail[0]) * 0.5) > abs(head[0] - tail[0]) * 0.5 + 81 ||
    abs(viewer.z - (head[1] + tail[1]) * 0.5) > abs(head[1] - tail[1]) * 0.5 + 81
  )
    return Infinity
  const h = frameAt(d)
  const dx = viewer.x - h.p[0],
    dz = viewer.z - h.p[1]
  const range = dx * dx + dz * dz
  if (range > 2601) return Infinity
  const f = dx * h.v[0] + dz * h.v[1]
  if (f < 0) return Infinity
  const side = -dx * h.v[1] + dz * h.v[0]
  const back = viewer.car ? 5.891 : 3.582
  const w = viewer.car ? 2.341 : 1.661
  if (f < 16 && abs(side) < w) return max(0, f - back)
  let eta = clamp((f - back) / max(2, d.speed), 0, 2.381)
  let offset = side + eta * (-viewer.vx * h.v[1] + viewer.vz * h.v[0])
  if (abs(offset) < w && abs(side) < w + 6.5 && f < max(10, d.speed * 2.761)) return max(0, f - back)
  return Infinity
}
const sight = { p: [0, 0], v: [0, 0], s: 0 }
function roadClear(d, viewer) {
  let space = approach(d, viewer)
  if (!roadBlocks.size) return space
  const r = d.run
  const first = r.link.junction.p,
    last = r.link.partner.p
  // Intersections and bridges can cross without sharing a surface.
  for (const e of roadBlocks.values()) {
    const x = e.body.x - bell.x,
      z = e.body.z - bell.z
    if (
      abs(x - 0.5 * (first[0] + last[0])) > 0.5 * abs(last[0] - first[0]) + 84 ||
      abs(z - 0.5 * (first[1] + last[1])) > 0.5 * abs(last[1] - first[1]) + 84
    )
      continue
    const a = frameAt(d, d.s, sight)
    const y = grade(a.p[0], a.p[1])
    const gap = obstruction(a.p[0] + bell.x, y, a.p[1] + bell.z, a.v[0], a.v[1], 1.049, 64)
    space = min(space, max(0, gap - 4.168))
    break
  }
  return space
}
function sorted(a, b) {
  return b.s - a.s
}
const priority = (a, b) =>
  (a.yieldTurn - b.yieldTurn) * 500 +
    (b.pause - a.pause) +
    (b.run.link.edge.rotary ? 2.7 : 0) -
    (a.run.link.edge.rotary ? 2.7 : 0) || a.id - b.id
export function trafficControl(network = cityRoutes(), amount = 1) {
  const { runs, city } = network
  let drivers = [],
    heroes = null
  const population = runs.map(() => [])
  const hold = city.nodes.map(() => null)
  const locks = city.nodes.map((n, i) => {
    n.ordinal = i
    return []
  })
  const requests = []
  const walkers = crossingParties(network)
  let tick = 0,
    latest = NaN,
    birth = 0
  function reset(t) {
    for (let q of locks) q.length = 0
    drivers.length = 0
    latest = t
    tick = 0
    birth = t
    walkers.reset(t)
    if (heroes) {
      heroes.granted = false
      drivers.push(heroes)
    }
    for (let f of runs) {
      if (!f.local || f.length <= 21) continue
      let mean = max(0, f.length - 7) * amount * (f.link.edge.type === 'mews' ? 0.0074 : 0.01323)
      let number = min(floor(f.length / 17), floor(mean + random(f.id, 876)))
      for (let i = 0; i < number; i++) {
        let id = 93713 + f.id * 100 + i
        let s = 4.27 + ((f.length - 15.19) * (i + 0.121 + 0.707 * random(id, 83))) / number
        if (walkers.has(f.link)) s = max(6.982, s)
        if (f.gate && abs(s - f.gate.where) < f.gate.stop + 1) s = f.gate.where - f.gate.stop - 1.36
        if (heroes && heroes.run === f && abs(heroes.s - s) < 8.1) continue
        const speed = min(
          sqrt(max(0, f.length - f.stop - s) * 4.33),
          f.speed * (0.399 + 0.489 * random(id, 371)),
        )
        drivers.push(driver(f, id, s, speed))
      }
    }
  }
  function bind(hero) {
    if (hero === heroes) return
    if (heroes) {
      heroes.removed = true
      const i = drivers.indexOf(heroes)
      if (i >= 0) drivers.splice(i, 1)
    }
    heroes = hero
    if (hero) {
      hero.removed = false
      drivers.push(hero)
    }
  }
  function simulate(t, viewer) {
    tick++
    for (let row of population) row.length = 0
    if (incidents.size) {
      for (let i = drivers.length - 1; i >= 0; i--) {
        const d = drivers[i]
        if (!d.hero && claimed(capitalKey(d.id))) {
          // No driver or junction reservation may outlive a car
          // that the rigid-body solver has taken off its route.
          d.removed = true
          drivers.splice(i, 1)
        }
      }
    }
    for (let d of drivers) population[d.run.id].push(d)
    requests.length = 0
    for (let row of locks) if (row.length) prune(row)
    walkers.advance(t, locks, population)
    hold.fill(null)
    for (let row of population) {
      if (!row.length) continue
      if (row.length > 1) row.sort(sorted)
      for (let car of row) {
        if (car.granted) continue
        if (wanted(car, t, walkers)) {
          if (!car.yieldTurn) car.pause += instant
          requests.push(car)
        }
        break
      }
    }
    requests.sort(priority)
    for (let d of requests) {
      let node = d.run.link.partner.ordinal
      const older = hold[node]
      if (older && overlap(older.choice.bend, d.choice.bend).end > -Infinity) continue
      if (canPass(d, population, locks)) allow(d, locks)
      else if (!older && !d.yieldTurn && d.pause > 0.72) {
        const q = population[d.choice.dest.id]
        if (!q.length || q[q.length - 1].s > 8.631) hold[node] = d
      }
    }
    for (let row of population) {
      let front = null
      for (let d of row) {
        const f = d.run,
          r = f.length - d.s
        let v0 = d.speed
        let target = f.speed * d.scale
        if (d.yieldTurn && d.granted && r > 0) target = min(target, 3.37)
        let free = Infinity,
          tail = 0
        if (r < -1) target = min(target, d.choice.dest.speed * d.scale)
        target = min(target, sqrt(5.681 * max(0, r - 1.63) + d.corner * d.corner))
        if (!d.granted) free = max(0, r - f.stop)
        const gate = f.gate
        const walker = roadClear(d, viewer)
        const arrival = d.arrival && d.visits === d.arrival.visit
        if (arrival) free = min(free, max(0, d.arrival.s - d.s))
        if (gate && !d.tGate) {
          const to = gate.where - d.s - gate.stop
          if (to < -0.13) d.tGate = true
          else if (
            gateClosed(t, gate.pass) ||
            // A briskly moving queue can still stop with its last car
            // astride the rails. Make sure there is a whole space on
            // the far side before leaving the stop line.
            (front && front.s < gate.where + gate.stop + spacing) ||
            d.s + walker < gate.where + gate.stop
          )
            free = min(free, max(0, to))
        }
        if (front) {
          const gap = max(0, front.s - d.s - spacing)
          if (free >= gap) {
            free = gap
            tail = front.speed
          }
        } else if (d.granted) {
          const q = population[d.choice.dest.id],
            leader = q[q.length - 1]
          if (leader) {
            const gap = max(0, leader.s + d.end - d.s - spacing)
            if (free >= gap) {
              free = gap
              tail = leader.speed
            }
          }
        }
        if (walker < free) {
          free = walker
          tail = 0
        }
        if (Number.isFinite(free)) {
          // Space for the nose and reaction time of a following vehicle.
          const follow = sqrt(free * 6.76 + (tail + 1.24) ** 2) - 1.24
          target = min(target, follow, 0.82 * free + tail)
        }
        let accel = clamp((target - v0) * 2.86, -5.689, 2.68 * d.scale)
        if (abs(target - v0) < 0.052) accel = (target - v0) / instant
        let velocity = max(0, v0 + instant * accel)
        let ds = min((v0 + velocity) * 0.5 * instant, free)
        if (ds + 1e-5 < v0 * instant && free === ds) velocity = min(velocity, ds / instant)
        if (arrival && free < 0.036 && d.arrival.s - d.s < 0.036 && velocity < 0.1) {
          ds = free
          velocity = 0
        }
        d.increment = ds
        d.oldSpeed = v0
        d.speed = velocity
        d.acceleration = (velocity - v0) / instant
        d.braked = d.acceleration < -0.943 ? 0.42 : max(0, d.braked - instant)
        d.brake = d.braked > 0 || velocity < 0.121
        d.s += ds
        d.travel += ds
        d.wait = velocity < 0.174 ? d.wait + instant : 0
        if (d.wait > 0) d.stopped += instant
        front = d
      }
    }
    for (let d of drivers)
      if (d.granted && d.s >= d.end) {
        d.s -= d.end
        d.last = d.choice
        d.run = d.choice.dest
        d.visits++
        next(d, population)
      }
  }
  function sync(t, viewer = null, hero = null) {
    bind(hero)
    if (!Number.isFinite(latest) || t < latest - 0.001 || t - latest > 2.12) reset(t)
    latest = t
    let floatTick = (t - birth) / instant
    while (tick < floatTick + 1e-8) simulate(birth + tick * instant, viewer)
    return clamp(1 + floatTick - tick)
  }
  return {
    drivers,
    walkers,
    network,
    reset,
    simulate,
    sync,
    bind,
    locks,
    population,
    commit: (d) => allow(d, locks),
  }
}
