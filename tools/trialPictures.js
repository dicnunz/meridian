import { excursion } from './shops/outing.js'
import assert from 'node:assert/strict'
await excursion('trialPictures', async ({ page, options, shot, out }) => {
  const selected = options.filter((x) => /^\d+$/.test(x)).map(Number)
  await page.setViewportSize({ width: 1280, height: 720 })
  const move = async (stage, name, distance, preset = 0, pick = 0, pace = false) => {
    const info = await page.evaluate(
      (args) => {
        const { stage, distance, preset, pick, pace } = args
        const { p, settings, roadBook, frame, renderer, keys, move } = check,
          c = roadBook.club
        if (!p.trial || p.trial.course.index !== stage || p.trial.at > distance + 0.9) {
          p.paint = [0, 15, 6, 5, 7, 14, 3, 13, 9, 0][stage]
          c.start(stage, [5, 7, 2, 0, 3, 4, 1, 5, 6, 7][stage])
          p.now = 118.214
        }
        const r = p.trial
        const trg = distance < 0 ? r.course.plan.distance + distance : distance
        p.driveCam = preset
        p.pitch = preset === 3 ? -0.124 : -0.04
        p.yaw = p.heading
        let ticks = 0
        while (r.at < trg && ticks < 19000 && r.status !== 'out' && r.status !== 'done') {
          const gate = r.course.gates[r.next],
            g = r.course.plan.legs[r.leg],
            next = r.course.plan.legs[r.leg + 1]
          keys.clear()
          keys.add('KeyW')
          if (!pace) keys.add('ShiftLeft')
          let signal = 0
          if (gate.narrow) {
            if (!p.assist) signal = gate.lane - 1
            else if (!p.assist.edge && p.assist.id === g.id) signal = Math.sign(gate.lane - p.assist.wish)
          } else if ((gate.lane === 3 && gate.at - r.at < 522) || (g.id >= 4 && next?.exit)) signal = 1
          if (signal) keys.add(signal > 0 ? 'KeyD' : 'KeyA')
          move(1 / 72)
          ticks++
        }
        keys.clear()
        document.getElementById('hud').hidden = true
        let hour = r.course.hour
        if (pick === 1) hour = 16.12
        Object.assign(settings, { scale: 1, fov: preset === 3 ? 56 : 61, hour })
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        return {
          at: Math.round(r.at),
          car: p.model,
          errors: r.errors,
          phase: r.status,
          gate: r.next,
          remaining: Math.round((r.course.gates[r.next]?.at || 0) - r.at),
          fps: renderer.info.render.calls,
          title: r.title,
          code: gl.getError(),
          lost: gl.isContextLost(),
        }
      },
      { stage, distance, preset, pick, pace },
    )
    await shot(name + stage, info)
    assert(!info.code && !info.lost)
    assert(info.phase !== 'out' && !info.errors)
  }
  const chosen = [530, 1338, 1284, 892, 2278, 2336, 2049, 1570, 2233, 2187]
  for (let stage = 0; stage < 10; stage++) {
    if (selected.length && !selected.includes(stage)) continue
    if (options.includes('covers')) {
      const distances = [485, 1293, 1239, 1437, 0, 2025, 2004, 1525, 2202, 2695]
      await move(stage, 'card', distances[stage], stage === 8 ? 0 : 3)
      if (stage === 0) {
        await move(stage, 'inside', 499, 0)
        await move(stage, 'finish', -16, 1)
      }
      if (stage === 5 || stage === 9) {
        await move(stage, 'chord', stage === 5 ? 2188 : 3330, 3)
      }
      continue
    }
    await move(stage, 'grid', 0, 3)
    await move(stage, 'first', 148, 0)
    await move(stage, 'line', chosen[stage] - 45, 3)
    await move(stage, 'inside', chosen[stage] - 31, 0)
    if (stage === 3 || stage === 9) await move(stage, 'turn', stage === 3 ? 1437 : 2695, 3)
    await move(stage, 'end', -43, 3)
    await move(stage, 'finish', -18, 1)
    await move(stage, 'park', 12000, 3)
    await page.evaluate(() => {
      check.roadBook.club.registerBook.score(check.p.trial)
    })
    if (stage === 0 || stage === 9) await move(stage, 'ghost', 127, 3, 0, true)
  }
})
