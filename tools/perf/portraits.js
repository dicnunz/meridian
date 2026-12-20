// Show the same street actors with day, weather and expression frozen.
// Revisit every release with "check" (the bundled materials, no editing).
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { strict as assert } from 'node:assert'
import { footDistrict } from '../../src/borough/footways/walk.js'
import { smooth } from '../../src/land.js'
import { bell } from '../../src/bell/survey.js'

const [folder = 'dist', name = 'portraits', ids = 'all', action = 'check'] = process.argv.slice(2)
const district = footDistrict()
function place(id, weather = 0, hour = null, angle = null, tier = 1) {
  const time = 10 + 1.313 * id
  hour ??= id % 4 === 1 ? 16.55 : 12.27
  // The late shift removes daytime walkers. Select an actual member
  // of the shift with the same head, using the live elevation formula.
  const sun = smooth(-0.24, 0.29, Math.cos(((hour - 12.5) * Math.PI) / 12))
  let dist = Infinity,
    target
  district.visit(-110, -158, 1350, time, sun, null, (a) => {
    if (a.id !== id || a.group.actors.length !== 1 || a.day >= 0.67) return
    const d = (a.x + 110) ** 2 + (a.z + 158) ** 2
    if (d >= dist) return
    dist = d
    const az = a.a + (angle ?? (id % 3 === 2 ? -0.57 : 0.423))
    const cx = a.x + bell.x,
      cz = a.z + bell.z
    target = {
      x: cx + Math.sin(az) * 1.816,
      z: cz + Math.cos(az) * 1.816,
      cx,
      cz,
      yaw: -az,
      time,
      id,
      hour,
      weather,
      scale: String(tier),
    }
  })
  assert(target)
  return target
}
const browser = await chromium.launch(launchOptions())
const page = await browser.newPage({ viewport: { width: 772, height: 710 } })
page.setDefaultTimeout(480000)
const errors = []
page.on('pageerror', (e) => {
  errors.push(String(e))
  console.error(e)
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text())
    console.error(m.text().slice(-3400))
  }
})
async function subjects(label, list, prints) {
  assert(/^[a-zA-Z0-9_-]+$/.test(label))
  const out = 'qa/' + label
  mkdirSync(out, { recursive: true })
  const shots = []
  const all = list === 'all' ? Array.from({ length: 24 }, (_, id) => String(id)) : list.split(',')
  if (prints === 'new') {
    const { portraitLight, portraitPass } = await import('../../src/portraitLight.js?edit=' + Date.now())
    await page.evaluate(
      ({ portraitLight, portraitPass }) => {
        window.instructions = { portraitLight, portraitPass }
      },
      { portraitLight, portraitPass },
    )
  }
  for (const code of all) {
    const args = code.split('@').map((x) => (x === '' ? undefined : Number(x)))
    const profile = place(...args)
    const controls = prints === 'compare' ? ['old', 'final'] : [prints]
    const shot = await page.evaluate(
      ({ profile: v, controls }) => {
        const { scene, settings, renderer, p, frame, landAt, U } = check
        document.getElementById('hud').hidden = true
        landAt(v.x, v.z, v.yaw, -0.05)
        Object.assign(settings, { weather: v.weather, scale: v.scale, fov: 13.4, hour: v.hour })
        const draw = () => frame(performance.now(), undefined, v.time)
        draw()
        function find() {
          let result,
            d = 0.37
          for (const o of scene.children) {
            if (!o.visible || o.userData.kind !== 'citizen' || o.userData.number !== v.id) continue
            const a = Math.hypot(o.position.x - v.cx, o.position.z - v.cz)
            if (a < d) {
              d = a
              result = o
            }
          }
          return result
        }
        const who = find()
        if (!who) return { missing: true, id: v.id }
        const head = who.position
          .clone()
          .set(0, 0.118, 0.056)
          .applyMatrix4(who.userData.joints[2])
          .applyMatrix4(who.matrixWorld)
        p.mode = 'fly'
        p.y = head.y + 0.036
        p.pitch = -Math.atan2(0.036, Math.hypot(head.z - p.z, head.x - p.x))
        p.yaw = Math.atan2(head.x - p.x, p.z - head.z)
        let mat = who.material
        const result = {
          head: head.toArray(),
          programs: renderer.info.programs.length,
          frames: {},
          identity: who.userData.number,
          paused: who.userData.face.x,
        }
        for (const print of controls) {
          if (print !== 'check') {
            if (!mat.originalFace) mat.originalFace = mat.fragmentShader
            let shader = mat.originalFace
            if (print === 'old' || print === 'new') {
              const a = shader.indexOf('#ifndef STREET_CAST\nfloat portraitPatch')
              const b = shader.indexOf('void main()', a)
              const end = shader.indexOf('colour=portraitBounce')
              const c = shader.indexOf(';', end)
              if (a < 0 || b < 0 || c < 0 || end < b) throw Error('Missing face lighting')
              shader =
                shader.slice(0, a) +
                (print === 'new' ? window.instructions.portraitLight : '') +
                shader.slice(b, end) +
                (print === 'new' ? window.instructions.portraitPass : '') +
                shader.slice(c + 1)
            }
            if (mat.fragmentShader !== shader) {
              mat.fragmentShader = shader
              mat.needsUpdate = true
            }
          }
          draw()
          const next = find()
          if (!next) throw Error('Unstable pose ' + v.id)
          const gl = renderer.getContext()
          const image = renderer.domElement.toDataURL('image/jpeg', 0.989).split(',')[1]
          result.frames[print] = {
            error: gl.getError(),
            image,
            loss: gl.isContextLost(),
            draws: renderer.info.render.calls,
            fast: U.fast.value,
          }
        }
        return result
      },
      { profile, controls },
    )
    assert.deepEqual(errors, [])
    assert(!shot.missing, 'No subject for ' + code)
    for (let [print, frame] of Object.entries(shot.frames)) {
      assert(!frame.loss && !frame.error && frame.image?.length > 4000)
      writeFileSync(
        out + '/face' + code + (controls.length > 1 ? '-' + print : '') + '.jpg',
        Buffer.from(frame.image, 'base64'),
      )
      delete frame.image
    }
    shots.push({ code, ...shot })
    writeFileSync(out + '/result.json', JSON.stringify({ shots, errors }))
    console.log(label, code, shot.head.map((x) => x.toFixed(3)).join(' '), controls)
  }
  console.log('Done', label, shots.length)
}
try {
  const file = await oneFile(page, folder + '/index.html')
  await page.goto(file.root + '?still&site=34', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  console.log('Ready')
  await subjects(name, ids, action === 'studio' ? 'compare' : action)
  if (action === 'studio') {
    const input = createInterface({ input: process.stdin, terminal: false })
    for await (const line of input) {
      if (!line || line === 'quit') break
      const [dest, list] = line.trim().split(' ')
      await subjects(dest, list || ids, 'new')
    }
  }
  assert.deepEqual(file.requests, [file.root])
  assert.deepEqual(errors, [])
} finally {
  if (action === 'studio') process.stdin.pause()
  await browser.close()
}
