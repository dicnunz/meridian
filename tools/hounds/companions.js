// Exercise the shipped bindings through Chromium, stepping the real game at
// 60 Hz between captures. Use tools/perf/traverse.mjs for real frame times.
import assert from 'node:assert/strict'
import { excursion } from '../shops/outing.js'
import { bell } from '../../src/bell/survey.js'
import { gardens } from '../../src/borough/gardens/plate.js'
import { kennels } from '../../src/hounds/yards.js'

await excursion('companions', async ({ page, click, key, shot, report, options }) => {
  const plates = gardens()
  page.setDefaultTimeout(110000)
  await page.evaluate(() => {
    const hook = AudioBufferSourceNode.prototype.start
    const audio = (window.barks = [])
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.sampleRate === 24000 && !this.loop) {
        const samples = this.buffer.getChannelData(0)
        let peak = 0
        for (const a of samples) peak = Math.max(peak, Math.abs(a))
        audio.push({ size: samples.length, peak, rate: this.playbackRate.value })
      }
      return hook.apply(this, args)
    }
  })
  const size = (width, height) => page.setViewportSize({ width, height })
  async function snap(name, dog, n = 0) {
    const info = await page.evaluate(
      ({ n, dog }) => {
        const { p, move, frame, renderer, scene, blocked, U } = check
        for (let j = 0; j < n; ++j) move(1 / 60)
        frame(performance.now(), undefined, p.now)
        const $ = (k) => document.getElementById(k)
        const candidates = scene.children.filter(
          (o) => o.visible && o.userData.kind === 'hound' && o.userData.name === dog,
        )
        const actor = candidates[0]
        const d = actor?.position
        const close = !!p.canine && p.canine.name === dog
        const tuft = scene.children
          .filter((o) => o.visible && o.geometry?.attributes?.planting)
          .map((o) => o.geometry.instanceCount)
        const gl = renderer.getContext()
        return {
          phase: p.pastime?.fetch?.phase || p.mode,
          mileage: $('pdMileage')?.textContent,
          activity: $('liftlabel').textContent,
          canUse: !$('elevator').hidden,
          characters: candidates.length,
          close,
          arrays: tuft,
          tone: $('audio').getAttribute('aria-pressed'),
          audio: window.barks.length,
          unplayed: p.pastime?.fetch?.events?.length,
          enumerable: Object.keys(p).includes('canine'),
          eye: [U.eye.value.x, U.eye.value.y, U.eye.value.z],
          player: [p.x, p.y, p.z],
          toast: $('toast').textContent,
          distance: d ? Math.hypot(d.x - p.x, d.z - p.z) : null,
          dog: d?.toArray(),
          ground: d ? d.y - p.y + 1.72 : null,
          blocked: !!d && blocked(d.x, d.y + 1.54, d.z, 0.158),
          speed: close ? p.canine.speed : null,
          gl: gl.getError(),
          valid: actor?.userData.joints.every((m) => m.elements.every(Number.isFinite)) ?? false,
        }
      },
      { dog, n },
    )
    assert.equal(info.gl, 0)
    assert.equal(info.enumerable, false)
    assert.equal(info.characters, 1, 'Should see the same park dog once')
    assert.ok(info.valid)
    assert.equal(info.unplayed || 0, 0, 'events accumulated')
    if (name) await shot(dog + name, info)
    return info
  }
  for (let i = 0; i < 3; ++i) {
    const spec = kennels[i]
    const { name, yaw, r } = spec
    const plot = plates.lots.find((q) => q.id === spec.id)
    const x = bell.x + plot.x + spec.x + Math.sin(yaw) * 0.65 * r
    const z = bell.z + plot.z + spec.z + Math.cos(yaw) * 0.65 * r
    const mobile = i === 1
    await size(
      ...[
        [1040, 664],
        [390, 844],
        [773, 381],
      ][i],
    )
    await page.evaluate(
      ({ x, z, yaw, i }) => {
        const { landAt, move, p, settings } = check
        // First field has a pre-walk score, second has a recent walk, third is brand new.
        if (i < 2)
          localStorage.setItem(
            'meridian.dogs.v1.' + i,
            JSON.stringify({
              returns: 31,
              catches: 26,
              best: 10.65,
              ...(i === 1 ? { walks: 15, metres: 5121 } : {}),
            }),
          )
        document.getElementById('hud').hidden = false
        Object.assign(settings, {
          hour: [14.891, 16.31, 18.118][i],
          scale: i === 2 ? '.52' : '.942',
          weather: i,
          fov: 67,
        })
        landAt(x, z, -yaw, -0.497)
        for (let j = 0; j < 36; ++j) move(1 / 60)
      },
      { x, z, yaw, i },
    )
    const gate = await snap('', name)
    assert.equal(gate.activity, 'Meet ' + name)
    if (mobile) await click('elevator')
    else await key('x')
    let info = await snap('Meet', name, 22)
    assert.equal(info.phase, 'home')
    assert.equal(info.mileage, i === 1 ? '15 walks · 5.12 km together' : '')
    assert.equal(info.tone, 'true')
    await click('pdPaw')
    info = await snap('', name, 57)
    assert.ok(info.audio > 0)
    assert.ok(await page.locator('#pdWalk').isDisabled())
    await key('j')
    assert.equal((await snap('', name, 155)).phase, 'home')
    await click('pdSound')
    const muted = await snap('', name)
    assert.equal(muted.tone, 'false')
    await click('pdRub')
    assert.equal((await snap('', name, 130)).audio, muted.audio)
    await snap('', name, 72)
    await key('b')
    if (i === 0) await key('j')
    else if (mobile && !options.includes('fine')) await page.locator('#pdWalk').tap()
    else await click('pdWalk')
    const start = await snap('Off', name, 8)
    assert.equal(start.phase, 'walk')
    assert.equal(start.tone, 'true')
    assert.equal(start.activity, 'Send ' + name + ' home')
    assert.ok(start.canUse)
    assert.ok(await page.locator('#tourbar').isHidden())
    const positions = []
    await page.keyboard.down('w')
    for (let k = 0; k < 11; k++) {
      const view = await snap(k === 4 ? 'Together' : k === 10 ? 'Outbound' : '', name, 10)
      positions.push(view)
    }
    await page.keyboard.up('w')
    const end = await snap('Pause', name, 15)
    report.visits.push({ name, positions })
    assert.ok(Math.hypot(end.player[0] - x, end.player[2] - z) > 5.3)
    assert.ok(positions.every((q) => q.distance < 3.3 && q.valid && !q.blocked))
    assert.ok(positions.some((q) => q.speed > 2.4))
    assert.ok(end.close)
    assert.equal(end.activity, 'Send ' + name + ' home')
    assert.ok(end.canUse)
    if (mobile) await click('elevator')
    else await key('x')
    const bye = await snap('Goodbye', name, 13)
    assert.ok(bye.toast.includes(name))
    assert.ok(!bye.canUse || bye.activity !== 'Send ' + name + ' home', 'Dismissal still offered')
    for (let j = 0; j < 12; j++) await snap(j === 6 ? 'Going' : '', name, 15)
    const gone = await snap('Back', name, 12)
    assert.ok(gone.distance > 3)
    const sounds = await page.evaluate(() => window.barks)
    assert.ok(
      sounds.length > start.audio &&
        sounds.every((b) => b.peak > 0 && b.peak < 2 && b.rate > 0.6 && b.rate < 1.4),
    )
    console.log('returned', name, sounds.length)
  }
})
