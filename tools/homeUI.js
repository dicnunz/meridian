import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { suitePoint, housePlan } from '../src/borough/suites/census.js'
import { atHome } from '../src/borough/suites/home.js'
import { walkable } from '../src/borough/suites/plan.js'
const { PI, atan2, hypot } = Math

await excursion('homeUI', async ({ page, key, get, shot, options, report }) => {
  const r = await page.evaluate(async () => {
    const { p, trading, settings } = check
    await trading().guest.summon()
    Object.assign(settings, { hour: 9.064, fov: 65, weather: 0, scale: '1' })
    document.getElementById('hud').hidden = true
    return trading().rooms[1]
  })
  const y = housePlan.mezzanine
  const jump = async (u, v, a, b, h = 0) => {
    const pt = suitePoint(r, u, v, a, b, h + 1.72)
    const fitting = atHome({ x: u, y: h + 1.72, z: v, yaw: a, pitch: b })
    if (!walkable(u, v, h)) console.warn('clearance', fitting, u, v, h)
    console.log(u, v, fitting)
    await page.evaluate((pt) => {
      const { p, trading } = check
      Object.assign(p, pt, {
        v: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        deck: trading().rooms[1],
        roll: 0,
        bob: 0,
        landing: false,
        mode: 'walk',
        hiker: null,
        cafeSeat: null,
        lift: null,
        walkRig: null,
        zoom: 1,
      })
    }, pt)
  }
  const face = (u, v, x, h, z, level = 0) =>
    jump(u, v, atan2(x - u, v - z), atan2(h - level - 1.72, hypot(x - u, v - z)), level)
  async function draw(name, dt = 0.347, opt = {}) {
    const q = await page.evaluate(
      async ({ dt, opt }) => {
        const { p, frame, U, settings, trading } = check
        Object.assign(settings, opt)
        frame(performance.now(), undefined, p.now + dt)
        if (trading().guest.address !== p.deck) {
          await trading().guest.display
          frame(performance.now(), undefined, p.now + 0.032)
        }
        const {
          level,
          speed,
          arm,
          steam,
          album,
          play,
          kitchen,
          basin,
          bath,
          drain,
          whistle,
          boiled,
          kettle,
        } = p.suiteLife
        return {
          label: document.getElementById('liftlabel').textContent,
          buttons: U.switches.value.toArray(),
          height: level,
          speed,
          arm,
          steam,
          album,
          play,
          kitchen,
          basin,
          bath,
          drain,
          whistle,
          boiled,
          kettle,
          drink: p.tasting?.sips,
          rest: p.sunSweep?.to,
        }
      },
      { dt, opt },
    )
    if (name) await shot(name, { label: q.label, buttons: q.buttons, level: q.height, steam: q.steam })
    return q
  }
  const act = async (label) => {
    let txt = (await draw(null, 0.032)).label
    assert.equal(txt, label)
    await key('x')
  }
  const sections = options.length ? options : ['linen', 'sound', 'water', 'light', 'tea']
  if (sections.includes('linen')) {
    await jump(-0.644, -1.856, PI, -0.126)
    await act('Draw curtains')
    await draw('drawing', 0.831)
    await draw('closed', 1.438)
    await jump(0, -9.891, PI, 0.074)
    await draw('salon', 0.611)
    await jump(-1.417, -1.241, 3.863, 0.123)
    await draw('weave', 0.611)
    await act('Open curtains')
    await draw('clear', 2.483)
    await draw('drops', 0.315, { weather: 3 })
    await jump(0.73, -1.113, 3.357, 0.029)
    await draw('wet', 1.711)
    await jump(-2.114, -3.479, 2.691, -0.113)
    await draw('break', 2.845)
    await draw(null, 0.515, { weather: 0 })
  }
  if (sections.includes('sound')) {
    await face(4.238, -9.439, 5.679, 1.722, -9.887)
    await draw('album')
    await act('Play The Crossing')
    assert.equal((await draw('play', 1.314)).play, true)
    await face(4.677, -9.235, 5.404, 1.047, -9.62)
    let spin = await draw('spin', 3.727, { fov: 54 })
    assert.equal(spin.arm, 1)
    await face(4.241, -9.422, 5.679, 1.722, -9.461)
    await act('Play First Bloom')
    assert.equal((await draw('other', 0.517)).album, 1)
    await face(4.677, -9.235, 5.404, 1.047, -9.62)
    await act('Stop record')
    assert.equal((await draw('pause', 1.247)).speed, 0)
    await draw(null, 0.035, { fov: 65 })
  }
  if (sections.includes('water')) {
    await face(-3.954, -9.683, -3.91, 1.079, -10.934)
    await act('Open tap')
    assert.ok((await draw('running')).kitchen)
    await draw('tap', 1.216, { fov: 47 })
    await act('Close tap')
    await face(1.831, -9.819, 1.867, 4.432, -11.003, y)
    await act('Open tap')
    assert.ok((await draw('basin', 0.495, { fov: 62 })).basin)
    await act('Close tap')
    await face(2.132, -9.477, 3.173, 4.08, -10.634, y)
    await act('Run bath')
    const a = await draw('cascade', 4.51, { fov: 69 })
    assert.ok(a.height > 0.102 && a.bath)
    await draw('bathe', 6.317)
    const full = await draw('bath', 5.994)
    assert.ok(full.height >= 0.389 && !full.bath)
    await act('Drain bath')
    await draw('drain', 3.467)
    const empty = await draw('empty', 4.113)
    assert.equal(empty.height, 0)
  }
  if (sections.includes('light')) {
    await face(1.466, -9.542, 1.569, 1.207, -11.307)
    await draw('switch', 0.129, { hour: 20.337, weather: 0 })
    await act('Lights off')
    await jump(0.534, -8.273, 3.471, -0.048)
    assert.equal((await draw('night', 1.25)).buttons[0], 0)
    await face(-4.193, -10.0, -3.49, 4.482, -10.811, y)
    await act('Lights on')
    await draw('bulb')
    await face(-1.126, -7.343, -1.943, 4.1, -9.717, y)
    await act('Sleep until sunrise')
    assert.equal((await draw('slumber')).rest, 6 + 34 / 60)
  }
  if (sections.includes('tea')) {
    await face(-3.672, -9.439, -2.987, 1.122, -10.826)
    await draw('stove', 0.121, { hour: 8.549, fov: 55 })
    await act('Brew spiced tea')
    await draw('ring', 1.187)
    await draw('steam', 3.659)
    await draw('whistle', 1.193, { fov: 42 })
    await face(-3.927, -9.476, -4.031, 1.02, -8.432)
    await draw('tray', 0.896, { fov: 61 })
    await act('Pour spiced tea')
    await draw('tea', 0.862)
    await act('Sip spiced tea')
    await draw('sip', 1.007)
    await draw('cup', 1.489)
    await act('Finish spiced tea')
    assert.equal((await draw('finish', 2.55)).drink, undefined)
  }
})
