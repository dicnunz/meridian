import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'
import { readFileSync, statSync } from 'node:fs'
await excursion('butterflies', async ({ page, click, key, shot, out, options }) => {
  const size = (width, height) => page.setViewportSize({ width, height })
  const full = options.includes('full'),
    loose = options.includes('loose'),
    all = options.includes('all')
  async function arrive(id, index) {
    const j = index >> 1
    const e = index % 2 ? 1 : -1
    const x = bell.x + 687 + id * 12.47 + 0.81 * e,
      z = bell.z - 229 + (j - 2.5) * 5.04 + (j % 2 ? 0.587 : -0.587)
    const k = 3 * id + ((j + (index % 2)) % 3)
    await page.evaluate(
      ({ x, z, e, id }) => {
        const { p, settings, landAt, move } = check
        document.getElementById('hud').hidden = false
        Object.assign(settings, { hour: 13.42, weather: 0, fov: 61, scale: '.98' })
        landAt(x, z, Math.PI * 0.5 * e, -0.451)
        for (let j = 0; j < 27; j++) move(1 / 60)
      },
      { x, z, e, id },
    )
    await key('x')
    const selected = await page.evaluate(() => check.p.pastime?.naturalist?.k)
    assert.equal(selected, k, [id, index, k].join(' '))
    return k
  }
  async function view(name, aim = 0.186) {
    const info = await page.evaluate(
      ({ aim }) => {
        const { p, frame, move, lens } = check
        const session = p.pastime?.naturalist
        const { phase } = session?.perch || { phase: 1 }
        for (let k = 0; k < 53; k++) move(1 / 60)
        const clock = (13.49 * (1 + aim) - phase) / (0.973 + 0.067 * Math.sin(phase))
        frame(performance.now(), undefined, clock)
        const root = document.getElementById('pastime')
        const hidden = root.hidden
        const bad = [...root.querySelectorAll('button')]
          .filter((a) => {
            const r = a.getBoundingClientRect()
            return (
              r.width > 0 &&
              (r.left < -0.5 || r.right > innerWidth + 0.5 || a.scrollWidth > a.clientWidth + 1)
            )
          })
          .map((a) => a.id || a.textContent)
        return {
          bad,
          k: session?.k,
          hidden,
          pose: session?.pose,
          focus: lens.uniforms.macroPlane.value,
          iris: lens.uniforms.macroIris.value,
        }
      },
      { aim },
    )
    const { pose, ...rest } = info
    if (name) await shot(name, rest)
    if (!loose) assert.deepEqual(info.bad, [], name)
    return info
  }
  async function download(id, file) {
    const hit = page.waitForEvent('download', { timeout: 60000 })
    await click(id)
    const attachment = await hit
    const path = out + '/' + file + '.jpg'
    await attachment.saveAs(path)
    const n = statSync(path).size
    assert(n > 8200)
    assert(
      readFileSync(path)
        .subarray(0, 2)
        .equals(Buffer.from([255, 216])),
    )
    console.log(path, n)
  }
  await size(1216, 760)
  await arrive(0, 0)
  const start = await view('blue')
  assert(start.focus > 0.22 && start.iris > 0)
  await key('Space')
  await view('first')
  await download('mbSave', 'bluePrint')
  await click('mbBook')
  await view('album')
  await click('mbBack')
  await key('v')
  await view('still', 0.744)
  await key('v')
  await key('f')
  await view('narrow', 0.754)
  await page.mouse.move(469, 378)
  await page.mouse.down()
  await page.mouse.move(644, 304, { steps: 6 })
  await page.mouse.up()
  await click('mbIn')
  await view('orbit')
  await key('r')
  await key('h')
  await view('clear')
  await key('h')
  await click('mbHelp')
  await view('manual')
  await key('Escape')
  await key('x')
  assert.equal(await page.evaluate(() => check.p.pastime), null)
  if (full || all) {
    if (all) await size(880, 566)
    for (let id = 0; id < 4; id++) {
      for (let index of all ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [0, 2, 4]) {
        const k = await arrive(id, index)
        const tag = k + 't' + index
        await key('h')
        await view('rest' + tag)
        const flight = await view('air' + tag, 0.761)
        assert(flight.pose.air)
        await key('Space')
        await key('x')
      }
    }
  }
  await size(390, 844)
  await arrive(3, 4)
  await view('phone')
  await click('mbTake')
  await view('phoneShot')
  await click('mbBook')
  await view('phoneBook')
  assert(
    await page.locator('#mbAlbumTitle').evaluate((e) => {
      const t = e.closest('article').getBoundingClientRect(),
        r = e.getBoundingClientRect()
      return r.top >= t.top && r.bottom <= t.bottom
    }),
  )
  await download('mbSheet', 'albumSheet')
  await click('mbBack')
  await size(320, 568)
  await view('thin')
  await click('mbHelp')
  await view('thinHelp')
  await key('Escape')
  await size(812, 375)
  await view('wide')
  await key('n')
  await view('wideBook')
  await key('Escape')
  await size(1378, 817)
  await view('large', 0.683)
  await key('n')
  await view('updated')
  await click('mbBack')
  await key('x')
  const after = await view('leave')
  assert(after.hidden && after.focus === 0)
})
