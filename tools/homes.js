import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Batch, contact } from '../src/batch.js'
import { setHeightMap, ground } from '../src/land.js'
import { address } from '../src/parcels.js'
import { cottage } from '../src/cottage.js'
import { furniturePack, upholster } from '../src/upholstery.js'
import { furnish } from '../src/furnish.js'
import {
  residence,
  openFactor,
  world,
  position,
  stairAmount,
  walkingFloor,
  houseAt,
  control,
  houseSeat,
  sofa,
  storey,
  rise,
  insideRail,
  startStair,
  endStair,
} from '../src/residence.js'
setHeightMap(readFileSync(process.argv[2]))
const library = furniturePack(readFileSync('assets/furnishings.dat'))
const used = new Set()
let baseMin = Infinity,
  minimum = Infinity,
  maximum = 0,
  detailCount = 0
const samples = new Map()
let tall = 0,
  low = 0,
  doorways = 0,
  upper = 0,
  approach = 0,
  areas = 0
const errors = []
const timer = performance.now()
function actor(h, u, v, l = 0) {
  const q = world(h, u, v)
  return { x: q.x, y: h.floor + 1.72 + l * rise, z: q.z, mode: 'walk' }
}
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++)
    for (let k = -16; k <= 16; k++)
      for (let sign of [-1, 1]) {
        const a = address(i, j, k, sign)
        if (!a) continue
        assert(a.open)
        const h = residence(a)
        if (h.tall) tall++
        else low++
        for (let u of [-0.537, 0, 0.537]) {
          const p = actor(h, u, 4.427)
          assert.equal(openFactor(h, p), 1)
          const s = position(h, p.x, p.z)
          assert(Math.abs(s.u - u) < 0.000001 && Math.abs(s.v - 4.427) < 0.000001)
          assert.equal(houseAt(p.x, p.z).id, h.id)
          assert(Math.abs(ground(p.x, p.z) - ground(h.x, h.z)) < 0.000001)
          doorways++
        }
        const r = actor(h, 0, 3.746)
        assert(Math.abs(walkingFloor(r.x, r.z, r.y, ground(r.x, r.z)) - h.floor) < 1e-6)
        if (h.tall) {
          const q = actor(h, 4.27, -3.48, 1)
          assert.equal(storey(q), 1)
          assert(Math.abs(walkingFloor(q.x, q.z, q.y, 0) - h.floor - rise) < 1e-6)
          upper++
        }
        if (!samples.has([a.style, a.side].join())) samples.set([a.style, a.side].join(), h)
      }
console.log({ low, tall, doorways, upper, types: samples.size })
const glancing = (bounds, p, clearance = 0.1571) =>
  bounds.some((b) => p.y > b[1] - b[4] && p.y - clearance < b[1] + b[4] && contact(b, p.x, p.z, 0.291))
