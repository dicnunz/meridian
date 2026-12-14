import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const [build = 'dist', label = 'actors', count = '8'] = process.argv.slice(2)
const folder = 'qa/' + label
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 758, height: 616 } })
  let errors = []
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') (console.error(m.text().slice(0, 1000)), errors.push(m.text().slice(0, 300)))
  })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: build + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still&site=1')
  await page.waitForFunction(() => window.ready, null, { timeout: 180000 })
  let people = await page.evaluate(() => {
    let { p, scene, frame, settings } = check
    document.getElementById('menu').showModal()
    settings.scale = '1'
    settings.weather = 1
    settings.hour = 14.6
    frame(performance.now())
    return scene.children
      .filter((e) => e.visible && e.userData.kind === 'citizen')
      .map((e) => ({
        x: e.position.x,
        y: e.position.y,
        z: e.position.z,
        s: e.scale.y,
        yaw: e.rotation.y,
        id: e.userData.number,
        d: e.position.distanceTo(check.U.eye.value),
        tris: e.geometry.index.count / 3,
      }))
      .sort((a, b) => a.d - b.d)
  })
  console.log(people.length, 'residents', people.slice(0, 2))
  assert(people.length > 4)
  const capture = async (options, name) => {
    let [bytes, err, tris] = await page.evaluate(
      ({ actor, front, h, fov, pitch, side = 0, hour = 14.6 }) => {
        const { settings, p, frame, renderer } = check
        if (actor) {
          let dir = actor.yaw + side
          p.x = actor.x + front * Math.sin(dir)
          p.z = actor.z + front * Math.cos(dir)
          p.y = actor.y + actor.s * h
          p.mode = 'fly'
          p.yaw = -dir
          p.pitch = pitch
          settings.fov = fov
          settings.hour = hour
          frame(performance.now())
        }
        return [
          renderer.domElement.toDataURL('image/jpeg', 0.97).split(',')[1],
          renderer.getContext().getError(),
          renderer.info.render.triangles,
        ]
      },
      options,
    )
    assert.deepEqual(errors, [])
    assert.equal(err, 0)
    console.log(name, tris)
    writeFileSync(folder + '/' + name + '.jpg', Buffer.from(bytes, 'base64'))
  }
  await capture({}, 'street')
  let used = new Set()
  for (const actor of people) {
    if (used.has(actor.id)) continue
    used.add(actor.id)
    const i = used.size - 1
    await capture(
      {
        actor,
        front: 2.46,
        h: 1.28,
        fov: 48,
        pitch: -0.153,
        side: [0.28, -0.45, 0.68, 1.31, -0.06][i % 5],
      },
      'person-' + i,
    )
    if (i < 3)
      await capture(
        { actor, front: 1.24, h: 1.58, fov: 26, pitch: -0.01, side: [0, 0.39, -0.61][i] },
        'near-' + i,
      )
    if (used.size === +count) break
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
