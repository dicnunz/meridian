import { Vector3 as V, Triangle } from 'three'
import { field } from './flow.js'
// The tensor supplies an unoriented direction in texture space. Lift
// it onto the original triangles, then transport across cuts and sewn
// UV seams. A sign change must never cancel two parallel lock vectors.
function add(out, v, w) {
  out.addScaledVector(v, out.dot(v) < 0 ? -w : w)
}
export function trace(mesh, tree) {
  const { pos, n, unique, xy, tri } = mesh
  const { near } = tree
  const p = pos.map((v) => new V(...v))
  const lengths = Array.from({ length: n }, () => new V())
  const normals = lengths.map(() => new V())
  const faces = tri.map(([i, j, k], index) => {
    const plane = new Triangle(p[i], p[j], p[k]),
      normal = plane.getNormal(new V()),
      area = plane.getArea()
    const [u, v] = xy[i],
      [s, t] = xy[j],
      [a, b] = xy[k]
    const [x, y, quality] = field((u + s + a) / 3, (v + t + b) / 3, 11)
    const angle = 0.5 * Math.atan2(y, x)
    const r = Math.cos(angle),
      h = Math.sin(angle)
    const tangent = p[j]
      .clone()
      .sub(p[i])
      .multiplyScalar(r * (b - v) - h * (a - u))
      .addScaledVector(p[k].clone().sub(p[i]), h * (s - u) - r * (t - v))
      .normalize()
    const at = plane.getMidpoint(new V())
    if (normal.dot(at.clone().sub(new V(0, 0.133, -0.011))) < 0) normal.negate()
    const weight = Math.sqrt(area)
    for (let id of [i, j, k]) {
      add(lengths[unique[id]], tangent, weight * (0.12 + quality))
      normals[unique[id]].addScaledVector(normal, weight)
    }
    return { plane, normal, tangent, at, area, index, quality }
  })
  for (let v of normals) v.normalize()
  let dir = lengths.map((v) => v.normalize())
  for (let k = 0; k < 3; k++)
    dir = dir.map((v, i) => {
      if (!near[i].size) return v
      const q = v.clone().multiplyScalar(2.4)
      for (let [j, d] of near[i]) {
        const w = Math.max(0, normals[j].dot(normals[i]))
        add(q, dir[j], (w * w) / (1 + d * 56))
      }
      return q.projectOnPlane(normals[i]).normalize()
    })
  const grain = new Int8Array(3 * n)
  for (let i = 0; i < n; i++) {
    const v = dir[unique[i]]
    grain[i * 3] = Math.round(127 * v.x)
    grain[i * 3 + 1] = Math.round(127 * v.y)
    grain[i * 3 + 2] = Math.round(127 * v.z)
  }
  return { grain, dir, faces, normals, p }
}
