// Exercise the real streamed shader from the footway. Sample the very
// same frozen shutter with motor, building and sky returns separately.
// Keep all travel, sky and wardrobe state stable between exposures.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const hours = [
  ['music', 13330.13, -32720.474, -2.9036, -0.034, null, 16.61, 0],
  ['market', 13398.56, -32777.539, -2.651, -0.034, null, 16.61, 0],
  ['stores', 13080.732, -32550.445, -2.7357, -0.034, null, 16.61, 0],
  ['post', 13284.163, -33126.563, 0.3301, -0.034, null, 16.61, 0],
  ['tower', 12890.588, -33071.43, -0.712, 0.147, 109.707, 15.2, 0],
]
export async function audit(page, options = {}) {
  const views = options.views || hours,
    stats = []
  const path = options.out || 'returns'
  assert(/^[a-zA-Z0-9_-]+$/.test(path))
  const dir = 'qa/works/tmp/' + path
  mkdirSync(dir, { recursive: true })
  for (const [slug, x, z, yaw, pitch, y, hour, weather, time] of views) {
    assert(/^[a-zA-Z0-9_-]+$/.test(slug))
    const { pics, ...info } = await page.evaluate(
      ({ v, scale, all }) => {
        const { settings, stand, p, frame, U, renderer: r } = check
        const cv = r.domElement,
          gl = r.getContext()
        stand(v)
        Object.assign(settings, { scale, cycle: 0, fov: v.fov || 53, lamp: false })
        if (v.y) p.y = v.y
        const toggle = (a, b) => {
          U.oppositeGlass.value = a
          U.coachGlass.value = b
        }
        const pics = {},
          timing = []
        function paint(a, b, key) {
          toggle(a, b)
          const start = performance.now()
          frame(start, undefined, v.time)
          const count = gl.drawingBufferWidth * gl.drawingBufferHeight
          const pixels = new Uint8Array(count * 4)
          gl.readPixels(
            0,
            0,
            gl.drawingBufferWidth,
            gl.drawingBufferHeight,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            pixels,
          )
          timing.push(+(performance.now() - start).toFixed(2))
          if (key) pics[key] = cv.toDataURL('image/jpeg', 0.975).slice(23)
          return pixels
        }
        function difference(a, b, save) {
          let peak = 0,
            touched = 0,
            sum = 0,
            strong = 0
          const k = document.createElement('canvas')
          k.width = gl.drawingBufferWidth
          k.height = gl.drawingBufferHeight
          const ctx = k.getContext('2d')
          const image = ctx.createImageData(k.width, k.height)
          for (let y = 0; y < k.height; y++)
            for (let x = 0; x < k.width; x++) {
              const j = (x + y * k.width) * 4
              const next = (x + (k.height - 1 - y) * k.width) * 4
              let high = 0
              for (let c = 0; c < 3; c++) {
                const gap = Math.abs(a[j + c] - b[j + c])
                high = Math.max(high, gap)
                image.data[next + c] = gap * 4
              }
              image.data[next + 3] = 255
              peak = Math.max(peak, high)
              sum += high
              if (high > 3) touched++
              if (high > 18) strong++
            }
          if (save) {
            ctx.putImageData(image, 0, 0)
            pics[save] = k.toDataURL('image/jpeg', 0.977).slice(23)
          }
          return { peak, sum, touched, strong }
        }
        const args = [U.oppositeGlass.value, U.coachGlass.value]
        try {
          const empty = all ? paint(0, 0, 'empty') : null
          const brick = paint(1, 0, 'walls')
          const full = paint(1, 1, 'light')
          const zero = all ? paint(1, 1) : null
          const motors = difference(full, brick, 'motors')
          const housing = empty ? difference(brick, empty, 'housing') : null
          const repeat = zero ? difference(full, zero) : null
          const slots = []
          for (let j = 0; j < U.autoCount.value; j++)
            slots.push({ at: U.autoPose.value[j].toArray(), body: U.roadReflect.value[j].toArray() })
          return {
            pics,
            slug: v.slug,
            motors,
            housing,
            repeat,
            timing,
            slots,
            origin: U.streetOrigin.value.toArray(),
            size: [cv.width, cv.height],
            at: [p.x, p.y, p.z],
            error: gl.getError(),
            lost: gl.isContextLost(),
            invalid: r.info.programs.filter((x) => x.diagnostics && !x.diagnostics.runnable).length,
          }
        } finally {
          toggle(...args)
        }
      },
      {
        v: { slug, at: [x, z], yaw, pitch, y, hour, weather, time: time ?? 8.22, fov: options.fov },
        scale: options.scale || 0.83,
        all: options.all ?? true,
      },
    )
    for (const [key, body] of Object.entries(pics))
      writeFileSync(dir + '/' + slug + '-' + key + '.jpg', Buffer.from(body, 'base64'))
    assert(!info.error && !info.invalid && !info.lost)
    assert(info.origin[3])
    assert(info.slots.every((c) => c.body.every(Number.isFinite) && c.body[0] > 0))
    stats.push(info)
    console.log(
      slug,
      info.slots.length,
      info.motors.touched,
      info.housing?.touched,
      info.repeat?.touched,
      info.timing,
    )
  }
  const sum = (k) => stats.reduce((a, b) => a + (b[k]?.touched || 0), 0)
  const summary = {
    cases: stats.length,
    moving: sum('motors'),
    buildings: sum('housing'),
    repeat: sum('repeat'),
    vehicles: stats.reduce((a, b) => a + b.slots.length, 0),
  }
  if (!options.views) {
    assert(summary.vehicles && summary.moving > 500)
    if (options.all !== false) assert(summary.buildings > 500)
  }
  return { summary, stats }
}
