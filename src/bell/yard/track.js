// The whole model lives in the reading gallery. The grid is a graph
// of two-port devices. Facing away from the aisle the front row is +Z.
import { bell } from '../survey.js'
import { seedling } from '../market/address.js'
import { inMarket } from '../market/visit.js'
export const bench = [23.782, bell.gallery, 12.061, -Math.PI / 2]
export const pitch = 0.426,
  height = 0.911,
  columns = 6,
  rows = 4,
  cells = columns * rows
export const span = columns * pitch,
  radius = pitch * 0.5
export const slot = (i) => [
  pitch * ((i % columns) - 0.5 * (columns - 1)),
  pitch * (Math.floor(i / columns) - 0.5 * (rows - 1)),
]
export function nearYard(p) {
  if (!inMarket(p) || Math.abs(p.y - bell.top - bell.gallery - 1.72) > 1.019) return
  const x = Math.abs(p.x - bell.x - bench[0]),
    z = Math.abs(p.z - bell.z - bench[2])
  if (x < 2.591 && z < 3.452 && Math.max(0, x - 1.048) ** 2 + Math.max(0, z - 1.946) ** 2 < 2.354)
    return { label: 'Model railway', yard: true }
}
const { PI, sin, cos, min, max, abs } = Math
export const half = PI / 2
// Clockwise from east. An unset tile is a miniature piece of scenery.
export const sides = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
export const shape = [
  [
    [2, 0],
    [3, 1],
    [2, 0],
    [3, 1],
  ],
  [
    [2, 1],
    [3, 2],
    [0, 3],
    [1, 0],
  ],
]
export function step(i, d) {
  const [u, v] = sides[d]
  const x = (i % columns) + u,
    z = Math.floor(i / columns) + v
  if (z < 0 || z >= rows || x < 0 || x >= columns) return -1
  return z * columns + x
}
function side(a, b) {
  let d = b - a
  return d === 1 ? 0 : d === columns ? 1 : d === -1 ? 2 : 3
}
const names = [
  'First departure',
  'The bend',
  'A stop for tea',
  'The canal',
  'Orchard day',
  'Salt and iron',
  'Up the garden',
  'Post bags',
  'Signal box',
  'The old incline',
  'Over the falls',
  'Bridge works',
  'Midnight mail',
  'Three shores',
  'The express',
  'Last train home',
]
const cases = [
  // Start row, length, branches, stars, scrambled positions on the solution.
  [1, 6, 0, 0, 2],
  [2, 7, 0, 0, 3],
  [2, 8, 2, 1, 4],
  [0, 10, 4, 1, 6],
  [3, 11, 4, 1, 7],
  [1, 12, 6, 1, 7],
  [2, 12, 7, 2, 8],
  [3, 13, 6, 1, 9],
  [0, 14, 6, 2, 10],
  [0, 15, 6, 2, 11],
  [1, 15, 7, 2, 11],
  [3, 16, 6, 3, 12],
  [2, 17, 5, 2, 13],
  [3, 18, 5, 3, 14],
  [0, 19, 5, 2, 15],
  [0, 21, 3, 3, 16],
]
export const stages = cases.length
function route(index, rand, start, len) {
  if (index === 0) return [6, 7, 8, 9, 10, 11]
  if (index === 1) return [12, 13, 14, 8, 9, 10, 11]
  const trail = [start]
  let used = 1 << start
  function search(i) {
    if (len === trail.length) return i % columns === columns - 1
    if (len - trail.length < columns - 1 - (i % columns)) return false
    const next = []
    for (let d = 0; d < 4; d++) {
      const j = step(i, d)
      if (j >= 0 && !(used & (1 << j))) next.push([j, rand()])
    }
    next.sort((a, b) => a[1] - b[1])
    for (let [j] of next) {
      used |= 1 << j
      trail.push(j)
      if (search(j)) return true
      trail.pop()
      used &= ~(1 << j)
    }
    return false
  }
  if (!search(start)) throw Error('Invalid track survey ' + index)
  return trail
}
const ordered = (list, r) =>
  list
    .map((i) => [i, r()])
    .sort((a, b) => a[1] - b[1])
    .map((a) => a[0])
