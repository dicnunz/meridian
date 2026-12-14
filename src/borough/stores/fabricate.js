import { workroom } from './assembly.js'
import { lightBox } from './radiance.js'
import { loadCargo } from '../../cargo.js'
export function fabricate(manifest) {
  const start = performance.now()
  const { parts, bays, faces } = workroom(manifest)
  const built = performance.now()
  const field = lightBox(manifest, parts)
  const finished = performance.now()
  const { shipment, transfer, bytes } = loadCargo(parts)
  transfer.push(field.data.buffer)
  const perf = {
    faces,
    bays,
    bytes: bytes + field.data.byteLength,
    cut: built - start,
    bake: finished - built,
    shipped: performance.now() - finished,
  }
  return { packet: { shipment, field, perf }, transfer }
}
