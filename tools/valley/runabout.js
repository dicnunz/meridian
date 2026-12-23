// One continuous input trace. Aim samples are relative to the bow once
// aboard. Leave the craft and the water to the interactive controller.
import { collect } from './single.js'
import { shoreline } from '../../src/works/bounds.js'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

export const runabout = {
  kind: 'runabout',
  seconds: 18,
  start: 37.45,
  hour: 16.186,
  weather: 0,
  light: [],
  fov: 63,
  at: [60.53, -7.176],
  target: [59.508, -11.713],
  board: 2.36,
  depart: 3.89,
  chase: 10.05,
  span: 2.11,
  watch: [
    [0, -0.657, -0.223],
    [0.61, -0.794, -0.274],
    [1.811, -1.381, -0.336],
    [2.31, -1.546, -0.469],
    [2.86, -1.546, -0.469],
    [3.695, 0, -0.124],
    [3.931, 0, -0.124],
    [4.673, 0.217, -0.614],
    [5.117, 0.347, -0.836],
    [5.452, 0.271, -0.768],
    [6.437, -0.109, -0.167],
    [6.994, -0.195, -0.037],
    [7.811, -0.591, -0.035],
    [8.48, -1.607, 0.047],
    [8.967, -1.884, 0.034],
    [9.998, -0.107, -0.176],
    [10.06, 0, -0.246],
    [10.73, 0, -0.246],
    [11.836, -0.439, -0.339],
    [13.873, -1.461, -0.244],
    [15.33, -2.367, -0.12],
    [16.52, -2.856, -0.058],
    [18, -3.419, -0.124],
  ],
  motor: [
    [3.89, 0, 0],
    [4.648, 0.796, 0],
    [5.42, 1, 0],
    [8.543, 1, 0],
    [9.304, 1, 0.161],
    [9.932, 1, 0.121],
    [11.313, 1, -0.261],
    [12.711, 1, -0.718],
    [13.66, 1, -0.934],
    [14.87, 1, -0.536],
    [16.928, 1, -0.36],
    [18, 1, -0.339],
  ],
  fast: 4.73,
}

