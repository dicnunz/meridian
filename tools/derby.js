import { begin, playBall, swing, tries, end } from '../src/derby.js'
import {
  park,
  fieldDoor,
  ballGround,
  localSeat,
  tiers,
  rowRise,
  rowDepth,
  bank,
  sectionAt,
  bankFloor,
  backstop,
} from '../src/ballpark.js'
import { setHeightMap, raw, ground } from '../src/land.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
let seats = 0
for (let s of tiers)
  for (let row = 0; row < s.rows; row++)
    for (let u = -s.width / 2 + 0.4; u < s.width / 2 - 0.2; u += 0.33) {
      const [x, z] = localSeat(s, u, (row + 0.34) * rowDepth)
      const t = sectionAt(x, z)
      assert.equal(t.s, s)
      const floor = bankFloor(x, z, park.y)
      assert(Math.abs(floor - park.y - bank - row * rowRise) < 0.218)
      seats++
    }
let runs = 0,
  minimum = 1e3,
  maximum = 0,
  wall = 0,
  board = 0,
  home = 0,
  inplay = 0,
  miss = 0,
  foul = 0
for (let hz of [8, 18, 24, 30, 60, 90, 120]) {
  for (let scenario of [
    -0.51,
    -0.246,
    -0.139,
    -0.064,
    -0.031,
    0,
    0.032,
    0.056,
    0.104,
    0.178,
    0.234,
    0.361,
    null,
  ])
    for (let side of [-1, 0, 1]) {
      const p = { ...fieldDoor, y: park.y + 1.72, mode: 'walk' }
      assert(begin(p))
      const a = p.derby
      a.follow = side === 1
      let loops = 0
      while (a.stage !== 'done' && loops++ < hz * 150) {
        let error = a.time + 0.137 - a.duration
        if (a.stage === 'pitch' && scenario !== null && error >= scenario - 0.5 / hz && a.swingAt === null)
          swing(p)
        playBall(p, 1 / hz, 0, side)
        assert(Number.isFinite(p.x + p.y + p.z + p.pitch + p.yaw + p.zoom + a.distance))
        assert(p.y >= park.y + 0.7 && p.pitch > -1.62 && p.pitch < 1.62)
        if (a.hit?.board && !a.hit.seen) {
          board++
          a.hit.seen = true
        }
      }
      assert(a.stage === 'done' && a.pitches === tries && a.records.length === tries)
      if (scenario === 0 && side === 0 && hz > 30) assert(a.homers >= 9)
      for (let shot of a.records) {
        runs++
        if (shot.result === 'Home run') home++
        else if (shot.result === 'Off the wall') wall++
        else if (shot.result === 'Foul ball') foul++
        else if (shot.distance > 0) inplay++
        else miss++
        if (shot.distance > 0) minimum = Math.min(minimum, shot.distance)
        maximum = Math.max(maximum, shot.distance)
      }
      end(p)
      assert(p.x === fieldDoor.x && p.z === fieldDoor.z && !p.derby)
    }
}
console.log({ seats, runs, home, wall, board, foul, inplay, miss, minimum, maximum })
assert(home > 0 && wall > 0 && foul > 0 && miss > 0 && board > 0 && maximum < 158 && minimum > 16)
