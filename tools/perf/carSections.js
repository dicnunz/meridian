import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3, Vector4, Matrix4, PerspectiveCamera, Frustum } from 'three'
import { forView, shadowBounds } from '../../src/cluster.js'
import { motionSurface } from '../../src/curveIndex.js'
import { bell } from '../../src/bell/survey.js'
import { setHeightMap, R } from '../../src/land.js'
import { tramRig } from '../../src/borough/lakeside/carriage.js'
import { serviceEvent } from '../../src/borough/lakeside/intervals.js'
import { cable } from '../../src/borough/lakeside/contact.js'
import { fleetMeshes } from '../../src/borough/lakeside/model.js'

setHeightMap(readFileSync(process.argv[2]))
const overhead = cable(),
  rig = tramRig()
const eye = new Vector3(),
  camera = new PerspectiveCamera(),
  view = new Frustum(),
  projection = new Matrix4()
const frames = rig.frames.map(() => new Matrix4())
const global = new Matrix4().makeTranslation(bell.x, 0, bell.z)
const zero = new Vector4(),
  sun = new Vector3(0.214, 0.836, -0.54).normalize()
const location = new Vector3()
let saved = 0,
  tested = 0,
  rejected = 0,
  possible = 0
for (const [fine] of fleetMeshes()) {
  for (const g of new Set([fine, motionSurface(fine)])) {
    if (g.index.count < 15552) continue
    const source = g.index.array.slice()
    const { wheelhouse, position } = g.attributes
    const groups = forView(g, 0.714, 0.047, null, wheelhouse.array)
    for (let item of groups.list) {
      for (let i = item.start; i < item.end; i++) assert.equal(wheelhouse.array[source[i]], item.joint)
    }
    for (let i = 0; i < 18; i++) {
      const d = i % 3 === 0 ? 0.914 : 1 + (i % 6) * 2.417
      const pose = rig.update(serviceEvent(i * 47.46, 2), overhead, i % 2, 0.477)
      for (let k = 0; k < frames.length; k++) frames[k].multiplyMatrices(global, rig.frames[k])
      eye.set(
        pose.p[0] + bell.x + Math.sin(i * 1.338) * d,
        pose.y + 2.42,
        pose.p[1] + bell.z + Math.cos(i * 1.338) * d,
      )
      camera.fov = 29 + ((13 * i) % 61)
      camera.aspect = i % 3 ? 1.63 : 0.73
      camera.near = 0.03
      camera.far = 150000
      camera.rotation.set(Math.cos(i) * 0.514, i * 1.338 + (i % 3 === 0 ? 0.435 : 0), 0, 'YXZ')
      camera.updateMatrixWorld()
      camera.updateProjectionMatrix()
      view.setFromProjectionMatrix(
        projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      const bounds = i % 4 === 0 ? shadowBounds(sun, zero, true, false) : view
      groups.select(eye, bounds, frames)
      let kept = 0
      for (const item of groups.list) {
        if (item.on) {
          for (let j = item.start; j < item.end; j++) {
            if (source[j] !== g.index.array[kept++]) throw Error('Changed triangle order')
          }
          continue
        }
        // Brute force on the actual articulated vertices. Every rejected
        // batch has at least one plane excluding *all* its vertices.
        let outside = 63
        const frame = frames[item.joint]
        for (let j = item.start; j < item.end; j++) {
          location.fromBufferAttribute(position, source[j]).applyMatrix4(frame)
          const angle = (location.x - eye.x) / R,
            r = R - location.y
          location.set(r * Math.sin(angle), R - eye.y - r * Math.cos(angle), location.z - eye.z)
          for (let k = 0; k < 6; k++)
            if (outside & (1 << k)) {
              if (bounds.planes[k].distanceToPoint(location) >= 0) outside &= ~(1 << k)
            }
          tested++
        }
        assert.notEqual(outside, 0)
        rejected++
      }
      possible += source.length
      saved += source.length - kept
      assert.equal(g.drawRange.count === Infinity ? source.length : g.drawRange.count, kept)
    }
    groups.restore()
    assert.deepEqual(source, g.index.array)
  }
}
assert(saved > possible * 0.12)
assert(tested > 1e6 && rejected > 5000)
console.log({ tested, rejected, possible, saved, fraction: saved / possible })
