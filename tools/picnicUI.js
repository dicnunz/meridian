import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'
await excursion('picnicUI', async ({ page, key, click, shot, get, options, out }) => {
  const state = async (name, over = {}, time = 0.36) => {
    const current = await page.evaluate(
      ({ over, time }) => {
        const { frame, settings, U, p, move } = check
        Object.assign(p, over)
        for (let i = 0; i < 12; i++) move(1 / 72)
        frame(performance.now(), undefined, p.now + time)
        const text = (id) => document.getElementById(id).innerText
        return [
          text('liftlabel'),
          text('errandFrom'),
          text('errandName'),
          p.picnic?.list.map((q) => q.model).join(','),
          !!p.loadedBasket,
          p.cafeSeat?.spot?.terrace ?? -1,
          p.cafeSeat?.lunch?.note?.i ?? -2,
          U.cloth.value,
          document.getElementById('hud').hidden,
        ]
      },
      { over, time },
    )
    if (name) await shot(name, current)
    return current
  }
  const record = async (name) => {
    const r = await page.evaluate(() => {
      let box = document.getElementById('tableBook'),
        menu = document.getElementById('menu')
      return [
        menu.open,
        !box.hidden,
        box.scrollWidth - box.clientWidth,
        menu.scrollHeight - menu.clientHeight,
        document.getElementById('tableCount').innerText,
        document.getElementById('basketGo').innerText,
        box.querySelector('.bookHead').getBoundingClientRect().bottom -
          box.querySelector('figure').getBoundingClientRect().top,
        menu.scrollWidth - menu.clientWidth,
      ]
    })
    await shot(name, r)
    assert(r[0] && r[1] && r[2] <= 1 && r[6] <= 0.1 && r[7] <= 1, r)
  }
  const open = async () => {
    await key('4')
    assert(await page.locator('#tableBook').isVisible())
  }
  const save = async (name) => {
    const result = page.waitForEvent('download', { timeout: 18000 })
    await click('cardSave')
    const d = await result
    const file = out + '/' + name + '.jpg'
    await d.saveAs(file)
    const bytes = readFileSync(file)
    assert(bytes[0] === 255 && bytes[1] === 216 && bytes.length > 162000)
  }
  await page.evaluate(({ x, z }) => {
    const { p, settings, landAt } = check
    document.getElementById('hud').hidden = false
    Object.assign(settings, { weather: 0, scale: '.92', hour: 14.264, fov: 61 })
    landAt(x - 285, z - 335, -0.41, -0.13)
  }, bell)
  await open()
  await record('invitation')
  const leaf = page.locator('#recipeList')
  for (let i = 0; i < 12; i++) {
    await leaf.selectOption('' + i)
    await page.locator('#tableCard').screenshot({ path: out + '/card' + i + '.jpg', quality: 97 })
  }
  await leaf.selectOption('2')
  for (const [width, height] of [
    [735, 360],
    [818, 401],
    [912, 594],
    [1024, 627],
    [360, 766],
  ]) {
    await page.setViewportSize({ width, height })
    await record('folio' + width)
  }
  await page.setViewportSize({ width: 383, height: 809 })
  await record('narrow')
  await page.setViewportSize({ width: 1240, height: 778 })
  await click('basketGo')
  for (let i = 0; i < 3; i++) {
    if (i) {
      await open()
      await record('follow' + i)
      await click('basketGo')
    }
    const q = await state('case' + i)
    assert.match(q[0], /^Pack /)
    await key('x')
    const v = await state('arm' + i, { pitch: -0.894 }, 0.732)
    assert.equal(v[3].split(',').length, i + 1)
    assert(v[4])
  }
  await key('c')
  await state('carry', { pitch: -0.23 })
  await key('c')
  await open()
  await record('ready')
  await click('basketGo')
  const at = await state('chair')
  assert.equal(at[0], 'Serve picnic')
  await key('x')
  await page.evaluate(() => {
    for (let i = 0; i < 68; i++) check.move(1 / 70)
  })
  await state('sit')
  const served = await state('service', { pitch: -0.663 }, 0.819)
  assert.equal(served[6], 2)
  assert.equal(served[7], served[5])
  assert.equal(served[0], 'Print picnic card')
  await key('x')
  await record('complete')
  assert.equal(await get('tableCount'), '1 / 12')
  await save('souvenir')
  await click('cardPhoto')
  await record('compose')
  await save('picture')
  await page.setViewportSize({ width: 370, height: 808 })
  await record('printMobile')
  await click('basketBack')
  await page.setViewportSize({ width: 1240, height: 778 })
  await key('x')
  const stood = await state('stood')
  assert(stood[5] < 0 && stood[7] < 0)
  await open()
  await leaf.selectOption('7')
  await click('basketPin')
  await state('route')
  await key('Backspace')
  assert(await page.evaluate(() => check.p.picnicGoal == null))
  await open()
  await click('viewLast')
  await record('archive')
  await key('4')
  assert(!(await page.locator('#tableBook').isVisible()))
})
