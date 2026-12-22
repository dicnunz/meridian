// Exercise switches between still and moving with a fixed eye. Including
// the first frame in the report exposes shader preparation or driver stalls
// that would otherwise go missing from steady-state measurements.
import assert from 'node:assert/strict'
import { views } from './angles.js'
import { matchingView } from '../../lookouts/locations.js'
export async function audit(page, o) {
  const name = o.name || 'intake'
  const v = views.find((x) => x.slug === name) || matchingView(new URLSearchParams('look=' + name))
  assert.ok(v)
  const summary = await page.evaluate(
    async ({ v, order, reps }) => {
      const { settings, stand, p, renderer, frame, U } = check
      const gl = renderer.getContext(),
        out = new Uint8Array(4)
      const result = []
      stand(v)
      if (v.pose) Object.assign(p, v.pose)
      Object.assign(settings, { fov: v.fov || 63, cycle: 0 })
      for (const scale of order) {
        const times = []
        settings.scale = scale
        for (let index = 0; index < reps; index++) {
          await new Promise(requestAnimationFrame)
          const start = performance.now()
          frame(start, undefined, v.time + index * 0.022)
          const submit = performance.now()
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out)
          const finish = performance.now()
          if (gl.isContextLost() || gl.getError()) throw Error('Bad WebGL state')
          times.push([Math.round(submit - start), Math.round(finish - start)])
        }
        result.push([scale, U.fast.value, renderer.info.programs.length, ...times.flat()])
      }
      return result
    },
    { v, order: o.order || [1, 0.47, 0.47, 1, 0.47, 1], reps: o.reps || 3 },
  )
  return { summary }
}
