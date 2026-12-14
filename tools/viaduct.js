import assert from 'node:assert/strict'
import fs from 'node:fs'
import { setHeightMap, ground, floor, developed, X, Z, C, lane } from '../src/land.js'
import { platform, railLift } from '../src/terrace.js'
import { Batch } from '../src/batch.js'
import { rings, terraces, terracePin, terraceWalk, pillar, atEntrance, supportX } from '../src/viaduct.js'
import { watchPoints, passes, liveLine, openBench, benches } from '../src/boardwalk.js'
import { telescope, useScope, pointScope, leaveScope } from '../src/scope.js'
import { onDeck, info, deckAction, takeLift, liftStep, recallDeck } from '../src/decks.js'
import { headAt, trackSpeed, noseLength, tailLength } from '../src/transit.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
let supports = 0,
  probes = 0,
  margin = Infinity,
  maxHeight = 0,
  minGround = 0
for (const z of rings) {
  for (let i = -16; i < 16; i++) {
    const x = supportX(i),
      y = Math.max(0, ground(x, z))
    for (let j = -82; j <= 82; j += 4)
      for (let k = -204; k <= 204; k += 4) {
        const a = x + j,
          b = z + k,
          depth = ground(a, b) - y
        maxHeight = Math.max(maxHeight, depth)
        minGround = Math.min(minGround, depth)
        margin = Math.min(margin, Math.abs(lane(a, b)), Math.abs(b - Math.round(b / Z) * Z))
        assert(pillar(a, b, 0.01))
        assert(pillar(a - C, b, 0.01) && pillar(a + C, b, 0.01))
        assert(depth <= 67.99 && depth > -228)
        probes++
      }
    assert(!pillar(x - 83, z) && !pillar(x + 83, z))
    supports++
  }
}
assert(margin > 200)
console.log({ supports, probes, margin, maxHeight, minGround })
let poses = 0,
  paths = 0,
  times = 0,
  peak = 0,
  travel = 0
for (const d of terraces) {
  const a = info(d)
  const { x, z } = d
  const p = {
    x,
    z: z - 12,
    y: ground(x, z - 12) + 1.72,
    mode: 'walk',
    deck: null,
    now: 32.12,
    pitch: 0,
    yaw: Math.PI,
    zoom: 1,
  }
  assert(!pillar(p.x, p.z, 1))
  assert(deckAction(p) === d)
  for (let rate of [30, 45, 60, 120]) {
    takeLift(p)
    let height = p.y
    while (p.lift) {
      liftStep(p, 1 / rate)
      assert(p.y >= height && p.y <= d.top + 1.721)
      height = p.y
      travel++
    }
    assert(onDeck(d, p.x, p.z))
    assert.equal(p.y, d.top + 1.72)
    for (let j = 0; j < 136; j++) {
      assert(onDeck(d, x, z + j * 0.1))
      paths++
    }
    takeLift(p)
    while (p.lift) {
      liftStep(p, 1 / rate)
      assert(p.y <= height && p.y >= a.bottom + 0.7)
      height = p.y
      travel++
    }
    assert(!p.deck && !pillar(p.x, p.z, 0.35))
  }
  Object.assign(p, terracePin(d))
  recallDeck(p, d.id)
  assert(p.deck === d)
  for (const u of watchPoints) {
    p.x = x + u
    assert(onDeck(d, p.x, p.z))
    assert.equal(telescope(p), u)
    assert(useScope(p, 65))
    for (let index = 0; index < 2; index++) {
      pointScope(p, index, 65)
      const dir = index ? -1 : 1
      for (let i = 0; i < 9000; i++) {
        p.now = i / 60
        const prev = p.yaw
        liveLine(p)
        if (i > 0) peak = Math.max(peak, Math.abs(p.yaw - prev))
        assert(p.zoom >= 1 && p.zoom < 9.7 && Math.abs(p.pitch) < 1)
        const { seconds, passing, signed } = passes(p.x, dir, p.now)
        assert(seconds >= 0 && seconds <= C / 8 / trackSpeed)
        const later = p.now + seconds
        const error = headAt(p.x, dir, later) - p.x + dir * noseLength
        assert(Math.abs(error) < 0.001)
        assert.equal(passing, signed >= -noseLength && signed <= tailLength)
        if (passing) times++
        poses++
      }
    }
    leaveScope(p)
    assert.equal(p.x, x + u)
    assert(Math.abs(p.z - z - 48.74) < 1e-6)
  }
  if (d.line === 1) {
    const g = new Batch()
    platform(g, d, true)
    railLift(g, d, true)
    assert(g.p.every(Number.isFinite))
    console.log('Deck and elevator triangles', g.i.length / 3)
  }
}
assert(peak < 0.059 && times > 1000)
console.log({ poses, paths, times, peak, travel })
let approach = 0,
  seats = 0,
  maxStep = 0
for (const d of terraces) {
  for (let j = -4; j <= 4; j++) {
    const x = d.x + 0.276 * j
    let last
    for (let i = 0; i <= 6320; i++) {
      const z = d.z - 316 + i * 0.05
      assert(!atEntrance(x, z, 0.31) && !pillar(x, z, 0.31))
      assert(developed(x, z, 0.34))
      let h = floor(x, z)
      if (i > 0) maxStep = Math.max(maxStep, Math.abs(last - h))
      last = h
      approach++
    }
  }
  for (const b of benches) {
    const p = { deck: d, x: d.x + b.x, z: d.z + b.z + 1.142, mode: 'walk' }
    assert(onDeck(d, p.x, p.z))
    const q = openBench(p)
    if (q && q.spot === b) seats++
  }
}
console.log({ approach, seats, maxStep })
assert(seats === 109 && maxStep < 0.088)
