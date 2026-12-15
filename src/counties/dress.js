import { gate, inTrade } from './yards.js'
import { footprint } from './underfoot.js'
import { showcase, subject } from './showcase.js'
import { nursery } from './boulevard.js'
import { pigments } from './shell.js'
import { fixture } from './fixtures.js'
import { Batch } from '../batch.js'
import { suburbs } from './form.js'
import { lots } from './lots.js'
import { facade } from './doors.js'
const { floor } = Math
export const tileWidth = 76
const address = new WeakMap()
export function parcels(plan) {
  const ready = address.get(plan)
  if (ready) return ready
  const tiles = new Map()
  for (let b of [...lots(plan).plots, ...nursery(plan).stock]) {
    const cell = floor((b.x - plan.x) / tileWidth) + 64 * floor((b.z - plan.z) / tileWidth)
    let bucket = tiles.get(cell)
    if (!bucket) {
      bucket = []
      tiles.set(cell, bucket)
    }
    bucket.push(b)
  }
  for (let tree of nursery(plan).forest) {
    const cell = floor((tree[0] - plan.x) / tileWidth) + 64 * floor((tree[1] - plan.z) / tileWidth)
    const bucket = tiles.get(cell)
    if (bucket) (bucket.trees ??= []).push(tree)
  }
  address.set(plan, tiles)
  return tiles
}
export function dressTile(i, j, a, b, detail) {
  const p = suburbs(i, j)
  if (!p) return []
  const B = new Batch(true),
    glass = detail ? new Batch() : null
  const plots = parcels(p).get(a + 64 * b)
  if (plots)
    for (const site of plots) {
      if (site.sector == null) fixture(B, site, detail)
      else {
        facade(B, site, p, detail)
        gate(B, site, p, detail)
        if (site.kind === 'shops') showcase(B, glass, site, !!detail)
        if (site.kind === 'shops' || site.kind === 'works')
          inTrade(B, site, p, site.kind === 'works' ? 'mill' : subject(pigments(site).stripe), detail)
      }
    }
  const g = B.build()
  if (plots && !detail && g) {
    const map = footprint(p.x + a * tileWidth, p.z + b * tileWidth)
    for (let site of plots) if (site.sector != null) map.building(site)
    for (let tree of plots.trees || []) map.tree(tree)
    map.bounds(B)
    map.publish(g)
  }
  const parts = g ? [[g, null, detail ? 'porches' : 'verandas']] : []
  if (glass?.p.length) parts.push([glass.build(), null, 'streetGlass'])
  return parts
}
