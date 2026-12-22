import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { crownModels } from '../../src/crown.js'
const { abs, min } = Math
const tree = crownModels(
  new Int16Array(new Uint8Array(readFileSync(process.argv[2] || 'assets/trees.dat')).buffer),
)
const groups = []
let faults = []
for (let [k, g] of tree.entries()) {
  const { position: v, normal: n, uv, info } = g.attributes
  const report = {
    k,
    vertices: v.count,
    triangles: g.index.count / 3,
    bark: 0,
    shoots: 0,
    hinges: 0,
    wrong: 0,
    degenerate: 0,
    thick: 0,
    min: 1,
  }
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    dir = new Vector3(),
    smooth = new Vector3()
  for (let j = 0; j < v.count; j++) {
    if (abs(dir.fromBufferAttribute(n, j).length() - 1) > 0.001) faults.push(['normal', k, j])
    if (!Number.isFinite(v.getX(j) + v.getY(j) + v.getZ(j) + n.getY(j) + uv.getX(j) + info.getY(j)))
      faults.push(['finite', k, j])
  }
  for (let j = 0; j < g.index.count; j += 3) {
    const [x, y, z] = g.index.array.subarray(j, j + 3)
    assert(Math.max(x, y, z) < v.count)
    if (info.getX(x) >= 0) {
      const k = info.getX(x)
      report.shoots++
      assert(k < 8 && Number.isInteger(k))
      assert(k === info.getX(y) && k === info.getX(z))
      for (const t of [x, y, z]) {
        assert(uv.getX(t) > 0 && uv.getX(t) < 1)
        assert(uv.getY(t) > 0 && uv.getY(t) < 1)
      }
      if (uv.getX(x) === 0.5 && uv.getY(x) < 0.01 && uv.getY(y) < 0.01) report.hinges++
    } else report.bark++
    a.fromBufferAttribute(v, x)
    b.fromBufferAttribute(v, y).sub(a)
    c.fromBufferAttribute(v, z).sub(a)
    dir.crossVectors(b, c)
    if (dir.length() < 1e-10) report.degenerate++
    smooth.fromBufferAttribute(n, x).add(b.fromBufferAttribute(n, y)).add(c.fromBufferAttribute(n, z))
    const angle = dir.normalize().dot(smooth.normalize())
    report.min = min(report.min, angle)
    if (angle < 0) {
      report.wrong++
      if (a.y > 0.05) report.thick++
      if (faults.length < 16)
        faults.push([k, x, y, z, +angle.toFixed(3), a.toArray().map((a) => +a.toFixed(4))])
    }
  }
  report.min = +report.min.toFixed(4)
  groups.push(report)
}
console.log(JSON.stringify(groups))
console.log(JSON.stringify(faults.slice(0, 12)))
assert.equal(faults.length, 0)
assert.equal(
  groups.reduce((a, b) => a + b.degenerate, 0),
  0,
)
