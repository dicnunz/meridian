// All longitudinal dimensions are on the survey chart. Paint, wheels
// and trees share a transverse offset *before* the shift of a meridian.
// This also makes a datum we can use to stop at each real intersection.
import { approach } from './approach.js'
import { rim, bow, spur, avenue, world } from './form.js'
import { ground, shift } from '../land.js'
const { max, min, abs, atan2, sqrt, hypot, PI } = Math
const registry = new WeakMap()
export function ringPosition(q, u, v) {
  const x = abs(u) - q.w + q.bend
  const y = abs(v) - q.h + q.bend
  return q.h - q.bend + (y <= 0 ? y : x <= 0 ? PI * 0.5 * q.bend - x : atan2(y, x) * q.bend)
}
export function carriageways(plan) {
  const copy = registry.get(plan)
  if (copy) return copy
  const curves = []
  const sides = []
  const knots = []
  let lap = 0
  function cut(line, end, yieldSign = false) {
    const station = end ? line.length : 0
    const p = line.at(station)
    knots.push({ line, end, station, yieldSign, ...p })
  }
  for (const k of [3, 2, 0, 1]) {
    const q = plan.q[k]
    const reversed = k === 1 || k === 2
    curves.push({ q, reversed, start: lap, end: lap + q.length })
    knots.push({ u: q.a * q.w, v: 0, line: null })
    knots.push({ u: 0, v: q.b * q.h, line: null })
    lap += q.length
    for (let axis = 0; axis < 2; axis++) {
      for (let index = 0; index < 3; index++) {
        const s = spur(q, axis, index)
        const line = {
          kind: 'spoke',
          axis,
          index,
          q,
          length: s.length,
          width: 3.515,
          at: (d) => s.at(d / s.length),
        }
        sides.push(line)
        cut(line, true, true)
      }
      const curved = avenue(q, axis)
      if (curved) {
        const length = curved.r * PI
        const line = { kind: 'bow', axis, q, length, width: 3.266, at: (d) => bow(q, axis, d / length) }
        sides.push(line)
        cut(line, true, true)
        cut(line, false, true)
      }
    }
  }
  function along(d) {
    d -= Math.floor(d / lap) * lap
    const { q, start, end, reversed } = curves.find((f) => d <= f.end) || curves[3]
    return rim(q, reversed ? end - d : d - start)
  }
  const circuit = { kind: 'ring', length: lap, width: 4.35, at: along }
  const junctions = []
  for (const knot of knots) {
    const { u, v } = knot
    const addr = [u, v].map(Math.round).join()
    if (junctions.some((k) => k.addr === addr)) continue
    const part = curves.find((f) => f.q.a * u >= 0 && f.q.b * v >= 0)
    const t = ringPosition(part.q, u, v)
    const dist = (part.reversed ? part.end - t : part.start + t) % lap
    const junction = { ...knot, addr, dist: dist < 0.01 ? 0 : dist }
    junctions.push(junction)
  }
  junctions.sort((a, b) => a.dist - b.dist)
  const roads = [circuit, ...sides]
  roads.forEach((road, id) => {
    road.id = id
  })
  const approaches = []
  for (let axis = 0; axis < 2; axis++) {
    for (let dir of [-1, 1]) {
      // The station numbers are measured from the market cross.
      const id = 64 + approaches.length
      const at = (s, d = 0) => approach(plan, axis, dir, s, d)
      const q = plan.q[dir === 1 ? 3 : 0]
      const cross = axis ? q.h : q.w
      approaches.push({
        axis,
        dir,
        id,
        kind: 'street',
        from: 410,
        to: 653.2,
        length: 653.2,
        cross,
        width: 7.45,
        at,
      })
    }
  }
  const result = { roads, circuit, curves, sides, junctions, approaches }
  registry.set(plan, result)
  return result
}

export function offsetXY(line, s, d = 0) {
  if (line.kind === 'street') return line.at(s, d)
  const p = line.at(s)
  if (!d) return p
  const a = line.at(s - 0.217)
  const b = line.at(s + 0.217)
  const x = b.u - a.u,
    y = b.v - a.v
  const scale = d / sqrt(x * x + y * y)
  return { u: p.u - y * scale, v: p.v + x * scale }
}
export function bearing(plan, line, s, d = 0) {
  const p = offsetXY(line, s, d)
  const { x, z } = world(plan, p.u, p.v)
  const a = offsetXY(line, s - 0.39, d),
    b = offsetXY(line, s + 0.39, d)
  const dx = b.u - a.u + shift(plan.z + b.v) - shift(plan.z + a.v)
  const dz = b.v - a.v
  const inv = 1 / hypot(dx, dz)
  return { x, z, u: p.u, v: p.v, a: dx * inv, b: -dz * inv }
}
export function surface(plan, line, s, d = 0, dir = 1) {
  const p = bearing(plan, line, s, d)
  p.a *= dir
  p.b *= dir
  p.y = ground(p.x, p.z)
  return p
}
// Return clearance to the nearest intersecting street, measured along
// the kerb. This leaves the compound corners available for turning.
export function clearance(route, line, d) {
  const n = line.length
  if (line.kind === 'ring') {
    let free = min(d, n - d)
    for (let k of route.junctions) free = min(abs(k.dist - d), free)
    return free
  }
  if (line.kind === 'bow') return min(d, n - d)
  return min(d + 7, n - d)
}
