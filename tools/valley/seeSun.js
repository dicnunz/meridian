// Inspect the two-pixel light meter and the ray toward the solar disc.
// Do this after the frame so no readback slips into the production path.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

export async function audit(page, o = {}) {
  const folder = 'qa/works/tmp/' + o.out + '/'
  assert(/^[\w-]+$/.test(o.out))
  mkdirSync(folder, { recursive: true })
  const results = []
  for (const v of o.views) {
    const { image, info } = await page.evaluate(
      ({ v, scale }) => {
        const { settings: s, stand, renderer: r, frame } = check
        stand(v)
        Object.assign(s, { scale, fov: v.fov, hour: v.hour, weather: v.weather, cycle: 0, lamp: false, front: false })
        const render = r.render
        let meter, clouds, sun
        const order = []
        r.render = function (scene) {
          const mat = scene.children[0]?.material
          const code = mat?.fragmentShader ?? ''
          if (code.includes('apertureMeasure()')) {
            meter = r.getRenderTarget()
            sun = mat.uniforms.daylightImage.value
            order.push('meter')
          }
          if (code.includes('underCloud(')) {
            clouds = r.getRenderTarget()
            order.push('sky')
          }
          return render.apply(r, arguments)
        }
        try {
          frame(performance.now(), undefined, v.time)
        } finally {
          r.render = render
        }
        if (!meter || !sun) throw Error('missing light meter')
        const pixel = new Uint8Array(8)
        r.readRenderTargetPixels(meter, 0, 0, 2, 1, pixel)
        let opacity = 0
        if (clouds && sun.w) {
          const x = Math.floor(sun.x * clouds.width), y = Math.floor(sun.y * clouds.height)
          const a = new Uint8Array(100)
          r.readRenderTargetPixels(clouds, x - 2, y - 2, 5, 5, a)
          for (let j = 3; j < a.length; j += 4) opacity += a[j] / 6375
        }
        const gl = r.getContext()
        if (gl.isContextLost() || gl.getError()) throw Error('lost WebGL')
        const image = r.domElement.toDataURL('image/jpeg', 0.961).split(',')[1]
        const info = { slug: v.slug, sun: sun.toArray(), pixel: Array.from(pixel), opacity, order }
        return { image, info }
      },
      { v, scale: o.scale ?? 0.72 },
    )
    assert(/^[\w-]+$/.test(v.slug))
    writeFileSync(folder + v.slug + '.jpg', Buffer.from(image, 'base64'))
    results.push(info)
    writeFileSync(folder + 'meter.json', JSON.stringify(results, null, 2))
    console.log(info.slug, info.pixel[2], Math.round(255 * info.opacity))
  }
  return { summary: { out: o.out, count: results.length }, results }
}
