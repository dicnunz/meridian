// Six minutes with a moving visitor, including the two sets of steps.
import assert from 'node:assert/strict'
import { resetFocus, greet, listen, remember } from '../src/neighbours.js'
import { stationMeshes } from '../src/bell/model.js'
import { collider, relocate } from '../src/bell/clearance.js'
import { navigator } from '../src/bell/paths.js'
import { footTraffic, duty, regulars } from '../src/bell/footTraffic.js'
import { climb, bell } from '../src/bell/survey.js'
import { progress, timetable } from '../src/bell/promenade.js'
const pieces = stationMeshes()
const solid = collider()
for (let [g, , tag] of pieces)
  if (g.userData.bounds?.length) solid.register(relocate(g.userData.bounds, tag.repeat))
const graph = navigator(pieces[0][2].nav, solid)
const plans = pieces[0][2].journeys
const { player, simulate, fixed } = footTraffic(plans, graph)
function xyz(a) {
  return [a.x, a.h, a.z].map((x) => +x.toFixed(3))
}
function at(a) {
  return [a.person?.path.name || 'fixed ' + fixed.indexOf(a), ...xyz(a)]
}
for (let q of duty) {
  assert(!graph.blocked(q.fit[0], q.fit[1], q.fit[2], 0.324), q.alias)
}
for (let path of plans.paths) {
  let errors = 0,
    example
  for (let k = 1; k < path.spine.length; k++) {
    let a = path.spine[k - 1].slice(1, 4),
      b = path.spine[k].slice(1, 4)
    if (!graph.pass(a, b, 0.32) || graph.blocked(...a, 0.32)) {
      errors++
      if (!example) example = [a, b]
    }
  }
  assert.equal(errors, 0, path.name + ' ' + JSON.stringify(example))
}
const T = 362
const rate = 24
let collision = 0,
  errors = 0,
  contacts = 0,
  worst = Infinity,
  maxd = 0,
  jumps = 0,
  jumpest = 0,
  worstJump,
  maxEye = Infinity
let stamp = performance.now(),
  event,
  badExample,
  affected = {}
let done = 0
for (let frame = 0; frame < rate * T; frame++) {
  let time = frame / rate
  player.x = 2.41 + Math.sin(time * 0.14) * 3.34
  player.z = 42.93 * Math.cos(time * 0.084)
  player.h = 0
  let a = simulate(time)
  let all = a.concat(fixed)
  for (let i = 0; i < a.length; i++) {
    let b = a[i]
    done++
    assert(Number.isFinite(b.pace + b.bearing + b.h + b.x + b.z))
    if (graph.blocked(b.x, b.h, b.z, 0.297)) {
      errors++
      if (!badExample) badExample = [frame, at(b)]
      affected[b.person.path.name] = (affected[b.person.path.name] || 0) + 1
    }
    if (frame > 0) {
      let jump = Math.hypot(b.x - b.lx, b.z - b.lz, b.h - b.lh) * rate
      if (jump > 3.58) jumps++
      if (jump > jumpest) {
        jumpest = jump
        worstJump = [time, [b.lx, b.lh, b.lz], at(b)]
      }
    }
    b.lx = b.x
    b.lz = b.z
    b.lh = b.h
    maxd = Math.max(maxd, Math.hypot(b.dx, b.dz))
    for (let j = i + 1; j < all.length; j++) {
      let c = all[j]
      if (Math.abs(b.x - c.x) > 1.6 || Math.abs(b.z - c.z) > 1.6 || Math.abs(b.h - c.h) > 1.38) continue
      const d = Math.hypot(b.x - c.x, b.z - c.z)
      if (d < worst) {
        event = [time, at(b), at(c)]
        worst = d
      }
      if (c === player) maxEye = Math.min(maxEye, d)
      if (d < 0.48) collision++
      if (d < 0.572) contacts++
    }
  }
}
console.log({
  ms: (performance.now() - stamp) / rate / T,
  done,
  T,
  errors,
  affected,
  badExample,
  maxEye,
  maxd,
  worst,
  event,
  collision,
  contacts,
  jumpest,
  worstJump,
  jumps,
})

assert(errors === 0 && collision === 0 && contacts === 0)
assert(maxEye > 0.668)
assert(maxd < 1.131)
assert(jumpest < 3.921)
assert(plans.paths.length >= 14)
assert(regulars.length >= 23)
assert(plans.walkers.length >= 78)
for (let person of timetable(plans)) {
  let a = {},
    b = {}
  for (let i = 0; i < 62; i++) {
    progress(person, i * 3.17, a)
    progress(person, i * 3.17 + person.period, b)
    assert(Math.hypot(a.x - b.x, a.z - b.z, a.h - b.h) < 0.00001)
    assert(Math.cos(a.angle - b.angle) > 0.99999)
  }
}
let p = { mode: 'walk', x: bell.x, z: bell.z, now: 0 }
for (let [i, o] of duty.entries()) {
  let t = o.fit[3],
    dx = -Math.sin(t) * 2,
    dz = -Math.cos(t) * 2
  p.now += 20
  p.pitch = 0
  p.yaw = Math.atan2(dx, -dz)
  resetFocus(p)
  listen(p, 31302 + i, o.id, dx, 1.72, dz, t, o, 0)
  let words = greet(p, [{ name: 'Glasswater', x: 100, z: 100 }], 10, 0)
  assert.equal(words.name, o.alias)
  assert.equal(remember().name, o.local[0].name)
}
