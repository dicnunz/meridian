import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import { hikePose, faceTrail } from '../src/hiking.js'
import { setHeightMap, ground } from '../src/land.js'
import { square, marketModels, stands } from '../src/market.js'
import { cafes } from '../src/roastery.js'
import { propNames, unpack } from '../src/packed.js'
import { offering, orderDestination, handOff, shopLabel } from '../src/errand.js'
import { carry, packBasket } from '../src/basket.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const labels = propNames.concat(marketModels)
const props = [
  ...unpack(fs.readFileSync('assets/props.dat')),
  ...unpack(fs.readFileSync('assets/market.dat'), marketModels),
]
const lookup = (model) => props[labels.indexOf(model)]
const p = {
  mode: 'walk',
  yaw: 0,
  pitch: -0.115,
  zoom: 1,
  footView: true,
  ...square,
  y: 1.72,
  bob: 0,
  now: 0,
  vy: 0,
}
const c = cafes[0]
function stop(d) {
  const [x, z] = d.point(0.041, 2.291)
  Object.assign(p, { x, z, y: ground(x, z) + 1.72, yaw: d.turn })
}
let served = 0,
  ordered = 0,
  draws = 0,
  poses = 0,
  low = 3,
  high = 0,
  extent = 0,
  min = 4,
  max = 0
const all = new Set()
const sink = (name, ...n) => {
  assert(lookup(name))
  assert(n.every(Number.isFinite))
  assert(n[4] > 0.06 && n[4] < 4)
  draws++
}
for (const d of stands)
  for (let n = 0; n < 72; n++)
    for (let reverse of [true, false]) {
      stop(d)
      assert.equal(p.errand ?? null, null)
      const selection = offering(p)
      assert.equal(selection.d, d)
      const order = (p.orders = n)
      p.now = 10
      handOff(p, selection)
      assert.equal(p.errand.count, 1)
      assert(!offering(p))
      const list = p.errand.list
      assert.equal(new Set(list.map((a) => a.type)).size, 3)
      assert.equal(new Set(list.map((a) => a.model)).size, 3)
      for (const q of list) {
        all.add(q.model)
        assert(shopLabel(q.model))
      }
      for (let row of reverse ? [list[2], list[1]] : list.slice(1)) {
        const next = orderDestination(p)
        assert(next.model && list.some((a) => a.model === next.model && !a.taken))
        stop(stands.find((s) => s.type === row.type))
        const pickup = offering(p)
        assert.equal(pickup.need, row)
        p.now += 4
        handOff(p, pickup)
        ordered++
        assert(!offering(p))
        packBasket(list, { x: 0, y: 0, z: 0, angle: 0.11 }, p.now + 0.21, sink, lookup)
      }
      assert.equal(orderDestination(p).title, c.name)
      Object.assign(p, { x: c.x + 1.519, z: c.z + 0.412, y: c.floor + 1.72, yaw: 0 })
      assert.equal(orderDestination(p).title, 'At the counter')
      assert(offering(p).serve)
      handOff(p, offering(p))
      assert.equal(p.errand, null)
      assert.equal(p.orders, order + 1)
      assert(!offering(p))
      served++
    }
const joints = Array.from({ length: 15 }, () => new T.Matrix4()),
  origin = new T.Vector3(),
  end = new T.Vector3()
stop(stands[5])
handOff(p, offering(p))
for (let speed of [0, 0.513, 1.42, 2.76, 3.61, 5.82, 7.8])
  for (let turn of [-0.44, 0, 0.42]) {
    const h = faceTrail(p)
    h.speed = speed
    h.turn = turn
    for (let i = 0; i <= 721; i++) {
      h.gait = i / 231
      h.heading = p.yaw = i * 0.0124
      const t = p.now + i / 244
      hikePose(joints, p, t, () => p.y - 1.72)
      const basket = carry(joints, p, t)
      const y = basket.y - p.y + 1.72
      low = Math.min(low, y)
      high = Math.max(high, y)
      extent = Math.max(extent, Math.hypot(basket.x - p.x, basket.z - p.z))
      for (let j = 12; j <= 14; j++) assert(Math.abs(joints[j].determinant() - 1) < 1e-6)
      const length = (a, b) =>
        origin.setFromMatrixPosition(joints[a]).distanceTo(end.setFromMatrixPosition(joints[b]))
      assert(Math.abs(length(12, 13) - 0.303) < 1e-7)
      assert(Math.abs(length(13, 14) - 0.259) < 1e-7)
      const wrist = origin.setFromMatrixPosition(joints[14])
      const local = origin.set(wrist.x, wrist.y, wrist.z)
      const si = Math.sin(h.heading),
        co = Math.cos(h.heading)
      const r = Math.hypot(
        p.x - co * local.x + si * local.z - basket.x,
        p.z - si * local.x - co * local.z - basket.z,
        local.y - y,
      )
      min = Math.min(min, r)
      max = Math.max(max, r)
      poses++
    }
  }
console.log({ served, ordered, models: all.size, draws, poses, low, high, extent, min, max })
assert.deepEqual(
  [...all].sort(),
  'avocado lime lychee pear pomegranate ginger kiwi lemon yam onion apple buns bag pitcher periwinkle'
    .split(' ')
    .sort(),
)
assert(min > 0.075 && max < 0.078 && low > 0.679 && high < 1.424 && extent < 0.911)
