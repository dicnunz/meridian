// Photographs for the in-world guide. All twelve come from the
// actual furnished room and the correct view outside its windows.
import { excursion } from './shops/outing.js'
import { housePlan, suitePoint } from '../src/borough/suites/census.js'
import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const up = housePlan.mezzanine + 1.72
const list = [
  [-2.894, -1.771, 1.087, -0.197, 10.41, 67],
  [0.174, -9.291, 3.19, -0.073, 8.83, 64],
  [-1.488, -2.931, 3.986, -0.019, 15.51, 65],
  [-0.318, -7.192, -0.675, -0.176, 18.114, 64, up],
  [2.927, -6.117, 3.882, -0.14, 8.37, 61],
  [-1.692, -6.736, -0.823, -0.14, 16.655, 65],
  [0.469, -3.957, -2.843, -0.139, 17.418, 61, 1.261],
  [-1.038, -9.427, 2.931, -0.084, 19.167, 69],
  [2.498, -4.972, 4.038, -0.213, 11.563, 62],
  [3.384, -7.489, 3.641, -0.327, 8.406, 71, up],
  [-3.317, -2.037, 0.792, -0.103, 18.086, 64],
  [1.924, -8.764, 0.661, -0.107, 16.834, 64],
]
await excursion('roomCards', async ({ page, shot, out, options, report }) => {
  await page.setViewportSize({ width: 1152, height: 720 })
  const rooms = await page.evaluate(async () => {
    const { trading, p } = check
    document.getElementById('hud').hidden = true
    await trading().guest.summon()
    return trading().rooms
  })
  for (let [i, set] of list.entries()) {
    if (options.length && !options.includes(String(i))) continue
    const [x, z, yaw, pitch, hour, fov, h = 1.72] = set
    const pt = suitePoint(rooms[i], x, z, yaw, pitch, h)
    const info = await page.evaluate(
      async ({ pt, hour, fov, i }) => {
        const { trading, p, frame, settings, U } = check
        Object.assign(settings, { scale: '1', hour, fov, weather: 0 })
        Object.assign(p, pt, {
          deck: trading().rooms[i],
          hiker: null,
          walkRig: null,
          zoom: 1,
          roll: 0,
          lift: null,
          bob: 0,
          landed: true,
          landing: false,
          mode: 'walk',
          v: 0,
          vx: 0,
          vy: 0,
          vz: 0,
        })
        const t = 32.36 + i * 1.291
        frame(performance.now(), undefined, t)
        await trading().guest.display
        frame(performance.now(), undefined, t + 0.038)
        return {
          id: U.guildWindow.value,
          title: p.deck.name,
          altitude: p.deck.top,
          floor: p.deck.floor,
          at: p.deck.at.address,
          shop: p.deck.at.name,
          orientation: [p.deck.c, p.deck.s],
        }
      },
      { pt, hour, fov, i },
    )
    assert.equal(info.id, i + 1)
    await shot('card' + i, info)
  }
  const files = rooms.map((r, i) => out + '/card' + i + '.jpg')
  if (files.every(existsSync)) {
    execFileSync('montage', [
      ...files,
      '-tile',
      '4x3',
      '-geometry',
      '640x400+0+0',
      '-quality',
      '84',
      out + '/roomCards.webp',
    ])
  }
})
