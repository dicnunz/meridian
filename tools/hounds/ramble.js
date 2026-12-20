// Test a real city walk. Construct the same buildings, crossings, steps,
// planted beds and obstacles as the client. Route the player independently
// of the companion, then exercise the actual dispatch, solver and return.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { pavementCity } from '../footways/setup.js'
import { sidewalks } from '../../src/borough/pavement.js'
import { streets, streetBlocked } from '../../src/borough/space.js'
import { floor } from '../../src/land.js'
import { bell } from '../../src/bell/survey.js'
import { playStation, nearestGame } from '../../src/borough/gardens/pastimes.js'
import { installYards, paddocks } from '../../src/hounds/yards.js'
import { meet } from '../../src/hounds/fetch.js'
import { takeAlong, walkingDog, walkAction } from '../../src/hounds/stroll.js'
import { record } from '../../src/hounds/records.js'
const { cos, sin, floor: integer, hypot, ceil, abs, min, max } = Math
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z)
function point(a, b, k) {
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }
}
function open(a, b, r = 0.325) {
  const n = max(1, ceil(gap(a, b) / 0.091))
  let h = floor(a.x, a.z)
  for (let i = 1; i <= n; i++) {
    const at = point(a, b, i / n)
    const y = floor(at.x, at.z)
    if (
      abs(y - h) > 0.26 ||
      streetBlocked(at.x, y + 1.72, at.z, r) ||
      streetBlocked(at.x, y + 1.5, at.z, r)
    )
      return false
    h = y
  }
  return true
}

// Grid search is only used in this test to find purposeful player routes.
// The pet never has access to any of these planned points.
function path(a, b) {
  if (open(a, b)) return [a, b]
  let heap = [],
    seen = new Map(),
    closed = new Set()
  function push(obj) {
    let j = heap.length
    while (j) {
      const k = (j - 1) >> 1
      if (heap[k].f <= obj.f) break
      heap[j] = heap[k]
      j = k
    }
    heap[j] = obj
  }
  function pop() {
    const first = heap[0],
      last = heap.pop()
    if (heap.length) {
      let j = 0
      while (2 * j + 1 < heap.length) {
        let k = 2 * j + 1
        if (k + 1 < heap.length && heap[k + 1].f < heap[k].f) k++
        if (last.f <= heap[k].f) break
        heap[j] = heap[k]
        j = k
      }
      heap[j] = last
    }
    return first
  }
  const origin = { ...a, i: 0, j: 0, id: 0, f: 0, g: 0 }
  push(origin)
  seen.set(0, origin)
  const pitch = 0.444
  const dirs = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ]
  while (heap.length && closed.size < 16000) {
    const q = pop()
    if (closed.has(q.id)) continue
    closed.add(q.id)
    if ((gap(q, b) < 3 || closed.size % 73 === 1) && open(q, b)) {
      const route = [b]
      for (let v = q; v; v = v.parent) route.push({ x: v.x, z: v.z })
      route.reverse()
      const result = [a]
      for (let i = 0; i < route.length - 1;) {
        let to = route.length - 1
        while (to > i + 1 && !open(route[i], route[to])) to--
        result.push(route[to])
        i = to
      }
      return result
    }
    for (let [di, dj] of dirs) {
      const i = q.i + di,
        j = q.j + dj,
        id = i + j * 4096
      if (closed.has(id)) continue
      const g = q.g + pitch * (di * dj ? Math.SQRT2 : 1)
      if ((seen.get(id)?.g ?? Infinity) < g + 1e-4) continue
      const n = { x: a.x + pitch * i, z: a.z + pitch * j, i, j, id, g, parent: q }
      if (!open(q, n)) continue
      n.f = g + gap(n, b) * 1.14
      seen.set(id, n)
      push(n)
    }
  }
  return null
}
function sample(points) {
  const distances = points.map((p, i) => (i ? gap(points[i - 1], p) : 0))
  const length = distances.reduce((a, b) => a + b)
  function at(d) {
    for (let i = 1; i < points.length; i++) {
      if (d < distances[i]) return point(points[i - 1], points[i], d / distances[i])
      d -= distances[i]
    }
    return points.at(-1)
  }
  return { length, at }
}
const env = pavementCity(null, process.env.MERIDIAN_STREET_CACHE)
for (let b of env.solid.boxes) streets.register(b)
installYards(env.places, playStation, () => {})
const graph = sidewalks()
const summaries = [],
  routes = []
