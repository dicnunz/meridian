// Leave Haven Ridge, fly halfway around the light conduit, come down
// over the lake and swim. Use only player inputs to change position.
// The browser draws at the checkpoints and advances every physics step.
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import fs from 'node:fs'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
const [root = 'dist', out = 'qa/antipodes'] = process.argv.slice(2)
const R = 15000,
  full = 2 * Math.PI * R
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = [],
  observations = []
let distance = 0,
  wraps = 0,
  worstStep = 0,
  elapsed = 0,
  steps = 0
try {
  const page = await browser.newPage({ viewport: { width: 1008, height: 567 } })
  page.setDefaultTimeout(420000)
  const file = await oneFile(page, root + '/index.html')
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1000))
  })
  await page.goto(file.root + '?still', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  await page.evaluate(() =>
    Object.assign(check.settings, { hour: 14.335, weather: 0, scale: '1', instruments: 'on' }),
  )
  const press = (k) => page.keyboard.press(k)
  const hold = async (keys, n, dt = 1 / 120) => {
    for (const key of keys) await page.keyboard.down(key)
    const track = await page.evaluate(
      ({ n, dt, R, full }) => {
        const { p, move } = check
        let travel = 0,
          wraps = 0,
          worst = 0
        for (let i = 0; i < n; i++) {
          const { x, y, z } = p
          move(dt)
          const delta = p.x - x
          if (Math.abs(delta) > full * 0.5) wraps++
          const width = delta - Math.round(delta / full) * full
          const step = Math.hypot((width * (R - p.y)) / R, p.y - y, p.z - z)
          travel += step
          worst = Math.max(worst, step)
          if (!Number.isFinite(travel) || p.y > R - 345 + 1e-6) throw Error('Nonphysical crossing')
        }
        return { travel, wraps, worst }
      },
      { n, dt, R, full },
    )
    for (const key of keys.slice().reverse()) await page.keyboard.up(key)
    wraps += track.wraps
    distance += track.travel
    worstStep = Math.max(worstStep, track.worst)
    elapsed += n * dt
    steps += n
  }
  const checkpoint = async (name) => {
    const { picture, ...reading } = await page.evaluate(() => {
      const { p, frame, renderer, camera } = check
      frame(performance.now(), undefined, p.now)
      const gl = renderer.getContext()
      const picture = renderer.domElement.toDataURL('image/jpeg', 0.957).split(',')[1]
      const up = camera.up.toArray()
      return {
        picture,
        x: p.x,
        y: p.y,
        z: p.z,
        heading: p.yaw,
        pitch: p.pitch,
        mode: p.mode,
        wet: p.wet,
        finite: [...camera.matrixWorld.elements, ...up, p.x, p.y, p.z].every(Number.isFinite),
        speed: p.v,
        cruise: p.flySpeed,
        gl: gl.getError(),
        lost: gl.isContextLost(),
      }
    })
    assert(reading.finite && !reading.gl && !reading.lost)
    assert.deepEqual(errors, [])
    const entry = { name, ...reading, elapsed, steps, distance, wraps }
    observations.push(entry)
    fs.writeFileSync(out + '/' + name + '.jpg', Buffer.from(picture, 'base64'))
    console.log(
      name,
      entry.mode,
      [entry.x, entry.y, entry.z].map((n) => n.toFixed(3)).join(' '),
      's',
      elapsed.toFixed(2),
      'm',
      distance.toFixed(1),
    )
    return entry
  }
  const home = await checkpoint('01-farm')
  assert(home.mode === 'walk' && Math.abs(home.x - 6.1) < 0.001 && Math.abs(home.z + 25180) < 0.001)
  await press('f')
  // Align to north by turning the camera. The D key then points east.
  await hold(['ArrowRight'], 12, -home.heading / (12 * 490 * 0.003))
  const lift = await checkpoint('02-lift')
  assert(lift.mode === 'fly' && Math.abs(lift.heading) < 1e-5)
  await hold(['Shift', 'e'], 456)
  await checkpoint('03-clouds')
  await hold(['Shift', 'e'], 1404)
  await hold([], 510)
  const top = await checkpoint('04-height')
  const radius = R - top.y
  assert(radius > 1100 && radius < 1900)
  await hold(['ArrowDown'], 80, 0.768 / (80 * 400 * 0.003))
  const seconds = (Math.PI * radius) / (top.cruise * 7.5)
  const n = 4 * Math.ceil(seconds * 30)
  const dt = seconds / n
  for (const name of ['05-east', '06-side', '07-west', '08-crossing']) {
    await hold(['Shift', 'd'], n / 4, dt)
    await checkpoint(name)
  }
  await hold([], Math.ceil(5 / dt), dt)
  const other = await checkpoint('09-opposite')
  const target = home.x - full / 2
  const error = Math.hypot(other.x - target, other.z - home.z)
  console.log('Offset at opposite longitude', error, 'm')
  assert(error < 0.1 && wraps === 1)
  await hold(['Shift', 'q'], 960)
  await checkpoint('10-lakes')
  await hold(['Shift', 'q'], 804)
  await checkpoint('11-causeway')
  await hold(['Shift', 'q'], 180)
  await hold([], 360)
  await hold(['ArrowUp'], 80, 0.97 / (80 * 400 * 0.003))
  const skim = await checkpoint('12-water')
  assert(skim.y <= 3 && skim.mode === 'fly')
  await press('g')
  await hold([], 60)
  const swim = await checkpoint('13-swim')
  assert(swim.mode === 'walk' && swim.wet)
  assert(Math.hypot(swim.x - target, swim.z - home.z) < 1)
  assert(worstStep < 7.21 && wraps === 1)
  assert.deepEqual(file.requests, [file.root])
  const result = {
    distanceMetres: distance,
    largestStepMetres: worstStep,
    offsetMetres: error,
    wraps,
    elapsed,
    steps,
    errors,
    observations,
  }
  fs.writeFileSync(out + '/crossing.json', JSON.stringify(result, null, 2))
  console.log('Reached the other side with keyboard input.', steps, 'steps,', wraps, 'seam crossing.')
} finally {
  await browser.close()
}
