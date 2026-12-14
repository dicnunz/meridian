import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { pavement } from '../src/traffic.js'
import { hash } from '../src/land.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [build = 'dist', out = 'qa/showersUI'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
fs.mkdirSync(out, { recursive: true })
const street = []
const t = 15.418
for (let k = 0; k < 12; k++)
  for (let side of [-1, 1]) {
    const w = pavement(0, -15, 19, side, k, t)
    if (
      hash(w.seed, 544) > 0.211 &&
      w.pause &&
      w.id % 5 !== 0 &&
      w.id % 7 !== 4 &&
      hash(w.seed + 1, 621, 308) > 0.156
    )
      street.push({ ...w, t })
  }
try {
  const errors = []
  const page = await browser.newPage({ viewport: { width: 1114, height: 715 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: build + '/index.html', contentType: 'text/html' }),
  )
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 920))
      console.error(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  await page.goto('http://127.0.0.1:3000/?still&site=1')
  await page.waitForFunction(() => window.ready)
  const shot = async (name, clock, hour, weather, person, scale = '1', pose = {}) => {
    const result = await page.evaluate(
      ({ clock, hour, weather, person, scale, pose }) => {
        const { scene, p, ground, settings, U, landAt, frame } = check
        if (person) {
          const { x, z, angle } = person
          const a = angle + 0.157
          landAt(x + Math.sin(a) * 2.915, z + Math.cos(a) * 2.915, -a, -0.164)
          p.y = ground(p.x, p.z) + 1.543
          p.landing = false
        }
        Object.assign(p, pose)
        Object.assign(settings, { hour, scale, weather, fov: 54 })
        frame(performance.now(), undefined, clock)
        const b = scene.children.filter((ob) => ob.userData.kind === 'umbrella' && ob.visible)
        const walkers = scene.children.filter((ob) => ob.userData.kind === 'citizen' && ob.visible)
        let worst = 0
        for (const obj of b) {
          let gap = 1e8
          for (const actor of walkers) {
            actor.updateMatrix()
            const q = actor.position
              .clone()
              .set(-0.018, -0.082, 0.005)
              .applyMatrix4(actor.userData.joints[14])
              .applyMatrix4(actor.matrix)
            gap = Math.min(gap, q.distanceTo(obj.position))
          }
          worst = Math.max(worst, gap)
        }
        return {
          people: walkers.length,
          umbrellas: b.length,
          worst,
          weather,
          rain: U.rainLevel.value,
          bolt: U.voltage.value,
          glow: U.stormPulse.value.w,
          text: document.querySelector('#climate').textContent,
        }
      },
      { clock, hour, weather, person, scale, pose },
    )
    console.log(name, JSON.stringify(result))
    assert(!errors.length, errors.join('\n'))
    assert(result.worst < 0.00005)
    if (result.rain && person) assert(result.umbrellas > 0)
    if (!result.rain) assert.equal(result.umbrellas, 0)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
    return result
  }
  await page.keyboard.press('b')
  await shot('waiting', t, 14.3, 3, street[0])
  await page.keyboard.press('e')
  await shot('greeting', t + 0.879, 14.3, 3)
  await shot('empty', t + 1.19, 14.3, 0)
  for (let j = 1; j < Math.min(5, street.length); j++)
    await shot('cover' + j, t, 14.1 + (j === 3 ? 4 : 0), 3, street[j])
  await shot('prepare', 21, 20.51, 5, street[0], '.46', { pitch: 0.15 })
  let flash = await shot('charge', 24.67, 20.51, 5, null, '.46')
  assert(flash.bolt > 0 && flash.glow > 0)
  await shot('after', 26, 20.51, 5, null, '.46')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await shot('gentle', 28, 20.51, 0)
  await shot('gentleEntry', 29, 20.51, 5)
  const soft = await shot('gentleSky', 32.69, 20.51, 5)
  assert(soft.bolt === 0 && soft.glow < 0.23)
  await page.evaluate(() => check.visit(check.places[28]))
  await shot('market', 48.8, 16.16, 3, null, '1', { pitch: -0.063 })
  await shot('night', 49.9, 20.45, 5)
  assert.equal(errors.length, 0)
  console.log('OK')
} finally {
  await browser.close()
}
