// Isolate what a car sees. Disable the measured reflection during
// coachwork draws only, leaving the same traffic and glass elsewhere.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chassis } from '../../src/powertrain.js'

export async function audit(page, o = {}) {
  const dir = o.out || 'brightMetal'
  assert(/^[a-zA-Z0-9_-]+$/.test(dir))
  const folder = 'qa/works/tmp/' + dir + '/'
  mkdirSync(folder, { recursive: true })
  const shots = []
  const at = o.at || [20260.414, -45309.72, -Math.PI / 2]
  for (const [id, hour, turn, cam = 3, paint = 7, pitch = -0.15, weather = 0] of o.tests || [
    [5, 16.45, 0.81],
    [0, 14.75, -0.394],
    [2, 17.53, 2.31, 3, 2],
    [1, 16.55, 0, 0],
    [5, 15.17, -0.63, 0, 6],
    [7, 18.45, -1.43, 3, 4],
  ]) {
    const { images, info } = await page.evaluate(
      ({ at, start, id, cam, height, hour, turn, paint, pitch, weather, scale, pair }) => {
        const { landAt, mode, settings, frame, renderer: r, U, keys, p } = check
        keys.clear()
        Object.assign(settings, { scale, cycle: 0, lamp: false, hour, weather, fov: 63, front: false })
        const [x, z, yaw] = at
        p.now = start
        landAt(x, z, yaw)
        Object.assign(p, { driveCam: cam, model: id })
        mode('drive')
        Object.assign(p, {
          x,
          z,
          y: check.ground(x, z) + 1.52 + height,
          yaw: yaw + turn,
          heading: yaw,
          pitch,
          paint,
          driveCam: cam,
          model: id,
          rig: null,
          lastLook: p.now,
          v: 0,
          vx: 0,
          vz: 0,
        })
        const gl = r.getContext(),
          canvas = r.domElement,
          images = {}
        const shot = () => canvas.toDataURL('image/png').split(',')[1]
        function draw() {
          frame(performance.now(), undefined, start)
          const err = gl.getError()
          if (err || gl.isContextLost()) throw Error('WebGL ' + err)
        }
        draw()
        let cuts = 0
        const original = r.renderBufferDirect
        if (pair) {
          r.renderBufferDirect = function (c, s, g, m, ob, group) {
            if (!m.fragmentShader?.includes('vec3 reflectedTraffic('))
              return original.apply(this, arguments)
            const old = U.oppositeGlass.value
            try {
              U.oppositeGlass.value = 0
              m.uniformsNeedUpdate = true
              cuts++
              return original.apply(this, arguments)
            } finally {
              U.oppositeGlass.value = old
              m.uniformsNeedUpdate = true
            }
          }
          try {
            draw()
            images.control = shot()
          } finally {
            r.renderBufferDirect = original
          }
        }
        draw()
        images.print = shot()
        const info = {
          id,
          cam,
          hour,
          turn,
          paint,
          pitch,
          weather,
          scale,
          cuts,
          street: U.streetOrigin.value.toArray(),
          enabled: U.oppositeGlass.value,
          traffic: U.autoCount.value,
          width: canvas.width,
          height: canvas.height,
          clock: p.now,
          eye: U.eye.value.toArray(),
          calls: r.info.render.calls,
        }
        return { images, info }
      },
      {
        at,
        start: o.start ?? 15.18,
        id,
        cam,
        height: chassis[id][5],
        hour,
        turn,
        paint,
        pitch,
        weather,
        scale: o.scale ?? 0.56,
        pair: o.pair !== false,
      },
    )
    assert.equal(info.enabled, 1)
    if (o.pair !== false) assert(info.cuts > 0)
    console.log(id, cam, info.cuts, info.street[3], info.traffic)
    for (const k in images)
      writeFileSync(folder + k + shots.length + '.png', Buffer.from(images[k], 'base64'))
    shots.push(info)
  }
  writeFileSync(folder + 'record.json', JSON.stringify(shots))
  return { summary: { out: dir, count: shots.length }, shots }
}
