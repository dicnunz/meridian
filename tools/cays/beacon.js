// Probe the actual stair mesh, including the beams and the windows.
// The roof opening needs clearance at both cheek rails all the way
// down. Check the two other decks and each punched bearing, too.
import assert from 'node:assert/strict'
import { Vector3, Triangle, Ray } from 'three'
import { Joiner } from '../../src/cays/joiner.js'
import { lanternRoom } from '../../src/cays/fresnel.js'
import { ironSteps } from '../../src/cays/winding.js'
import { watchHouse } from '../../src/cays/keep.js'
import { admiralty } from '../../src/cays/admiralty.js'
import { beacon, harbour, global, tau, quay, harbourFloor } from '../../src/cays/book.js'
import { climbState, lookout, approach, scopes, safety, pace } from '../../src/cays/signal.js'
import { tread, reach, steps, flights, riser, gallery } from '../../src/cays/spiral.js'
import { wallAt } from '../../src/cays/lots.js'
import { bell, marks, hammer } from '../../src/cays/sunken.js'
import { portAction } from '../../src/cays/actions.js'
const { min, max, sin, cos, hypot, abs, floor } = Math
const probe = new Vector3(),
  hit = new Vector3()
function surface(level) {
  const map = new Map()
  const id = (i, j, k) => i + j * 128 + k * 32768
  let tris = 0,
    landings = 0
  let prismMax = 0
  function add(name, draw, poses, range, quick = range, opts = {}) {
    if (name === 'beam') return
    const f = new Joiner(min(level, range.length - 1))
    draw(f)
    for (let m of poses) {
      const points = []
      for (let i = 0; i < f.p.length; i += 3) {
        const [x, y, z] = [f.p[i] * m.sx, f.p[i + 1] * m.sy, f.p[i + 2] * m.sz]
        if (name === 'optic') prismMax = max(prismMax, hypot(x, z))
        const point = new Vector3(
          m.x + x * m.c + z * m.s - beacon.x,
          m.y + y - beacon.foot,
          m.z + z * m.c - x * m.s - beacon.z,
        )
        points.push(point)
      }
      for (let i = 0; i < f.i.length; i += 3) {
        const a = points[f.i[i]],
          b = points[f.i[i + 1]],
          c = points[f.i[i + 2]]
        const t = new Triangle(a, b, c)
        if (t.getArea() < 1e-11) continue
        tris++
        if (name.startsWith('wind') && f.c[f.i[i] * 4 + 3] === 78) landings++
        const x0 = floor(min(a.x, b.x, c.x)),
          y0 = floor(min(a.y, b.y, c.y)),
          z0 = floor(min(a.z, b.z, c.z))
        const x1 = floor(max(a.x, b.x, c.x)),
          y1 = floor(max(a.y, b.y, c.y)),
          z1 = floor(max(a.z, b.z, c.z))
        t.part = name
        t.id = 0
        for (let x = x0; x <= x1; x++)
          for (let y = y0; y <= y1; y++)
            for (let z = z0; z <= z1; z++) {
              const k = id(x, y, z)
              let bin = map.get(k)
              if (!bin) map.set(k, (bin = []))
              bin.push(t)
            }
      }
    }
  }
  for (const f of [watchHouse, ironSteps, lanternRoom, admiralty]) f(add)
  let index = 0,
    checked = 0,
    nearest = 0.42,
    violations = 0,
    first = []
  const shoot = new Ray()
  const finish = new Vector3()
  function query(p, r, cb) {
    index++
    const { x, y, z } = p
    for (let a = floor(x - r); a <= x + r; a++)
      for (let b = floor(y - r); b <= y + r; b++)
        for (let c = floor(z - r); c <= z + r; c++) {
          const bin = map.get(id(a, b, c))
          if (!bin) continue
          for (let q of bin)
            if (q.id !== index) {
              q.id = index
              cb(q)
            }
        }
  }
  let record
  function clearance(p, r, notes) {
    query(p, max(nearest, r) + 0.002, (q) => {
      const d = q.closestPointToPoint(p, hit).distanceTo(p)
      if (d < nearest) {
        nearest = d
        record = [q.part, notes, hit.toArray()]
      }
      if (d < r) {
        violations++
        if (first.length < 3) first.push([q.part, d, notes])
      }
    })
    checked++
  }
  let largest = 0,
    beats = 0,
    last = 0
  for (let i = 0; i < reach; i++) {
    const y = tread(i)
    if (y > last) {
      assert.equal(y - last, riser)
      beats++
    }
    last = y
    for (let j = 0; j < 100; j++) {
      const u = i + j / 100
      const at = approach(u)
      largest = max(largest, abs(y - at.y))
    }
  }
  assert.equal(beats, steps * flights)
  assert.equal(last, gallery)
  assert(largest < 0.13)
  assert(prismMax < 2.35)
  if (level >= 2) assert.equal(landings, 2 * reach)
  const c = climbState()
  let step = 0
  for (let s = 0; s <= safety + tau / pace; s += 0.14651) {
    for (let lean of [-0.58, -0.25, 0, 0.22, 0.49]) {
      c.s = s
      c.lean = lean
      c.v = 1
      const camera = lookout(c, 28)
      const { eye } = camera
      const h = eye.y - beacon.foot
      const x = eye.x - harbour.x - beacon.x,
        z = eye.z - harbour.z - beacon.z
      const bottom = s >= reach ? gallery : tread(s)
      // Radius at the foot is smaller than the shoulder diameter.
      for (let dh of [0.37, 0.54, 0.81, 1.11, 1.373, 1.67, 1.794]) {
        clearance(probe.set(x, bottom + dh, z), dh < 0.5 ? 0.098 : dh < 0.77 ? 0.163 : 0.209, [s, lean, dh])
      }
      const r = h - bottom
      assert(r > 1.505 && r < 1.861)
      step++
    }
  }
  let views = 0,
    blind = 0
  const obstacles = {}
  for (let view = 1; view < 5; view++) {
    c.choose(view)
    for (let t = 0; t < tau; t += 0.0179) {
      c.sweep = t
      for (let j = 0; j < (view === 1 ? scopes.length : view === 3 ? 11 : 1); j++) {
        c.selected = j
        c.s = (reach * j) / 10
        const { eye, yaw, pitch } = lookout(c, 25)
        const x = eye.x - harbour.x - beacon.x,
          z = eye.z - harbour.z - beacon.z,
          y = eye.y - beacon.foot
        clearance(probe.set(x, y, z), 0.152, [view, t, j])
        if (view === 1) {
          shoot.origin.copy(probe)
          shoot.direction.set(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch))
          for (let n = 0.2; n <= 2.35; n += 0.35) {
            shoot.at(n, finish)
            query(finish, 0.201, (q) => {
              if (shoot.intersectTriangle(q.a, q.b, q.c, false, hit)) {
                obstacles[q.part] = (obstacles[q.part] || 0) + 1
                blind++
              }
            })
          }
        }
        views++
      }
    }
  }
  console.log({
    level,
    tris,
    landings,
    prismMax,
    beats,
    largest,
    step,
    views,
    blind,
    obstacles,
    checked,
    violations,
    nearest,
    record,
    first,
  })
  return violations + blind
}
let errors = 0
for (let i = 1; i <= 3; i++) errors += surface(i)
let entries = 0,
  rings = 0,
  bells = 0,
  gap = 1