let frames = 0,
  metres = 0,
  peak = 0,
  wallMs = 0,
  probeCount = 0
function simulate(s, points, name, speed, hz, narrow) {
  const { length, at } = sample(points)
  const dt = 1 / hz
  const p = {
    ...points[0],
    mode: 'walk',
    now: 1.99,
    yaw: -s.a,
    y: floor(points[0].x, points[0].z) + 1.72,
  }
  const spot = nearestGame(p)?.pastime
  assert.equal(spot, s.spot)
  const { d } = meet(s, p.now)
  globalThis.innerWidth = narrow ? 375 : 1280
  globalThis.innerHeight = narrow ? 812 : 800
  takeAlong(p, s, { ...d })
  const route = walkingDog(p, p.now).route
  assert.equal(nearestGame(p), undefined)
  assert.ok(walkAction(p).label.includes(s.wait.name))
  let far = 0,
    maxGrade = 0,
    elapsed = 0
  function step(q) {
    p.now += dt
    const y = floor(q.x, q.z)
    assert.ok(!streetBlocked(q.x, y + 1.72, q.z, 0.29), name + ' bad player path')
    Object.assign(p, { x: q.x, z: q.z, y: y + 1.72 })
    const start = performance.now()
    const walk = walkingDog(p, p.now)
    elapsed += performance.now() - start
    if (!walk) return false
    const dog = walk.d
    maxGrade = max(maxGrade, abs(dog.y - floor(dog.x, dog.z)))
    assert.ok(
      !streetBlocked(dog.x, dog.y + 1.5, dog.z, 0.179 * dog.size),
      name + ' dog inside a solid on frame ' + frames,
    )
    assert.ok(maxGrade < 0.234, name + ' missing floor')
    if (!route.returning) far = max(far, gap(p, dog))
    frames++
    return true
  }
  for (let i = 0; i <= ceil((length / speed + 5.7) * hz); i++)
    assert.ok(step(at(i * dt * speed)), name + ' lost dog at ' + i * dt + 's')
  assert.ok(gap(p, route.d) < 1.611 && route.d.speed < 0.04, name + ' dog did not settle')
  assert.ok(abs(length - route.metres) < 0.15 * points.length, name + ' distance drift')
  const note = walkAction(p).use()
  assert.ok(note.includes(s.wait.name) && note.includes('together'))
  assert.equal(walkAction(p), null)
  const end = at(length)
  for (let i = 0; i < ceil(60 * hz); i++) if (!step(end)) break
  assert.ok(route.done && route.returning, name + ' did not finish return')
  assert.ok(gap(route.d, s.wait) < 0.281 || gap(p, route.d) > 42.81, name + ' return stranded in sight')
  assert.ok(nearestGame({ ...p, ...points[0], y: floor(points[0].x, points[0].z) + 1.72 }))
  wallMs += elapsed
  peak = max(far, peak)
  probeCount += route.probes
  metres += route.metres
  return { name, length, far, ms: elapsed, maxGrade }
}
for (const s of paddocks) {
  const start = { x: s.X + s.gate * s.s, z: s.Z + s.gate * s.c }
  const targets = graph.nodes
    .map((n) => ({ x: n.p[0] + bell.x, z: n.p[1] + bell.z, id: n.id }))
    .sort((a, b) => gap(a, start) - gap(b, start))
  const report = []
  let count = 0
  for (let target of targets.slice(0, 18)) {
    if (!open(target, target)) continue
    const points = path(start, target)
    if (!points) continue
    const name = s.wait.name + ' ' + target.id
    routes.push({ name, points })
    for (const [speed, hz, narrow] of [
      [3.72, 60, false],
      [6.85, 30, true],
      [1.51, 75, false],
    ]) {
      report.push(simulate(s, points, name + ' @ ' + speed, speed, hz, narrow))
    }
    if (++count >= 8) break
  }
  assert.equal(count, 8)
  console.log('park', s.wait.name, report.length, 'walks', record(s).mileage())
  summaries.push(...report)
}
const result = {
  frames,
  metres,
  peak,
  wallMs,
  meanSimulatedMs: wallMs / frames,
  probeCount,
  walks: summaries.length,
  boxes: env.solid.boxes.length,
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ result, routes, summaries }, null, 2))
console.log(result)
