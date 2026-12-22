import assert from 'node:assert/strict'
import { shoreline as base } from '../../src/works/bounds.js'
export async function audit(page, o) {
  const results = []
  const state = async (label) => {
    const step = await page.evaluate(
      ([S, label]) => {
        const { p, nearby, paused, keys, blocked } = check
        nearby()
        const use = document.getElementById('use')
        return {
          label,
          x: +(p.x - S.x).toFixed(3),
          y: +(p.y - S.y).toFixed(3),
          z: +(p.z - S.z).toFixed(3),
          yaw: p.yaw,
          mode: p.mode,
          view: p.driveCam,
          borrow: p.borrow?.id,
          action: use.hidden ? '' : document.getElementById('verb').textContent,
          bad: blocked(p.x, p.y, p.z),
          paused: paused(),
          keys: [...keys],
          locked: !!document.pointerLockElement,
          panels: ['tourbar', 'atlas', 'hud', 'book', 'help'].filter((k) => document.getElementById(k)),
        }
      },
      [base, label],
    )
    console.log(
      step.label,
      step.x,
      step.y,
      step.z,
      step.mode,
      step.view,
      step.action,
      step.borrow,
      step.bad,
      step.paused,
      step.keys,
    )
    results.push(step)
    return step
  }
  await page.evaluate((S) => check.landAt(S.x + 4.5, S.z + 22.03), base)
  const empty = await state('hall')
  assert(!empty.bad && !empty.action && !empty.paused && !empty.panels.length)
  await page.keyboard.down('w')
  assert((await state('walk')).keys.includes('KeyW'))
  await page.keyboard.press('Escape')
  let pause = await state('pause')
  assert(pause.paused && pause.keys.length === 0)
  await page.keyboard.up('w')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'sound')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  assert(!(await state('resume')).paused)
  for (const key of ['b', 'm', 't', '1', '8', '9', 'g', 'j', 'z', '/', 'v', 'x', 'e', 'q', 'i'])
    await page.keyboard.press(key)
  const after = await state('idle')
  assert.deepEqual(
    [after.mode, after.paused, after.panels, after.x, after.z],
    ['walk', false, [], empty.x, empty.z],
  )
  for (const x of [-3.859, -9.811]) {
    await page.evaluate(({ S, x }) => check.landAt(S.x + x + 1.85, S.z + 30.14, -Math.PI / 2, -0.11), {
      S: base,
      x,
    })
    const before = await state('at car')
    assert(!before.bad && before.action === 'Get in')
    await page.keyboard.press('e')
    const front = await state('boarded')
    assert(!front.bad && front.mode === 'drive' && front.borrow)
    await page.keyboard.press('c')
    assert.equal((await state('behind')).view, 3)
    await page.keyboard.press('c')
    await page.keyboard.press('e')
    const foot = await state('parked')
    assert(!foot.bad && foot.mode === 'walk' && !foot.borrow)
    assert.equal(foot.action, 'Get in')
  }
  const count = await page.evaluate(() => {
    const record = []
    const { places, visit, nearby, p } = check
    for (let i = 0; i < places.length; i++) {
      visit(places[i])
      nearby()
      if (![p.x, p.y, p.z, p.yaw, p.pitch].every(Number.isFinite)) throw Error('non-finite at ' + i)
      const use = document.getElementById('use')
      record.push({
        place: places[i].name,
        mode: p.mode,
        action: use.hidden ? '' : document.getElementById('verb').textContent,
      })
    }
    return record
  })
  return { summary: { interactions: results.length, places: count.length }, results, count }
}
