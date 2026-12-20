// Toggle a travelling feature at a frozen pose, then toggle it off again.
// Compare against a separate detailed draw at native resolution. In the
// Exchange this includes a second camera below the reflected floor.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { bell } from '../../src/bell/survey.js'
import { piers } from '../../src/land.js'
const [root = 'dist', out = 'qa/gloss', select = '', size = '832', toggles = 'motionGlass'] =
  process.argv.slice(2)
const cases = [
  ['centre', 2.41, 26.35, -0.096, 0.119, 15.5, 0],
  ['night', 0.398, 21.105, -0.074, -0.08, 20.31, 0],
  ['rain', -3.66, -25.042, 2.821, -0.118, 17.67, 3],
  ['fountain', 2.272, 6.143, 0.613, -0.071, 13.61, 1],
  ['pillars', -7.63, 31.201, 0.588, -0.234, 7.401, 1],
  ['dome', 17.8, -6.138, -1.519, -0.57, 11.785, 1, 7.913],
  ['brass', 2.12, 34.162, 1.62, -0.143, 18.15, 1],
  ['side', 15.363, -32.714, -1.461, -0.053, 18.16, 5],
  ['steps', 3.496, 1.74, 0.075, -0.29, 14.211, 0],
  ['tickets', -16.116, 4.231, -0.831, -0.32, 11.17, 0],
  ['bakery', -1.11, 16.412, 0.932, -0.12, 13.08, 0],
  ['paving', 2.414, 12.445, -0.195, -0.729, 16.2, 0],
]
const rows = [],
  errors = []
