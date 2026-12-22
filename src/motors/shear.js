// Divide the indexed casting before it leaves the modelling worker.
// One free bit of the packed tint selects the articulated leaves in
// the regular vehicle program. No extra mesh or draw call per vehicle.
// Face fragments inherit baked sky visibility and the same clear coat.
import { BufferAttribute } from 'three'
const { abs, round, sqrt } = Math
const bit = 32768
const sizes = { position: 3, normal: 3, uv: 2, tint: 4 }
function combine(g, more, faces, extra) {
  const before = g.attributes.position.count
  let n = before + extra.position.length / 3
  for (const { mesh } of more) n += mesh.attributes.position.count
  for (const [k, s] of Object.entries(sizes)) {
    const a = g.attributes[k]
    const values = new a.array.constructor(n * s)
    values.set(a.array)
    values.set(extra[k], before * s)
    let cursor = before * s + extra[k].length
    for (const { mesh, swing } of more) {
      const b = mesh.attributes[k].array
      values.set(b, cursor)
      if (swing && k === 'tint') for (let i = 3; i < b.length; i += 4) values[cursor + i] += bit
      cursor += b.length
    }
    g.setAttribute(k, new BufferAttribute(values, s, a.normalized))
  }
  let cursor = before + extra.position.length / 3
  for (const { mesh } of more) {
    for (const a of mesh.index.array) faces.push(cursor + a)
    cursor += mesh.attributes.position.count
  }
  // Two nearby cuts can quantise to the same point at the seal.
  // Cull flat shards once, before the shadow and colour passes.
  const p = g.attributes.position.array
  let live = 0
  for (let i = 0; i < faces.length; i += 3) {
    const a = 3 * faces[i],
      b = 3 * faces[i + 1],
      c = 3 * faces[i + 2]
    const u = p[b] - p[a],
      v = p[b + 1] - p[a + 1],
      w = p[b + 2] - p[a + 2]
    const x = p[c] - p[a],
      y = p[c + 1] - p[a + 1],
      z = p[c + 2] - p[a + 2]
    if (u * y === v * x && v * z === w * y && u * z === w * x) continue
    faces[live++] = faces[i]
    faces[live++] = faces[i + 1]
    faces[live++] = faces[i + 2]
  }
  faces.length = live
  g.setIndex(new BufferAttribute(n > 65535 ? new Uint32Array(faces) : new Uint16Array(faces), 1))
}
export function divide(g, form, more = []) {
  const { position, normal, uv, tint } = g.attributes
  const p = position.array,
    N = normal.array,
    K = tint.array,
    U = uv.array
  const index = g.index.array,
    n = position.count
  const flags = new Uint8Array(n)
  const limit = g.userData.fixedFrom ?? n
  const distances = new Float32Array(n * 5)
  const gap = [0, 0, 0, 0, 0]
  for (let i = 0; i < n; i++) {
    const k = i * 3,
      ink = K[i * 4 + 3] & 255
    // Leave the rolling gear and controls attached to the body.
    if (
      i >= limit ||
      ink === 55 ||
      ink === 61 ||
      (ink >= 109 && ink < 120) ||
      (ink >= 146 && ink < 149) ||
      ink === 160
    ) {
      flags[i] = 32
      continue
    }
    const x = p[k] / 24800,
      y = p[k + 1] / 31200 + 0.985,
      z = p[k + 2] / 12000
    form.inside(x, y, z, gap)
    let mask = 0
    for (let j = 0; j < 5; j++) {
      const d = gap[j]
      distances[i * 5 + j] = d
      if (d < 0) mask |= 1 << j
    }
    flags[i] = mask
    if (!mask) K[i * 4 + 3] |= bit
  }
  for (const [lo, hi] of g.userData.hinged || [])
    for (let j = lo; j < hi; j++) {
      flags[j] = 0
      K[j * 4 + 3] |= bit
    }
  // The opening view uses the same instrument panel as the cockpit.
  // Suppress the coarser exterior dash and steering column for that
  // view alone. The wheel track never uses address 126.
  for (const [lo, hi] of g.userData.crashPad || [])
    for (let i = lo; i < hi; i++) {
      flags[i] = 32
      K[i * 4 + 3] = (K[i * 4 + 3] & 255) + 126 * 256
    }
  const faces = []
  const extra = { position: [], normal: [], uv: [], tint: [] }
  const record = (i) => {
    const k = i * 3,
      u = i * 2,
      t = i * 4
    return {
      id: i,
      mark: flags[i] === 0,
      v: [
        p[k],
        p[k + 1],
        p[k + 2],
        N[k],
        N[k + 1],
        N[k + 2],
        U[u],
        U[u + 1],
        K[t] & 255,
        K[t] >> 8,
        K[t + 1] & 255,
        K[t + 1] >> 8,
        K[t + 2],
        K[t + 3] & 32767,
        distances[i * 5],
        distances[i * 5 + 1],
        distances[i * 5 + 2],
        distances[i * 5 + 3],
        distances[i * 5 + 4],
      ],
    }
  }
  function cut(a, b, d) {
    const t = a.v[d] / (a.v[d] - b.v[d])
    if (t <= 1e-8) return a
    if (t >= 0.99999999) return b
    const v = []
    for (let j = 0; j < 19; j++) v.push(a.v[j] + (b.v[j] - a.v[j]) * t)
    v[d] = 0
    return { v }
  }
  function add(a, door) {
    if (a.mark === door) return a.id
    const slot = door ? 'leaf' : 'frame'
    if (a[slot] != null) return a[slot]
    const v = a.v
    const id = n + extra.position.length / 3
    extra.position.push(round(v[0]), round(v[1]), round(v[2]))
    const s = 32767 / (sqrt(v[3] * v[3] + v[4] * v[4] + v[5] * v[5]) || 1)
    extra.normal.push(round(v[3] * s), round(v[4] * s), round(v[5] * s))
    extra.uv.push(round(v[6]), round(v[7]))
    extra.tint.push(
      round(v[8]) + 256 * round(v[9]),
      round(v[10]) + 256 * round(v[11]),
      round(v[12]),
      round(v[13]) + (door ? bit : 0),
    )
    return (a[slot] = id)
  }
  function fill(v, door) {
    if (v.length < 3) return
    const a = add(v[0], door)
    for (let j = 2; j < v.length; j++) {
      const b = add(v[j - 1], door),
        c = add(v[j], door)
      if (a !== b && b !== c && a !== c) faces.push(a, b, c)
    }
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    const any = flags[a] | flags[b] | flags[c]
    if (!any || flags[a] & flags[b] & flags[c]) {
      faces.push(a, b, c)
      continue
    }
    let poly = [record(a), record(b), record(c)]
    for (let j = 0; j < 5 && poly.length > 2; j++) {
      if (!(any & (1 << j))) continue
      const d = j + 14,
        part = [],
        stay = []
      let last = poly[poly.length - 1]
      for (const t of poly) {
        const inside = t.v[d] >= 0
        if (inside !== last.v[d] >= 0) {
          const q = cut(last, t, d)
          part.push(q)
          stay.push(q)
        }
        if (inside) part.push(t)
        else stay.push(t)
        last = t
      }
      fill(stay, false)
      poly = part
    }
    fill(poly, true)
  }
  combine(g, more, faces, extra)
  return g
}
