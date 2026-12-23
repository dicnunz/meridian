// Take the car from the Works yard, turn at the sign and drive a little
// over a mile in each direction. The player controller gets analogue
// inputs. No changes to pose, time, velocity, traffic or lane ownership.
// The pair of runs intentionally differs only in following distance.
import assert from 'node:assert/strict'
import { fleet } from '../../src/motors/tuning.js'
import { surveyImage } from '../encode.js'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground } from '../../src/land.js'
import { atLane } from '../../src/roads/movements.js'
import { nearestLane } from '../../src/roads/locator.js'
import { factoryWay } from '../../src/works/approach.js'
import { test } from './slipTrial.js'
import { audit } from './turnout.js'
const { abs, PI, hypot, max } = Math
setHeightMap(process.env.SURVEY ? readFileSync(process.env.SURVEY) : surveyImage().rgba)
const aim = 1750
const pts = (direction) => {
  const { x, z } = factoryWay[0]
  const near = nearestLane(x, z, direction * PI)
  const q = near.lane
  const points = []
  let m = q,
    a = near.at
  for (let i = 0; i <= aim + 20; i++) {
    if (a > m.length) {
      a -= m.length
      m = m.next
    }
    const r = atLane(m, a)
    if (points.length) {
      const [x0, z0] = points.at(-1)
      assert(abs(hypot(x0 - r.x, z0 - r.z) - 1) < 0.02)
    }
    points.push([r.x, r.z, r.fx, r.fz])
    a++
  }
  // The service lane meets the near edge of the county pavement, so
  // turning left takes us across the other lane before we straighten.
  assert(abs(near.distance - (direction ? 5.23 : 1.075)) < 0.04)
  let c = 0.0,
    grade = 0,
    sharp
  for (let i = 2; i < points.length; i++) {
    const [ax, az, fx, fz] = points[i],
      [bx, bz, gx, gz] = points[i - 2]
    grade = max(grade, abs(ground(ax, az) - ground(bx, bz)) * 0.5)
    const curvature = hypot(fx - gx, fz - gz) / 2
    if (curvature > c) {
      c = curvature
      sharp = i
    }
  }
  console.log(
    ['north', 'south'][direction],
    'lane',
    q.key,
    'grade',
    grade,
    'sharpest curve',
    c,
    'at',
    sharp,
  )
  return points
}
const roads = [pts(0), pts(1)]

