import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { shoreline as base } from '../../src/works/bounds.js'

// Drive the packed artwork through the same key handler, simulation and
// cameras as a player. The production QA switch supplies a deterministic
// frame interval even when capturing at native resolution on a CPU.
export async function audit(page, o = {}) {
  const { car = 'visitor', hz = 60, scale = 1, dir = 'drive', steps = [], settings = {}, start = null } = o
  if (!/^[-_0-9a-z]+$/i.test(dir)) throw Error('Bad path')
  const path = 'qa/' + dir
  mkdirSync(path, { recursive: true })
  await page.evaluate(
    ({ S, car, scale, settings, start, now }) => {
      const { landAt, mode, p, keys, nearby } = check
      Object.assign(check.settings, { scale, cycle: 0 }, settings)
      if (now != null) p.now = now
      p.driveCam = 0
      if (car === 'farm') {
        landAt(40, -25236)
        keys.add('KeyW')
        for (let i = 0; i < 380; i++) check.move(1 / 60)
        keys.clear()
        mode('drive')
      } else if (car === 'set') {
        landAt(start.x, start.z, start.heading)
        mode('drive')
      } else {
        const x = car === 'visitor' ? -3.859 : -9.811
        landAt(S.x + x + 1.85, S.z + 30.14, -Math.PI / 2, -0.11)
        nearby()
      }
    },
    { S: base, car, scale, settings, start, now: o.now },
  )
  if (!['farm', 'set'].includes(car)) await page.keyboard.press('e')
  assert.equal(await page.evaluate(() => check.p.mode), 'drive')
  if (start)
    await page.evaluate((start) => {
      const { p } = check
      if (start.heading != null) p.yaw = start.heading
      Object.assign(p, start)
      if (start.y == null) p.y = check.ground(p.x, p.z) + 1.52
    }, start)
  if (o.chase) await page.keyboard.press('c')
  const list = [],
    events = []
  let held = []
  for (let [n, key = '', label = '', modify = null] of [[0, '', o.first || ''], ...steps]) {
    assert(/^[-_0-9a-z]*$/i.test(label))
    const inputs = key.split('').map((k) => ({ b: 'Space', f: 'ShiftLeft' })[k] || k)
    for (let k of held) if (!inputs.includes(k)) await page.keyboard.up(k)
    if (modify?.press) await page.keyboard.press(modify.press)
    for (let k of inputs) if (!held.includes(k)) await page.keyboard.down(k)
    held = inputs
    const { sample, accidents, timing, image } = await page.evaluate(
      ({ n, key, hz, label, S, o, modify }) => {
        const { p, frame, move, settings, renderer: r, keys } = check
        if (modify?.player) Object.assign(p, modify.player)
        if (modify?.settings) Object.assign(settings, modify.settings)
        const before = performance.now()
        const accidents = []
        let prior = p.rub
        const f = (a) => (a != null ? +a.toFixed(4) : null)
        let top = 0
        let all = []
        for (let i = 0; i < n; i++) {
          const t = performance.now()
          move(1 / hz)
          if (p.rub !== prior && p.rub) accidents.push({ t: i, ...p.rub })
          prior = p.rub
          top = Math.max(top, Math.hypot(p.v, p.dynamics?.lateral || 0))
          all.push(performance.now() - t)
        }
        const transit = performance.now() - before
        let image = undefined,
          elapsed = null
        if (label) {
          const cv = r.domElement,
            gl = r.getContext()
          const t = performance.now()
          for (let i = 0; i < (modify?.passes || o.passes || 1); i++)
            frame(performance.now(), undefined, p.now)
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
          elapsed = f(performance.now() - t)
          if (gl.getError() || gl.isContextLost()) throw Error('image unavailable')
          image = cv.toDataURL('image/jpeg', 0.961).slice(23)
        }
        const w = p.dynamics || {}
        all.sort((a, b) => a - b)
        const x = p.x - S.x,
          z = p.z - S.z
        const sample = {
          n,
          key,
          keys: [...keys],
          t: f(p.now),
          label,
          x: f(x),
          y: f(p.y - S.y),
          z: f(z),
          heading: f(p.heading),
          vel: f(p.v),
          slide: f(w.lateral),
          yawRate: f(w.yawRate),
          gear: w.gear,
          rpm: f(w.rpm),
          top: f(top),
          rate: f(w.steering),
          brake: f(w.brake),
          slip: f(w.slip),
          grip: f(w.traction),
          rough: f(w.rough),
          lean: f(w.lean),
          pitch: f(w.pitch),
          grade: f(w.grade),
          accel: f(w.ax),
          model: p.model,
          rain: f(p.rainLevel),
          snow: p.snow,
          mode: p.mode,
          cam: p.driveCam,
          blocked: check.blocked(p.x, p.y, p.z, 0.162),
          meters: f(p.trip),
          dents: p.dents?.map((d) => ({ ...d })),
          incidents:
            check.physicalTraffic &&
            [...check.physicalTraffic.incidents.values()].map((e) => ({
              uid: e.uid,
              model: e.body.id,
              x: f(e.body.x),
              y: f(e.y),
              z: f(e.body.z),
              angle: f(e.body.heading),
              speed: f(e.v),
              yawRate: f(e.body.omega),
              dents: e.dents?.map((d) => ({ ...d })),
            })),
          roadside:
            check.physicalTraffic &&
            [...check.physicalTraffic.countyRoads.cars.values()]
              .filter((a) => Math.hypot(a.x - p.x, a.z - p.z) < 45)
              .map((a) => [a.uid, f(a.x), f(a.z), f(a.speed), f(a.lag)]),
        }
        return {
          sample,
          accidents,
          timing: {
            transit: f(transit),
            p95: f(all[Math.floor(n * 0.95)]),
            worst: f(all.at(-1)),
            draw: elapsed,
          },
          image,
        }
      },
      { n, key, hz, label, S: base, o, modify },
    )
    assert([sample.x, sample.z, sample.heading, sample.vel].every(Number.isFinite))
    if (label) writeFileSync(path + '/' + label + '.jpg', Buffer.from(image, 'base64'))
    list.push({ ...sample, ...timing })
    if (!o.silent)
      console.log(
        label || '-',
        n,
        key,
        sample.x,
        sample.z,
        sample.vel,
        sample.heading,
        sample.rate,
        sample.grip,
        sample.grade,
        'hits',
        accidents.length,
        'ms',
        timing.transit,
      )
    events.push(...accidents)
  }
  for (let k of held) await page.keyboard.up(k)
  const end = list.at(-1)
  const result = {
    summary: {
      count: list.length,
      hits: events.length,
      x: end.x,
      z: end.z,
      heading: end.heading,
      v: end.vel,
      model: end.model,
    },
    list,
    events,
  }
  writeFileSync(path + '/log.json', JSON.stringify(result, null, 1))
  return result
}
