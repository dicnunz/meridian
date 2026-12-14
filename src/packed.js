// The offline pack stores each original position once and has two
// index lists per model. The y origin of the pack is the support plane.
export const propNames = [
  'boots',
  'gloves',
  'watering',
  'hose',
  'clock',
  'basket',
  'apple',
  'bananas',
  'hat',
  'enamel',
  'vase',
  'succulent',
  'toolbox',
  'crate',
  'wine',
  'barrel',
  'stool',
  'can',
  'cart',
  'generator',
  'bag',
  'jug',
  'lantern',
  'chest',
  'boulder',
  'rock',
  'stump',
  'log',
  'periwinkle',
  'gazania',
  'heliophila',
  'shrub',
  'ball',
  'bat',
  'picnic',
  'bench',
]
export function unpack(input, labels = propNames) {
  const records = []
  const v = new DataView(input.buffer, input.byteOffset, input.byteLength)
  let offset = 0
  for (let id = 0; id < labels.length; id++) {
    const n = v.getUint32(offset, true),
      near = v.getUint32(offset + 4, true),
      low = v.getUint32(offset + 8, true)
    const dims = [12, 16, 20].map((s) => v.getFloat32(offset + s, true))
    offset += 24
    const positions = new Float32Array(n * 3),
      normal = new Int8Array(n * 3),
      uv = new Uint16Array(n * 2)
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) {
        positions[3 * i + j] = v.getInt16(offset + j * 2, true) / 16384
        normal[3 * i + j] = v.getInt8(offset + 6 + j)
      }
      for (let j = 0; j < 2; j++) uv[i * 2 + j] = v.getUint16(offset + 10 + j * 2, true)
      offset += 14
    }
    const indices = new Uint16Array(near + low)
    indices.set(new Uint16Array(input.buffer, input.byteOffset + offset, near + low))
    offset += 2 * indices.length
    records.push({ positions, normal, uv, indices, near, low, dims })
  }
  if (offset !== input.length) throw Error('Object pack ended early')
  return records
}
