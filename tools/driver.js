import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, X, Z, shift, mod, urban, wrap } from '../src/land.js'
import { traffic, signal, startAt } from '../src/traffic.js'
import { followRoad } from '../src/driver.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
const stats = { crossed: 0, stopped: 0, early: 0, late: 0, missed: 0, closest: 100, steps: 0, maxdecel: 0 }
let worst, stopCase
const cases = []
let matrix = process.argv.includes('--matrix')
for (let run = 0; run < (matrix ? 4 : 1); run++)
  for (let [i, j] of [
    [-15, 19],
    [26, 3],
    [0, -16],
    [4, -13],
    [-32, 4],
  ]) {
    const u = urban(i, j)
    for (let axis of [0, 1])
      for (let dir of [-1, 1])
        for (let start = 0; start < 48; start += 1.5) {
          const p = {
            mode: 'drive',
            now: start,
            v: [15, 0, 33, 8][run],
            cruise: { along: !!axis, dir, index: axis ? i : j },
          }
          const offset = startAt(i, j)
          let gap = [188, 332, 512, 126][run],
            stopped = false,
            crossed = false
          const key = { i, j, axis, dir, start, run }
          for (let tick = 0; tick < 2170; tick++) {
            let dt = 0.05
            p.z = j * Z + (axis ? -dir * gap : dir * 2.12)
            p.x = wrap(i * X + shift(axis ? p.z : j * Z) + (axis ? -dir * 2.12 : -dir * gap))
            const v = p.v
            const s = axis ? Math.hypot(1, (shift(p.z + 4) - shift(p.z - 4)) / 8) : 1
            followRoad(p, run === 2 || run === 1, dt)
            if (stats.maxdecel < (v - p.v) / dt) {
              stats.maxdecel = (v - p.v) / dt
              stopCase = { ...key, tick, gap, v, next: p.v, cap: p.cruise.permitted, goal: p.cruise.goal }
            }
            const phase = mod(p.now - 24 * axis - offset, 48)
            if (tick % 2 === 0) {
              traffic(
                p,
                p.now,
                (v, ax, sign) => {
                  let d = Math.hypot(v.x - p.x, v.z - p.z)
                  if (ax === axis && sign !== dir) return
                  if (d < stats.closest) {
                    stats.closest = d
                    worst = { ...key, tick, phase, gap, v, pv: p.v, ax, sign, urban: u }
                  }
                },
                12,
              )
            }
            if (!stopped && p.v < 0.1) {
              stats.stopped++
              stopped = true
            }
            let prev = gap
            gap -= (p.v * dt) / s
            if (prev >= 10 && gap < 10 && u && phase > 21) {
              stats.early++
              if (cases.length < 6) cases.push({ ...key, tick, phase, gap, v: p.v, stopped })
            }
            if (prev >= 0 && gap < 0) {
              if (u && phase > 23) {
                stats.late++
                if (cases.length < 6) cases.push({ ...key, tick, phase, gap, v: p.v, stopped })
              }
              crossed = true
              stats.crossed++
            }
            p.now += dt
            stats.steps++
            if (gap < -24) break
          }
          if (!crossed) {
            stats.missed++
            if (cases.length < 6) cases.push({ ...key, gap, stopped, v: p.v })
          }
        }
  }
console.log({ stats, worst, cases, stopCase })
assert.equal(stats.missed, 0)
assert.equal(stats.late, 0)
assert.equal(stats.early, 0)
assert.ok(stats.closest > 5.2)
assert.ok(stats.maxdecel < 6.4)
