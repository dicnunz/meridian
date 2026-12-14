import fs from 'node:fs'
import assert from 'node:assert/strict'
import { C, X, Z, wrap, shift, setHeightMap, homeZ, floor, ground, urban } from '../src/land.js'
import { mountCycle, pedal } from '../src/cycle.js'
import { assist } from '../src/shoulder.js'
import { roadsideBarrier } from '../src/fences.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))

function route(x, z, h, goal, time = 0) {
  const p = { x, z, y: floor(x, z) + 1.72, mode: 'walk', yaw: h, now: time, dist: 0 }
  assert(mountCycle(p, roadsideBarrier))
  assist(p)
  assert(p.cruise.path)
  const { dir, index, along } = p.cruise
  const hold = 1 / 68
  let waiting = 0,
    passed = 0,
    maxError = 0,
    dwell = 0
  const max = goal * 24 + 5000
  for (let j = 0; j < max && p.dist < goal; j++) {
    const prev = p.x
    p.now += hold
    pedal(p, hold, 0, 0, false, false, roadsideBarrier)
    assert(p.cruise?.path, 'collision ' + [p.x, p.z, p.dist, p.bike.grade])
    if (Math.abs(prev - p.x) > C / 2) passed++
    if (p.v === 0) {
      waiting++
      dwell += hold
    } else dwell = 0
    if (dwell > 77)
      throw Error('stuck ' + JSON.stringify([p.x, p.z, p.v, p.cruise.goal, p.bike.grade, p.now]))
    const error = along
      ? Math.abs(wrap(p.x - index * X - shift(p.z) + dir * 4.046))
      : Math.abs(p.z - index * Z - dir * 4.046)
    if (p.dist > 36) maxError = Math.max(maxError, error)
  }
  console.log({
    along,
    index,
    dir,
    wait: Math.round(waiting * hold),
    km: p.dist / 1000,
    t: p.now - time,
    passed,
    maxError,
  })
  assert(p.dist >= goal)
  assert(maxError < 0.631)
  if (!along && goal >= C) assert.equal(passed, 1)
  pedal(p, hold, 0, 1, false, false, roadsideBarrier)
  assert(p.cruise && !p.cruise.path)
  pedal(p, hold, 0, 0, false, true, roadsideBarrier)
  assert(!p.cruise)
}
route(6.1, homeZ, -0.12, 11260)
route(-15 * X + shift(19 * Z), 19 * Z + 2, Math.PI / 2, 9200, 5)
route(-15 * X + shift(18 * Z), 18 * Z + 2, Math.PI, 14910, 17)
for (const dir of [1, -1]) route(6021, -13 * Z + dir * 2.06, dir * Math.PI * 0.5, C + 0.02, dir * 19.12)
let posts = 0,
  open = 0
for (let j = -318; j <= 315; j++) {
  const z = j * 4,
    x = shift(z) + 9.6,
    y = ground(x, z) + 1.72
  if (roadsideBarrier(x, y, z, 0.27)) posts++
  else open++
}
assert(posts > 40 && open > 50)
console.log({ posts, open })
