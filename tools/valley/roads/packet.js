import { vAt, wrapDelta, hermite } from '../../../src/roads/frame.js'
import { deflateRawSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { pitch, readNetwork, linkKey, makeNode, makeSpan } from '../../../src/roads/chain.js'
import { initialise } from './basins.js'
import { survey, select } from './routes.js'
import { suburbs } from '../../../src/counties/form.js'
import { align } from './alignment.js'
const { abs, round, max, min } = Math
const mm = (v) => round(v * 1000)
// Extrapolate a short cubic on the far side of a junction. This keeps
// the tangent estimate at the join free of fictitious incoming bends.
function overrun(e, at, step) {
  const a = e.chart(at),
    b = e.chart(at + step),
    c = e.chart(at + 2 * step),
    d = e.chart(at + 3 * step)
  const first = b - a,
    second = c - 2 * b + a,
    third = d - 3 * c + 3 * b - a
  return (u) => {
    let t = (u - at) / step
    return a + t * (first + (t - 1) * (0.5 * second + ((t - 2) * third) / 6))
  }
}
function clampEnds(p, edge, at, target) {
  const j = at / edge.f.h - edge.left
  const i = Math.floor(j)
  const m = (i) => (p[i - 2] - p[i + 2] + 8 * (p[i + 1] - p[i - 1])) / 12
  const delta = target - hermite(p[i], p[i + 1], m(i), m(i + 1), j - i)
  for (let k = 0; k < p.length; k++) {
    const r = min(1, max(0, (abs(k - j) - 3) * 0.25))
    p[k] += delta * (1 - r * r * (3 - 2 * r))
  }
}
function prepare() {
  initialise()
  let g = survey(),
    { active } = select(g)
  align(g, active)
  const index = []
  const nodes = []
  for (let q of g.nodes.values()) {
    if (!q.network.length) continue
    const flags = +q.city + (q.mill ? 2 : 0) + (q.keep ? 4 : 0) + (q.terminal ? 8 : 0) + (q.fixed ? 16 : 0)
    const node = makeNode(q.k, mm(q.mx) / 1000, mm(q.mz) / 1000, flags)
    index[q.k] = node
    nodes.push(node)
  }
  nodes.sort((a, b) => a.key - b.key)
  const spans = active
    .map((e) => {
      const a = index[e.a.k],
        b = index[e.b.k]
      assert.equal(linkKey(a.key, e.basis), b.key)
      const edge = makeSpan(a, b, e.basis, 0)
      const lo = overrun(e, e.lo, 3.71),
        hi = overrun(e, e.hi, -3.71)
      const p = new Float64Array(edge.n)
      for (let j = 0; j < edge.n; j++) {
        const u = (edge.left + j) * edge.f.h
        p[j] = u < e.lo ? lo(u) : u > e.hi ? hi(u) : e.chart(u)
      }
      clampEnds(p, edge, edge.lo, vAt(edge.f, a.x, a.z))
      clampEnds(p, edge, edge.hi, vAt(edge.f, a.x + wrapDelta(b.x - a.x), b.z))
      p[0] = p[1] - 0.5 * (p[2] - p[1])
      p[edge.n - 1] = p[edge.n - 2] + 0.5 * (p[edge.n - 2] - p[edge.n - 3])
      const samples = Int32Array.from(p, (x) => round(x * pitch))
      return { edge, samples, code: a.key * 4 + edge.basis, e }
    })
    .sort((a, b) => a.code - b.code)
  return { spans, nodes, g }
}
export function save() {
  const { spans, nodes, g } = prepare()
  const total = spans.reduce((n, q) => n + q.samples.length, 0)
  const offset = 8 + nodes.length * 12 + spans.length * 6
  const packet = Buffer.alloc(offset + 2 * total)
  let k = 0
  const u16 = (x) => {
    packet.writeUInt16LE(x, k)
    k += 2
  }
  const i32 = (x) => {
    packet.writeInt32LE(x, k)
    k += 4
  }
  u16(nodes.length)
  u16(spans.length)
  i32(total)
  for (let q of nodes) {
    u16(q.key)
    i32(mm(q.x))
    i32(mm(q.z))
    u16(q.flags)
  }
  let j = 0,
    left = 0
  for (let { code, samples } of spans) {
    u16(code)
    let previous = samples[0],
      d = 0
    i32(previous)
    j++
    for (let r = 1; r < samples.length; r++, j++) {
      let next = samples[r],
        dx = next - previous,
        delta = dx - d
      const word = (delta << 1) ^ (delta >> 31)
      left = max(left, abs(delta))
      assert(word >= 0 && word < 65536, 'Difference exceeds 16 bits ' + [code, delta, r, samples.length])
      packet[offset + j] = word
      packet[offset + total + j] = word >> 8
      d = dx
      previous = next
    }
  }
  assert.equal(j, total)
  assert.equal(k, offset)
  const packed = deflateRawSync(packet, { level: 9 })
  // The original districts were chosen using elevations on the old
  // mountains. Retain their actual surveys when we widen a valley so
  // we cannot silently create a shopfront away from an active road.
  const charters = []
  for (let n of nodes) {
    const q = n.flags & 2 ? g.nodes.get(n.key).mill : n.flags & 1 ? suburbs(n.i, n.j) : null
    if (q) charters.push([n.key, q])
  }
  const plans = Buffer.from(JSON.stringify(charters))
  const book = deflateRawSync(plans, { level: 9 })
  const data = [
    packed.toString('base64'),
    packet.length,
    null,
    [book.toString('base64'), plans.length, null],
  ]
  const t = performance.now()
  const net = readNetwork(data)
  const sec = performance.now() - t
  let worst = 0,
    length = 0
  for (let e of net.edges) {
    const { samples } = spans[e.id]
    for (let k = 0; k < samples.length; k++) worst = max(worst, abs(e.values[k] - samples[k] / pitch))
    length += e.length
  }
  assert.equal(worst, 0)
  console.log({
    nodes: nodes.length,
    edges: spans.length,
    total,
    delta: left,
    bytes: packed.length,
    settlements: charters.length,
    planBytes: book.length,
    restore: round(sec),
    length,
  })
  return { data, net, spans }
}
export function write(data, path) {
  if (path.endsWith('.js'))
    writeFileSync(
      path,
      '// Generated by tools/valley/roads/packet.js\nexport const roadPacket=' +
        JSON.stringify(data) +
        '\n',
    )
  else writeFileSync(path, JSON.stringify(data))
}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const { data } = save()
  write(data, process.argv[2] || 'qa/works/tmp/net.json')
}
