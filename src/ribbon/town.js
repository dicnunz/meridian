import { ground } from '../land.js'
import { X, Z, wrapDelta } from '../roads/frame.js'
import { ribbonCard } from '../downtown/licenses.js'
import { headroom } from '../counties/stairs.js'
import { pitchGround } from './parcel.js'
import { survey, region, parcelAt, parcelIndex } from './survey.js'
const { floor } = Math
export const ribbonTile = 76
export function subdivision(i, j) {
  const ids = region(i, j)
  if (!ids) return
  const d = survey()
  const key = i + 2048 * j
  const recent = d.cache.get(key)
  if (recent) return recent
  const x = i * X,
    z = j * Z
  const plots = [],
    tiles = new Map()
  for (const id of ids) {
    const b = parcelAt(d, id)
    b.x = x + wrapDelta(b.x - x)
    pitchGround(b, ground)
    b.y = headroom(b, b.y)
    if (b.kind === 'shops' || b.kind === 'works') b.tenant = ribbonCard(b.kind, d.serials[id])
    plots.push(b)
    const k = floor((b.x - x) / ribbonTile) + 64 * floor((b.z - z) / ribbonTile)
    let bucket = tiles.get(k)
    if (!bucket) tiles.set(k, (bucket = []))
    bucket.push(b)
  }
  const p = { roadside: true, i, j, x, z, plots, tiles }
  if (d.cache.size >= 96) d.cache.delete(d.cache.keys().next().value)
  d.cache.set(key, p)
  return p
}
// Collision is available even before the first street mesh arrives.
let lastSurvey, lastSite
export function ribbonWall(x, y, z, r) {
  const id = parcelIndex(x, z, r, true)
  if (id < 0) return false
  const d = survey()
  if (d.cache !== lastSurvey || id !== lastSite?.id) {
    lastSurvey = d.cache
    lastSite = pitchGround(parcelAt(d, id), ground)
    lastSite.y = headroom(lastSite, lastSite.y)
  }
  return y < lastSite.y + lastSite.h + 1.117 && y > lastSite.min - 1
}
