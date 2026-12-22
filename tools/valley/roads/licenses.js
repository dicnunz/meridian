// A shop's name has to survive a different stream order, both opposing
// entrances and the station wrap. Collect the old key collisions too.
// Project lettering onto a test facade to check kerning, tile bounds and fit.
import assert from 'node:assert/strict'
import { millPlots } from '../../../src/mill/plots.js'
import { hamlet } from '../../../src/mill/plan.js'
import { lots } from '../../../src/counties/lots.js'
import { suburbs } from '../../../src/counties/form.js'
import { surveyImage } from '../../encode.js'
import { setHeightMap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { center, clearBoroughs } from '../../../src/downtown/blocks.js'
import { choices } from '../../../src/downtown/materials.js'
import {
  licenceNumber,
  shopCard,
  hallCard,
  houseName,
  signatories,
} from '../../../src/downtown/licenses.js'
import { alphabet, enamelBoard, signSpan } from '../../../src/downtown/composing.js'
import { Batch } from '../../../src/batch.js'
const { abs, max, min } = Math
setHeightMap(surveyImage().rgba)
const short = process.argv.includes('--short')
const net = streets()
const names = new Map(),
  frontage = new Set(),
  seeds = new Set(),
  repeats = [],
  stems = new Set()
for (let k = 0; k < 4096; k++) stems.add(houseName(k))
assert.equal(stems.size, 4096)
const stats = {
  blocks: 0,
  halls: 0,
  originals: 0,
  panels: 0,
  printed: 0,
  openings: 0,
  shown: 0,
  maxName: 0,
  letters: 0,
  peak: 0,
  small: 1,
}
const trades = {}
function register(card, location) {
  const text = card.name.toUpperCase()
  for (const a of card.name) assert(a === ' ' || alphabet.includes(a), a + ' in ' + text)
  if (names.has(text)) repeats.push([card.name, location, names.get(text)])
  names.set(text, location)
  const k = card.genre
  trades[k] = (trades[k] || 0) + 1
  stats.maxName = max(stats.maxName, card.name.length)
}
class Board extends Batch {
  constructor() {
    super()
    this.limit = 0
  }
  quad(a, b, c, d, col, m, u = 1, v = 1) {
    this.n++
    for (const p of [a, b, c, d]) {
      if (
        !Number.isFinite(p[0] + p[1] + p[2]) ||
        abs(p[0]) > this.left + 0.0001 ||
        abs(p[1]) > this.top + 0.0001
      )
        throw Error([this.label, p, this.left, this.top, m])
    }
    if (m > 914) {
      const h = c[1] - b[1]
      if (h < stats.small) stats.small = h
      if (m >= 919 || h < 0.036 || b[0] <= a[0]) throw Error([this.label, b, c])
      stats.letters++
    }
    this.st.push(0, 0, u, 0, u, v, 0, v)
  }
  test(p, c) {
    this.label = c.tenant.name
    this.st.length = 0
    this.n = 0
    const h = min(0.741, (p.w - 0.713) * 0.25)
    const w = signSpan(c.tenant, p.w, h)
    this.left = 0.5 * w
    this.top = 0.5 * h
    enamelBoard(this, c.tenant, 0, 0, 0, w, h, 0, c.colour)
    for (let k = 0; k < this.st.length; k++) {
      const u = this.st[k]
      if (!(u >= 0 && u <= 1)) throw Error(this.label + ' uv ' + [k, u])
    }
    stats.peak = max(stats.peak, this.n)
  }
}
const B = new Board()
for (let n of net.nodes) {
  if (!n || !(n.flags & 1)) continue
  if (short && n.key % 12) continue
  const { i, j } = n
  const local = center(i, j)
  if (!local) continue
  for (const t of local.blocks) {
    const { u, v, entry } = t
    const where = [i, j, u, v]
    stats.blocks++
    if (entry) {
      stats.halls++
      const twin = hallCard(i + 64, j, u, v, entry.kind)
      assert(twin.name === entry.name)
      if (twin.original) {
        assert(twin.name === signatories[entry.kind])
        stats.originals++
      }
      register(twin, where)
    }
    for (const wall of t.faces) {
      assert(wall.shops.length <= 2)
      for (const [index, p] of wall.shops.entries()) {
        const c = choices(t, p)
        const twin = licenceNumber({ i: i - 64, j, u, v }, wall, index)
        assert(p.number === twin)
        assert(c.content)
        if (!entry) {
          assert.equal(shopCard(twin).name, p.tenant.name)
          register(c.tenant, where.concat(wall.main, wall.s, index))
        } else assert.equal(entry.name, p.tenant.name)
        assert(!frontage.has(p.number))
        assert(!seeds.has(p.seed))
        frontage.add(p.number)
        seeds.add(p.seed)
        stats.panels++
        if (p.signVisible) stats.printed++
        if (!p.compact) {
          stats.openings += c.count
          if (p.signVisible) {
            stats.shown++
            B.test(p, c)
          }
        }
      }
    }
  }
  clearBoroughs()
}
stats.outer = 0
stats.works = 0
function inspect(a, shift = 0) {
  const b = a.mill ? hamlet(a.i + shift, a.j) : suburbs(a.i + shift, a.j)
  return b.mill ? millPlots(b).plots : lots(b).plots
}
for (let [k, a] of net.plans.entries()) {
  if (!a || (short && k % 13)) continue
  const set = inspect(a)
  const seam = inspect(a, 64)
  const verify = seam.filter((b) => b.kind === 'shops' || b.kind === 'works')
  let count = 0
  for (const b of set) {
    if (b.kind !== 'shops' && b.kind !== 'works') continue
    const duplicate = verify[count++]
    const card = b.tenant
    const where = [a.i, a.j, b.id]
    assert(card && duplicate, where.join(','))
    assert(duplicate.tenant.name === card.name, card.name)
    assert(b.seed === duplicate.seed && b.kind === duplicate.kind)
    if (b.kind === 'works') {
      stats.works++
      assert(card.serial < 65536)
    } else {
      stats.outer++
      assert(card.serial < 524288 && !frontage.has(card.serial))
      frontage.add(card.serial)
    }
    register(card, where)
    B.test({ w: b.w }, { tenant: card, colour: 0x443311 })
  }
  assert(count === verify.length)
}
import { subdivision } from '../../../src/ribbon/town.js'
stats.frontier = 0
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    if (short && j % 12) continue
    const p = subdivision(i, j)
    if (!p) continue
    const twin = subdivision(i - 64, j)
    for (const [n, b] of p.plots.entries()) {
      if (!b.tenant) continue
      const card = b.tenant,
        other = twin.plots[n]
      assert.equal(other.tenant.name, card.name)
      if (b.kind === 'shops') {
        assert(!frontage.has(card.serial))
        frontage.add(card.serial)
      }
      register(card, [i, j, 'ribbon', b.id])
      B.test({ w: b.w }, { tenant: card, colour: 0x443311 })
      stats.frontier++
    }
  }
console.log(stats, { names: names.size, collisions: repeats.length, repeats: repeats.slice(0, 8) }, trades)
assert(!repeats.length)
if (!short) assert(stats.originals === 4 && stats.halls === 18898)
