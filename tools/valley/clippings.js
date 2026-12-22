import { Batch } from '../../src/batch.js'
import { clippings, hedgeMesh } from '../../src/counties/clippings.js'
import assert from 'node:assert/strict'
const { min, max, abs } = Math
const stats = { sites: 0, faces: 0, inner: 0, outer: 0, stamp: 0, width: 0, side: 0, high: 0, near: 0 }
for (const w of [0.924, 1.4, 2.085, 5.718, 7.321, 13.19, 18.53])
  for (const dh of [-0.39, -0.02, 0.124, 0.377])
    for (const h of [0.593, 0.758, 1.123])
      for (let seed = 1; seed <= 16; seed++) {
        const b = { sector: seed % 8, seed: seed * 291 + Math.round(w * 167) },
          B = new Batch()
        B.origin(0, 0.32, 0)
        clippings(B, b, 0, 0, w, 0.597, h, !!(seed % 2), -0.32, dh)
        const g = hedgeMesh(B)
        const { position: p, tint: q, uv } = g.attributes
        assert(p.count === q.count && p.count === uv.count)
        stats.sites++
        let n = 0
        for (let i = 0; i < p.count; i += 4) {
          const tile = q.array[4 * i + 3]
          assert(tile >= 0 && tile < 24)
          if (tile > 7) stats.inner++
          else stats.outer++
          for (let j = i; j < i + 4; j++) {
            const x = p.getX(j),
              y = p.getY(j) - dh * (x / w + 0.5),
              z = p.getZ(j)
            assert(Number.isFinite(x + y + z))
            assert(q.array[4 * j + 3] === tile)
            assert(uv.getX(j) === 0 || uv.getX(j) === 1)
            assert(uv.getY(j) === 0 || uv.getY(j) === 1)
            stats.width = max(stats.width, abs(x) - w * 0.5)
            stats.side = max(stats.side, abs(z))
            stats.high = max(stats.high, y - h)
          }
          n++
        }
        stats.faces += n
        stats.stamp += n * 84
        stats.near = max(stats.near, n)
      }
console.log(stats)
