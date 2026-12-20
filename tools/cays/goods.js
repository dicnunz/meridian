import assert from 'node:assert/strict'
import { Box3, Vector3, Triangle } from 'three'
import { harbour, quay } from '../../src/cays/book.js'
import { wallAt, streets, offset } from '../../src/cays/lots.js'
import { Joiner } from '../../src/cays/joiner.js'
import { hoists, sheaveY, stroke, trolleyY, period as seconds, travelY } from '../../src/cays/hoists.js'
import { flatbedY, railIn, railOut } from '../../src/cays/capacity.js'
import { floatOn } from '../../src/cays/tide.js'
import { marina } from '../../src/cays/moorings.js'
import { coaster } from '../../src/cays/packet.js'
const { abs, hypot, min, max, sin, cos, floor } = Math
const { cranes, stacks, stores, tins, fences, trucks, trailers } = streets().freight
const actors = {},
  builders = {}
const step = hoists((name, fn, cast) => {
  actors[name] = cast
  builders[name] = fn
})
let frames = 0,
  contact = 0,
  triangles = 0,
  shipProbes = 0,
  below = 1e4,
  over = 1e4,
  seams = 0,
  pickUps = 0,
  rests = 0,
  speed = 0
const cadence = 120
const near = (a, b) => assert(abs(a - b) < 1e-8, a + ' ' + b)
const ships = marina().cargo.map((o) => {
  const slab = []
  const f = new Joiner(2)
  coaster(f, o.m, o.code)
  const g = f.build(),
    p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      z = p.getZ(j),
      y = p.getY(j)
    const i = floor((z + 47) / 2)
    assert(i >= 0)
    const section = (slab[i] ??= new Box3())
    section.expandByPoint(new Vector3(x, y, z))
  }
  const corners = []
  for (const b of slab) {
    if (!b || b.max.y < 7) continue
    const section = []
    // Include the complete projected rectangle under each rigging slice.
    for (let x of [b.min.x, b.max.x])
      for (let z of [b.min.z, b.max.z]) section.push([x * o.sx, b.max.y * o.sy, z * o.sz])
    corners.push(section)
  }
  return { o, corners }
})
for (let i = 0; i < cranes.length; i++) {
  const o = cranes[i]
  // Each monotone segment of motion sweeps an exact prism. Keep the
  // parcel, spreader and sheaves off all trusses, ladders and the cab.
  const period = seconds(o)
  const t0 = (1 - i * 0.2694) * period
  const b = stroke(o, t0 + 0.5 * period)
  const test = (z0, z1, y0, y1) =>
    new Box3(new Vector3(-3.261, y0 - 0.024, z0 - 1.482), new Vector3(3.261, y1 + 3.584, z1 + 1.482))
  const prisms = [
    test(railIn, railIn, flatbedY, travelY),
    test(railOut, b.z, flatbedY, travelY),
    test(railIn, railOut, travelY, travelY),
    new Box3(new Vector3(-2.69, travelY, railIn - 1.22), new Vector3(2.69, trolleyY, b.z + 1.22)),
  ]
  const f = new Joiner(2)
  builders['gantry' + i](f)
  const g = f.build()
  const triangle = new Triangle(),
    ids = g.index,
    pos = g.attributes.position
  for (let j = 0; j < ids.count; j += 3) {
    triangle.setFromAttributeAndIndices(pos, ids.getX(j), ids.getX(j + 1), ids.getX(j + 2))
    for (let k = 0; k < prisms.length; k++) {
      assert(!triangle.intersectsBox(prisms[k]), JSON.stringify([i, k, j, triangle]))
      triangles++
    }
  }
  for (let a of [-1, 1]) {
    for (let j = -16; j <= 16; j++) {
      const p = offset(o, a * 5.814, j * 0.5, 1.63)
      assert(wallAt(p.x + harbour.x, p.y, p.z + harbour.z))
      contact++
    }
  }
  let free, prior
  for (let j = 0; j <= period * cadence; j++) {
    const t = j / cadence
    step(t)
    const q = actors.spreader[i],
      k = actors.trolley[i],
      c = actors['lifting-wire'][i]
    near(c.y + c.sy, k.y)
    near(q.y + sheaveY, c.y)
    near(k.y, quay + trolleyY)
    near(q.x, c.x)
    near(q.z, c.z)
    near(k.x, c.x)
    near(k.z, c.z)
    const z = (q.x - o.x) * o.s + (q.z - o.z) * o.c,
      y = q.y - quay
    assert(c.sy > 3)
    assert(z >= railIn - 0.0001 && z <= b.z + 0.0001)
    const box = actors.suspended[i]
    assert(
      prisms.some(
        (p) => p.containsPoint(new Vector3(0, y, z)) && p.containsPoint(new Vector3(0, y + 3.563, z)),
      ),
    )
    const s = stroke(o, t)
    if (prior) speed = max(speed, hypot(prior.z - s.z, prior.y - s.y) * cadence)
    prior = s
    if (free === true && !s.free) pickUps++
    free = s.free
    assert(box.y >= quay + flatbedY - 0.0001)
    const truck = y < flatbedY + 0.001 || s.free ? (s.boxZ < 0 ? trucks : trailers)[i] : null
    if (truck) {
      near(box.x, truck.x)
      near(box.z, truck.z)
      if (s.free) near(box.y, truck.y + flatbedY)
      rests++
    }
    if (!s.free) {
      near(q.y, box.y)
      near(q.x, box.x)
      near(q.z, box.z)
    }
    for (let item of stacks) {
      const u = abs(o.c * (item.x - box.x) - o.s * (item.z - box.z))
      const v = abs(o.s * (item.x - box.x) + o.c * (item.z - box.z))
      if (u > 20 || v > 70) continue
      below = min(below, max(u - 3.27 - item.half, v - 1.49 - 1.29, box.y - item.y - 2.591))
    }
    for (let ship of ships) {
      const hull = ship.o
      if (hypot(q.x - hull.x, q.z - hull.z) > 54) continue
      floatOn(hull, t, 1)
      const l = sin(hull.roll),
        r = cos(hull.roll),
        p = sin(hull.pitch),
        s = cos(hull.pitch)
      for (let section of ship.corners) {
        let a = 1e3,
          b = 1e3,
          c = -1e3,
          d = -1e3,
          h = 0
        for (let [x, y, z] of section) {
          const u = x * r - y * l,
            v = x * l + y * r,
            k = z * s + v * p
          const px = hull.x + u * hull.c + k * hull.s - q.x,
            pz = hull.z - u * hull.s + k * hull.c - q.z
          const right = o.c * px - o.s * pz,
            forward = o.s * px + o.c * pz
          a = min(a, right)
          b = min(b, forward)
          c = max(c, right)
          d = max(d, forward)
          h = max(h, hull.y + v * s - z * p)
          shipProbes++
        }
        if (a < 3.31 && c > -3.31 && b < 1.542 && d > -1.542) over = min(over, q.y + 2.577 - h)
      }
    }
    frames++
  }
}
for (let a of [...stacks, ...stores, ...tins, ...fences, ...trucks, ...trailers]) {
  assert(wallAt(a.x + harbour.x, a.y + 0.438, a.z + harbour.z))
  contact++
}
for (let box of stacks)
  if (!box.top) {
    assert(
      stacks.some(
        (o) =>
          abs(o.y - box.y - 2.591) < 1e-5 &&
          abs(o.x - box.x) + abs(o.z - box.z) < 0.001 &&
          o.wide === box.wide,
      ),
    )
    seams++
  }
console.log({
  frames,
  stacks: stacks.length,
  seams,
  contact,
  triangles,
  shipProbes,
  below,
  over,
  pickUps,
  rests,
  speed,
})
assert(below > 1 && below < 60)
assert.equal(pickUps, 8)
assert(speed < 5.72)
assert(over > 0.6 && over < 40)
