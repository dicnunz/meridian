// Translucent tyre impressions, airborne particles and impact fragments.
// Each item only uploads on emission. All motion between events, from a
// bouncing stone to a turbulent dust plume, is evaluated in world space.
import * as T from 'three'
import { mesh, shader } from '../render.js'
import { passage } from './residue.js'

import { trackVertex, trackColour, throwVertex, throwColour } from './traces.js'
const names = ['startPoint', 'endPoint', 'leftEdge', 'rightEdge', 'steering']
function bind(pool, material, order, title) {
  const geometry = new T.InstancedBufferGeometry()
  const buffer = new T.InstancedInterleavedBuffer(pool.data, pool.stride, 1)
  buffer.setUsage(T.DynamicDrawUsage)
  const plane = new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)
  geometry.setAttribute('position', plane)
  const uv = order < 3 ? [-1, 0, 1, 0, 1, 1, -1, 1] : [-1, -1, 1, -1, 1, 1, -1, 1]
  geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  for (let j = 0; j * 4 < pool.stride; j++)
    geometry.setAttribute(names[j], new T.InterleavedBufferAttribute(buffer, 4, j * 4))
  const object = mesh(geometry, material, order)
  object.visible = false
  object.name = title
  object.userData.noCast = object.userData.always = true
  let version = 0,
    reset = -1
  return (now) => {
    object.visible = now < pool.latest && pool.size > 0
    if (!object.visible) return
    geometry.instanceCount = pool.size
    let rows = pool.version - version
    if (pool.reset !== reset) rows = pool.size
    if (rows > 0) {
      // A ring wrap can split a single upload across its two ends.
      const tail = Math.min(rows, pool.next)
      if (rows >= pool.capacity || rows === pool.size) {
        buffer.clearUpdateRanges()
        buffer.addUpdateRange(0, pool.size * pool.stride)
      } else {
        if (tail) buffer.addUpdateRange((pool.next - tail) * pool.stride, tail * pool.stride)
        if (rows > tail)
          buffer.addUpdateRange((pool.capacity - rows + tail) * pool.stride, (rows - tail) * pool.stride)
      }
      buffer.needsUpdate = true
      reset = pool.reset
      version = pool.version
    }
  }
}
export function residue() {
  const settings = { transparent: true, depthWrite: false, forceSinglePass: true }
  const ink = shader(trackVertex, trackColour, settings)
  const cloud = shader(throwVertex, throwColour, settings)
  const trail = bind(passage.tread, ink, 1.58, 'Tyre contact')
  const plume = bind(passage.air, cloud, 6.71, 'Airborne spray')
  const debris = bind(passage.chips, cloud, 6.72, 'Impact fragments')
  return (now) => {
    trail(now)
    plume(now)
    debris(now)
  }
}
