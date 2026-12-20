import { strict as assert } from 'node:assert'
import { common } from '../../src/peach/bearings.js'
export function fairTools({ page, shot, key, options }) {
  const fine = options.includes('fine')
  const loose = options.includes('loose')
  page.setDefaultTimeout(150000)
  async function touch(id) {
    const button = page.locator('#' + id)
    if (fine) await button.click()
    else await button.tap()
  }
  const click = (id) => touch('pk' + id)
  const press = (id, k) => (fine ? key(k) : click(id))
  async function stand(x, z, yaw = 0, pitch = 0.165, time = 16.84) {
    return page.evaluate(
      ({ x, z, yaw, pitch, time }) => {
        document.getElementById('hud').hidden = false
        Object.assign(check.settings, { hour: time, weather: 0, cycle: 0, fov: 67 })
        check.landAt(x, z, yaw, pitch)
      },
      { x: x + common.x, z: z + common.z, yaw, pitch, time },
    )
  }
  const step = (n, delta = 1 / 60) =>
    page.evaluate(
      ({ n, delta }) => {
        for (let j = 0; j < n; j++) check.move(delta)
      },
      { n, delta },
    )
  const walk = async (k, n) => {
    await page.keyboard.down(k)
    await step(n)
    await page.keyboard.up(k)
  }
  const layout = async () => {
    const data = await page.evaluate(() => {
      const root = document.getElementById('pastime')
      const all = [...root.querySelectorAll('button:not([hidden])')].filter(
        (q) => q.getClientRects().length,
      )
      const outside = []
      for (let el of all) {
        const r = el.getBoundingClientRect()
        if (
          r.x < -0.5 ||
          r.right > innerWidth + 0.5 ||
          r.top < -0.5 ||
          r.bottom > innerHeight + 0.5 ||
          el.scrollWidth > el.clientWidth + 1 ||
          el.scrollHeight > el.clientHeight + 1
        )
          outside.push(el.id || el.innerText)
        if (!el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          outside.push('blocked ' + el.id)
      }
      return { outside, count: all.length }
    })
    if (!loose) assert.deepEqual(data.outside, [])
    return data
  }
  async function snap(name, n = 1, quality = 0.859) {
    const data = await page.evaluate(
      ({ n, quality, common }) => {
        const { p, settings, move, frame, renderer, U, scene, camera, blocked } = check
        settings.scale = quality
        for (let j = 0; j < n; j++) move(1 / 60)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext(),
          c = p.pastime?.fair,
          game = p.pastime?.throwing
        const count = (kind) =>
          scene.children
            .filter((o) => o.visible && o.layers.isEnabled(0) && o.userData.kind?.startsWith(kind))
            .reduce((a, o) => a + (o.geometry.instanceCount || 1), 0)
        const eye = U.eye.value
        return {
          x: p.x - common.x,
          y: p.y,
          z: p.z - common.z,
          wall: blocked(p.x, p.y, p.z, 0.28),
          eye: [eye.x - common.x, eye.y, eye.z - common.z],
          label: document.getElementById('liftlabel').innerText,
          place: document.getElementById('place').textContent,
          open: !!p.pastime,
          ride: c?.ride,
          contest: game?.index,
          holding: game?.holding,
          energy: game?.current,
          live: game?.moving?.age,
          points: game?.points,
          done: game?.done,
          high: game?.best,
          assisted: game?.assist,
          remaining: game?.left,
          recent: game?.shots.at(-1)?.target,
          award: game?.medal,
          gear: c?.factor,
          clock: c?.clock,
          pose: c?.view,
          theta: c?.pan,
          phi: c?.rise,
          turn: c?.progress,
          paused: c?.paused,
          cabin: c?.slot,
          hidden: c?.hidden,
          fov: camera.fov,
          hour: settings.hour,
          weather: settings.weather,
          photos: p.photoCount || 0,
          error: gl.getError(),
          gone: gl.isContextLost(),
          frames: count('fair-frame'),
          cars: count('fair-cabin'),
          horses: count('fair-pony'),
        }
      },
      { n, quality, common },
    )
    if (name) {
      await shot(name, data)
      if (data.open) Object.assign(data, await layout())
    }
    assert.equal(data.error, 0)
    assert.equal(data.gone, false)
    return data
  }
  const resize = (width, height) => page.setViewportSize({ width, height })
  return { snap, click, press, touch, stand, step, walk, layout, resize, fine, loose }
}
