// All seven case arrangements per trade, with generated and fixed brands.
// Check projected supports, glass clearance, finite texture coordinates
// and triangle cost at both full size and the shallowest fitting.
import assert from 'node:assert/strict'
import { Batch } from '../../../src/batch.js'
import { specialities, arcades, shopCard } from '../../../src/downtown/licenses.js'
import { arrange } from '../../../src/downtown/display/stock.js'
const { min, max } = Math
const failures = []
const types = new Map([...specialities, ...arcades])
const brief = process.argv.includes('--short')
const seeds = brief ? 5 : 137
const selected = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const reports = {}
let peak = 0,
  low = 1e6,
  total = 0,
  tests = 0,
  skipped = 0
const samples = {}
for (let i = 0; i < 512; i++) {
  const card = shopCard(i * 293)
  ;(samples[card.genre] ||= []).push(card)
}
class Board extends Batch {
  quad(a, b, c, d, col, m, u = 1, v = 1, f = 1) {
    this.n++
    const ok = Number.isInteger(col) && col >= 0 && col <= 0xffffff && Number.isFinite(m + u + v + f)
    if (!ok) this.fail('colour', [col, m, u, v, f])
    for (const [x, y, z] of [a, b, c, d]) {
      if (
        !Number.isFinite(x + y + z) ||
        x < -this.w * 0.5 ||
        x > this.w * 0.5 ||
        y < -0.172001 ||
        y > this.h ||
        z < -0.481 * this.d ||
        z > 0.488 * this.d
      )
        this.fail('overshoot', [x, y, z, m])
    }
    this.st.push(0, 0, u, 0, u, v, 0, v)
  }
  fail(cause, p) {
    if (this.failed) return
    if (failures.length < 20)
      failures.push([this.id, this.seed, this.i, this.w, this.h, this.d, this.n, cause, p])
    this.failed = true
  }
  check(id, seed, i, w, h, d) {
    Object.assign(this, { id, seed, i, w, h, d, n: 0, failed: false })
    this.st.length = 0
    const variants = samples[id]
    const key = (134657 * seed + 19 * i) >>> 0
    const tenant = variants
      ? variants[seed % variants.length]
      : { genre: id, code: seed * 17, brand: 'Mills', name: 'Mills Gallery', trade: 'Gallery' }
    if (!arrange(this, 0, 0, 0, w, h, d, 0x275678, key, tenant, i)) return false
    const a = (reports[id] ||= { bays: 0, fail: 0, peak: 0, min: 1e5, total: 0 })
    a.bays++
    a.fail += +this.failed
    a.peak = max(a.peak, this.n)
    a.min = min(a.min, this.n)
    a.total += this.n
    if (this.n < 14 || this.st.length !== this.n * 8 || this.st.some((x) => !Number.isFinite(x)))
      this.fail('uv', [])
    peak = max(peak, this.n)
    low = min(low, this.n)
    total += this.n
    tests++
    return true
  }
}
const B = new Board()
for (const id of types.keys()) {
  if (selected.length && !selected.includes(id)) continue
  outer: for (let seed = 0; seed < seeds; seed++) {
    for (let i = 0; i < 7; i++) {
      const tight = seed % 3 === 0
      if (!B.check(id, seed, i, tight ? 1.114 : 2.063, tight ? 1.832 : 2.177, tight ? 0.365 : 0.816)) {
        skipped++
        break outer
      }
    }
  }
}
for (let rec of Object.values(reports)) {
  rec.average = Math.round(rec.total / rec.bays)
  delete rec.total
}
console.table(reports)
console.log({ tests, skipped, low, peak, average: Math.round(total / tests) })
if (failures.length) console.log(JSON.stringify(failures))
assert.equal(failures.length, 0)
assert(peak < 1500)
if (!selected.length && !brief) assert.equal(skipped, 0)
