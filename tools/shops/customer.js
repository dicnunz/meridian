import { strict as assert } from 'node:assert'
import { bell } from '../../src/bell/survey.js'
export function shopVisitor(page, report) {
  const click = (id) => page.locator('#' + id).click()
  const key = (code) => page.keyboard.press(code)
  const get = (id) => page.locator('#' + id).innerText()
  async function enter(id, frame = true) {
    const visit = await page.evaluate(
      async ({ id, x, z, frame }) => {
        const { trading, settings, p, landAt } = check
        const t = trading(),
          e = t.address(id)
        t.shut()
        document.getElementById('hud').hidden = false
        Object.assign(settings, { weather: 0, scale: '.76', fov: 67, hour: 14.312 })
        landAt(x + e.x + e.s * 1.721, z + e.z + e.c * 1.721, -e.yaw, -0.191)
        const r = t.enter(e, p, p.now)
        await r.preparing
        const [l, d] = r.front
        Object.assign(p, {
          x: x + e.x + e.c * (l - r.near) + e.s * d,
          z: z + e.z + e.c * d - e.s * (l - r.near),
          y: e.y + 1.72,
          yaw: -e.yaw,
          pitch: -0.176,
          bob: 0,
          mode: 'walk',
          landing: false,
        })
        t.current.angle = t.current.value = 1
        t.tick(p, p.now)
        const action = t.action(p, settings)
        const collection = action.wares().collection
        if (frame) check.frame(performance.now(), undefined, p.now)
        return {
          id,
          label: action.label,
          inside: t.current?.inside,
          title: r.v.name,
          collection,
          details: t.details(),
        }
      },
      { id, x: bell.x, z: bell.z, frame },
    )
    assert.ok(visit.inside)
    console.log('visit', visit.title, visit.label, visit.collection.map((a) => a.kind).join(' '))
    report.visits.push(visit)
    await key('x')
    await page.waitForSelector('#turnRoom', { timeout: 30000 })
    return visit.collection
  }
  async function select(items, kind) {
    const n = items.findIndex((a) => (typeof kind === 'function' ? kind(a) : kind === a.kind))
    assert.ok(n >= 0)
    await page.evaluate((n) => {
      for (let i = 0; i < n; i++) document.getElementById('foundNext').click()
    }, n)
  }
  return { click, get, enter, select, key }
}
