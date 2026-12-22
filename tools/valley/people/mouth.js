import { localPose } from './crossCut.js'
import { citizen } from '../../../src/figure.js'
// Measure the vertical opening between the lips in a frontal section.
// Preserve the folds of the lip on the way back to the return.
export function lips(g, pose, pitch = 0.0001) {
  const n = g.userData.neck.vertices,
    idx = g.index.array,
    { tint: T, uv } = g.attributes
  const m = Math.round(0.061 / pitch),
    h = Math.round(0.0335 / pitch)
  const startY = pose[(n + 550) * 3 + 1] - 0.01675,
    startX = (-m / 2) * pitch
  const skin = new Uint8Array(m * h)
  for (let i = g.userData.neck.indices; i < idx.length; i += 3) {
    if (Math.round(T.getW(idx[i])) !== 9 || uv.getX(idx[i]) === 0) continue
    let a = idx[i] * 3,
      b = idx[i + 1] * 3,
      c = idx[i + 2] * 3
    if (pose[a + 2] < 0.066 && pose[b + 2] < 0.066 && pose[c + 2] < 0.066) continue
    let ax = (pose[a] - startX) / pitch,
      bx = (pose[b] - startX) / pitch,
      cx = (pose[c] - startX) / pitch
    let ay = (pose[a + 1] - startY) / pitch,
      by = (pose[b + 1] - startY) / pitch,
      cy = (pose[c + 1] - startY) / pitch
    const first = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      last = Math.min(m - 1, Math.floor(Math.max(ax, bx, cx)))
    const u = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      v = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)))
    if (first > last || u > v) continue
    let det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if (Math.abs(det) < 1e-5) continue
    for (let j = u; j <= v; j++)
      for (let k = first; k <= last; k++) {
        let s = ((k - ax) * (cy - ay) - (j - ay) * (cx - ax)) / det,
          t = ((j - ay) * (bx - ax) - (k - ax) * (by - ay)) / det
        if (s < -1e-6 || t < -1e-6 || s + t > 1.000001) continue
        skin[j * m + k] = 1
      }
  }
  const columns = []
  for (let k = 0; k < m; k++) {
    let cells = 0,
      ymin = 1,
      ymax = 0
    for (let j = 0; j < h; j++)
      if (!skin[j * m + k]) {
        ++cells
        ymin = Math.min(startY + j * pitch, ymin)
        ymax = Math.max(startY + j * pitch, ymax)
      }
    columns.push({ gap: cells * pitch, x: startX + k * pitch, ymin, ymax })
  }
  const area = columns.reduce((t, q) => t + q.gap * pitch, 0)
  return {
    columns,
    area,
    mid: columns[Math.round(m / 2)].gap,
    peak: Math.max(...columns.map((q) => q.gap)),
  }
}
import assert from 'node:assert/strict'
let closed = 0,
  worst = 0,
  least = 1,
  open = 0,
  total = 0,
  widest = 0
for (let i = 0; i < 24; i++) {
  const g = citizen(i, 2)
  for (let smile of [0, 0.181, 0.517, 1]) {
    let area = -1
    for (let speech of [0, 0.147, 0.299, 0.633, 0.91, 1]) {
      const v = localPose(g, 0.371, smile, speech, 0.652)
      const p = lips(g, v)
      assert(p.area > area)
      area = p.area
      if (speech === 0) {
        worst = Math.max(worst, p.peak)
        closed += p.area
      }
      if (speech === 1) {
        open += p.area
        least = Math.min(least, p.mid)
        widest = Math.max(widest, p.mid)
      }
      ++total
    }
  }
}
console.log({ total, worst, closed, open, least, widest })
assert(least > 0.006)
assert(widest < 0.009)
assert(worst < 0.00035)
