import { contacts } from '../people/shell.js'
import { Matrix4, Vector3 } from 'three'
import { packed } from '../../../src/hounds/packing.js'
import { pose } from '../../../src/hounds/stride.js'
import { ground, setHeightMap } from '../../../src/land.js'
import { heel, resident } from '../../../src/hounds/neighbours.js'
import { surveyImage, archive, rawPacket } from '../../encode.js'
import assert from 'node:assert/strict'
globalThis.houndData = [...archive('hounds'), rawPacket('stifle.bin')]
setHeightMap(surveyImage().rgba)
// Walk, trot and sniff on uneven terrain. Evaluate the packed rest
// surface as sent from the async mesh job through the renderer.
const type = Number(process.argv[3] ?? 0)
let failures = 0
for (let level of (process.argv[2] ?? '0,1,2').split(',').map(Number)) {
  const g = packed(type, level)
  const { position: P, tint: T, joint: J, secondary: S } = g.attributes
  const m = Array.from({ length: 30 }, () => new Matrix4())
  let h = 0
  while (T.getW(h) === 1) h++
  const points = new Float32Array(3 * h)
  const temp = new Matrix4()
  const vector = new Vector3(),
    q = new Vector3(),
    axis = new Vector3()
  const actors = Array.from({ length: Number(process.env.POSES ?? 144) }, (_, i) => {
    const x = 24 + 67.19 * i,
      z = 71 + 19.53 * i
    const a = resident(i)
    a.shape = type
    const speed = [0, 0.413, 1.047, 1.38, 1.748, 2.226][i % 6]
    const t = i * 0.4195
    const q = heel(a, t, { x, z, angle: i * 0.23 }, speed, ground)
    q.t = t
    return q
  })
  let errors = 0
  for (let [i, a] of actors.entries()) {
    pose(m, a, a.t)
    assert(m.every((matrix) => matrix.elements.every(Number.isFinite)))
    for (let k = 0; k < h; k++) {
      const j = J.getX(k),
        j1 = S.getX(k),
        j2 = S.getZ(k)
      const w = S.getY(k) / 255,
        e = S.getW(k) / 255
      const x = m[j].elements,
        y = m[j1].elements,
        z = m[j2].elements
      for (let v = 0; v < 16; v++) temp.elements[v] = (1 - w - e) * x[v] + w * y[v] + e * z[v]
      q.fromBufferAttribute(P, k).applyMatrix4(temp)
      if ((j === 0 || j === 2) && w > 0 && w < 1) {
        const v = j === 2 ? [0, 0.48, 0.218] : [0, 0.449, -0.141]
        vector.fromBufferAttribute(P, k).sub(axis.fromArray(v))
        const len = vector.length()
        vector.applyMatrix4(temp).sub(axis.setFromMatrixPosition(temp))
        const gain = Math.max(0, Math.min(0.57, len / Math.max(0.001, vector.length()) - 1))
        q.addScaledVector(vector, gain * 0.718 * (1 - e))
      }
      q.toArray(points, 3 * k)
    }
    const { pairs, collisions, example } = contacts(g, points, (k) => (k < h ? 1 : 0), 0, true)
    if (collisions)
      console.log(
        i,
        a.speed.toFixed(2),
        pairs,
        collisions,
        example
          .map((k) =>
            vector
              .fromBufferAttribute(P, k)
              .toArray()
              .map((x) => x.toFixed(3))
              .join('/'),
          )
          .join(' '),
      )
    errors += collisions
  }
  console.log(level, type, actors.length, errors)
  failures += errors
}
assert.equal(failures, 0)