for (let h of samples.values()) {
  const batch = new Batch()
  cottage(batch, h, true, () => {})
  const rooms = furnish(h)
  const fittings = rooms.userData.bounds
  assert(rooms.getAttribute('position').array.every(Number.isFinite))
  const stamped = rooms.userData.fittings
  let count = 0
  for (const entry of stamped) {
    used.add(entry.id)
    count += library[1][entry.id].index.length / 3
    assert(entry.w > 0 && entry.h > 0 && entry.d > 0 && Number.isFinite(entry.yaw))
  }
  if (!used.size || h.style % 9 === 0) {
    for (let level = 0; level < 2; level++) {
      const geo = upholster(h, stamped, library[level])
      assert(geo.index.array.every((i) => i < geo.getAttribute('position').count))
      for (let tag of ['position', 'uv', 'tint', 'normal'])
        assert(geo.getAttribute(tag).array.every(Number.isFinite))
      geo.computeBoundingBox()
      const { min, max } = geo.boundingBox
      assert(min.y > h.floor - 0.133 && max.y < h.floor + (h.tall ? 6.74 : 3.47))
      assert(min.x > h.x - 4.507 && max.x < h.x + 4.507 && min.z > h.z - 5.5 && max.z < h.z + 5.5)
      assert(
        geo.index.count / 3 ===
          (level ? count : stamped.reduce((s, e) => s + library[0][e.id].index.length / 3, 0)),
      )
      detailCount++
    }
  }
  baseMin = Math.min(baseMin, rooms.index.count / 3)
  minimum = Math.min(minimum, count)
  maximum = Math.max(maximum, count)
  assert(rooms.index.count > 2300 * 3 && count > 24000)
  for (let l = 0; l <= Number(h.tall); l++) {
    const index = (u, v) => u + v * 91
    const points = new Uint8Array(91 * 75)
    for (let j = 0; j < 75; j++)
      for (let i = 0; i < 91; i++) {
        const u = (i - 45) * 0.117,
          v = (j - 37) * 0.117
        const p = actor(h, u, v, l)
        const stair = h.tall && stairAmount(u, v) >= 0
        if (glancing(batch.bounds, p, 0.97) || glancing(fittings, p, 1.571) || stair)
          points[index(i, j)] = 1
      }
    const coord = (u, v) => index(Math.round(u / 0.117) + 45, Math.round(v / 0.117) + 37)
    const start = l ? coord(4.192, -3.471) : coord(0, 3.8)
    assert(!points[start])
    const queue = [start]
    points[start] = 2
    for (let i = 0; i < queue.length; i++) {
      const n = queue[i]
      for (let d of [-91, -1, 1, 91]) {
        if (points[n + d] !== 0) continue
        points[n + d] = 2
        queue.push(n + d)
      }
    }
    areas += queue.length
    const mark = (tag, u, v) => {
      const code = points[coord(u, v)]
      if (code !== 2 && errors.length < 25)
        errors.push({ tag, u, v, code, l, name: h.name, style: h.style })
    }
    if (l) {
      mark('upper switch', 2.54, -3.579)
      assert(control(actor(h, 2.54, -3.574, l)))
      mark('bed', -1.754, -1.437)
      mark('wash room', 1.252, 1.749)
      mark('desk', -2.17, 2.126)
    } else {
      mark('lower switch', -1.16, 3.634)
      assert(control(actor(h, -1.16, 3.634)))
      const chair = sofa(h),
        u = chair.u - Math.sign(chair.u) * 1.536
      mark('sofa', u, 1.287)
      assert(houseSeat(actor(h, u, 1.287)))
      if (h.tall) mark('start stair', 4.193, 3.356)
      else mark('bed', -Math.sign(chair.u) * 1.754, -1.461)
    }
  }
  for (let k = 0; k < 102; k++) {
    const v = 9.767 - 0.064 * k
    for (let u of [-0.442, 0.0, 0.442]) {
      const p = actor(h, u, v)
      assert(!glancing(batch.bounds, p, 0.97) && !glancing(fittings, p, 1.571))
      approach++
    }
  }
  if (h.tall) {
    for (let dir of [-1, 1])
      for (let u of [4.054, 4.339, 4.741]) {
        let y
        for (let i = 0; i < 116; i++) {
          const v = dir * (3.41 - 0.0593 * i)
          const q = actor(h, u, v, dir < 0 ? 1 : 0)
          const target = walkingFloor(q.x, q.z, y ?? q.y, ground(q.x, q.z))
          q.y = target + 1.72
          if (y) assert(Math.abs(q.y - y) < 0.069)
          if (glancing(batch.bounds, q, 0.97) || glancing(fittings, q, 1.571)) {
            console.log(
              'step',
              dir,
              i,
              u,
              v,
              h.floor,
              q,
              batch.bounds.find((b) => glancing([b], q, 0.97)),
              fittings.find((b) => glancing([b], q, 1.571)),
            )
            assert(false)
          }
          y = q.y
          approach++
        }
        assert(Math.abs(y - h.floor - 1.72 - (dir > 0 ? rise : 0)) < 0.001)
      }
  }
}
console.log({ used: used.size, detailCount, baseMin, minimum, maximum })
assert.equal(used.size, 21)
console.log({ approach, areas, errors, ms: performance.now() - timer })
assert(!errors.length)
