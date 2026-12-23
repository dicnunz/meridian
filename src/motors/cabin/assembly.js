// The wardrobe worker prepares the casts in the background. Only the
// active car allocates WebGL objects. No geometry changes while moving.
import { BufferAttribute } from 'three'
import { Panels, spec, stow } from './trim.js'
import { wheel } from './controls.js'
import { instrumentPanel } from './fascia.js'
import { enclosure, exterior, windowLine } from './glasshouse.js'
import { seating } from './interior.js'
import { pointer, gaugeData } from './instruments.js'
import { library } from '../../archive.js'
import { orderCabin } from './crop.js'
import { shapeReturn } from './radiance.js'

export function rawCabin(id) {
  const o = spec(id),
    k = windowLine(o)
  const body = new Panels(),
    hoop = new Panels(),
    sheet = new Panels(),
    pin = new Panels()
  enclosure(body, o, k)
  const start = body.positions.length / 3
  instrumentPanel(body, o)
  const end = body.positions.length / 3
  seating(body, o, k)
  exterior(sheet, o, k)
  wheel(hoop, o)
  pointer(pin, gaugeData(id).r, o)
  // The lid shares one shader and material with the rest of the cabin.
  // The high bit selects the exterior deformation frame on the GPU.
  for (let i = 3; i < sheet.tints.length; i += 4) sheet.tints[i] += 128
  const pieces = [body, hoop, sheet, pin].map((b) => stow(b))
  pieces[0].userData.binnacle = [start, end]
  return pieces
}
function prepare(g, part) {
  if (part === 0) orderCabin(g)
  const { normal: n, tint: c, uv: u } = g.attributes
  const pack = (source, format, scale) =>
    new BufferAttribute(
      format.from(source.array, (v) => Math.round(v * scale)),
      source.itemSize,
      true,
    )
  const ink = Uint8Array.from(c.array, (v, i) => (i % 4 === 3 ? v : Math.round(v * 255)))
  g.setAttribute('tint', new BufferAttribute(ink, 4, true))
  g.setAttribute('normal', pack(n, Int8Array, 127))
  g.setAttribute('uv', pack(u, Uint16Array, 65535))
  if (part === 0) g.userData.panelLight = shapeReturn(g)
  return g
}
const stock = new Map()
export function* prepareCabins() {
  for (const id of [5, 1, 0, 6, 4, 2, 3, 7]) {
    const [b, t, n, p] = rawCabin(id).map(prepare)
    yield [
      [b, t, id],
      [n, p, id],
    ]
  }
}
export function receiveCabin([[b, t, id], [n, p]]) {
  if (!stock.has(id)) stock.set(id, [b, t, n, p])
}
export const interiorCount = () => stock.size
let atlas
function data() {
  if (atlas) return atlas
  if (typeof cabinLight === 'undefined' || !cabinLight) return []
  const byte = library(cabinLight)
  const read = new DataView(byte.buffer, byte.byteOffset, byte.byteLength)
  let ix = 0
  atlas = Array.from({ length: 16 }, () => {
    const n = read.getUint32(ix, true),
      tris = read.getUint32(ix + 4, true)
    const light = byte.subarray(ix + 8, ix + 8 + n)
    ix += 8 + n
    return { light, tris }
  })
  if (ix !== byte.length) throw Error('Mismatched cabin lighting tables')
  return atlas
}
export function interiorStock(id) {
  if (!stock.has(id)) stock.set(id, rawCabin(id).map(prepare))
  const items = stock.get(id)
  if (!items[0].attributes.occlusion) {
    const buffer = data()
    for (let i = 0; i < items.length; i++) {
      const g = items[i]
      const light = buffer[i < 2 ? id * 2 + i : -1]
      const count = g.attributes.position.count
      if (light && (light.light.length !== count || light.tris * 3 !== g.index.count))
        throw Error('Cabin seating table out of date, car ' + id)
      const shade = light
        ? Uint8Array.from(light.light, (v) => Math.round((v * 255) / 63))
        : new Uint8Array(count).fill(255)
      g.setAttribute('occlusion', new BufferAttribute(shade, 1, true))
    }
  }
  return items
}
export function loosePart(make) {
  const b = new Panels()
  make(b)
  const g = prepare(stow(b))
  g.setAttribute(
    'occlusion',
    new BufferAttribute(new Uint8Array(g.attributes.position.count).fill(255), 1, true),
  )
  return g
}
