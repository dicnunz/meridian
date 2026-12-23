// Bake tight shadows between the cotton ribs, glove seams and their
// own metalwork. The cockpit shadow map still supplies direct light.
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Matrix4, Vector3 } from 'three'
import assert from 'node:assert/strict'
import { drivingGear } from '../../../src/gloves.js'
import { helmWheel } from '../marine/wheel.js'
import { throttle } from '../marine/bridge.js'
import { wheel } from '../../../src/motors/cabin/controls.js'
import { Panels, spec, stow } from '../../../src/motors/cabin/trim.js'
import { cabinRig, driverPose, hub, tilt } from '../../../src/grip.js'
import { shoePose } from '../../../src/pedals.js'
import { helmHub, helmTilt, steerAngle, deckRig, wheelPose } from '../../../src/helmPose.js'
import { swivelTurn, swivelAt } from '../../../src/valley/keel/pattern.js'

const samples = Number(process.argv[3] || 384)
const dir = mkdtempSync(join(tmpdir(), 'meridian-hide-'))
const exe = join(dir, 'trace')
const a = new Vector3(),
  b = new Vector3()
const hash = (buf) => createHash('sha256').update(buf).digest('hex')
const packed = (v) => Buffer.from(v.buffer, v.byteOffset, v.byteLength)
const turn = (angle, roll, position) =>
  new Matrix4()
    .makeRotationX(angle)
    .multiply(new Matrix4().makeRotationZ(roll))
    .setPosition(...position)
function pose(marine, steer, released) {
  const compact = marine ? [helmWheel(), throttle()] : []
  if (!marine) {
    const B = new Panels()
    wheel(B, spec(5))
    compact.push(stow(B))
  }
  const cast = marine
    ? [turn(helmTilt, steerAngle(steer), helmHub), turn(swivelTurn(steer), 0, swivelAt)]
    : [turn(tilt, -1.21 * steer, hub)]
  const hold = released ? 0.19 : 1
  let rig
  if (marine) {
    rig = deckRig()
    wheelPose(rig, steer, steer, hold, hold)
  } else {
    const seats = [cabinRig(), cabinRig()]
    for (const [i, g] of seats.entries()) {
      const s = 2 * i - 1
      driverPose(g, s, steer, hold)
      shoePose(g, s, 0, 0.293)
    }
    rig = [...seats.flat(), new Matrix4()]
  }
  const base = drivingGear(marine)
  const skin = base.attributes.position.count
  const meshes = [base, ...compact]
  const count = meshes.reduce((s, g) => s + g.attributes.position.count, 0)
  const seq = meshes.reduce((s, g) => s + g.index.count, 0)
  const positions = new Float32Array(count * 3),
    normals = new Float32Array(count * 3),
    indices = new Uint32Array(seq)
  let cursor = 0,
    index = 0
  for (const [i, g] of meshes.entries()) {
    const v = g.attributes
    for (let j = 0; j < v.position.count; j++) {
      const M = i ? cast[i - 1] : rig[v.joint.getX(j)]
      a.fromBufferAttribute(v.position, j)
      b.fromBufferAttribute(v.normal, j)
      if (v.flex && released) {
        a.x += v.flex.getX(j)
        a.z += v.flex.getY(j)
        b.x += v.flex.getZ(j)
        b.z += v.flex.getW(j)
      }
      a.applyMatrix4(M).toArray(positions, 3 * (j + cursor))
      b.transformDirection(M).toArray(normals, 3 * (j + cursor))
    }
    for (const id of g.index.array) indices[index++] = cursor + id
    cursor += v.position.count
  }
  assert.equal(index, seq)
  assert(positions.every(Number.isFinite) && normals.every(Number.isFinite))
  const input = Buffer.concat([new Uint32Array([count, seq / 3]), positions, normals, indices].map(packed))
  const result = execFileSync(exe, [String(samples), String(skin)], { input })
  assert.equal(result.length, skin)
  const ref = Buffer.from(result).sort(),
    median = ref[skin >>> 1]
  const low = ref[Math.floor(skin * 0.1)],
    top = ref[Math.floor(skin * 0.95)]
  console.log(marine ? 'sea' : 'road', steer, hold, skin, low, median, top)
  assert(low < median && median < top)
  return result
}
try {
  execFileSync('g++', [
    '-O3',
    '-fopenmp',
    '-Wall',
    '-Wextra',
    '-std=c++20',
    '-I' + (process.env.EMBREE_INCLUDE || '/tmp/meridian-embree/usr/include'),
    'tools/valley/marine/fringe.cpp',
    '-o',
    exe,
    '-l:libembree4.so.4',
  ])
  const pieces = []
  for (const marine of [false, true]) {
    const poses = [
      pose(marine, 0, false),
      pose(marine, -1, false),
      pose(marine, 1, false),
      pose(marine, 0, true),
    ]
    const n = poses[0].length
    const data = Buffer.alloc(4 * n)
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) data[4 * i + k] = poses[k][i]
    }
    pieces.push(data)
  }
  const out = Buffer.concat([
    packed(new Uint32Array([0x7412579, ...pieces.map((p) => p.length / 4)])),
    ...pieces,
  ])
  console.log(out.length, hash(out), samples * pieces.reduce((n, p) => n + p.length, 0))
  if (process.argv[2]) writeFileSync(process.argv[2], out)
} finally {
  try {
    unlinkSync(exe)
  } catch {}
  rmdirSync(dir)
}
