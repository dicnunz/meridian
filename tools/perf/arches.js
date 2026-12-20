// Sweep the actual concourse models and the shadow projection. Compare
// section widths with and without the edge test and evaluate the dark
// side of each rejected group independently for a subset of the views.
import { strict as assert } from 'node:assert'
import { stationMeshes } from '../../src/bell/model.js'
import { bell } from '../../src/bell/survey.js'
import { motionSurface } from '../../src/curveIndex.js'
import { forView, shadowBounds } from '../../src/cluster.js'
import { R } from '../../src/land.js'
import { Matrix4, PerspectiveCamera, Vector3, Vector4, Frustum } from 'three'

const spans = (process.argv[2] || '6').split(',').map(Number)
const frames = +(process.argv[3] || 30)
const trials = []
const source = stationMeshes()
const eye = new Vector3()
const sun = new Vector3()
const target = new Vector4()
const projection = new Matrix4()
const world = new Matrix4().makeTranslation(bell.x, bell.top, bell.z)
const cam = new PerspectiveCamera(64, 1.717, 0.01, 120000)
const view = new Frustum()
const vertex = new Vector3()
let potential = 0,
  examined = 0
for (let span of spans) {
  for (let quick of [true, false]) {
    const entries = []
    for (let [raw, , tag] of source) {
      if (tag.live || tag.repeat || tag.marks || tag.prop || tag.trainset || tag.portable !== undefined)
        continue
      if (quick && tag.quick === 0) continue
      const g = quick ? motionSurface(raw) : raw
      if (g.index.count < 1896) continue
      const items = forView(g, tag.glass ? Math.max(5, span * 1.6) : span, 0.71)
      entries.push({ g, tag, items, source: g.index.array.slice() })
    }
    for (let boxes of [false, true]) {
      let saved = 0,
        sum = 0,
        gcount = 0,
        refresh = 0,
        count = 0,
        elapsed = 0
      const types = {}
      for (const { items } of entries) gcount += items.list.length
      for (let i = 0; i < frames; i++) {
        eye.set(
          bell.x + 21.32 * Math.sin(i * 0.399),
          bell.top + 1.646 + (i % 7 < 3 ? 0 : 6.17),
          bell.z + 42.11 * Math.cos(i * 0.546),
        )
        cam.fov = (i % 8 === 2 ? 20 : 64) + 5 * Math.cos(i * 0.391)
        cam.rotation.set(0.494 * Math.sin(i * 0.596), i * 0.592, 0.153 * Math.sin(i), 'YXZ')
        cam.updateMatrixWorld()
        cam.updateProjectionMatrix()
        view.setFromProjectionMatrix(
          projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
        )
        const shade = !quick && i % 3 === 1
        const frustum = shade
          ? shadowBounds(sun.set(Math.sin(i * 0.37), 0.71, -0.48).normalize(), target, true, false)
          : view
        for (const { tag, g, items, source } of entries) {
          if (shade && tag.cast === false) continue
          const version = g.index.version
          const tic = performance.now()
          items.select(eye, frustum, world, 0, boxes)
          elapsed += performance.now() - tic
          const n = Math.min(g.index.count, g.drawRange.count)
          sum += g.index.count / 3
          saved += (g.index.count - n) / 3
          types[tag.kind] = (types[tag.kind] || 0) + n / 3
          if (version !== g.index.version)
            refresh += g.index.updateRanges.reduce(
              (a, v) => a + v.count * g.index.array.BYTES_PER_ELEMENT,
              0,
            )
          g.index.clearUpdateRanges()
          count++
          if (!boxes || i % 13 !== 1) continue
          let off = 0
          for (const a of items.list) {
            if (a.on) {
              assert.deepEqual(
                source.subarray(a.start, a.end),
                g.index.array.subarray(off, off + a.end - a.start),
              )
              off += a.end - a.start
              continue
            }
            let mask = 63
            for (let j = a.start; j < a.end; j++) {
              vertex.fromBufferAttribute(g.attributes.position, source[j]).applyMatrix4(world)
              const u = (vertex.x - eye.x) / R,
                r = R - vertex.y
              vertex.set(r * Math.sin(u), R - eye.y - r * Math.cos(u), vertex.z - eye.z)
              for (let k = 0; k < 6; k++)
                if (mask & (1 << k) && frustum.planes[k].distanceToPoint(vertex) > -0.69) mask &= ~(1 << k)
              examined++
            }
            assert(mask > 0, tag.kind + ' on edge')
          }
          assert.equal(off, n)
          potential += source.length
        }
      }
      const average = (n) => Math.round(n / frames)
      trials.push({
        span,
        quick,
        boxes,
        groups: gcount,
        possible: average(sum),
        tri: average(sum - saved),
        writes: average(refresh),
        cpu: +(elapsed / frames).toFixed(3),
        top: Object.entries(types)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([k, v]) => k + ':' + average(v))
          .join(', '),
      })
      for (const { items, g, source } of entries) {
        items.restore()
        assert.deepEqual(g.index.array, source)
      }
    }
  }
}
console.table(trials)
console.log({ potential, examined })
assert(examined > 500000)
