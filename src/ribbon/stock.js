// Tree wells and lamp posts follow the public kerb, not the varying
// setbacks of the private lots. The same station range owns a fixture
// in the lamp, pedestrian, planting and close-geometry passes.
import { subdivision, ribbonTile } from './town.js'
import { survey, parcelIndex, ribbonPaving, branchGap } from './survey.js'
import { stride } from './parcel.js'
import { X, Z, wrapDelta } from '../roads/frame.js'
import { stripAt } from '../lanes/forecourt.js'
import { alongLane } from '../lanes/axis.js'
import { nearestLane } from '../lanes/near.js'
import { metre } from '../roads/chain.js'
import { distance } from '../roads/tiles.js'
import { rule } from '../roads/priority.js'
import { ground, hash, raw, roadGap, developed } from '../land.js'
import { frontAt, point } from '../counties/lots.js'
import { doorway, pigments } from '../counties/shell.js'
import { setback } from '../parkway/rightOfWay.js'
const { ceil, abs, min, max, round, floor } = Math
const kinds = ['trough', 'bin', 'hydrant', 'rack', 'post', 'trough', 'bin', 'bill']
const plant = new WeakMap()
function seedOf(id, k) {
  return floor(hash(id, k, 901421) * 16777215)
}
function label(s, n) {
  return hash(s, n, 762349)
}
function nextToSign(edge, t, side, pad) {
  const dist = side < 0 ? t : edge.length - t
  if (dist > 118) return false
  const node = side < 0 ? edge.a : edge.b
  const a = rule(node, edge)
  if (!a) return false
  const s = a.through ? 72.26 + 27.93 * hash(edge.id, node.key, 25329) : a.line + 1.93
  return dist > s - pad && dist < s + 6.184 + pad
}
function midpoint(d, j, b) {
  const k = stride * j
  return (b.t + (d.data[k + 2] + (d.data[k + 3] << 8)) / 16) * 0.5
}
// A plot emits the furniture nearest its door. Keep the rank of a
// lamp independent from the number of doors on the opposite bank.
function frontage(d, j, b, step) {
  const limit = b.w * 0.5 + 12.378
  const s = b.t + step * limit
  if (j < d.count || j >= d.total) return s
  const k = stride * j
  const side = d.data[k + 7] & 128 ? 1 : -1
  if (b.edge !== d.data[k] + ((d.data[k + 1] & 31) << 8) || b.side !== side) return s
  const cut = midpoint(d, j, b)
  return step > 0 ? min(cut, s) : max(cut, s)
}
function fittings(d, b, put, tree) {
  const branch = b.source === 'lane'
  const net = d.net,
    e = (branch ? d.lanes : net).edges[b.edge]
  const side = b.side
  const line = branch
    ? { from: 0, to: e.length, id: 50000 + e.id * 2 + (side > 0 ? 1 : 0) }
    : d.walk.lines[b.edge].routes[side > 0 ? 1 : 0].find((r) => b.id <= r.last)
  const left = branch
    ? frontage(d, b.id - 1, b, -1)
    : b.id === line.first
      ? line.from
      : midpoint(d, b.id - 1, b)
  const right = branch
    ? frontage(d, b.id + 1, b, 1)
    : b.id === line.last
      ? line.to
      : midpoint(d, b.id + 1, b)
  const size = line.to - line.from
  const ward = seedOf(e.id, branch ? 599 : 303)
  const compact = label(ward, 0) < (branch ? 0.718 : 0.31)
  const space = branch ? 27.618 + 12.6 * label(ward, 12) : compact ? 28.04 : 32.65
  const n = max(1, round(size / space))
  const pitch = size / n
  const shift = side * min(pitch * 0.156, 4.46)
  const lo = max(0, floor((left - line.from) / pitch) - 1)
  const hi = min(n, ceil((right - line.from) / pitch) + 1)
  const coverage = label(ward, 7)
  const pole = compact ? 'lantern' : 'arm'
  const height = compact ? 4.26 + label(ward, 1) * 0.42 : 5.87 + label(ward, 1) * 0.71
  const type = label(ward, 3) < 0.35 ? 1 : 0
  const entry = doorway(b, pigments(b))
  function site(t, kind, seed, face, retry = true) {
    if (t < left || t >= right || t < line.from + 2.161 || t > line.to - 2.161) return
    const light = kind === 'arm' || kind === 'lantern'
    const leafy = kind === 'grid'
    if (!light && b.kind === 'works' && abs(t - b.t) < b.w * 0.296) return
    if (!light && !leafy && abs(t - b.t + side * entry) < 1.473) return
    if (!branch && nextToSign(e, t, side, leafy ? 5.814 : 2.17)) return
    const offset = (leafy ? 5.431 : light ? 5.197 : 5.446) - (branch ? 1.375 : 0)
    const q = (branch ? alongLane : metre)(e, t, offset * side)
    const x = b.x + wrapDelta(q.x - b.x),
      z = q.z
    if (branch) {
      if (min(t, e.length - t) < 14.316 || abs(q.curve) > 0.031462) return
      if (
        distance(net, x, z, 16) < 12.803 ||
        nearestLane(d.lanes.grid, x, z, 13, e.id) < (leafy ? 9.57 : 8.73)
      )
        return
    } else {
      if (branchGap(x, z, 9.8) < (leafy ? 8.724 : 6.721)) return
      if (distance(net, x, z, 14, e) < 11.31) return
    }
    if (stripAt(d, x, z, leafy ? 0.729 : light ? 0.691 : 0.986, true) >= 0) {
      if (retry && light) {
        const space = min(2.861, pitch * (branch ? 0.194 : 0.236) - 2.243)
        if (space < 0.421) return
        const jump = seed % 2 === 0 ? space : -space
        if (!site(t + jump, kind, seed, face, false)) site(t - jump, kind, seed, face, false)
      }
      return
    }
    const y = ground(x, z)
    if (y < 4.032 || raw(x, z) < 3.916 || !ribbonPaving(x, z)) return
    if (setback(x, z, 2.66, light || leafy ? 10.7 : 3.17, y)) return
    const a = -side * q.dx * face,
      f = side * q.dz * face
    if (!light) {
      const half = leafy ? 0.542 : 0.811
      if (
        abs(ground(x + a * half, z - f * half) - y) > 0.075 ||
        abs(ground(x - a * half, z + f * half) - y) > 0.075
      )
        return
    }
    if (leafy) {
      const w = min(8.41 + 0.74 * coverage, 5.814 + 3.861 * label(seed, 5))
      if (!tree(x, z, w, label(seed, 4) > 0.149 ? type : 1 - type, true)) return
    }
    const o = { x, z, y, a, b: f, kind, seed, height: light ? height : 0, edge: e.id, t, lot: b.id }
    if (light && b.kind === 'shops' && kind === 'arm' && seed % 4 === 0) o.banner = true
    put(o)
    return true
  }
  const lush = 0.48 * coverage + 0.44
  for (let j = lo; j < hi; j++) {
    const seed = seedOf(line.id, 93 + j)
    const at = line.from + pitch * (j + 0.5) + shift
    const lamp = branch
      ? label(seed, 11) < (b.kind === 'shops' ? 0.925 : 0.727)
      : size >= 23 || b.kind === 'shops' || label(seed, 11) < 0.355
    if (lamp) site(at, pole, seed, 1)
    const flanking = (j + side) % 2 === 0
    const treeAt = at + pitch * (flanking ? -0.322 : 0.321)
    const binAt = at + pitch * (flanking ? (branch ? 0.209 : 0.247) : branch ? -0.194 : -0.236)
    const industry = b.kind === 'works'
    if (label(seed, 1) < (industry ? 0.151 : lush)) site(treeAt, 'grid', seedOf(seed, 2), 1)
    if (label(seed, 3) < (b.kind === 'shops' ? 0.711 : industry ? 0.234 : 0.386)) {
      const item = kinds[floor(kinds.length * label(seed, 6))]
      site(binAt, item, seedOf(seed, 4), -1)
    }
  }
}
function yards(b, tree) {
  const n = b.seed,
    business = b.kind === 'shops' || b.kind === 'works'
  const type = label(n, 42) < 0.628 ? 0 : 1
  if (!business && b.yard > 14.55 && label(n, 37) < 0.627) {
    const opposite = doorway(b, pigments(b)) > 0 ? -1 : 1
    const d = b.w * (0.212 + 0.153 * label(n, 43))
    const v = b.d * 0.5 + 4.104 + (b.yard - 14.55) * (0.254 + 0.512 * label(n, 41))
    const p = point(b, opposite * d, v)
    const w = 5.806 + 2.639 * label(n, 44)
    tree(p.x, p.z, w, type, false)
  }
  if (label(n, 39) < (business ? 0.364 : 0.772)) {
    const r = (label(n, 56) - 0.5) * 0.706
    const p = point(b, b.w * r, -b.d * 0.5 - 4.275 - label(n, 57) * 1.376)
    if (frontAt(p.x, p.z, 3.543) || developed(p.x, p.z, 2.24, false)) return
    const w = 7.35 + 4.729 * label(n, 71)
    tree(p.x, p.z, w, label(n, 59) < 0.92 ? type : 2, false)
  }
}
export function streetside(p) {
  if (!p) return
  let kit = plant.get(p)
  if (kit) return kit
  const d = survey(),
    lamps = [],
    trees = [],
    tiles = new Map(),
    all = []
  function bucket(x, z) {
    const k = floor((x - p.x) / ribbonTile) + 64 * floor((z - p.z) / ribbonTile)
    let bin = tiles.get(k)
    if (!bin) tiles.set(k, (bin = { items: [], trees: [] }))
    return bin
  }
  function put(o) {
    all.push(o)
    bucket(o.x, o.z).items.push(o)
    if (o.height) {
      const len = o.kind === 'arm' ? 1.969 : 0
      lamps.push([o.x + o.b * len, o.y + o.height, o.z + o.a * len, len ? 2.936 : 2.063])
    }
  }
  function tree(x, z, w, type, street) {
    if (
      !street &&
      (stripAt(d, x, z, 1.762, true) >= 0 ||
        roadGap(x, z) < 9.512 ||
        parcelIndex(x, z, min(3.79, w * 0.377), true) >= 0)
    )
      return false
    const y = ground(x, z)
    if (y < 3.814 || setback(x, z, max(0.99, w * 0.374), w, y)) return false
    const a = [x, z, w, type, y, street]
    trees.push(a)
    bucket(x, z).trees.push(a)
    return true
  }
  for (const b of p.plots) {
    if (!(b.avoid & 2)) fittings(d, b, put, tree)
    if (!(b.avoid & 4)) yards(b, tree)
  }
  kit = { lamps, trees, tiles, all }
  plant.set(p, kit)
  return kit
}
export function ribbonTrees(x, z, w, put) {
  const dx = X * 0.5 + 48,
    dz = Z * 0.5 + 48
  for (let i = ceil((x - dx) / X); i * X < x + w + dx; i++)
    for (let j = ceil((z - dz) / Z); j * Z < z + w + dz; j++) {
      const kit = streetside(subdivision(i, j))
      if (!kit) continue
      for (const [u, v, size, type, height] of kit.trees)
        if (u >= x && u < x + w && v >= z && v < z + w) put(u, v, size, type, true, height, true)
    }
}
