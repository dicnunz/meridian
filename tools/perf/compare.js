// Paired draw tests at fixed time, including the three sight lines inside
// a moving streetcar. Compare a switch against both adjacent control images
// to separate genuine changes from the adaptive meter and other frame state.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { chromium } from 'playwright'
import { oneFile } from '../isolated.js'
import { launchOptions } from '../chromium.js'
import { bell } from '../../src/bell/survey.js'
import { setHeightMap } from '../../src/land.js'
import { carPose } from '../../src/borough/lakeside/carriage.js'
import { serviceEvent } from '../../src/borough/lakeside/intervals.js'

const [root = 'dist', out = 'qa/paired', survey, filter = '', size = '912', url = ''] =
  process.argv.slice(2)
if (survey) setHeightMap(readFileSync(survey))
const w = +size
const clock = 8.26
function mount(x, y, z, heading = 0, id = 0) {
  const pose = carPose(serviceEvent(clock, id))
  const v = new Vector3(x, y, z).applyMatrix4(pose.matrix)
  const yaw = Math.atan2(pose.v[0], -pose.v[1]) + heading
  return [bell.x + v.x, v.y, bell.z + v.z, yaw, -0.097]
}
const car = survey
  ? [
      ['conductor', 'crowdContours', 1, mount(-0.12, 2.468, -4.628)],
      ['pullout', 'tramContours', 1, mount(-4.672, 1.672, -3.45, -1.2)],
      ['driverSeat', 'tramContours', 1, mount(0.2, 2.604, 5.487)],
      ['carriage', 'tramContours', 1, mount(0, 2.531, 2.516, Math.PI)],
      ['driver', 'carSections', 0.55, mount(0.21, 2.471, 5.325)],
      ['saloon', 'carSections', 0.51, mount(-0.016, 2.49, -4.323)],
      ['open', 'carSections', 1, mount(0, 2.531, 2.516, Math.PI)],
      ['outside', 'carSections', 0.54, mount(4.62, 1.673, 3.243, Math.PI * 0.5)],
      ['street', 'carSections', 0.54, mount(-5.12, 1.673, -3.45, -1.2)],
      ['cable', 'carSections', 1, mount(2.884, 2.26, -5.366, 0.852)],
    ]
  : []
