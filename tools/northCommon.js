import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { Vector3 } from 'three'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { keeper, striker, playerBones, roadRunner } from '../src/borough/gardens/shirts.js'
import {
  stands,
  pitchMesh,
  ovalMesh,
  netMesh,
  endLine,
  penalty,
  goal,
  crossbar,
} from '../src/borough/gardens/grounds.js'
import {
  size,
  goalEnd,
  attempt,
  advanceShot,
  boxTime,
  opposition,
  anticipate,
  fieldPractice,
} from '../src/borough/gardens/penalty.js'
import { raisedGround } from '../src/borough/gardens/raised.js'
import { league } from '../src/borough/gardens/uniform.js'
import { citizen } from '../src/figure.js'
const { abs, hypot, min, max } = Math
globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
let seed = 78612994
const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const site = places.pitch
const { s } = site
const surface = raisedGround(places)
for (let [k, f] of Object.entries({ ...stands, netMesh, pitchMesh, ovalMesh }))
  measure((b, t) => f(b, t, site), 3, k === 'pitchMesh' ? [1300, 4900, 15100] : [716, 4399, 4819], k)
let hits = 0,
  tests = 0,
  off = 0,
  net = 0,
  goals = 0,
  tips = 0,
  bar = 0,
  stops = 0,
  rolled = 0
let lanes = 0,
  obstacles = 0,
  turn = 0,
  area = 0
for (let lane of site.lanes) {
  let first = lane.at(0)
  for (let d = 0; d < lane.length; d += 0.0711) {
    const [u, v] = lane.at(d),
      [a, b] = lane.at(d + 0.239)
    const [x, z] = s.world(u, v),
      y = surface(x, z, get(x, z))
    const len = hypot(u - a, v - b)
    assert(abs(len - 0.239) < 0.002, len)
    if (solid.hit(x, y + 1.71, z, 0.32)) obstacles++
    lanes++
  }
  assert(hypot(...lane.at(lane.length).map((n, i) => n - first[i])) < 0.002)
}
console.log('lane sweeps', lanes, obstacles, 'obstructions')
assert(!obstacles)
const m = playerBones(),
  to = new Vector3()
let smallest = 1,
  maxSpeed = 0,
  prev = 0,
  prevh = 0
for (let n = 0; n < 1600; n++) {
  const x = 2 * r() - 1,
    y = r() * 2 - 1
  for (let t = -0.429; t < 2.61; t += 0.01) {
    const pose = keeper(m, t, { x, y, start: 0 }, 0)
    const d = hypot(pose.u - prev, pose.h - prevh)
    if (t > -0.426) maxSpeed = max(maxSpeed, d * 100)
    prev = pose.u
    prevh = pose.h
    smallest = min(smallest, ...[2, 5, 8, 11, 14].map((i) => m[i].elements[13]))
  }
  const run = striker(m, 0, x, n)
  const toe = to.set(0, -0.026, 0.198).applyMatrix4(m[5])
  const dist = hypot(run.u - toe.x, toe.y - size, run.v + toe.z)
  assert(dist < 0.143 && dist > 0.041, dist)
  roadRunner(m, n / 12, n / 120, 2 + r() * 3.6, r())
  for (let x of m) assert(x.elements.every(Number.isFinite))
}
console.log({ smallest, maxSpeed })
assert(smallest > 0.03 && maxSpeed < 18)
for (let number of [1, 7, 9])
  for (let level = 0; level <= 2; level++) {
    const g = citizen(number + 4, level, false, league({ jacket: 0x2f4b5a, pants: 0x3e4d48 }, number))
    assert(g.index.count > 0)
    for (let a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite), number)
  }
for (let e of [-1, 1]) {
  const end = goalEnd(site, e)
  for (let i = 0; i < 54; i++) {
    const clock = 113.73 * i
    const a = fieldPractice(end, clock)
    let b = fieldPractice(end, clock - 1.59)
    for (let j = 0; j < 9; j++) b = fieldPractice(end, clock + (j - 8) * 0.143, b)
    assert.deepEqual(a.ball, b.ball)
  }
  for (let u = -3.6; u <= 3.6; u += 0.07) {
    assert(abs(end.base(u, 11)) < 0.002)
    for (let v = -4.358; v <= 10.567; v += 0.073) {
      const [x, z] = s.world(e * (endLine - penalty + v), e * u)
      const y = surface(x, z, get(x, z))
      assert(!solid.hit(x, y + 1.71, z, 0.243), [x, y, z])
      assert(abs(y - end.base(u, v) - end.y - s.y) < 0.002)
      area++
    }
  }
  for (let k = 0; k < 1355; k++) {
    const aim = k % 3 ? opposition(r) : { x: r() * 2 - 1, y: r() * 2 - 1, power: r(), bend: r() * 2 - 1 }
    const dive = k % 2 ? anticipate(aim, r) : { x: aim.x, y: aim.y, start: r() * 0.159 - 0.117 }
    const q = advanceShot(attempt(end, aim, dive), boxTime)
    assert(Object.values(q.ball).every(Number.isFinite))
    if (k % 6 === 1)
      for (let rate of [24, 31, 60, 90, 107, 144]) {
        const b = attempt(end, aim, dive)
        for (let i = -25; i / rate <= boxTime; i++) advanceShot(b, i / rate)
        advanceShot(b, boxTime)
        assert.deepEqual(b.events, q.events)
        assert.deepEqual(b.ball, q.ball)
        assert.equal(b.goal, q.goal)
        hits++
      }
    if (q.goal) {
      goals++
      assert(q.cross && q.cross.h < crossbar && abs(q.cross.u) < goal)
      assert(!q.out)
    }
    if (q.out) off++
    if (q.net) net++
    if (q.touch) tips++
    if (q.post) bar++
    if (q.touch && !q.goal) stops++
    if (q.bounces) rolled++
    tests++
  }
}
console.log({ area, hits, tests, off, net, goals, tips, bar, stops, rolled })
assert(tests > 2600 && stops > 540 && net > 650 && bar >= 41 && goals >= 790)
