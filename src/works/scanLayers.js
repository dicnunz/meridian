// A worker receives just the lossless or photographic sheets involved
// in packing surface arrays. Only the final typed arrays cross back. The
// drawing order and the separate roughness pass must match the browser
// path, down to the choice of source rectangle at a tile boundary.
import { fromText } from '../archive.js'

export const scanSheets = ['foundry', 'toolmark', 'burnish', 'humus', 'rosette', 'filemarks', 'fractures']
export const layerCount=29
export function sourcePlates(url) {
  return Object.fromEntries(
    [...scanSheets, 'rigging', 'rubbed', 'salvage'].map((s) => [s + '.webp', url(s + '.webp')]),
  )
}
// At a quarter of native resolution HTMLImageElement can select a
// different prefilter than ImageBitmap. Keep that tier on the original
// path, especially on machines with little spare memory.
export function canPack(level) {
  return (
    level < 2 &&
    typeof OffscreenCanvas === 'function' &&
    typeof createImageBitmap === 'function' &&
    typeof Worker === 'function'
  )
}
const background = typeof document === 'undefined'
function surface() {
  return background ? new OffscreenCanvas(1, 1) : document.createElement('canvas')
}
async function image(path) {
  if (background) {
    const head = 'data:image/webp;base64,'
    if (!path.startsWith(head)) throw Error('Missing inline material')
    return createImageBitmap(new Blob([fromText(path.slice(head.length))], { type: 'image/webp' }))
  }
  const im = new Image()
  im.src = path
  await im.decode()
  return im
}
function release(im) {
  if (background) im.close()
  else im.removeAttribute('src')
}

export async function colourBanks(plates, level) {
  const url = (n) => plates[n]
  const [surface, tools] = await Promise.all([extractSite(url, level), extractTools(url, level)])
  return { surface, ...tools }
}
export function colourBuffers({ surface, paint, skin }) {
  return [surface.buffer, paint.buffer, skin.buffer]
}
// Each tile must own its entire mip chain. Slicing before mip generation
// prevents colour and tangent bleed between dissimilar adjacent materials.
export async function extractSite(url, level = 0) {
  const size = 960 >> Math.min(2, level)
  const n = size * size
  const bytes = new Uint8Array(n * 4 * layerCount)
  const canvas = surface()
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  const read = (index) => image(url(scanSheets[index] + '.webp'))
  const rough = await read(2)
  for (let kind = 0; kind < 2; kind++) {
    const source = await read(kind)
    if (source.width !== 3840 || source.height !== 2880 || rough.width !== 960 || rough.height !== 960)
      throw Error('Incorrect surface sheet dimensions')
    for (let i = 0; i < 12; i++) {
      context.drawImage(source, (i % 4) * 960, (i >> 2) * 960, 960, 960, 0, 0, size, size)
      const start = (12 * kind + i) * n * 4
      const destination = bytes.subarray(start, start + 4 * n)
      destination.set(context.getImageData(0, 0, size, size).data)
      if (!kind) {
        context.drawImage(rough, (i % 2) * 480, ((i >> 1) % 2) * 480, 480, 480, 0, 0, size, size)
        const r = context.getImageData(0, 0, size, size).data
        const channel = i >> 2
        for (let j = 0; j < n * 4; j += 4) destination[j + 3] = r[j + channel]
      }
    }
    release(source)
  }
  release(rough)
  const humid = await read(3)
  if (humid.width !== 960 || humid.height !== 2880) throw Error('Incorrect organic sheet dimensions')
  context.drawImage(humid, 0, 1920, 960, 960, 0, 0, size, size)
  const values = context.getImageData(0, 0, size, size).data
  for (let kind = 0; kind < 2; kind++) {
    context.drawImage(humid, 0, 960 * kind, 960, 960, 0, 0, size, size)
    const start = (24 + kind) * n * 4
    const destination = bytes.subarray(start, start + n * 4)
    destination.set(context.getImageData(0, 0, size, size).data)
    for (let j = 0; j < n * 4; j += 4) destination[j + 3] = values[j + kind]
  }
  release(humid)
  const rose = await read(4)
  if (rose.width !== 960 || rose.height !== 960) throw Error('Incorrect leaded light dimensions')
  context.drawImage(rose, 0, 0, size, size)
  bytes.set(context.getImageData(0, 0, size, size).data, 26 * n * 4)
  release(rose)
  const scratches=await read(5)
  if (scratches.width!==960||scratches.height!==960)throw Error('Incorrect burnishing plate dimensions')
  context.drawImage(scratches,0,0,size,size)
  bytes.set(context.getImageData(0,0,size,size).data,27*n*4)
  release(scratches)
  const relief = await read(6)
  if (relief.width !== 960 || relief.height !== 960) throw Error('Incorrect fracture sheet dimensions')
  context.drawImage(relief, 0, 0, size, size)
  bytes.set(context.getImageData(0, 0, size, size).data, 28 * n * 4)
  release(relief)
  if (context.isContextLost?.()) throw Error('Surface readback unavailable')
  canvas.width = canvas.height = 1
  return bytes
}

// The paint and the surface response have independent mip chains.
// Ambient occlusion goes with the paint, while gloss and conductivity
// travel with the tangent normal. A page samples only two textures.
export async function extractTools(url, level = 0) {
  const work = surface(),
    context = work.getContext('2d', { alpha: false, willReadFrequently: true })
  const load = async (path, w) => {
    const im = await image(url(path + '.webp'))
    if (im.width !== 8 * w || im.height !== 4 * w) throw Error('Invalid ' + path + ' material bank')
    return im
  }
  const arm = await load('salvage', 224)
  async function transfer(code, w, normal = false) {
    const im = await load(code, w)
    const size = w >> level
    work.width = work.height = size
    const n = size * size * 4
    const dst = new Uint8Array(n * 32)
    function read(image, tile) {
      const r = image.width / 8
      context.drawImage(image, (tile % 8) * r, (tile >> 3) * r, r, r, 0, 0, size, size)
      return context.getImageData(0, 0, size, size).data
    }
    for (let j = 0; j < 32; j++) {
      const q = read(im, j),
        a = read(arm, j)
      if (normal) {
        for (let i = 0; i < n; i += 4) {
          q[i + 2] = a[i + 1]
          q[i + 3] = a[i + 2]
        }
      } else for (let i = 0; i < n; i += 4) q[i + 3] = a[i]
      dst.set(q, j * n)
    }
    if (context.isContextLost?.()) throw Error('Workshop material readback unavailable')
    release(im)
    return dst
  }
  const paint = await transfer('rigging', 480)
  const skin = await transfer('rubbed', 352, true)
  work.width = work.height = 1
  release(arm)
  return { skin, paint }
}
