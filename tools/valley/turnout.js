// Record a real departure from the visitor bay. Quarter-second slices
// of held steering matter here. A contact with the fence or the other
// car must fail the take rather than allow a correction to its path.
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { collect } from './single.js'
import { matchingView } from '../../lookouts/locations.js'
import { shoreline } from '../../src/works/bounds.js'
import { markerPosts } from '../../src/works/paddock.js'
const yard = matchingView(new URLSearchParams({ look: 'yard' }))
export const sortie = {
  kind: 'turnout',
  seconds: 17,
  start: yard.time,
  hour: yard.hour,
  weather: 0,
  light: [],
  fov: 63,
  road: [
    [72, ''],
    [347, '', 'KeyE'],
    [84, 'WA'],
    [120, 'A'],
    [200, 'D'],
    [86, ''],
    [94, 'W'],
    [38, ''],
    [204, 'D', 'KeyC'],
    [84, ''],
    [88, 'W'],
    [34, 'D'],
    [144, ''],
    [74, 'W'],
    [130, '', 'KeyC'],
    [178, 'B'],
    [63, ''],
  ],
}

export async function audit(page, o = {}) {
  const plan = { ...sortie, ...o.change }
  const rate = 120,
    fps = o.fps || 30,
    scale = o.scale || 1
  const out = o.out || 'departure'
  assert(/^[\w-]+$/.test(out))
  assert.equal(
    plan.road.reduce((a, [n]) => a + n, 0),
    plan.seconds * rate,
  )
  const dir = 'qa/works/tmp/' + out
  mkdirSync(dir, { recursive: true })
  const location = await page.evaluate(
    ({ origin, yard, rate, plan, scale, watch }) => {
      const { p, keys, settings, renderer, frame, move, stand, nearby, U, camera, analog } = check
      const canvas = renderer.domElement,
        gl = renderer.getContext()
      const dt = 1 / rate
      const { x: ox, y: oy, z: oz } = origin
      const { hypot, abs, max, round } = Math
      keys.clear()
      Object.assign(analog, {
        active: false,
        moveX: 0,
        moveY: 0,
        boost: false,
        turn: 0,
        tilt: 0,
        climb: 0,
        jump: false,
      })
      stand({ ...yard, time: plan.start, hour: plan.hour, weather: plan.weather })
      p.driveCam = 0
      Object.assign(settings, { scale, fov: plan.fov, lamp: false, cycle: 0 })
      p.now = plan.start
      nearby()
      const beginning = [p.x, p.y, p.z, p.mode]
      const epoch = performance.now()
      const stride = [],
        contacts = [],
        edges = [],
        flights = []
      let lastFlight = p.flightNoise
      let n = 0,
        next = 0,
        part = 0,
        peak = 0,
        distance = 0,
        brake = 0,
        throttle = 0
      const fire = (code, down) =>
        dispatchEvent(
          new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }),
        )
      let held = new Set()
      const press = (command) => {
        if (command === 'KeyE') {
          nearby()
          const hint = document.getElementById('verb').textContent
          if (hint !== 'Get in') throw Error('Expected a car, saw ' + hint)
        }
        fire(command, true)
        fire(command, false)
        if (p.mode !== 'drive' || p.borrow?.id !== 'intake-visitor') throw Error('Seat unavailable')
        edges.push([n, command, p.driveCam, !!p.carStep])
      }
      const setButtons = (s) => {
        const want = new Set([...s].map((k) => (k === 'B' ? 'Space' : 'Key' + k)))
        for (const key of held) if (!want.has(key)) fire(key, false)
        for (const key of want) if (!held.has(key)) fire(key, true)
        held = want
      }
      const initial = p.rub,
        markers = []
      let tap = p.markerTap
      const fields =
        'gear dir rpm gas shifting shiftTime slipFront slipRear wheelSlip brake ay springSpeed rough'.split(
          ' ',
        )
      function advance(k) {
        if (k < n || k > rate * plan.seconds) throw Error('input order')
        for (; n < k; n++) {
          p.now = plan.start + n * dt
          if (n === next) {
            const [length, stick, command] = plan.road[part++]
            if (command) press(command)
            setButtons(stick)
            next += length
          }
          const oldX = p.x,
            oldZ = p.z
          move(dt)
          const speed = abs(p.v || 0)
          if (p.markerTap && p.markerTap !== tap) {
            tap = p.markerTap
            markers.push({ ...tap, k: n })
          }
          if (p.wet || (p.rub && p.rub !== initial) || !Number.isFinite(p.x + p.y + p.z + speed))
            throw Error(
              'departure ' +
                JSON.stringify({
                  n,
                  wet: p.wet,
                  hit: p.rub,
                  x: p.x - ox,
                  z: p.z - oz,
                  v: p.v,
                  h: p.heading,
                  keys: [...keys],
                }),
            )
          if (p.mode === 'drive') {
            distance += hypot(p.x - oldX, p.z - oldZ)
            peak = max(peak, speed)
          }
          const w = p.dynamics
          const ci = p.carStep
          const car =
            p.mode === 'drive'
              ? {
                  model: p.model,
                  driveCam: p.driveCam,
                  heading: p.heading,
                  roadWater: p.roadWater,
                  dynamics: w ? Object.fromEntries(fields.map((a) => [a, w[a]])) : null,
                  carStep: ci ? { id: ci.id, hand: ci.hand, elapsed: ci.elapsed, u: ci.u } : null,
                }
              : null
          if (w?.brake > 0.15) brake++
          if (w?.gas > 0.15) throttle++
          stride.push([
            p.x - ox,
            p.z - oz,
            p.y - oy,
            p.bob || 0,
            p.yaw,
            p.pitch,
            0,
            p.v || 0,
            0,
            false,
            car,
          ])
        }
        p.now = plan.start + n * dt
      }
      // Read the actual post tops from the interleaved position buffer.
      // A motion-only test could pass even if a streamed mesh were detached.
      let tops
      function measure() {
        const mesh = check.scene.userData.pumphouse.all.find((m) => m.name === 'Waterworks fencing')
        const a = mesh.geometry.attributes.position
        tops ??= watch.map(({ x, z }) => {
          let y = -Infinity,
            index = -1
          for (let i = 0; i < a.count; i++) {
            if (hypot(a.getX(i) - x, a.getZ(i) - z) < 0.095 && a.getY(i) > y) {
              y = a.getY(i)
              index = i
            }
          }
          if (index === -1) throw Error('post missing at ' + x + ',' + z)
          return { index, x: a.getX(index), y, z: a.getZ(index) }
        })
        return tops.map(({ index, x, y, z }) => [y - a.getY(index), a.getX(index) - x, a.getZ(index) - z])
      }
      function capture(k, png) {
        advance(k)
        const start = performance.now()
        frame(epoch + k * dt * 1000, undefined, p.now)
        const submitted = performance.now()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const ready = performance.now()
        if (gl.getError() || gl.isContextLost()) throw Error('GL at ' + n)
        if (renderer.info.programs.some((a) => a.diagnostics?.runnable === false))
          throw Error('Bad program')
        const image = canvas.toDataURL(png ? 'image/png' : 'image/jpeg', 0.972).split(',')[1]
        const eye = U.eye.value
        const u = check.lens.uniforms
        if (p.flightNoise && lastFlight !== p.flightNoise) {
          lastFlight = p.flightNoise
          flights.push({ k, ...lastFlight })
        }
        return {
          k,
          image,
          t: k / rate,
          clock: p.now,
          eye: [eye.x - ox, eye.y - oy, eye.z - oz],
          cam: camera.matrixWorld.elements,
          yaw: p.yaw,
          pitch: p.pitch,
          mode: p.mode,
          view: p.driveCam,
          held: !!p.carStep,
          speed: p.v || 0,
          heading: p.heading,
          metres: distance,
          uprights: watch ? measure() : undefined,
          width: canvas.width,
          height: canvas.height,
          fast: U.fast.value,
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          shutter: u.shutterTime?.value || 0,
          native: !!u.nativeExposure?.value,
          temporal: u.historyWeight?.value || 0,
          cpu: round(submitted - start),
          ms: round(ready - start),
        }
      }
      function finish(last) {
        if (last) advance(plan.seconds * rate)
        setButtons('')
        const end = [p.x, p.y, p.z, p.mode]
        return {
          stride,
          contacts,
          summary: {
            beginning,
            end,
            rate,
            count: n,
            peak,
            brake,
            throttle,
            distance,
            edges,
            flights,
            markers,
            actions: [],
            contacts: contacts.length,
            finalSpeed: p.v,
            model: p.model,
          },
        }
      }
      window.__valleyWalk = { capture, finish }
      return beginning
    },
    { origin: shoreline, yard, rate, scale, plan, watch: o.flex && !o.dry ? markerPosts : null },
  )
  const shot = await collect(page, o, { plan, rate, scale, location, fps, dir })
  const s = shot.summary
  if (o.flex) {
    assert(s.end[3] === 'drive' && s.distance > 90 && s.peak > 12 && Math.abs(s.finalSpeed) < 0.009)
    assert(s.markers.length >= 2)
  } else assert(s.end[3] === 'drive' && s.distance > 72 && s.peak > 14 && Math.abs(s.finalSpeed) < 0.009)
  assert.equal(s.edges.length, 3)
  return shot
}
