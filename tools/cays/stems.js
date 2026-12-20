// Exercise the real market, camera, turntable and seven delivery addresses.
// Only the route to the first stand and the reload check use the land hook.
import { canalVisit } from './walk.js'
import { florist } from '../../src/cays/calls.js'
import { harbour } from '../../src/cays/book.js'
import { initial, stems, stands, letters, flowerScore, inventory } from '../../src/cays/floristry.js'
import { turntable, frameHead, glass } from '../../src/cays/floristLens.js'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

await canalVisit(
  'stems',
  async ({ page, land, snap, step, key, hold, use, tap, touch, shot, config, out }) => {
    const { tables, lawns } = stands()
    const press = (id, k) => tap('pk' + id, k)
    const viewport = (width, height) => page.setViewportSize({ width, height })
    const read = () =>
      page.evaluate(() => {
        const a = check.p.pastime?.petal
        if (!a) return null
        return {
          q: a.q,
          group: a.group,
          single: a.single,
          spin: a.spin,
          tilt: a.tilt,
          zoom: a.zoom,
          view: a.view,
          caption: document.querySelector('#fpKind')?.textContent,
          status: document.querySelector('#fpStatus')?.textContent,
          index: document.querySelector('#fpIndex')?.textContent,
          garden: a.lawn?.i,
        }
      })
    async function save() {
      const data = await page.evaluate(() => localStorage.getItem('meridian-garden-letters-v1'))
      return inventory(() => data)
    }
    async function image(name) {
      const [file] = await Promise.all([page.waitForEvent('download'), press('Card', 'j')])
      const path = out + '/' + name + '.png'
      await file.saveAs(path)
      const buf = readFileSync(path)
      console.log('print', file.suggestedFilename(), buf.length)
      assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [3000, 2100])
    }
    if (touch) await viewport(390, 844)
    await land(florist)
    let initialInfo = await snap('counter', 30)
    assert.match(initialInfo.prompt, /Arrange/)
    await use()
    const main = await snap('initial', 26)
    assert.equal(main.act, 'flowers')
    assert.deepEqual((await read()).q, initial(0))
    await press('Band1', 'e')
    await press('Stem10', '-')
    await snap('cosmos', 31)
    assert.ok((await read()).q.flowers.slice(1, 7).every((i) => i === 10))
    await press('Undo', 'z')
    assert.deepEqual((await read()).q, initial(0))
    await press('Vessel', 'f')
    await press('Glaze', 'c')
    await press('Look', 'v')
    await snap('down', 48)
    const m = turntable(tables[0], initial(0), true)
    m.style(1)
    m.step(1)
    const { width: w, height: h } = page.viewportSize()
    const pt = frameHead(m, glass(m, w / h, w, h), stems[5])
    if (touch) await page.touchscreen.tap(pt.x, pt.y)
    else await page.mouse.click(pt.x, pt.y)
    await snap('pick')
    console.log('picked', await read())
    assert.equal((await read()).single, 5)
    await press('Stem9', '0')
    await snap('poppy', 28)
    assert.equal((await read()).q.flowers[5], 9)
    await press('Look', 'v')
    await snap('detail', 49)
    await press('Hide', 'h')
    await snap('glass', 30)
    await press('Show', 'h')
    await press('Sun', 'l')
    await press('Look', 'v')
    await snap('late', 48)
    await press('Sun', 'l')
    await hold('d', 28)
    await snap('turned', 19)
    assert.ok((await read()).spin > 0.555)
    await press('Shutter', 'k')
    await snap('album')
    await image('postcard')
    const draft = await read()
    await press('End', 'x')
    await step(4)
    assert.deepEqual((await save()).draft, draft.q)
    await use()
    await snap('back', 25)
    assert.deepEqual((await read()).q, draft.q)
    await press('Post', 'g')
    await snap('order')
    await press('Later', 'e')
    assert.match((await read()).index, /02/)
    await press('Earlier', 'q')
    await press('Help', 'r')
    await snap('filled', 25)
    assert.equal(flowerScore((await read()).q, 0), 2)
    await key('Escape')
    await step(2)
    assert.equal((await read()).single, null)
    await press('Post', 'g')
    await press('Bring', 't')
    const route = await snap('path', 32)
    assert.ok(Math.abs(route.z - florist.z) < 0.2)
    assert.equal((await save()).parcel, 0)
    await use()
    await step(5)
    for (let i = 0; i < 7; i++) {
      if (i) {
        await press('BackTo', 'g')
        const q = await step(24)
        assert.match(q.prompt, /Arrange/)
        await use()
        await step(18)
      }
      await press('Post', 'g')
      if (i) await press('Help', 'r')
      await step(25)
      const order = await read()
      console.log(order.index, order.q)
      assert.equal(Number(order.index.slice(0, 2)), i + 1)
      assert.equal(flowerScore(order.q, i), 2)
      if (i === 5) await shot('rose')
      await press('Go', 'Space')
      const there = await snap('site' + i, 31)
      assert.equal(there.wall, false)
      assert.match(there.prompt, new RegExp('Place flowers for ' + letters[i].who))
      assert.equal((await save()).parcel, i)
      await use()
      await snap('lawn' + i, 54)
      const open = await read()
      assert.equal(open.garden, i)
      assert.ok(open.status.includes(letters[i].who))
      const box = await save()
      assert.equal(box.parcel, null)
      assert.deepEqual(box.gifts[i], order.q)
      if (i === 0) {
        await image('letter')
        await press('Hide', 'h')
        await snap('outdoors', 50)
        await press('Show', 'h')
        await press('Stay', 'x')
        await snap('gift', 22)
        await use()
        await step(3)
        assert.equal((await read()).garden, i)
      }
      if (i === 1 && touch) await viewport(744, 370)
      if (i === 3 && touch) await viewport(390, 844)
      if (i === 4) await config({ weather: 1, hour: 19.77 })
    }
    await press('Stay', 'x')
    await snap('final', 28)
    assert.ok((await save()).gifts.every(Boolean))
    await config({ weather: 0, hour: 12.316 })
    const point = (q) => ({
      x: q.x + harbour.x + q.s * 1.97,
      z: q.z + harbour.z + q.c * 1.97,
      yaw: -q.a,
      pitch: -0.211,
    })
    for (let j = 1; j < 3; j++) {
      await land(point(tables[j]))
      const here = await snap('market' + j, 22)
      assert.match(here.prompt, /Arrange/)
      await use()
      await step(4)
      await page.evaluate(() => {
        const push = (k) =>
          check.p.pastime.pad(
            (n) => n === k,
            (n) => n === k,
            0,
            0,
            0,
            0,
            0,
            0,
          )
        push(5)
        push(0)
        push(4)
        push(3)
        push(2)
        push(9)
        push(14)
        push(15)
        push(1)
      })
      await snap('other' + j, 45)
      assert.equal((await read()).view, 1)
      await press('End', 'x')
      await step(4)
    }
    await land(lawns[3].call)
    assert.match((await snap('persisted', 22)).prompt, /Read the garden note/)
  },
)
