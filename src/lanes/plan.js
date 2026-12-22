// The same survey runs on the main thread and in the mesh workshop.
// Coordinates are 1/256 metre binary fractions. Each local projection,
// right-of-way query and building orientation sees identical tangents.
import { library } from '../archive.js'
import { axis, scale } from './axis.js'
import { indexLane } from './near.js'
import { stride } from '../ribbon/parcel.js'
export const rowSize = 18,
  prologue = 10
const turn = (v) => (v >>> 1) ^ -(v & 1)
export function readLanes(packet) {
  if (!packet) return null
  const raw = library(packet)
  const intro = new DataView(raw.buffer, raw.byteOffset, prologue)
  const n = intro.getUint16(0, true)
  const count = intro.getUint32(2, true)
  const points = intro.getUint32(6, true)
  const base = prologue + n * rowSize
  const start = base + 4 * points
  if (start + count * stride !== raw.length) throw Error('Lane record length mismatch')
  const grid = new Map(),
    edges = []
  const slab = new Float64Array(points * 11)
  let at = base
  const job = new Uint8Array(rowSize)
  const header = new DataView(job.buffer)
  const crossroads = []
  const end = (k) => {
    const code = header.getUint16(k, true)
    return {
      lane: !!(code & 32768),
      edge: code & 8191,
      side: code & 16384 ? 1 : -1,
      t: header.getUint16(k + 2, true) / 16,
    }
  }
  let metres = 0
  for (let i = 0; i < n; i++) {
    for (let col = 0; col < rowSize; col++) job[col] = raw[prologue + col * n + i]
    let x = header.getInt32(0, true),
      z = header.getInt32(4, true)
    const a = end(8),
      b = end(12)
    const length = header.getUint16(16, true)
    const coords = [x / scale, z / scale]
    let dx = 0,
      dz = 0
    for (let j = 0; j < length; j++, at++) {
      dx += turn(raw[at] + (raw[at + 2 * points] << 8))
      dz += turn(raw[at + points] + (raw[at + 3 * points] << 8))
      x += dx
      z += dz
      coords.push(x / scale, z / scale)
    }
    const e = axis(coords, i, undefined, undefined, slab, at - base - length)
    e.a = a
    e.b = b
    e.cuts = []
    // Each end belongs to an older street. Reverse indices let
    // approaching traffic anticipate the next available turn.
    for (const p of [a, b]) {
      const exits = p.lane ? edges[p.edge].cuts : (crossroads[p.edge] ??= [])
      exits.push({ edge: e.id, t: p.t, side: p.side, back: p === b })
    }
    edges.push(e)
    indexLane(grid, e)
    metres += e.length
  }
  if (at !== base + points) throw Error('Unterminated lane list')
  const compare = (a, b) => a.t - b.t
  for (const e of edges) e.cuts.sort(compare)
  for (const a of crossroads) if (a) a.sort(compare)
  const data = new Uint8Array(stride * count)
  for (let j = 0; j < stride; j++)
    for (let i = 0; i < count; i++) data[i * stride + j] = raw[start + j * count + i]
  return { lane: true, edges, grid, count, points, metres, crossroads, data, packet }
}
