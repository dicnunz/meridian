import { daylight } from '../src/bell/yard/running.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera } from 'three'
import { bell } from '../src/bell/survey.js'
import { stationMeshes } from '../src/bell/model.js'
import { openPaths, routes } from '../src/bell/routing.js'
import { gardenBlocked, precinct, relocate } from '../src/bell/clearance.js'
import { setHeightMap } from '../src/land.js'
import { action } from '../src/bell/actions.js'
import { yardkeeper } from '../src/bell/yard/keeper.js'
import { formatModel, modelCamera, project } from '../src/bell/yard/perspective.js'
import {
  nearYard,
  pitch,
  cells,
  radius,
  stages,
  layout,
  slot,
  solve,
  check,
  distance,
  location,
} from '../src/bell/yard/track.js'
setHeightMap(readFileSync(process.argv[2]))
const parts = stationMeshes()
for (let [g, , t] of parts) precinct.register(relocate(g.userData.bounds || [], t.repeat))
openPaths(parts[0][2].nav)
const p = {
  mode: 'walk',
  now: 9,
  yaw: 1.267,
  pitch: -0.21,
  roll: 0,
  x: bell.x + 21.96,
  y: bell.top + bell.gallery + 1.72,
  z: bell.z + 12.26,
}
assert(!gardenBlocked(p.x, p.y, p.z, 0.31))
assert(nearYard(p) && action(p).yard)
assert(!nearYard({ ...p, y: bell.top + 1.72 }))
assert(!nearYard({ ...p, mode: 'drive' }))
assert(!nearYard({ ...p, z: p.z + 3.97 }))
const path = routes().walk([0, 0, 27], [21.96, bell.gallery, 12.26], 0.41)
assert(path.length > 2, 'No clear path to the game')
const camera = new PerspectiveCamera(67, 1.7, 0.03, 300)
let total = 0,
  controls = 0,
  closest = Infinity,
  quick = 0
for (let [w, h] of [
  [1920, 1080],
  [1024, 768],
  [413, 853],
  [320, 540],
  [352, 844],
  [640, 350],
  [880, 338],
  [834, 1194],
  [774, 600],
  [680, 726],
  [611, 692],
  [277, 387],
  [1550, 398],
]) {
  camera.aspect = w / h
  const eye = { x: p.x, y: p.y, z: p.z }
  p.yard = { fade: 1 }
  modelCamera(p, eye, camera, w, h)
  camera.updateMatrixWorld()
  const v = formatModel(w, h)
  assert(v.fov < 120 && v.fov > 19)
  const buttons = []
  for (let i = 0; i < cells; i++) {
    const [x, z] = slot(i)
    const c = project(eye, camera, x, z)
    const a = project(eye, camera, x + 0.48 * pitch, z + 0.48 * pitch)
    const b = project(eye, camera, x - 0.48 * pitch, z - 0.48 * pitch)
    const r = Math.min(Math.abs(a.x - b.x) * w, Math.abs(a.y - b.y) * h) * 0.5
    const u = c.x * w,
      d = c.y * h
    assert(u >= r && u <= w - r && d >= r + 30 && d <= h - r - 30)
    controls++
    closest = Math.min(closest, 2 * r)
    for (let [x, y, k] of buttons) {
      assert(Math.hypot(u - x, d - y) >= (k + r) * 0.88, 'overlap')
    }
    if (i % 6) {
      const [U, V] = buttons.at(-1)
      assert(v.portrait ? d < V : u > U)
    }
    buttons.push([u, d, r])
  }
}
let data = null
const storage = () => ({ setItem: (key, value) => (data = value), getItem: () => data })
const k = yardkeeper(storage)
k.active = true
let seed = 57
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
let arrangements = 0,
  pos = 0,
  runs = 0,
  changes = 0,
  worst = 0
for (let i = 0; i < stages; i++) {
  const b = layout(i)
  assert(!check(b).solved)
  assert(b.par >= 2 && b.par < 24)
  k.load(i)
  k.update(1)
  const start = b.start
  assert(k.turn(start))
  assert.equal(k.anim(start, 1), b.turn[start])
  assert(k.anim(start, 1.1) > b.turn[start])
  assert.equal(k.anim(start, 1.3), b.turn[start] + 1)
  k.update(1.135)
  assert(k.undo())
  assert.equal(k.moves, 0)
  assert.deepEqual(k.board, b)
  const g = yardkeeper(storage)
  assert.equal(g.index, i)
  for (let n = 0; n < 128; n++) {
    const q = { ...b, turn: new Int8Array(Array.from(b.turn, () => Math.floor(random() * 4))) }
    const best = solve(q)
    assert(best.cost < 60)
    let cost = 0
    for (let s of best.steps) {
      q.turn[s.i] = (q.turn[s.i] + s.move) & 3
      cost += Math.abs(s.move)
    }
    const r = check(q)
    assert(r.solved)
    assert.equal(cost, best.cost)
    assert.equal(solve(q).cost, 0)
    assert.equal(r.stops, b.stars.length)
    arrangements++
  }
  while (!k.playing && k.moves < 32) {
    const clue = k.help()
    assert.equal(clue.cost, b.par - k.moves)
    k.update(k.at + 0.457)
    const m = clue.move < 0 ? -1 : 1
    assert(k.turn(clue.i, m))
    changes++
  }
  assert(k.playing && k.test.solved && k.test.connected)
  assert.equal(k.moves, b.par)
  assert.equal(k.test.stops, b.stars.length)
  assert(!k.undo() && !k.turn(start))
  const metres = distance(k.test.path)
  let old = -1
  let previous = null
  for (let j = 0; j <= Math.ceil(metres * 280); j++) {
    let q = location(k.test.path, Math.min(metres, j / 280))
    assert(q.every(Number.isFinite))
    if (previous) {
      const da = q[2] - previous[2]
      const bend = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)))
      assert(bend < 0.017)
      const delta = Math.hypot(q[0] - previous[0], q[1] - previous[1])
      assert(delta <= 0.003572)
      if (j < Math.ceil(metres * 280)) assert(delta > 0.00357)
    }
    previous = q
    pos++
  }
  const end = k.start + k.duration + 0.41
  for (let t = k.start - 0.2; t <= end; t += 1 / 71) {
    k.update(t)
    assert(k.distance >= old - 1e-9)
    if (old >= 0) quick = Math.max(quick, (k.distance - old) * 71)
    old = k.distance
    const [e, a] = k.train
    const coupling = Math.hypot(e[0] - a[0], e[1] - a[1])
    assert(coupling > 0.234 && coupling <= 0.35)
    assert(daylight(e, a) > 0.00298, 'Model buffer gap ' + daylight(e, a))
    worst = Math.max(worst, Math.abs(coupling - 0.243))
    total++
  }
  assert(k.ended && !k.playing)
  assert.equal(k.medals[i], b.par)
  assert.equal(yardkeeper(storage).medals[i], b.par)
  assert(Math.abs(k.train[0][1] - slot(b.end)[1]) < 1e-9)
  assert.equal(k.train[0][2], 0)
  assert(k.audio.length <= 8)
  runs++
}
assert.equal(Object.keys(k.medals).length, 16)
assert.equal(
  yardkeeper(() => {
    throw Error('unavailable')
  }).index,
  0,
)
assert(quick < 1.2)
console.log({ runs, pos, changes, total, arrangements, controls, closest, quick, worst, path: path.length })
