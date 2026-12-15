import { Slab } from '../../bell/slab.js'
import { Batch } from '../../batch.js'
import { BufferAttribute } from 'three'
import { atlas } from '../../transportUV.js'
import { shell } from './shell.js'
import { kitchen } from './hearth.js'
import { bedroom } from './private.js'
import { study } from './study.js'
import { parlour } from './parlour.js'
import { shades } from './shades.js'
import { L } from './craft.js'
import { displayCabinet } from './museum.js'
import { kiln, seal } from './collect.js'
import { dressing } from './dressing.js'
import { settingsForTwo } from './placeSettings.js'
import { trees } from './botany.js'
export const sheet = { x: 0, y: 0, w: 3072, h: 1792 }
const groups = [
  ['fabric', shell],
  ['fireside', parlour],
  ['cooking', kitchen],
  ['books', study],
  ['bedroom', bedroom],
  ['lanterns', shades],
]
export function guildModel(game = false) {
  return groups.map(([kind, make]) => {
    const B = game ? new Slab({ chart: true }) : new Batch(true)
    make(B)
    if (game) B.seal()
    return { b: B, kind }
  })
}
const hidden = new Set([L.light, L.led, L.cove, L.opal, L.door, L.level, L.signal])
export function guildCharts(model, survey = false) {
  return atlas(
    'suite',
    [0, 0, 0],
    model.map((v) => v.b),
    {
      ...sheet,
      density: 0.715,
      survey,
      clip(x, y, z, mat, j, n) {
        return (
          !hidden.has(mat) && Math.abs(x) <= 5.833 && y > -0.08 && y < 6.963 && z > -11.47 && z < -0.018
        )
      },
      resolution(x, y, z, m, j, n) {
        const type = model[j].kind
        if (m === L.parquet) return 58
        if (m === L.plank || m === L.carpet || m === L.damask) return 66
        if (type === 'fabric') return y > 4.815 ? 25 : 39
        if (type === 'lanterns') return 15
        if (type === 'bedroom' && x < -4.75) return 16
        if (type === 'fireside') return 45
        return 33
      },
    },
  )
}

export function meshFrom(b) {
  const n = b.count
  const g = b.build()
  if (!g) return null
  if (!g.attributes.roundNormal)
    g.setAttribute('roundNormal', new BufferAttribute(new Int8Array(n * 12), 3, true))
  if (!g.attributes.radiosity) g.setAttribute('radiosity', new BufferAttribute(new Uint16Array(n * 8), 2))
  return g
}
export function guildMeshes() {
  const rows = guildModel(true)
  guildCharts(rows)
  const meshes = rows.map(({ b, kind }) => [meshFrom(b), null, { kind }])
  for (let [kind, build] of [
    ['display', dressing],
    ['brunch', settingsForTwo],
    ['citrus', trees],
  ]) {
    meshes.push(...cabinetry(kind, build))
  }
  return meshes
}
export function cabinetry(kind, build) {
  const b = kiln()
  build(b)
  seal(b)
  const list = [[meshFrom(b), null, { kind }]]
  if (b.contact) {
    b.contact.seal()
    list.push([meshFrom(b.contact), null, { kind: 'contact', owner: kind }])
  }
  return list
}

// Both the static shell and the shelves cross the same worker boundary.
// Never include the live inventory (or methods from it) in a message.
export function furnishing(order) {
  if (order.id === 'suite') return guildMeshes()
  const { r, shelf, samples } = order
  return cabinetry('keepsakes', (b) => displayCabinet(b, r, { shelf }, samples))
}
