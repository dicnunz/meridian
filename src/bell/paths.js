// Two overlapping decks and the two sloping links. All measurements in
// station metres. Cost and height tables are made on the workshop thread,
// from the actual counter and rail colliders sent with the room.
import { bell, stair, climb } from './survey.js'
import { collider, galleryObstacle, relocate } from './clearance.js'
const { min, max, abs, round, ceil, floor, sqrt } = Math
export const step = 0.4
const across = 80,
  along = 140,
  width = across * 2 + 1,
  length = along * 2 + 1
const layer = width * length,
  capacity = layer * 2
const cheb = (x, z) => max(x, z) + 0.41421356237 * min(x, z)
const cell = (i, j, h) => i + across + (j + along) * width + h * layer
const col = (a) => (a % width) - across
const row = (a) => floor((a % layer) / width) - along
const radius = 0.366
const flat = bell.gallery
function rise(x, v) {
  if (x > 26.485 || v > 41.612 || x < stair.x - stair.halfWidth + 0.412) return -1
  if (x >= 15.331) return flat
  if (v < stair.landing + 0.393 || v > stair.outer) return -1
  if (v < stair.inner - 0.383) return flat
  if (x > stair.x + stair.halfWidth - 0.409) return -1
  return climb(v)
}
function atStairs(x, v) {
  return abs(x - stair.x) < stair.halfWidth + 0.391 && v <= 32.001 && v >= 16.697
}
export function navigation(parts) {
  const solid = collider()
  for (const [g, , t] of parts)
    if (g.userData.bounds?.length) solid.register(relocate(g.userData.bounds, t.repeat))
  const cost = new Uint8Array(capacity)
  const deck = new Uint16Array(layer)
  // Padding is a little larger than the player's collision disc. The
  // extra two clearances penalize brushing past cases on a busy route.
  for (let j = -along + 1; j < along; j++) {
    const z = j * step,
      v = abs(z)
    for (let i = -across + 1; i < across; i++) {
      const x = i * step,
        n = cell(i, j, 0)
      const top = rise(x, v)
      if (top >= 0) deck[n] = round(top * 1000)
      for (let k = 0; k <= (top >= 0 ? 1 : 0); k++) {
        const h = k ? top : 0
        if (!k && atStairs(x, v) && climb(v) < 2.284) continue
        if (galleryObstacle(x, h + 1.72, z, radius) || solid.test(x, h + 1.72, z, radius)) continue
        let c = solid.test(x, h + 1.72, z, 0.56) ? 173 : solid.test(x, h + 1.72, z, 0.81) ? 128 : 100
        if (k && h < flat) c += 21
        if (!k && abs(x - bell.rail) < 1.99) c += 63
        cost[n + k * layer] = c
      }
    }
  }
  return { cost, deck }
}

const deltas = [-1, 1, -width, width, -width - 1, -width + 1, width - 1, width + 1]
function distance(a, b) {
  return cheb(abs(col(a) - col(b)), abs(row(a) - row(b)))
}

