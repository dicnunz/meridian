import { contacts } from '../people/shell.js'
import { Matrix4, Vector3 } from 'three'
import { deerModel } from '../../../src/doe.js'
import { poseDeer } from '../../../src/deerGait.js'
import { ground, setHeightMap } from '../../../src/land.js'
import { surveyImage, archive, rawPacket } from '../../encode.js'
import assert from 'node:assert/strict'
globalThis.hideData = [...archive('deer'), rawPacket('fallow.bin')]
setHeightMap(surveyImage().rgba)
// Include grazing, a walk, a trot and a full leap over nonflat terrain.
// Check the continuous hide (material 15), excluding separate hair and
// accessories. The blended frame restores volume as in the vertex shader.
const type = Number(process.argv[3] ?? 0)
let failures = 0
for (let level of (process.argv[2] ?? '0,1,2').split(',').map(Number)) {
  const g = deerModel(type, level)
  const { position: P, tint: T, joint: J, secondary: S, tertiary: A } = g.attributes
  const m = Array.from({ length: 23 }, () => new Matrix4())
  let h = 0
  while (T.getW(h) === 15) h++
  const points = new Float32Array(3 * h)
  const temp = new Matrix4()
  const vector = new Vector3(),
    q = new Vector3(),
    axis = new Vector3()
  const actors = Array.from({ length: Number(process.env.POSES ?? 400) }, (_, i) => {
    const x = 24 + 67.19 * i,
      z = 71 + 19.53 * i
    let speed = i % 4 === 0 ? 0 : i % 4 === 1 ? 0.932 : i % 4 === 2 ? 2.83 : 6.24
    const size = type === 0 ? 1.04 : type === 1 ? 0.962 : 0.635
    const t = i * 0.4195
    return {
      x,
      y: ground(x, z),
      z,
      speed: speed * size,
      yaw: i * 0.17,
      size,
      seed: 0.664,
      t,
      phase: 0.1397 * i,
      attention: 0,
      alarm: speed > 2 ? 1 : 0,
      feed: i % 7 === 0 ? 0.2 : 1,
      turn: Math.sin(0.939 * i) * 0.843,
    }
  })
  let errors = 0
  for (let [i, a] of actors.entries()) {
    poseDeer(m, a, a.t)
    for (let k = 0; k < h; k++) {
      const j = J.getX(k),
        j1 = S.getX(k),
        j2 = A.getX(k)
      const w = S.getY(k),
        e = A.getY(k)
      const x = m[j].elements,
        y = m[j1].elements,
        z = m[j2].elements
      for (let v = 0; v < 16; v++) temp.elements[v] = (1 - w - e) * x[v] + w * y[v] + e * z[v]
      q.fromBufferAttribute(P, k).applyMatrix4(temp)
      if ((j === 1 || j === 2) && w > 0 && w < 1) {
        const v = j === 1 ? [0, 0.791, 0.344] : [0, 1.312, 0.621]
        vector.fromBufferAttribute(P, k).sub(axis.fromArray(v))
        const len = vector.length()
        vector.applyMatrix4(temp).sub(axis.setFromMatrixPosition(temp))
        const gain = Math.max(0, Math.min(0.652, len / Math.max(0.001, vector.length()) - 1))
        q.addScaledVector(vector, gain * 0.713 * (1 - e))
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
