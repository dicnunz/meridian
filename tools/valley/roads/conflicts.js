// Sample every movement in one complete cycle, including vehicles
// that are absent on a particular day. Use the longest and widest
// body together and both axes of each of the two vehicles.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, wrap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { atLane } from '../../../src/roads/movements.js'
import { service, period } from '../../../src/roads/pulse.js'
import { departure } from '../../../src/roads/pace.js'
import { halfWidth, halfLength } from '../../../src/motors/platform.js'
const { abs, max, min, hypot, round } = Math
const amax = Math.max(...Array.from({ length: 8 }, (_, i) => halfLength(i)))
const bmax = Math.max(...Array.from({ length: 8 }, (_, i) => halfWidth(i)))
setHeightMap(surveyImage().rgba)
const net = streets(),
  started = performance.now(),
  { crossings, lanes } = service(net)
const strict = process.argv.includes('--strict')
const rate = +process.argv[2] || 6
const active = []
function separation(a, b, x, z) {
  const forward = Math.abs(a.fx * b.fx + a.fz * b.fz)
  const across = Math.abs(a.fz * b.fx - a.fx * b.fz)
  const along = amax * (1 + forward) + bmax * across
  const wide = bmax * (1 + forward) + amax * across
  return max(
    abs(x * a.fx + z * a.fz) - along,
    abs(x * a.fz - z * a.fx) - wide,
    abs(x * b.fx + z * b.fz) - along,
    abs(x * b.fz - z * b.fx) - wide,
  )
}
let pairs = 0,
  vehicles = 0,
  checks = 0,
  nearest = 100,
  spacing = 1e5,
  controlled = 0
const failures = [],
  sites = []
const order = []
let last = performance.now()
for (let turns of crossings)
  if (turns) {
    const n = turns[0].node
    if (process.argv.includes('--rural') && (turns.length < 3 || turns[0].managed)) continue
    if (process.argv.includes('--signal') && !turns[0].signal) continue
    if (process.argv.includes('--case') && n.key !== +process.argv[process.argv.indexOf('--case') + 1])
      continue
    if (turns[0].managed) controlled++
    order.length = 0
    for (let c of turns) {
      const l = lanes[c.entry]
      for (let k = 0; k < 4; k++)
        order.push({ k, stamp: c.time[k], range: c.managed ? 24 : min(23.85, 47 / c.speed), c, l })
    }
    const worst = [100]
    let minimum = 100
    for (let i = 0; i < period * rate; i++) {
      let t = i / rate
      let count = 0
      for (const r of order) {
        const { c, k, l } = r
        const delta = t - r.stamp - period * round((t - r.stamp) / period)
        if (abs(delta) > r.range) continue
        const use = delta >= 0 ? l.next : l
        const v = (active[count] ??= {})
        const moment = c.time[k] + delta + (delta >= 0 ? 0 : period * l.waves)
        departure(use, k, moment, t, v)
        vehicles++
        if ((delta >= 0 ? v.at : l.length - v.at) > 43) continue
        atLane(use, v.at, v)
        v.entry = l.key
        v.channel = k
        v.delta = delta
        count++
      }
      for (let j = 0; j < count; j++)
        for (let b = j + 1; b < count; b++) {
          const u = active[j],
            v = active[b]
          pairs++
          const z = u.z - v.z
          if (abs(z) > 9) continue
          const x = wrap(u.x - v.x)
          if (abs(x) > 9) continue
          checks++
          const gap = separation(u, v, x, z)
          spacing = min(spacing, hypot(x, z))
          if (gap >= minimum) continue
          minimum = gap
          worst[0] = gap
          worst[1] = t
          worst[2] = [u.entry, u.channel, +u.delta.toFixed(2), +u.speed.toFixed(2)]
          worst[3] = [v.entry, v.channel, +v.delta.toFixed(2), +v.speed.toFixed(2)]
          worst[4] = [+x.toFixed(2), +z.toFixed(2)]
        }
    }
    if (minimum < 0.38) {
      failures.push([n.key, n.i, n.j, n.flags, turns.length, ...worst])
    }
    nearest = min(nearest, minimum)
    sites.push([n.key, minimum])
  }
console.log({
  duration: (performance.now() - started) * 0.001,
  vehicles,
  pairs,
  checks,
  nearest,
  spacing,
  cases: failures.length,
  controlled,
})
console.log(JSON.stringify(failures.slice(0, 12)))
if (strict) assert(!failures.length)
