// Verify a real walk to the closed back door and out into the yard
// against the streamed stair geometry. Step the input simulation at
// different rates and include the camera's support filter.
import { readFileSync } from 'node:fs'
export async function audit(page, o = {}) {
  const homes = JSON.parse(readFileSync('qa/lab/stepIns.json')).waypoints
  const list = (o.cases || [57, 58, 65, 67, 11, 9, 45]).map((id) =>
    homes.find((q) => q.kind === (o.group || 'mill') && q.id === id),
  )
  if (list.some((q) => !q))
    throw Error('Door missing. Check the site ids in qa/lab/stepIns.json after running roads/rearSurvey.js')
  const results = []
  for (const q of list) {
    const run = await page.evaluate(
      ({ q, hz, scale }) => {
        const { p, ground, keys, settings, frame, stand, move, landAt, scene } = check
        const { target, at, yaw, y } = q
        const measure = () => Math.hypot(target.x - p.x, target.z - p.z)
        keys.clear()
        stand({
          at: [at.x, at.z],
          yaw,
          pitch: -0.164,
          hour: 14.349,
          weather: 0,
          time: 38.11,
          fov: 68,
          slug: 'stoop',
        })
        settings.scale = scale
        frame(performance.now(), undefined, 38.11)
        const logs = []
        const tiles = scene.children.filter((t) => t.userData.kind === 'verandas')
        const count = tiles.reduce((k, c) => k + (c.geometry.userData.bounds?.length || 0), 0)
        for (let rate of hz) {
          landAt(at.x, at.z, yaw, 0)
          const state = {
            id: q.id,
            hz: rate,
            steps: q.count,
            start: measure(),
            ticks: 0,
            high: 0,
            jump: 0,
            near: 10,
            y: 0,
            relative: 0,
            offset: 0,
            ready: tiles.length,
            count,
          }
          let time = 0
          const walk = (away, key) => {
            keys.add(key)
            let stuck = 0
            for (let k = 0; k < rate * 7; k++) {
              const c = p.y + p.bob,
                last = measure(),
                current = p.y
              move(1 / rate)
              const dx = p.x - target.x,
                dz = p.z - target.z
              state.high = Math.max(state.high, Math.abs(current - p.y))
              state.jump = Math.max(state.jump, Math.abs(c - p.y - p.bob))
              state.offset = Math.max(state.offset, Math.abs(dx * Math.cos(yaw) + dz * Math.sin(yaw)))
              state.ticks++
              if (Math.abs(last - measure()) < 0.001) stuck++
              else stuck = 0
              if (away ? measure() >= state.start - 0.09 : measure() < 0.323) break
              if (stuck > rate * 0.357 || p.wet) break
            }
            keys.clear()
          }
          walk(false, 'KeyW')
          state.near = measure()
          state.y = p.y - 1.72
          state.relative = state.y - ground(p.x, p.z)
          state.landing = Math.abs(state.y - y)
          walk(true, 'KeyS')
          state.end = measure()
          state.ok =
            state.near < 0.395 &&
            state.offset < 0.129 &&
            state.landing < 0.025 &&
            state.end > state.start - 0.128 &&
            state.jump < 0.136
          logs.push(state)
        }
        return logs
      },
      { q, hz: o.hz || [30, 60, 120], scale: o.scale || 0.477 },
    )
    results.push(...run)
  }
  return {
    results,
    summary: {
      ok: results.filter((r) => r.ok).length,
      n: results.length,
      ticks: results.reduce((s, t) => s + t.ticks, 0),
      step: Math.max(...results.map((t) => t.high)),
      jump: Math.max(...results.map((t) => t.jump)),
      faults: results.filter((r) => !r.ok).slice(0, 2),
    },
  }
}
