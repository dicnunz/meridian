import assert from 'node:assert/strict'
import { setHeightMap, ground } from '../../src/land.js'
import { readFileSync } from 'node:fs'
import { fairFloor, fairBlock } from '../../src/peach/concourse.js'
import { sundayWalks, invitations } from '../../src/peach/sunday.js'
import { rideState, rideView } from '../../src/peach/riding.js'
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
import { Box3, Ray } from 'three'
import { Forge } from '../../src/peach/iron.js'
import { bigTop } from '../../src/peach/circus.js'
// Build a small hierarchy out of the *shipped* cloth and support triangles.
// Probe to the actor, not the camera target. These may be metres apart.
function split(triangles) {
  const box = new Box3()
  for (let t of triangles) box.union(t.box)
  if (triangles.length <= 12) return { box, triangles }
  const size = box.getSize(new Vector3())
  const axis = size.x > size.y ? (size.x > size.z ? 'x' : 'z') : size.y > size.z ? 'y' : 'z'
  const order = triangles.sort((a, b) => a.p[axis] - b.p[axis])
  const h = order.length >> 1
  return { box, left: split(order.slice(0, h)), right: split(order.slice(h)) }
}
function index(level) {
  const triangles = []
  bigTop((name, fn) => {
    if (name === 'trapeze') return
    let F = new Forge(level)
    fn(F)
    const g = F.build(),
      v = g.attributes.position,
      i = g.index.array
    const points = Array.from({ length: v.count }, (_, j) => new Vector3(v.getX(j), v.getY(j), v.getZ(j)))
    for (let k = 0; k < i.length; k += 3) {
      const a = points[i[k]],
        b = points[i[k + 1]],
        c = points[i[k + 2]]
      const box = new Box3().setFromPoints([a, b, c])
      triangles.push({ name, a, b, c, box, p: box.getCenter(new Vector3()) })
    }
  })
  return split(triangles)
}
const ray = new Ray(),
  hit = new Vector3()
function clips(node, range) {
  if (!ray.intersectsBox(node.box)) return
  if (node.triangles) {
    for (let t of node.triangles) {
      if (ray.intersectTriangle(t.a, t.b, t.c, false, hit) && hit.distanceToSquared(ray.origin) < range)
        return t.name
    }
    return
  }
  return clips(node.left, range) || clips(node.right, range)
}
const tally = {},
  samples = {}
const shapes = [0, 1, 2].map(index)
let rays = 0
function checkView(t, q, goal, point) {
  for (let view = 0; view < 5; view++) {
    const { eye } = acrobatView({ view, clock: t }, q)
    ray.origin.set(tent.z - eye.z, eye.y - tent.y, eye.x - tent.x)
    ray.direction.set(...goal).sub(ray.origin)
    let dist = ray.direction.length()
    ray.direction.normalize()
    for (let level = 0; level < 3; level++) {
      const test = clips(shapes[level], (dist - 0.091) ** 2)
      rays++
      if (test) {
        const key = [view, test, point, level].join('.')
        tally[key] = (tally[key] || 0) + 1
        samples[key] ??= [+t.toFixed(4), ...hit.toArray().map((x) => +x.toFixed(3))]
      }
    }
  }
}
import { Matrix4, Vector3 } from 'three'
import { stride, trapeze, air, grab, recital, acrobatView } from '../../src/peach/trapeze.js'
import { grandstand, flyerPose } from '../../src/peach/comet.js'
import { common, tent } from '../../src/peach/bearings.js'
const { hypot, min, max, abs } = Math
const bones = Array.from({ length: 15 }, () => new Matrix4())
let body = { scale: new Vector3(1, 1, 1), userData: { joints: bones } }
let hold = 0,
  foot = 1e6,
  face = 1e6,
  palm = 1e6,
  when = [],
  lower = 1e6,
  speed = 0,
  frame = 0,
  delta = 0
