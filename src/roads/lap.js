// Follow a real carriageway on a complete lap. Search in an unwrapped
// strip so a short circuit around the same block cannot win. Each
// approach is a separate state: a hairpin across a triangular junction
// might be forbidden from one side but legal from the next street.
import { C, wrapDelta } from './frame.js'
import { laneKey, turnAngle, carriageway } from './movements.js'
const { sqrt, abs, round } = Math
function insert(heap, item) {
  let i = heap.length
  while (i > 0) {
    const j = (i - 1) >> 1
    if (heap[j].score <= item.score) break
    heap[i] = heap[j]
    i = j
  }
  heap[i] = item
}
function remove(heap) {
  const q = heap[0],
    last = heap.pop()
  if (heap.length) {
    let i = 0,
      j = 1
    while (j < heap.length) {
      if (j + 1 < heap.length && heap[j + 1].score < heap[j].score) j++
      if (heap[j].score >= last.score) break
      heap[i] = heap[j]
      i = j
      j = i * 2 + 1
    }
    heap[i] = last
  }
  return q
}
export function lap(lanes, first, dir) {
  const goal = first.target.x + dir * C,
    n = lanes.length
  const ahead = [{ lane: first, id: first.key, x: first.target.x, cost: 0, score: 0 }]
  const best = new Map([[first.key, 0]])
  while (ahead.length) {
    const q = remove(ahead),
      l = q.lane
    if (q.cost > best.get(q.id)) continue
    if (l === first && abs(q.x - goal) < 0.1) {
      const path = []
      for (let t = q.previous; t; t = t.previous) path.push(t.lane)
      return carriageway(path.reverse())
    }
    for (const { edge, dir: way } of l.target.arms) {
      const r = lanes[laneKey(edge, way)]
      if (r.edge === l.edge && l.target.arms.length > 1) continue
      const dx = wrapDelta(r.target.x - l.target.x)
      const x = q.x + dx,
        w = dir * (x - first.target.x)
      if (w > C + 6400 || w < -6400) continue
      const id = r.key + n * round((x - r.target.x) / C)
      const turn = turnAngle(l, r)
      if (r !== l.next && (turn > 1.81 || turn < -2.48)) continue
      const cost = q.cost + r.edge.length + abs(turn) * 87 + (r !== l.next ? 96 : 0)
      if (cost >= (best.get(id) ?? Infinity)) continue
      const dz = first.target.z - r.target.z
      const score = cost + sqrt((goal - x) ** 2 + dz * dz)
      best.set(id, cost)
      insert(ahead, { lane: r, id, x, cost, score, previous: q })
    }
  }
  return null
}
