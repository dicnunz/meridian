// Use the public controls and the normal local collision system to
// cross a complete village green. Repeat forwards and back at
// different movement update rates. Run both survey tools first.
import { readFileSync } from 'node:fs'
import { curve } from '../../src/mill/course.js'
export async function audit(page, o = {}) {
  const key = o.key ?? 14688
  const groups = JSON.parse(readFileSync('qa/works/tmp/pathsFull.json')).cases
  const cases = JSON.parse(readFileSync('qa/lab/villageGreens.json'))
  const row = groups.find((s) => s.key === key)
  const g = cases.find((s) => s.key === key)
  const start = row.look[0]
  const side = g.slot < 2 ? -1 : 1
  const q = {
    plan: { mx: start.x - start.u - (g.drift * start.v) / g.depth, z: start.z - side * start.v },
    garden: { side, h: g.depth, drift: g.drift },
  }
  const nodes = []
  const n = Math.ceil((g.depth - 14) * 0.61)
  for (let k = 0; k <= n; k++) {
    const t = curve(q, g.a, g.b, 7.8 + ((g.depth - 14) * k) / n)
    nodes.push([t.x, t.z])
  }
  const laps = await page.evaluate(
    ({ nodes, runs }) => {
      const { stand, move, p, keys, settings, frame, ground, blocked, landAt } = check
      const result = []
      const dir = (n, o) => Math.atan2(o[0] - n[0], n[1] - o[1])
      const place = nodes[Math.floor(nodes.length / 2)]
      keys.clear()
      stand({
        slug: 'green',
        at: place,
        yaw: dir(nodes[0], nodes.at(-1)),
        hour: 14.83,
        pitch: -0.08,
        weather: 0,
        time: 14.2,
        fov: 60,
      })
      settings.scale = 0.399
      frame(performance.now(), undefined, 14.2)
      try {
        for (const [hz, run, reverse] of runs) {
          const way = reverse ? [...nodes].reverse() : nodes
          const log = {
            hz,
            run,
            reverse,
            frames: 0,
            travel: 0,
            camera: 0,
            highest: 0,
            ground: 0,
            drift: 0,
            ok: true,
          }
          landAt(...way[0], dir(way[0], way[1]), 0)
          keys.clear()
          keys.add('KeyW')
          if (run) keys.add('ShiftLeft')
          for (let k = 1; k < way.length; k++) {
            const [x, z] = way[k]
            let previous = 1e6,
              failed = 0
            const limit = run ? 0.36 : 0.185
            for (let tick = 0; tick < 7 * hz; tick++) {
              const { x: a, z: b, y, bob } = p
              const d = Math.hypot(x - a, z - b)
              if (d < limit) break
              const bearing = Math.atan2(x - a, b - z)
              if (d > 0.35 || !run) p.yaw = bearing
              move(1 / hz)
              log.frames++
              log.travel += Math.hypot(p.x - a, p.z - b)
              log.camera = Math.max(log.camera, Math.abs(p.y + p.bob - y - bob))
              log.highest = Math.max(log.highest, Math.abs(p.y - y))
              log.ground = Math.max(log.ground, Math.abs(p.y - 1.72 - ground(p.x, p.z)))
              const [u, v] = way[k - 1]
              const drift = Math.abs((p.x - u) * (z - v) - (p.z - v) * (x - u)) / Math.hypot(x - u, z - v)
              log.drift = Math.max(log.drift, drift)
              failed = previous < d + 0.000001 ? failed + 1 : 0
              previous = d
              if (failed > hz * 0.38 || p.wet || !Number.isFinite(d + p.y)) break
            }
            const distance = Math.hypot(x - p.x, z - p.z)
            if (!(distance <= limit && Number.isFinite(log.travel + log.ground + log.camera) && !p.wet)) {
              log.here = [p.x, p.z, p.y]
              log.next = [x, z]
              log.at = k
              log.distance = distance
              log.blocked = blocked(
                p.x + (0.07 * (x - p.x)) / distance,
                p.y,
                p.z + (0.07 * (z - p.z)) / distance,
              )
              log.ok = false
              break
            }
          }
          result.push(log)
        }
      } finally {
        keys.clear()
      }
      return result
    },
    {
      nodes,
      runs: o.runs || [
        [60, 0, 0],
        [60, 0, 1],
        [30, 1, 0],
        [120, 1, 1],
        [45, 0, 1],
        [75, 1, 0],
      ],
    },
  )
  return {
    laps,
    summary: {
      key,
      ok: laps.filter((l) => l.ok).length,
      frames: laps.reduce((s, t) => s + t.frames, 0),
      metres: laps.reduce((s, t) => s + t.travel, 0),
      max: Math.max(...laps.map((l) => l.camera)),
      drift: Math.max(...laps.map((l) => l.drift)),
      faults: laps.filter((l) => !l.ok).slice(0, 1),
    },
  }
}
