// Determine exactly which numbered editions the residents have borrowed
// from the shops below them. Keep the link live in the game without
// rebuilding twelve entire shop interiors on a visit to a flat.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { approaches } from '../src/borough/shops/approach.js'
import { shops } from '../src/borough/shops/decorate.js'
import { carveDoors } from '../src/borough/shops/joinery.js'
import { assembleSteps } from '../src/borough/shops/treads.js'
import { setHeightMap } from '../src/land.js'
import { clearance } from '../src/borough/space.js'
import { drawPlan } from '../src/borough/stores/plan.js'
setHeightMap(readFileSync(process.argv[2]))
const { stock, blocks } = titles()
for (let b of blocks) skin(b)
const g = shops(stock)
const m = (g.doors = approaches(stock))
const city = clearance()
for (let b of stock) b.solid = city.prism(b.ring, b.low - 0.483, b.top)
carveDoors(g)
assembleSteps(m.records, city)

import { workroom } from '../src/borough/stores/assembly.js'
import { manifest } from '../src/borough/stores/palette.js'

import { houses } from '../src/borough/suites/census.js'
import { bindings, token } from '../src/borough/stores/select.js'
import { shelfKey } from '../src/borough/stores/ticket.js'
import { writeFileSync } from 'node:fs'
const loans = []
for (let r of houses) {
  const e = m.lookup.get(r.id),
    v = g.boxes.get(r.id)
  assert.equal(v.code, r.trade)
  const kit = drawPlan(v, e)
  const art = workroom(manifest(kit))
  const n = bindings(
    kit,
    art.parts.map((p) => p[2]),
  )
  const goods = n.flatMap((d) => d.stock.map((t) => token(kit, t)))
  const stack = new Map()
  for (let k of goods) if (!stack.has(shelfKey(k))) stack.set(shelfKey(k), k)
  const types = new Map()
  for (let k of stack.values()) {
    const label = k.kind
    if (!types.has(label)) types.set(label, [])
    types.get(label).push(k)
  }
  const list = []
  for (let i = 0; i < 12 && list.length < 12; i++) {
    for (let my of types.values()) {
      if (i >= my.length || list.length >= 12) continue
      const v = my[i]
      list.push([v.kind, v.variant, ...v.size])
    }
  }
  assert.ok(list.length >= 3)
  loans.push(list)
  console.log(r.name, list.length, Array.from(types.keys()).join(', '))
}
const file = 'src/borough/suites/onLoan.json'
if (process.argv.includes('--write')) writeFileSync(file, JSON.stringify(loans) + '\n')
else assert.deepEqual(loans, JSON.parse(readFileSync(file, 'utf8')))
