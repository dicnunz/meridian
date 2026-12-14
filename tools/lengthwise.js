// Travel from the farm to the north wall, the entire length to the south
// wall, and back to the same patch of road. Input is via the real controls.
// The test clock runs at up to 120 movement steps per simulated second.
import fs from 'node:fs'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
const [root = 'dist', out = 'qa/lengthwise'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = [],
  points = []
let steps = 0,
  axial = 0,
  peak = 0,
  stops = 0,
  sim = 0
try {
  const page = await browser.newPage({ viewport: { width: 1008, height: 624 } })
  page.setDefaultTimeout(480000)
  const file = await oneFile(page, root + '/index.html')
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await page.goto(file.root + '?still', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  await page.evaluate(() =>
    Object.assign(check.settings, { hour: 15.2, scale: '.8', weather: 0, instruments: 'on' }),
  )
  const press = (key) => page.keyboard.press(key)
  const hold = async (keys, ticks, dt = 1 / 120) => {
    for (const key of keys) await page.keyboard.down(key)
    const change = await page.evaluate(
      ({ ticks, dt }) => {
        const { move, p } = check
        let length = 0,
          maximum = 0,
          stops = 0
        for (let i = 0; i < ticks; i++) {
          const before = p.z,
            on = Boolean(p.cruise)
          move(dt)
          const step = Math.abs(p.z - before)
          if (!Number.isFinite(p.x + p.y + p.z + p.v) || Math.abs(p.z) > 49992)
            throw Error('End wall limit exceeded')
          if (on && !p.cruise) {
            if (Math.abs(p.z) < 49950) throw Error('Lost cruise away from an end wall')
            stops++
          }
          length += step
          maximum = Math.max(maximum, step)
        }
        return { length, maximum, stops }
      },
      { ticks, dt },
    )
    for (const key of [...keys].reverse()) await page.keyboard.up(key)
    steps += ticks
    sim += ticks * dt
    axial += change.length
    peak = Math.max(peak, change.maximum)
    stops += change.stops
  }
  async function record(marker) {
    const { jpeg, ...stats } = await page.evaluate(() => {
      const { frame, p, camera, renderer } = check
      frame(performance.now(), undefined, p.now)
      const gl = renderer.getContext()
      const jpeg = renderer.domElement.toDataURL('image/jpeg', 0.95).split(',')[1]
      const compass = document.getElementById('sector').textContent
      return {
        jpeg,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        mode: p.mode,
        wet: p.wet,
        boost: p.flySpeed * 7.5,
        speed: p.v,
        cruise: Boolean(p.cruise),
        compass,
        finite: camera.matrixWorld.elements.every(Number.isFinite),
        lost: gl.isContextLost(),
        gl: gl.getError(),
      }
    })
    assert(stats.finite && !stats.lost && !stats.gl)
    assert.deepEqual(errors, [])
    const name = String(points.length + 1).padStart(2, '0') + '-' + marker
    fs.writeFileSync(out + '/' + name + '.jpg', Buffer.from(jpeg, 'base64'))
    points.push({ name, steps, sim, axial, ...stats })
    console.log(
      name,
      stats.mode,
      stats.z.toFixed(3),
      stats.y.toFixed(3),
      stats.cruise ? 'cruise' : 'manual',
      stats.compass,
    )
    return stats
  }
  const aim = async (yaw) => {
    const current = await page.evaluate(() => check.p.yaw)
    const d = Math.atan2(Math.sin(yaw - current), Math.cos(yaw - current))
    if (Math.abs(d) < 1e-8) return
    const n = Math.ceil((Math.abs(d) * 120) / (490 * 0.003))
    await hold([d > 0 ? 'ArrowRight' : 'ArrowLeft'], n, Math.abs(d) / (n * 490 * 0.003))
    const error = await page.evaluate((target) => Math.sin(check.p.yaw - target), yaw)
    assert(Math.abs(error) < 1e-7)
  }
  const start = await record('farm')
  assert(start.mode === 'walk' && start.z === -25180)
  await press('f')
  await aim(0)
  await hold(['Shift', 'e'], 796)
  await hold([], 520)
  const lift = await record('climb')
  assert(lift.mode === 'fly' && lift.y > 5300 && lift.y < 6700)
  await press('r')
  await hold(['Shift'], 1650)
  const northbound = await record('northbound')
  assert(northbound.cruise && northbound.z < start.z)
  await hold(['Shift'], 2520)
  const north = await record('north-stop')
  assert(!north.cruise && north.z === -49992 && north.speed < 0.1 && stops === 1)
  await aim(Math.PI)
  await record('looking-south')
  await press('r')
  let previous = north.z
  for (let i = 0; i < 16; i++) {
    await hold(['Shift'], 865)
    const q = await record('longitudinal')
    assert(q.z > previous && q.cruise && Math.abs(q.x - start.x) < 0.01)
    previous = q.z
  }
  await hold(['Shift'], 730)
  const south = await record('south-stop')
  assert(!south.cruise && south.z === 49992 && south.speed < 0.1 && stops === 2)
  await aim(0)
  await record('looking-north')
  await press('r')
  const seconds = (south.z - start.z) / south.boost
  const n = Math.ceil((seconds * 120) / 6),
    dt = seconds / (6 * n)
  for (let i = 0; i < 6; i++) {
    await hold(['Shift'], n, dt)
    const back = await record('return')
    assert(back.cruise && Math.abs(back.x - start.x) < 0.01)
  }
  await press('r')
  await hold([], 640, dt)
  const above = await record('homeward')
  assert(!above.cruise && Math.hypot(above.z - start.z, above.x - start.x) < 0.1)
  await hold(['Shift', 'q'], 911)
  await hold([], 480)
  await press('g')
  await hold([], 90)
  await aim(start.yaw)
  const end = await record('landed')
  const error = Math.hypot(end.x - start.x, end.z - start.z)
  const distance = south.z - north.z
  assert(end.mode === 'walk' && !end.wet && error < 0.1 && Math.abs(start.y - end.y) < 0.1)
  assert(distance === 99984 && Math.abs(axial - distance * 2) < 0.1 && peak <= 7.187501)
  assert.deepEqual(file.requests, [file.root])
  const result = {
    axialMetres: axial,
    wallToWallMetres: distance,
    endStops: stops,
    peakStepMetres: peak,
    returnErrorMetres: error,
    steps,
    simulationSeconds: sim,
    errors,
    points,
  }
  fs.writeFileSync(out + '/route.json', JSON.stringify(result, null, 2))
  console.log(
    'Returned to Haven.',
    steps,
    'steps,',
    distance,
    'm from wall to wall,',
    error,
    'm endpoint error.',
  )
} finally {
  await browser.close()
}
