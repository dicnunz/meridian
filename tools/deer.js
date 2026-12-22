import { archive, rawPacket, surveyImage } from './encode.js'
import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { ground, hash, setHeightMap } from '../src/land.js'
import { meadows } from '../src/alder.js'
import { woodlot } from '../src/wild.js'
import { deerModel } from '../src/doe.js'
import { articular, legJoints, muzzle } from '../src/deerBones.js'
import { poseDeer, footing } from '../src/deerGait.js'
globalThis.hideData = [...archive('deer'), rawPacket('fallow.bin')]
setHeightMap(process.argv[2] ? fs.readFileSync(process.argv[2]) : surveyImage().rgba)
const { min, max, sin, cos, abs, PI } = Math
const glades = meadows.slice()
for (let i = 0; i < 192; i++)
  for (let j = 1; j < 191; j++) {
    const g = woodlot(i, j)
    if (g) glades.push(g)
  }
let triangles = 0
for (let i = 0; i < 3; i++)
  for (let level = 0; level < 3; level++) {
    const g = deerModel(i, level)
    triangles += g.index.count / 3
    for (const a of Object.values(g.attributes)) {
      for (const x of a.array) assert(Number.isFinite(x))
      assert.equal(a.count, g.attributes.position.count)
    }
    assert(g.index.array.every((i) => i < g.attributes.position.count))
    const s = g.attributes.secondary
    for (let k = 0; k < s.count; k++) {
      assert(s.getX(k) >= 0 && s.getX(k) < articular && s.getY(k) >= 0 && s.getY(k) <= 1)
    }
  }
const m = Array.from({ length: articular }, () => new T.Matrix4())
const v = new T.Vector3(),
  w = new T.Vector3()
let n = 0,
  low = 50,
  gap = 0,
  high = 0,
  lowest = 50,
  sole = 0,
  compression = 0,
  stretch = 0,
  touch = 0,
  footY = -8,
  chinY = 5
let normal = 0,
  legDiff = 0,
  flex = 0
for (const q of glades) {
  for (let i = 0; i < 56; i++) {
    const yaw = hash(i, q.i, 3667) * 2 * PI,
      c = cos(yaw),
      s = sin(yaw),
      size = 0.58 + 0.5 * hash(i, q.i, 77)
    const t = hash(i, q.i, 12342) * 774
    const x = q.x + q.w * 0.71 * c,
      z = q.z + q.h * 0.71 * s,
      y = ground(x, z)
    const speed =
      i < 14 ? 0 : i < 18 ? 0.428 : i % 5 === 2 ? 1.014 : i % 5 === 3 ? 2.865 : hash(i, q.i, 845) * 7
    const a = {
      x,
      z,
      y,
      size,
      yaw,
      phase: hash(i, q.i, 58),
      speed: speed * size,
      attention: 0,
      alarm: speed > 2 ? 1 : 0,
      turn: 1.33 * (hash(i, q.i, 12) * 2 - 1),
      seed: hash(i, q.i, 843),
      feed: i < 8 ? 1 : hash(i, q.i, 6),
    }
    const graze = poseDeer(m, a, t)
    const floor = (id, point) => {
      v.fromArray(point).applyMatrix4(m[id])
      return v.y + (y - ground(x + size * (c * v.x + s * v.z), z + size * (c * v.z - s * v.x))) / size
    }
    const nose = floor(2, muzzle)
    const chin = floor(6, [0, 1.056, 0.89])
    chinY = min(chinY, chin)
    lowest = min(lowest, nose)
    if (graze === 1) {
      low = min(low, nose)
      high = max(high, nose)
    }
    for (let k = 0; k < 4; k++) {
      const id = 7 + k * 4,
        bones = legJoints[k],
        ankle = bones[3]
      const { u, stance } = footing(k, speed, a.phase)
      const contact = floor(id + 3, ankle) - ankle[1]
      if (u < stance) touch = max(touch, abs(contact))
      const bottom = floor(id + 3, [ankle[0], 0.002, ankle[2] + 0.071])
      if (u < stance) sole = max(sole, abs(bottom))
      footY = max(footY, bottom)
      for (let j = 1; j <= 3; j++) {
        v.fromArray(bones[j]).applyMatrix4(m[id + j - 1])
        w.fromArray(bones[j]).applyMatrix4(m[id + j])
        gap = max(gap, v.distanceTo(w))
        const d = m[id + j - 1].determinant() - 1
        stretch = max(d, stretch)
        compression = min(d, compression)
        if (speed < 1) normal = max(d, normal)
        if (speed > 4 && d > 0.15) legDiff++
        if (!Number.isFinite(d)) throw Error('Limb error')
      }
    }
    n++
  }
}
console.log({
  triangles,
  glades: glades.length,
  n,
  low,
  high,
  lowest,
  chinY,
  gap,
  touch,
  sole,
  footY,
  stretch,
  compression,
  normal,
  legDiff,
})
assert(n > 94000 && gap < 0.000002 && touch < 0.000002)
assert(low > 0.026 && high < 0.117 && lowest > 0.018 && chinY > -0.006)
assert(stretch < 0.191 && normal < 0.094 && compression > -0.142 && sole < 0.022)