const trials = [
  ['gather', 'crowdContours', 1, 34],
  ['square', 'crowdContours', 1, 34, 2.97, -0.077],
  ['ticket', 'crowdContours', 1, [bell.x + 1.26, bell.top + 1.67, bell.z + 1.43, -1.52, -0.115]],
  ['lounge', 'crowdContours', 1, [bell.x - 8.6, bell.top + 1.67, bell.z + 27.37, 0.66, -0.262]],
  ['lineup', 'tramContours', 1, 34, 2.7, -0.182],
  ['deck', 'mirrorCrop', 0.75, 34],
  ['rock', 'mirrorCrop', 0.75, 34, -0.39, 0.49, 0.19],
  ['floor', 'mirrorCrop', 0.75, 34, 0.362, -0.413],
  ['roof', 'mirrorCrop', 0.75, 34, 0.74, 1.11],
  ['plinth', 'mirrorCrop', 0.75, [bell.x + 2.1, bell.top + 1.78, bell.z + 7.12, 0.341, -0.123]],
  ['tiled', 'mirrorCrop', 1, 34, 2.822, 0.129],
  ['court', 'actorShadowCull', 1, 34],
  ['aisle', 'actorShadowCull', 1, 34, 1.1],
  ['masks', 'skipEmpty', 1, 34],
  ['arches', 'motionMesh', 0.4, 34],
  ['girders', 'motionMesh', 0.55, 34, 3.11],
  ['palms', 'motionMesh', 0.55, 34, 1.8],
  ['reflection', 'motionMesh', 1, 34],
  ...car,
]
const selected = filter ? filter.split(',') : null
const group = trials.filter(([name]) => !selected || selected.includes(name))
assert(group.length)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const issues = []
const reports = []
try {
  const page = await browser.newPage({ viewport: { width: w, height: Math.round((w * 9) / 16) } })
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    issues.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 1200))
  })
  const local = await oneFile(page, root + '/index.html')
  await page.goto(local.root + '?still&site=34' + url, { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  for (let row of group) {
    const sample = await page.evaluate(
      ({ row, clock }) => {
        const [name, flag, tier, at, turn = 0, pitch, roll = 0] = row
        const { renderer: r, settings, landAt, frame, p, visit, places, U } = check
        if (typeof U[flag]?.value !== 'boolean') throw Error('Missing switch ' + flag)
        if (Array.isArray(at)) {
          landAt(at[0], at[2], at[3], at[4], 1)
          p.y = at[1]
        } else visit(places[at])
        p.yaw += turn
        if (pitch !== undefined) p.pitch = pitch
        p.roll = roll
        Object.assign(settings, { scale: String(tier), weather: 0, hour: 15.5, fov: 65 })
        const gl = r.getContext()
        const direct = r.renderBufferDirect
        const prior = U[flag].value
        let record
        r.renderBufferDirect = function (c, s, g, m, o, h) {
          const start = r.info.render.triangles
          const before = r.info.render.calls
          const result = direct.call(this, c, s, g, m, o, h)
          const diff = r.info.render.triangles - start
          record.tris += diff
          record.draws += r.info.render.calls - before
          if (U.casting.value) record.shadow += diff
          if (U.mirroring.value) record.reflection += diff
          if (['citizen', 'ensemble', 'sitter'].includes(o.userData.kind))
            record.people[U.casting.value ? (U.detailCast.value ? 1 : 0) : U.mirroring.value ? 2 : 3] +=
              diff
          if (o.userData.kind === 'lakeside-car') record.trams += diff
          return result
        }
        function shoot(on, keep = false) {
          record = { tris: 0, draws: 0, shadow: 0, reflection: 0, trams: 0, people: [0, 0, 0, 0] }
          U[flag].value = on
          const start = performance.now()
          frame(start, undefined, clock)
          const w = gl.drawingBufferWidth,
            h = gl.drawingBufferHeight
          const raw = new Uint8Array(w * h * 4)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw)
          if (gl.isContextLost() || gl.getError()) throw Error('WebGL failed')
          record.ms = Math.round(performance.now() - start)
          if (keep) record.image = r.domElement.toDataURL('image/png').split(',')[1]
          return { record, raw }
        }
        try {
          shoot(true)
          shoot(false)
          const a = shoot(false, true),
            b = shoot(true, true),
            c = shoot(false)
          let changed = 0,
            total = 0,
            peak = 0,
            over = 0,
            drift = 0
          for (let i = 0; i < a.raw.length; i += 4) {
            let value = 0,
              err = 0
            for (let j = i; j < i + 3; j++) {
              err = Math.max(err, Math.abs(a.raw[j] - c.raw[j]))
              value = Math.max(
                value,
                Math.min(Math.abs(a.raw[j] - b.raw[j]), Math.abs(b.raw[j] - c.raw[j])),
              )
            }
            if (err) drift++
            if (value) changed++
            if (value > 32) over++
            total += value
            peak = Math.max(peak, value)
          }
          const mean = +((total * 4) / a.raw.length).toFixed(5)
          const high = +((over * 4) / a.raw.length).toFixed(5)
          return {
            name,
            flag,
            tier,
            at,
            old: a.record,
            current: b.record,
            drift,
            changed,
            mean,
            high,
            peak,
          }
        } finally {
          r.renderBufferDirect = direct
          U[flag].value = prior
        }
      },
      { row, clock },
    )
    for (const variant of ['old', 'current']) {
      const a = sample[variant]
      writeFileSync(out + '/' + sample.name + '-' + variant + '.png', Buffer.from(a.image, 'base64'))
      delete a.image
    }
    reports.push(sample)
    writeFileSync(out + '/paired.json', JSON.stringify(reports, null, 2))
    const { name, flag, mean, peak, high, changed, drift } = sample
    console.log(
      name,
      sample.old.tris + ' -> ' + sample.current.tris,
      'car',
      sample.current.trams,
      'Δ pixels',
      changed,
      'control',
      drift,
      'mean',
      mean,
      'over 32',
      high,
      'max',
      peak,
    )
    assert.deepEqual(issues, [])
  }
  assert.deepEqual(local.requests, [local.root])
  for (const q of reports) {
    if (q.flag === 'motionMesh') assert(q.mean < 5 && q.high < 0.065, q.name + ' changed too much')
    else if (q.flag === 'crowdContours' || q.flag === 'tramContours') {
      assert(q.mean < 0.25 && q.high < 0.002, q.name + ' indirect detail lost')
      assert(q.current.tris <= q.old.tris)
      assert.equal(q.current.people[1], q.old.people[1])
      assert.equal(q.current.people[3], q.old.people[3])
    } else assert(q.mean < 0.015 && q.high < 0.0001, q.name + ' changed outside numerical noise')
    if (q.flag === 'carSections') assert(q.old.trams > 0, q.name + ' did not see the car')
  }
} finally {
  await browser.close()
}
