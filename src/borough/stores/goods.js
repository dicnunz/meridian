import { InstancedBufferGeometry, InstancedBufferAttribute, DynamicDrawUsage } from 'three'

// Pack static copies in camera order only when the set has changed.
// Reuse one geometry per product and one interleaved survey on the CPU.
// The points have already been rotated about the appropriate cabinet.
export function items(g, tag) {
  const source = new InstancedBufferGeometry()
  for (let [k, v] of Object.entries(g.attributes)) source.setAttribute(k, v)
  source.setIndex(g.index)
  const count = tag.props.length / 8
  const at = new InstancedBufferAttribute(new Float32Array(count * 4), 4)
  const fit = new InstancedBufferAttribute(new Float32Array(count * 4), 4)
  at.setUsage(DynamicDrawUsage)
  fit.setUsage(DynamicDrawUsage)
  source.setAttribute('sitProduct', at)
  source.setAttribute('scaleProduct', fit)
  source.instanceCount = 0
  return source
}

export function shelfVisibility(o, r, tag) {
  let ref = tag.props
  const [w, h, d] = tag.size
  const g = o.geometry
  const at = g.getAttribute('sitProduct'),
    fit = g.getAttribute('scaleProduct')
  const points = new Float32Array(ref.length / 2)
  const shown = new Int32Array(ref.length / 8)
  shown.fill(-1)
  const { c, s } = r.e
  for (let i = 0, j = 0; i < ref.length; i += 8, j += 4) {
    const x = ref[i],
      y = ref[i + 1],
      z = ref[i + 2]
    points[j] = x * c + z * s
    points[j + 1] = y + ref[i + 5] * 0.5
    points[j + 2] = z * c - x * s
    points[j + 3] = 0.53 * Math.hypot(ref[i + 4], ref[i + 5], ref[i + 6]) + 0.032
  }
  o.userData.bays = (eye, fast, planes, sphere) => {
    if (!o.visible) return
    const a = o.position.x - eye.x,
      b = o.position.y - eye.y,
      c = o.position.z - eye.z
    let n = 0,
      changed = false
    for (let i = 0, j = 0; i < ref.length; i += 8, j += 4) {
      const x = a + points[j],
        y = b + points[j + 1],
        z = c + points[j + 2]
      sphere.center.set(x * 0.997, y + (x * x) / 30000, z)
      sphere.radius = points[j + 3]
      if (!planes.intersectsSphere(sphere)) continue
      if (shown[n] !== i) {
        const offset = n * 4
        shown[n] = i
        at.setXYZW(n, ref[i], ref[i + 1], ref[i + 2], ref[i + 3])
        fit.setXYZW(n, ref[i + 4] / w, ref[i + 5] / h, ref[i + 6] / d, ref[i + 7])
        changed = true
      }
      n++
    }
    if (changed) {
      at.needsUpdate = fit.needsUpdate = true
    }
    g.instanceCount = n
    o.layers.mask = n > 0 ? 1 : 0
  }
}
