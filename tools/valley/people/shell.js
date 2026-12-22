import { Vector3 } from 'three'
// Narrow phase for surface quality tests. Both triangle planes, edge
// pairs and in-plane separators for coplanar faces. Inputs in metres.
const tmp = new Vector3()
const cross = (a, b) => tmp.crossVectors(a, b)
function apart(n, p, q) {
  const u = n.dot(p.a),
    v = n.dot(p.b),
    w = n.dot(p.c),
    x = n.dot(q.a),
    y = n.dot(q.b),
    z = n.dot(q.c)
  return Math.max(u, v, w) < Math.min(x, y, z) || Math.max(x, y, z) < Math.min(u, v, w)
}
function overlap(p, q) {
  if (apart(p.n, p, q) || apart(q.n, p, q)) return false
  for (let e of p.edges) {
    if (apart(cross(e, p.n), p, q)) return false
    for (let f of q.edges) if (apart(cross(e, f), p, q)) return false
  }
  for (let f of q.edges) if (apart(cross(f, q.n), p, q)) return false
  return true
}
function triangle(v, i, j, k) {
  const a = new Vector3().fromArray(v, i * 3),
    b = new Vector3().fromArray(v, j * 3),
    c = new Vector3().fromArray(v, k * 3)
  const edges = [b.clone().sub(a), c.clone().sub(b), a.clone().sub(c)]
  return {
    a,
    b,
    c,
    i,
    j,
    k,
    edges,
    n: cross(edges[0], edges[1]).clone(),
    lx: Math.min(a.x, b.x, c.x),
    ly: Math.min(a.y, b.y, c.y),
    lz: Math.min(a.z, b.z, c.z),
    ux: Math.max(a.x, b.x, c.x),
    uy: Math.max(a.y, b.y, c.y),
    uz: Math.max(a.z, b.z, c.z),
  }
}
export function contacts(g, v, pick, first = 0, self = false) {
  const t = g.index.array,
    p = [],
    q = []
  for (let a = first; a < t.length; a += 3) {
    const i = t[a],
      j = t[a + 1],
      k = t[a + 2]
    const s = pick(i, j, k)
    if (s) (s > 0 ? p : q).push(triangle(v, i, j, k))
  }
  if (self)
    for (let i = 0; i < p.length; i++) {
      p[i].index = i
      q.push(p[i])
    }
  if (!p.length || !q.length) throw Error('missing collision pair')
  let pairs = 0,
    collisions = 0,
    example
  function check(a, b) {
    // A single skin can fold onto itself. Count each pair once,
    // and skip neighbours that necessarily meet along the seam.
    if (
      self &&
      (a.index >= b.index ||
        a.i === b.i ||
        a.i === b.j ||
        a.i === b.k ||
        a.j === b.i ||
        a.j === b.j ||
        a.j === b.k ||
        a.k === b.i ||
        a.k === b.j ||
        a.k === b.k)
    )
      return
    if (b.lx > a.ux || a.lx > b.ux || a.ly > b.uy || a.uy < b.ly || a.lz > b.uz || a.uz < b.lz) return
    ++pairs
    if (!overlap(a, b)) return
    ++collisions
    example ??= [a.i, a.j, a.k, b.i, b.j, b.k]
  }
  if (q.length < 2000) {
    q.sort((a, b) => a.lx - b.lx)
    for (let a of p)
      for (let b of q) {
        if (b.lx > a.ux) break
        check(a, b)
      }
  } else {
    // Clothes span the shoulders and the upper back. Cull distant
    // triangle pairs by the cells touched by each swept bounding box.
    const buckets = new Map()
    function cells(a, put) {
      const loX = Math.floor(a.lx * 51),
        hiX = Math.floor(a.ux * 51)
      const loY = Math.floor(a.ly * 51),
        hiY = Math.floor(a.uy * 51)
      const loZ = Math.floor(a.lz * 51),
        hiZ = Math.floor(a.uz * 51)
      for (let x = loX; x <= hiX; x++)
        for (let y = loY; y <= hiY; y++)
          for (let z = loZ; z <= hiZ; z++) {
            const key = (x * 1024 + y) * 1024 + z
            const bag = buckets.get(key)
            if (put) {
              if (!bag) buckets.set(key, [a])
              else bag.push(a)
            } else if (bag)
              for (let b of bag) {
                if (b.seen === a) continue
                b.seen = a
                check(a, b)
              }
          }
    }
    for (let b of q) cells(b, true)
    for (let a of p) cells(a, false)
  }
  return { pairs, collisions, example }
}
