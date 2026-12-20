import { strict as assert } from 'node:assert'
import { excursion } from '../shops/outing.js'
import { bell } from '../../src/bell/survey.js'
import { gardens } from '../../src/borough/gardens/plate.js'
import { kennels } from '../../src/hounds/yards.js'
await excursion('fetch', async ({ key, page, click, shot, options }) => {
  const plates = gardens()
  const size = (width, height) => page.setViewportSize({ width, height })
  const fine = options.includes('fine')
  page.setDefaultTimeout(48000)
  async function to(i) {
    const dog = kennels[i]
    const plot = plates.lots.find((q) => q.id === dog.id)
    const x = bell.x + plot.x + dog.x + Math.sin(dog.yaw) * 0.65 * dog.r
    const z = bell.z + plot.z + dog.z + Math.cos(dog.yaw) * 0.65 * dog.r
    await page.evaluate(
      ({ x, z, dog }) => {
        const { landAt, move, p, settings } = check
        Object.assign(settings, { hour: 15.471, scale: '.974', weather: 0, fov: 59 })
        document.getElementById('hud').hidden = false
        landAt(x, z, -dog.yaw, -0.497)
        for (let i = 0; i < 42; i++) move(1 / 60)
      },
      { x, z, dog },
    )
    const data = await picture(dog.name + 'Gate')
    assert.match(data.use, new RegExp(dog.name))
    await key('x')
    assert.equal((await picture(dog.name + 'Home', 0.473)).dog, dog.name)
  }
  async function picture(name, t = 0) {
    const state = await page.evaluate(
      ({ t, name }) => {
        const { p, move, frame, U, renderer, scene } = check
        for (let i = 0; i < Math.round(t * 60); i++) move(1 / 60)
        if (name) frame(performance.now(), undefined, p.now)
        else p.pastime?.display()
        const by = (id) => document.getElementById(id)
        const m = p.pastime?.fetch
        const off =
          m &&
          Array.from(document.querySelectorAll('#pastime button'))
            .filter((el) => {
              const r = el.getBoundingClientRect()
              return (
                r.width &&
                (r.left < -0.5 ||
                  r.right > innerWidth + 0.5 ||
                  r.top < -0.5 ||
                  r.bottom > innerHeight + 0.5)
              )
            })
            .map((el) => el.id)
        const gl = renderer.getContext()
        return {
          phase: m?.phase,
          dog: m?.d.name,
          span: m?.range,
          air: m?.early,
          returns: m?.returns,
          off,
          use: by('liftlabel').innerText,
          error: gl.getError(),
          draw: scene.children
            .filter((o) => o.visible && ['hound', 'handler', 'felt', 'biscuit'].includes(o.userData.kind))
            .map((o) => o.userData.kind),
        }
      },
      { name, t },
    )
    if (name) await shot(name, state)
    assert.equal(state.error, 0)
    assert(!state.off?.length)
    return state
  }
  await to(0)
  await click('pdSound')
  await click('pdRub')
  assert.equal((await picture('pat', 1.27)).phase, 'pet')
  await picture('stroke', 0.52)
  await picture('', 1.6)
  await key('r')
  await picture('shake', 1.569)
  await picture('', 1.91)
  await click('pdTreat')
  await picture('food', 0.75)
  await picture('bite', 0.41)
  await picture('', 2)
  await page.keyboard.down('Space')
  await page.keyboard.down('a')
  assert.equal((await picture('charge', 0.342)).phase, 'aim')
  await page.keyboard.up('a')
  await picture('nearFull', 0.584)
  await page.keyboard.up('Space')
  await picture('wind', 0.172)
  await picture('throw', 0.174)
  for (let i = 0; i < 14; i++) await picture('run' + i, 0.39)
  let data = await picture('after', 4.8)
  assert.equal(data.returns, 1)
  assert.equal(data.phase, 'home')
  await click('pdKind')
  await click('pdThrow')
  await picture('catch', 1.864)
  data = await picture('return', 5.412)
  assert(data.air)
  assert.equal(data.returns, 2)
  await key('x')
  await size(390, 844)
  await to(1)
  await page.touchscreen?.tap(192, 402).catch(() => page.mouse.click(192, 402))
  await picture('phone', 1.41)
  await picture('', 2.42)
  await key('l')
  await page.keyboard.down('Space')
  await picture('phoneAim', 0.8)
  await page.keyboard.up('Space')
  await picture('phoneRun', 1.452)
  assert.equal((await picture('phoneBack', 10)).returns, 1)
  await key('x')
  await size(844, 390)
  await to(2)
  await click('pdRub')
  await picture('side', 1.28)
  await picture('', 2.1)
  await size(320, 606)
  await picture('small', 0.2)
  await click('pdLeave')
  assert.equal((await picture('left')).phase, undefined)
})
