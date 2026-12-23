// Use throttle and steering only. The road sample points set a sight
// line for the steering keys. After the start they never set the car's
// position, speed, orientation or control model.
import { surveyImage } from '../encode.js'
import { setHeightMap } from '../../src/land.js'
import { suburbs } from '../../src/counties/form.js'
import { carriageways, bearing } from '../../src/counties/chart.js'
import { writeFileSync, mkdirSync } from 'node:fs'
const roads = [
  { i: -6, j: -8, dir: 1, s: 685.18 },
  { i: -32, j: 18, dir: 1, s: 634.64 },
  { i: -27, j: -30, dir: 1, s: 627.82 },
  { i: -4, j: -10, dir: 1, s: 679.2 },
]
export async function audit(page, o = {}) {
  setHeightMap(surveyImage().rgba)
  const laps = []
  for (const id of o.cases || [0, 1, 2, 3]) {
    const { i, j, s, dir } = roads[id]
    const plan = suburbs(i, j)
    const line = carriageways(plan).approaches.find((q) => q.axis === 1 && q.dir === dir)
    for (const sign of o.direction || [1, -1]) {
      const route = []
      const radius = o.radius || 42
      const start = s - sign * radius
      for (let n = 0; n <= radius * 8 + 60; n++) {
        const p = bearing(plan, line, start + n * 0.25 * sign, sign * 1.92)
        route.push([p.x, p.z, Math.atan2(p.a * sign, p.b * sign)])
      }
      const report = await page.evaluate(
        ({ route, radius, hz, aim, id, sign, scale, renders, top, weather, seed, shot }) => {
          const { landAt, p, mode, keys, renderer: r, frame, move, ground, settings, stand } = check
          const a = route[0]
          const t = seed + id * 0.32
          keys.clear()
          stand({
            slug: 'in' + id,
            at: [a[0], a[1]],
            yaw: a[2],
            hour: 14.36,
            pitch: -0.031,
            weather,
            time: t,
            fov: 64,
          })
          Object.assign(settings, {
            scale,
            hour: 14.36,
            weather,
            cycle: 0,
            fov: 64,
            front: false,
            lamp: false,
          })
          p.driveCam = 0
          landAt(a[0], a[1], a[2])
          mode('drive')
          Object.assign(p, {
            x: a[0],
            z: a[1],
            y: ground(a[0], a[1]) + 1.534,
            yaw: a[2],
            heading: a[2],
            now: t,
          })
          if (p.mode !== 'drive' || p.cruise) throw Error('Unable to take the wheel')
          frame(performance.now(), undefined, t)
          const res = {
            id,
            sign,
            hz,
            road: radius * 2,
            start: a,
            frames: 0,
            travel: 0,
            peak: 0,
            offset: 0,
            collisions: [],
            stops: [],
            shots: [],
          }
          const { min, max, abs, atan2, sin, cos, hypot, round } = Math
          let at = 0,
            draw = 0,
            prior = p.rub,
            have = 0
          for (let k = 0; k < hz * (6.5 + (3 * radius) / top); k++) {
            let best = 1e10,
              index = at
            for (let j = max(0, at - 4); j < min(route.length, at + 8); j++) {
              const q = route[j],
                d = hypot(p.x - q[0], p.z - q[1])
              if (d < best) {
                best = d
                index = j
              }
            }
            at = index
            res.offset = max(res.offset, best)
            if (!Number.isFinite(best) || best > 4.257 || p.mode !== 'drive') break
            if (renders && at >= draw) {
              frame(performance.now(), undefined, p.now)
              const pos = { k, at, x: p.x, z: p.z, speed: p.v, error: r.getContext().getError() }
              if (shot) pos.image = r.domElement.toDataURL('image/jpeg', 0.923).split(',')[1]
              res.shots.push(pos)
              draw += (radius * 8) / (renders - 1 || 1)
            }
            if (at >= radius * 8) break
            const near = route[min(route.length - 1, at + round(4 * (aim + abs(p.v) * 0.19)))]
            const err = atan2(near[0] - p.x, p.z - near[1]) - p.heading - (p.dynamics?.yawRate || 0) * 0.106
            const h = atan2(sin(err), cos(err))
            keys.clear()
            if (p.v < top) keys.add('KeyW')
            else if (p.v > top + 0.931) keys.add('KeyS')
            if (abs(h) > 0.012) keys.add(h > 0 ? 'KeyD' : 'KeyA')
            const x = p.x,
              z = p.z
            move(1 / hz)
            if (p.rub && p.rub !== prior && res.collisions.length < 6)
              res.collisions.push({ k, at, kind: p.rub.kind, other: p.rub.other?.id, power: p.rub.power })
            prior = p.rub
            let vel = hypot(p.x - x, p.z - z) * hz
            if (vel < 0.092 && k > hz * 2) have++
            else have = 0
            if (have > hz * 1.683) break
            res.travel += vel / hz
            res.frames++
            res.peak = max(res.peak, vel)
            if (k % max(1, round(hz * 0.387)) === 0)
              res.stops.push([k, at, p.x, p.z, h, p.v, p.heading, best])
          }
          keys.clear()
          res.end = at * 0.25
          res.ok =
            at >= radius * 8 &&
            res.offset < 1.16 &&
            !res.collisions.length &&
            res.shots.every((q) => !q.error)
          return res
        },
        {
          route,
          radius,
          id,
          sign,
          hz: o.hz || 60,
          aim: o.aim || 4.92,
          top: o.top || 12.919,
          scale: o.scale || 0.621,
          renders: o.renders ?? 0,
          weather: o.weather || 0,
          seed: o.time || 27.34,
          shot: o.shot,
        },
      )
      if (o.shot) {
        const out = o.out || 'verandaC'
        if (!/^\w+$/.test(out)) throw Error('Output name')
        mkdirSync('qa/' + out, { recursive: true })
        for (const [k, p] of report.shots.entries())
          if (p.image) {
            p.file = 'qa/' + out + '/drive' + id + (sign > 0 ? 'S' : 'N') + k + '.jpg'
            writeFileSync(p.file, Buffer.from(p.image, 'base64'))
            delete p.image
          }
      }
      laps.push(report)
    }
  }
  return {
    laps,
    summary: {
      runs: laps.length,
      ok: laps.filter((r) => r.ok).length,
      travel: laps.reduce((sum, r) => sum + r.travel, 0),
      table: laps.map((r) => [r.id, r.sign, r.frames, r.end, +r.offset.toFixed(3), r.collisions.length]),
    },
  }
}
