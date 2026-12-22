// Compare contact sounds with the same effective change of speed.
import { Metal } from '../../src/motors/crumple.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = 'qa/works/tmp/contact'
mkdirSync(dir, { recursive: true })
const sr = 48000
const a = new Metal(sr)
const conditions = ['cabin', 'door', 1.8, 4.1, 8, 16, 24, 32]
const n = sr * 1.5
const l = new Float32Array(n * conditions.length)
const r = new Float32Array(l.length)
let j = 0
for (const x of conditions) {
  if (typeof x === 'string') a.door(x === 'cabin')
  else a.impact({ pan: j % 2 ? -0.5 : 0.5, energy: x, slide: j % 2 ? 20 : 3 }, j % 3 === 0)
  let peak = 0,
    rms = 0,
    y = 0,
    dc = 0
  const s = j * n
  for (let k = s; k < s + n; k += 128) {
    a.render(l, r, k, Math.min(k + 128, s + n))
  }
  for (let k = s; k < s + n; k++) {
    peak = Math.max(peak, Math.abs(l[k]), Math.abs(r[k]))
    dc += l[k] + r[k]
    rms += l[k] * l[k] + r[k] * r[k]
    y += Math.abs(l[k]) > 0.4 ? 1 : 0
  }
  assert(Number.isFinite(peak))
  console.log(
    x,
    peak.toFixed(2),
    Math.round(10 * Math.log10((rms * 2) / n)),
    y,
    ((dc / n) * 0.5).toFixed(5),
  )
  j++
}
const out = new Float32Array(l.length * 2)
for (let k = 0; k < l.length; k++) {
  const soft = (x) => Math.tanh(x * 1.96) * 0.473
  out[k * 2] = soft(l[k])
  out[k * 2 + 1] = soft(r[k])
}
writeFileSync(dir + '/hits.f32', Buffer.from(out.buffer))
