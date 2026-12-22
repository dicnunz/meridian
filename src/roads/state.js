// A single decoded network per terrain client. The remaining modelling
// workers never request streets and incur no cost for the spatial index.
import { roadPacket } from './table.js'
import { readNetwork } from './chain.js'
import { buildTiles } from './tiles.js'
import { nodeKey, X } from './frame.js'
import { library } from '../archive.js'
let active = null,
  prepared,
  source
export function useAlignment(legacy = false, packet = roadPacket) {
  if (legacy) {
    active = null
    return null
  }
  if (!packet) throw Error('Missing road survey')
  if (packet !== source) {
    const net = buildTiles(readNetwork(packet))
    net.spines = []
    for (const e of net.edges) if (e.basis === 1) net.spines[e.a.key] = e
    net.plans = []
    for (const [id, q] of JSON.parse(new TextDecoder().decode(library(packet[3])))) net.plans[id] = q
    prepared = net
    source = packet
  }
  active = prepared
  return active
}
export const streets = () => active
export const builtUp = (i, j) => !!(active?.nodes[nodeKey(i, j)]?.flags & 1)
export function charter(i, j) {
  const p = active?.plans[nodeKey(i, j)]
  if (!p || p.i === i) return p
  const a = { ...p, x: i * X, i }
  if (a.mill) a.mx = a.x + a.offset
  return a
}
