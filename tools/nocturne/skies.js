import { strict as assert } from 'node:assert'
import { Matrix4, Quaternion, Euler, Vector3 } from 'three'
import { surveyWorld } from '../outingSetup.js'
import { terraces } from '../../src/borough/guides/gardens.js'
import { airspace, nightProgram } from '../../src/nocturne/venues.js'
import { crossing } from '../../src/nocturne/crossing.js'
import { medusae } from '../../src/nocturne/medusae.js'
import { duration } from '../../src/nocturne/fleet.js'
import { flightPath } from '../../src/nocturne/pitch.js'
import { airframe, disks } from '../../src/nocturne/hull.js'
import { measure } from './measure.js'
import { bell } from '../../src/bell/survey.js'

const { min, max, cos, sin, hypot } = Math
const city = surveyWorld(process.argv[2], process.argv[3] || null)
const shows = terraces.map(airspace)
assert.equal(shows.length, 2)
assert.equal(nightProgram(20, 0, 0), 1)
assert.equal(nightProgram(13, 1, 0), 0)
assert.equal(nightProgram(21, 0, 0.86), 0)
assert.equal(nightProgram(0, 0, 0), 0)
const airframes = [airframe(false), airframe(true), disks()]
let span = 0
for (const part of airframes) {
  const p = part.attributes.position
  assert.equal(p.count, part.attributes.tint.count)
  assert.equal(p.count, part.attributes.uv.count)
  assert(part.index.count % 3 === 0)
  for (let i = 0; i < p.count; i++) span = max(span, hypot(p.getX(i), p.getY(i), p.getZ(i)))
}
assert(span < 0.378)
console.log('Enclosing radius', span, 'm')
const turn = process.argv.includes('--full') ? 24 : 6
let last
for (const [id, show] of shows.entries()) {
  const rig = [crossing, medusae][id]()
  const { x, y, z, tilt, yaw, scale } = show
  const plot = flightPath(rig, show)
  const transform = new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(tilt, -yaw, 0, 'YXZ')),
    new Vector3(scale, scale, scale),
  )
  const world = new Vector3()
  const points = new Float32Array(rig.positions.length)
  function toWorld(t) {
    const local = rig.step(t)
    // Preserve metre differentials in a local origin.
    for (let i = 0; i < points.length; i += 3) {
      const u = local[i] * scale,
        v = local[i + 1] * scale,
        w = local[i + 2] * scale
      const d = v * sin(tilt) + w * cos(tilt)
      points[i] = u * cos(yaw) - d * sin(yaw)
      points[i + 1] = v * cos(tilt) - w * sin(tilt)
      points[i + 2] = u * sin(yaw) + d * cos(yaw)
    }
    return points
  }
  const data = measure({ size: rig.size, step: toWorld }, duration, turn, 1.58)
  console.log(show.name, data)
  assert.equal(data.severe, 0)
  assert.equal(data.pairsUnder105cm, 0)
  assert(data.nearest > 1.2 && data.nearest > span * 2 + 0.442)
  assert(data.radius < 149 * scale)
  assert(data.maxSpeed < 14.43 && data.maxAccel < 4.03)
  if (last) assert(hypot(last.x - x, last.y - y, last.z - z) > last.radius + data.radius + 180)
  last = { x, y, z, radius: data.radius }
  const [lx, ly, lz, hx, hy, hz] = data.extent
  const floor = y + ly
  assert(y + hy < 640)
  let top = bell.top,
    roofs = 0
  for (const b of city.stock) {
    const h = b.ring.map((p) => p[0] + bell.x - x)
    const k = b.ring.map((p) => p[1] + bell.z - z)
    if (max(...h) < lx - 17 || min(...h) > hx + 17 || max(...k) < lz - 17 || min(...k) > hz + 17) continue
    top = max(top, b.top)
    roofs++
  }
  const buffer = floor - top
  console.log(
    'World limits',
    floor,
    y + hy,
    'm above datum, survey includes',
    roofs,
    'blocks, roof clearance',
    buffer,
  )
  assert(roofs > 5 && buffer > 33)
  let lean = 0,
    checks = 0
  for (let t of [0, 0.0125, 3.7, 13.52, 21, 47, 120.93, 243.33, 279.31, 357, 419.123]) {
    const q = rig.step(t)
    const next = rig.step(t + duration, new Float32Array(q.length))
    for (let k = 0; k < q.length; k++) assert(Math.abs(q[k] - next[k]) < 0.00002)
    plot.load(t)
    let chosen = Math.floor(t * 67) % rig.size
    const eye = show.point(...q.subarray(chosen * 3, chosen * 3 + 3))
    const near = plot.near(eye, 26)
    assert.equal(near[0], chosen)
    let last = -1
    for (let index of near) {
      const pose = plot.pose(index)
      assert(pose.d2 >= last)
      last = pose.d2
      assert(pose.liftY > 4.83)
      lean = max(lean, Math.atan2(hypot(pose.liftX, pose.liftZ), pose.liftY))
      world.fromArray(q, index * 3).applyMatrix4(transform)
      assert(world.distanceTo(pose) < 0.00001)
      const d = hypot(pose.x - eye.x, pose.y - eye.y, pose.z - eye.z)
      assert(d < 26.01)
      checks++
    }
  }
  assert(lean < 0.61)
  console.log(checks, 'bank checks, steepest', lean, 'radians, verified seven-minute seam')
}
