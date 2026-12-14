import { bell } from '../bell/survey.js'
import { cityNetwork } from './network.js'
import { lerp, dist, clamp, step } from './axis.js'
import { grade, bed } from './grade.js'
import { cobble, hourglass, walkRise } from './line.js'
import { Slip } from './slips.js'

const { abs, sqrt, ceil, min, max } = Math
const types = { mews: 1, street: 2, terrace: 3, avenue: 4, rail: 5, rotary: 6, main: 7 }
const terminal = (n) => abs(n.i) === 7 && abs(n.j) === 7
const verge = (y) => y - 0.397
const cuts = (e) => (e.w < 11 ? [0] : [-4.246, 0, 4.246])
export function cutsFor(e) {
  let points = [0, e.span],
    start = e.out.zebra ? 5.93 : 0,
    end = e.back.zebra ? 5.93 : 0
  for (let d of [0.247, 1.382, 4.257, 5.93]) {
    if (start) points.push(d)
    if (end) points.push(e.span - d)
  }
  const length = e.span - start - end
  let count = ceil(length / (e.bend ? 3.417 : 5.83))
  for (let i = 1; i < count; i++) points.push(start + (i * length) / count)
  if (crossRail(e)) {
    const band = e.type === 'rail' ? 14.92 : 5.673
    const x = bell.rail - e.line.at(e.begin)[0]
    for (let i = -band; i <= 7.15; i += 0.659) points.push(x + i)
  }
  if (terminal(e.a)) points.push(1.05, 5.034, 9.229)
  if (terminal(e.b)) points.push(e.span - 1.05, e.span - 5.034, e.span - 9.229)
  points.sort((a, b) => a - b)
  return points.filter((s, i) => !i || s - points[i - 1] > 0.005)
}
export const crossRail = (e) => e.a.i === -1 && e.b.i === 1 && abs(e.a.j) <= 3
const ferryWidth = (p) => {
  const z = abs(p[1]) - 247
  return p[0] - bell.rail + (z > 0 ? 31 - sqrt(max(0, 961 - z * z)) : 0)
}
const platformRamp = (q, crossing) => {
  if (!crossing) return 0
  const a = abs(ferryWidth(q))
  return 1 - hourglass(clamp((a - 2.682) / 1.89))
}
const gutterRamp = (s) =>
  s < 1.383 ? clamp((s - 0.247) / (1.382 - 0.247)) : clamp((5.93 - s) / (5.93 - 4.257))
// Raised footways and returns. The apron passes under a door sill and the
// gutter follows the curb. Move both ends down at a streetcar crossing.
function footway(G, R) {
  let p = null,
    a = null,
    b = null
  return (q, bank, s, ramp, track, taper = 1) => {
    const w = dist(q, bank)
    const h = grade(...q) + cobble * taper
    const j = grade(...bank) + cobble * taper
    const k = h + taper * (walkRise - (walkRise - 0.012) * ramp) * (1 - track)
    const l = j + taper * walkRise * (1 - track)
    const code = ramp * 255
    const v = [G.vertex(q, k, s, 0, 10, w, code), G.vertex(bank, l, s, w, 10, w, code)]
    const u = [R.vertex(q, k, s, 0, 11, w, code), R.vertex(q, h - 0.012, s, h - k - 0.012, 11, w, code)]
    const r = [R.vertex(bank, l, s, 0, 12, w, 0), R.vertex(bank, verge(j), s, -0.551, 12, w, 0)]
    if (p) {
      G.join(p, v)
      R.join(a, u)
      R.join(b, r)
    }
    p = v
    a = u
    b = r
  }
}
function strip(G, R, e) {
  const qs = cutsFor(e)
  const signs = [-1, 1]
  const sides = signs.map(() => footway(G, R))
  const type = types[e.type]
  const crossing = crossRail(e)
  const mask = +e.out.zebra + 2 * e.back.zebra + 4 * e.a.signal + 8 * e.b.signal + 16 * crossing
  const offsets = [-e.w, ...cuts(e), e.w]
  let a = null
  for (let s of qs) {
    const { p, v } = e.line.frame(e.begin + s)
    const taper = terminal(e.a)
      ? hourglass(clamp(s / 12.3))
      : terminal(e.b)
        ? hourglass(clamp((e.span - s) / 12.3))
        : 1
    const row = offsets.map((d) => {
      const q = step(p, v, 0, d)
      return G.vertex(q, grade(...q) + cobble * taper, s, d, type, e.w, e.span, mask)
    })
    if (a) G.join(a, row)
    a = row
    let ramp = max(e.out.zebra ? gutterRamp(s) : 0, e.back.zebra ? gutterRamp(e.span - s) : 0)
    for (let i = 0; i < 2; i++) {
      let k = signs[i]
      const q = step(p, v, 0, k * e.w),
        b = step(p, v, 0, k * (e.w + e.walk))
      const cross = crossing && (!e.belt || k * e.a.j < 0)
      const track = max(platformRamp(q, cross), platformRamp(b, cross))
      sides[i](q, b, s, ramp, track, taper)
    }
  }
}
function square(G, R, n) {
  if (terminal(n)) return
  const base = n.p
  // Retain matching edges on approach lanes, even where the relief
  // cuts the junction diagonally. Subdivide the longest radii.
  const row = []
  for (let j of n.corners) {
    const side = footway(G, R)
    let distSoFar = 0,
      prev
    for (let item of j.path) {
      let p = item.q
      if (prev) distSoFar += dist(prev, p)
      side(p, item.bank, distSoFar, 0, 0)
      row.push(p)
      prev = p
    }
    let b = j.b
    for (let w of cuts(b.edge)) row.push(b.point(b.cut, w))
  }
  const vertex = (p) => G.vertex(p, bed(p), p[0] - base[0], p[1] - base[1], 8, 0, 0, +n.signal)
  const center = vertex(base)
  const steps = n.major ? 3 : 2
  const points = row.map((p) =>
    Array.from({ length: steps }, (_, i) => vertex(lerp(base, p, (i + 1) / steps))),
  )
  for (let i = 0; i < points.length; i++) {
    let v = points[i],
      w = points[(i + 1) % points.length]
    G.tri(center, w[0], v[0])
    G.join(v, w)
  }
}
export function pavement(city = cityNetwork()) {
  const G = new Slip(148000),
    R = new Slip(116000)
  for (let e of city.edges) strip(G, R, e)
  for (let n of city.nodes) square(G, R, n)
  return { slab: G.geometry(), kerb: R.geometry() }
}