const controller = async (page, direction, dt, respond) => {
  const result = await page.evaluate(
    ({ points, tune, dt, aim, respond }) => {
      const { p, keys, analog, move } = check
      const { sin, cos, atan, abs, hypot, max, min, tan, sqrt } = Math
      const { length: wheel, lock } = tune
      const start = [p.x, p.z, p.heading, p.v, p.mode, p.now, p.model]
      if (p.mode !== 'drive' || keys.size || p.cruise) throw Error('Not ready')
      // Tangent cubic from the shoulder into the centre of the chosen lane.
      const curve = []
      const [cx, cz, fx, fz] = points[12]
      const d = hypot(cx - p.x, cz - p.z)
      const sample = (u, h, k, v, t) =>
        u * (1 - t) ** 3 + 3 * h * t * (1 - t) ** 2 + 3 * k * t * t * (1 - t) + v * t * t * t
      for (let i = 0; i < 32; i++) {
        const t = i / 32
        curve.push([
          sample(p.x, p.x + sin(p.heading) * 0.52 * d, cx - fx * 0.38 * d, cx, t),
          sample(p.z, p.z - cos(p.heading) * 0.52 * d, cz - fz * 0.38 * d, cz, t),
        ])
      }
      const path = curve.concat(points.slice(12))
      const last = aim + 20
      let cursor = 0,
        time = 0,
        travel = 0,
        peak = 0,
        lowest = 99,
        off = 0,
        mean = 0,
        worst = 0,
        maxSlope = 0,
        coast = 0,
        rise = 0,
        shake = 0,
        roughest = [],
        springRise = 0,
        bob = 0,
        springPeak = [],
        shakes = 0
      const follow = new Set()
      const traffic = check.physicalTraffic.countyRoads.cars
      let minGap = 1e6,
        track = 0,
        stepDown = 0
      let event = '',
        target = 0
      const clamp = (x) => max(-1, min(x, 1))
      const tap = (i) => {
        const q = path[i]
        return (p.x - q[0]) ** 2 + (p.z - q[1]) ** 2
      }
      let count = 0
      for (; time < aim * 0.15 + 40; time += dt) {
        let k = cursor,
          d = tap(cursor)
        for (let i = max(0, cursor - 3); i < min(cursor + 12, path.length); i++) {
          const f = tap(i)
          if (f < d) {
            k = i
            d = f
          }
        }
        cursor = k
        if (k >= last) break
        // Distance measured to local segment, independent of target spacing.
        const [x, z] = path[k],
          [bx, bz] = path[k + 1],
          tx = bx - x,
          tz = bz - z
        const norm = hypot(tx, tz)
        const side = ((p.x - x) * tz - (p.z - z) * tx) / norm
        const v = max(p.v, 0)
        const look = 4.7 + 0.398 * v
        let j = k,
          step = ((p.x - x) * tx + (p.z - z) * tz) / norm + look
        let ax = x,
          az = z
        while (j < path.length - 1) {
          const [u, w] = path[j++],
            [g, h] = path[j]
          const s = hypot(g - u, h - w)
          if (step <= s) {
            ax = u + ((g - u) * step) / s
            az = w + ((h - w) * step) / s
            break
          }
          step -= s
        }
        const rx = p.x - sin(p.heading) * 0.47 * wheel,
          rz = p.z + cos(p.heading) * 0.47 * wheel
        const dx = ax - rx,
          dz = az - rz
        const across = dx * cos(p.heading) + dz * sin(p.heading)
        let control = atan((2 * wheel * across) / (dx * dx + dz * dz))
        const range = atan((13.94 * wheel) / (v * v + (13.94 * wheel) / tan(lock)))
        control = clamp(control / range)
        analog.moveX = clamp((1.05 * control) / (0.762 + 0.238 * abs(control)))
        target = min(18, 6.32 + max(0, k - 32) * 0.21)
        for (let a = max(k, 33); a < min(k + 60, path.length - 2); a += 3) {
          const [, , fx, fz] = path[a],
            [, , gx, gz] = path[a + 2]
          const curve = hypot(fx - gx, fz - gz) * 0.5
          target = min(target, sqrt(2.86 / max(0.0001, curve) + 5.89 * (a - k)))
        }
        // A second pass keeps driving at road speed instead of yielding
        // to the car ahead. It must hit that same car and dent both.
        if (respond && k > 15)
          for (const other of traffic.values()) {
            const a = other.x - p.x,
              b = other.z - p.z
            if (a * a + b * b > 70 * 70) continue
            let index = k,
              dist = Infinity
            for (let t = k; t < min(k + 76, path.length); t++) {
              const u = path[t],
                d = (other.x - u[0]) ** 2 + (other.z - u[1]) ** 2
              if (d < dist) {
                index = t
                dist = d
              }
            }
            if (index < k + 1 || dist > 2.5 ** 2) continue
            const [u, w] = path[index],
              [u0, w0] = path[index - 1]
            if ((u - u0) * other.fx + (w - w0) * other.fz < 0.37) continue
            const gap = hypot(a, b) - 4.9
            const limit = other.speed * other.mult + 0.45 * (gap - 3.2 - 1.45 * v)
            minGap = min(gap, minGap)
            if (target > limit) {
              target = max(0, limit)
              follow.add(other.uid)
              track += dt
            }
          }
        analog.moveY = -clamp((target - p.v) * 0.3 + 0.115)
        if (analog.moveY > 0.12) stepDown += dt
        if (abs(side) > worst) {
          worst = abs(side)
          off = k
        }
        if (k > 52) {
          peak = max(peak, v)
          lowest = min(lowest, v)
          mean += abs(side)
          count++
        }
        const beforeX = p.x,
          beforeZ = p.z,
          y = p.y,
          mount = p.dynamics?.heaveLoad || 0
        move(dt)
        const span = hypot(p.x - beforeX, p.z - beforeZ)
        travel += span
        const uphill = (p.y - y) / dt
        if (p.dynamics?.terrainY !== p.y) throw Error('Stale wheel plane')
        const rebound = uphill + ((p.dynamics?.heaveLoad || 0) - mount) / dt
        if (p.v > 1) {
          if (abs(uphill - rise) > 0.5) shakes++
          if (abs(uphill - rise) > shake) {
            roughest = [k, p.x, p.z, p.v, rise, uphill, p.y, p.dynamics?.grade, p.dynamics?.heave]
            shake = abs(uphill - rise)
          }
          if (abs(rebound - springRise) > bob) {
            springPeak = [k, p.x, p.z, p.v, springRise, rebound]
            bob = abs(rebound - springRise)
          }
        }
        springRise = rebound
        rise = uphill
        maxSlope = max(maxSlope, abs(p.dynamics?.grade || 0))
        if (
          p.rub ||
          p.markerTap ||
          p.wet ||
          p.mode !== 'drive' ||
          !isFinite(p.x + p.z + p.v) ||
          abs(side) > 3.6
        )
          event = 'contact'
        if (p.v < 0.1 && time > 2) coast += dt
        if (coast > 2) event = 'stalled'
        if (event) break
      }
      const hit = p.rub
      const incident = check.physicalTraffic.incidents.get(hit?.other)
      const contact = hit
        ? {
            uid: hit.other,
            force: hit.force,
            fore: hit.forward,
            side: hit.side,
            loss: hit.along,
            driver: p.dents?.[0],
            other: incident?.dents?.[0],
          }
        : null
      const final = [p.x, p.z, p.v, p.mode, p.now]
      keys.clear()
      analog.moveX = analog.moveY = 0
      // The driver stops in lane. Measure motion after the collision and
      // check that both contact patches stay attached to their car bodies.
      let shift = null
      if (incident) {
        const { x, z } = incident.body
        keys.add('Space')
        for (let i = 0; i < Math.ceil(4 / dt); i++) move(dt)
        keys.clear()
        const b = incident.body
        shift = {
          metres: hypot(b.x - x, b.z - z),
          gap: hypot(b.x - p.x, b.z - p.z),
          speed: p.v,
          retained: p.dents?.length && incident.dents?.length,
        }
      }
      return {
        start,
        event,
        contact,
        dt,
        final,
        follow: [...follow],
        track,
        stepDown,
        minGap,
        cursor,
        travel,
        peak,
        worst,
        off,
        mean: mean / count,
        count,
        lowest,
        maxSlope,
        shake,
        shakes,
        roughest,
        bob,
        springPeak,
        shift,
      }
    },
    { points: roads[direction], dt, tune: fleet[5], aim, respond },
  )
  console.log(respond ? 'follow' : 'close', direction, JSON.stringify(result))
  return result
}

