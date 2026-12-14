import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, X, Z, C, hash, mod, shift, wrap } from '../src/land.js'
import { signal, path, train, carAt, traffic, startAt, pavement } from '../src/traffic.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
let worst = Infinity,
  closest,
  topSpeed = 0,
  lowest = Infinity,
  checks = 0,
  maxJerk = 0
const details = {}
for (let town of [false, true])
  for (let offset = -4; offset <= 4; offset++) {
    if (!town && offset !== 0) continue
    for (let axis of [0, 1])
      for (let dir of [-1, 1]) {
        let L = axis ? Z : X
        let previous = new Array(12)
        for (let tick = 0; tick <= 4800; tick++) {
          let t = tick * 0.01
          const cars = []
          for (let k = 0; k < 4; k++)
            for (let group of [0, 1, 2]) {
              let { cycle, u } = train(axis, dir, k, group, t)
              let d = path(axis, k, dir, town, offset, u)
              if (Math.abs(d) < 9.6) {
                assert.equal(
                  signal(t, axis, offset),
                  2,
                  JSON.stringify({ axis, k, dir, town, offset, u, t, d }),
                )
              }
              let total = cycle * L + d
              const key = k * 3 + group
              if (tick) {
                let v = (total - previous[key].total) * 100
                topSpeed = Math.max(topSpeed, v)
                lowest = Math.min(lowest, v)
                if (tick > 1) maxJerk = Math.max(maxJerk, 100 * Math.abs(v - previous[key].v))
                previous[key] = { v, total }
              } else previous[key] = { total }
              cars.push(d)
              checks++
            }
          cars.sort((a, b) => a - b)
          for (let j = 0; j < 12; j++) {
            const dist = (j < 11 ? cars[j + 1] : cars[0] + L) - cars[j]
            if (dist < worst) {
              worst = dist
              closest = { town, axis, dir, t, offset, cars }
            }
          }
        }
      }
  }
console.log({ worst, closest, topSpeed, lowest, checks, maxJerk })
assert.ok(worst >= 6.25)
assert.ok(lowest >= -1e-5)
assert.ok(topSpeed < 29)
assert.ok(maxJerk < 7)
let walkerChecks = 0,
  crossings = 0,
  greatestStride = 0
for (let [i, j] of [
  [-15, 19],
  [26, 3],
  [3, -16],
  [32, 17],
  [-32, 17],
]) {
  for (let axis of [0, 1])
    for (let side of [-1, 1])
      for (let k = 0; k < 12; k++) {
        let prev
        for (let tick = 0; tick <= 5760; tick++) {
          const t = tick / 10
          const v = pavement(axis, i, j, side, k, t)
          if (prev) {
            greatestStride = Math.max(greatestStride, Math.hypot(v.x - prev.x, v.z - prev.z))
          }
          prev = v
          const delta = axis ? v.z - j * Z : v.x - i * X - shift(v.z)
          if (Math.abs(delta) < 5.39) {
            assert.equal(signal(t, axis, startAt(i, j)), 2)
            crossings++
          }
          walkerChecks++
        }
      }
}
assert.ok(greatestStride < 0.215)
console.log({ walkerChecks, crossings, greatestStride })

{
  const { passingRoom } = await import('../src/traffic.js')
  let escapes = 0,
    nearest = 100
  for (let i = -56; i <= 56; i++)
    for (let j = -32; j <= 32; j++) {
      const lateral = i * 0.05,
        longitudinal = j * 0.1
      const gap = lateral + passingRoom(lateral, longitudinal, 1)
      nearest = Math.min(nearest, Math.abs(gap))
      if (Math.abs(gap) < 2.3269) throw Error('Cyclist clearance ' + gap)
      if (passingRoom(lateral, 35, -1) !== 0) throw Error('Passing offset persists')
      escapes++
    }
  console.log('Simulated low-speed car passes', escapes, 'minimum centre separation', nearest)
}
