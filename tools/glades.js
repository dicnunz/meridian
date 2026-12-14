import fs from 'node:fs'
import assert from 'node:assert/strict'
import { ground, hash, setHeightMap, woods } from '../src/land.js'
import { meadows, trailClearance } from '../src/alder.js'
import { woodlot, shelteredGrove } from '../src/wild.js'
import { createHerd, stepHerd, spacing } from '../src/deerLife.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const { min, max, sin, cos, abs, hypot, PI } = Math
const glades = meadows.slice()
for (let i = 0; i < 192; i++)
  for (let j = 1; j < 191; j++) {
    const g = woodlot(i, j)
    if (g) glades.push(g)
  }
let minSpacing = 100,
  worst,
  conflicts = 0,
  nearBench = 0
let count = 0,
  edge = 0,
  top = 0,
  travel = 0,
  run = 0,
  signal = 0,
  player = 100,
  closest,
  follow = 0
let people = 0,
  animals = 0
let kinds = [0, 0, 0]
const log = () =>
  console.log({
    glades: glades.length,
    animals,
    kinds,
    count,
    edge,
    top,
    travel,
    run,
    signal,
    player,
    closest,
    minSpacing,
    worst,
    conflicts,
    nearBench,
    follow,
  })
for (const q of glades) {
  const scenario = q.i % 5
  const initial = createHerd(q, 0)
  animals += initial.list.length
  for (let a of initial.list) {
    kinds[a.type]++
    assert(shelteredGrove(a.x, a.z))
    for (let b of initial.list) if (b.k < a.k) assert(hypot(a.x - b.x, a.z - b.z) >= spacing(a, b))
  }
  if (!q.i || q.i % 22 === 0) assert.deepEqual(initial, createHerd(q, 0))
  const phi = hash(311, q.i) * 2 * PI
  const approach = initial.list[0],
    ox = approach.x,
    oz = approach.z
  const speed = scenario === 0 ? 1.5 : scenario === 1 ? 3.45 : 7.8
  const p = { mode: 'walk', x: ox, z: oz, y: 0, v: 0 }
  const fps = [30, 24, 60, 45, 12][q.i % 5],
    dt = 1 / fps
  let previous = 0,
    fled = false
  for (let j = 1; j <= fps * 17; j++) {
    const t = j * dt
    const step = min(55, -21 + t * speed)
    p.x = ox + step * sin(phi)
    p.z = oz + step * cos(phi)
    p.y = ground(p.x, p.z) + 1.713
    p.v = speed
    stepHerd(p, t, initial)
    if (!fled && initial.signal) {
      fled = true
      signal++
    }
    for (let a of initial.list) {
      count++
      const r = hypot((a.x - q.x) / q.w, (a.z - q.z) / q.h)
      edge = max(r, edge)
      if (!(r <= 0.76200001 && Number.isFinite(a.y))) throw Error('glade ' + q.i)
      for (let b of initial.list)
        if (b.k < a.k) {
          const d = hypot(a.x - b.x, a.z - b.z) - spacing(a, b)
          if (d < minSpacing) {
            minSpacing = d
            worst = [q.i, j, a.k, b.k]
          }
          if (d < -0.028) conflicts++
        }
      top = max(top, a.speed)
      const av = hypot(a.x - p.x, a.z - p.z)
      if (av < player) {
        player = av
        closest = [q.i, j, a.k]
      }
      if (a.speed > 3.8) run++
      if (a.alarm > 0.89) travel++
      if (a.attention > 0.7) follow++
      if (q.i < 8 && trailClearance(a.x, a.z, 0.47)) nearBench++
    }
    if (j === 232 && q.i < 8) {
      const snapshot = structuredClone(initial)
      stepHerd(p, t, initial)
      assert.deepEqual(snapshot, initial)
    }
  }
}
log()
assert(top > 6 && signal > glades.length * 0.99 && run > 12000 && follow > 14000)
assert(minSpacing > -0.129 && player > 0.6 && conflicts < 140 && nearBench < 100)
