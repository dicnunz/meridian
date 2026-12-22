import { construct } from '../../src/works/design.js'
import { stockRoom } from '../../src/works/locker.js'
import { parcelLight } from '../../src/works/charts.js'
import { sheet } from '../../src/works/sheet.js'
import { readFileSync } from 'node:fs'
import { forge } from '../../src/works/forge.js'
import { worksGeometry } from '../../src/works/transfer.js'
import { stride } from '../../src/works/casting.js'
import assert from 'node:assert/strict'
const p = readFileSync('assets/rigging.dat')
const parts = construct().concat(stockRoom(new Uint16Array(p.buffer, p.byteOffset, p.byteLength / 2)))
const stats = parcelLight(parts, sheet.size, sheet.density)
assert.equal(stats.area, sheet.area)
let count = 0,
  plain = 0,
  memory = 0,
  err = 0,
  degrees = 0,
  inkErr = 0,
  ms = 0
const max = Math.max
for (const g of parts) {
  const t = performance.now()
  const f = forge(g)
  ms += performance.now() - t
  const a = g.data
  plain += a.byteLength
  memory += f.ink.byteLength + f.facing.byteLength + f.data.byteLength
  const geo = worksGeometry({ ...g, ...f })
  const { position: pos, normal, pigment, uv, receipt } = geo.attributes
  assert.equal(pos.count, a.length / stride)
  for (let i = 0; i < pos.count; i++) {
    const j = i * stride
    if (
      pos.getX(i) !== a[j] ||
      pos.getY(i) !== a[j + 1] ||
      pos.getZ(i) !== a[j + 2] ||
      uv.getX(i) !== a[j + 6] ||
      uv.getY(i) !== a[j + 7] ||
      receipt.getX(i) !== a[j + 12] ||
      receipt.getY(i) !== a[j + 13] ||
      pigment.getW(i) !== a[j + 11]
    )
      throw Error(g.name + ': round trip')
    const nx = normal.getX(i),
      ny = normal.getY(i),
      nz = normal.getZ(i)
    const x = a[j + 3],
      y = a[j + 4],
      z = a[j + 5]
    err = max(err, Math.abs(nx - x), Math.abs(ny - y), Math.abs(nz - z))
    const alignment =
      (nx * x + ny * y + nz * z) / Math.sqrt((nx * nx + ny * ny + nz * nz) * (x * x + y * y + z * z))
    if (isFinite(alignment)) degrees = max(degrees, (Math.acos(Math.min(1, alignment)) * 180) / Math.PI)
    for (let u = 0; u < 3; u++) inkErr = max(inkErr, Math.abs(f.ink[i * 4 + u] / 255 - a[j + 8 + u]))
    count++
  }
}
console.log({ batches: parts.length, count, plain, memory, err, degrees, inkErr, ms })
assert(count > 1000000 && memory < plain * 0.68 && inkErr < 4e-8 && err < 1.6e-5 && degrees < 0.002)
