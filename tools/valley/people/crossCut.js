// Audit the placement of the dental arches during articulation. Scan
// through front-facing samples in rest space at a tenth of a millimetre
// on the eyes, teeth and nearby face. Compare the two depth fields.
import { settle } from '../../../src/expression.js'
import { archive, rawPacket } from '../../encode.js'
globalThis.headData = archive('heads')
headData.push(rawPacket('portraits.bin'), rawPacket('grooms.bin'))
globalThis.wardrobeData = archive('wardrobe')
export function localPose(g, blink, smile, open, brows) {
  const { position: P, tint: T, lidDelta: L, smileDelta: S, partDelta: O, browDelta: B } = g.attributes
  const v = P.array.slice(),
    n = g.userData.neck.vertices
  for (let i = n; i < P.count; i++) {
    let code = T.getW(i),
      k = Math.round(code)
    let a = i * 3
    if (k === 9 || k === 13 || (code > 10.12 && code < 10.46))
      for (let j = a; j < a + 3; j++)
        v[j] +=
          0.0001 * (L.array[j] * blink + S.array[j] * smile + O.array[j] * open * 1.58 + B.array[j] * brows)
    else if (k === 12 && code > 12.01) {
      for (let j = a; j < a + 3; j++)
        v[j] += 0.0001 * (L.array[j] * blink + O.array[j] * smile + B.array[j] * brows)
    } else if (k === 6 && code > 6.1) {
      v[a + 1] -= 0.00448 * open
      v[a + 2] -= 0.00085 * open
      if (code > 6.2) v[a + 1] += 0.00148 * Math.sin(smile * 3.147 + open * 6.384)
    } else if (k === 8) v[a + 2] -= (code > 8.002 ? settle : 0.00245) * blink
  }
  return v
}
// Perspective-free geometry test. Rasterise outward-facing and
// inward-facing triangles, as the live material is two sided.
export function field(g, v, target, cx, cy, w, h, pitch, omit) {
  const { tint, uv } = g.attributes
  const m = Math.round(w / pitch),
    n = Math.round(h / pitch)
  const focus = new Float32Array(m * n),
    face = new Float32Array(m * n)
  const t = g.index.array
  for (let i = g.userData.neck.indices; i < t.length; i += 3) {
    const kind = Math.round(tint.getW(t[i]))
    if (kind !== target && (kind !== 9 || uv.getX(t[i]) === 0)) continue
    if (omit && (omit.has(t[i]) || omit.has(t[i + 1]) || omit.has(t[i + 2]))) continue
    const a = t[i] * 3,
      b = t[i + 1] * 3,
      c = t[i + 2] * 3
    if (v[a + 2] < 0.035 && v[b + 2] < 0.035 && v[c + 2] < 0.035) continue
    const ax = (v[a] - cx) / pitch + m / 2,
      bx = (v[b] - cx) / pitch + m / 2,
      dx = (v[c] - cx) / pitch + m / 2
    const ay = (v[a + 1] - cy) / pitch + n / 2,
      by = (v[b + 1] - cy) / pitch + n / 2,
      dy = (v[c + 1] - cy) / pitch + n / 2
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, dx))),
      right = Math.min(m - 1, Math.floor(Math.max(ax, bx, dx)))
    const top = Math.max(0, Math.ceil(Math.min(ay, by, dy))),
      bottom = Math.min(n - 1, Math.floor(Math.max(ay, by, dy)))
    if (left > right || top > bottom) continue
    const abx = bx - ax,
      aby = by - ay,
      adx = dx - ax,
      ady = dy - ay
    const det = abx * ady - aby * adx
    if (Math.abs(det) < 1e-6) continue
    const out = kind === 9 ? face : focus
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const s = ((x - ax) * ady - (y - ay) * adx) / det
        const u = ((y - ay) * abx - (x - ax) * aby) / det
        if (s < -1e-6 || u < -1e-6 || s + u > 1.000001) continue
        const z = v[a + 2] + (v[b + 2] - v[a + 2]) * s + (v[c + 2] - v[a + 2]) * u
        const j = y * m + x
        if (z > out[j]) out[j] = z
      }
  }
  let count = 0,
    free = 0,
    top = 0,
    failed = 0,
    where = []
  for (let j = 0; j < focus.length; j++) {
    if (focus[j] === 0) continue
    count++
    if (!face[j]) {
      free++
      continue
    }
    const delta = focus[j] - face[j]
    if (delta > 0) {
      failed++
      if (delta > top) {
        top = delta
        where = [
          ((j % m) - m / 2) * pitch + cx,
          (Math.floor(j / m) - n / 2) * pitch + cy,
          focus[j],
          face[j],
        ]
      }
    }
  }
  return { count, free, top, failed, where }
}
