// Sample the exterior linkage via a cropped portion of the chase camera.
// Record the actual pose on the GL draw, including the first frame after
// the camera switches, passing traffic, and parked cars sharing the mesh.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chassis } from '../../src/powertrain.js'
export async function audit(page, o = {}) {
  assert(/^[a-zA-Z0-9_-]+$/.test(o.out))
  const folder = 'qa/works/tmp/' + o.out + '/'
  mkdirSync(folder, { recursive: true })
  const { frames, log } = await page.evaluate(
    ({ h, o }) => {
      const { landAt, keys, mode, settings, frame, p, renderer: r, U, camera, scene } = check
      keys.clear()
      const [x, z, yaw] = o.at || [20260.414, -45309.72, -Math.PI / 2]
      const id = o.id ?? 5,
        t = o.start ?? 30.414
      Object.assign(settings, {
        hour: 16.32,
        fov: o.fov ?? 28,
        weather: 3,
        scale: o.scale ?? 0.8,
        front: false,
        cycle: 0,
        lamp: false,
      })
      landAt(x, z, yaw)
      p.now = t
      p.model = id
      p.driveCam = 3
      mode('drive')
      Object.assign(p, {
        x,
        z,
        y: check.ground(x, z) + 1.52 + h[id],
        heading: yaw,
        yaw: yaw + (o.turn ?? -3.04),
        pitch: o.pitch ?? -0.154,
        paint: 6,
        driveCam: 3,
        model: id,
        rig: null,
        lastLook: t,
        v: 0,
        vx: 0,
        vz: 0,
      })
      const frames = [],
        log = []
      const gl = r.getContext(),
        raw = r.renderBufferDirect
      let row
      r.renderBufferDirect = function (c, s, g, m, ob) {
        if (s === scene && ob.userData.wiperModel != null && !U.casting.value && !U.mirroring.value) {
          const car = ob.userData,
            rail = U.coachRail.value
          row.cars.push({
            id: car.wiperModel,
            player: car.wiperPhase !== undefined,
            parked: car.wheels.z < -0.5,
            path: U.coachPath.value.w,
            phase: U.coachPhase.value.y,
            angle: U.coachPhase.value.w,
            tip: Array.from(rail.slice(60, 63)),
            max: Math.max(...rail.map(Math.abs)),
          })
        }
        return raw.apply(r, arguments)
      }
      try {
        let time = t
        for (let [dt, weather, cam = 3] of o.seq || [
          [0, 3],
          [0.14, 3],
          [0.14, 3],
          [0.14, 3],
          [0.14, 3],
          [0.14, 3],
          [0.14, 3],
          [0.141, 3, 0],
          [0.147, 3],
          [0.414, 0],
          [0.489, 0],
          [0.498, 0],
          [0.494, 0],
          [0.39, 0],
        ]) {
          row = { time: (time += dt), weather, cam, cars: [] }
          settings.weather = weather
          p.driveCam = cam
          p.yaw = cam === 0 ? yaw : yaw + (o.turn ?? -3.04)
          if (cam === 3 && o.crop !== false)
            camera.setViewOffset(...(o.crop || [1200, 675, 423, 282, 368, 207]))
          else camera.clearViewOffset()
          frame(performance.now(), undefined, time)
          if (gl.getError() || gl.isContextLost()) throw Error('WebGL')
          row.rain = U.rainLevel.value
          row.phase = p.bladePhase
          row.rate = p.bladeRate
          row.eye = U.eye.value.toArray()
          row.vehicles = scene.children
            .filter((v) => v.visible && v.userData.wiperModel != null)
            .map((v) => [
              v.id,
              v.userData.wiperModel,
              v.userData.wiperPhase,
              v.userData.wheels.z,
              v.layers.mask,
              v.position.toArray(),
            ])
          frames.push(r.domElement.toDataURL('image/jpeg', 0.966).split(',')[1])
          log.push(row)
        }
      } finally {
        r.renderBufferDirect = raw
        camera.clearViewOffset()
      }
      return { frames, log }
    },
    { h: chassis.map((x) => x[5]), o },
  )
  for (let i = 0; i < log.length; i++) writeFileSync(folder + i + '.jpg', Buffer.from(frames[i], 'base64'))
  writeFileSync(folder + 'linkage.json', JSON.stringify(log, null, 2))
  const active = log.flatMap((row) => row.cars.filter((c) => c.player && c.path))
  const parked = log.flatMap((row) => row.cars.filter((c) => c.parked))
  const wet = log.filter((x) => x.cam === 3 && x.rain > 0.065)
  for (const row of wet) {
    const car = row.cars.find((c) => c.player)
    assert(car?.path > 0, 'Missing occupied car ' + JSON.stringify(row))
    assert(Math.abs(row.phase - car.phase) < 0.0001)
    assert(Number.isFinite(car.max))
  }
  assert(parked.every((c) => c.path === 0))
  if (!o.seq) {
    assert(wet.length >= 5)
    assert(Math.max(...active.map((c) => c.max)) > 0.25)
    assert(Math.max(...active.map((c) => c.angle)) - Math.min(...active.map((c) => c.angle)) > 0.42)
    assert.equal(log.at(-1).phase, 0)
    assert.equal(log.at(-1).cars.find((c) => c.player).path, 0)
  }
  return {
    summary: { frames: frames.length, wet: wet.length, parked: parked.length, active: active.length },
    log,
  }
}
