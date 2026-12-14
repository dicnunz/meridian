import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Vector3, Matrix4, Frustum, BufferGeometry, PerspectiveCamera } from 'three'
import { rng, clamp, mix, smooth, C, L, R, ground, homeZ, setHeightMap } from '../src/land.js'
import { park } from '../src/ballpark.js'
import { aerodrome } from '../src/fairground.js'
import { falls } from '../src/ravine.js'
import { heightLimits, lattice, fieldSelection } from '../src/lattice.js'
const pixels = readFileSync(process.argv[2])
setHeightMap(pixels)
const levels = heightLimits(pixels)
const eye = new Vector3(),
  point = new Vector3(),
  camera = new PerspectiveCamera(),
  vp = new Matrix4(),
  frustum = new Frustum()
const rand = rng(43117)
let rejected = 0,
  total = 0,
  collapsed = 0
for (const n of [50, 16]) {
  const { tiles, pts, indices } = lattice(n, 2)
  const g = new BufferGeometry().setIndex(indices)
  const select = fieldSelection(g, tiles, levels)
  const filled = new Uint8Array(pts.length / 3)
  for (let k = 0; k < indices.length; k += 6) {
    const a = indices[k],
      b = a + n * 2 + 1
    assert(!filled[a])
    filled[a] = 1
    if (
      indices[k + 1] !== b ||
      indices[k + 2] !== a + 1 ||
      indices[k + 3] !== a + 1 ||
      indices[k + 4] !== b ||
      indices[k + 5] !== b + 1
    )
      assert.fail('Triangle lost')
  }
  for (let k = 0; k < pts.length; k += 3) {
    const s = pts[k + 1],
      x = pts[k] / s,
      z = pts[k + 2] / s
    assert.equal(
      !!filled[k / 3],
      x < n && z < n && !(s > 2 && x >= -n / 2 && x < n / 2 && z >= -n / 2 && z < n / 2),
    )
  }
  const tags = new Int32Array(pts.length / 3),
    masks = new Uint8Array(pts.length / 3)
  for (let t = 1; t <= 100; t++) {
    const [x, z] = [
      [0, homeZ],
      [park.x, park.centre],
      [aerodrome.x, aerodrome.z],
      [falls.x, falls.z],
      [C * 0.5, L * 0.5],
      [-C * 0.5, -L * 0.5],
      [C * 0.5, 0],
      [0, L * 0.5],
      [(rand() - 0.5) * C, (rand() - 0.5) * L],
    ][t % 9]
    const u = clamp(x + (rand() - 0.5) * 197, -C * 0.5, C * 0.5),
      v = clamp(z + (rand() - 0.5) * 197, -L * 0.5, L * 0.5)
    eye.set(u, Math.max(ground(u, v), 0) + 1.6 + (t % 3 === 1 ? rand() * rand() * 14970 : 0), v)
    camera.fov = 22 + rand() * 74
    camera.near = 0.06
    camera.far = 151000
    camera.aspect = 0.43 + 2.6 * rand()
    camera.rotation.set((rand() - 0.5) * (t % 3 === 1 ? 3.12 : 0.63), rand() * 6.283, rand() * 0.29, 'YXZ')
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    select(eye, frustum, true)
    let count = 0
    total += indices.length / 3
    for (const tile of tiles) {
      if (tile.on) {
        for (let k = tile.from; k < tile.to; k++)
          if (g.index.array[count++] !== indices[k]) assert.fail('Reordered')
        continue
      }
      rejected += (tile.to - tile.from) / 3
      if (
        tile.right < -C * 0.5 ||
        tile.left > C * 0.5 ||
        tile.south + v > L * 0.5 ||
        tile.north + v < -L * 0.5
      ) {
        collapsed += (tile.to - tile.from) / 3
        continue
      }
      for (let k = tile.from; k < tile.to; k += 3) {
        let mask = 63
        for (let j = k; j < k + 3; j++) {
          const i = indices[j]
          if (tags[i] !== t) {
            tags[i] = t
            const s = pts[i * 3 + 1],
              dx = pts[i * 3],
              dz = pts[i * 3 + 2]
            const fade = smooth(Math.floor(0.74 * n), n - 1, Math.max(Math.abs(dx), Math.abs(dz)) / s)
            const snap = (o, p) =>
              mix(
                Math.floor(o / s) * s + p,
                2 * s * (Math.floor(o / (2 * s)) + Math.floor(p / (2 * s))),
                fade,
              )
            const wa = clamp(snap(u, dx), u - C * 0.5, u + C * 0.5),
              wb = clamp(snap(v, dz), -L * 0.5, L * 0.5)
            const theta = (wa - u) / R,
              h = Math.max(0, ground(wa, wb)),
              r = R - h
            point.set(r * Math.sin(theta), R - eye.y - r * Math.cos(theta), wb - eye.z)
            let code = 0
            for (let f = 0; f < 6; f++) if (frustum.planes[f].distanceToPoint(point) < 0) code |= 1 << f
            masks[i] = code
          }
          mask &= masks[i]
        }
        if (!mask)
          assert.fail('Visible land omitted, camera ' + [t, u, v, eye.y] + ', tile ' + JSON.stringify(tile))
      }
    }
    assert.equal(g.drawRange.count, count)
    if (t % 11 === 1) {
      select(eye, frustum, false)
      assert.equal(g.drawRange.count, indices.length)
      assert.deepEqual(
        g.index.array,
        indices.length > 120000 ? Uint32Array.from(indices) : Uint16Array.from(indices),
      )
    }
  }
}
console.log({ rejected, total, collapsed, percent: (100 * rejected) / total })
assert(rejected > total * 0.4)
