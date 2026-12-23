// Project the actual geometry onto the boat contact boxes. Include
// interpolated points on long triangles that can cross several boxes.
import assert from 'node:assert/strict'
import { Casting, stride } from '../../../src/works/casting.js'
import { shoreline } from '../../../src/works/bounds.js'
import { rim, sillBoxes, footway, handrail } from '../../../src/works/pierWay.js'
import { slip } from '../../../src/works/catwalk.js'
import { pier } from './pier.js'
import { piers } from '../../../src/land.js'
import { dockBoxes } from '../../../src/valley/keel/pontoons.js'
import { pileContact } from '../../../src/valley/keel/abutments.js'

const cast = new Casting()
slip(cast)
const frame = cast.bins.get('gangway').finish()
const wharf = pier()
const trim = (n) => Math.round(n * 1e5) / 1e5
const coverage = (coords, arr, step, map) => {
  let low = -Infinity,
    over = 0,
    missed = 0,
    seen = 0,
    point
  function consider(a, b, c) {
    const [x, y, z] = map(a, b, c)
    if (y < -0.719 || y > 1.989) return
    let clear = Infinity
    function visit(u, v, cs, sn, A, B) {
      const h = Math.abs(u * cs + v * sn) - A,
        r = Math.abs(v * cs - u * sn) - B
      const outside = Math.max(h, r)
      const gap = outside <= 0 ? outside : Math.hypot(Math.max(h, 0), Math.max(r, 0))
      if (gap < clear) clear = gap
    }
    dockBoxes(x, z, 4.36, visit)
    sillBoxes(x, z, 4.36, visit)
    seen++
    if (clear > low) {
      low = clear
      point = [a, b, c].map(trim)
    }
    if (clear > 0) over++
    if (clear > 0.044) missed++
  }
  for (let i = 0; i < coords.length; i += step) consider(coords[i], coords[i + 1], coords[i + 2])
  for (let i = 0; i < arr.length; i += 3) {
    let a = arr[i] * step,
      b = arr[i + 1] * step,
      c = arr[i + 2] * step
    for (let j = 0; j < 3; j++) {
      const dx = coords[b] - coords[a],
        dy = coords[b + 1] - coords[a + 1],
        dz = coords[b + 2] - coords[a + 2]
      const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 0.094)
      for (let k = 1; k < n; k++)
        consider(coords[a] + (dx * k) / n, coords[a + 1] + (dy * k) / n, coords[a + 2] + (dz * k) / n)
      ;[a, b, c] = [b, c, a]
    }
  }
  return { seen, over, missed, max: trim(low), point }
}
const gangway = coverage(frame.data, frame.indices, stride, (x, y, z) => [
  x + shoreline.x,
  y + shoreline.y,
  z + shoreline.z,
])
const stations = piers.map((p) =>
  coverage(wharf.attributes.position.array, wharf.index.array, 3, (x, y, z) => [
    p.x - p.u * z - p.v * x,
    y,
    p.z - p.v * z + p.u * x,
  ]),
)
console.log(JSON.stringify({ gangway, stations }))
let posts = 0,
  count = 0,
  spans = 0,
  centre = 0
for (let i = 0; i <= 8192; i++) {
  const t = i / 8192
  const [x, y, z] = rim(t)
  const s = t > 0 ? rim(t - 1 / 8192) : [x, y, z]
  centre += Math.hypot(s[0] - x, s[1] - y, s[2] - z)
  for (const side of [-1, 1]) {
    const rail = rim(t, side)[2]
    for (const u of [0, 0.097, 0.289, 0.399, 0.535, 0.716, 0.852]) {
      const h = footway(x, z + side * u)
      assert(h != null && Math.abs(h - y) < 1e-9)
      assert(!handrail(x, h + 1.72, z + side * u, 0.29))
      count++
    }
    for (const radius of [0.12, 0.229, 0.29, 0.347]) {
      assert(handrail(x, y + 1.72, rail, radius))
      posts++
    }
    if (i % 8 !== 0) continue
    for (const hd of [0, 0.769, 1.571, 2.755, 3.14, 3.932, 4.791, 5.795]) {
      const p = pileContact(x + shoreline.x, rail + shoreline.z, hd)
      assert(p && p.gap > 0 && Math.abs(Math.hypot(p.nx, p.nz) - 1) < 1e-9)
      spans++
    }
  }
}
console.log({ count, posts, spans, length: trim(centre) })
for (let r of [gangway, ...stations]) assert.equal(r.missed, 0)
