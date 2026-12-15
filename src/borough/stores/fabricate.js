import { workroom } from './assembly.js'
import { lightBox } from './radiance.js'
import { loadCargo } from '../../cargo.js'
export function fabricate(manifest, audit = null) {
  const start = performance.now()
  const { parts, bays, faces, pieces, placed } = workroom(manifest, true, audit)
  const built = performance.now()
  const field = lightBox(manifest, parts)
  const finished = performance.now()
  const { shipment, transfer, bytes } = loadCargo(parts)
  let copies = 0
  for (let [, , t] of parts)
    if (t.props) {
      transfer.push(t.props.buffer, t.fixtures.buffer)
      copies += t.props.byteLength + t.fixtures.byteLength
    }
  transfer.push(field.data.buffer)
  const perf = {
    faces,
    bays,
    pieces,
    placed,
    bytes: bytes + field.data.byteLength + copies,
    cut: built - start,
    bake: finished - built,
    shipped: performance.now() - finished,
  }
  return { packet: { shipment, field, perf }, transfer }
}
