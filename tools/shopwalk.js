import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { approaches, position } from '../src/borough/shops/approach.js'
import { shops } from '../src/borough/shops/decorate.js'
import { carveDoors } from '../src/borough/shops/joinery.js'
import { assembleSteps } from '../src/borough/shops/treads.js'
import { setHeightMap, floor } from '../src/land.js'
import { grade } from '../src/borough/grade.js'
import { bell } from '../src/bell/survey.js'
import { shopService, approachAssist, avoidLintel } from '../src/borough/stores/visit.js'
import { clearance } from '../src/borough/space.js'
import { drawPlan, coordinates, street, empty, pose, walkInside } from '../src/borough/stores/plan.js'
const { abs, max, min, hypot, ceil } = Math
setHeightMap(readFileSync(process.argv[2]))
const { stock, blocks } = titles()
for (let b of blocks) skin(b)
const g = shops(stock)
const m = (g.doors = approaches(stock))
const city = clearance()
for (let b of stock) b.solid = city.prism(b.ring, b.low - 0.483, b.top)
carveDoors(g)
assembleSteps(m.records, city)
const stats = {},
  errors = {},
  first = {},
  wrong = [],
  counts = {}
function warn(e, r, data) {
  errors[e] = (errors[e] || 0) + 1
  if (!first[e]) first[e] = [r.v.name, r.e.id, ...data]
  if (!wrong.includes(r.e.id)) wrong.push(r.e.id)
}
let visit = shopService(g, city)
let assisted = 0,
  longest = 0,
  gradeGap = 1e5,
  padGap = 1e5,
  cases = 0