for (let j = 0; j < 96; j++) {
  const hour = j / 4
  const q = marks(hour, 4)
  assert(q.n === (floor(j / 2) % 8 || 8))
  rings++
  bells += q.n
  for (let t = 4; t < q.notes.at(-1) + 0.4; t += 1 / 420) {
    const r = hammer(q.notes, t)
    const d = 0.119 * cos(r) + 1.099 * sin(r),
      z = 1.099 * cos(r) - 0.119 * sin(r)
    const space = 0.461 + ((0.524 - 0.461) * (z - 0.959)) / 0.162 - d
    gap = min(gap, space)
    assert(space > 0)
  }
}
for (let u of [-1.63, -0.7, 0, 0.71, 1.63])
  for (let z = -83; z > beacon.z + 7.412; z -= 0.017) {
    const q = global(beacon.x + u, z)
    const y = harbourFloor(q.x, q.z)
    assert(Number.isFinite(y) && y >= quay && y <= beacon.foot + 0.001)
    assert(!wallAt(q.x, y + 1.72, q.z, 0.28))
    if (z < beacon.z + 12) {
      assert.equal(portAction({ ...q, y: y + 1.72, mode: 'walk' })?.pastime?.name, 'Watch Light')
      entries++
    }
  }
const q = global(bell.x + 2.04, bell.z + 2.04)
const p = { ...q, y: beacon.foot + 1.683, mode: 'walk', now: 17 }
const use = () => portAction(p, { hour: 10.837 })
assert.equal(use().label, 'Ring the watch')
assert.match(use().use(), /^5 bells/)
assert.match(use().label, /0 \/ 5/)
p.now += 7
assert.equal(use().label, 'Ring the watch')
console.log({ errors, entries, rings, bells, gap })
assert(gap < 0.0027)
assert.equal(errors, 0)
