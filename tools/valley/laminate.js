// Compare the dashboard return while preserving the same curved
// glass, moving road, wiper phase, exposure and time. The control
// samples an empty part of the instrument deck.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

export async function audit(page, o = {}) {
  const dir = o.out || 'laminate'
  assert(/^[a-zA-Z0-9_-]+$/.test(dir))
  const folder = 'qa/works/tmp/' + dir + '/'
  mkdirSync(folder, { recursive: true })
  const shots = []
  const at = o.at || [1.867, -25180.44, -0.394]
  for (const record of o.tests || [
    [0, 13.45],
    [5, 11.75],
    [1, 17.72],
    [7, 15.11],
    [6, 19.12],
    [2, 15.22],
    [3, 8.16],
    [4, 16.42],
  ]) {
    const [id, hour, weather = 0, turn = 0, pitch = -0.128] = record
    const { images, info } = await page.evaluate(
      ({ at, id, hour, scale, weather, turn, pitch, paired, start }) => {
        const { landAt, mode, settings, frame, renderer: r, U, keys, p, scene } = check
        keys.clear()
        Object.assign(settings, { scale, cycle: 0, lamp: false, hour, weather, fov: 65, front: false })
        const [x, z, yaw] = at
        landAt(x, z, yaw)
        Object.assign(p, { driveCam: 0, model: id })
        mode('drive')
        Object.assign(p, {
          x,
          z,
          yaw: yaw + turn,
          heading: yaw,
          pitch,
          paint: 7,
          y: check.ground(x, z) + 1.534,
        })
        const film = scene.children.find((m) => m.userData.piece === 'film')
        const gl = r.getContext()
        const canvas = r.domElement
        const shot = () => canvas.toDataURL('image/png').split(',')[1]
        function draw() {
          frame(performance.now(), undefined, start)
          const e = gl.getError()
          if (gl.isContextLost() || e) throw Error('webgl ' + e)
        }
        draw()
        const wind = film.material.uniforms
        const tex = wind.panelLight.value
        if (!tex.isDataTexture || !tex.image.data || !film.visible) throw Error('No panel texture')
        const info = {
          id,
          hour,
          weather,
          mirrored: U.rearGuide.value.z,
          width: canvas.width,
          height: canvas.height,
          map: [tex.image.width, tex.image.height],
          version: tex.version,
          clock: p.now,
          eye: U.eye.value.toArray(),
          sun: U.sun.value.toArray(),
          calls: r.info.render.calls,
        }
        const images = {}
        if (paired) {
          const source = wind.panelSeat.value
          wind.panelSeat.value = source.clone().set(0, 8, 0)
          try {
            draw()
            images.control = shot()
          } finally {
            wind.panelSeat.value = source
          }
        }
        draw()
        images.print = shot()
        return { images, info }
      },
      {
        at,
        id,
        hour,
        scale: o.scale ?? 0.56,
        weather,
        turn,
        pitch,
        paired: o.pair !== false,
        start: o.start ?? 19.148,
      },
    )
    assert.equal(info.mirrored, 0, 'stale mirror after a clock cut')
    assert.deepEqual(info.map, [512, 192])
    console.log(id, info.map, info.width, info.version)
    for (const k in images)
      writeFileSync(folder + k + shots.length + '.png', Buffer.from(images[k], 'base64'))
    shots.push(info)
  }
  writeFileSync(folder + 'record.json', JSON.stringify(shots))
  return { summary: { out: dir, count: shots.length }, shots }
}
