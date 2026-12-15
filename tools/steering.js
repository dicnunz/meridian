import assert from 'node:assert/strict'
import { net, driver, roll, result } from './wheelRig.js'
import { gapAlong } from '../src/parkway/itinerary.js'
import { roadUsers } from '../src/parkway/sharing.js'
import { stripes } from '../src/parkway/plans.js'
const { links, lanes, roads } = net
const { min, max, round, abs } = Math
const long = process.argv.includes('--long')

function allExits(force, dt, speed) {
  const bad = []
  let rubs = 0,
    crossed = 0,
    landed = 0
  for (let l of links) {
    const a = l.from,
      b = l.to
    const p = a ? driver(a.road, a.s - force * a.side, 2, speed, a.side) : driver(l.lane, 8, 1, 16, 1)
    p.now = l.lane.id * 12.347
    p.tag = 'link ' + l.lane.id
    const start = p.now
    let grip = 0,
      passed = false
    const fail = (msg, q) => {
      bad.push([
        l.lane.id,
        msg,
        q?.r.id,
        (p.now - start).toFixed(2),
        round(q?.s ?? 0),
        q?.v.toFixed(3),
        p.assist?.lane,
        p.rub,
      ])
    }
    for (let i = 0; i < 70 / dt; i++) {
      const q = roll(p, i * dt < 0.17 && a ? 1 : 0, dt)
      if (!q) {
        if (passed && !b) landed++
        else fail('off', q)
        break
      }
      if (p.rub && !grip) (rubs++, (grip = 1))
      if (
        a &&
        !passed &&
        q.r === a.road &&
        p.now - start > 1.8 &&
        gapAlong(q.r, q.s, a.s, a.side) > force + 3
      ) {
        fail('miss', q)
        break
      }
      if (q.r === l.lane) passed = true
      if (q.r !== l.lane && ((!passed && a?.road !== q.r) || (passed && b?.road !== q.r))) {
        fail('wrong', q)
        break
      }
      if (passed && q.r === b?.road && gapAlong(q.r, b.s, q.s, b.side) > 185) {
        if (abs(q.v * b.side - stripes[2]) > 0.45) fail('merge', q)
        else crossed++
        break
      }
      if (p.now - start > 69.9) {
        fail('wait', q)
        break
      }
    }
  }
  console.log({ force, dt, crossed, landed, rubs, fails: bad.length, errors: bad.slice(0, 7) })
  assert.equal(crossed + landed, links.length)
  assert.equal(rubs, 0)
}

function driveRanges(distance = 10, duration = 160, offset = 0) {
  for (let id = offset; id < offset + distance; id++) {
    const r = roads[id % 4],
      side = id % 8 >= 4 ? -1 : 1
    const p = driver(
      r,
      (r.len * (0.1705 + id * 0.13)) % r.len,
      (id * 19) % 3,
      10 + (id % 7) * 4,
      side,
      id % 8,
    )
    const dt = Math.min(0.015, 1 / (73 + (id % 3) * 7))
    p.tag = id
    p.now = 73.45 * id
    const start = p.now
    let last = -1
    for (let j = 0; j < duration / dt; j++) {
      const t = p.now - start
      if (p.assist && p.assist.id < 4) {
        const slot = Math.floor(t / 4.5)
        if (slot !== last) {
          p.assist.select = [0, 1, 2, 1, 2, 0, 1, 0, 2, 1][slot % 10]
          last = slot
        }
      }
      const q = roll(p, 0, dt, t % 14 < 8, t % 23 < 19 ? 1 : 0, t % 41 > 40)
      assert(q && q.r === r, 'Missed road at ' + id + ' and ' + t + ' seconds')
    }
  }
}

function taps() {
  for (let i = 0; i < 8; i++)
    for (let side of [-1, 1])
      for (let fps of [72, 120]) {
        const dt = 1 / fps
        const p = driver(roads[i % 4], 31478, 1, 27, side, i)
        if (i % 2) {
          p.rainLevel = 0.94
          p.snow = i % 3 === 0
        }
        for (let slot of [0, 1, 2, 1]) {
          let signal = false
          const turn = slot === 0 || (slot === 1 && p.assist?.lane === 2) ? -1 : 1
          for (let fi = 0; fi < fps * 2.4; fi++) {
            const q = roll(p, fi <= 3 ? turn : 0, dt)
            assert(q && q.r.id === i % 4)
            if (p.assist.direction === turn) signal = true
          }
          assert(signal)
          assert.equal(p.assist.lane, slot)
          assert(Math.abs(p.current.v * side - stripes[slot]) < 0.081)
        }
        p.directSteer = true
        roll(p, 1, dt)
        assert.equal(p.assist, null)
      }
}
taps()
if (!long || !process.argv.includes('--onlyTraffic')) {
  allExits(318, 1 / 72, 62)
  allExits(141, 0.0149, 62)
}
if (long) {
  roadUsers(net)
  allExits(318, 1 / 72, 62)
  allExits(318, 1 / 72, 30)
  driveRanges(42, 155)
}
console.log(result)
assert.equal(result.rubs, 0)
assert.equal(result.impacts, 0)
