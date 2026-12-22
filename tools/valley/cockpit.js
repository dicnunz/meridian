// CPU-only counterpart to the WebGL manoeuvre and instrument tests.
// Check the exact worker buffers, ambient tables, motion limits and the
// triangle clip against an independent signed-plane test in clip space.
import assert from 'node:assert/strict'
import { PerspectiveCamera, Matrix4, Vector3, Euler, Quaternion } from 'three'
import {
  prepareCabins,
  receiveCabin,
  interiorStock,
  interiorCount,
} from '../../src/motors/cabin/assembly.js'
import { cone } from '../../src/motors/cabin/crop.js'
import { gaugeData, arc, rpmRange, kmRange } from '../../src/motors/cabin/instruments.js'
import { loadCargo, unloadCargo } from '../../src/cargo.js'
import { fleet } from '../../src/motors/tuning.js'
import { chassis } from '../../src/powertrain.js'
import { rng } from '../../src/land.js'
import { rawPacket } from '../encode.js'
import { drivingGear } from '../../src/gloves.js'
import { driverPose, cabinRig } from '../../src/grip.js'
import { shoePose } from '../../src/pedals.js'
const random = rng(445052)
const rounds = Number(process.argv[2]) || 216
const data = { cars: 0, wire: 0, ambient: 0, visibilityTrials: 0, skipped: 0, direct: 0, handPoses: 0 }
const camera = new PerspectiveCamera(63, 1.778, 0.1, 86001)
const root = new Matrix4(),
  vp = new Matrix4()
const point = new Vector3(),
  q = new Quaternion(),
  one = new Vector3(1, 1, 1)
function planes(v, x, y, z) {
  const px = x * v[0] + y * v[4] + z * v[8] + v[12]
  const py = x * v[1] + y * v[5] + z * v[9] + v[13]
  const w = x * v[3] + y * v[7] + z * v[11] + v[15]
  return [w + px, w - px, w + py, w - py]
}
// Resolve any triangles spanning two or more clip planes by
// Sutherland-Hodgman clipping to the four side planes of the camera.
function entirelyOutside(d, idx, i, m) {
  let points = []
  for (let k = 0; k < 3; k++) {
    const o = idx[i + k] * 3
    points.push(planes(m, d[o], d[o + 1], d[o + 2]))
  }
  for (let j = 0; j < 4; j++) {
    const out = []
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length]
      if (a[j] >= 0) out.push(a)
      if (a[j] < 0 !== b[j] < 0) {
        const t = a[j] / (a[j] - b[j])
        out.push(a.map((x, k) => x + (b[k] - x) * t))
      }
    }
    if (out.length === 0) return true
    points = out
  }
  return false
}
function prove(g, model) {
  const { position } = g.attributes,
    xyz = position.array
  const masks = new Uint8Array(position.count)
  const idx = g.index.array
  for (let k = 0; k < rounds; k++) {
    const f = k === 0
    const aspect = f ? 16 / 9 : 0.34 + random() * 2.42
    camera.aspect = aspect
    camera.fov = f ? 63 : 21 + random() * 71
    if (k % 7 === 2) camera.setViewOffset(1920, 1080, 120, 136, 1340, 783)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    point.set((random() - 0.5) * 0.082, (random() - 0.5) * 0.052, (random() - 0.5) * 0.092)
    q.setFromEuler(
      new Euler(random() * 0.31 - 0.154, (random() - 0.5) * 62.8, (random() - 0.5) * 0.21, 'YXZ'),
    )
    root.compose(point, q, one)
    const excursion = k % 4 === 0 ? 1 : 0.16
    const pitch = f ? -0.092 : -0.13 + (random() - 0.5) * 2.5 * excursion
    const yaw = f ? 0 : (random() - 0.5) * 2.94 * excursion
    camera.rotation.set(pitch, yaw, (random() - 0.5) * 0.029, 'YXZ')
    camera.quaternion.premultiply(q)
    camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(root)
    const end = g.userData.sectors[cone(camera, root)]
    data.visibilityTrials++
    if (f) {
      data.direct += 1 - end / idx.length
      assert(end / idx.length < 0.7)
    }
    if (end === idx.length) continue
    data.skipped += (idx.length - end) / 3
    const m = vp.elements
    for (let j = 0, i = 0; j < position.count; j++, i += 3) {
      const x = xyz[i],
        y = xyz[i + 1],
        z = xyz[i + 2]
      const a = x * m[0] + y * m[4] + z * m[8] + m[12]
      const b = x * m[1] + y * m[5] + z * m[9] + m[13]
      const w = x * m[3] + y * m[7] + z * m[11] + m[15]
      masks[j] = (a < -w ? 1 : 0) | (a > w ? 2 : 0) | (b < -w ? 4 : 0) | (b > w ? 8 : 0)
    }
    for (let i = end; i < idx.length; i += 3) {
      if (masks[idx[i]] & masks[idx[i + 1]] & masks[idx[i + 2]]) continue
      assert(entirelyOutside(xyz, idx, i, m), 'Car ' + model + ' culled a visible triangle at frame ' + k)
    }
  }
}
function hands() {
  const g = drivingGear()
  const arm = cabinRig()
  const v = g.attributes.joint
  for (let i = 0; i < v.count; i++)
    assert(v.array[i] >= 0 && v.array[i] <= 12 && Number.isInteger(v.array[i]))
  for (let i = -512; i <= 512; i++)
    for (let side of [-1, 1]) {
      driverPose(arm, side, i / 512)
      shoePose(arm, side, random(), random())
      for (let m of arm) {
        assert(m.elements.every(Number.isFinite))
        assert(Math.abs(m.determinant()) > 0.01)
      }
      data.handPoses++
    }
}
globalThis.cabinLight = rawPacket('cabin.bin')
for (let set of prepareCabins()) {
  const { shipment, transfer, bytes } = loadCargo(set)
  const id = set[0][2]
  data.wire += bytes
  const copy = structuredClone(shipment, { transfer })
  receiveCabin(unloadCargo(copy))
  const parts = interiorStock(id)
  assert.equal(parts.length, 4)
  for (let [i, g] of parts.entries()) {
    const count = g.attributes.position.count
    assert(g.index.array.every((n) => n < count))
    for (let [k, a] of Object.entries(g.attributes)) {
      assert.equal(a.count, count, k)
      assert(a.array.every(Number.isFinite))
    }
    if (i < 2) {
      const values = g.attributes.occlusion.array
      assert(values.some((v) => v < 55) && values.some((v) => v > 170))
      data.ambient += values.length
    }
  }
  assert(kmRange(id) >= chassis[id][0] * 3.6)
  assert(rpmRange(id) >= fleet[id].limit * 1.023)
  assert(arc(0) > arc(0.5) && arc(0.5) > arc(1))
  const dial = gaugeData(id)
  assert(dial.offset - dial.r >= 40)
  prove(parts[0], id)
  data.cars++
}
hands()
assert.equal(interiorCount(), 8)
assert.equal(data.cars, 8)
data.direct = +((100 * data.direct) / 8).toFixed(3)
console.log(data)
