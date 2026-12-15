import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
await excursion('junctions', async ({ page, shot, key, click, options }) => {
  const loose = options.includes('loose')
  const width = (w, h) => page.setViewportSize({ width: w, height: h })
  const start = (id, out, sign, remaining, clock = 4.417, view = 0) =>
    page.evaluate(
      ({ id, out, sign, remaining, clock, view }) => {
        const { landAt, mode, p, motorway, settings, pose } = check
        document.getElementById('hud').hidden = false
        Object.assign(settings, { scale: 1, weather: 0, hour: 15.987, fov: 65 })
        const c = motorway.interchanges[id]
        p.driveCam = view
        const appr = c.aprons[sign]
        const r = appr.incoming.lane
        if (out) {
          const a = pose(r, r.len - remaining + 11.28)
          landAt(a.x, a.z, Math.atan2(a.dx, -a.dz))
          p.y = a.y + 1.72
        } else {
          const v = sign * 48 + remaining
          landAt(c.x + (c.axis ? 0 : v), c.z + (c.axis ? v : -2.12), c.axis ? 0 : -Math.PI / 2)
        }
        mode('drive')
        p.now = clock
        p.v = out ? 21.1 : 14.24
        return { id: r.id, exit: appr.outgoing.lane.id }
      },
      { id, out, sign, remaining, clock, view },
    )
  const run = async (name, time, keys = [], until = '') => {
    const info = await page.evaluate(
      ({ time, keys, until }) => {
        const { keys: buttons, p, move, frame, renderer, roadBook, motoring } = check
        for (let k of keys) buttons.add(k)
        for (let i = 0; i < time * 72; i++) {
          move(1 / 72)
          roadBook.travel(1 / 72)
          const turn = p.assist?.turn
          if (until === 'done' && !turn) break
          if (until === 'cross' && turn?.remaining < 4) break
          if (until === 'close' && turn?.remaining < 18.733) break
        }
        buttons.clear()
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const active = (id) => document.getElementById(id).getClientRects().length > 0
        const overs = []
        for (let id of [
          'rcDistrict',
          'rcNext',
          'rcInstruction',
          'rcMetres',
          'rcCopy',
          'rcRoute',
          'rcJoin',
        ]) {
          const e = document.getElementById(id)
          if (active(id) && e.scrollWidth - e.clientWidth > 3)
            overs.push([id, e.scrollWidth - e.clientWidth])
        }
        const t = p.assist?.turn
        return {
          lost: gl.isContextLost(),
          err: gl.getError(),
          id: motoring(p)?.r.id ?? null,
          v: p.v,
          button: active('rcDistrict'),
          offer: active('rcJoin'),
          turn: t?.go,
          d: t?.remaining,
          mode: p.mode,
          overs,
          label: document.getElementById('rcCopy').textContent.trim().replace(/\s+/g, ' '),
        }
      },
      { time, keys, until },
    )
    await shot(name, info)
    assert(!info.lost && !info.err)
    if (!loose) {
      assert.equal(info.mode, 'drive')
      assert.deepEqual(info.overs, [])
    }
    return info
  }
  const f = ['KeyW']
  const m = await start(11, true, 1, 155)
  const at = await run('approach', 0.9, f)
  assert.equal(at.id, m.id)
  assert(at.button)
  const choice = await run('left', 0.23, [...f, 'KeyA'])
  assert.equal(choice.turn, -1)
  await run('last', 7.6, f, 'close')
  const corner = await run('corner', 38, f, 'cross')
  assert(corner.d < 4)
  const leave = await run('leave', 12, f, 'done')
  assert.equal(leave.id, null)
  await width(402, 852)
  await start(11, true, -1, 106, 21.49, 2)
  await run('phone', 0.198, f)
  await click('rcRight')
  const tap = await run('turn', 0.221, f)
  assert.equal(tap.turn, 1)
  await click('rcThrough')
  const through = await run('straight', 0.63, f)
  assert.equal(through.turn, 0)
  const end = await run('crossed', 44, f, 'done')
  assert(end.id != null)
  await width(896, 414)
  const r = await start(30, false, 1, 133.1, 38.22, 2)
  const prompt = await run('interchange', 1.13, f)
  assert(prompt.offer)
  await click('rcJoin')
  const tap2 = await run('entry', 0.731, f)
  assert.equal(tap2.turn, 1)
  await run('curve', 18, f, 'cross')
  const road = await run('deck', 20, f, 'done')
  assert.equal(road.id, r.exit)
  await width(1350, 809)
  const l = await start(30, false, -1, 69.1)
  const into = await run('other', 0.392, f)
  assert(into.offer)
  await key('x')
  const request = await run('taking', 0.477, f)
  assert.equal(request.turn, -1)
  await run('under', 23, f, 'cross')
  const next = await run('west', 21, f, 'done')
  assert.equal(next.id, l.exit)
  await start(30, false, 1, 99.1)
  await page.selectOption('#laneAssist', 'direct', { force: true })
  const direct = await run('wheel', 0.15, f)
  assert(!direct.offer)
})
