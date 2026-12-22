import { Casting } from '../../src/works/casting.js'
import { construct } from '../../src/works/design.js'
import { parcelLight } from '../../src/works/charts.js'
const p = Casting.prototype
for (const name of ['sweep', 'lathe']) {
  const orig = p[name]
  p[name] = function (...args) {
    const g = this.current,
      start = g.count
    const result = orig.apply(this, args)
    if (g.count === start) return result
    let r, n, s
    if (name === 'sweep') {
      r = typeof args[1] === 'number' ? args[1] : Math.max(...args[1])
      n = args[3] || 12
      s = 2 * Math.PI
    } else {
      r = Math.max(...args[2].map((v) => v[1]))
      n = args[4] || 16
      s = (args[7] ?? 2 * Math.PI) - (args[6] || 0)
    }
    ;(g.samples ??= []).push({
      name,
      start,
      total: g.count - start,
      r,
      n,
      s,
      ratio: Math.round((g.count - start) / n),
    })
    return result
  }
}
const parts = construct()
parcelLight(parts, 3584, 18)
const sums = {}
let tris = 0
function record(key, array) {
  const r = (sums[key] ??= array.map(() => 0))
  for (let i = 0; i < r.length; i++) r[i] += array[i]
}
for (const g of parts) {
  const count = g.indices.length / 3
  tris += count
  const org = g.samples || []
  for (const s of org) {
    const dev = (v) => s.r * (1 - Math.cos((Math.abs(s.s) * v) / (s.n * 2)))
    let one = 0,
      other = 0
    for (let i = s.start; i < s.start + s.total; i++) {
      if (!g.regions || g.regions[i * 5 + 2] * g.regions[i * 5 + 3] === 1) one++
      else other++
    }
    const scores = [s.total, one, other, 0]
    if (s.total % s.n) scores[3] += s.total
    for (const m of [2, 5, 10, 15, 20, 30, 50]) {
      const chord = dev(2)
      const loss = Math.ceil(s.n / 2)
      const possible = chord < (0.5 * m) / 670 && loss >= 4
      scores.push(possible ? Math.round((s.total / s.n) * (s.n - loss)) : 0)
    }
    record('all', scores)
    record(s.name, scores)
    record(g.name, scores)
  }
}
console.log({ tris })
for (let [key, x] of Object.entries(sums).sort((a, b) => b[1][0] - a[1][0]))
  if (x[0] > 1600) console.log(key, x.join(' '))
