import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
export async function runTraffic(kind, block) {
  const [root = 'dist', out = 'qa/' + kind, ui] = process.argv.slice(2)
  fs.mkdirSync(out, { recursive: true })
  const browser = await chromium.launch(launchOptions())
  try {
    const page = await browser.newPage({ viewport: { width: 1272, height: 716 } })
    const file = await oneFile(page, root + '/index.html')
    const errors = []
    page.setDefaultTimeout(420000)
    page.on('pageerror', (err) => {
      errors.push(String(err))
      console.log(String(err))
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text().slice(-1470))
        console.log(errors.at(-1))
      }
    })
    await page.goto(file.root + '?still&site=0', { waitUntil: 'commit' })
    await page.waitForFunction(() => window.ready)
    const press = (k) => page.keyboard.press(k)
    async function frame(name, dt = 0, keys = '', options = {}) {
      const result = await page.evaluate(
        ([time, keys, opts, hud]) => {
          const { p, settings, renderer, frame, move, blocked, motoring } = check
          document.getElementById('hud').hidden = opts.hud == null ? !hud : !opts.hud
          Object.assign(settings, {
            weather: opts.weather || 0,
            fov: opts.fov || 66,
            scale: opts.scale || 1,
            hour: opts.hour || 16.51,
          })
          if (opts.camera != null) p.driveCam = opts.camera
          if (opts.pitch != null) p.pitch = opts.pitch
          let far = 0,
            high = 0,
            below = 0,
            change = 0,
            jerk = 0,
            forward = 0,
            gaps = 0
          for (let k of keys.split(' ')) if (k) check.keys.add(k)
          for (let j = 0; j < Math.round(time * 72); j++) {
            let { x, y, z, v, heading } = p
            move(1 / 72)
            const shift = Math.abs(x - p.x),
              d = Math.hypot(Math.min(shift, 30000 * Math.PI - shift), z - p.z)
            if (!motoring(p)) gaps++
            far = Math.max(far, d)
            high = Math.max(high, Math.abs(p.y - y))
            forward += d
            change = Math.max(
              change,
              Math.abs(Math.atan2(Math.sin(heading - p.heading), Math.cos(heading - p.heading))),
            )
            jerk = Math.max(jerk, Math.abs(v - p.v) * 72)
          }
          for (let k of keys.split(' ')) check.keys.delete(k)
          frame(performance.now(), undefined, p.now)
          const gl = renderer.getContext(),
            q = motoring(p)
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
          const c = p.cruise
          return {
            far,
            high,
            change,
            jerk,
            forward,
            gaps,
            x: p.x,
            y: p.y,
            z: p.z,
            mode: p.mode,
            cam: p.driveCam,
            trip: p.trip,
            v: p.v,
            angle: p.heading,
            heading: p.yaw - p.heading,
            riding: c?.passenger?.seat,
            standing: c?.passenger?.standing,
            inAisle: c?.passenger?.z,
            service: c?.passenger?.name,
            ticket: c?.passenger?.service,
            stock: check.fleetStock(),
            slope: check.groundPitch(),
            route: q?.r.id,
            offset: q?.v,
            m: q?.s,
            clearance: q?.margin,
            way: !!c?.motorway,
            distance: c?.travel,
            part: c?.index,
            complete: c?.finished,
            wet: p.wet,
            altitude: q ? p.y - q.y : null,
            colliding: blocked(p.x, p.y, p.z, 0.219),
            error: gl.getError(),
            lost: gl.isContextLost(),
            w: renderer.domElement.width,
          }
        },
        [dt, keys, options, ui === 'hud'],
      )
      console.log(
        name,
        result.mode,
        result.route,
        result.m?.toFixed(1),
        result.offset?.toFixed(2),
        result.v.toFixed(2),
        result.kerb ?? '',
        result.complete || '',
        result.high.toFixed(2),
        result.gaps,
      )
      if (name) {
        await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
        fs.writeFileSync(out + '/' + name + '.json', JSON.stringify(result, null, 2))
      }
      assert(!errors.length && !result.error && !result.lost)
      assert.equal(result.wet, false)
      assert.equal(result.colliding, false, name)
      return result
    }
    await block({ frame, page, press })
  } finally {
    await browser.close()
  }
}
