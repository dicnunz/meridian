import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { suitePoint, stopOutside, housePlan } from '../src/borough/suites/census.js'
const { PI } = Math
await excursion('guildUI', async ({ page, key, get, click, report, shot, options }) => {
  const start = performance.now()
  const houses = await page.evaluate(async () => {
    const { trading, p, settings } = check
    Object.assign(settings, { scale: '1', fov: 67, hour: 8.97, weather: 0 })
    await trading().guest.summon()
    return { rooms: trading().rooms, metrics: trading().guest.stats }
  })
  report.work = houses.metrics
  const { rooms } = houses
  assert.equal(rooms.length, 12)
  console.log('prepared', report.work)
  const r = rooms[1]
  async function stair(room) {
    const stop = stopOutside(room)
    await page.evaluate(({ x, z, yaw, pitch }) => {
      document.getElementById('hud').hidden = false
      check.landAt(x, z, yaw, pitch)
      check.frame(performance.now(), undefined, 17)
    }, stop)
  }
  async function view(name, u, v, yaw, pitch, settings = {}, height = 1.72, room = r, show = false) {
    const pt = suitePoint(room, u, v, yaw, pitch, height)
    const current = await page.evaluate(
      async ({ pt, index, settings: opts, show }) => {
        const { p, settings, trading, frame, scene, renderer, U } = check
        document.getElementById('hud').hidden = !show
        Object.assign(p, pt, {
          v: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          deck: trading().rooms[index],
          landing: false,
          bob: 0,
          roll: 0,
          mode: 'walk',
          hiker: null,
          cafeSeat: null,
          lift: null,
          walkRig: null,
          zoom: 1,
        })
        Object.assign(settings, { hour: 9.06, fov: 68, scale: '1', weather: 0, ...opts })
        frame(performance.now(), undefined, p.now + 0.32)
        if (trading().guest.address !== p.deck) {
          await trading().guest.display
          frame(performance.now(), undefined, p.now + 0.034)
        }
        const visible = scene.children.filter((o) => o.userData.kind?.startsWith('guild-') && o.visible)
        return {
          hour: settings.hour,
          reflective: U.silver.value.x,
          count: trading().guest.stats.reflections,
          prompt: document.getElementById('elevator').hidden
            ? null
            : document.getElementById('liftlabel').innerText,
          active: U.guildWindow.value,
          meshes: visible.length,
          covered: p.sheltered,
          sec: Math.round(performance.now() / 1000),
          tri: Math.round(renderer.info.render.triangles / 1e3),
        }
      },
      { pt, index: room.trade, settings, show },
    )
    assert.equal(current.active, room.trade + 1)
    if (name) await shot(name, current)
  }
  const y = housePlan.mezzanine + 1.72
  const scenes = [
    ['wardrobe', -3.937, -9.693, -PI * 0.5, -0.177, { hour: 17.152 }, y],
    ['coat', -4.104, -9.531, -1.744, -0.044, { hour: 20.179, fov: 49 }, y],
    ['glance', -3.895, -8.534, -0.98, -0.221, {}, y],
    ['sink', 1.875, -9.939, 0.005, 0.046, { hour: 18.621, fov: 57 }, y],
    ['basin', 2.156, -9.953, -0.131, -0.031, { hour: 11.643, fov: 58 }, y],
    ['shower', 1.203, -9.276, 0.52, -0.061, {}, y],
    ['hat', 2.015, -9.773, -0.05, 0.077, { hour: 16.414, weather: 3 }, y],

    ['door', 0, -8.733, 0, 0.118],
    ['orange', -2.484, -2.119, -1.773, -0.044],
    ['citrus', -0.027, -3.541, -2.107, -0.027],
    ['kettle', -3.387, -9.672, 0.438, -0.586],
    ['taps', -3.859, -9.911, -0.079, -0.673],
    ['bread', -3.905, -7.338, 3.041, -0.585],
    ['cut', -2.381, -7.994, -1.156, -0.773],
    ['lemon', -3.96, -9.289, 4.049, -0.627],
    ['table', -0.499, -4.334, 3.228, -0.385, {}, 1.257],
    ['readingRoom', -2.943, -1.512, 1.075, -0.174],
    ['fern', 2.305, -4.374, 0.741, -0.597],
    ['write', 3.137, -10.046, -0.022, -0.52],
    ['player', 4.693, -9.448, 1.543, -0.532],
    ['worktop', -2.858, -6.414, -0.282, -0.271],
    ['island', -0.539, -5.686, -0.693, -0.106, { hour: 21.73 }],
    ['ceramic', 2.196, -9.23, -0.194, -0.39, {}, y],
    ['topShelf', -3.904, -3.148, -1.867, 0.38],
    ['first', 0, -9.899, PI, -0.021],
    ['mezz', 3.379, -7.323, 3.737, -0.443, {}, y],
    ['sitting', 2.345, -5.092, 3.974, -0.29],
    ['glass', -1.56, -2.149, 2.856, 0.133],
    ['oven', -1.179, -6.782, -0.713, -0.14],
    ['bed', 0.58, -7.612, -0.777, -0.142, {}, y],
    ['lounge', -3.706, -1.504, 0.748, 0.173],
    ['hifi', 2.838, -8.872, 1.132, -0.221],
    ['stair', 2.646, -1.301, 0.378, 0.126],
    ['bath', 2.199, -8.544, 0.057, -0.261, {}, y],
    ['rug', 0.66, -3.617, -2.231, -0.687],
    ['shelves', -3.723, -4.228, -1.459, -0.145],
    ['bedside', -4.392, -8.441, 1.993, -0.109, {}, y],
    ['view', -0.399, -6.549, PI, -0.41, { hour: 7.83 }, y],
    ['sign', -1.641, -7.965, 0.96, -0.111, { hour: 16.959 }],
    ['dusk', 2.638, -6.085, 3.913, 0.064, { hour: 17.841 }],
    ['bookcase', 1.989, -3.962, 0.948, -0.182, { hour: 20.71 }],
    ['night', 2.356, -8.354, 3.493, -0.12, { hour: 20.82 }],
    ['desk', 1.923, -8.603, 0.569, -0.096, { hour: 23.12 }],
    ['bedding', 0.191, -7.699, -0.945, -0.347, { hour: 19.73 }, y],
    ['reading', -3.857, -5.461, 2.377, 0.061, { hour: 17.33 }, 1.643, rooms[4]],
    ['top', 1.391, -7.521, 3.489, -0.338, { hour: 15.267 }, y, rooms[4]],
    ['green', 2.881, -5.531, 3.834, -0.119, { hour: 15.516 }, 1.72, rooms[11]],
    ['tall', 1.723, -7.314, 3.521, -0.36, { hour: 7.039 }, y, rooms[10]],
  ]
  const only = options[0]?.split(',')
  if (options.includes('steps')) {
    await stair(r)
    await shot('gate')
    await key('x')
    assert.equal(await page.evaluate(() => !!check.p.lift), true)
    await key('x')
  }
  for (let set of scenes) if (!only || only.includes(set[0])) await view(...set)
  console.log('elapsed', (performance.now() - start) / 1000)
})