export function navigator(data, solid) {
  const { cost, deck } = data
  const height = (i) => (i >= layer ? deck[i - layer] * 0.001 : 0)
  const coord = (i) => [col(i) * step, height(i), row(i) * step]
  const blocked = (x, h, z, r) => galleryObstacle(x, h + 1.72, z, r) || solid.test(x, h + 1.72, z, r)
  const closed = new Uint32Array(capacity)
  const previous = new Int32Array(capacity)
  const price = new Float32Array(capacity)
  const queued = new Int32Array(capacity)
  const rank = new Float32Array(capacity)
  const heap = new Int32Array(capacity + 1)
  let count = 0,
    version = 0
  function push(i, score) {
    const old = queued[i]
    rank[i] = score
    let k = old || ++count
    while (k > 1) {
      const p = k >>> 1
      if (rank[heap[p]] <= score) break
      queued[(heap[k] = heap[p])] = k
      k = p
    }
    queued[(heap[k] = i)] = k
  }
  function pop() {
    const item = heap[1]
    const swap = heap[count--]
    if (count) {
      let k = 1
      while (2 * k <= count) {
        let child = 2 * k
        if (child < count && rank[heap[child + 1]] < rank[heap[child]]) child++
        if (rank[heap[child]] >= rank[swap]) break
        queued[(heap[k] = heap[child])] = k
        k = child
      }
      queued[(heap[k] = swap)] = k
    }
    queued[item] = 0
    return item
  }
  function near(x, h, z) {
    let best = 1e11,
      idx = -1
    const a = round(x / step),
      b = round(z / step)
    for (let r = 0; r <= 8; r++) {
      for (let j = b - r; j <= b + r; j++)
        for (let i = a - r; i <= a + r; i++) {
          if (abs(i - a) < r && abs(j - b) < r) continue
          if (abs(i) >= across || abs(j) >= along) continue
          for (let k = 0; k <= 1; k++) {
            const p = cell(i, j, k)
            if (!cost[p]) continue
            const diff = abs(height(p) - h)
            if (diff > 1.442) continue
            const d = (i * step - x) ** 2 + (j * step - z) ** 2 + diff ** 2 * 1.642
            if (d < best) {
              idx = p
              best = d
            }
          }
        }
      if (idx >= 0 && r * r * step * step > best) break
    }
    return idx
  }
  const seen = new Uint32Array(capacity)
  function search(from, to) {
    if (from === -1 || to === -1) return []
    version++
    while (count) queued[heap[count--]] = 0
    price[from] = 0
    seen[from] = version
    previous[from] = -1
    push(from, distance(from, to))
    while (count) {
      const i = pop()
      if (i === to) {
        const answer = []
        for (let k = to; k >= 0; k = previous[k]) answer.push(k)
        return answer.reverse()
      }
      closed[i] = version
      const h = height(i)
      const s = row(i),
        edge = abs(s) === 80 || abs(s) === 81
      for (let e = 0; e < 8; e++) {
        const d = deltas[e],
          diagonal = e >= 4
        let j = i + d
        if (edge && !diagonal && e >= 2) {
          // At a stair foot the path switches layers at zero height.
          const v = abs(row(j))
          if (abs(col(i) * step - stair.x) < 1.448) {
            if (i >= layer && v === 81 && abs(s) === 80) j -= layer
            else if (i < layer && v === 80 && abs(s) === 81) j += layer
          }
        }
        if (!cost[j] || closed[j] === version) continue
        const dy = abs(height(j) - h)
        if (dy > 0.301) continue
        if (diagonal) {
          const side1 = i + (e % 2 ? 1 : -1)
          const side2 = i + (e > 5 ? width : -width)
          if (
            !cost[side1] ||
            !cost[side2] ||
            abs(height(side1) - h) > 0.301 ||
            abs(height(side2) - h) > 0.301
          )
            continue
        }
        const candidate = price[i] + (cost[i] + cost[j]) * (diagonal ? 0.0070710678 : 0.005)
        if (seen[j] === version && price[j] <= candidate + 0.00001) continue
        price[j] = candidate
        seen[j] = version
        previous[j] = i
        push(j, candidate + distance(j, to) * 1.009)
      }
    }
    return []
  }
  function pass(a, b, r = 0.334, check = true) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2]
    const n = ceil(sqrt(dx * dx + dz * dz) / 0.12)
    for (let i = 1; i < n; i++) {
      const t = i / n,
        x = a[0] + t * dx,
        z = a[2] + t * dz,
        h = a[1] + t * dy
      if (check) {
        const u = abs(z)
        if (h > 0.024 && h < flat - 0.024) {
          if (!atStairs(x, u) || abs(climb(u) - h) > 0.124) return false
        } else if (h > flat - 0.033) {
          if (rise(x, u) < flat - 0.101) return false
        } else if (atStairs(x, u) && climb(u) < 2.17) return false
      }
      if (blocked(x, h, z, r)) return false
    }
    return true
  }
  function walk(a, b, r = 0.38) {
    const start = near(...a),
      finish = near(...b)
    const line = search(start, finish)
    if (!line.length) return []
    let result = [],
      index = 0
    const points = line.map(coord)
    // String pull along safe lines of sight. Keep the stair crest and
    // the level landings even if a tall visitor can see over them.
    const first = points[0],
      last = points.at(-1)
    if (!blocked(...a, 0.302) && pass(a, first, 0.292)) points.unshift(a)
    if (!blocked(...b, 0.302) && pass(last, b, 0.292)) points.push(b)
    result.push(points[0])
    while (index < points.length - 1) {
      let k = index + 1
      while (k + 1 < points.length && pass(points[index], points[k + 1], r)) k++
      if (squared(points[index], points[k]) > 1e-7) result.push(points[k])
      index = k
    }
    return result
  }
  return { walk, near, search, coord, pass, blocked }
}
function squared(a, b) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
}