async function open(page, plan, rate, scale) {
  return page.evaluate(
    ({ plan, rate, scale, origin }) => {
      const c = check
      const { p, analog, settings, keys, renderer, frame, look, move, U, camera } = c
      const cv = renderer.domElement,
        gl = renderer.getContext()
      const { x: ox, z: oz, y: oy } = origin
      const dt = 1 / rate
      const { sin, cos, hypot, max, min, atan2, round } = Math
      const clip = (u) => min(1, max(0, u))
      const ease = (u) => clip(u) ** 2 * (3 - 2 * clip(u))
      const interp = (keys, t) => {
        let i = 1
        if (t <= keys[0][0]) return keys[0].slice(1)
        while (i < keys.length && keys[i][0] < t) i++
        if (i === keys.length) return keys.at(-1).slice(1)
        const a = keys[i - 1],
          b = keys[i],
          span = b[0] - a[0],
          u = (t - a[0]) / span
        const tangent = (n, k) => {
          if (n === 0 || n === keys.length - 1) return 0
          const l = keys[n - 1],
            q = keys[n],
            r = keys[n + 1]
          const dl = (q[k] - l[k]) / (q[0] - l[0]),
            dr = (r[k] - q[k]) / (r[0] - q[0])
          return dl * dr > 0 ? (2 * dl * dr) / (dl + dr) : 0
        }
        const blend = (k) =>
          a[k] +
          (b[k] - a[k]) * ease(u) +
          span * u * (1 - u) * ((1 - u) * tangent(i - 1, k) - u * tangent(i, k))
        return [blend(1), blend(2)]
      }
      const [yaw, pitch] = interp(plan.watch, 0)
      const near = plan.at,
        far = plan.target
      const stride = [],
        contacts = [],
        edges = []
      const neutral = () =>
        Object.assign(analog, {
          active: false,
          moveX: 0,
          moveY: 0,
          turn: 0,
          tilt: 0,
          boost: false,
          jump: false,
          climb: 0,
        })
      const tap = (code) => {
        for (const type of ['keydown', 'keyup'])
          dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }))
      }
      neutral()
      keys.clear()
      c.stand({
        slug: 'landing',
        at: [ox + near[0], oz + near[1]],
        yaw,
        pitch,
        hour: plan.hour,
        time: plan.start,
        weather: plan.weather,
      })
      Object.assign(settings, { scale, fov: plan.fov, lamp: false, cycle: 0 })
      p.now = plan.start
      const beginning = [p.x, p.y, p.z, p.mode]
      const epoch = performance.now()
      const flights = []
      let lastFlight = p.flightNoise
      let contact = p.contactStep?.serial,
        n = 0,
        steps = 0,
        distance = 0,
        peak = 0,
        miss = 0
      const atSec = (t) => round(rate * t)
      function advance(k) {
        if (k < n || k > atSec(plan.seconds)) throw Error('Out of sequence')
        for (; n < k; n++) {
          const time = n / rate
          p.now = plan.start + time
          if (n === atSec(plan.board)) {
            c.nearby()
            const label = document.getElementById('verb').textContent
            if (label !== 'Board skiff')
              throw Error(
                'Expected launch, found ' + JSON.stringify([label, p.x, p.z, p.y, p.yaw, p.pitch]),
              )
            tap('KeyE')
            if (!p.boat || !p.slip) throw Error('Failed to step in')
            edges.push([time, label, p.slip.span])
          }
          if (n === atSec(plan.chase)) {
            tap('KeyC')
            if (!p.boat?.view) throw Error('No view change')
            edges.push([time, 'C', p.boat.outlook?.span])
          }
          const [azimuth, bend] = interp(plan.watch, time + dt)
          const steer = azimuth + (p.boat ? p.heading : 0) - p.yaw
          look((atan2(sin(steer), cos(steer)) * p.zoom) / 0.003, ((p.pitch - bend) * p.zoom) / 0.003)
          neutral()
          if (!p.boat) {
            const r = clip(time / plan.span),
              s = r * 0.864 + 0.136 * ease(r)
            const grad = r >= 1 ? 0 : (0.864 + 0.816 * r * (1 - r)) / plan.span
            const v = (j, spot) =>
              (far[j] - near[j]) * grad + (near[j] + (far[j] - near[j]) * s - spot) * 6.374
            const dx = v(0, p.x - ox),
              dz = v(1, p.z - oz)
            const vf = sin(p.yaw) * dx - cos(p.yaw) * dz,
              vl = cos(p.yaw) * dx + sin(p.yaw) * dz
            const a = vf / (vf > 0 ? 2.906 : 2.19),
              b = vl / 2.461
            const l = 1 / max(1, hypot(a, b))
            analog.active = true
            analog.moveX = b * l
            analog.moveY = -a * l
          } else if (!p.slip && time >= plan.depart) {
            const [forward, side] = interp(plan.motor, time)
            analog.active = true
            analog.moveX = side
            analog.moveY = -forward
            analog.boost = time >= plan.fast
          }
          const x = p.x,
            z = p.z,
            before = !!p.slip
          move(dt)
          if (p.wet || !isFinite(p.x + p.y + p.z + p.v + p.yaw + p.pitch) || p.boat?.fender)
            throw Error('Bad run at ' + n + ' ' + JSON.stringify([p.x, p.z, p.y, p.v, p.boat?.fender]))
          if (before && !p.slip) edges.push([time + dt, 'Seated', p.v])
          if (!p.boat) {
            steps += hypot(p.x - x, p.z - z)
            const foot = p.contactStep
            if (foot && foot.serial !== contact) {
              contacts.push({ ...foot, inside: false })
              contact = foot.serial
            }
          } else if (!before) {
            const gap = hypot(p.x - x, p.z - z)
            distance += gap
            peak = max(peak, absV(p.v))
            if (absV(p.v) > 1 && gap < dt * 0.05) miss++
          }
          const b = p.boat
          stride.push([
            p.x - ox,
            p.z - oz,
            p.y - oy,
            p.bob,
            p.yaw,
            p.pitch,
            p.hiker?.gait,
            p.boat ? p.v : p.hiker?.speed || 0,
            0,
            false,
            b
              ? {
                  throttle: b.throttle,
                  steer: b.steer,
                  pitch: b.pitch,
                  started: b.started,
                  view: b.view,
                  spray: b.spray,
                  thruster: b.thruster,
                  strokes: b.strokes,
                }
              : null,
            p.heading,
            p.roll,
          ])
        }
        neutral()
        p.now = plan.start + k / rate
      }
      function absV(v) {
        return Math.abs(v || 0)
      }
      function capture(k, png) {
        advance(k)
        const start = performance.now()
        frame(epoch + k * dt * 1000, undefined, p.now)
        const submitted = performance.now()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const complete = performance.now()
        if (gl.getError() || gl.isContextLost()) throw Error('WebGL fault at ' + k)
        if (renderer.info.programs.some((s) => s.diagnostics?.runnable === false))
          throw Error('Bad program')
        const image = cv.toDataURL(png ? 'image/png' : 'image/jpeg', 0.975).split(',')[1]
        const u = c.lens.uniforms
        // A perched bird flushes on the first rendered approach, which can
        // be a different step from the nearest input or shoe contact.
        if (p.flightNoise && p.flightNoise !== lastFlight) {
          lastFlight = p.flightNoise
          flights.push({ k, ...lastFlight })
        }
        const local = U.eye.value
        return {
          k,
          t: k / rate,
          clock: p.now,
          shutter: u.shutterTime?.value || 0,
          temporal: u.historyWeight?.value || 0,
          native: !!u.nativeExposure?.value,
          image,
          eye: [local.x - ox, local.y - oy, local.z - oz],
          yaw: p.yaw,
          pitch: p.pitch,
          cam: camera.matrixWorld.elements,
          mode: p.mode,
          afloat: !!p.boat,
          held: !!p.slip,
          speed: p.v,
          heading: p.heading,
          metres: steps + distance,
          width: cv.width,
          height: cv.height,
          fast: U.fast.value,
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          cpu: round(submitted - start),
          ms: round(complete - start),
        }
      }
      function finish(last) {
        if (last) advance(atSec(plan.seconds))
        const end = [p.x, p.y, p.z, p.mode]
        return {
          stride,
          contacts,
          summary: {
            beginning,
            flights,
            end,
            rate,
            count: n,
            steps,
            length: steps + distance,
            distance,
            peak,
            miss,
            edges,
            actions: [],
            contacts: contacts.length,
          },
        }
      }
      window.__valleyWalk = { capture, finish }
      return beginning
    },
    { plan, rate, scale, origin: shoreline },
  )
}
export async function audit(page, o = {}) {
  const plan = { ...runabout, ...o.change }
  const out = o.out || 'sail'
  assert(/^[\w-]+$/.test(out))
  const dir = 'qa/works/tmp/' + out
  mkdirSync(dir, { recursive: true })
  const rate = 120,
    scale = o.scale || 1,
    fps = o.fps || 30
  const location = await open(page, plan, rate, scale)
  const shot = await collect(page, o, { plan, rate, scale, location, fps, dir })
  assert.equal(shot.summary.end[3], 'boat')
  assert.equal(shot.summary.miss, 0)
  return shot
}
