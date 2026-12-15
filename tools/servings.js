import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { recipes, takeOrder, kitchen, palate, tastingBook } from '../src/bell/market/recipes.js'
import { faceTrail, hikePose } from '../src/hiking.js'
import { action } from '../src/bell/actions.js'
import { tasting } from '../src/bell/market/taste.js'
import { saucer } from '../src/bell/market/saucer.js'
import { Slab } from '../src/bell/slab.js'
import { serve } from '../src/bell/market/serving.js'
import { readFileSync } from 'node:fs'
const menu = JSON.parse(readFileSync('src/borough/stores/tasting.json', 'utf8'))
function address(r) {
  return Number(Object.keys(menu).find((k) => menu[k] & (1 << r.index)))
}
let shapes = new Map(),
  triangles = 0
saucer((id, tag) => {
  const b = new Slab(tag)
  shapes.set(tag.portable, b)
  return b
})
for (let [key, b] of shapes) {
  b.seal()
  const g = b.build()
  const a = g.attributes
  assert.ok(a.position.array.every(Number.isFinite))
  assert.ok(a.uv.array.every(Number.isFinite))
  assert.ok(a.tint.count === a.position.count)
  assert.ok(a.roundNormal?.count === a.position.count)
  g.computeBoundingBox()
  assert.ok(g.boundingBox.max.y < 0.093 && g.boundingBox.min.y > -0.0081)
  triangles += g.index.count / 3
}
let stored = null
const fake = {
  getItem() {
    return stored
  },
  setItem(k, v) {
    stored = v
  },
}
Object.defineProperty(globalThis, 'localStorage', { value: fake })
assert.equal(tastingBook().count, 0)
const point = new Vector3(),
  end = new Vector3(),
  xAxis = new Vector3(1, 0, 0),
  yAxis = new Vector3(0, 1, 0)
const m = Array.from({ length: 15 }, () => new Matrix4())
let n = 0,
  handle = 0,
  rim = 0,
  spill = -1,
  dish = 0,
  hot = 0,
  move = 0
let jointLimit = 0,
  spot,
  frames = 0,
  bends = 0
