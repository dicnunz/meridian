import { bell } from '../bell/survey.js'
const { min, max, floor } = Math
// The survey is about 2.3 by 1.7 km. A query cell only contains the
// triangles that can bear weight, never the backs of kerbs or a roof.
const nx = 156,
  nz = 112,
  ox = 90,
  oz = 56
const bin = (x) => floor(x / 16)
const key = (x, z) => bin(x) + ox + (bin(z) + oz) * nx
export function pavingGrid(g) {
  const a = g.attributes.position.array,
    f = g.index.array
  const start = new Uint32Array(nx * nz + 1)
  let count = 0
  function visit(write) {
    for (let i = 0; i < f.length; i += 3) {
      const a0 = 3 * f[i],
        b = 3 * f[i + 1],
        c = 3 * f[i + 2]
      const x = a[a0],
        z = a[a0 + 2],
        u = a[b],
        v = a[b + 2],
        w = a[c],
        t = a[c + 2]
      if (Math.abs((u - x) * (t - z) - (v - z) * (w - x)) < 1e-6) continue
      const left = ox + bin(min(x, u, w)),
        right = ox + bin(max(x, u, w))
      const top = oz + bin(min(z, v, t)),
        bottom = oz + bin(max(z, v, t))
      if (left < 0 || top < 0 || right >= nx || bottom >= nz) throw Error('Paving off the chart')
      for (let j = top; j <= bottom; j++) {
        const end = right + nx * j
        for (let k = left + nx * j; k <= end; k++) {
          if (write) write[start[k]++] = i
          else start[k]++
        }
      }
    }
  }
  visit(null)
  for (let k = 0; k < start.length; k++) {
    let n = start[k]
    start[k] = count
    count += n
  }
  const indices = new Uint32Array(count)
  visit(indices)
  start.copyWithin(1, 0)
  start[0] = 0
  return { start, indices }
}
export function tiles(g, grid, immutable) {
  const a = g.attributes.position.array,
    f = immutable || g.index.array
  const { start, indices } = grid
  function sample(x, z, h = -1e5) {
    if (x < -1440 || x >= 1056 || z < -896 || z >= 896) return h
    const k = key(x, z)
    const end = start[k + 1]
    for (let j = start[k]; j < end; j++) {
      const i = indices[j],
        r = 3 * f[i],
        s = 3 * f[i + 1],
        t = 3 * f[i + 2]
      const ax = a[r],
        az = a[r + 2]
      const bx = a[s] - ax,
        bz = a[s + 2] - az,
        cx = a[t] - ax,
        cz = a[t + 2] - az
      const dx = x - ax,
        dz = z - az
      const den = bx * cz - bz * cx
      const b = (dx * cz - dz * cx) / den
      if (b < -0.000001 || b > 1.000001) continue
      const c = (dz * bx - dx * bz) / den
      if (c < -0.000001 || b + c > 1.000001) continue
      const y = a[r + 1] + (a[s + 1] - a[r + 1]) * b + (a[t + 1] - a[r + 1]) * c
      if (y > h) h = y
    }
    return h
  }
  return sample
}
let world = []
export function registerGround(sample) {
  world.push(sample)
}
export function districts(x, z, h) {
  const u = x - bell.x,
    v = z - bell.z
  if (v <= -876 || v > 876 || u <= -1430 || u > 1000) return h
  for (let i = 0; i < world.length; i++) h = world[i](u, v, h)
  return h
}
