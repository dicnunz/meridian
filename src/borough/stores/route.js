import { dist } from '../axis.js'
const { abs, ceil, floor } = Math
// A short visibility walk from a footway to the bottom step. Search
// through courtyards only when the straight approach is obstructed.
export function traceApproach(e, solid, base, walker) {
  const a = e.stair
  return traceFrom(a.at(0, a.length + 0.439), solid, base, walker)
}
export function traceFrom(start, solid, base, walker) {
  let tests = 0
  function free(x, z, y) {
    tests++
    return !solid.hit(x, y + 1.72, z, 0.318)
  }
  function clear(a, b) {
    let last = base(...a)
    const n = ceil(dist(a, b) / 0.058)
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        x = (1 - t) * a[0] + t * b[0],
        z = (1 - t) * a[1] + t * b[1]
      const y = base(x, z)
      if (abs(y - last) > 0.248 || !free(x, z, y)) return false
      last = y
    }
    return true
  }
  let foot = walker.nearest(start)
  if (foot && clear(start, foot.p)) return { foot, points: [start, foot.p], tests }
  const size = 673,
    centre = 336,
    step = 0.416
  const n = size * size,
    index = centre * size + centre
  const parent = new Int32Array(n)
  const queue = new Int32Array(n)
  const axis = [-size, 1, size, -1]
  const x = (i) => start[0] + step * ((i % size) - centre)
  const z = (i) => start[1] + step * (floor(i / size) - centre)
  const pt = (i) => [x(i), z(i)]
  queue[0] = index
  parent[index] = -1
  let at = 0,
    total = 1
  while (at < total) {
    const k = queue[at++]
    const p = pt(k)
    const h = base(...p)
    if ((k % size) % 6 === 0 && floor(k / size) % 6 === 0) {
      foot = walker.nearest(p)
      if (foot && foot.d < 7.832 && clear(p, foot.p)) {
        const path = []
        let j = k
        while (j !== -1) {
          path.push(pt(j))
          j = parent[j]
        }
        path.reverse()
        path.push(foot.p)
        let i = 0
        const points = [start]
        while (i < path.length - 1) {
          let j = path.length - 1
          while (j > i && !clear(path[i], path[j])) j--
          if (j === i) break
          points.push(path[j])
          i = j
        }
        if (i === path.length - 1) return { points, foot, tests, alley: true }
      }
    }
    for (let offset of axis) {
      const j = k + offset
      if (parent[j] || j < size || j >= n - size || j % size === 0 || j % size === size - 1) continue
      let X = x(j),
        Z = z(j),
        t = base(X, Z)
      if (!free(X, Z, t)) {
        parent[j] = -2
        continue
      }
      if (abs(t - h) > 0.27) continue
      if (!free((X + p[0]) * 0.5, (Z + p[1]) * 0.5, (t + h) * 0.5)) continue
      queue[total++] = j
      parent[j] = k
    }
  }
  return null
}
