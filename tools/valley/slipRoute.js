// Studio audit for an unmodified release. Walk out through the open
// gate, board at the real pier, climb out on the other side of C, cast
// off, steer, look down at the gauges and come to a stop. The only
// absolute positioning after spawn is the direction of the camera.
import { elevation } from '../../src/valley/keel/lookout.js'
import { dock, eastGate } from './slipTrial.js'
import { shoreline as origin } from '../../src/works/bounds.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
export async function audit(
  page,
  {
    out = 'pier',
    samples = null,
    scale = 1,
    rate = 60,
    hour = 16.2,
    weather = 0,
    time = 25.163,
    full = false,
    passes = 1,
  } = {},
) {
  assert(/^[a-z0-9_-]+$/i.test(out))
  const dir = 'qa/works/tmp/' + out
  mkdirSync(dir, { recursive: true })
  const rows = []
  const walks = full ? await eastGate(page) : null
  if (walks) assert(walks.report.good)
  const start = await page.evaluate(
    ({ dock, origin, scale, rate, hour, weather, time, passes }) => {
      const { p, move, stand, keys, settings, renderer, scene, look, frame, U } = check
      const dt = 1 / rate
      const cv = renderer.domElement,
        gl = renderer.getContext()
      const stats = { length: 0, afloat: 0, steps: 0, maxSpeed: 0 }
      const checkMode = (ok, why) => {
        if (!ok) throw Error(why + ' ' + JSON.stringify([p.x, p.y, p.z, p.mode, p.now, stats]))
      }
      const run = (n, ok) => {
        for (let i = 0; i < n; i++) {
          const x = p.x,
            z = p.z
          move(dt)
          checkMode(!p.wet && isFinite(p.x + p.y + p.z + p.yaw + p.pitch + p.v), 'Position')
          if (ok) checkMode(ok(), 'Travel')
          stats.steps++
          stats[p.mode === 'walk' ? 'length' : 'afloat'] += Math.hypot(p.x - x, p.z - z)
          stats.maxSpeed = Math.max(stats.maxSpeed, p.v)
        }
      }
      function travel(i) {
        const [x, z, h = 0] = dock[i]
        const q = x + origin.x,
          v = z + origin.z
        const gap = () => Math.hypot(q - p.x, v - p.z)
        const cap = (3 + gap()) * rate
        checkMode(keys.has('KeyW'), 'Forward')
        for (let k = 0; k < cap && gap() > 0.103; k++) {
          p.yaw = Math.atan2(q - p.x, p.z - v)
          run(1, () => p.mode === 'walk')
        }
        checkMode(gap() < 0.149 && Math.abs(p.y - origin.y - h - 1.72) < 0.106, 'Waypoint ' + i)
      }
      const here = () => {
        check.nearby()
        const prompt = document.getElementById('verb').textContent
        return {
          mode: p.mode,
          prompt,
          view: !!p.boat?.view,
          outlook: p.boat?.outlook ?? null,
          delay: p.slip?.span || 0,
          held: [...keys],
          hidden: document.getElementById('use').hidden,
          at: [p.x, p.y, p.z, p.yaw, p.pitch],
          v: p.v,
          now: p.now,
          stats: { ...stats },
        }
      }
      function capture(yaw, pitch, tilt) {
        if (yaw !== null || pitch !== null) {
          const d = (yaw ?? p.yaw) - p.yaw
          look(
            (Math.atan2(Math.sin(d), Math.cos(d)) * p.zoom) / 0.003,
            ((p.pitch - (pitch ?? p.pitch)) * p.zoom) / 0.003,
          )
        }
        if (tilt) Object.assign(settings, tilt)
        const ms = []
        let err = gl.getError()
        for (let i = 0; i < passes; i++) {
          const start = performance.now()
          frame(start, undefined, p.now)
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
          ms.push(Math.round(performance.now() - start))
          err = err || gl.getError()
        }
        const boat = scene.children
          .filter((o) => o.userData.kind?.startsWith('skiff') && o.visible)
          .map((o) => [o.userData.kind, !!o.userData.shadowOnly])
        return {
          err,
          ms,
          width: cv.width,
          height: cv.height,
          calls: renderer.info.render.calls,
          tri: renderer.info.render.triangles,
          eye: U.eye.value.toArray(),
          boat,
          ...here(),
          png: cv.toDataURL('image/png'),
        }
      }
      keys.clear()
      stand({
        slug: 'gate',
        at: [origin.x + dock[0][0], origin.z + dock[0][1]],
        yaw: 0,
        pitch: -0.097,
        hour,
        weather,
        time,
      })
      Object.assign(settings, { scale, lamp: false, cycle: 0, fov: 63 })
      checkMode(!check.paused(), 'Pause layer')
      window.__sailTest = { run, travel, here, capture }
      return here()
    },
    { dock, origin, scale, rate, hour, weather, time, passes },
  )
  const here = () => page.evaluate(() => __sailTest.here())
  const run = (sec) => page.evaluate((n) => __sailTest.run(n), Math.ceil(sec * rate))
  const capture = async (name, yaw = null, pitch = null, tilt = null) => {
    if (samples && !samples.includes(name)) return
    const { png, ...r } = await page.evaluate((args) => __sailTest.capture(...args), [yaw, pitch, tilt])
    writeFileSync(dir + '/' + name + '.png', Buffer.from(png.split(',')[1], 'base64'))
    console.log('berth', name, r.mode, r.prompt, r.ms, r.err)
    rows.push({ name, ...r })
    assert(!r.err, 'GL ' + r.err)
    assert(r.eye.every(Number.isFinite))
    assert(r.tri > 5000)
    if (r.mode === 'boat' && !r.delay) {
      assert(r.boat.some(([s]) => s === 'skiff-hands'))
      // C changes the target immediately. The eye must clear the cap before
      // it appears in the main view, even if C reverses the camera mid-swing.
      const travel = elevation({ boat: r }, r.now)
      const outside = travel >= 0.181
      assert(r.boat.some(([s, shadow]) => s === 'skiff-sailor' && shadow !== outside))
      if (name === 'rope') assert.equal(travel, 1)
    }
    return r
  }
  const key = page.keyboard
  await capture('hall')
  await key.down('w')
  for (let i = 1; i < dock.length; i++) {
    await page.evaluate((i) => __sailTest.travel(i), i)
    if (i === 2) await capture('east', 1.733, -0.106)
    if (i === 3) await capture('gate', 1.93, -0.239)
    if (i === 7) await capture('bend', 2.073, -0.149)
    if (i === 11) await capture('works', -1.707, -0.039)
    if (i === 12) await capture('mast', -0.21, -0.173)
  }
  await key.up('w')
  await run(0.43)
  const at = await here()
  assert.equal(at.prompt, 'Board skiff')
  assert(!at.hidden)
  assert(at.stats.length > 90)
  await capture('tied', -1.684, -0.49)
  const first = async () => {
    await key.press('e')
    const seat = await here()
    assert(seat.mode === 'boat' && seat.delay > 0 && seat.hidden)
    await key.press('c')
    assert(!(await here()).view)
    return seat
  }
  const a = await first()
  await run(0.731 * a.delay)
  await capture('step')
  await run(0.287 * a.delay)
  const joined = await here()
  assert.equal(joined.delay, 0)
  assert.equal(joined.prompt, 'Moor')
  await capture('seat')
  await key.press('c')
  const turn = await here()
  assert(turn.view)
  const initial = await capture('lift')
  if (turn.outlook) {
    const duration = turn.outlook.end - turn.now
    assert(duration > 0 && duration < 2)
    await run(duration * 0.49)
    const middle = await capture('shoulder')
    if (middle && initial) assert(Math.hypot(...middle.eye.map((x, i) => x - initial.eye[i])) > 0.24)
    await run(duration * 0.53)
  }
  await capture('rope', -0.61, -0.373)
  await key.press('e')
  const leaving = await here()
  assert(leaving.delay > 0 && leaving.hidden)
  await run(0.61 * leaving.delay)
  await capture('return')
  await run(0.41 * leaving.delay)
  const ashore = await here()
  assert(ashore.mode === 'walk' && !ashore.delay)
  const b = await first()
  await run(1.2 * b.delay)
  await key.down('w')
  await run(2.762)
  await capture('sailing', 0.235, -0.34)
  await run(3.6)
  await key.down('a')
  await run(0.66)
  await capture('helm', 0.558, -1.089)
  await key.up('a')
  await key.press('c')
  await run(1.135)
  const high = await here()
  assert(high.view && high.v > 8 && !high.prompt)
  await capture('wake')
  await key.up('w')
  await key.down('Space')
  await run(4.72)
  await key.up('Space')
  const end = await here()
  assert(Math.abs(end.v) < 0.157)
  assert(end.stats.afloat > 60)
  await capture('aft', end.at[3] - 1.091, -0.293)
  return {
    summary: { ...end.stats, images: rows.length, walks: walks?.report },
    start,
    at,
    joined,
    ashore,
    high,
    end,
    rows,
    walks: walks?.rows,
  }
}
