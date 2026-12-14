import * as T from 'three'
import { unpack } from './packed.js'
import { world } from './residence.js'

// Give each level its own dense vertices. The two index lists stored in
// the file refer to a common table, including UV splits and hard edges.
function compact(model, close) {
  const { indices, positions, normal, uv, near, dims } = model
  const list = close ? indices.subarray(0, near) : indices.subarray(near)
  const map = new Int32Array(positions.length / 3).fill(-1)
  const source = []
  const index = list.map((i) => {
    if (map[i] < 0) {
      map[i] = source.length
      source.push(i)
    }
    return map[i]
  })
  const count = source.length
  const data = new Float32Array(count * 6),
    st = new Uint16Array(count * 2)
  for (let i = 0; i < count; i++) {
    const vid = source[i]
    for (let k = 0; k < 3; k++) {
      data[i * 6 + k] = positions[vid * 3 + k] / dims[k]
      data[i * 6 + 3 + k] = (normal[vid * 3 + k] * dims[k]) / 127
    }
    st[i * 2] = uv[2 * vid]
    st[i * 2 + 1] = uv[2 * vid + 1]
  }
  return { data, st, count, index }
}
export function furniturePack(bytes) {
  const all = unpack(bytes, Array(21))
  return [false, true].map((d) => all.map((m) => compact(m, d)))
}

// One draw per home and one set of shadow geometry for the whole room.
// The world coordinates are in the unrolled interior of the cylinder.
export function upholster(home, items, lib) {
  let n = 0,
    length = 0
  for (const item of items) {
    const { count, index } = lib[item.id]
    n += count
    length += index.length
  }
  const p = new Float32Array(n * 3),
    uv = new Uint16Array(n * 2),
    normals = new Int8Array(n * 3)
  const tint = new Uint8Array(n * 4)
  const indices = new (n < 65535 ? Uint16Array : Uint32Array)(length)
  let cursor = 0,
    next = 0
  for (const { id, u, y, v, w, h, d, yaw, c } of items) {
    const { index, data, st, count } = lib[id]
    const base = home.atrium ? { x: home.a + u, z: home.b + v } : world(home, u, v)
    const angle = home.atrium ? yaw : -home.side * Math.PI * 0.5 + home.hand * yaw
    const C = Math.cos(angle),
      S = Math.sin(angle)
    const red = (c >> 16) & 255,
      green = (c >> 8) & 255,
      blue = c & 255
    const mask = id === 17
    uv.set(st, 2 * cursor)
    for (let i = 0; i < index.length; i++) indices[next++] = cursor + index[i]
    for (let i = 0; i < count; i++, cursor++) {
      const k = i * 6,
        j = 3 * cursor,
        t = 4 * cursor
      const x = data[k] * w,
        z = data[k + 2] * d
      p[j] = base.x + x * C + z * S
      p[j + 1] = home.floor + y + data[k + 1] * h
      p[j + 2] = base.z - x * S + z * C
      // Inverse transpose keeps specular highlights correct on stretched furniture.
      const nx = data[k + 3] / w,
        ny = data[k + 4] / h,
        nz = data[k + 5] / d
      const length = 127 / Math.sqrt(nx * nx + ny * ny + nz * nz + 0.00000001)
      normals[j] = Math.round(length * (nx * C + nz * S))
      normals[j + 1] = Math.round(length * ny)
      normals[j + 2] = Math.round(length * (-nx * S + nz * C))
      tint[t] = red
      tint[t + 1] = green
      tint[t + 2] = blue
      tint[t + 3] = id === 18 ? 127 : mask && data[k + 1] < 0.396 ? 255 : 0
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
  g.setAttribute('tint', new T.BufferAttribute(tint, 4, true))
  g.setIndex(new T.BufferAttribute(indices, 1))
  return g
}
