import { Slab } from '../../bell/slab.js'
import { hash, pi } from './palette.js'
import { catalogue } from './wares.js'
import { arrange } from './arrange.js'
const { min, max, atan2 } = Math

// Centre every object on its footprint. Give the packing code its actual
// dimensions, including handles, gilding and any flared foot or cap.
export function plate(kind, materialize, finish) {
  const b = new Slab({})
  materialize(b)
  const p = b.p
  let left = Infinity,
    right = -Infinity,
    low = Infinity,
    high = -Infinity,
    front = -Infinity,
    back = Infinity
  for (let j = 0; j < b.count * 12; j += 3) {
    left = min(left, p[j])
    right = max(right, p[j])
    low = min(low, p[j + 1])
    high = max(high, p[j + 1])
    back = min(back, p[j + 2])
    front = max(front, p[j + 2])
  }
  const w = right - left,
    h = high - low,
    d = front - back
  if (!(w > 0 && h > 0 && d > 0)) throw Error('Malformed set ' + kind)
  for (let j = 0; j < b.count * 12; j += 3) {
    p[j] -= (left + right) * 0.5
    p[j + 1] -= low
    p[j + 2] -= (front + back) * 0.5
  }
  const item = finish(b, kind)
  item[2].size = [w, h, d]
  return { w, h, d, props: [], fixtures: [], item }
}
export function stockroom(B, r, c, finish, audit) {
  const collection = new Map()
  let pieces = 0,
    placed = 0
  function sample(kind) {
    let v = collection.get(kind)
    if (!v) {
      const maker = catalogue[kind]
      if (!maker) throw Error('Unlisted ' + kind)
      v = plate(kind, maker, finish)
      collection.set(kind, v)
    }
    return v
  }
  function load(job) {
    const { item, x, y, z, w, h, d, seed, level } = job
    const angle = atan2(B.b, B.a)
    const island = item.name === 'island'
    const behind = item.name === 'display'
    const framed = item.name === 'poster'
    const side = item.side || 0
    // Think of a cabinet as a small plan. +Z is its front edge.
    // Turn round the rear half of an island so its labels face out.
    function show(kind, X, Y, Z, W, H, D, sign, angleDelta, choice) {
      const obj = sample(kind)
      const [u, v, vz] = B.point(x + X, y + Y, z + Z)
      obj.props.push(u, v, vz, angle + (sign < 0 ? pi : 0) + angleDelta, W, H, D, choice)
      obj.fixtures.push(item.id)
      if (audit) audit(job, { kind, X, Y, Z, W, H, D, sign, angleDelta, choice })
      pieces++
    }
    const roll = (a, b = 0) => hash(r.id + seed * 69, a * 143 + 1, b * 47 + 321)
    let desk = { r, B, c, item, w, h, d, level, seed, roll, island, behind, framed, side, show, sample }
    if (min(w, h, d) > 0.047) arrange(desk)
  }
  function wrap(parts) {
    for (let v of collection.values()) {
      if (!v.props.length) continue
      const t = v.item[2]
      t.props = new Float32Array(v.props)
      t.fixtures = new Uint8Array(v.fixtures)
      placed += (v.item[0].index.count / 3) * (t.props.length / 8)
      parts.push(v.item)
    }
    return { pieces, placed }
  }
  return { load, wrap }
}
