import * as T from 'three'
import { U, mesh } from './render.js'
import { autoColours } from './vehicles.js'
import { emboss } from './motors/issue.js'
import { roadModel } from './parkway/depot.js'
const { sin, cos } = Math

const cap = 228
export function train(mat, variant, tier, shape = roadModel(variant, tier)) {
  const { body, tyre = 0.37 } = shape
  const g = new T.InstancedBufferGeometry()
  g.setIndex(body.index)
  for (let [key, a] of Object.entries(body.attributes)) g.setAttribute(key, a)
  const list = ['positioning', 'spindle', 'controls', 'tone']
  const attrs = list.map((name) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(4 * cap), 4)
    a.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  })
  const [where, turn, spin, tone] = attrs
  const o = mesh(g, mat, 1)
  o.userData.kind = 'fleet'
  o.userData.bays = (_eye, fast) => {
    o.layers.mask = g.instanceCount ? (tier && !fast ? (U.hasDetail.value ? 7 : 3) : 1) : 0
  }
  let count = 0
  const issue = {}
  function add(point, q, id, travel, brake, steer, signal, serial) {
    if (count >= cap) return
    const c = autoColours[id % 16]
    where.setXYZW(count, point.x, point.y, point.z, 1)
    turn.setXYZW(count, q.x, q.y, q.z, q.w)
    spin.setXYZW(count, cos(travel / tyre), sin(travel / tyre), brake, steer)
    // A 24-bit paint value fits exactly in one float, leaving
    // two slots for the same pair of dies used by the near model.
    emboss(serial, issue)
    tone.setXYZW(count, c, issue.x, issue.y, (id % 64) + 64 * (1 + signal))
    count++
  }
  function finish() {
    g.instanceCount = count
    o.visible = count > 0
    if (count > 0)
      for (let a of attrs) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, 4 * count)
        a.needsUpdate = true
      }
    count = 0
  }
  return { add, finish }
}
