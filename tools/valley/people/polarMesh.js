// Supply the ray tracer with the same rest meshes, cutouts, skin field
// and baked occlusion used at the closest distance.
import './crossCut.js'
import { citizen } from '../../../src/figure.js'
import { closeSync, openSync, writeSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const file = openSync(process.argv[2], 'w')
function emit(a) {
  writeSync(file, Buffer.from(a.buffer, a.byteOffset, a.byteLength))
}
function raster(map, w, h) {
  const pixels = execFileSync('convert', ['assets/' + map + '.webp', '-depth', '8', 'rgba:-'], {
    maxBuffer: 48 * 1024 ** 2,
  })
  assert.equal(pixels.length, w * h * 4)
  emit(pixels)
}
raster('complexion', 2048, 3072)
raster('locks', 2048, 2048)
for (let i = 0; i < 24; i++) {
  const g = citizen(i, 2)
  const { position, normal, uv, tint } = g.attributes
  const start = g.userData.neck.vertices,
    n = position.count - start
  const faces = []
  const tri = g.index.array
  for (let k = g.userData.neck.indices; k < tri.length; k += 3) {
    const type = Math.round(tint.getW(tri[k]))
    if (![5, 6, 8, 9, 10, 11, 12, 13, 14].includes(type)) continue
    if (type === 5 && position.getY(tri[k]) > 0.153) continue
    for (let j = 0; j < 3; j++) faces.push(tri[k + j] - start)
  }
  emit(new Uint32Array([n, faces.length / 3]))
  const rows = new Float32Array(n * 12)
  for (let j = 0; j < n; j++) {
    const k = j + start
    let row = [
      position.getX(k),
      position.getY(k),
      position.getZ(k),
      normal.getX(k),
      normal.getY(k),
      normal.getZ(k),
      tint.getX(k),
      tint.getY(k),
      tint.getZ(k),
      tint.getW(k),
      uv.getX(k),
      uv.getY(k),
    ]
    rows.set(row, j * 12)
  }
  emit(rows)
  emit(new Uint32Array(faces))
}
closeSync(file)