export function layout(index) {
  const [row, len, branches, pips, scrambled] = cases[index]
  const rand = seedling(4521 + index * 991)
  const path = route(index, rand, row * columns, len)
  const kind = new Int8Array(cells).fill(-1)
  const turn = new Int8Array(cells)
  const stars = []
  for (let j = 0; j < len; j++) {
    const i = path[j]
    const from = j ? side(i, path[j - 1]) : 2
    const to = j + 1 < len ? side(i, path[j + 1]) : 0
    const bend = (kind[i] = abs(from - to) === 2 ? 0 : 1)
    turn[i] = shape[bend].findIndex((pair) => pair.includes(from) && pair.includes(to))
  }
  for (let i = 0; i < pips; i++) stars.push(path[Math.round(((i + 1) * (len - 1)) / (pips + 1))])
  const blanks = ordered(
    Array.from(kind, (_, i) => i).filter((k) => kind[k] < 0),
    rand,
  )
  for (let i of blanks.slice(0, branches)) {
    kind[i] = rand() < 0.617 ? 1 : 0
    turn[i] = Math.floor(rand() * 4)
  }
  for (let i of ordered(path, rand).slice(0, scrambled))
    turn[i] = (turn[i] + (kind[i] === 1 ? 1 + Math.floor(3 * rand()) : 1)) & 3
  const start = path[0],
    end = path.at(-1)
  const board = { index, title: names[index], turn, kind, start, end, stars }
  const best = solve(board)
  board.par = best.cost
  return board
}
export function check(board) {
  const { kind, start, end, stars, turn } = board
  const path = []
  let from = 2,
    i = start,
    mask = 0,
    connected = false
  while (i >= 0 && kind[i] !== -1 && !(mask & (1 << i))) {
    const [a, b] = shape[kind[i]][turn[i] & 3]
    if (from !== a && from !== b) break
    const to = from === a ? b : a
    path.push({ i, from, to })
    mask |= 1 << i
    if (i === end && to === 0) {
      connected = true
      break
    }
    from = (to + 2) & 3
    i = step(i, to)
  }
  const count = stars.filter((j) => mask & (1 << j)).length
  return { path, mask, stops: count, connected, solved: connected && count === stars.length }
}
// Enumerate paths, not arrangements. A straight gives at most one
// admissible exit and an elbow at most two. Stop at an edge or loop.
// This also finds good hints after a visitor builds an unexpected route.
export function solve({ kind, start, end, stars, turn }) {
  let best = { cost: Infinity },
    way = []
  const required = stars.reduce((m, i) => m | (1 << i), 0)
  function dfs(i, from, mask, cost) {
    const k = kind[i]
    if (k < 0 || cost >= best.cost || mask & (1 << i)) return
    mask |= 1 << i
    const count = k ? 4 : 2
    for (let a = 0; a < count; a++) {
      const pair = shape[k][a]
      if (!pair.includes(from)) continue
      const next = pair[0] === from ? pair[1] : pair[0]
      const diff = (a - (turn[i] & 3) + 4) % count
      const move = diff > count / 2 ? diff - count : diff
      const n = cost + abs(move)
      if (n >= best.cost) continue
      const j = step(i, next)
      way.push({ i, move, a })
      if (j < 0) {
        if (i === end && next === 0 && (mask & required) === required)
          best = { cost: n, steps: way.slice() }
      } else dfs(j, (next + 2) & 3, mask, n)
      way.pop()
    }
  }
  dfs(start, 2, 0, 0)
  return best
}
// Distance-parametric centre line used by both the engine and the tender.
// Curves have a constant radius, so the wheels never cut a corner.
export function distance(path) {
  let n = 0.412 * 2
  for (const item of path) n += (item.from + 2) % 4 === item.to ? pitch : half * radius
  return n
}
export function location(path, s) {
  let first = slot(path[0].i)
  if (s < 0.412) return [first[0] - radius + s - 0.412, first[1], 0]
  s -= 0.412
  for (let { i, from, to } of path) {
    const [dx, dz] = slot(i)
    const [u, v] = sides[from],
      [x, z] = sides[to]
    const straight = (from + 2) % 4 === to
    const len = straight ? pitch : radius * half
    if (s <= len) {
      if (straight) return [dx + radius * u + s * x, dz + radius * v + s * z, Math.atan2(z, x)]
      const a = s / radius,
        c = cos(a),
        d = sin(a)
      return [
        dx + radius * (u * (1 - d) + x * (1 - c)),
        dz + radius * (v * (1 - d) + z * (1 - c)),
        Math.atan2(z * d - v * c, x * d - u * c),
      ]
    }
    s -= len
  }
  const end = slot(path.at(-1).i)
  return [end[0] + radius + s, end[1], 0]
}