await test(async (page) => {
  for (const hz of process.argv.includes('--all') ? [60, 24, 30, 48, 90, 120, 144] : [60]) {
    for (const dir of [1, 0]) {
      const drive = async (respond) => {
        const { summary } = await audit(page, { dry: true, out: 'trafficMile' + dir })
        const result = await controller(page, dir, 1 / hz, respond)
        const { start } = result
        assert.equal(start[0], summary.end[0])
        assert.equal(start[1], summary.end[2])
        assert.equal(start[6], 5)
        assert(result.worst < 0.95 && result.mean < 0.09)
        return result
      }
      const a = await drive(true)
      assert(a.travel > 1740 && a.cursor >= aim + 20 && a.peak > 17)
      assert(a.follow.length && a.minGap > 5 && a.track > 10 && a.event === '')
      assert(a.shakes === 0 && a.bob < 0.4)
      const b = await drive(false)
      const { contact: hit, shift } = b
      assert(hit && a.follow.includes(hit.uid))
      assert(hit.fore > 1.82 && abs(hit.side) < 0.9 && hit.force > 2 && hit.loss < -0.9)
      assert(hit.driver.z > 1 && hit.other.z < -1)
      assert(shift.retained && abs(shift.speed) < 0.05 && shift.metres > 8 && shift.gap > 4.8)
    }
  }
})
