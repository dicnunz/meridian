import { DataTexture, FloatType, NearestFilter, RGBAFormat, Vector4 } from 'three'
import { streetChart, page, depth, pitch } from './chart.js'
import { X, Z } from '../roads/frame.js'

// Reuse one sheet as the player moves. A roof crossing, vehicle mirror
// and the water pass can see the block from a different angle but all
// name the same physical neighbours. Leave far glazing on the sky probe.
export function lookAcross(uni) {
  const { build, atlas } = streetChart()
  const texture = new DataTexture(atlas, page, depth, RGBAFormat, FloatType)
  texture.magFilter = texture.minFilter = NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
  const origin = new Vector4(0, 0, pitch, 0)
  uni('streetIndex', texture)
  uni('streetOrigin', origin)
  uni('oppositeGlass', 1)
  uni('coachGlass', 1)
  let taken
  return (a, b, local) => {
    let source
    if (local)
      for (const ob of local) {
        const record = ob.geometry?.userData.district
        if (record) {
          source = record.data
          break
        }
      }
    if (taken === source) return
    taken = source
    origin.set(a * X, b * Z, pitch, 0)
    if (!source) return
    const fit = build(source, origin.x, origin.y)
    if (fit && fit.n) {
      origin.w = 1
      texture.needsUpdate = true
    }
  }
}
