import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground, raw, floor, C, developed } from '../src/land.js'
import {
  falls,
  crossing,
  bridgeLevel,
  poolLevel,
  sculpted,
  ravineTile,
  trail,
  walkway,
  sourceLevel,
  brook,
  breadth,
  followCurrent,
  escarpment,
} from '../src/ravine.js'
import { openWater, launch, sail } from '../src/sailing.js'

setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
const { x, z, bridge, span } = falls,
  tile = ravineTile()
let checks = 0,
  peak = 0
function test(condition, detail) {
  checks++
  assert.ok(condition, detail)
}
for (let j = 0; j < 385; j++)
  for (let i = 0; i < 385; i++) {
    const a = x + i - 192,
      b = z + j - 192,
      k = (i + j * 385) * 4
    const h = tile[k] + tile[k + 1] / 256 - 80
    test(Math.abs(h - ground(a, b)) < 0.002, `height mismatch at ${a}, ${b}`)
    test(Math.abs(h - ground(a + C, b)) < 0.002, 'height seam')
    if (!i || !j || i === 384 || j === 384) test(Math.abs(raw(a, b) - h) < 0.002, 'abrupt boundary')
  }
for (let u = -span; u < span; u += 0.14) {
  const a = x + u,
    b = z + bridge,
    level = crossing(u)
  test(bridgeLevel(a, b, level + 1.72) === crossing(a - x), 'deck height')
  test(bridgeLevel(a, b, 1.69) === null, 'under bridge')
  test(ground(a, b) < level, `blocked span at ${u}`)
  test(!escarpment(a, level + 1.72, b, 0.28), 'deck blocked')
  test(escarpment(a, level + 1.72, b + 1.63, 0.28), 'rail')
  test(developed(a, b), 'deck tree exclusion')
}
let last = 0
for (let v = -48; v < 78; v += 0.0625) {
  const a = x + trail(v),
    b = z + v,
    y = ground(a, b)
  if (last) peak = Math.max(peak, Math.abs(y - last) * 16)
  last = y
  test(!escarpment(a, y + 1.72, b, 0.28), 'trail blocked')
  test(developed(a, b), 'trail occupied')
}
for (let u = -38; u <= 38; u += 0.15) {
  const a = x + u,
    b = z + walkway,
    y = ground(a, b)
  test(!escarpment(a, y + 1.72, b, 0.28), 'shelf blocked')
  test(y > 3.11 && y < 3.51, 'shelf height')
  test(developed(a, b), 'shelf occupied')
}
for (let v = 3; v < 123; v += 0.5) {
  for (let u = -0.77; u < 0.77; u += 0.11) {
    const a = x + brook(v) + breadth(v) * u,
      b = z + v,
      h = ground(a, b)
    test(poolLevel(a, b, h) === sourceLevel(v), 'dry source at ' + v + ' m')
  }
}
for (let f of [24, 30, 60, 98, 120, 144, 180, 244]) {
  for (let u of [-10, -7, -3, 0, 3, 7, 10]) {
    let p = { x: x + u, z: z + 3.07, y: sourceLevel(3.07) + 0.55, mode: 'walk', now: 0 }
    let contact = 0
    while (!p.splash && p.now < 3.29) {
      p.now += 1 / f
      test(followCurrent(p, 1 / f), 'spill')
      if (p.y < 0.6) contact++
    }
    test(!!p.splash && contact >= 1 && p.wet && p.y === 0.55, 'water entry')
    test(openWater(p.x, p.z), 'unsafe recovery')
    test(Math.abs(p.splash - 3.015) < 0.063, 'incorrect flight time')
  }
  const boat = { x, z: z - 104, yaw: Math.PI, now: 0 }
  launch(boat)
  for (let i = 0; i < 10 * f; i++) {
    boat.now += 1 / f
    sail(boat, 1 / f, 1, 0, false, false)
    test(openWater(boat.x, boat.z), 'grounded boat')
  }
  test(boat.z > z - 18 && boat.z < z - 16.65, 'bridge transit')
}
console.log({ checks, steepestGrade: peak })
