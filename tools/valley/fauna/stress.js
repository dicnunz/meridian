import { contacts } from '../people/shell.js'
import { Matrix4, Vector3 } from 'three'
import assert from 'node:assert/strict'
import { bovine } from '../../../src/cattle.js'
import { poseBovine } from '../../../src/gait.js'
import { archive, rawPacket } from '../../encode.js'
globalThis.dairyData = archive('dairy')
dairyData.push(rawPacket('pastern.bin'))
const g = bovine(Number(process.argv[2] ?? 2))
const { position: P, tint: T, joint: J, secondary: S, third: A, normal: N } = g.attributes
const m = Array.from({ length: 19 }, () => new Matrix4())
const actors = {
  stand: [0, 1, 1],
  graze: [0, 0, 4],
  step: [0.83, 1, 1],
  walking: [0.774, 1, 4, 0.359],
  striding: [0.742, 1, 4, 0.669],
  standstill: [0, 1, 2, 0, 1.21],
}
const poses = Number(process.env.POSES ?? 48)
for (let i = 0; i < poses; i++) {
  const phase = i * 0.317
  const slopeU = 0.159 * Math.sin(Math.PI * 0.575 * i),
    slopeV = 0.174 * Math.cos(0.826 * i)
  const next = i % 5 === 1 && i % 3 !== 2
  const travel = i % 3 === 0 ? 0 : next ? 0 : Math.min(1, (i % 10) * 0.141)
  const tilt = next ? 0.6 + 2.041 * Math.sin(i * 0.494) : 0
  const t = i * 0.693
  actors['field' + i] = [
    next ? 0.0 : 0.836 * Math.max(0, travel - 0.3),
    travel,
    t,
    phase,
    tilt,
    slopeU,
    slopeV,
  ]
}
const vertices = []
const temp = new Matrix4()
let h = 0
while (T.getW(h) === 11) {
  const i = h++
  vertices.push({
    base: new Vector3().fromBufferAttribute(P, i),
    n: new Vector3().fromBufferAttribute(N, i),
    j: J.getX(i),
    j1: S.getX(i),
    j2: A.getX(i),
    w: S.getY(i),
    v: A.getY(i),
    q: new Vector3(),
    norm: new Vector3(),
  })
}
function transform({ base, n, j, j1, j2, w, v, q, norm }) {
  const a = m[j].elements,
    b = m[j1].elements,
    c = m[j2].elements
  for (let k = 0; k < 16; k++) temp.elements[k] = (1 - w - v) * a[k] + w * b[k] + v * c[k]
  norm.copy(n).transformDirection(temp)
  q.copy(base).applyMatrix4(temp)
  const S = (a, b, x) => {
    const d = Math.max(0, Math.min(1, (x - a) / (b - a)))
    return d * d * (3 - 2 * d)
  }
  const a1 = m[0].elements,
    b1 = m[1].elements
  let t = S(0.18, 0.852, 1 - a1[4] * b1[4] - a1[5] * b1[5] - a1[6] * b1[6])
  const { x, y, z } = base
  const pressure =
    S(0.553, 0.918, z) *
    (1 - S(0.99, 1.208, z)) *
    (1 - S(0.059, 0.319, Math.abs(x))) *
    (1 - S(1.031, 1.278, y))
  let offset = pressure * t * 0.238 * (S(0.684, 0.998, y) - 0.358)
  q.x += a1[8] * offset
  q.y += a1[9] * offset
  q.z += a1[10] * offset
}
const es = []
const tris = []
let minLen = 10
for (let i = 0; i < g.index.count; i += 3) {
  const [a, b, c] = [0, 1, 2].map((j) => vertices[g.index.getX(i + j)])
  if (!a) continue
  for (let [s, t] of [
    [a, b],
    [a, c],
    [b, c],
  ]) {
    const len = s.base.distanceTo(t.base)
    minLen = Math.min(minLen, len)
    es.push([s, t, len])
  }
  tris.push([a, b, c])
}
let regions = (p) => {
  if (p.z > 0.947) return 'head'
  if (p.z > 0.171) return p.y > 0.821 ? 'chest' : 'arm'
  if (p.z < -0.294) return p.y > 0.69 ? 'rump' : 'shank'
  return 'barrel'
}
const v = new Vector3(),
  w = new Vector3(),
  n = new Vector3()
const fmt = (x) =>
  x
    .toArray()
    .map((u) => +u.toFixed(3))
    .join('/')
console.log(tris.length, vertices.length, minLen)
for (let [name, [speed, travelling, t, phase = 0.08, turn = 0, sx = 0, sz = 0]] of Object.entries(actors)) {
  const a = { x: 0, y: 0, z: 0, yaw: 0, size: 1, seed: 0, speed, phase, travelling }
  poseBovine(
    m,
    { x: turn ? 1.91 * Math.sin(turn) : 0, y: 1.57, z: turn ? 1.91 * Math.cos(turn) : 19 },
    a,
    t,
    (x, z) => x * sx + z * sz,
  )
  vertices.forEach(transform)
  const points = new Float32Array(3 * h)
  if (process.argv.includes('-c')) {
    vertices.forEach((v, i) => v.q.toArray(points, 3 * i))
    const { pairs, collisions, example } = contacts(g, points, (i) => (i < h ? 1 : 0), 0, true)
    console.log(name, pairs, collisions, example ? example.map((i) => fmt(vertices[i].base)).join(' ') : '')
    assert.equal(collisions, 0, 'folding hide in ' + name)
  }
  const log = {}
  for (let [s, t, len] of es) {
    const d = s.q.distanceTo(t.q)
    const ratio = d / len
    const where = regions(s.base)
    let row = (log[where] ??= { bad: 0, min: 1, max: 1, flip: 0 })
    if (ratio > 1.855 || ratio < 0.374) row.bad++
    if (ratio > row.max) {
      row.max = ratio
      row.ex = [s, t]
    }
    if (ratio < row.min) row.min = ratio
  }
  for (let [a, b, c] of tris) {
    v.subVectors(b.q, a.q).cross(w.subVectors(c.q, a.q))
    n.copy(a.norm).add(b.norm).add(c.norm)
    if (v.dot(n) < 0) log[regions(a.base)].flip++
  }
  for (let [k, r] of Object.entries(log))
    assert(r.max < 2.5 && r.min > 0.05, `${name} ${k} edge lengths ${r.min} to ${r.max}`)
  if (process.argv.includes('-c') && !process.argv.includes('-v')) continue
  const tidy = Object.fromEntries(
    Object.entries(log).map(([k, r]) => [
      k,
      [+r.min.toFixed(3), +r.max.toFixed(3), r.bad, r.flip].join('/'),
    ]),
  )
  console.log(name, JSON.stringify(tidy))
  if (process.argv.includes('-v'))
    for (let [k, r] of Object.entries(log)) {
      if (r.max < 1.65) continue
      console.log(
        k,
        r.ex
          .map((e) => fmt(e.base) + '(' + [e.j, e.j1, +e.w.toFixed(3), e.j2, +e.v.toFixed(3)] + ')')
          .join(' -> '),
      )
    }
}
