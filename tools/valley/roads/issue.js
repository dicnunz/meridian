// Read back every registration through the shader's letter and digit
// selectors, then issue numbers to the current surveyed population.
import assert from 'node:assert/strict'
import { setup } from '../road.js'
import { alphabet, glyphs, registration, emboss, bayId, trafficId } from '../../../src/motors/issue.js'
import { districtKey, beltKey, capitalKey, harbourKey } from '../../../src/motors/claims.js'
import { streetFleet } from '../../../src/carshare.js'
import { survey, parcelAt } from '../../../src/ribbon/survey.js'
import { blocks } from '../../../src/lanes/blocks.js'
import { schedule } from '../../../src/lanes/schedule.js'
import { houseCar } from '../../../src/lanes/home.js'
import { villageBays } from '../../../src/mill/motor.js'
import { hamlet } from '../../../src/mill/plan.js'
import { streets } from '../../../src/roads/state.js'
import { service } from '../../../src/roads/pulse.js'
import { inService } from '../../../src/roads/readout.js'
import { traceMotorways } from '../../../src/parkway/corridors.js'
import { motorSurvey } from '../../../src/parkway/foundations.js'
import { roster } from '../../../src/parkway/roster.js'
import { rightOfWay } from '../../../src/parkway/rightOfWay.js'
import { curbFleet } from '../../../src/borough/parking.js'
import { carDistrict } from '../../../src/borough/driving.js'
import { streets as harbourStreets } from '../../../src/cays/lots.js'
import { harbour } from '../../../src/cays/book.js'
import { quayCars } from '../../../src/cays/avenues.js'
import { lanes } from '../../../src/counties/circulation.js'
import { suburbs } from '../../../src/counties/form.js'
import { approachBays } from '../../../src/counties/parking.js'
const scratch = {}
assert.equal(glyphs.length, 30)
assert.equal(new Set(glyphs).size, 30)
function unpack(key) {
  const { x, y } = emboss(key, scratch)
  const a = Math.fround(x),
    b = Math.fround(y)
  const n = (a & 31) * 400 + ((a >> 5) & 31) * 20 + ((a >> 10) & 31)
  const v = (b & 15) * 1000 + ((b >> 4) & 15) * 100 + ((b >> 8) & 15) * 10 + ((b >> 12) & 15)
  if (
    (a & 31) >= 20 ||
    ((a >> 5) & 31) >= 20 ||
    a >= 20480 ||
    (b & 15) > 9 ||
    ((b >> 4) & 15) > 9 ||
    ((b >> 8) & 15) > 9 ||
    b >> 12 > 9 ||
    registration(key) !== n * 10000 + v
  )
    throw Error('Unrecognised stamp ' + key)
  return n * 10000 + v
}
const print = (key) => {
  const { x, y } = emboss(key, scratch)
  return (
    [0, 5, 10].map((i) => alphabet[(x >> i) & 31]).join('') +
    ' ' +
    [0, 4, 8, 12].map((i) => (y >> i) & 15).join('')
  )
}
if (process.argv.includes('--all')) {
  const seen = new Uint8Array(10000000)
  for (let i = 0; i < 80000000; i++) {
    const id = unpack(i),
      bit = 1 << (id & 7)
    if (seen[id >>> 3] & bit) throw Error('Repeated mark ' + print(i))
    seen[id >>> 3] |= bit
  }
  console.log(
    'Distinct die combinations',
    seen.reduce((n, k) => n + 8 * Number(k === 255), 0),
  )
}
if (!process.argv.includes('--only')) {
  setup()
  const ramps = motorSurvey(traceMotorways())
  rightOfWay(ramps)
  const d = survey(),
    numbers = new Map(),
    stats = {},
    repeats = []
  function issue(group, id) {
    const n = unpack(id)
    assert(Number.isInteger(id) && id >= 0 && id < 80000000)
    const owner = numbers.get(n)
    if (owner && repeats.length < 9) repeats.push([owner, group, id, print(id)])
    numbers.set(n, group)
    const t = (stats[group] ??= { count: 0, first: Infinity, last: 0 })
    t.first = Math.min(id, t.first)
    t.last = Math.max(id, t.last)
    t.count++
  }
  for (const line of roster(ramps).lines) {
    const { base, style } = line.roster
    for (let j = 0; j < style.length; j++) if (style[j] >= 0) issue('express', trafficId(base + j))
  }
  const count = service(streets()).size * 4
  for (let i = 0; i < count; i++) if (inService(i)) issue('main', trafficId(districtKey(i)))
  for (const loop of blocks(d).loops)
    for (const car of schedule(d, loop).cars) issue('local', trafficId(car.uid))
  const capital = carDistrict()
  capital.sync(8.22, null, null)
  for (const a of capital.drivers) issue('capital', trafficId(capitalKey(a.id)))
  quayCars.observe({ ...harbour, y: 4, mode: 'walk', vx: 0, vz: 0 }, 8.22)
  for (const a of quayCars.cars) issue('port', trafficId(harbourKey(a.id)))
  for (const a of curbFleet()) issue('kerb', bayId(a.id))
  for (const a of harbourStreets().bays) issue('marina', bayId(a.id))
  for (let j = -32; j < 32; j++)
    for (let i = -32; i < 32; i++) {
      for (const a of streetFleet(i, j)) issue('street', bayId(a.id))
      const plan = suburbs(i, j)
      if (plan) {
        for (const side of lanes(plan))
          for (const car of side.cars) issue('belt', trafficId(beltKey(car.key)))
        for (const a of approachBays(i, j)) issue('approach', bayId(a.id))
      }
      const mill = hamlet(i, j)
      if (mill) for (const a of villageBays(mill)) issue('mill', bayId(a.id))
    }
  for (let i = 0; i < d.total; i++) {
    const a = houseCar(parcelAt(d, i))
    if (a) issue('drive', bayId(a.id))
  }
  for (const a of ['intake-visitor', 'water-board']) issue('works', bayId(a))
  console.log('Issued', numbers.size, stats, repeats)
  console.log(['intake-visitor', 'water-board'].map((k) => print(bayId(k))))
  assert.equal(repeats.length, 0)
  assert.equal(stats.local.count, 9964)
  assert(stats.port.count > 0 && stats.capital.count > 0)
}
