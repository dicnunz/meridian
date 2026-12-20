import assert from 'node:assert/strict'
import { excursion } from '../shops/outing.js'
import { surveyImage } from '../encode.js'
import { setHeightMap } from '../../src/land.js'
setHeightMap(surveyImage().rgba)
export const canalVisit = (suite, test) =>
  excursion(suite, async (visit) => {
    const { page, shot, key, options } = visit
    const touch = !options.includes('fine')
    page.setDefaultTimeout(128000)
    const tap = (id, k) => (!touch && k ? key(k) : touch ? page.tap('#' + id) : page.click('#' + id))
    const land = ({ x, z, yaw = 0, pitch = 0.04 }) =>
      page.evaluate(
        (o) => {
          check.landAt(o.x, o.z, o.yaw, o.pitch)
          document.getElementById('hud').hidden = false
        },
        { x, z, yaw, pitch },
      )
    const config = (opts) =>
      page.evaluate((o) => {
        Object.assign(check.settings, o)
      }, opts)
    await config({ hour: 16.31, fov: 65, weather: 0, scale: '.823' })
    async function step(n = 1, render = true) {
      return page.evaluate(
        ({ n, render }) => {
          const { p, frame, move, renderer, blocked, quayCars } = check
          for (let i = 0; i < n; i++) move(1 / 60)
          if (render) frame(performance.now(), undefined, p.now)
          const el = (id) => document.getElementById(id)
          const tx = (id) => el(id)?.textContent
          return {
            mode: p.mode,
            x: p.x,
            y: p.y,
            z: p.z,
            t: p.now,
            bearing: p.yaw,
            pitch: p.pitch,
            v: p.v,
            road: p.cruise?.canal?.index,
            d: p.cruise?.canal?.travel,
            prompt: el('elevator').hidden ? '' : tx('liftlabel'),
            seat: !!p.cafeSeat,
            place: tx('place'),
            wall: blocked(p.x, p.y, p.z, 0.28),
            cars: quayCars.cars.length,
            greet: el('hello').hidden ? null : tx('greeting'),
            reply: el('reply').hidden ? null : tx('reply'),
            speaker: tx('neighbour'),
            act: p.pastime?.kind,
            err: renderer.getContext().getError(),
          }
        },
        { n, render },
      )
    }
    async function snap(name, n = 1) {
      const info = await step(n)
      assert.equal(info.err, 0)
      await shot(name, info)
      return info
    }
    async function hold(k, n) {
      await page.keyboard.down(k)
      const q = await step(n, false)
      await page.keyboard.up(k)
      return q
    }
    await test({ ...visit, touch, config, land, tap, step, snap, hold, use: () => tap('elevator', 'x') })
  })
