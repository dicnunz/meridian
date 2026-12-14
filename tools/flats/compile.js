import { writeFileSync } from 'node:fs'
import { Room, shell } from './set.js'
import { canvas, portal, pendant, plant, books } from './art.js'
export function prototype(i) {
  const B = new Room(i)
  shell(B)
  B.edge(0, 0, 0.0, () => canvas(B, 0, 1.833, 0.063, 1.47, 1.345, i))
  B.edge(1, 0, 0.0, () => portal(B, 0, 1.649, 0.067, 1.358, 1.451, false))
  B.at(5, 0, 0, -3.721, () => books(B, -1.21, 1.11, 0, 0, i))
  B.at(6, 0, 0, -2.16, () => pendant(B, 0, 2.674, 0, 0.241, i % 2))
  B.at(7, 1.158, 0, -0.817, () => plant(B, 0, 0, 0, 1.71, i))
  return B
}
export function write(rooms, file) {
  const out = []
  const count = new Int32Array([rooms.length])
  out.push(Buffer.from(count.buffer))
  let faces = 0,
    lights = 0
  for (let B of rooms) {
    const n = B.layers.length
    if (!n || B.c.length !== 16 * n || B.p.length !== 12 * n) throw Error('Invalid face tags')
    const v = new Float32Array(2 + 29 * n + 7 * B.lights.length)
    const counts = new Int32Array(v.buffer)
    counts[0] = n
    counts[1] = B.lights.length
    let off = 2
    for (let i = 0; i < n; i++) {
      const c = 16 * i
      const norm = B.curves?.get(i)
      const k = B.profiles[i] >>> 16
      const scale = k === 2 || k > 4 ? 1 / ((B.profiles[i] % 65536) / 4096) : 1
      for (let j = 0; j < 12; j++) v[off++] = B.p[12 * i + j]
      for (let j = 0; j < 3; j++) v[off++] = B.c[c + j] * scale
      for (let j = 0; j < 12; j++) v[off++] = norm ? norm[j] : 0
      v[off++] = B.c[c + 3]
      v[off++] = B.layers[i]
    }
    if (B.lights.length) v.set(B.lights.flat(), off)
    if (!v.every(Number.isFinite)) throw Error('Invalid component at set ' + B.id)
    out.push(Buffer.from(v.buffer))
    faces += n
    lights += B.lights.length
  }
  writeFileSync(file, Buffer.concat(out))
  console.log({ rooms: rooms.length, faces, lights })
}
if (process.argv[1].endsWith('/flats/compile.js'))
  write(
    Array.from({ length: 4 }, (_, i) => prototype(i)),
    process.argv[2],
  )
