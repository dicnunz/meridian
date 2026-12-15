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
    B.vertex(x, y, z, color, 9 + (neck * 0.431) / 65535, colors[k] / 4095)
  }
  for (let i of indices) B.index.push(start + i)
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
export function portrait(B, id, skin, hair, hat, build, clearEyes = false) {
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
    B.ellipse(x, 0.1235, 0.07984, 0.0168, 0.0168, 0.0168, iris, 8, near ? 20 : 10, near ? 13 : 6)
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
    if (!clearEyes && (id % 5 === 0 || id % 7 === 4)) {
      B.rest(x, 0.124, 0.1115, 0, s * 0.24)
      B.ellipse(0, 0, 0, 0.029, 0.019, 0.004, 0x2b3c43, 5, near ? 18 : 8, 5)
      B.rest()
      B.beam([x + s * 0.027, 0.132, 0.105], [s * 0.079, 0.134, -0.003], 0.0021, 0.0022, 0x302825)
      B.beam([0, 0.13, 0.12], [x, 0.13, 0.111], 0.002, 0.002, 0x453932)
    }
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
