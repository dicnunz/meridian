import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bell } from '../src/bell/survey.js'
import { setHeightMap } from '../src/land.js'
import { cityNetwork } from '../src/borough/network.js'
import { streetPlan } from '../src/borough/streetPlan.js'
import {
  signals,
  signalId,
  boxTime,
  interval,
  callStatus,
  crossingReserved,
} from '../src/borough/semaphore.js'
import { changeService, state } from '../src/borough/timing.js'
import { clearance } from '../src/borough/space.js'
import {
  findPost,
  publicCrossings,
  crossingAction,
  requestPost,
  nextWindow,
} from '../src/borough/walkCall.js'
import { trafficControl } from '../src/borough/dispatch.js'
import { cityRoutes } from '../src/borough/routes.js'
import { hash } from '../src/land.js'
import { add } from '../src/borough/axis.js'
setHeightMap(readFileSync(process.argv[2]))
const city = cityNetwork(),
  lights = signals()
const plan = streetPlan((x, z, h) => h, clearance(), lights)
publicCrossings(plan)
let clicks = 0,
  readings = 0,
  longest = 0,
  waiting = 0,
  windows = 0,
  wrong = 0,
  expired = 0
for (let { l, pair } of plan.crossings) {
  const k = signalId(l) * 4,
    len = boxTime(l)
  for (let [x, h, z, a] of pair) {
    const [u, v] = add([x, z], [Math.sin(a), Math.cos(a)], 0.621)
    let p = { x: u + bell.x, y: h + 1.72, z: v + bell.z, mode: 'walk', now: 0 }
    const q = findPost(p)
    assert(q && q.l === l)
    const t = (p.now = 17.63 + hash(x * 256, z * 256, 87) * 21)
    delete l.call
    const act = crossingAction(p)
    assert.equal(act.label, 'Request crossing')
    act.use()
    const r = l.call
    assert(r && r.issued === t)
    assert.equal(requestPost(q, t + 0.003), r)
    lights.update(t)
    assert.equal(callStatus(l, t), lights.info[k + 3] >> 1)
    assert(crossingAction(p).label !== 'Request crossing')
    clicks++
    for (let delta of [0.012, 0.287, 0.52, 1.67, 2.31, 4.96, 6.06]) {
      p.now = r.at + delta
      lights.update(p.now)
      assert.equal(callStatus(l, p.now), lights.info[k + 3] >> 1)
      if (p.now >= r.until) continue
      assert.equal(lights.info[k], 0)
      assert(crossingReserved(l, p.now))
      const action = crossingAction(p).label
      if ((lights.info[k + 1] === 2) !== action.startsWith('Walk · ')) wrong++
      readings++
    }
    p.now = r.until + 0.001
    lights.update(p.now)
    assert.equal(lights.info[k + 3] >> 1, 0)
    assert.equal(crossingAction(p).label, 'Request crossing')
  }
  for (let i = 0; i < 93; i++) {
    const t = i * 1.813 - 0.66
    const r = nextWindow(l, t)
    if (!r) {
      if (expired++ < 4) console.log('No window', l.edge.index, l.edge.type, t)
      continue
    }
    assert(r.at <= t + 104.121 && r.at >= t - 0.0001)
    assert.equal(state(l, r.at), 0)
    assert(interval(l, r.at) >= len)
    for (let s = 0; s < len - 0.001; s += 0.311) assert.equal(state(l, r.at + s), 0)
    longest = Math.max(longest, r.at - t)
    waiting += r.at - t
    windows++
  }
  delete l.call
}
console.log({ clicks, readings, windows, longest, mean: waiting / windows, wrong, expired })
assert.equal(expired, 0)
assert.equal(wrong, 0)
let calls = 0,
  restricted = 0,
  held = 0
const net = cityRoutes()
const world = trafficControl(net)
let prior = new Set()
world.reset(0)
const selected = plan.crossings.filter(
  ({ l }) => Math.abs(l.junction.p[0]) < 529 && Math.abs(l.junction.p[1]) < 467,
)
for (let i = 0; i < 1550; i++) {
  const t = i * 0.1
  if (i % 12 === 0) {
    // High demand. Keep making simultaneous calls on different streets.
    for (let j = 0; j < 7; j++) {
      let { l, pair } = selected[(j * 6 + i) % selected.length]
      if (!l.call || l.call.until < t) {
        requestPost({ l }, t)
        calls++
      }
    }
  }
  world.simulate(t)
  const next = new Set()
  for (let d of world.drivers) {
    if (d.granted) next.add(d)
    if (!crossingReserved(d.run.link.back, t) && !crossingReserved(d.choice.dest.link, t)) continue
    restricted++
    if (!prior.has(d) && d.granted) throw Error('Sent a turning car into active walk phase')
    if (!d.granted && d.run.length - d.s - d.run.stop < 0.14) held++
  }
  prior = next
}
console.log({ calls, restricted, held })
assert(held > 80)
changeService(22.1)
for (let { l } of selected) assert(!callStatus(l, 155))
