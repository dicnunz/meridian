import { throat } from './valley/people/throat.js'
import { easeMouth } from './valley/people/lips.js'
import { orbit } from './valley/people/orbit.js'
import { linings } from './valley/people/speech.js'
import { eyewear, streetHat } from './millinery.js'
import { meshBytes } from './archive.js'
// Head-only geometry, blended from CC0 MakeHuman adult shapes. Packed buffers
// hold one set of indices and 12 shape variants at each of two resolutions.
import { readLocks, fitHair, outline } from './locks.js'
import { readExpressions } from './expression.js'
import { hash, mix, clamp, smooth } from './land.js'
let cache
function tables() {
  if (cache) return cache
  const bytes = meshBytes(headData)
  let cursor = 0
  function data(n, unsigned) {
    const Type = unsigned ? Uint16Array : Int16Array
    let p = new Type(bytes.buffer, cursor, n)
    cursor += n * 2
    return p
  }
  cache = []
  for (let i = 0; i < 2; i++) {
    const [count, triangles, shapes] = data(3, true)
    let indices = data(triangles * 3, true)
    let colors = data(count * 3, true)
    const mesh = Array.from({ length: shapes }, () => data(count * 3))
    cache.push({ count, indices, colors, mesh })
  }
  cache[0].moves = readExpressions(data)
  cache[0].coord = data(cache[0].count * 2, true)
  cache[0].collar = data(cache[0].count, true)
  cache[0].locks = readLocks(data)
  return cache
}
function blend(a, b, t) {
  let r = mix(a >> 16, b >> 16, t),
    g = mix((a >> 8) & 255, (b >> 8) & 255, t),
    v = mix(a & 255, b & 255, t)
  return Math.round(r) * 65536 + Math.round(g) * 256 + Math.round(v)
}
// The UV seam on the back is doubled. Walk the oriented lower
// edges directly, retaining both copies of the back vertex. Extending
// this very ring takes the base of the neck under the clothes with
// continuous normals, skin colour and shoulder weights.
function joinShoulders(B, table, start, skin) {
  if (!table.hem) {
    const f = table.mesh[0],
      edges = []
    let low = Infinity
    for (let i = 1; i < f.length; i += 3) low = Math.min(low, f[i])
    const t = table.indices
    for (let i = 0; i < t.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = t[i + j],
          b = t[i + ((j + 1) % 3)]
        if (f[3 * a + 1] === low && f[3 * b + 1] === low) edges.push([a, b])
      }
    table.hem = { edges, pts: [...new Set(edges.flat())] }
  }
  const { edges, pts } = table.hem
  let prev = new Map(pts.map((i) => [i, start + i]))
  for (const [y, rx, rz, center, light] of [
    [-0.117, 0.068, 0.054, 0.001, 0.973],
    [-0.149, 0.077, 0.056, 0.006, 0.921],
    [-0.205, 0.081, 0.059, 0.011, 0.816],
    [-0.219, 0.043, 0.036, 0.011, 0.76],
  ]) {
    const cur = new Map()
    for (const i of pts) {
      const k = 3 * (i + start)
      const a = Math.atan2(B.pos[k], B.pos[k + 2] + 0.011)
      const x = Math.sin(a),
        z = Math.cos(a)
      cur.set(i, B.vertex(x * rx, y + 0.0041 * x * x, center + z * rz, skin, 9.431, light))
    }
    for (let [a, b] of edges)
      B.index.push(prev.get(b), prev.get(a), cur.get(a), prev.get(b), cur.get(a), cur.get(b))
    prev = cur
  }
}
function features(B, id, skin, hair, build) {
  const table = tables()[B.level === 2 ? 0 : 1]
  const { count, indices, colors, mesh } = table
  const primary = [8, 4, 0, 8, 4, 0, 8, 4, 8, 0][id % 10]
  const second = (primary + 4 + (id % 2) * 4) % 12
  const age = id % 11 === 8 || id % 8 === 6 ? 0.88 : hash(id, 12, 643) * 0.28
  const a = primary + (build ? 2 : 0),
    b = second + (build ? 2 : 0)
  const weight = 0.09 + 0.36 * hash(id, 14, 636)
  const v = (i, k) =>
    mix(
      mix(mesh[a][i + k], mesh[a + 1][i + k], age),
      mix(mesh[b][i + k], mesh[b + 1][i + k], age),
      weight,
    ) * 0.00001
  const width = 0.951 + 0.103 * hash(id, 33, 74)
  const depth = 0.961 + 0.089 * hash(id, 1, 772)
  const chin = 0.978 + 0.12 * hash(id, 216, 0)
  const smile = hash(id, 874, 5) * 0.0014
  const stubble = build ? 0 : clamp(hash(id, 77, 164) * 1.4 - 0.32)
  const start = B.pos.length / 3
  if (table.moves)
    B.motion = {
      begin: start,
      a: table.moves[primary / 4],
      b: table.moves[second / 4],
      weight,
      coord: table.coord,
      lining: linings(table),
      tile: a + (age > 0.58 ? 1 : 0),
    }
  const lips = blend(skin, build ? 0x9f4250 : 0x864639, 0.77)
  for (let i = 0; i < count; i++) {
    const k = i * 3
    let x = v(k, 0),
      y = v(k, 1),
      z = v(k, 2)
    let u = Math.abs(x)
    x *= mix(1, width, smooth(0.022, 0.067, u))
    z *= mix(1, depth, smooth(0.155, 0.181, y) + 1 - smooth(0.085, 0.108, y))
    if (y < 0.114) y = 0.114 + (y - 0.114) * chin
    let warm = Math.exp(-(((u - 0.044) / 0.019) ** 2 + ((y - 0.085) / 0.013) ** 2)) * smooth(0.04, 0.087, z)
    let color = blend(skin, 0xd0584e, warm * 0.101)
    color = blend(color, lips, (colors[k + 1] / 4095) * (table.moves ? 0.368 : 1))
    color = blend(color, hair, (colors[k + 2] / 4095) * stubble * (table.moves ? 0.62 : 1))
    // Hair follows the morphed skull. A shorter layer underneath the
    // swept locks prevents pale gaps on deeper, wider head shapes.
    const line = 0.084 + 0.104 * Math.pow(clamp(z / 0.103), 0.72) + 0.047 * (x / 0.089) ** 2
    if (z < 0.002 || y > 0.127) color = blend(color, hair, smooth(line - 0.004, line + 0.006, y))
    if (z > 0.06) y += smile * Math.exp(-(((u - 0.023) / 0.01) ** 2 + ((y - 0.061) / 0.015) ** 2))
    const neck = table.collar?.[i] || 0
    B.vertex(
      x,
      y,
      z,
      color,
      9 + (neck * 0.431) / 65535,
      mix(1, colors[k] / 4095, smooth(-0.061, -0.018, y)),
    )
  }
  if (B.detailedHead) easeMouth(B, table)
  for (let i of indices) B.index.push(start + i)
  if (B.garments && table.collar) joinShoulders(B, table, start, skin)
  if (B.detailedHead) throat(B, start, build)
  // Barycentric surface sampling anchors the eyebrow curves to the brow bone.
  function front(x, y) {
    let max = 0.047
    for (let i = 0; i < indices.length; i += 3) {
      let a = (start + indices[i]) * 3,
        b = (start + indices[i + 1]) * 3,
        c = (start + indices[i + 2]) * 3
      let p = B.pos
      if (Math.abs(p[a] - x) > 0.044 || Math.abs(p[a + 1] - y) > 0.05) continue
      let u = p[a] - x,
        t = p[a + 1] - y,
        s = p[b] - x,
        m = p[b + 1] - y,
        v = p[c] - x,
        w = p[c + 1] - y
      let den = (m - w) * (u - v) + (v - s) * (t - w)
      if (Math.abs(den) < 1e-11) continue
      let A = ((w - m) * v + (s - v) * w) / den
      let D = ((t - w) * v + (v - u) * w) / den
      let C = 1 - A - D
      if (A >= -0.0001 && D >= -0.0001 && C >= -0.0001)
        max = Math.max(max, A * p[a + 2] + D * p[b + 2] + C * p[c + 2])
    }
    return max
  }
  return { front, age, mixShape: { a, b, age, weight, width, depth } }
}
export function portrait(B, id, skin, hair, hat, build, clearEyes = false, publicHat = false) {
  if (publicHat) hat = (builder) => streetHat(builder, id)
  B.joint = 2
  const level = B.level,
    near = level === 2
  const iris = [0x3a3223, 0x475655, 0x37221d, 0x56442e][id % 4]
  if (!level) {
    B.ellipse(0, 0.132, 0.007, 0.087, 0.122, 0.112, skin, 1)
    const age = id % 11 === 8 || id % 8 === 6 ? 0.88 : hash(id, 12, 643) * 0.28
    outline(B, id, blend(hair, 0xaaa69e, 0.53 * age), hat, build)
    return
  }
  const { front, age, mixShape } = features(B, id, skin, hair, build)
  hair = blend(hair, 0xaaa69e, 0.53 * age)
  for (let s of [-1, 1]) {
    const x = s * 0.0315
    if (B.detailedHead) orbit(B, s, iris)
    else B.ellipse(x, 0.1235, 0.07984, 0.0168, 0.0168, 0.0168, iris, 8, near ? 20 : 10, near ? 13 : 6)
    let previous = null
    const steps = near ? 12 : 4
    if (!near)
      for (let j = 0; j <= steps; j++) {
        const f = j / steps
        const a = s * (0.014 + 0.041 * f)
        const y = 0.1395 + 0.0042 * Math.sin(f * 2.94) - 0.005 * Math.pow(f, 4) + 0.003 * hash(id, 1, 45)
        let top = [a, y, near ? front(a, y) + 0.0007 : 0.101 - Math.pow(f, 2) * 0.016]
        if (previous) B.beam(previous, top, 0.003 - 0.0017 * f, 0.00176 - 0.0007 * f, hair, 10, 5)
        previous = top
      }
    if (!clearEyes) eyewear(B, id, s)
    if (near && build && id % 2) B.ellipse(0.079 * s, 0.074, 0.008, 0.003, 0.006, 0.004, 0xe4bb79, 5, 7)
  }
  fitHair(B, tables()[0].locks, mixShape, id, hair, hat, build)
  if (typeof hat === 'function') return hat(B)
  if (hat) {
    B.shell(
      [
        [0.155, 0.095, 0.13, -0.006],
        [0.164, 0.097, 0.133, -0.006],
        [0.186, 0.102, 0.138, -0.002],
        [0.225, 0.096, 0.13, -0.001],
        [0.248, 0.079, 0.105, -0.001],
        [0.265, 0.048, 0.067, 0],
        [0.273, 0.001, 0.001, 0],
      ],
      hat,
      4,
    )
    B.ellipse(0, 0.161, 0.115, 0.097, 0.009, 0.092, hat, 4, near ? 36 : 9, 4)
    B.ellipse(0, 0.207, 0.135, 0.015, 0.014, 0.006, 0xd3bc81, 4, 12, 5)
  }
}
