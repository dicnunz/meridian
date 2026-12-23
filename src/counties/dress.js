import { parade, arcadeTiles } from '../downtown/parade.js'
import { corners, corner } from '../downtown/corners.js'
import { promenades, highStreet } from '../downtown/walkway.js'
import { pavingBed } from './flagstones.js'
import { hedgeMesh } from './clippings.js'
import { streetside } from '../ribbon/stock.js'
import { subdivision, ribbonTile } from '../ribbon/town.js'
import { departments } from '../downtown/licenses.js'
import { greens } from '../commons.js'
import { terraced } from '../downtown/mews.js'
import { occupy, stampHouses } from '../downtown/tenants.js'
import { hamlet } from '../mill/plan.js'
import { millPlots } from '../mill/plots.js'
import { plantings } from '../mill/green.js'
import { loadingBays } from '../downtown/depots.js'
import { receiving } from '../downtown/receiving.js'
import { blocks as publicSquares, streetStock } from '../downtown/grid.js'
import { streetItem } from '../downtown/furnish.js'
import { center, plotsAt } from '../downtown/blocks.js'
import { completeBlock } from '../downtown/facades.js'
import { gate, inTrade, borderGarden } from './yards.js'
import { footprint } from './underfoot.js'
import { showcase, subject } from './showcase.js'
import { nursery } from './boulevard.js'
import { pigments } from './shell.js'
import { fixture } from './fixtures.js'
import { Batch } from '../batch.js'
import { precut } from './sight.js'
import { StreetBatch } from './streetBatch.js'
import { suburbs } from './form.js'
import { lots } from './lots.js'
import { rear } from './serviceSide.js'
import { facade } from './doors.js'
const { floor } = Math
export const tileWidth = ribbonTile
const address = new WeakMap()
export function parcels(plan) {
  const ready = address.get(plan)
  if (ready) return ready
  const tiles = new Map()
  const grounds = plan.mill ? plantings(plan) : nursery(plan)
  const stock = plan.mill ? millPlots(plan).plots : lots(plan).plots
  for (let b of [...stock, ...grounds.stock, ...(grounds.beds || [])]) {
    const cell = floor((b.x - plan.x) / tileWidth) + 64 * floor((b.z - plan.z) / tileWidth)
    let bucket = tiles.get(cell)
    if (!bucket) {
      bucket = []
      tiles.set(cell, bucket)
    }
    bucket.push(b)
  }
  for (let tree of [...grounds.forest, ...(grounds.fringe || [])]) {
    const cell = floor((tree[0] - plan.x) / tileWidth) + 64 * floor((tree[1] - plan.z) / tileWidth)
    const bucket = tiles.get(cell)
    if (bucket) (bucket.trees ??= []).push(tree)
  }
  address.set(plan, tiles)
  return tiles
}
export function dressTile(i, j, a, b, detail, Builder = StreetBatch) {
  const p = suburbs(i, j) || hamlet(i, j)
  const core = !p?.mill && Math.abs(a + 0.5) < 7.5 && Math.abs(b + 0.5) < 5.5 ? center(i, j) : null
  const edge = subdivision(i, j)
  const extra = edge?.tiles.get(a + 64 * b)
  const group = streetside(edge)?.tiles.get(a + 64 * b)
  if (!p && !core && !extra && !group) return []
  const datum = p || core || edge
  const shops = core && parade(i, j)
  const paths = core && !detail && promenades(core, tileWidth).get(a + 64 * b)
  const fronts = shops ? arcadeTiles(shops, tileWidth).get(a + 64 * b) : null
  const row = core ? plotsAt(core, tileWidth).get(a + 64 * b) : null
  const streets = core ? terraced(greens(i, j), tileWidth, core).get(a + 64 * b) : null
  const backs = core ? loadingBays(core, tileWidth).get(a + 64 * b) : null
  const items = core ? streetStock(publicSquares(i, j), tileWidth).get(a + 64 * b) : null
  const B = new Builder(true),
    glass = detail ? new Batch() : null
  const plots = p ? parcels(p).get(a + 64 * b) : null
  const village = p || (!edge && shops ? shops : null)
  function fit(plots, p) {
    for (const site of plots) {
      if (site.kind === 'granary') continue
      if (site.kind === 'hedge') borderGarden(B, site, detail)
      else if (site.sector == null) fixture(B, site, detail)
      else {
        facade(B, site, p, detail)
        rear(B, site, village, edge, detail)
        gate(B, site, p, detail)
        if (site.kind === 'shops') showcase(B, glass, site, !!detail)
        if (site.kind === 'shops' || site.kind === 'works')
          inTrade(
            B,
            site,
            p,
            site.kind === 'works'
              ? 'mill'
              : site.tenant
                ? departments[site.tenant.genre]
                : subject(pigments(site).stripe),
            detail,
          )
      }
    }
  }
  if (paths) for (const route of paths) highStreet(B, route)
  const turns = core && !detail && corners(core, tileWidth).get(a + 64 * b)
  if (turns) for (const section of turns) corner(B, section)
  if (plots) fit(plots, p)
  if (fronts) fit(fronts, shops)
  if (extra) fit(extra, edge)
  if (group) for (const o of group.items) fixture(B, o, detail)
  if (streets) for (const site of streets) occupy(B, site, detail)
  if (backs) for (let shop of backs) receiving(B, shop, detail)
  if (row) for (let t of row) completeBlock(B, glass, t, detail)
  if (items) for (const o of items) streetItem(B, glass, o, detail)
  const g = B.build()
  if (g && Builder === StreetBatch) precut(g, detail ? 3.9 : 9.8)
  if ((plots || fronts || extra || group || row || items || streets || backs) && !detail && g) {
    const map = footprint(datum.x + a * tileWidth, datum.z + b * tileWidth)
    for (let site of plots || []) if (site.sector != null) map.building(site)
    if (fronts) for (const site of fronts) map.building(site)
    if (extra) for (let site of extra) map.building(site)
    if (row)
      for (const block of row)
        for (const face of block.faces) for (const unit of face.shops) map.display(unit, unit.lip)
    if (backs) for (const b of backs) map.display(b, b.d * 0.5)
    if (group) for (const tree of group.trees) map.tree(tree)
    for (let tree of plots?.trees || []) map.tree(tree)
    if (streets) for (const site of streets) stampHouses(map, site)
    map.bounds(B)
    map.publish(g)
  }
  const parts = g ? [[g, null, detail ? 'porches' : 'verandas']] : []
  if (B.stones) {
    const bed = pavingBed(B.stones)
    if (Builder === StreetBatch) precut(bed, 9.8)
    parts.push([bed, null, 'flagstones'])
  }
  if (glass?.p.length) parts.push([glass.build(), null, 'streetGlass'])
  if (B.leafy) {
    const hedge = hedgeMesh(B)
    if (Builder === StreetBatch) precut(hedge, 3.9)
    parts.push([hedge, null, 'privet'])
  }
  return parts
}
