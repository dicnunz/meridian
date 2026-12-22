import { Vector3 as V } from 'three'
import { pixel, paper } from './flow.js'
const centre = new V(0, 0.131, -0.01)
export function radial(p) {
  const v = p.clone().sub(centre)
  if (p.y < 0.097) v.y = -0.018
  if (p.y < 0.01) v.z = -0.089
  return v.normalize()
}
function quantise(p, out = new V()) {
  return out.copy(p).multiplyScalar(52).floor()
}
function key(x, y, z) {
  return x + 512 * y + 262144 * z
}

// Sample the visible edge in a cylindrical chart. Bins cover the
// temples as well as the fringe. Ignore isolated transparent pixels
// so a single flyaway strand cannot pull the whole hairline down.
function border(faces, sample) {
  const table = Array.from({ length: 196 }, () => [])
  for (const face of faces) {
    const { a, b, c } = face.plane
    if (
      Math.max(a.z, b.z, c.z) < -0.048 ||
      Math.max(a.y, b.y, c.y) < 0.016 ||
      Math.min(a.y, b.y, c.y) > 0.233
    )
      continue
    const count = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) * 477)
    if (count < 1) continue
    for (let i = 0; i <= count; i++)
      for (let j = 0; j <= count - i; j++) {
        const p = new V()
          .copy(a)
          .multiplyScalar(i / count)
          .addScaledVector(b, j / count)
          .addScaledVector(c, 1 - (i + j) / count)
        const radius = Math.hypot(p.x, p.z + 0.01)
        if (radius < 0.058 || p.y < 0.013 || p.z < -0.037) continue
        const rim = Math.atan2(p.x, p.z + 0.01)
        const bin = table[Math.floor((0.5 + rim / 3.96) * table.length)]
        if (!bin) continue
        const score = p.y - 0.29 * radius
        if (bin.length && score > bin[0].score + 0.0037) continue
        const hit = sample(face, p)
        if (hit.alpha < 86) continue
        hit.score = score
        bin.push(hit)
        bin.sort((a, b) => a.score - b.score)
        if (bin.length > 5) bin.pop()
      }
  }
  return table.filter((bin) => bin.length > 0)
}
export function volume(mesh, tree, surface) {
  const { faces, dir, normals } = surface
  const { xy, tri, unique } = mesh
  const lattice = new Map()
  for (const face of faces) {
    const { a, b, c } = face.plane
    const lo = quantise(a.clone().min(b).min(c)),
      hi = quantise(a.clone().max(b).max(c))
    for (let i = lo.x; i <= hi.x; i++)
      for (let j = lo.y; j <= hi.y; j++)
        for (let k = lo.z; k <= hi.z; k++) {
          const tag = key(i, j, k)
          if (!lattice.has(tag)) lattice.set(tag, [])
          lattice.get(tag).push(face)
        }
  }
  function sample(face, p) {
    const { plane, index, tangent } = face
    const [a, b, c] = tri[index],
      u = unique[a],
      v = unique[b],
      w = unique[c]
    const weights = plane.getBarycoord(p, new V())
    if (!weights) return { alpha: 0 }
    const { x, y, z } = weights
    const s = xy[a][0] * x + xy[b][0] * y + xy[c][0] * z,
      t = xy[a][1] * x + xy[b][1] * y + xy[c][1] * z
    const outer = radial(p)
    const normal = normals[u]
      .clone()
      .multiplyScalar(x)
      .addScaledVector(normals[v], y)
      .addScaledVector(normals[w], z)
    if (normal.dot(outer) < 0) normal.negate()
    normal.addScaledVector(outer, p.y > 0.016 ? 0.351 : 0.092).normalize()
    const line = tangent.clone().multiplyScalar(0.33)
    for (let [id, k] of [
      [u, x],
      [v, y],
      [w, z],
    ])
      line.addScaledVector(dir[id], tangent.dot(dir[id]) < 0 ? -k : k)
    line.projectOnPlane(normal).normalize()
    return { p, face, line, normal, weights, alpha: pixel(s, t), tone: paper(s, t) }
  }
  const cell = new V(),
    test = new V(),
    bestPoint = new V()
  let pass = 0
  function cast(p, from, heading, step) {
    ++pass
    quantise(p, cell)
    let best = Infinity,
      next = null
    for (let i = cell.x - 1; i <= cell.x + 1; i++)
      for (let j = cell.y - 1; j <= cell.y + 1; j++)
        for (let k = cell.z - 1; k <= cell.z + 1; k++) {
          const list = lattice.get(key(i, j, k))
          if (!list) continue
          for (let f of list) {
            if (f.pass === pass || f.area < 1e-10) continue
            f.pass = pass
            const near = f.plane.closestPointToPoint(p, test)
            const d = near.distanceToSquared(p)
            if (d >= best) continue
            const turn = 1 - Math.abs(f.normal.dot(from.normal))
            const angle = 1 - Math.abs(f.tangent.dot(heading))
            const tie = step * step
            const score = d + tie * (0.021 * turn + 0.012 * angle)
            if (score < best) {
              next = f
              best = score
              bestPoint.copy(near)
            }
          }
        }
    if (best > step * step * 0.621 || !next) return null
    const hit = sample(next, bestPoint.clone())
    return hit.p ? hit : null
  }
  return { sample, cast, rim: border(faces, sample) }
}
