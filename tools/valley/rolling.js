// Matched frames of the real travelling camera with and without shutter
// integration. Only the final presentation is repeated. The geometry,
// history, weather, exposure, simulation steps and random seeds agree.
import { mkdirSync, writeFileSync } from 'node:fs'
import { chassis } from '../../src/powertrain.js'
import assert from 'node:assert/strict'
export async function audit(page, o) {
  const {
    out = 'rolling',
    count = 6,
    start = 19.195,
    scale = 0.559,
    at = [43.615, -25813.385],
    yaw = 0,
    pitch = -0.111,
    hour = 16.124,
    fov = 65,
    weather = 0,
    keys = [],
    lamp = false,
    yawRate = 0.95,
    pitchRate = 0,
    rate = 60,
    auto = false,
    drive = null,
    reduced = false,
  } = o
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  if (drive) drive.height = chassis[drive.model ?? 5][5]
  const dir = 'qa/works/tmp/' + out + '/'
  assert(/^[A-Za-z0-9_-]+$/.test(out))
  mkdirSync(dir, { recursive: true })
  await page.evaluate(
    ({ at, yaw, pitch, hour, weather, scale, fov, lamp, start, drive }) => {
      const { landAt, keys, p, settings } = check
      keys.clear()
      landAt(at[0], at[1], yaw, pitch)
      if (drive) {
        const { v = 15, model = 5, chase = true, paint = 1 } = drive
        p.driveCam = chase ? 3 : 0
        p.model = model
        check.mode('drive')
        const y = check.ground(at[0], at[1]) + 1.51 + drive.height
        Object.assign(p, {
          x: at[0],
          z: at[1],
          y,
          heading: yaw,
          yaw,
          pitch,
          paint,
          v,
          vx: v * Math.sin(yaw),
          vz: -v * Math.cos(yaw),
          rig: null,
          steer: 0,
        })
      }
      p.now = start
      Object.assign(settings, { hour, weather, cycle: 0, scale, fov, lamp, front: false })
    },
    { at, yaw, pitch, hour, weather, scale, fov, lamp, start, drive },
  )
  const series = []
  for (let i = 0; i < count; i++) {
    const record = await page.evaluate(
      ({ i, rate, start, yawRate, pitchRate, keys, auto }) => {
        const { p, renderer: r, U, frame, move, lens } = check
        const u = lens.uniforms
        const t = start + i / rate
        const gl = r.getContext()
        const original = r.render
        let extra = 0
        const images = {}
        const capture = () => r.domElement.toDataURL('image/png').split(',')[1]
        const begin = performance.now()
        for (let key of keys) check.keys.add(key)
        if (i) {
          const k = Math.ceil(120 / rate)
          for (let j = 0; j < k; j++) {
            const dt = 1 / (k * rate)
            p.yaw += yawRate * dt
            p.pitch += pitchRate * dt
            move(dt)
          }
        }
        r.render = function (scene, camera) {
          const screen = scene.children?.[0] ?? scene
          if (
            r.getRenderTarget() != null ||
            !u.presentation?.value ||
            !screen.material?.fragmentShader?.includes('sampler2D presentation')
          )
            return original.call(r, scene, camera)
          const normal = u.shutterTime?.value || 0
          if (!auto && normal > 0) {
            const a = performance.now()
            u.shutterTime.value = 0
            screen.material.uniformsNeedUpdate = true
            original.call(r, scene, camera)
            images.control = capture()
            u.shutterTime.value = normal
            screen.material.uniformsNeedUpdate = true
            extra += performance.now() - a
          }
          return original.call(r, scene, camera)
        }
        try {
          const s = performance.now()
          frame(s, undefined, t)
          const end = performance.now()
          images.print = capture()
          return {
            i,
            t,
            weight: u.historyWeight.value,
            dt: u.shutterTime?.value,
            present: !!u.presentation.value,
            native: u.nativeExposure.value,
            box: u.dieSize.value.toArray(),
            speed: p.v,
            heading: p.heading,
            view: p.driveCam,
            back:
              p.mode === 'drive' && !p.driveCam && U.rearGuide
                ? {
                    warp: U.rearGuide.value.z,
                    x: U.rearGuide.value.x,
                    y: U.rearGuide.value.y,
                    depth: !!U.rearDepth.value?.isDepthTexture,
                    correction: U.rearPlane.value.elements.slice(12, 16),
                  }
                : null,
            fast: U.fast.value,
            calls: r.info.render.calls,
            tri: r.info.render.triangles,
            eye: U.eye.value.toArray(),
            yaw: p.yaw,
            step: s - begin,
            draw: end - s - extra,
            ms: performance.now() - s - extra,
            lost: gl.isContextLost(),
            error: gl.getError(),
            images,
          }
        } finally {
          r.render = original
          check.keys.clear()
        }
      },
      { i, rate, start, yawRate, pitchRate, keys, auto },
    )
    const { images, ...f } = record
    assert(!f.error && !f.lost && f.eye.every(Number.isFinite), JSON.stringify(f))
    if (reduced) assert.equal(f.dt, 0)
    if (f.back) {
      assert(f.back.depth && f.back.x > 0 && f.back.y > 0 && f.back.correction.every(Number.isFinite))
      if (!f.fast) assert.equal(f.back.warp, 0)
    }
    if (f.native) assert(f.dt > 0 && !f.weight && f.present)
    if (drive?.chase !== false && drive && f.dt > 0) assert(f.box[0] > 0.9)
    if (!auto && f.dt > 0) assert(images.control)
    for (const [tag, img] of Object.entries(images))
      writeFileSync(dir + tag + i + '.png', Buffer.from(img, 'base64'))
    series.push(f)
  }
  const summary = {
    out,
    count,
    history: series.filter((f) => f.weight > 0).length,
    reusedMirror: series.filter((f) => f.back?.warp).length,
    moving: series.filter((f) => f.fast).length,
    exposed: series.filter((f) => f.dt > 0).length,
    last: series.at(-1).dt,
  }
  writeFileSync(dir + 'readback.json', JSON.stringify({ summary, series }, null, 1))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  return { summary, series }
}
