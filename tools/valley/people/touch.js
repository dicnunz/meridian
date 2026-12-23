// Inspect separated hand skins against actual clothing, including
// the compressed lower hem of a coat. Use the same two-joint binding
// and grasp shape as the street shader. The entire pose shares the
// same nonuniform scale, so we can intersect it before placement.
import { seatPlan, dimensions, joints } from './seating.js'
import { hospitality } from '../../../src/valley/people/seated.js'
import { garment } from '../../../src/cast.js'
import { dressFor } from '../../../src/borough/footways/wardrobes.js'
import { clamp } from '../../../src/land.js'
import { Vector3 } from 'three'
import { crease } from './crease.js'
import { contacts } from './shell.js'
import './crossCut.js'
import assert from 'node:assert/strict'
const seats = seatPlan(process.argv[2])
const cache = new Map(),
  m = joints(),
  p = new Vector3(),
  q = new Vector3()
const { abs, min, max } = Math
function cut(id) {
  if (cache.has(id)) return cache.get(id)
  const g = garment(id, 2),
    a = g.attributes
  const { position: P, tint: T, joint: J, alternate: B, lidDelta: L, smileDelta: O } = a
  const own = new Int8Array(P.count)
  const hands = [],
    body = []
  for (let i = 0; i < P.count; i++) {
    const k = J.getX(i),
      code = T.getW(i)
    const hand = (k === 11 || k === 14) && code < 1.4
    if (!hand && ![0, 1, 3, 4, 6, 7].includes(k)) continue
    const f = hand && code > 1.1 && O.getX(i) ** 2 + O.getY(i) ** 2 + O.getZ(i) ** 2 > 0.5 ? 0.113 : 0
    const w = code >= 15 ? B.getW(i) : 0
    const hem =
      code >= 15 &&
      code < 15.09 &&
      (k <= 1 || k === 3 || k === 6) &&
      P.getY(i) > -0.183 &&
      P.getY(i) < 0.242
    own[i] = hand ? 1 : -1
    ;(hand ? hands : body).push({
      i,
      k,
      hem,
      x: P.getX(i),
      y: P.getY(i),
      z: P.getZ(i),
      dx: f * L.getX(i),
      dy: f * L.getY(i),
      dz: f * L.getZ(i),
      j: Math.floor(w),
      mix: w % 1,
      X: B.getX(i),
      Y: B.getY(i),
      Z: B.getZ(i),
    })
  }
  const index = [],
    t = g.index.array
  for (let a = 0; a < t.length; a += 3)
    if (own[t[a]] && own[t[a]] === own[t[a + 1]] && own[t[a]] === own[t[a + 2]])
      index.push(t[a], t[a + 1], t[a + 2])
  assert(hands.length > 460 && body.length > 170)
  const res = {
    g: { index: { array: new Uint32Array(index) } },
    v: new Float32Array(P.count * 3),
    hands,
    body,
    own,
    T,
    J,
  }
  cache.set(id, res)
  return res
}
const bounds = () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
function widen(a, p) {
  a[0] = min(a[0], p.x)
  a[1] = min(a[1], p.y)
  a[2] = min(a[2], p.z)
  a[3] = max(a[3], p.x)
  a[4] = max(a[4], p.y)
  a[5] = max(a[5], p.z)
}
let frames = 0,
  contactsAt = 0,
  checks = 0,
  hits = 0,
  peak = 0,
  example
const faults = {}
const snapshots = new Map()
for (let step = 0; step < +(process.env.SAMPLES || 8); step++) {
  const clock = 0.0713 + step * 3.964381
  seats(clock, (name, table, x, z, a, t, num, pose) => {
    const { id, who, size } = dimensions(num, pose)
    const model = pose.borough ? dressFor(id, who) : id
    const { g, v, hands, body, own, T, J } = cut(model)
    hospitality(
      m,
      id,
      t,
      pose.look || 0,
      pose.role,
      size,
      pose.aboard,
      pose.counter,
      pose.exchange,
      pose.atTable,
    )
    const grip = clamp(m.grasp - 3)
    frames++
    const hand = bounds()
    for (let h of hands) {
      p.set(h.x + h.dx * grip, h.y + h.dy * grip, h.z + h.dz * grip).applyMatrix4(m[h.k])
      p.toArray(v, h.i * 3)
      widen(hand, p)
    }
    for (let h of body) {
      p.set(h.x, h.y, h.z).applyMatrix4(m[h.k])
      if (h.mix) p.lerp(q.set(h.X, h.Y, h.Z).applyMatrix4(m[h.j]), h.mix)
      if (h.hem) crease(p, m[1].elements[13])
      p.toArray(v, h.i * 3)
    }
    const mark = (i, j, k) => {
      if (own[i] > 0) return 1
      for (let c = 0; c < 3; c++) {
        const a = v[i * 3 + c],
          b = v[j * 3 + c],
          d = v[k * 3 + c]
        if (hand[c] > max(a, b, d) || hand[c + 3] < min(a, b, d)) return 0
      }
      return -1
    }
    const stats = contacts(g, v, mark)
    checks += stats.pairs
    if (!stats.collisions) return
    contactsAt++
    hits += stats.collisions
    const pts = stats.example.map((i) => [
      J.getX(i),
      +T.getW(i).toFixed(2),
      ...Array.from(v.slice(i * 3, i * 3 + 3), (b) => Math.round(1000 * b)),
    ])
    const label = name.match(/^\D+/)[0] + '/' + pts[0][0] + '/' + pts[3][0]
    faults[label] = (faults[label] || 0) + 1
    const note = { name, id, model, clock, hip: m[1].elements[13], n: stats.collisions, pts }
    if (!snapshots.has(label)) snapshots.set(label, note)
    if (stats.collisions > peak) {
      peak = stats.collisions
      example = note
    }
  })
}
console.log({ frames, checks, contactsAt, hits, peak, example, faults })
if (contactsAt) console.log(JSON.stringify(Array.from(snapshots.values())))
assert.equal(hits, 0)
