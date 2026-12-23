import { BufferAttribute, BufferGeometry, Vector3, Sphere } from 'three'

// Only send the draw buffers, compact survey bounds and LOD metadata
// across the thread boundary. No shared array buffers or isolation headers.
export function loadCargo(parts) {
  const transfer = []
  let bytes = 0
  function attribute(a) {
    const view = a.array
    transfer.push(view.buffer)
    bytes += view.byteLength
    return [view, a.itemSize, a.normalized]
  }
  function store(g) {
    if (!g) return null
    if (!g.boundingSphere) g.computeBoundingSphere()
    const { center, radius } = g.boundingSphere
    if (g.userData.panelLight) {
      const stamp = g.userData.panelLight
      transfer.push(stamp.buffer)
      bytes += stamp.byteLength
    }
    if (g.userData.sight) {
      const data = g.userData.sight.data
      transfer.push(data.buffer)
      bytes += data.byteLength
    }
    if (g.userData.curveIndex) {
      transfer.push(g.userData.curveIndex.buffer)
      bytes += g.userData.curveIndex.byteLength
    }
    if (g.userData.district) {
      const { buffer } = g.userData.district.data
      transfer.push(buffer)
      bytes += buffer.byteLength
    }
    if (g.userData.lawn) {
      transfer.push(g.userData.lawn.bytes.buffer)
      bytes += g.userData.lawn.bytes.byteLength
    }
    if (g.userData.civic) {
      transfer.push(g.userData.civic.buffer)
      bytes += g.userData.civic.byteLength
    }
    if (g.userData.elevations) {
      for (const { places, discs, spans } of Object.values(g.userData.elevations)) {
        transfer.push(places.buffer, discs.buffer, spans.buffer)
        bytes += places.byteLength + discs.byteLength + spans.byteLength
      }
    }
    if (g.userData.mirrors) {
      const { tiles, planes } = g.userData.mirrors
      transfer.push(tiles.buffer, planes.buffer)
      bytes += tiles.byteLength + planes.byteLength
    }
    const attrs = Object.entries(g.attributes).map(([key, value]) => [key, attribute(value)])
    return [attrs, attribute(g.index), g.userData, [center.x, center.y, center.z, radius]]
  }
  const shipment = parts.map(([near, far, tag]) => [store(near), store(far), tag])
  return { shipment, transfer, bytes }
}
export function unloadCargo(shipment) {
  function read(data) {
    if (!data) return null
    const [attrs, indices, metadata, bound] = data
    const g = new BufferGeometry()
    for (const [key, v] of attrs) g.setAttribute(key, new BufferAttribute(...v))
    g.setIndex(new BufferAttribute(...indices))
    g.userData = metadata
    g.boundingSphere = new Sphere(new Vector3(bound[0], bound[1], bound[2]), bound[3])
    return g
  }
  return shipment.map(([near, far, tag]) => [read(near), read(far), tag])
}
