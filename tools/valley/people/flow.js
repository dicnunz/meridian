import { citizen } from '../../../src/figure.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')

const size = 2048
// Per-style guides are recovered from the original CC0 grey and
// transparency plates. Work in the same lower-left UV coordinates
// as the GPU. Do not change the source texture.
const source = execFileSync('convert', ['assets/locks.webp', '-depth', '8', 'rgba:-'], {
  maxBuffer: size * size * 4 + 4096,
})
assert.equal(source.length, size * size * 4)
const colour = new Uint8Array(size * size)
const alpha = new Uint8Array(size * size)
for (let j = 0; j < size; j++)
  for (let i = 0; i < size; i++) {
    const k = ((size - 1 - j) * size + i) * 4
    alpha[j * size + i] = source[k + 3]
    colour[j * size + i] = source[k]
  }

export function pixel(u, v) {
  const i = Math.max(0, Math.min(size - 1, Math.floor(u)))
  const j = Math.max(0, Math.min(size - 1, Math.floor(v)))
  return alpha[j * size + i]
}
// Structure tensor of the local fibres. Use the smaller eigenvector,
// parallel to the strands. Store the double angle to avoid the jump at
// 180 degrees when blending adjacent samples across a parting.
export function field(u, v, r = 9) {
  let x = 0,
    y = 0,
    total = 0
  const x0 = Math.floor(u / 512) * 512,
    y0 = Math.floor(v / 512) * 512
  const lx = Math.max(1 + x0, Math.floor(u - r)),
    hx = Math.min(x0 + 510, Math.ceil(u + r))
  const ly = Math.max(1 + y0, Math.floor(v - r)),
    hy = Math.min(y0 + 510, Math.ceil(v + r))
  const scale = 1 / ((r + 0.5) * (r + 0.5))
  for (let j = ly; j <= hy; j++)
    for (let i = lx; i <= hx; i++) {
      const k = j * size + i
      const dx = i + 0.5 - u,
        dy = j + 0.5 - v
      const rad = 1 - (dx * dx + dy * dy) * scale
      if (rad <= 0) continue
      // At a gap in a lock, its alpha contour also votes for a direction.
      const w = rad * rad
      const du = alpha[k + 1] - alpha[k - 1],
        dv = alpha[k + size] - alpha[k - size]
      const a = Math.min(alpha[k + 1], alpha[k - 1], alpha[k + size], alpha[k - size]) / 255
      const p = (colour[k + 1] - colour[k - 1]) * a,
        q = (colour[k + size] - colour[k - size]) * a
      const xx = p * p + 0.1521 * du * du,
        yy = q * q + 0.1521 * dv * dv
      x += w * (yy - xx)
      y -= 2 * w * (p * q + 0.1521 * du * dv)
      total += w * (xx + yy)
    }
  const norm = Math.hypot(x, y)
  return [x / (norm || 1), y / (norm || 1), norm / (total + 61)]
}
export function hairMesh(id, k = 11) {
  const g = citizen(id, 2),
    { tint, position: P, uv } = g.attributes
  let start = -1,
    end = -1,
    style = -1
  const xy = [],
    pos = [],
    tri = [],
    welded = new Map(),
    unique = []
  for (let j = g.userData.neck.vertices; j < tint.count; j++)
    if (Math.round(tint.getW(j)) === k) {
      if (start < 0) start = j
      end = j + 1
      const u = uv.getX(j) * size,
        v = uv.getY(j) * size
      const tag = Math.floor(u / 512) + Math.floor(v / 512) * 4
      if (style < 0) style = tag
      assert.equal(tag, style)
      const xyz = [P.getX(j), P.getY(j), P.getZ(j)]
      const e = xyz.join('/')
      if (!welded.has(e)) welded.set(e, pos.length)
      unique.push(welded.get(e))
      xy.push([u, v])
      pos.push(xyz)
    }
  assert.equal(pos.length, end - start)
  const index = g.index.array
  for (let j = g.userData.neck.indices; j < index.length; j += 3) {
    if (index[j] >= start && index[j] < end)
      tri.push([index[j] - start, index[j + 1] - start, index[j + 2] - start])
  }
  return { id, k, style, xy, pos, tri, unique, n: pos.length }
}
export function makeField(mesh) {
  const { pos, xy, n, style, tri, unique } = mesh
  const near = Array.from({ length: n }, () => new Map())
  const seam = new Map(),
    edge = new Set()
  const put = (a, b) => {
    if (a === b) return
    const key = Math.min(a, b) * 65536 + Math.max(a, b)
    seam.set(key, 1 + (seam.get(key) || 0))
    if (near[a].has(b)) return
    const d = Math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1], pos[a][2] - pos[b][2])
    near[a].set(b, d)
    near[b].set(a, d)
  }
  for (let [a, b, c] of tri) {
    put(unique[a], unique[b])
    put(unique[b], unique[c])
    put(unique[c], unique[a])
  }
  for (let [k, count] of seam)
    if (count === 1) {
      edge.add(k >> 16)
      edge.add(k & 65535)
    }
  const dist = new Float32Array(n).fill(0.046),
    wave = [...edge]
  for (let i of wave) dist[i] = 0
  for (let k = 0; k < wave.length; k++) {
    let i = wave[k]
    for (let [j, d] of near[i])
      if (dist[j] > dist[i] + d + 0.000001) {
        dist[j] = dist[i] + d
        wave.push(j)
      }
  }
  let anisotropy = 0
  const flow = new Int8Array(n * 3)
  for (let i = 0; i < n; i++) {
    const [u, v] = xy[i]
    const [x, y, g] = field(u, v, 8)
    const [p, q, h] = field(u, v, 16)
    const f = 0.673 * g,
      r = (1 - f) * h
    const a = f * x + r * p,
      b = f * y + r * q
    const strength = Math.hypot(a, b)
    anisotropy += strength
    const norm = Math.min(1, strength * 1.617) / (strength || 1)
    flow[3 * i] = Math.round(a * norm * 127)
    flow[3 * i + 1] = Math.round(b * norm * 127)
    flow[3 * i + 2] = Math.round((127 * dist[unique[i]]) / 0.046)
  }
  return { flow, anisotropy: anisotropy / n, dist, edge, near }
}
export const representatives = [7, 0, 4, 6, 11, 9, 2, 1, 14, 5, 0, 1, 3, 4]

export function paper(u, v) {
  const i = Math.floor(u),
    j = Math.floor(v)
  let n = 0,
    d = 0
  for (let y = j - 2; y <= j + 2; y++)
    for (let x = i - 2; x <= i + 2; x++) {
      const k = x + y * size
      if (!alpha[k]) continue
      n += colour[k] * alpha[k]
      d += alpha[k]
    }
  return d ? n / (255 * d) : 0.43
}
