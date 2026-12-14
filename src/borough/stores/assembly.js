import { Slab } from '../../bell/slab.js'
import { BufferAttribute } from 'three'
import { colourway } from './palette.js'
import { walls } from './building.js'
import { ceiling } from './lighting.js'
import { fittings } from './fittings.js'
import { serviceDesk, islands } from './counter.js'

function part(b, kind, glass = false) {
  b.seal()
  const g = b.build()
  if (!g) return null
  if (!g.getAttribute('roundNormal'))
    g.setAttribute('roundNormal', new BufferAttribute(new Int8Array(b.count * 12), 3, true))
  return [g, null, { kind, glass }]
}
export function workroom(r, stock = null) {
  const c = colourway(r)
  const B = new Slab({}),
    G = new Slab({})
  let bays = 0
  const load = (job) => {
    bays++
    if (stock) stock(B, r, c, job)
  }
  walls(B, G, r, c)
  ceiling(B, r, c)
  fittings(B, r, c, load)
  serviceDesk(B, r, c)
  islands(B, r, c, load)
  const parts = [part(B, 'shop'), part(G, 'shopWindow', true)].filter(Boolean)
  const faces = parts.reduce((n, [g]) => n + g.index.count / 3, 0)
  return { parts, bays, faces }
}
