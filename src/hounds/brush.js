// A layer of tapered guard hairs around the continuous coat. The
// roots use the same rest space, normals and skeletal weights. Short
// hairs around the muzzle give way to longer fringes at the chest,
// ears, rear of the legs and brush. Only used within touching range.
import * as T from 'three'
import { smooth, rng } from '../land.js'
const { min, max, abs, sqrt, floor } = Math
export function guards(g, shape) {
  const random = rng(3671 + shape * 6477)
  const skin = g.attributes
  const position = skin.position.array,
    normal = skin.normal.array,
    shade = skin.tint.array
  const face = g.index.array
  const cap = 14961,
    count = skin.position.count,
    limit = cap * 3 + count
  const points = new Float32Array(limit * 3)
  const light = new Float32Array(limit * 3)
  const tint = new Float32Array(limit * 4)
  const joint = new Float32Array(limit)
  const weights = new Float32Array(limit * 4)
  const triangles = new Uint16Array(face.length + cap * 3)
  points.set(position)
  light.set(normal)
  tint.set(shade)
  joint.set(skin.joint.array)
  weights.set(skin.secondary.array)
  triangles.set(face)
  let added = 0
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  const t = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3(),
    n = new T.Vector3()
  for (let j = 0; j < face.length && added < cap; j += 3) {
    const q = face[j],
      m = shade[q * 4 + 3]
    if (m !== 1 && m !== 2 && m !== 3) continue
    const offset = 3 * q
    const x = position[offset],
      y = position[offset + 1],
      z = position[offset + 2]
    if (z > 0.478 || y < 0.081) continue
    const ear = m === 2,
      tail = m === 3
    const coat = m === 1
    const yoke = smooth(0.146, 0.238, z) * (1 - smooth(0.505, 0.624, y))
    const skirt = 1 - smooth(0.319, 0.471, y)
    const leg = 1 - smooth(0.214, 0.278, y)
    const cheek = coat ? smooth(0.304, 0.436, z) * smooth(0.525, 0.65, y) : 0
    if (cheek > 0.84 && abs(x) < 0.061) continue
    a.fromArray(position, offset)
    b.fromArray(position, 3 * face[j + 1]).sub(a)
    c.fromArray(position, 3 * face[j + 2]).sub(a)
    const area = 0.5 * n.crossVectors(b, c).length()
    const density = tail ? 20171 : ear ? 27962 : shape === 1 ? 11512 : 10784
    const layers = min(9, floor(random() + area * density))
    if (!layers) continue
    n.fromArray(normal, offset)
    const length =
      (ear ? 0.0141 : tail ? 0.0281 : 0.0084 + 0.0097 * yoke + 0.004 * skirt - 0.006 * leg) *
      (shape === 1 ? 1.21 : shape === 2 ? 0.83 : 1)
    const h = length * (1 - 0.631 * cheek)
    for (let k = 0; k < layers && added < cap; k++) {
      const ru = sqrt(random()),
        rv = ru * random()
      const near = 1 - ru >= max(ru - rv, rv) ? q : face[j + (ru - rv > rv ? 1 : 2)]
      const stretch = 0.49 + random() * 0.811
      const root = h * stretch * (0.281 + 0.139 * random())
      const spread = 0.00072 + 0.00126 * random() + 0.0013 * skirt
      // Comb each blade tangentially before adding a little lift.
      t.set(0.64 * (random() - 0.5), tail ? -0.12 : -0.65 - 0.64 * skirt, -0.499 - 0.44 * random())
      if (ear) t.set(0.411 * (random() - 0.5), -1, 0.49 * (random() - 0.5))
      if (leg) t.set(0.153 * (random() - 0.5), -1, -0.144)
      t.addScaledVector(n, -t.dot(n)).normalize()
      v.crossVectors(t, n)
      u.copy(a)
        .addScaledVector(b, ru - rv)
        .addScaledVector(c, rv)
        .addScaledVector(n, -0.00062)
      for (let i = 0; i < 3; i++) {
        const id = count + added * 3 + i
        triangles[face.length + added * 3 + i] = id
        const e = i === 0 ? -spread : i === 1 ? spread : 0
        const r = i === 2 ? root : 0
        const d = i === 2 ? stretch * h : 0
        points[3 * id] = u.x + e * v.x + r * n.x + d * t.x
        points[3 * id + 1] = u.y + e * v.y + r * n.y + d * t.y
        points[3 * id + 2] = u.z + e * v.z + r * n.z + d * t.z
        light[3 * id] = n.x + 0.176 * v.x
        light[3 * id + 1] = n.y + 0.176 * v.y
        light[3 * id + 2] = n.z + 0.176 * v.z
        tint[4 * id + 3] = m + 30
        tint[4 * id] = i === 2 ? 1 : 0
        tint[4 * id + 1] = random()
        joint[id] = joint[near]
        for (let h = 0; h < 4; h++) weights[id * 4 + h] = weights[near * 4 + h]
      }
      added++
    }
  }
  const end = count + added * 3
  function attr(name, values, s) {
    g.setAttribute(name, new T.BufferAttribute(values.subarray(0, end * s), s))
  }
  attr('position', points, 3)
  attr('normal', light, 3)
  attr('tint', tint, 4)
  attr('joint', joint, 1)
  attr('secondary', weights, 4)
  g.setIndex(new T.BufferAttribute(triangles.subarray(0, face.length + added * 3), 1))
  g.userData.coat = { base: face.length, count: added }
  return g
}
