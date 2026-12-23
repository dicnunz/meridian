import * as T from 'three'
import { extractSite, extractTools, layerCount } from './scanLayers.js'
export { scanSheets, canPack } from './scanLayers.js'

function texture(bytes, size, layers, anisotropy) {
  if (bytes.length !== size * size * 4 * layers) throw Error('Incorrect material layer size')
  const tex = new T.DataArrayTexture(bytes, size, size, layers)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = anisotropy
  tex.needsUpdate = true
  return tex
}
export async function scanArray(url, level = 0, bank) {
  return texture(bank?.surface || (await extractSite(url, level)), 960 >> level, layerCount, level === 0 ? 8 : 4)
}
export async function apparatus(url, level = 0, bank) {
  const { paint, skin } = bank || (await extractTools(url, level))
  const filter = level === 0 ? 6 : 3
  return {
    kitPaint: { value: texture(paint, 480 >> level, 32, filter) },
    kitSkin: { value: texture(skin, 352 >> level, 32, filter) },
  }
}
// Type, numerals and fine engineering drawings share the same paper
// and enamel sheet. Coordinates are retained in master pixels even
// when this is downsampled for a low-memory device.
export async function plateImage(url, level = 0, key = 'plates', size = 4096, height = size) {
  const im = new Image()
  im.src = url(key + '.webp')
  await im.decode()
  if (im.width !== size || im.height !== height) throw Error('Incorrect printing sheet dimensions')
  let source = im
  if (level) {
    source = document.createElement('canvas')
    source.width = size >> level
    source.height = height >> level
    const context = source.getContext('2d', { alpha: false })
    context.imageSmoothingQuality = 'high'
    context.drawImage(im, 0, 0, source.width, source.height)
    im.removeAttribute('src')
  }
  const texture = new T.Texture(source)
  texture.anisotropy = level === 2 ? 4 : 8
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

// Specular energy uses a guarded power-of-two reduction chain.
// The angular footprint comes from the material, including on devices
// where hardware anisotropy is unavailable.
export async function angularImage(url,level=0){
  const texture=await plateImage(url,level,'angular',1536,3072)
  texture.anisotropy=1
  return texture
}
