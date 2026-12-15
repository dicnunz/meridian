import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'

await excursion('jazzUI', async ({ page, click, key, shot, out, options }) => {
  const size = (width, height) => page.setViewportSize({ width, height })
  async function arrive(index) {
    await page.evaluate(
      ({ index, x, z }) => {
        const { p, settings, landAt, move } = check
        document.getElementById('hud').hidden = false
        Object.assign(settings, { weather: 0, scale: '.97', hour: index ? 20.647 : 13.471, fov: 62 })
        landAt(x + (index ? -106 : -648), z + (index ? -336.82 : -149.51) + 7.44, 0.01, 0.004)
        for (let i = 0; i < 26; i++) move(1 / 60)
      },
      { index, ...bell },
    )
  }
  async function view(name, count = 1) {
    const summary = await page.evaluate((steps) => {
      const { frame, p, move } = check
      for (let i = 0; i < steps; i++) move(1 / 60)
      frame(performance.now(), undefined, p.now + 0.03)
      const j = p.pastime?.jazz
      const $ = (k) => document.getElementById(k)
      const buttons = Array.from($('pastime').querySelectorAll('button'))
      const cut = buttons
        .filter((a) => {
          const r = a.getBoundingClientRect()
          return (
            !!r.width &&
            (r.left < -0.5 ||
              r.right > innerWidth + 0.5 ||
              r.bottom > innerHeight + 0.5 ||
              r.top < -0.5 ||
              a.scrollWidth > a.clientWidth + 1)
          )
        })
        .map((a) => a.id || a.textContent)
      return {
        index: j?.venue.id,
        view: $('jpCamera')?.textContent,
        n: j?.take.length,
        held: j?.keys.size,
        pitch: j?.octave,
        bits: j?.bits,
        rec: j?.recording,
        local: j?.local,
        t: j?.t,
        ready: !!j?.audioTime,
        text: !j ? $('liftlabel').textContent : $('jpStatus').textContent,
        cut,
      }
    }, count)
    await shot(name, summary)
    if (!options.includes('survey')) assert.deepEqual(summary.cut, [], name + ' fit')
    return summary
  }
  async function wav(name) {
    const ready = page.waitForEvent('download', { timeout: 25000 })
    await click('jpSave')
    const job = await ready
    assert.match(job.suggestedFilename(), /\.wav$/)
    await job.saveAs(out + '/' + name + '.wav')
    const data = readFileSync(out + '/' + name + '.wav')
    assert.equal(data.toString('ascii', 0, 4), 'RIFF')
    assert.equal(data.readUInt16LE(22), 2)
    assert.equal(data.readUInt32LE(24), 44100)
    assert.equal(data.readUInt32LE(40), data.length - 44)
    let squares = 0,
      maximum = 0,
      silence = 0,
      run = 0
    for (let i = 44; i < data.length; i += 4) {
      const value = data.readInt16LE(i)
      maximum = Math.max(maximum, Math.abs(value))
      squares += value * value
      run = Math.abs(value) < 14 ? run + 1 : 0
      silence = Math.max(silence, run)
    }
    const rms = Math.sqrt((squares * 4) / (data.length - 44)) / 32768
    console.log(name, { seconds: (data.length - 44) / 176400, rms, maximum, silence: silence / 44100 })
    assert.ok(maximum > 21000 && maximum <= 30847 && rms > 0.038)
  }
  await arrive(0)
  assert.match((await view('entry')).text, /band/i)
  await key('x')
  assert.equal((await view('play')).index, 0)
  const hand = page.keyboard
  await key('r')
  for (let code of ['a', 'd', 'g']) await hand.down(code)
  const triad = await view('take', 8)
  assert.equal(triad.n, 3)
  assert.equal(triad.rec, true)
  for (let code of ['a', 'd', 'g']) await hand.up(code)
  await key('v')
  await key('e')
  await key('t')
  await key('r')
  assert.equal((await view('vibes', 9)).n, 5)
  await key('3')
  await key('v')
  await click('jpHigh')
  const muted = await view('bass')
  assert.equal(muted.bits, 4)
  assert.equal(muted.pitch, 1)
  await wav('window')
  for (let shot of ['horn', 'beat', 'keyboard', 'wings']) {
    await key('v')
    await view(shot, 13)
  }
  await page.locator('[data-channel="2"]').click()
  await click('jpLow')
  await click('jpGuide')
  await click('jpSnap')
  await key('v')
  await size(390, 844)
  await view('phone')
  await click('jpRecord')
  const ivory = await page.locator('[data-note="0"]').boundingBox()
  await page.mouse.move(ivory.x + ivory.width * 0.5, ivory.y + ivory.height * 0.823)
  await page.mouse.down()
  await page.mouse.move(ivory.x + ivory.width * 5.8, ivory.y + ivory.height * 0.823, { steps: 27 })
  assert.equal((await view('slide')).held, 1)
  await page.mouse.up()
  await click('jpRecord')
  assert.ok((await view('result')).n > 6)
  await click('jpUndo')
  assert.equal((await view('undo')).n, 5)
  await click('jpClear')
  assert.equal((await view('empty')).n, 0)
  await click('jpUndo')
  await size(812, 375)
  assert.equal((await view('wide')).n, 5)
  await size(320, 640)
  await view('narrow')
  await size(568, 320)
  await view('short')
  await size(1024, 768)
  await click('jpHelp')
  await view('help')
  await click('jpReturn')
  await click('jpLeave')
  assert.equal((await view('left')).index, undefined)
  await key('x')
  assert.equal((await view('return')).n, 5)
  await key('Escape')
  await arrive(1)
  assert.match((await view('east')).text, /band/i)
  await key('x')
  const name = await view('ferry')
  assert.equal(name.index, 1)
  assert.equal(name.n, 0)
  await wav('ferry')
  await key('x')
  await view('exit')
})
