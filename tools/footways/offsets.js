import assert from 'node:assert/strict'
import { blockWalks } from '../../src/borough/footways/blocks.js'
import { blockPosition } from '../../src/borough/footways/walk.js'
import { pedestrianCircuits } from '../../src/borough/footways/corners.js'
const { floor, ceil, sqrt, min, abs } = Math
const bin = (x, z) => floor(x) + floor(z) * 4096
const near = new Map()
export function spacings() {
  for (let { n, legs } of pedestrianCircuits())
    for (let { arm, order, line } of legs) {
      const all = n.links.some((l) => l.edge.type === 'mews')
      for (let s = 0; s < line.length; s += 0.1039) {
        const [x, z] = line.at(s)
        const key = bin(x, z)
        if (!near.has(key)) near.set(key, [])
        near.get(key).push({ x, z, n, all, order, s, arm })
      }
    }
  const out = { all: { n: 0, d: 100 }, broad: { n: 0, d: 100 }, narrow: { n: 0, d: 100 } }
  function visit(p, row, s, side) {
    const q = bin(p.x, p.z)
    for (let k = q - 4096; k <= q + 4096; k += 4096)
      for (let i = k - 1; i <= k + 1; i++) {
        const data = near.get(i)
        if (!data) continue
        for (let a of data) {
          const d2 = (a.x - p.x) ** 2 + (a.z - p.z) ** 2
          if (d2 > 0.76 * 0.76) continue
          const d = sqrt(d2)
          for (let where of [out.all, a.all ? out.narrow : out.broad]) {
            if (d < 0.586) where.n++
            if (d < where.d) {
              where.d = d
              where.worst = {
                block: row.f.index,
                s,
                side,
                corner: a.n.id,
                id: a.order,
                cross: a.s,
                arm: a.arm.edge.type,
                x: p.x,
                z: p.z,
              }
            }
          }
        }
      }
  }
  for (let row of blockWalks())
    for (let path of row.paths) {
      const count = ceil(path.length / 0.1719)
      for (let i = 0; i < count; i++) {
        const s = (path.length * i) / count
        visit(blockPosition(row, path, s, 0, true, s), row, s, 0)
        visit(blockPosition(row, path, s, 1, true, s), row, s, 1)
        visit(blockPosition(row, path, s, 0, false, s), row, s, 2)
      }
    }
  return out
}
const result = spacings()
console.log(JSON.stringify(result))
assert(result.all.d > 0.585)
