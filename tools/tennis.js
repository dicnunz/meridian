import assert from 'node:assert/strict'
import fs from 'node:fs'
import { hash, ground, setHeightMap } from '../src/land.js'
import { greens } from '../src/commons.js'
import {
  courts,
  nearestCourt,
  newGame,
  startMatch,
  endMatch,
  lob,
  rallyBall,
  surface,
  bounce,
  idleMatch,
  progressMatch,
  strike,
  tennisStep,
  changeAim,
  timeToHit,
} from '../src/tennis.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const start = { ...courts, mode: 'walk', y: ground(courts.x, courts.z) + 1.72, now: 10, zoom: 1 }
const field = nearestCourt(start)
assert(field)
let size = 0,
  shots = 0,
  lowest = 5,
  high = 0,
  sunk = 0,
  minGap = 20,
  mid = 0,
  minY = 100
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    for (let lot of greens(i, j)) {
      if (lot.kind !== 3) continue
      size++
      assert.equal(nearestCourt({ mode: 'walk', x: lot.x, z: lot.z, y: lot.y + 1.72 }), lot)
      for (let k = 0; k < 12; k++) {
        const sign = k % 2 ? -1 : 1
        const x = -sign * (8.9 + hash(size, k, 4) * 2.64),
          z = -4.184 + hash(size, k, 5) * 8.368
        const serve = k < 2
        const h = serve ? 2.481 : 0.63 + hash(size, k, 18) * 0.64
        const from = { x, z, y: surface(lot, x, z) + h }
        let pace = 1
        const f = lob(
          lot,
          from,
          sign,
          serve ? 5.64 : 6.9 + hash(size, k, 231) * 3.912,
          serve ? -Math.sign(z) * 2.94 : 7.82 * hash(size, k, 565) - 3.91,
          { serve, pace },
        )
        const b = rallyBall(f, f.drop)
        assert(Math.abs(b.x - f.landX) < 1e-9 && Math.abs(b.z - f.landZ) < 1e-9)
        assert(Math.abs(b.y - bounce(lot, b.x, b.z)) < 1e-8)
        lowest = Math.min(f.height, lowest)
        high = Math.max(f.height, high)
        minGap = Math.min(f.netGap, minGap)
        assert(!f.fault)
        shots++
        for (let j = 1; j <= 14; j++) {
          const pt = rallyBall(f, (f.hit * j) / 14),
            clear = pt.y - bounce(lot, pt.x, pt.z)
          minY = Math.min(clear, minY)
          if (clear < -0.0001) sunk++
          mid++
        }
      }
    }
  }
console.log({ size, shots, lowest, high, minGap, mid, minY, sunk })
assert(size > 1900 && shots === size * 12 && minY > -0.0001 && minGap > 0.13 && sunk === 0)
const results = {}
for (let trial = 0; trial < 51; trial++) {
  const a = newGame(field, trial + 1)
  if (trial === 4) a.score = [4, 4]
  let previous,
    dt = 1 / [30, 60, 90][trial % 3]
  for (let j = 0; j < 300 / dt; j++) {
    if (a.phase === 'finish') break
    if (a.phase === 'ready') strike(a)
    const error = trial === 0 ? -0.3 : trial === 2 ? 0.142 : trial === 3 ? -0.13 : 0
    if (timeToHit(a) < -error && a.swing === null) {
      changeAim(a, a.players[1].z > 0 ? -1 : 1, trial % 4 === 1 ? -1 : 1)
      strike(a)
    }
    progressMatch(a, dt)
    if (previous !== a.phase && a.phase === 'point') results[a.result] = (results[a.result] || 0) + 1
    previous = a.phase
    assert(
      [a.ball.x, a.ball.y, a.ball.z, ...a.players.flatMap((q) => [q.x, q.z, q.speed])].every(
        Number.isFinite,
      ),
    )
  }
  assert.equal(a.phase, 'finish')
  assert(Math.abs(a.score[0] - a.score[1]) >= 2)
  if (trial === 0) assert.equal(a.score[1], 5)
  if (trial === 4) assert(Math.max(...a.score) >= 6)
  if (trial > 4 && trial % 4 !== 1) assert(a.score[0] > a.score[1])
}
console.log(results)
for (let type of ['miss', 'late', 'net', 'out']) {
  const a = newGame(field)
  strike(a)
  for (let j = 0; j < 1500 && a.phase !== 'point'; j++) {
    if (type !== 'miss' && a.flight?.sign === -1 && a.swing === null) {
      changeAim(a, 0.985, 1)
      const error = type === 'late' ? 0.219 : type === 'net' ? -0.153 : 0.153
      if (timeToHit(a) < -error) strike(a)
    }
    progressMatch(a, 1 / 97)
  }
  console.log(type, a.result, a.score)
  assert.equal(a.result, { miss: 'Missed return', late: 'Late swing', net: 'Net', out: 'Wide' }[type])
  assert.equal(a.score[1], 1)
}
const p = { ...start }
assert(startMatch(p))
strike(p.match)
for (let j = 0; j < 850; j++) tennisStep(p, 1 / 74, 0.19, -0.41)
assert(endMatch(p))
for (let s of ['x', 'y', 'z', 'pitch', 'yaw', 'zoom']) assert.equal(p[s], start[s])
console.log('Court entry, release and score checks passed')
