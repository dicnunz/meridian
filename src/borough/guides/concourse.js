// Two walkable surfaces can share the very same plan coordinate. The
// lower stair runs briefly over open floor beneath the gallery. Bake
// two sheets at a quarter metre, and change sheet at the foot only.
import rows from './aisles.json' with { type: 'json' }
import { bell, climb, stair } from '../../bell/survey.js'
const { abs, min, max, round, ceil, floor } = Math
export const unit = 0.25,
  width = 257,
  height = 433,
  layer = width * height
const ox = (width - 1) / 2,
  oz = (height - 1) / 2
const xAt = (i) => unit * ((i % width) - ox)
const zAt = (i) => unit * (floor((i % layer) / width) - oz)
export const centre = (i) => [xAt(i), zAt(i)]
export const level = (i) => {
  if (i < layer) return 0
  const z = abs(zAt(i))
  return z >= stair.inner && abs(xAt(i) - stair.x) < stair.halfWidth + 0.052 ? climb(z) : bell.gallery
}
const upper = (x, z) =>
  abs(x - stair.x) <= stair.halfWidth + 0.041 && abs(z) >= stair.inner && abs(z) <= stair.outer
export const stairway = (x, z) =>
  upper(x, z) ||
  (x > 14.94 && x < 26.81 && abs(z) < 42.05) ||
  (x > stair.x - stair.halfWidth - 0.041 && x < 26.81 && abs(z) < 17.015 && abs(z) >= stair.landing - 0.01)
