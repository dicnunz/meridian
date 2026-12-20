import { circuits } from './journeys.js'
import { navigation } from './paths.js'
import { Slab } from './slab.js'
import { market } from './market/index.js'
import { waterworks } from './waterworks.js'
import { planting } from './beds.js'
import { herbarium } from './herbarium.js'
import { wayfinding } from './wayfinding.js'
import { timepieceModel } from './timepiece.js'
import { Batch } from '../batch.js'
import { atlas } from '../transportUV.js'
import { roof } from './roof.js'
import { arcade, ends } from './arcade.js'
import { walk } from './walk.js'
import { M } from './iron.js'

export const glassSheet = { x: 0, y: 0, w: 4096, h: 2048 }
export function building(runtime = false) {
  const rows = []
  const stock = (kind, tag = {}) => {
    const curves = runtime && !tag.live && !tag.prop && !tag.trainset && !tag.glass && tag.quick !== 0
    const b = runtime ? new Slab({ ...tag, curves }) : new Batch(true)
    rows.push({ b, tag: { kind, ...tag } })
    return b
  }
  const stone = stock('stone', { max: 343, chart: true })
  const frame = stock('metal', { max: 251, chart: true })
  const glass = stock('glass', { max: 343, glass: true, cast: false })
  roof(stock)
  arcade(stock, stone, frame, glass)
  ends(stock, stone, frame, glass)
  walk(stock, stone, frame)
  timepieceModel(stock)
  wayfinding(stock)
  planting(stock)
  herbarium(stock)
  waterworks(stock)
  market(stock)
  return rows
}
export function charts(items, survey = false) {
  const baked = items.filter((a) => a.tag.chart)
  const data = atlas(
    'glass',
    [0, 0, 0],
    baked.map((a) => a.b),
    {
      ...glassSheet,
      density: 1,
      survey,
      clip(x, y, z, mat, j) {
        return y > -0.095 && Math.abs(x) < 27.19 && Math.abs(z) < 48.31
      },
      resolution(x, y, z, m, j) {
        const kind = baked[j].tag.kind
        if (kind === 'paving') return 18
        if (kind === 'stone') return y > 7.55 ? 5.1 : y > 4.5 ? 9.1 : 13.21
        if (kind === 'metal') return y > 6.24 ? 3.8 : y > 3.51 ? 5.64 : 10
        return 13
      },
    },
  )
  return data
}
export function stationMeshes() {
  const list = building(true).filter((row) => row.b.i.length)
  for (const row of list) row.b.seal()
  charts(list)
  const parts = list.filter((a) => a.b.i.length).map(({ b, tag }) => [b.build(), null, tag])
  parts[0][2].nav = navigation(parts)
  parts[0][2].journeys = circuits(parts, parts[0][2].nav)
  return parts
}
