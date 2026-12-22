// A fixed-step input take. Only the opening street position is chosen
// by the harness. Keep the camera and the dynamic objects on the same
// clock through each crossing. Match moving and still shader variants.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
export async function audit(page, opts = {}) {
  const out = opts.out || 'streetcut'
  assert(/^[a-zA-Z0-9_-]+$/.test(out))
  const dir = 'qa/works/tmp/' + out
  mkdirSync(dir, { recursive: true })
  const {
    row = ['pavement', 13330.13, -32720.474, -2.9036, -0.034, null, 16.61, 0],
    stride = 10,
    rate = 90,
    count = 32,
    scale = 0.83,
    start = 8.22,
    keys = ['KeyD'],
    fov = 53,
  } = opts
  const frames = []
  const [slug, x, z, yaw, pitch, y, hour, weather] = row
  await page.evaluate(
    ({ v, scale, fov }) => {
      const c = check
      c.keys.clear()
      c.stand(v)
      if (v.y) c.p.y = v.y
      Object.assign(c.settings, { scale, fov, cycle: 0, lamp: false })
    },
    { v: { slug, at: [x, z], yaw, pitch, y, hour, weather, time: start }, scale, fov },
  )
  for (let j = 0; j < count; j++) {
    const { image, ...f } = await page.evaluate(
      ({ j, keys, start, stride, rate }) => {
        const c = check,
          { p, U, frame, move } = c
        const canvas = c.renderer.domElement,
          gl = c.renderer.getContext()
        const t = start + (stride * j) / rate
        let now = performance.now()
        for (const k of keys) c.keys.add(k)
        try {
          if (j)
            for (let k = 0; k < stride; k++) {
              p.now = t - (stride - k) / rate
              move(1 / rate)
            }
          const scene = performance.now()
          frame(scene, undefined, t)
          const cpu = performance.now() - scene
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
          const cost = performance.now() - scene
          let vehicles = []
          for (let q = 0; q < U.autoCount.value; q++)
            vehicles.push([...U.autoPose.value[q].toArray(), ...U.roadReflect.value[q].toArray()])
          return {
            j,
            t,
            x: p.x,
            y: p.y,
            z: p.z,
            mode: p.mode,
            eye: U.eye.value.toArray(),
            yaw: p.yaw,
            vehicles,
            step: scene - now,
            cpu,
            cost,
            error: gl.getError(),
            lost: gl.isContextLost(),
            image: canvas.toDataURL('image/jpeg', 0.969).slice(23),
          }
        } finally {
          c.keys.clear()
        }
      },
      { j, keys, stride, rate, start },
    )
    assert(!f.error && !f.lost && f.mode === 'walk' && f.eye.every(Number.isFinite))
    writeFileSync(dir + '/' + j + '.jpg', Buffer.from(image, 'base64'))
    frames.push(f)
  }
  const last = frames.at(-1)
  const metres = Math.hypot(last.x - frames[0].x, last.z - frames[0].z)
  const cpu = frames
    .slice(1)
    .map((f) => f.cpu)
    .sort((a, b) => a - b)
  const vehicles = Math.max(...frames.map((f) => f.vehicles.length))
  const summary = { slug, count, metres, cpu: cpu[Math.floor(cpu.length / 2)], vehicles }
  writeFileSync(dir + '/result.json', JSON.stringify({ summary, frames }))
  if (!opts.row) assert(metres > 2)
  return { summary, frames }
}
