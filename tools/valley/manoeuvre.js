import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { shoreline as base } from '../../src/works/bounds.js'

// Drive the packed artwork through the same key handler, simulation and
// cameras as a player. The production QA switch supplies a deterministic
// frame interval even when capturing at native resolution on a CPU.
export async function audit(page, o = {}) {
  const { car = 'visitor', hz = 60, scale = 1, dir = 'drive', steps = [], settings = {}, start = null } = o
  if (!/^[-_0-9a-z]+$/i.test(dir)) throw Error('Bad path')
  await page.emulateMedia({ reducedMotion: o.reduced ? 'reduce' : 'no-preference' })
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
  // A reposition in a running studio can inherit the previous drive's
  // rainfall until the weather pass sees the car. Settle at time zero
  // unless the caller already asks for a frame before moving.
  const first = steps.find(([n, , label]) => n || label)
  if (!o.first && first?.[0] && steps.some(([, , label]) => label))
    await page.evaluate(() => check.frame(performance.now(), undefined, check.p.now))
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
        if (modify?.pierce != null) check.U.pierce.value = modify.pierce
        const before = performance.now()
        const accidents = []
        let prior = p.rub
        const f = (a) => (a != null ? +a.toFixed(4) : null)
        let top = 0
        let all = []
        let previous = null
        const rig = o.chase && check.rigStep
        let orbit = null,
          swing = 0,
          heave = 0,
          snatch = 0
        if (rig) previous = orbit = rig()
        for (let i = 0; i < n; i++) {
          const t = performance.now()
          move(1 / hz)
          if (rig && p.driveCam === 3 && p.mode === 'drive') {
            orbit = rig()
            const diff = orbit.yaw - previous.yaw
            swing = Math.max(swing, Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))))
            heave = Math.max(heave, Math.abs(orbit.pitch - previous.pitch))
            snatch = Math.max(
              snatch,
              Math.hypot(orbit.x - previous.x, orbit.y - previous.y, orbit.z - previous.z),
            )
            previous = orbit
          }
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
        const tracks = {}
        if (label)
          for (const node of check.scene.children) {
            if (!['Airborne spray', 'Tyre contact', 'Impact fragments'].includes(node.name)) continue
            const g = node.geometry
            const buf = g.attributes.startPoint.data
            const timeline = {
              count: 0,
              show: node.visible,
              limit: buf.count,
              start: 1e8,
              end: -1e8,
              kinds: {},
            }
            if (node.visible)
              for (let i = 0; i < g.instanceCount; i++) {
                const k = i * buf.stride
                const a = buf.array
                const t = a[k + 3],
                  expires = t + (buf.stride === 16 ? a[k + 7] : a[k + 19])
                if (!Number.isFinite(expires)) throw Error('Bad particle')
                if (t < 0 || t > p.now || expires < p.now) continue
                const kind = a[k + (buf.stride === 16 ? 8 : 18)]
                timeline.kinds[kind] = (timeline.kinds[kind] || 0) + 1
                timeline.count++
                timeline.start = Math.min(timeline.start, t)
                timeline.end = Math.max(timeline.end, t)
              }
            tracks[node.name] = timeline
          }
        const sample = {
          tracks,
          n,
          key,
          keys: [...keys],
          t: f(p.now),
          label,
          x: f(x),
          y: f(p.y - S.y),
          z: f(z),
          lamp:
            label && check.U.lampPower
              ? {
                  ...check.scene.userData.reflectors,
                  map: check.U.lampMap.value.toArray(),
                  power: check.U.lampPower.value.toArray(),
                  shape: check.U.lampShape.value.toArray(),
                  rear: check.U.lampTail.value.toArray(),
                  frame: check.U.lampFrame.value.toArray(),
                  fast: check.U.fast.value,
                }
              : null,
          heading: f(p.heading),
          occupant: w.occupant
            ? Object.fromEntries(Object.entries(w.occupant).map(([k, v]) => [k, f(v)]))
            : undefined,
          seat:
            label && p.driveCam === 0
              ? (() => {
                  const dash = check.scene.children.find((m) => m.userData.piece === 'dashboard')
                  if (!dash?.visible) return
                  const rotation = dash.quaternion.clone().invert()
                  const offset = dash.position.clone().applyQuaternion(rotation).negate()
                  return {
                    pose: offset.toArray().map(f),
                    eye: check.U.eye.value.toArray().map(f),
                    rear: check.U.rearGuide?.value.z,
                  }
                })()
              : undefined,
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
          skid: [w.slipFront, w.slipRear, w.wheelSlip].map(f),
          accel: f(w.ax),
          model: p.model,
          rain: f(p.rainLevel),
          wetRoad: f(p.roadWater),
          cover: f(p.storm),
          motor: f(p.bladeRate),
          phase: f(p.bladePhase),
          prism: f(p.prism),
          cell: p.weatherCode,
          snow: p.snow,
          mode: p.mode,
          cam: p.driveCam,
          orbit: orbit
            ? {
                x: f(orbit.x - S.x),
                y: f(orbit.y - S.y),
                z: f(orbit.z - S.z),
                yaw: f(orbit.yaw),
                pitch: f(orbit.pitch),
                arm: f(p.rig.arm),
                distance: f(p.rig.distance),
                bias: f(p.rig.bias),
                swing: f(swing),
                heave: f(heave),
                snatch: f(snatch),
              }
            : undefined,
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
    if (sample.seat) {
      assert([...sample.seat.pose, ...sample.seat.eye].every(Number.isFinite))
      if (o.reduced) assert(sample.seat.pose.every((v) => v === 0))
    }
    if (sample.orbit)
      assert(Object.values(sample.orbit).every(Number.isFinite), JSON.stringify(sample.orbit))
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
