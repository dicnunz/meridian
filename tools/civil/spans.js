// The close rail mesh is built from 1024 individual sections. Check
// the contact with its continuous distant faces at the longitude wrap
// and the loading gauge and bottom clearances on the moving front.
import assert from 'node:assert/strict'
import { Batch } from '../../src/batch.js'
import { C, R } from '../../src/land.js'
import { rings } from '../../src/viaduct.js'
import { spans } from '../../src/civil/soffit.js'
import { guideway, tower, underframe } from '../../src/guideway.js'
const { max, min, abs, hypot, sin, cos } = Math
let length = 0,
  ends = 0,
  seams = 0,
  curvature = 0,
  stationary = 0
for (const coarse of [false, true]) {
  const g = spans(coarse)
  const { position: p, uv, tint, spring, survey, livery } = g.attributes
  const n = coarse ? 128 : 256
  assert.equal(p.count, n * 16 * rings.length)
  assert.equal(g.index.count, p.count * 1.5)
  for (const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite))
  assert.equal(spring, survey)
  assert.equal(survey, livery)
  assert.equal(spring.count, p.count)
  assert(survey.array.every((v) => v === 0))
  const d = C / n
  const pitch = C / 1024
  for (let line = 0; line < 4; line++) {
    for (let i = 0; i < n; i++) {
      const x = (i - n / 2) * d
      const face = line * n + i
      length += d
      for (let j = 0; j < 4; j++) {
        const q = 16 * face + 4 * j
        const next = 16 * (line * n + ((i + 1) % n)) + 4 * j
        assert.equal(uv.getX(q), 0)
        assert.equal(uv.getX(q + 1), 1024 / n)
        assert(abs(uv.getX(q + 1) * pitch - d) < 1e-7)
        assert.equal(tint.getW(q), [22, 22, 21, 23][j])
        for (let k = 0; k < 4; k++) {
          const v = q + k
          assert(abs(p.getX(v) - (x + pitch * uv.getX(v))) < 0.002)
          assert(abs(rings[line] - p.getZ(v)) === 52)
          assert(p.getY(v) >= 1010.99 && p.getY(v) < 1046.51)
          stationary++
        }
        // Every pair of vertices along one end edge corresponds to
        // one on the neighbouring quad after the cylindrical bend.
        for (const [s, t] of [
          [1, 0],
          [2, 3],
        ]) {
          const x = p.getX(q + s) / R,
            a = p.getX(next + t) / R
          assert.equal(p.getY(q + s), p.getY(next + t))
          assert.equal(p.getZ(q + s), p.getZ(next + t))
          const gap = (R - p.getY(q + s)) * hypot(cos(x) - cos(a), sin(x) - sin(a))
          if (i === n - 1) seams++
          assert(gap < 0.003)
          ends++
        }
        curvature = max(curvature, (R - p.getY(q)) * (1 - cos((d * 0.5) / R)))
      }
    }
  }
}
assert(abs(length - 8 * C) < 1e-4)
assert.equal(seams, 64)
assert(curvature < 4.25)
let bottom = Infinity,
  highest = -Infinity,
  platform = 0,
  under = 0,
  risers = 0
for (let n = 0; n < 4; n++) {
  for (const part of ['guide', 'tower', 'below']) {
    const g = new Batch()
    const d = C / 1024
    if (part === 'tower') {
      if (n) continue
      tower(g, d * 8)
    } else (part === 'guide' ? guideway : underframe)(g, d, n)
    const { position: p } = g.build().attributes
    for (let v = 0; v < p.count; v += 4) {
      let h0 = Infinity,
        h1 = -Infinity,
        z0 = Infinity,
        z1 = -Infinity
      for (let i = v; i < v + 4; i++) {
        const x = p.getX(i),
          h = p.getY(i),
          z = p.getZ(i)
        h0 = min(h0, h)
        h1 = max(h1, h)
        z0 = min(z0, z)
        z1 = max(z1, z)
        if (part === 'below') {
          assert(x >= -0.001 && x <= d + 0.001)
          assert(abs(z) < 50.52)
          under++
        }
      }
      if (part === 'below') {
        bottom = min(bottom, h0)
        highest = max(highest, h1)
        assert(h1 < -17.74 && h0 > -26.52)
      } else {
        for (const k of [-1, 1]) {
          assert(h1 < 20.09 || h0 > 33.64 || z0 > k * 23 + 8.3 || z1 < k * 23 - 8.3)
        }
        if (part === 'tower') risers++
        else platform++
      }
    }
  }
}
assert(bottom < -24.9 && highest > -18.51)
console.log({ length, ends, seams, curvature, stationary, under, bottom, highest, risers, platform })
