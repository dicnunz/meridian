// Apply a full circular free flight to a fresh build. Move using the keyboard.
// The simulation runs each step. Only the selected checkpoints are drawn.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import { launchOptions } from '../tools/chromium.js'
import { oneFile } from '../tools/isolated.js'
const [root = 'dist', out = 'qa/ringTrip', direction = 'east', weather = '1', hour = '15.5'] =
  process.argv.slice(2)
const game = root + '/index.html'
const expected = JSON.parse(fs.readFileSync('verification.json', 'utf8')).release.htmlSha256
const sha = crypto.createHash('sha256').update(fs.readFileSync(game)).digest('hex')
assert.equal(expected, sha)
const C = 2 * Math.PI * 15000
const sign = direction === 'east' ? 1 : -1
const sideways = sign === 1 ? 'd' : 'a'
const segments = 64
const points = [],
  errors = [],
  names = new Set(),
  columns = new Set()
const summary = {
  game: sha,
  direction,
  hour: +hour,
  weatherIndex: +weather,
  steps: 0,
  elapsed: 0,
  bandCrossings: 0,
  signedEastwardSurfaceTravelM: 0,
  physicalDistanceM: 0,
  minimumFlightHeightM: 20000,
  maximumFlightHeightM: 0,
  maxStepM: 0,
  errors,
  points,
}
fs.mkdirSync(out, { recursive: true })
function save() {
  fs.writeFileSync(out + '/track.json', JSON.stringify(summary, null, 2) + '\n')
}
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const file = await oneFile(page, game)
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.setDefaultTimeout(360000)
  const press = (k) => page.keyboard.press(k)
  const down = (k) => page.keyboard.down(k)
  const up = (k) => page.keyboard.up(k)
  await page.goto(file.root + '?still', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  await press('t')
  await page.locator('#quality').selectOption('1')
  await page.locator('#instruments').selectOption('on')
  await page.locator('#weather').selectOption({ index: +weather })
  await page.locator('#tod').fill(hour)
  await press('Escape')
  await page.locator('#menu').waitFor({ state: 'hidden' })
  const view = async (name, cruising = false) => {
    const q = await page.evaluate(
      ({ name, elapsed }) => {
        const { frame, p, camera, renderer, settings } = check
        frame(performance.now(), undefined, elapsed + 4)
        const gl = renderer.getContext()
        const { x, y, z, mode, yaw, pitch, flySpeed, wet } = p
        const id = (k) => document.getElementById(k)
        const canvas = renderer.domElement
        const miniature = document.createElement('canvas')
        miniature.width = 128
        miniature.height = 72
        const ctx = miniature.getContext('2d')
        ctx.drawImage(canvas, 0, 0, 128, 72)
        let first = 0,
          second = 0,
          total = 0
        const d = ctx.getImageData(0, 0, 128, 72).data
        for (let i = 0; i < d.length; i += 4) {
          const L = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
          first += L
          second += L * L
          total++
        }
        return {
          name,
          x,
          y,
          z,
          mode,
          yaw,
          pitch,
          flySpeed,
          wet,
          finite: [x, y, z, ...camera.matrixWorld.elements].every(Number.isFinite),
          sd: Math.sqrt(second / total - (first / total) ** 2),
          textures: renderer.info.memory.textures,
          geometry: renderer.info.memory.geometries,
          hour: settings.hour,
          weather: settings.weather,
          coords: id('coords').textContent,
          place: id('place').textContent,
          alt: id('alt').textContent,
          drawSize: [canvas.width, canvas.height],
          error: gl.getError(),
          lost: gl.isContextLost(),
          data: canvas.toDataURL('image/jpeg', 0.944).split(',')[1],
        }
      },
      { name, elapsed: summary.elapsed },
    )
    const jpg = Buffer.from(q.data, 'base64')
    delete q.data
    fs.writeFileSync(out + '/' + name + '.jpg', jpg)
    const hexdigest = crypto.createHash('sha256').update(jpg).digest('hex')
    assert(!names.has(hexdigest))
    names.add(hexdigest)
    const entry = { ...q, cruising, seconds: summary.elapsed, steps: summary.steps, sha256: hexdigest }
    if (cruising) {
      columns.add(Math.floor((q.x / C + 0.5) * segments))
      summary.minimumFlightHeightM = Math.min(summary.minimumFlightHeightM, q.y)
      summary.maximumFlightHeightM = Math.max(summary.maximumFlightHeightM, q.y)
    }
    points.push(entry)
    save()
    console.log(
      name,
      q.mode,
      q.place,
      q.alt,
      q.coords,
      'sd',
      q.sd.toFixed(1),
      'geoms',
      q.geometry,
      's',
      summary.elapsed.toFixed(1),
    )
    assert(q.finite && !q.error && !q.lost && q.drawSize[0] === 1280 && q.drawSize[1] === 720)
    assert.equal(q.weather, +weather)
    assert(Math.abs(q.hour - +hour) < 0.011)
    assert.deepEqual(errors, [])
    return q
  }
  async function step(n, dt = 1 / 120) {
    const q = await page.evaluate(
      ({ n, dt, C }) => {
        const { move, p } = check
        let turns = 0,
          travel = 0,
          m = 0,
          worst = 0
        for (let i = 0; i < n; i++) {
          let { x, y, z } = p
          move(dt)
          let dx = p.x - x
          if (Math.abs(dx) > C / 2) turns++
          dx -= Math.round(dx / C) * C
          m += dx
          let d = Math.hypot(dx * (1 - p.y / 15000), p.z - z, p.y - y)
          worst = Math.max(worst, d)
          travel += d
          if (!Number.isFinite(travel) || Math.abs(p.z + 25180) > 0.01) throw Error('Off track')
        }
        return { turns, travel, m, worst }
      },
      { n, dt, C },
    )
    summary.steps += n
    summary.elapsed += n * dt
    summary.physicalDistanceM += q.travel
    summary.signedEastwardSurfaceTravelM += q.m
    summary.bandCrossings += q.turns
    summary.maxStepM = Math.max(summary.maxStepM, q.worst)
  }
  const start = await view('start')
  assert(start.mode === 'walk' && start.place === 'Haven Ridge')
  await press('f')
  await down('ArrowRight')
  await step(12, -start.yaw / (12 * 490 * 0.003))
  await up('ArrowRight')
  await down('Shift')
  await down('e')
  await step(152)
  await up('e')
  await up('Shift')
  await down('ArrowDown')
  await step(32)
  await up('ArrowDown')
  await step(592)
  const high = await view('lap-00', true)
  assert(high.y > 1150 && high.y < 1350 && Math.abs(high.yaw) < 1e-6)
  const physicalRadius = 15000 - high.y
  const expectedTravel = 2 * Math.PI * physicalRadius
  summary.lapTargetM = expectedTravel
  const t = expectedTravel / (7.5 * high.flySpeed)
  const n = Math.ceil((t * 120) / segments)
  const dt = t / segments / n
  const before = summary.physicalDistanceM
  await down('Shift')
  await down(sideways)
  for (let j = 1; j <= segments; j++) {
    await step(n, dt)
    if (j === segments) {
      await up(sideways)
      await up('Shift')
      // Easing in and out moves a sample on either side of the start line.
      // Check the last approach as well as the final stationary position.
      await view('final-coast', true)
      await step(Math.ceil(6 / dt), dt)
    }
    const stop = await view('lap-' + String(j).padStart(2, '0'), true)
    assert.equal(stop.mode, 'fly')
    assert(Math.abs(stop.z - high.z) < 0.001)
    assert(Math.abs(stop.y - high.y) < 0.01)
  }
  const lapEnd = points.at(-1)
  summary.lapDistanceM = summary.physicalDistanceM - before
  summary.columns = [...columns].sort((a, b) => a - b)
  summary.horizontalLoopErrorM = Math.hypot(lapEnd.x - high.x, lapEnd.z - high.z)
  assert(summary.horizontalLoopErrorM < 0.01 && Math.abs(summary.lapDistanceM - expectedTravel) < 0.01)
  assert.equal(summary.bandCrossings, 1)
  assert.equal(columns.size, segments)
  assert(Math.abs(summary.signedEastwardSurfaceTravelM - sign * C) < 0.01)
  await down('Shift')
  await down('q')
  await step(214)
  await up('q')
  await up('Shift')
  await down('ArrowUp')
  await step(52)
  await up('ArrowUp')
  await step(400)
  await press('g')
  await step(60)
  const home = await view('return')
  summary.landingErrorM = Math.hypot(home.x - start.x, home.y - start.y, home.z - start.z)
  summary.rendering =
    'Browser keyboard input with stepwise simulation, one regular 1280 by 720 render at each recorded pose. Not a real-time performance sample.'
  summary.complete = true
  assert(home.mode === 'walk' && !home.wet && home.place === 'Haven Ridge' && summary.landingErrorM < 0.1)
  assert.deepEqual(file.requests, [file.root])
  assert(summary.maxStepM < 7.21)
  assert.deepEqual(errors, [])
  save()
  console.log(
    'Full lap PASS',
    direction,
    summary.lapDistanceM,
    summary.signedEastwardSurfaceTravelM,
    summary.horizontalLoopErrorM,
    summary.landingErrorM,
    summary.steps,
  )
} finally {
  await browser.close()
}
