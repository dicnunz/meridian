import { InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute } from 'three'
import { mesh, U } from '../render.js'
import { bell } from '../bell/survey.js'
import { R } from '../land.js'
import { Batch } from '../batch.js'
import { glass } from '../windowpane.js'
const { sin, cos, max, abs } = Math
function margin(o, geometry, flags, x, y, z, a) {
  const { full = 204, quick = full * 0.541, cast = true, pad = 0.173, live = false, name = 'part' } = flags
  const data = o.userData
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  const { center, radius } = geometry.boundingSphere
  const r = radius + pad
  data.kind = 'borough-' + name
  if (cast && !live) data.fixedShade = 'local'
  let u, v, w
  data.origin = (x, y, z, a = 0) => {
    u = x + center.x * cos(a) + center.z * sin(a)
    w = z + center.z * cos(a) - center.x * sin(a)
    v = y + center.y
  }
  data.origin(x, y, z, a)
  data.bays = (eye, fast, planes, sphere) => {
    o.layers.mask = 0
    if (!o.visible) return
    const dx = u - (eye.x - bell.x),
      dy = v - eye.y,
      dz = w - (eye.z - bell.z)
    const d = dx * dx + dy * dy + dz * dz
    const far = fast ? quick : full
    if (far > 0 && d < (far + r) ** 2) {
      const t = dx / R,
        s = sin(0.5 * t),
        rad = R - v
      sphere.center.set(rad * sin(t), dy + 2 * rad * s * s, dz)
      sphere.radius = r * 1.021
      if (planes.intersectsSphere(sphere)) o.layers.enable(0)
    }
    if (cast && far > 0 && d < (Math.min(far, fast ? 145 : 235) + r) ** 2) {
      if (fast) {
        if (!live) o.layers.enable(3)
      } else {
        o.layers.enable(1)
        if (U.hasDetail.value && d < (124 + r) ** 2) o.layers.enable(2)
      }
    }
  }
  return o
}
// Single rigid bodies may change placement every frame. Use the
// same per-instance shader as the larger municipal collection, with
// one updatable frame and any number of static surface controls.
export function piece(source, material, at, flags = {}) {
  const part = source.isBufferGeometry ? source : source.build()
  const [x, y, z, a = 0] = at
  const g = new InstancedBufferGeometry()
  for (const [key, value] of Object.entries(part.attributes)) g.setAttribute(key, value)
  if (!g.attributes.roundNormal)
    g.setAttribute(
      'roundNormal',
      new BufferAttribute(new Int8Array(part.attributes.position.count * 3), 3, true),
    )
  g.setIndex(part.index)
  const pose = new InstancedBufferAttribute(new Float32Array([x, y, z, a]), 4)
  g.setAttribute('siting', pose)
  g.setAttribute(
    'stretch',
    new InstancedBufferAttribute(new Float32Array(flags.stretch || [1, 1, 1, 0]), 4),
  )
  g.setAttribute(
    'detail',
    new InstancedBufferAttribute(new Float32Array(flags.detail || [1, 0, 0.39, 1]), 4),
  )
  g.instanceCount = 1
  const o = mesh(g, material, flags.order ?? 0.043)
  o.position.set(bell.x, 0, bell.z)
  margin(o, part, flags, x, y, z, a)
  let cache = [x, y, z, a]
  o.userData.site = (x, y, z, a = 0) => {
    if (x === cache[0] && y === cache[1] && z === cache[2] && a === cache[3]) return
    cache[0] = x
    cache[1] = y
    cache[2] = z
    cache[3] = a
    pose.setXYZW(0, x, y, z, a)
    pose.needsUpdate = true
    o.userData.origin(x, y, z, a)
  }
  return o
}
export function glaze(B, at, flags = {}) {
  const [x, y, z, a = 0] = at
  const o = glass(B)
  margin(o, o.geometry, { full: 42, quick: 28, ...flags, cast: false }, x, y, z, a)
  o.userData.site = (x, y, z, a = 0) => {
    o.position.set(x + bell.x, y, z + bell.z)
    o.rotation.y = a
    o.userData.origin(x, y, z, a)
  }
  o.userData.site(...at)
  return o
}
