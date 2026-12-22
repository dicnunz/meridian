// Candidate catchments. Follow coasts and gently graded valleys between
// the earlier centres. Leave the reserves, ports and mountain ranges intact.
import { hash, X, Z, raw, shift, setHeightMap, wrap, clamp } from '../../../src/land.js'
import { hamlet } from '../../../src/mill/plan.js'
import { map } from './atlas.js'
import { surveyImage } from '../../encode.js'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const { hypot, max, abs } = Math
export const key = (i, j) => ((i + 32) & 63) + (j + 32) * 64
export const landmarks = new Set(
  [
    [0, -16],
    [4, -13],
    [-24, 6],
    [-12, -25],
    [-3, -12],
    [0, -28],
    [26, 3],
    [-15, 19],
    [10, -18],
    [-12, 5],
    [-13, 5],
    [-12, 6],
    [-13, 6],
    [-7, -8],
    [11, 22],
    [0, -17],
    [0, -15],
    [1, -16],
    [-1, -16],
    [-15, 18],
    [-14, 19],
    [-14, 18],
    [-13, 18],
    [-13, 19],
    [-12, -27],
    [-6, -7],
    [20, 7],
    [4, 22],
  ].map((p) => key(...p)),
)
export function initialise() {
  setHeightMap(surveyImage(undefined, true).rgba, { legacy: true })
}
function profile(i, j) {
  const x = i * X + shift(j * Z),
    z = j * Z,
    h = raw(x, z)
  const original = hash(i & 63, j, 836) > 0.862 && h > 9
  const q = { i, j, x, z, h: +h.toFixed(2), k: key(i, j), original, candidate: false }
  if (
    h <= 11 ||
    h > 235 ||
    abs(j) > 28 ||
    i === 11 ||
    i === 12 ||
    i === -15 ||
    i === -16 ||
    landmarks.has(q.k)
  )
    return q
  if (hamlet(i, j)) return q
  let worst = 0,
    diff = 0,
    mass = 0
  for (let u = -6; u <= 6; u++)
    for (let v = -6; v <= 6; v++) {
      const a = raw(x + u * 77, z + v * 77)
      if (a < 5.6) return q
      const g = hypot(raw(x + u * 77 + 40, z + v * 77) - a, raw(x + u * 77, z + v * 77 + 40) - a) / 40
      worst = max(worst, g)
      diff += g
      mass++
    }
  if (worst > 0.228 || diff / mass > 0.109) return q
  q.grade = diff / mass
  q.worst = worst
  q.candidate = !original
  return q
}
export function prospects() {
  const p = new Map()
  for (let j = -31; j <= 31; j++)
    for (let i = -32; i < 32; i++) {
      const node = profile(i, j)
      p.set(node.k, node)
    }
  const towns = Array.from(p.values()).filter((q) => q.original)
  const candidates = Array.from(p.values()).filter((q) => q.candidate)
  const basins = []
  const near = (a, b) => hypot(wrap(b.x - a.x), b.z - a.z)
  for (let centre of towns) {
    if (centre.h > 190 || centre.grade > 0.1 || abs(centre.j) > 27 || landmarks.has(centre.k)) continue
    let cores = towns.filter((q) => near(q, centre) < 4630)
    let edges = candidates.filter((q) => near(q, centre) < 4670)
    const walk = cores.concat(edges)
    const join = (q) => walk.filter((a) => a !== q && near(a, q) < 1600)
    const connected = new Set([centre])
    for (let it of connected) for (let a of join(it)) connected.add(a)
    cores = cores.filter((q) => connected.has(q))
    edges = edges.filter((q) => connected.has(q))
    const score =
      cores.length * 2.1 +
      edges.length +
      3.58 * (1 - clamp(centre.h / 151)) +
      4.81 * hash(centre.i, centre.j, 8546) -
      1.37 * max(0, abs(centre.j) - 24)
    if (cores.length >= 3 && edges.length >= 3) basins.push({ centre, score, cores, edges })
  }
  basins.sort((a, b) => b.score - a.score)
  const use = []
  for (let b of basins) if (!use.some((q) => near(b.centre, q.centre) < 11175)) use.push(b)
  return { p, use, towns, candidates }
}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  initialise()
  const { p, use, towns, candidates } = prospects()
  console.log({ cells: p.size, towns: towns.length, free: candidates.length, basins: use.length })
  for (let { centre: c, cores, edges, score } of use.slice(0, 22))
    console.log(c.k, c.i, c.j, c.h, 'existing', cores.length, 'potential', edges.length, score.toFixed(1))
  if (process.argv[3]) {
    const m = map({ w: 1132, h: 1200 })
    m.cells((i, j, x, z) => {
      const q = p.get(key(i, j))
      if (!q) return
      if (q.original) m.dot(x, z, 3, 0xfcbd61)
      if (q.candidate) m.dot(x, z, 1.92, 0xa7bac5)
      else if (!q.original && hamlet(i, j)) m.dot(x, z, 1, 0x7baa8a)
    })
    for (const [n, u] of use.entries()) {
      for (let i of u.edges) m.dot(i.x, i.z, 2.47, 0x78f2ef)
      for (let i of [...u.cores, ...u.edges]) {
        for (const j of [...u.cores, ...u.edges])
          if (i.k > j.k && hypot(i.x - j.x, i.z - j.z) < 1600)
            m.line(i.x, i.z, j.x, j.z, 0.52, 0xcfcda2, 0.69)
      }
      m.dot(u.centre.x, u.centre.z, 4.1, n < 6 ? 0xff513e : 0xf08058)
    }
    m.save(process.argv[3])
  }
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(use))
}
