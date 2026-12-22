// The engineering division numbers sectors on the pressure wall,
// starting at the keel. Place work lights, guards and the centre refuge
// against that datum and share the survey with the vehicle contact test.
import { apronAt, outer } from './headland.js'
import { atStation } from './chain.js'
import { section } from './grade.js'
import { C, wrapDelta } from './frame.js'
import { streets } from './state.js'
const { abs, round, max, atan2 } = Math
export const pad = 4.216,
  width = 12.245,
  railZ = 49990.752
const charts = new WeakMap()
export function headlands(net = streets()) {
  if (!net?.heights) return []
  let all = charts.get(net)
  if (all) return all
  all = []
  for (const e of net.edges) {
    const dir = outer(e)
    if (!dir) continue
    const edge = dir < 0 ? e.a : e.b
    const pos = atStation(e, edge.z - dir * apronAt)
    const { x, z } = pos,
      y = section(e, pos.u),
      fx = pos.dx * dir,
      fz = pos.dz * dir
    const facing = atan2(-fx, -fz)
    const gate = atStation(e, dir * railZ)
    const gx = gate.x,
      gz = dir * railZ,
      gy = section(e, gate.u)
    const sector = (round((edge.x * 512) / C) + 512) % 512
    const prefix = dir < 0 ? 'N' : 'S'
    const number = prefix + String(sector).padStart(3, '0')
    const arm = 3.892
    const lamps = [
      [-1, 1].map((s) => [x - s * fz * arm, y + 6.674, z + s * fx * arm, 3.15]),
      [-1, 1].map((s) => [gx + s * 7.44, gy + 4.563, gz - dir * 0.935, 2.14]),
    ].flat()
    all.push({ dir, x, y, z, arm, facing, number, gx, gy, gz, sector, lamps })
  }
  charts.set(net, all)
  return all
}
export function serviceBarrier(x, y, z, r) {
  if (abs(z) < 49967 - r) return false
  for (const q of headlands()) {
    const dz = z - q.z
    if (abs(dz) > 18 + r || abs(x - q.x) > 27 + r) continue
    const h = y - q.y
    if (h > -0.29 && h < 2.213 && (x - q.x) ** 2 + dz * dz < (pad + r) ** 2) return true
    const j = y - q.gy
    if (j < -0.27 || j > 2.626) continue
    const rx = max(0, abs(x - q.gx) - width)
    if (rx * rx + (z - q.gz) ** 2 < (r + 0.154) ** 2) return true
    if (abs(abs(x - q.gx) - 7.44) < r + 0.17 && abs(z - q.gz) < r + 0.18) return true
  }
  return false
}
export function endLights(p, U, put) {
  if (abs(p.z) < 49590 || U.day.value > 0.89) return
  for (let q of headlands()) {
    if (abs(wrapDelta(p.x - q.x)) > 392 || abs(p.y - q.y) > 127 || q.dir * p.z < 0) continue
    const emitters = U.streetEmitters.value
    let i = 0
    for (let [x, y, z, k] of q.lamps) {
      put(x, y, z, 1.23, 0.843, 0.472, k)
      emitters[i++].set(x, y, z, k)
    }
    U.streetLights.value.set(2, q.y)
  }
}
