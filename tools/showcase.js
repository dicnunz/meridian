import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { bell } from '../src/bell/survey.js'

const [root = 'dist', out = 'qa/showcase', opt = ''] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
mkdirSync(out, { recursive: true })
const report = { visits: [], pages: [], errors: [] }
try {
  const page = await browser.newPage({ viewport: { width: 1376, height: 833 }, hasTouch: true })
  page.setDefaultTimeout(240000)
  page.setDefaultNavigationTimeout(350000)
  page.on('pageerror', (e) => {
    console.error(e)
    report.errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 1600))
      report.errors.push(m.text().slice(0, 900))
    }
  })
  const site = await oneFile(page, root + '/index.html')
  await page.goto(site.root + '?still&site=0', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  console.log('started')
  const shot = async (name, draw = true) => {
    if (draw)
      await page.waitForFunction(
        () =>
          document.getElementById('closer').style.opacity === '1' &&
          document.getElementById('caseWait').hidden,
        null,
        { timeout: 20000 },
      )
    const stats = await page.evaluate(() => {
      const $ = (id) => document.getElementById(id)
      const b = $('menu').getBoundingClientRect()
      return {
        title: $('foundTitle').textContent,
        panel: $('found').hidden,
        keep: $('caseKeep').textContent,
        count: $('foundCount').textContent,
        action: $('caseDo').textContent,
        message: $('caseMessage').textContent,
        horizontal: $('menu').scrollWidth - $('menu').clientWidth,
        scroll: $('menu').scrollHeight - $('menu').clientHeight,
        w: b.width,
        h: b.height,
        page: $('foundPage').textContent,
      }
    })
    report.pages.push({ name, ...stats })
    console.log(name, stats.title, stats.keep, stats.action, stats.count, stats.horizontal, stats.scroll)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 96, timeout: 120000 })
    assert.ok(!stats.panel && stats.horizontal <= 1)
    assert.equal(report.errors.length, 0)
    return stats
  }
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
  const silver = await enter(405504)
  await shot('entry')
  await select(silver, 'rangefinder')
  await shot('range')
  await click('caseKeep')
  assert.equal(await get('foundCount'), '1')
  let bounds = await page.locator('#closer').boundingBox()
  let x = bounds.x + 0.491 * bounds.width,
    y = bounds.y + 0.5 * bounds.height
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 130, y - 49, { steps: 3 })
  await page.mouse.up()
  await click('casePlus')
  await click('caseSun')
  await shot('turn')
  await click('browseShops')
  assert.match(await get('guideResults'), /939/)
  await shot('guide', false)
  await page.locator('#searchTrade').fill('golden loom')
  await shot('search', false)
  assert.match(await get('nearShops'), /Golden Loom/)
  await page.locator('#searchTrade').fill('!')
  await page.locator('#tradeMarks button').nth(2).click()
  assert.match(await get('guideResults'), /Flowers/i)
  await page.setViewportSize({ width: 386, height: 814 })
  await shot('guidePhone', false)
  await click('foundBack')
  await shot('phone')
  await key('Escape')
  assert.ok(await page.locator('#found').isHidden())
  await key('1')
  await shot('collect')
  await key('x')
  await page.setViewportSize({ width: 1193, height: 721 })
  const books = await enter(409601)
  await select(books, (v) => ['upright', 'flatBook', 'book', 'folio'].includes(v.kind))
  await shot('book')
  await click('caseKeep')
  await click('caseDo')
  await shot('read')
  await page.locator('#closer').focus()
  await key('Space')
  await page.waitForFunction(
    () =>
      new Promise((resolve) => {
        const t = performance.now()
        const end = () => (performance.now() - t > 475 ? resolve(true) : requestAnimationFrame(end))
        end()
      }),
  )
  await shot('back')
  await key('Escape')
  const clay = await enter(315520, false)
  await select(clay, 'teapot')
  await click('caseDo')
  await page.locator('.testTiles button').nth(4).click()
  await click('caseKeep')
  await shot('glaze')
  await key('Escape')
  const lights = await enter(405505, false)
  await select(lights, 'opal')
  await shot('light')
  await click('caseDo')
  await shot('dark')
  await key('Escape')
  const clocks = await enter(405506, false)
  await select(clocks, 'alarm')
  await click('caseDo')
  await page.locator('.testTime input').fill('325')
  await page.locator('.testTime input').dispatchEvent('input')
  await shot('set')
  await click('caseDo')
  const hour = await page.evaluate(() => check.settings.hour)
  assert.ok(Math.abs(325 / 60 - hour) < 0.0001)
  await key('Escape')
  if (opt !== 'short') {
    for (let [name, id] of [
      ['bake', 311424],
      ['cafe', 311488],
      ['mill', 409600],
      ['tailor', 409602],
      ['art', 315459],
      ['florist', 311426],
      ['cellar', 405568],
    ]) {
      await enter(id, false)
      await shot(name)
      await key('Escape')
    }
  }
  await key('1')
  await click('browseShops')
  await page.locator('#searchTrade').fill('silver & light')
  await page.locator('.visitStore').first().click()
  const final = await page.evaluate(() => {
    const t = check.trading(),
      p = check.p
    return {
      cabinet: t.cabinet.shelf,
      stamps: t.cabinet.stamps,
      n: t.cabinet.total,
      nearest: t.nearby(p)?.id,
      directory: t.directory.index().length,
      details: t.details(),
      x: p.x,
      z: p.z,
    }
  })
  report.final = final
  assert.equal(final.n, 3)
  assert.equal(final.nearest, 405504)
  assert.equal(final.directory, 939)
  assert.equal(report.errors.length, 0)
  console.log('passed', JSON.stringify(final.details))
} finally {
  writeFileSync(out + '/report.json', JSON.stringify(report, null, 2))
  await browser.close()
}
