import { strict as assert } from 'node:assert'
import { trafficControl, carProgress, instant } from '../src/borough/dispatch.js'
import { frameAt } from '../src/borough/routes.js'
import { crossingPose } from '../src/borough/footways/cross.js'
import { state } from '../src/borough/timing.js'
import { canWalk, signalId } from '../src/borough/semaphore.js'
import { hash } from '../src/land.js'
const seconds = +(process.argv[2] || 222)
const { floor, hypot, abs, max, min } = Math
const e = trafficControl(undefined, +(process.argv[3] || 1))
const { walkers } = e
const count = walkers.parties.reduce((n, q) => n + q.actors.length, 0)
let positions = 0,
  passes = 0,
  onRed = 0,
  blocks = 0,
  encounters = 0,
  minGap = 100,
  inside = 0,
  slow = 0,
  wait = 0,
  separation = 100,
  fast = 0,
  carSamples = 0
let worst = null,
  waiter
const streets = new Set(),
  old = new Map(),
  active = new Map()
function sample(time, frac) {
  let grid = new Map()
  for (let q of walkers.parties) {
    const arm = q.leg.arm
    if (q.walking) {
      if (active.get(q) !== q.leave) {
        if (!canWalk(arm, q.leave)) onRed++
        passes++
        active.set(q, q.leave)
        streets.add(signalId(arm))
      }
      if (time < q.clear && time > q.leave + 0.05 && !walkers.has(arm)) slow++
    } else if (time - q.arrival > wait) {
      wait = time - q.arrival
      waiter = [q.circuit.n.id, q.order, q.arrival, time, arm.edge.type, signalId(arm)]
    }
    let prev
    for (let k = 0; k < q.actors.length; k++) {
      const pose = crossingPose(q, time, k)
      const { x, z, actor, speed, at } = pose
      if (![x, z, pose.a, speed, at].every(Number.isFinite)) throw Error('non-finite')
      if (at > 0.981 + k * 1.064 && at < q.leg.across - 0.716 + k * 1.064) {
        if (arm.junction.signal && state(arm, time) !== 0) blocks++
      }
      if (prev) separation = min(separation, hypot(x - prev.x, z - prev.z))
      prev = pose
      const prior = old.get(actor)
      if (prior) fast = max(fast, hypot(x - prior.x, z - prior.z) / (instant * 0.5))
      old.set(actor, pose)
      const key = floor(x / 6) + floor(z / 6) * 1024
      if (!grid.has(key)) grid.set(key, [])
      grid.get(key).push(pose)
      positions++
    }
  }
  for (let d of e.drivers) {
    const { p, v } = frameAt(d, carProgress(d, frac))
    carSamples++
    const key = floor(p[0] / 6) + floor(p[1] / 6) * 1024
    for (let j = key - 1024; j <= key + 1024; j += 1024)
      for (let i = j - 1; i <= j + 1; i++) {
        const neighbours = grid.get(i)
        if (!neighbours) continue
        for (let h of neighbours) {
          const dx = p[0] - h.x,
            dz = p[1] - h.z
          const ahead = abs(dx * v[0] + dz * v[1]),
            side = abs(dz * v[0] - dx * v[1])
          const clear = hypot(max(0, ahead - 2.572), max(0, side - 1.114))
          if (clear < 0.269) inside++
          if (clear < minGap) {
            const c = h.group
            minGap = clear
            worst = {
              d: d.id,
              t: time,
              node: c.circuit.n.id,
              point: [h.x, h.z],
              at: h.at,
              p,
              v,
              side,
              ahead,
              speed: d.speed,
              leg: c.order,
              age: time - c.leave,
              link: d.run.link.edge.index,
              dest: d.choice.dest.link.edge.index,
            }
          }
          encounters++
        }
      }
  }
}
console.time('run')
for (let k = 0; k < 36; k++) {
  const reset = hash(k, 791) * 633.277
  e.reset(reset)
  old.clear()
  for (let i = 0; i < (k ? 17 : seconds * 10); i++) {
    const t = reset + instant * i
    e.simulate(t)
    sample(t, 0)
    sample(t + instant * 0.5, 0.5)
  }
}
console.timeEnd('run')
console.log({
  count,
  positions,
  carSamples,
  passes,
  streets: streets.size,
  onRed,
  blocks,
  encounters,
  inside,
  minGap,
  slow,
  separation,
  wait,
  waiter,
  fast,
  worst,
})
assert(positions > 1e5 && encounters > 5e4 && passes > 2e3)
assert(minGap > 0.27 && inside === 0 && onRed === 0 && blocks === 0)
assert(separation > 0.606 && fast < 1.79 && slow === 0)