for (let r of recipes) {
  assert.ok(shapes.has(r.drink ? 'cup' : r.kind))
  const shop = address(r)
  const article = { kind: r.goods[0], shop, tint: [0.421, 0.218, 0.361] }
  for (const field of [
    'tram',
    'pod',
    'streetcar',
    'lift',
    'deck',
    'wet',
    'scope',
    'derby',
    'dive',
    'bike',
    'match',
    'chimes',
    'yard',
    'spill',
    'climb',
  ]) {
    const p = { mode: 'walk', now: 1, [field]: true }
    assert.ok(!takeOrder(p, article))
  }
  const leave = { mode: 'walk', now: 1 }
  assert.ok(takeOrder(leave, article))
  leave.mode = 'drive'
  assert.ok(!tasting(leave, 2))
  for (let speed of [0, 1.37, 4.911, 7.6])
    for (let outside of [false, true]) {
      const h = r.index + 0.371 * speed,
        yy = speed > 0 ? -1.18 : -0.19
      const p = {
        mode: 'walk',
        x: 9842.178,
        z: -33005.85,
        y: 34.83,
        vy: 0,
        now: 17,
        pitch: yy,
        yaw: h + 0.63,
        savours: 15,
      }
      const stride = faceTrail(p)
      stride.heading = h
      stride.speed = speed
      assert.ok(takeOrder(p, article))
      assert.ok(!takeOrder(p, article))
      assert.equal(p.tasting.kind, r.kind)
      assert.equal(action(p).label, (r.drink ? 'Sip ' : 'Taste ') + r.name.toLowerCase())
      let prev
      const fps = 120
      for (let i = 0; i < fps * 6; i++) {
        const now = (p.now = 17 + i / fps)
        if (i === fps || (i === fps * 3.5 && r.drink)) {
          if (i > fps) {
            assert.ok(p.tasting.sips === 1)
            assert.equal(action(p).label, 'Finish ' + r.name.toLowerCase())
          }
          action(p).use()
          assert.ok(!action(p))
        }
        if (!tasting(p, now)) {
          assert.ok(i / fps > (r.drink ? 5.82 : 2.84))
          break
        }
        frames++
        stride.gait += speed / (fps * 2.061)
        stride.turn = 0.145 * Math.sin(now * 3.81)
        hikePose(m, p, now)
        const v = serve(m, p, now, outside)
        for (let [k, d] of [
          [9, 0.303],
          [10, 0.259],
          [12, 0.303],
          [13, 0.259],
        ]) {
          const len = point.setFromMatrixPosition(m[k]).distanceTo(end.setFromMatrixPosition(m[k + 1]))
          assert(Math.abs(d - len) < 1e-6)
        }
        const bite = now - p.tasting.biteAt
        if (!r.drink) continue
        jointLimit = Math.max(
          jointLimit,
          point
            .set(0, -1, 0)
            .transformDirection(m[10])
            .angleTo(end.set(0, -1, 0).transformDirection(m[11])),
        )
        const c = v.cup
        assert.deepEqual(v.tint, article.tint)
        assert.equal(!!v.heat, r.hot)
        if (r.hot) hot++
        assert.ok(v.height >= 0 && v.height <= 0.091)
        spill = Math.max(spill, v.height + 0.0403 * Math.abs(v.slope) - 0.091)
        if (prev) move = Math.max(move, point.copy(c).distanceTo(prev))
        prev = c
        const relative = (at) => at.applyAxisAngle(yAxis, c.angle).add(end.set(p.x, p.y - 1.72, p.z))
        relative(point.setFromMatrixPosition(m[11]))
        end
          .set(-0.112, 0.051, -0.101)
          .applyAxisAngle(yAxis, c.azimuth)
          .applyAxisAngle(xAxis, c.pitch)
          .applyAxisAngle(yAxis, c.angle)
          .add(c)
        if (point.distanceTo(end) > handle) {
          handle = point.distanceTo(end)
          spot = { i, speed, outside, h, bite, handle }
        }
        if (p.tasting.biteAt === null || bite < 0.094 || bite >= 2.11) {
          dish = Math.max(dish, Math.abs(point.copy(v.dish).distanceTo(c) - 0.0127))
        }
        if (bite >= 0.97 && bite < 1.41) {
          relative(point.set(0, 0.061, 0.109).applyMatrix4(m[2]))
          end.set(0, 0.0909, -0.0431).applyAxisAngle(xAxis, c.pitch).applyAxisAngle(yAxis, c.angle).add(c)
          rim = Math.max(rim, point.distanceTo(end))
          assert.ok(Math.abs(v.slope - Math.tan(c.pitch)) < 1e-6)
          bends++
        }
      }
      assert.ok(!p.tasting)
      assert.equal(p.savours, 15)
      assert.equal(palate().at[r.index], shop)
      assert.equal(palate().count, r.index + 1)
      n++
    }
}
const load = tastingBook()
assert.deepEqual(load.at, palate().at)
assert.equal(load.count, 16)
assert.ok(!load.mark(recipes[15], 12345))
assert.ok(load.permanent)
stored = '[false,-1,"2",null,1.2,{}]'
assert.equal(tastingBook().count, 0)
stored = '[]]'
assert.equal(tastingBook().count, 0)
const privateTab = tastingBook(() => {
  throw new Error('blocked')
})
assert.ok(!privateTab.permanent)
assert.equal(privateTab.count, 0)
assert.ok(privateTab.mark(recipes[0], 10000))
assert.equal(privateTab.count, 1)
assert.ok(!privateTab.permanent)
console.log({
  articles: kitchen.size,
  sessions: n,
  frames,
  bends,
  hand: handle,
  jointLimit: (jointLimit * 180) / Math.PI,
  at: spot,
  rim,
  spill,
  dish,
  move,
  hot,
  triangles,
})
assert.ok(move < 0.053)
assert.ok(handle < 0.0001)
assert.ok(jointLimit < 1)
assert.ok(spill < 0)
assert.ok(dish < 1e-6 && rim < 1e-6)
