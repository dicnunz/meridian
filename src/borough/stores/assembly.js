import { stockroom } from './stock.js'
import { Slab } from '../../bell/slab.js'
import { BufferAttribute } from 'three'
import { colourway } from './palette.js'
import { walls } from './building.js'
import { ceiling } from './lighting.js'
import { fittings } from './fittings.js'
import { serviceDesk, islands } from './counter.js'

export function part(b, kind, glass = false) {
  b.seal()
  const g = b.build()
  if (!g) return null
  if (!g.getAttribute('roundNormal'))
    g.setAttribute('roundNormal', new BufferAttribute(new Int8Array(b.count * 12), 3, true))
  return [g, null, { kind, glass }]
}
export function workroom(r, stock = true, audit = null) {
  const c = colourway(r)
  const B = new Slab({}),
    G = new Slab({})
  const shop = stock && stockroom(B, r, c, part, audit)
  let bays = 0
  const load = (job) => {
    bays++
    if (shop) shop.load(job)
  }
  walls(B, G, r, c)
  ceiling(B, r, c)
  fittings(B, r, c, load)
  serviceDesk(B, r, c, load)
  islands(B, r, c, load)
  const parts = [part(B, 'shop'), part(G, 'shopWindow', true)].filter(Boolean)
  const faces = parts.reduce((n, [g]) => n + g.index.count / 3, 0)
  const tally = shop ? shop.wrap(parts) : { pieces: 0, placed: 0 }
  return { parts, bays, faces, ...tally }
}
