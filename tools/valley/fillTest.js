// Look at a submitted frame on the antialiased and post-filter paths
// without replacing the geometry or changing the exposure. Capture a
// lossless record of thin lines at grazing angles and triangle borders.
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

export async function audit(page, { view, out, scale = 1, modes = [4, 0] }) {
  assert(/^[a-zA-Z0-9_-]+$/.test(out))
  const results = []
  const dir = 'qa/works/tmp/' + out
  mkdirSync(dir, { recursive: true })
  for (const samples of modes) {
    const { image, ...data } = await page.evaluate(
      ({ v, samples, scale }) => {
        const { stand, p, settings, renderer: r, U, frame, lens } = check
        stand(v)
        if (v.pose) Object.assign(p, v.pose)
        Object.assign(settings, {
          fov: v.fov,
          hour: v.hour,
          weather: v.weather,
          scale,
          lamp: false,
          cycle: 0,
        })
        const original = r.capabilities.maxSamples
        const gl = r.getContext(),
          cv = r.domElement
        const now = performance.now()
        try {
          r.capabilities.maxSamples = Math.min(original, samples)
          frame(now, undefined, v.time)
          const image = cv.toDataURL().split(',')[1]
          return {
            image,
            width: cv.width,
            height: cv.height,
            samples,
            eye: U.eye.value.toArray(),
            filter: lens.uniforms.filterEdge.value,
            ms: Math.round(performance.now() - now),
            err: gl.getError(),
            lost: gl.isContextLost(),
          }
        } finally {
          r.capabilities.maxSamples = original
        }
      },
      { v: view, samples, scale },
    )
    assert(!data.err && !data.lost)
    writeFileSync(dir + '/level' + samples + '.png', Buffer.from(image, 'base64'))
    results.push(data)
  }
  return { results, summary: results.map((q) => [q.width, q.samples, q.filter, q.ms]) }
}
