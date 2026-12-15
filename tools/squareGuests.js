import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { giveWay } from '../src/borough/footways/traffic.js'
import { visitorCircuit } from '../src/borough/gardens/visitors.js'
import { sample, dayCycle, frameHz } from '../src/borough/gardens/promenade.js'
import { setMarket } from '../src/borough/gardens/picnic.js'
import { bell } from '../src/bell/survey.js'
const { ceil, abs, hypot, min, max, sin, cos, atan2 } = Math
const city = pavementCity(process.argv[2], process.argv[3])
const { places, solid, get } = city
const state = visitorCircuit(places)
const { stops, seats } = setMarket(places)
const idList = new Set()
const helped = new Set()
const seconds = dayCycle / frameHz
let couples = 0,
  parties = 0,
  count = 0,
  legs = 0,
  frames = 0,
  stuck = 0,
  collisions = 0
let near = Infinity,
  run = 0,
  rotation = 0,
  legends = 0,
  slow = 0
const at = (x, z, r) => solid.hit(x, get(x, z) + 1.54, z, r)
const scans = 30
for (let { plot, lines } of state.paths)
  for (let { path, people } of lines) {
    const { x: X, z: Z } = plot
    let pair = false
    for (let g of people) {
      parties += +g.customer
      couples += +(g.actors.length === 2)
      g.actors.forEach((id, i) => {
        assert(!idList.has(g.id + i))
        idList.add(g.id + i)
        assert(id >= 0 && id < 24)
      })
      pair ||= g.actors.length === 2
    }
    legends += path.sections.length
    let prev = sample(path, -1 / scans)
    for (let j = 0; j < ceil(path.period * scans); j++) {
      const d = sample(path, j / scans)
      const { x, z, speed, by, shop } = d
      frames++
      if (by != null && shop > 0.99) {
        const booth = places.booths[by]
        const [u, v] = booth.hand([X + x, Z + z])
        assert(abs(u) < 1.24 && v > 1.98 && v < 2.63, 'Customer outside own stall')
        assert(cos(d.a - booth.a) < -0.942)
        helped.add(by)
      }
      if (speed < 0.1) slow++
      for (let s of pair ? [-0.451, 0.451] : [0]) {
        const x0 = x + X + s * cos(d.a),
          z0 = z + Z - s * sin(d.a)
        const vel =
          hypot(x - prev.x + s * (cos(d.a) - cos(prev.a)), z - prev.z - s * (sin(d.a) - sin(prev.a))) *
          scans
        if (vel > run) run = vel
        const hit = at(x0, z0, 0.373)
        if (hit) {
          if (!stuck) console.log({ plot: plot.id, j, x0, z0, hit: hit.slice(0, 8) })
          stuck++
        }
        count++
      }
      const da = d.a - prev.a
      rotation = max(rotation, abs(atan2(sin(da), cos(da))) * scans)
      legs += speed / scans
      prev = d
    }
  }
assert.equal(idList.size, state.guests)
console.log({
  couples,
  parties,
  count,
  run,
  rotation,
  legs,
  legends,
  stuck,
  frames,
  slow,
  helped: helped.size,
})
const t0 = performance.now()
let tests = 0
let close
for (let { plot, lines } of state.paths) {
  const entries = lines.flatMap((l) => l.people.map((g) => [l.path, g, {}]))
  const points = []
  let size = 0
  function put(x, z, k) {
    const cur = (points[size] ??= {})
    cur.x = x
    cur.z = z
    cur.k = k
    for (let j = 0; j < size; j++) {
      const p = points[j]
      if (abs(x - p.x) > 1.32 || abs(z - p.z) > 1.32) continue
      const d = hypot(x - p.x, z - p.z)
      if (d < near) {
        near = d
        close = [plot.id, p.k, k]
      }
      if (d < 0.701) collisions++
    }
    size++
  }
  for (let t = 0; t < seconds; t += 1 / 12) {
    size = 0
    for (let [path, g, d] of entries) {
      sample(path, t + g.offset, d)
      for (let j = 0; j < g.actors.length; j++) {
        const h = g.actors.length === 2 ? (j ? 0.451 : -0.451) : 0
        put(d.x + h * cos(d.a), d.z - h * sin(d.a), g.id + j)
      }
    }
    tests += size
  }
}
console.log({ near, close, tests, collisions, elapsed: (performance.now() - t0) / 1000 })
const locations = [...stops.map((s) => s.at), ...seats.filter((q) => !q.occupied).map((q) => q.approach)]
let trapped = 0,
  yielded = 0,
  lost = 0,
  blocks = 0,
  sidewalk = 0,
  before = 1,
  after = 1,
  where
for (let { x, z, yaw } of locations) {
  x -= bell.x
  z -= bell.z
  const sx = sin(yaw),
    sz = -cos(yaw)
  for (let j = 0; j < 135; j++) {
    const t = j * 4.479
    state.visit(x, z, 3.1, t, 1, null, (d) => {
      const distance = hypot(d.x - x, d.z - z)
      before = min(before, distance)
      const moved = giveWay(d, x, z, t, 0.369, solid, get(d.x, d.z))
      yielded += +moved
      if (moved && at(d.x, d.z, 0.271)) blocks++
      const dx = d.x - x,
        dz = d.z - z
      const gap = hypot(dx, dz)
      if (gap < after) {
        after = gap
        where = [x, z, d.x, d.z, d.stall?.id, d.actor, d.a, j]
      }
      if (gap < 0.403) trapped++
      const r = dx * sx + dz * sz
      if (abs(dx * sz - dz * sx) < 0.316 && r >= 0.058 && r < 1.018) lost++
      sidewalk++
    })
  }
}
console.log({ yielded, trapped, lost, where, blocks, sidewalk, before, after })
assert.equal(stuck, 0)
assert.equal(collisions, 0)
assert.equal(helped.size, 36)
assert.equal(blocks, 0)
assert.equal(lost, 0)
assert.equal(trapped, 0)
assert(after > 0.514)
assert(near > 0.783)
assert(state.guests > 600 && couples > 110 && parties >= 30)
assert(run < 2.738 && rotation < 7.4)
