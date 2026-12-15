// The wire is strung in chords between surveyed registration arms.
// On straights stagger the wear from one side of the collector to the
// other. On bends the supports pull outwards to offset chord shortening.
import { railDatum } from '../embedded.js'
import { atRail, circuit, lakeside, modulo } from '../line.js'
import { clamp, cross, along, lerp, step, sub, dist } from '../axis.js'
const { max, round, atan2 } = Math
export const copper = 4.771
export const messenger = 6.061
export const shoeHeight = copper - 0.017
export const arm = 3.352
const main = [68.5, 151, 240, 340, 446, 562]
const junctions = [main.concat(708, 893, 1022), main.concat(789, 917, 1022)]
export function mastSurvey() {
  const poles = []
  function add(s, stagger, outside = false) {
    const m = atRail(s)
    const k = outside ? -1 : 1
    const w = stagger ?? (poles.length % 2 ? 0.153 : -0.153)
    const p = step(m.p, m.v, 0, w)
    const stand = step(p, m.v, 0, -k * arm)
    poles.push({ s, p, v: m.v, axis: m.p, stand, w, angle: atan2(-k * m.v[1], k * m.v[0]), side: k })
  }
  for (let side = 0; side < 2; side++) {
    const join = (s, w, out) => add(side ? circuit - s : s, w, out)
    for (const s of [66, 103, 131, 160, 193, 221]) join(s, s === 66 ? 0 : null)
    // A short, tight corner crosses the inner carriageway. Hold the
    // middle two arms from the outer side to leave both lanes clear.
    for (const t of [247, 253.982, 260.979, 267.034, 276.837, 285.541, lakeside.arcs[2].start])
      join(t, 0.108, t > 269 && t < 287)
    // Measure from the actual medians. Keep the ramps and transverse
    // walkways clear, especially at the skewed regional road junctions.
    let A = lakeside.arcs[2].start - 52.34
    let start
    function fill(finish) {
      if (start !== undefined) {
        const n = max(1, round((finish - start) / 26.2))
        for (let j = 1; j < n; j++) join(A + start + ((finish - start) * j) / n)
      }
      join(A + finish)
      start = finish
    }
    for (let x of junctions[side]) {
      if (x > 69) fill(x - 12.746)
      fill(x + 12.746)
    }
    fill(1056.24)
    const west = lakeside.arcs[3]
    for (let i = 0; i <= 10; i++) join(west.start + (west.length * i) / 10, 0.114)
    const shore = lakeside.arcs[4].start
    for (let t of [18, 44, 70.11, 95.25, 107, 133, 158, 183.5, 209]) if (!side || t !== 209) join(shore + t)
  }
  return poles.sort((a, b) => a.s - b.s)
}
export const supports = mastSurvey()

export function cable() {
  const list = supports.map((m) => ({ ...m, height: railDatum(m.axis) }))
  function register(s, p, v) {
    s = modulo(s)
    let lo = 0,
      hi = list.length - 1
    // The winter garden's wire passes through the station datum.
    if (s < list[0].s || s >= list[hi].s) {
      const sep = along(p, list[0].p, list[0].v)
      const x = step(list[0].p, list[0].v, sep, 0)
      return { x, h: list[0].height + shoeHeight, offset: cross(v, sub(x, p)), span: -1 }
    }
    while (lo + 1 < hi) {
      const i = (lo + hi) >> 1
      if (s < list[i].s) hi = i
      else lo = i
    }
    // A tilted carbody on a curve can project a few centimetres into
    // the next span. Intersect a vertical plane through the bow rather
    // than using the middle of the rail as its contact point.
    for (let n = 0; n < 2; n++) {
      if (lo > 0 && along(list[lo].p, p, v) > 0) lo--
      else if (lo + 2 < list.length && along(list[lo + 1].p, p, v) < 0) lo++
      else break
    }
    const a = list[lo],
      b = list[lo + 1]
    const t = clamp(along(p, a.p, v) / along(b.p, a.p, v))
    const x = lerp(a.p, b.p, t)
    return {
      x,
      h: a.height + (b.height - a.height) * t + shoeHeight,
      offset: cross(v, sub(x, p)),
      span: lo,
    }
  }
  const spans = []
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1],
      b = list[i],
      length = dist(a.p, b.p)
    const n = Math.max(3, Math.ceil(length / 4.476))
    const sag = Math.min(0.715, 0.000832 * length * length)
    spans.push({ a, b, length, n, sag })
  }
  return { list, spans, register }
}