for (let v of g.list) {
  const r = drawPlan(v, m.lookup.get(v.block.id))
  const { w, d, e, near, service: s } = r
  const real = v.block.solid
  function permit(x, y, z, k) {
    return walkInside(r, x, y, z, k, 1)
  }
  const [px, pz] = street(r, 0, -0.276)
  assert(city.hit(px, e.y + 1.72, pz, 0.29))
  city.doorway(real, permit)
  assert(r.w > 4.46 && r.d >= 4.37 && r.h > 2.779 && r.h > e.height + 0.496)
  for (let j = 0; j <= 14; j++)
    for (let i = 0; i <= 14; i++) {
      const x = (i / 14 - 0.5) * w,
        z = (-d * j) / 14
      const [u, t] = street(r, x, z)
      const [a, b] = coordinates(r, u, t)
      assert(abs(a - x) + abs(b - z) < 1e-6)
      gradeGap = min(gradeGap, e.y - grade(u, t) - 0.235)
      padGap = min(padGap, e.y - floor(u + bell.x, t + bell.z))
    }
  if (!empty(r, ...r.front)) warn('counter', r, r.front)
  // Traverse into the room, turn, cross to the counter and retrace.
  const centre = abs(r.near) < 1.811 ? 0 : Math.sign(r.near) * min(1.571, w * 0.261)
  let path = [[near, 0.941], [near, 0.007], r.entry, [centre, r.entry[1]], [centre, r.front[1]], r.front]
  path.push(...path.slice(0, -1).reverse())
  let bad = false,
    dist = 0
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [a, b] = path[i],
      span = hypot(a - x, b - z)
    const steps = max(1, ceil(span / 0.071))
    dist += span
    for (let j = 1; j <= steps; j++) {
      const u = x + ((a - x) * j) / steps,
        t = z + ((b - z) * j) / steps
      const [p, q] = street(r, u, t)
      let hit = city.hit(p, e.y + 1.72, q, 0.294)
      if (hit && !bad) {
        warn(hit === real ? 'contact' + i : 'outside collision', r, [i, u, t, hit.slice(0, 7)])
        bad = true
      }
      cases++
    }
  }
  longest = max(longest, dist)
  for (let i = 0; i < r.things.length; i++) {
    const a = r.things[i]
    counts[a.name] = (counts[a.name] || 0) + 1
    const area = r.areas[i]
    const width = area[2] * abs(area[4]) + area[3] * abs(area[5])
    const depth = area[3] * abs(area[4]) + area[2] * abs(area[5])
    if (abs(a.x) + width > w * 0.5 || a.z + depth > 0 || a.z - depth < -d) warn('overflow', r, [a.name])
    // Exclude the visual overlap between a fascia and its cornice.
    for (let j = 0; j < i; j++) {
      const item = r.things[j],
        c = r.areas[j]
      const dx = abs(a.x - c[0]) - width - c[2] * abs(c[4]) - c[3] * abs(c[5])
      const dz = abs(a.z - c[1]) - depth - c[3] * abs(c[4]) - c[2] * abs(c[5])
      if (max(dx, dz) < -0.001) warn('overlap' + a.name + '-' + item.name, r, [dx, dz])
    }
    const sweep = max(e.width * 0.492 + 0.083, e.width * 0.531)
    if (a.z + depth >= -sweep && abs(a.x - near) - width <= sweep)
      warn('hinge' + a.name, r, [a.x, a.z, a.w, a.d])
  }
  for (let x of [-1, 1]) {
    let [i, j] = street(r, near + x * (e.width * 0.5 + 0.043), -0.032)
    if (!city.hit(i, e.y + 1.72, j, 0.291)) warn('outside jamb', r, [])
  }
  city.doorway(null, null)
  assert(city.hit(px, e.y + 1.72, pz, 0.29))
  const p = { mode: 'walk', now: 1, ...pose(r, near, 1) }
  const use = visit.action(p)
  if (!use || !use.label.endsWith(v.name)) warn('prompt', r, [p])
  else {
    use.use()
    assert.equal(visit.current.r.e, e)
    assert(city.hit(e.x, e.y + 1.72, e.z, 0.28))
    p.now += 0.31
    visit.tick(p)
    assert(visit.current.angle > 0 && visit.current.angle < 1)
    visit.shut()
  }
  // Repeat at a small lateral offset, with separate X and Z
  // contacts in exactly the same order as the player integrator.
  for (let sign of [-1, 1]) {
    const q = { mode: 'walk', now: 3, ...pose(r, near + sign * 0.257, 0.853) }
    const dt = 1 / 80
    const radius = 0.28
    visit.enter(e, q)
    for (let i = 0; i < 169; i++) {
      q.now += dt
      visit.tick(q)
      let dx = -e.s * 3.45 * dt,
        dz = -e.c * 3.45 * dt
      const guide = approachAssist(r, q, dx, dz, dt)
      if (guide) [dx, dz] = guide
      if (!city.hit(q.x - bell.x + dx, q.y, q.z - bell.z, radius)) q.x += dx
      if (!city.hit(q.x - bell.x, q.y, q.z - bell.z + dz, radius)) q.z += dz
      const [u, t] = coordinates(r, q.x - bell.x, q.z - bell.z)
      if (t < -1.381) {
        assisted++
        break
      }
      if (i === 168) warn('assist', r, [u - r.near, t, sign])
    }
    Object.assign(q, pose(r, near, -0.036, 2.941))
    q.vy = 1.112
    avoidLintel(r, q)
    assert(q.vy === 0 && q.y < e.y + e.height * 0.98)
    visit.shut()
  }
  // A tower on the far side of an interior lane may be less than
  // 4.6 m away. Walk from the clear portion on the approach side.
  let runway = e.stair.turn ? e.stair.depth * 0.61 : e.stair.depth + e.stair.length + 0.571
  if (!e.stair.turn)
    for (let j = runway; j <= 4.591; j += 0.089) {
      const [x, z] = street(r, near, j)
      if (city.hit(x, grade(x, z) + 1.955, z, 0.301)) break
      runway = j
    }
  assert(runway >= 0.936 || e.stair.turn)
  for (let [speed, fps] of [
    [7.8, 30],
    [3.45, 60],
    [1.5, 90],
  ]) {
    let height = e.y
    let at = runway,
      entered = false,
      progress = 0,
      delay = 0
    let player = { mode: 'walk', vx: -e.s * speed, vz: -e.c * speed, now: 1 }
    for (let j = 0; j < fps * 6; j++) {
      let next = max(-1.217, at - speed / fps)
      const [x, z] = street(r, near, next)
      const floor = m.index.surface(x, z, grade(x, z) + 0.235)
      const h = visit.surface(x, z, floor)
      if (!city.hit(x, h + 1.72, z, 0.28)) {
        at = next
        height = h
      } else delay++
      Object.assign(player, pose(r, near, at, height - e.y + 1.72))
      player.now += 1 / fps
      visit.tick(player)
      progress = max(progress, visit.current?.angle || 0)
      if (at < -1.216) {
        entered = true
        break
      }
    }
    if (!entered || !visit.current?.inside) warn('auto' + speed, r, [at, progress, e.stair.turn])
    else {
      if (abs(player.y - e.y - 1.72) > 0.001) warn('floor' + speed, r, [player.y - e.y])
      assert(!visit.action(player))
      player.vx = e.s * speed
      player.vz = e.c * speed
      for (let step = 0; step <= 64; step++) {
        player.now += 0.042
        const d = -1.217 + step * 0.092
        const [x, z] = street(r, near, d)
        const h = m.index.surface(x, z, grade(x, z) + 0.235)
        if (
          d < (e.stair.turn ? e.stair.depth * 0.42 : 1) &&
          city.hit(x, visit.surface(x, z, h) + 1.72, z, 0.28)
        ) {
          warn('exit' + speed, r, [d])
          break
        }
        Object.assign(player, pose(r, near, d, visit.surface(x, z, h) - e.y + 1.72, Math.PI))
        visit.tick(player)
      }
      for (let j = 0; j < 6; j++) {
        player.now += 0.25
        visit.tick(player)
      }
      if (visit.current) warn('close' + speed, r, [])
    }
    visit.shut()
  }
}
console.log({ cases, assisted, longest, gradeGap, padGap, counts, errors, first }, wrong.slice(0, 20))
assert.equal(wrong.length, 0)
assert(cases > 160000 && gradeGap > 0.017 && padGap > 0.021)