const choose = select.split(',')
for (const place of choose.filter((name) => /^map\d+(@[.\d]+){0,2}$/.test(name))) {
  const [site, hr = '15.5', weather = '0'] = place.slice(3).split('@')
  cases.push([place, 0, 0, 0, 0, +hr, +weather, 0, +site])
}
for (const stop of choose.filter((name) => /^pier\d+$/.test(name))) {
  const i = Number(stop.slice(4))
  const [id, forward, side, turn, height, pitch, hr, weather = 0] = [
    [0, 53, 1, 0.5, 2.735, -0.238, 15.5],
    [0, 83, -26, 2.67, 2.511, -0.111, 10.233],
    [0, 91, 45, -2.04, 14.97, -0.331, 16.81],
    [0, 171, 2, 0.53, 1.913, -0.26, 15.67, 3],
    [1, 52, 1, -0.41, 2.766, -0.321, 18.15],
    [1, 127, -24, 3.17, 3.283, -0.107, 11.5, 2],
    [1, 71, 38, -1.97, 1.311, -0.18, 13.36],
    [1, 221, 72, 3.65, 27.5, -0.15, 19.76],
    [1, 377, -71, 2.77, 57.51, -0.239, 15.314],
    [0, 9, 21, 1.23, 1.91, -0.594, 10.6],
    [0, 57, 1, 0.68, 2.78, -0.298, 7.2, 5],
  ][i]
  const { x, z, u, v, yaw } = piers[id]
  cases.push([
    stop,
    x + u * forward - v * side - bell.x,
    z + v * forward + u * side - bell.z,
    yaw + turn,
    pitch,
    hr,
    weather,
    height - bell.top,
  ])
}
for (const stop of choose.filter((name) => /^survey\d+$/.test(name))) {
  const [x, z, y, yaw, pitch, hour] = [
    [-18684, 10150, 2781, 3.123, -0.557, 14.78], // 0 · cover
    [-8476, -10172, 930, 1.281, -0.221, 16.8], // 1 · pass
    [-1411, -26118, 3219, 1.164, -0.84, 15.4], // 2 · ridges
    [182, -25010, 571, 1.49, -0.293, 15.216], // 3 · summer
    [-17901, 7522, 5841, -0.558, -0.984, 16.21], // 4 · interstate
    [-1268, -22412, 958, -0.388, -0.454, 13.467], // 5 · fields
    [-1183, -25017, 2717, 1.387, -1.142, 13.245], // 6 · downs
    [-18504, 8469, 4118, -0.437, -1.343, 14.065], // 7 · central
    [-18002, 6776, 5239, 1.649, -0.983, 16.411], // 8 · harvest
    [-33343, 9272, 2144, 0.317, -0.552, 16.2], // 9 · alpine
    [-30334, 6461, 1772, -0.713, -0.184, 17.194], // 10 · sunset
    [-29673, -33765, 5211, -0.483, -0.641, 15.901], // 11 · lake
    [-20270, 10381, 973, 0.861, -0.567, 14.32], // 12 · waterfront
    [37114, 5023, 1751, 1.624, -0.66, 15.336], // 13 · maple
    [19166, 7414, 881, 1.221, -0.628, 12.887], // 14 · canopy
    [5335, 34851, 1568, 2.333, -0.551, 13.28], // 15 · mirror
    [-45914, -10561, 2874, -1.421, -0.317, 11.84], // 16 · seam
    [-21214, 29352, 422, -0.91, -0.421, 15.257], // 17 · drive
    [-19462, 6452, 4102, 2.874, -0.997, 20.088], // 18 · neon
    [1043, -27154, 3311, 1.724, -0.318, 22.64], // 19 · electric
    [-8022, -11135, 1243, 0.314, -0.311, 20.189], // 20 · country
    [36841, 3967, 2561, 2.191, -0.921, 18.626], // 21 · twilight
    [-19158, 8173, 11967, 1.662, -0.32, 11.55], // 22 · far
    [-18367, 7612, 969, -1.73, 0.028, 14.17], // 23 · valley
    [-18153, 8994, 801, 2.076, 0.413, 15.887], // 24 · overhead
  ][+stop.slice(6)]
  cases.push([stop, x - bell.x, z - bell.z, yaw, pitch, hour, 0, y - bell.top])
}
const w = +size
const browser = await chromium.launch(launchOptions())
try {
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({ viewport: { width: w, height: Math.round((w * 9) / 16) } })
  page.setDefaultTimeout(440000)
  const local = await oneFile(page, root + '/index.html')
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(-1730))
      console.error(errors.at(-1))
    }
  })
  const opening = /^map(\d+)/.exec(choose[0])?.[1] || '34'
  await page.goto(local.root + '?still&site=' + opening, { waitUntil: 'commit' })
  await page.waitForFunction(
    () => window.ready || document.querySelector('#loadmsg')?.textContent.includes('Could not load'),
  )
  assert.deepEqual(errors, [])
  for (let pose of cases.filter(([name]) => !select || choose.includes(name))) {
    const row = await page.evaluate(
      ({ pose, bell, switches }) => {
        const [name, x, z, yaw, pitch, hour, weather, height = 1.688, site] = pose
        const { p, landAt, settings, frame, U, renderer: r } = check
        if (site !== undefined) check.visit(check.places[site])
        else {
          landAt(bell.x + x, bell.z + z, yaw, pitch, 1)
          if (name.startsWith('survey')) {
            check.mode('fly')
            Object.assign(p, { pitch, yaw, landing: false })
          }
          p.y = bell.top + height
        }
        Object.assign(settings, { hour, weather, fov: 64 })
        const gl = r.getContext()
        const imgs = {},
          stats = { name }
        const defaults = switches.map((f) => U[f].value)
        function render(level, on, key) {
          settings.scale = level
          for (const f of switches) U[f].value = on
          const a = performance.now()
          frame(a, undefined, 8.26)
          const w = gl.drawingBufferWidth,
            h = gl.drawingBufferHeight
          const buf = new Uint8Array(w * h * 4)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf)
          if (gl.getError() || gl.isContextLost()) throw Error('WebGL failed')
          if (U.floorEye.value !== 0 || U.movingLens.value) throw Error('Motion uniforms leaked')
          if (key) {
            stats[key] = Math.round(performance.now() - a)
            if (key === 'new' && switches.includes('motionCache')) {
              stats.reused = U.fastOrigin.value.w === 2
              stats.uses = check.cascadeStats.borrowed
            }
            imgs[key] = r.domElement.toDataURL('image/png').split(',')[1]
          }
          return buf
        }
        render('.55', true)
        const full = render('1', true, 'full')
        const before = render('.55', false, 'old')
        const now = render('.55', true, 'new')
        const again = render('.55', false)
        for (let k = 0; k < defaults.length; k++) U[switches[k]].value = defaults[k]
        let n = 0,
          delta = 0,
          delta2 = 0,
          orig = 0,
          update = 0,
          top = 0,
          min = 0,
          max = 0,
          varying = 0
        if (before.length !== now.length || before.length !== again.length)
          throw Error('Unstable travel target in ' + name)
        if (before.length !== full.length) {
          // Spaceflight and diving use separate optics with a genuinely
          // smaller backbuffer. Check that the land switches did not leak.
          if (!p.pod && !p.dive) throw Error('Different camera sizes in ' + name)
          if (!before.every((v, i) => v === now[i] && v === again[i]))
            throw Error('Land lighting affected ' + name)
          return {
            stats: {
              ...stats,
              exterior: !!p.pod,
              underwater: !!p.dive,
              n: 0,
              varying: 0,
              referenceBefore: null,
              referenceAfter: null,
            },
            imgs,
          }
        }
        for (let i = 0; i < before.length; i += 4) {
          if (now[i + 3] !== 255) throw Error('Mask on display')
          let change = 0,
            control = 0,
            err = 0,
            rem = 0
          for (let j = i; j < i + 3; j++) {
            change = Math.max(change, Math.abs(before[j] - now[j]))
            control = Math.max(control, Math.abs(before[j] - again[j]))
            err += Math.abs(before[j] - full[j]) / 3
            rem += Math.abs(now[j] - full[j]) / 3
          }
          if (control) varying++
          if (!change || control) continue
          orig += err
          update += rem
          delta += change
          delta2 += change * change
          max = Math.max(max, change)
          if (i > before.length * 0.72) top++
          if (rem < err) min++
          n++
        }
        if (varying !== 0) throw Error('Control changed in ' + name + ': ' + varying + ' pixels')
        const frac = (n) => Math.round(n * 100) / 100
        Object.assign(stats, {
          n,
          varying,
          top,
          max,
          mean: frac(delta / n),
          rms: frac(Math.sqrt(delta2 / n)),
          referenceBefore: frac(orig / n),
          referenceAfter: frac(update / n),
          closer: frac(min / n),
        })
        return { stats, imgs }
      },
      { pose, bell, switches: toggles.split(',') },
    )
    assert.deepEqual(errors, [])
    const { stats, imgs } = row
    for (let [key, data] of Object.entries(imgs))
      writeFileSync(out + '/' + stats.name + '-' + key + '.png', Buffer.from(data, 'base64'))
    rows.push(stats)
    writeFileSync(out + '/stats.json', JSON.stringify(rows, null, 2))
    console.log(JSON.stringify(stats))
  }
  assert.deepEqual(local.requests, [local.root])
  assert(
    rows.some((s) => s.n > 50),
    'No measurable change',
  )
} finally {
  await browser.close()
}
