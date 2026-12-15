import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Vector3, Matrix4, Ray } from 'three'
import { setHeightMap } from '../src/land.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { schedule, headway, fleet, atRail, tramAt } from '../src/borough/line.js'
import { cable } from '../src/borough/lakeside/contact.js'
import {
  part,
  pieces,
  porch,
  tramRig,
  carFromWorld,
  leafTravel,
  pocket,
  railFloor,
} from '../src/borough/lakeside/carriage.js'
import { fleetMeshes, salonSheet } from '../src/borough/lakeside/model.js'
import { knobAt, motorDesk } from '../src/borough/lakeside/controls.js'
import { hollis } from './lighting/hollis.js'
import { bell } from '../src/bell/survey.js'
setHeightMap(readFileSync(process.argv[2]))
const { min, max, abs, hypot } = Math
const dir = mkdtempSync(join(tmpdir(), 'hollis-'))
const stamp = JSON.parse(readFileSync(new URL('lighting/hollis.json', import.meta.url)))
try {
  assert.deepEqual(
    hollis(dir),
    stamp,
    'The car body has changed. Bake and inspect the indirect light again.',
  )
} finally {
  rmSync(dir, { force: true, recursive: true })
}
const shipped = loadCargo(fleetMeshes())
const parts = unloadCargo(structuredClone(shipped.shipment, { transfer: shipped.transfer }))
const wires = cable(),
  rig = tramRig()
const invert = new Matrix4(),
  v = new Vector3()
const checks = parts.map(([g, , tag], k) => {
  assert.deepEqual(tag, { surface: 'hollis', tier: k })
  const a = g.attributes,
    n = a.position.count,
    triangles = g.index.count / 3
  for (let f of Object.values(a)) {
    assert.equal(f.count, n)
    assert.ok(f.array.every(Number.isFinite))
  }
  assert.ok(g.index.array.every((x) => x < n))
  const layers = new Set(a.wheelhouse.array)
  assert.ok(a.wheelhouse.array.every((x) => x < pieces))
  if (k === 3 || k === 2) assert.equal(layers.size, pieces)
  if (k === 4) assert.deepEqual(layers, new Set([0, part.door, part.door + 1]))
  let mapped = 0
  for (let i = 0; i < n; i++) {
    const u = a.radiosity.getX(i),
      v = a.radiosity.getY(i)
    if (u === 0 && v === 0) continue
    assert.ok(k === 3 && u > 0 && u < 2 * salonSheet.w && v > 0 && v < 2 * salonSheet.h)
    mapped++
  }
  if (k === 3) assert.equal(stamp.faces, triangles / 2)
  if (k === 3) assert.ok(mapped > n * 0.34)
  return { k, n, triangles, mapped }
})
console.table(checks)
console.log(shipped.bytes, 'bytes')
assert.ok(shipped.bytes < 28 * 1024 * 1024)
function clearance(g, e, checkGlass = false) {
  const p = rig.update(e, wires, 0.81, 0)
  const inv = invert.copy(p.matrix).invert()
  const transforms = rig.frames.map((m) => new Matrix4().multiplyMatrices(inv, m))
  const rays = []
  for (let s of [-1, 1])
    for (let delta of [-0.203, 0, 0.203]) {
      for (let y of [railFloor + 0.161, 1.392, 1.768, 2.016, 2.5]) {
        rays.push(new Ray(new Vector3(-1.6, y, s * porch + delta), new Vector3(1, 0, 0)))
      }
    }
  const ix = g.index.array,
    a = g.attributes
  const verts = Array.from({ length: a.position.count }, (_, i) =>
    new Vector3().fromBufferAttribute(a.position, i).applyMatrix4(transforms[a.wheelhouse.getX(i)]),
  )
  const hit = new Vector3()
  let clear = Infinity,
    cap = 0
  for (let i = 0; i < ix.length; i += 3) {
    const u = verts[ix[i]],
      v = verts[ix[i + 1]],
      w = verts[ix[i + 2]]
    cap = max(cap, u.distanceTo({ x: 0, y: 2.036, z: 0 }))
    if (u.x > 0 && v.x > 0 && w.x > 0) continue
    if (max(abs(u.z), abs(v.z), abs(w.z)) < porch - 0.24) continue
    for (let ray of rays) if (ray.intersectTriangle(u, v, w, false, hit)) clear = min(clear, hit.x + 1.6)
  }
  assert.ok(cap < 7.541)
  if (e.door > 0.99) assert.ok(clear > 1.13, 'Door blocked ' + clear)
  return { clear, cap }
}
for (let k of [1, 2, 3, 4]) {
  const open = clearance(parts[k][0], tramAt(4))
  console.log(k, 'open passage', open)
  const shut = clearance(parts[k][0], tramAt(0))
  assert.ok(shut.clear < 0.53)
}
let throttle = 0,
  force = 0,
  travel = 0,
  spacing = Infinity,
  extension = 0
let prev
for (let t = -0.05; t < schedule.period + 0.05; t += 0.0131) {
  const e = tramAt(t)
  const p = rig.update(e, wires, 0.81, 0)
  if (t < headway)
    for (let i = 0; i < fleet; i++) {
      let u = atRail(tramAt(t, i).s).p,
        w = atRail(tramAt(t, (i + 1) % fleet).s).p
      spacing = min(spacing, hypot(u[0] - w[0], u[1] - w[1]))
    }
  function target(power) {
    const [x, y, z] = knobAt(rig.frames, power)
    return carFromWorld(p, bell.x + x, y, bell.z + z)
  }
  const left = target(true),
    right = target(false)
  if (prev)
    throttle = max(throttle, v.copy(left).distanceTo(prev.left), v.copy(right).distanceTo(prev.right))
  for (let h of [left, right]) {
    const span = hypot(abs(h.x - motorDesk.x) - 0.171, h.y - (railFloor + 1.339), h.z - motorDesk.z)
    extension = max(extension, span)
  }
  if (prev) force = max(force, abs(p.braking - prev.force))
  prev = { left, right, force: p.braking }
  if (e.velocity > 1e-4) assert.equal(e.door, 0)
  travel = max(travel, leafTravel(e.door) * pocket)
}
console.log({ throttle, force, travel, spacing, extension })
assert.ok(spacing > 208 && travel > 0.57 && throttle < 0.017 && force < 0.103 && extension < 0.65)
