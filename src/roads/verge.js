// Meridian roads are single-valued in their own northing. This lookup
// is independent of longitudinal parcel pitch and has no tile-size
// restrictions. It also works across the wrap and outside a bridge.
import { nodeKey, X, Z, shift } from './frame.js'
import { sample } from './chain.js'
import { streets } from './state.js'
const { round, abs } = Math
export function through(net, i, z) {
  if (!net || z > 50000 || z < -50000) return null
  const j = round(z / Z)
  const a = net.spines[nodeKey(i, j - 1)]
  if (a && z >= a.lo && z <= a.hi) return a
  const b = net.spines[nodeKey(i, j)]
  return b && z >= b.lo && z <= b.hi ? b : null
}
export function aligned(e, i, z) {
  return (i - e.a.i) * X + sample(e, z)
}
export function spineX(i, z, net = streets()) {
  if (!net) return i * X + shift(z)
  const edge = through(net, i, z)
  return edge ? aligned(edge, i, z) : NaN
}
export function streetRow(net, i, z) {
  const e = through(net, i, z)
  if (!e || z - e.lo < 32 || e.hi - z < 32 || abs(sample(e, z, 1)) > 0.53) return null
  // Avoid entering drives on the inside of a switchback hairpin.
  if (e.f.fine && abs(sample(e, z, 2)) > 0.006) return null
  const offset = round(64 * (sample(e, z) - e.a.i * X))
  if (offset < -32767 || offset > 32767) throw Error('Row outside address book')
  return offset
}