const place = (q, i, x = 0, y = 0, z = 0) => {
  const t = new Vector3(x, y, z).applyMatrix4(bones[i])
  return [q.x + t.z, q.y + t.y - 0.957, -t.x]
}
const diff = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
let previous, prior
for (let j = -260; j < recital * 520; j++) {
  let q = trapeze(j / 520)
  flyerPose(body, q)
  const head = place(q, 2, 0, 0.135, 0.021)
  const hands = [place(q, 11, 0, -0.059, 0), place(q, 14, 0, -0.059, 0)]
  const m = [-1, 1].map((sign) => grab(q, sign))
  const d = (pos) => min(...m.map((b) => hypot(b.x - pos[0], b.y - pos[1], max(0, abs(pos[2]) - 0.66))))
  const poses = bones.map((b, j) => place(q, j))
  if (j % 4 === 0) {
    checkView(j / 520, q, poses[0], 'hip')
    checkView(j / 520, q, head, 'head')
  }
  for (let [i, a, d] of [
    [3, 0.437, 0.43],
    [6, 0.437, 0.43],
    [9, 0.305, 0.26],
    [12, 0.305, 0.26],
  ]) {
    assert(abs(diff(poses[i], poses[i + 1]) - a) < 1e-6)
    assert(abs(diff(poses[i + 1], poses[i + 2]) - d) < 1e-6)
  }
  poses.push(head, ...hands, place(q, 5, 0, -0.033, 0.211), place(q, 8, 0, -0.033, 0.211))
  lower = min(lower, ...poses.map((a) => a[1]))
  let near = d(head)
  if (near < face) {
    face = near
    when[0] = [j / 520, q.number, q.u]
  }
  if (!q.flight) {
    for (let t of hands) hold = max(hold, d(t))
  } else {
    let h = min(...hands.map(d))
    if (q.u > 0.14 && q.u < 0.86 && h < palm) {
      palm = h
      when[1] = [j / 520, q.number, q.u]
    }
    const f = min(d(poses[18]), d(poses[19]))
    if (f < foot) {
      foot = f
      when[2] = [j / 520, q.number, q.u]
    }
  }
  if (previous)
    for (let i = 0; i < poses.length; i++) {
      const step = diff(poses[i], previous[i]) * 520
      if (step > speed) {
        speed = step
        when[3] = [j / 520, q.number, q.u, i]
      }
    }
  const rot = bones.flatMap((b) => b.elements)
  if (prior)
    for (let i = 0; i < rot.length; i++) {
      if (abs(rot[i] - prior[i]) > delta) {
        delta = abs(rot[i] - prior[i])
        when[4] = [j / 520, q.number, q.u, i >> 4, i % 16]
      }
    }
  previous = poses
  prior = rot
  frame++
}
console.log({ face, foot, palm, lower, hold, speed, delta, frame, when, crowd: grandstand().length })
console.log({ rays, tally, samples })
assert(hold < 0.00001)
assert(face > 0.3 && foot > 0.273 && lower > 4 && palm > 0.079)
assert(speed < 28 && delta < 0.19)
let inside = 0,
  entry = 0
for (let j = -58; j <= 58; j++) {
  const z = tent.z + common.z + j * 0.015
  let last = 0
  for (let i = 0; i <= 246; i++) {
    const x = tent.x + common.x + 18.02 - i * 0.045
    const floor = fairFloor(x, z, ground(x, z))
    if (last) assert(abs(last - floor) < 0.178)
    last = floor
    assert(!fairBlock(x, floor + 1.72, z, 0.292), 'blocked ' + i + ' ' + j)
    inside++
  }
  assert(fairBlock(tent.x + common.x + 6.31, 112.003, z, 0.286))
}
const { paths, village } = sundayWalks()
for (let q of paths)
  for (let d = 0; d < q.total; d += 0.036)
    for (let w of [-0.524, 0, 0.524]) {
      const { x, z } = q.point(d, w),
        y = ground(x, z)
      assert(!fairBlock(x, y + 1.72, z, 0.369), 'walking into obstacle ' + [x, z])
      entry++
    }
for (let q of invitations) assert(!fairBlock(q.x, 112, q.z, 0.362))
for (let n = -11; n <= 11; n++) {
  const t = n * stride
  for (let adjust of [-air / 2, air / 2]) {
    const at = t + adjust,
      h = 1 / 2600
    const a = trapeze(at - h),
      b = trapeze(at),
      c = trapeze(at + h)
    for (let key of ['x', 'y', 'left', 'right']) {
      assert(abs(2 * b[key] - a[key] - c[key]) / h < 0.006, key)
    }
  }
  for (let reduce of [false, true]) {
    const c = rideState(2, t, reduce)
    assert(c.paused === reduce)
    c.advance(-1)
    assert(abs(c.clock - t + stride) < 1e-6)
    c.advance(1)
    assert(abs(c.clock - t) < 1e-6)
    for (let i = 0; i < 5; i++) {
      c.select(i)
      const frame = rideView(c, 0.7)
      assert(Number.isFinite(frame.yaw) && Number.isFinite(frame.pitch) && frame.fov > 31)
    }
  }
}
console.log({ inside, entry, paths: paths.length, walkers: village.length })
assert.deepEqual(tally, {})
