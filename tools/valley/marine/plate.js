// Bake the same geometry and winding as the playable versions. This
// tool is deterministic and checks the browser decoder on every run.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { deflateRawSync } from 'node:zlib'
import { launch } from './launch.js'
import { helmWheel } from './wheel.js'
import { jacket } from './vest.js'
import { throttle } from './bridge.js'
import { pier } from './pier.js'
import { unpackYard } from '../../../src/valley/keel/polished.js'
import { Vector3 } from 'three'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const samples = Number(process.argv[3] || 144)
const input = [launch(), pier(), helmWheel(), throttle(), jacket()],
  blocks = []
const add = (a) => {
  blocks.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength))
  if (a.byteLength % 4) blocks.push(Buffer.alloc(4 - (a.byteLength % 4)))
}
const temp = mkdtempSync(join(tmpdir(), 'mlight-'))
const exe = join(temp, 'fringe')
let total = 0
function write(g) {
  const v = g.attributes.position.array,
    n = v.length / 3,
    dir = g.attributes.normal.array
  const colour = g.attributes.tint.array,
    u = g.attributes.uv.array,
    i = g.index.array
  const t = i.length / 3
  total += n
  const packed = g.userData.cuts
  assert(i.length === packed.reduce((s, q) => s + q) && packed.every((q) => q % 3 === 0))
  assert(v.every(Number.isFinite) && dir.every(Number.isFinite) && u.every(Number.isFinite))
  assert(i.every((k) => k < n))
  g.computeBoundingBox()
  const a = g.boundingBox.min.toArray()
  const size = g.boundingBox
    .getSize(new Vector3())
    .toArray()
    .map((l) => l / 65535)
  const header = new Uint32Array([n, ...packed])
  add(header)
  add(new Float32Array([...a, ...size]))
  // Quantisation happens after the occlusion rays. Keep the normal
  // quantiser signed, including the poles of the motor housing.
  function stream(C, w, read) {
    const vals = new C(w * n)
    for (let j = 0; j < w; j++)
      for (let k = 0, x = 0; k < n; k++) {
        const y = Math.round(read(w * k + j, k, j))
        vals[j * n + k] = y - x
        x = y
      }
    add(vals)
  }
  stream(Uint16Array, 3, (m, _, j) => (v[m] - a[j]) / size[j])
  stream(Int8Array, 3, (m) => dir[m] * 127)
  stream(Uint16Array, 2, (m, k) => {
    const tag = colour[k * 4 + 3] % 40
    return tag >= 20 && tag < 30 ? u[m] * 65535 : 0
  })
  stream(Uint8Array, 4, (m, k, j) => (j === 3 ? colour[m] : Math.min(colour[m] * 255, 255)))
  const input = Buffer.concat(
    [new Uint32Array([n, t]), v, dir, new Uint32Array(i)].map((x) => Buffer.from(x.buffer)),
  )
  const mask = execFileSync(exe, [String(samples)], {
    input,
    env: { ...process.env, OMP_NUM_THREADS: process.env.OMP_NUM_THREADS || 2 },
  })
  assert(mask.length === n * 2)
  stream(Uint8Array, 2, (_, k, j) => mask[k + n * j])
  const lo = new Uint16Array(i.length),
    hi = new Int8Array(i.length)
  for (let k = 0; k < i.length; k++) {
    const d = i[k] - (i[k - 1] || 0)
    lo[k] = d
    hi[k] = d >> 16
  }
  add(lo)
  if (n > 65535) add(hi)
  console.log({ n, t, cuts: packed, mean: mask.reduce((s, x) => s + x, 0) / mask.length })
}
try {
  const f = 'tools/valley/marine/fringe.cpp'
  execFileSync('g++', [
    '-std=c++20',
    '-O3',
    '-Wall',
    '-Wextra',
    '-fopenmp',
    '-I' + (process.env.EMBREE_INCLUDE || '/tmp/meridian-embree/usr/include'),
    f,
    '-o',
    exe,
    '-l:libembree4.so.4',
  ])
  add(new Uint32Array([345786, input.length]))
  for (const g of input) write(g)
  const binary = Buffer.concat(blocks)
  const packed = deflateRawSync(binary, { level: 9 })
  const copy = unpackYard([packed.toString('base64'), binary.length, null])
  const errors = []
  for (const [k, g] of input.entries()) {
    const dst = copy[k]
    assert.deepEqual(dst.index.array, g.index.array)
    const cmp = (name, tol) => {
      const cur = dst.attributes[name],
        src = g.attributes[name]
      assert(cur.count === src.count)
      let err = 0
      for (let i = 0; i < cur.count; i++)
        for (let j = 0; j < cur.itemSize; j++)
          err = Math.max(err, Math.abs(cur.getComponent(i, j) - src.getComponent(i, j)))
      assert(err <= tol, String(err))
      return err
    }
    errors.push({
      position: cmp('position', k === 1 ? 0.000468 : k === 0 ? 0.000061 : 0.000006),
      normal: cmp('normal', 0.004),
    })
  }
  console.log({ rays: total * samples * 2, size: binary.length, packed: packed.length, errors })
  console.log(createHash('sha256').update(binary).digest('hex'))
  writeFileSync(process.argv[2] || 'assets/marine.bin', binary)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
