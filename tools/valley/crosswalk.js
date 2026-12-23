// Start inside the ordinary street streamer and take each zebra crossing
// on foot. Walk and run, both directions, at different simulation rates.
// A road-height probe alone would miss a bin or light pole in our way.
import { X, Z, shift } from '../../src/roads/frame.js'
export async function audit(page, o = {}) {
  const i = o.i ?? 26,
    j = o.j ?? -7
  const route = [
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].map(([u, v]) => {
    const z = j * Z + v * 7.85
    return [i * X + shift(z) + u * 7.85 * Math.hypot(1, shift(z + 0.5) - shift(z - 0.5)), z]
  })
  const laps = await page.evaluate(
    ({ route, reuse }) => {
      const { p, keys, landAt, move, blocked, ground, stand, settings, frame } = check
      if (!reuse || Math.hypot(route[0][0] - p.x, route[0][1] - p.z) > 40) {
        stand({
          slug: 'market',
          at: route[0],
          yaw: -0.214,
          pitch: -0.11,
          hour: 13.34,
          weather: 0,
          time: 19.2,
          fov: 60,
        })
        settings.scale = 0.42
        frame(performance.now(), undefined, 19.2)
      }
      const laps = []
      for (const [hz, run, reverse] of [
        [60, 0, 0],
        [60, 0, 1],
        [30, 1, 0],
        [120, 1, 1],
        [45, 0, 1],
        [75, 1, 0],
      ]) {
        const points = reverse ? [...route].reverse() : route
        keys.clear()
        const [a, b] = points[0]
        landAt(a, b, 0, 0)
        const pass = {
          hz,
          run,
          reverse,
          distance: 0,
          frames: 0,
          largest: 0,
          camera: 0,
          rises: [],
          ok: true,
          log: [],
        }
        for (let k = 1; k < points.length; k++) {
          const [x, z] = points[k]
          const radius = () => Math.hypot(x - p.x, z - p.z)
          let d = radius(),
            stuck = 0
          keys.add('KeyW')
          if (run) keys.add('ShiftLeft')
          const rise = () => p.y - 1.72 - ground(p.x, p.z)
          let lo = rise(),
            hi = lo
          for (let n = 0; n < 18 * hz && d > 0.16; n++) {
            p.yaw = Math.atan2(x - p.x, p.z - z)
            if (d < 1.61) keys.delete('ShiftLeft')
            const { x: before, z: old, y: height, bob } = p
            move(1 / hz)
            const delta = Math.hypot(p.x - before, p.z - old)
            pass.frames++
            pass.distance += delta
            pass.largest = Math.max(pass.largest, Math.abs(p.y - height))
            pass.camera = Math.max(pass.camera, Math.abs(p.y + p.bob - height - bob))
            const grade = rise()
            lo = Math.min(lo, grade)
            hi = Math.max(hi, grade)
            const next = radius()
            stuck = next > d - 1e-5 ? stuck + 1 : 0
            d = next
            if (stuck > hz * 0.617 || p.wet || !Number.isFinite(d + grade)) break
          }
          pass.rises.push([lo, hi, rise()])
          if (!(d <= 0.175 && Number.isFinite(pass.camera) && !p.wet)) {
            pass.log.push({
              here: [p.x, p.z, p.y],
              target: [x, z],
              d,
              wet: p.wet,
              blocked: blocked(p.x + (0.1 * (x - p.x)) / d, p.y, p.z + (0.1 * (z - p.z)) / d),
            })
            pass.ok = false
            break
          }
        }
        keys.clear()
        laps.push(pass)
      }
      return laps
    },
    { route, reuse: o.reuse },
  )
  return {
    summary: {
      i,
      j,
      ok: laps.filter((l) => l.ok).length,
      frames: laps.reduce((acc, l) => acc + l.frames, 0),
      peak: Math.max(...laps.map((l) => l.largest)),
      max: Math.max(...laps.map((l) => l.camera)),
      faults: laps.flatMap((l) => l.log).slice(0, 2),
    },
    laps,
  }
}