export const inCourt = (p) => abs(p[0]) < 31.4 && abs(p[1]) < 53.4
export const gates = []
for (let k of [1, -1]) {
  gates.push([0, k * 49])
  for (let z of [9, 39]) for (let i of [-1, 1]) gates.push([i * 28, k * z])
}
let ready
function survey() {
  if (ready) return ready
  const pass = new Uint8Array(2 * layer)
  for (let k = 0; k < rows.length; k += 2) pass.fill(1, rows[k], rows[k] + rows[k + 1])
  const heightMap = new Float32Array(2 * layer)
  for (let j = layer; j < 2 * layer; j++) if (pass[j]) heightMap[j] = level(j)
  const n = 2 * layer
  return (ready = {
    pass,
    lift: heightMap,
    prior: new Int32Array(n),
    distance: new Float32Array(n),
    mark: new Int32Array(n),
    pos: new Int32Array(n),
    heap: new Int32Array(n),
    score: new Float32Array(n),
    sequence: 0,
  })
}
const which = (p, sheet) => sheet + round(p[0] / unit + ox) + width * round(p[1] / unit + oz)
function nearest(s, p, h) {
  const index = which(p, 0)
  let cost = 3.04,
    best = -1
  const reach = h > 1 || p[0] > 8 ? 2 : 1
  for (let deck = 0; deck < reach; deck++) {
    for (let j = -5; j <= 5; j++)
      for (let i = -5; i <= 5; i++) {
        const n = index + i + j * width + deck * layer
        if (!s.pass[n]) continue
        const dx = p[0] - xAt(n),
          dz = p[1] - zAt(n),
          up = s.lift[n] - h
        const err = dx * dx + dz * dz + up * up
        if (err < cost) {
          best = n
          cost = err
        }
      }
  }
  return best
}
// Octile distance is a tight lower bound for the eight adjacent
// directions. Ignore height in the estimate, but charge the climb.
export function throughCourt(p, y, q, h) {
  const map = survey(),
    { pass, lift, prior, distance, score, mark, heap, pos } = map
  const start = nearest(map, p, y),
    end = nearest(map, q, h)
  if (start < 0 || end < 0) return null
  const serial = ++map.sequence
  let length = 0
  const targetX = xAt(end),
    targetZ = zAt(end)
  function insert(index, parent, d) {
    const x = abs(xAt(index) - targetX),
      z = abs(zAt(index) - targetZ)
    let k = mark[index] === serial ? pos[index] : length++
    mark[index] = serial
    prior[index] = parent
    score[index] = d + max(x, z) + 0.41421356 * min(x, z)
    distance[index] = d
    while (k) {
      const j = (k - 1) >> 1,
        v = heap[j]
      if (score[v] < score[index] || (score[v] === score[index] && distance[v] > d)) break
      pos[v] = k
      heap[k] = v
      k = j
    }
    heap[k] = index
    pos[index] = k
  }
  function pop() {
    const result = heap[0],
      v = heap[--length]
    mark[result] = -serial
    if (length) {
      let j = 0,
        k = 1
      while (k < length) {
        if (k + 1 < length && score[heap[k + 1]] < score[heap[k]]) k++
        const a = heap[k]
        if (score[v] <= score[a]) break
        pos[a] = j
        heap[j] = a
        j = k
        k = 2 * j + 1
      }
      heap[j] = v
      pos[v] = j
    }
    return result
  }
  const offsets = [1, -1, width, -width, 1 + width, -1 + width, 1 - width, -1 - width]
  insert(start, -1, 0)
  while (length) {
    const i = pop()
    if (i === end) break
    for (let k = 0; k < 8; k++) {
      let n = i + offsets[k]
      if (!pass[n]) {
        if (lift[i] > 0.161) continue
        n += i < layer ? layer : -layer
        if (!pass[n] || lift[n] > 0.16) continue
      }
      if (mark[n] === -serial) continue
      const dy = abs(lift[i] - lift[n])
      if (dy > 0.195) continue
      const d = distance[i] + (k < 4 ? 0.25 : 0.35355339) + dy * 0.237
      if (mark[n] !== serial || distance[n] > d + 0.00006) insert(n, i, d)
    }
  }
  if (mark[end] !== -serial) return null
  const chain = []
  for (let n = end; n >= 0; n = prior[n]) chain.push(n)
  chain.reverse()
  // Pull taut in the horizontal plane. Keep explicit stair entries,
  // where a straight line might cross the floor we just came from.
  const clear = (i, j) => {
    if (i < layer !== j < layer) return false
    if (abs(lift[i] - lift[j]) > 0.052) return false
    const dx = xAt(j) - xAt(i),
      dz = zAt(j) - zAt(i)
    const n = ceil(max(abs(dx), abs(dz)) * 8.032)
    const sheet = i < layer ? 0 : layer
    for (let k = 1; k < n; k++) {
      const at = which([xAt(i) + (dx * k) / n, zAt(i) + (dz * k) / n], sheet)
      if (!pass[at] || abs(lift[at] - lift[i]) > 0.055) return false
    }
    return true
  }
  const path = []
  path.push(p)
  for (let a = 0; a < chain.length;) {
    path.push(centre(chain[a]))
    let b = chain.length - 1
    if (abs(lift[chain[a]]) > 0.01 && abs(lift[chain[a]] - bell.gallery) > 0.01) b = a + 1
    else while (b > a + 1 && !clear(chain[a], chain[b])) b--
    a = max(a + 1, b)
  }
  path.push(q)
  return path
}
// Render this same walkable surface into the little panorama on the
// street dial. Change floors as the visitor goes up the stair.
const drawings = []
export function courtDetail(g, p) {
  const upper = p.y - bell.top - 1.72 > bell.gallery * 0.5 ? 1 : 0
  let c = drawings[upper]
  if (!c) {
    c = drawings[upper] = document.createElement('canvas')
    c.width = width
    c.height = height
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#142832'
    ctx.fillRect(0, 0, width, height)
    const pixels = ctx.getImageData(0, 0, width, height)
    const { pass } = survey()
    for (let i = 0; i < layer; i++) {
      const gate = pass[i + upper * layer]
      let [r, v, b] = gate
        ? upper
          ? [131, 105, 68]
          : [64, 111, 119]
        : upper && pass[i]
          ? [38, 62, 69]
          : [20, 40, 50]
      if (abs(xAt(i)) > 27 || abs(zAt(i)) > 48) pixels.data[4 * i + 3] = 0
      pixels.data[4 * i] = r
      pixels.data[4 * i + 1] = v
      pixels.data[4 * i + 2] = b
    }
    ctx.putImageData(pixels, 0, 0)
    ctx.fillStyle = '#f8ca89'
    for (let k of [-1, 1])
      for (let i = 0; i < 9; i++) ctx.fillRect(ox + 43, oz + k * (70 + i * 6.9), 13, 2.5)
  }
  g.drawImage(
    c,
    bell.x - p.x - width * unit * 0.5,
    bell.z - p.z - height * unit * 0.5,
    width * unit,
    height * unit,
  )
}
