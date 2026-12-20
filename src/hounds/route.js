// Short-range visibility queries for a walking dog. The player's footsteps are
// the long-range route. Never ask the city to build a navigation mesh for a pet.
const { abs, ceil, hypot, max, sqrt } = Math
const delta = 0.122
const rise = 0.287

export function footpath(ground, solid, radius) {
  let probes = 0
  function free(x, y, z, extra = 0) {
    ++probes
    return Number.isFinite(y) && !solid(x, y + 1.5, z, radius + extra)
  }

  // A swept test includes the endpoint, even for a step smaller than delta.
  // Start from a known safe point. The height guard rejects drops and ledges.
  function open(a, b, extra = 0.016) {
    const dx = b.x - a.x,
      dz = b.z - a.z
    const steps = max(1, ceil(hypot(dx, dz) / delta))
    let y = a.y ?? ground(a.x, a.z)
    for (let i = 1; i <= steps; ++i) {
      const x = a.x + dx * (i / steps),
        z = a.z + dz * (i / steps)
      const h = ground(x, z)
      if (abs(h - y) > rise || !free(x, h, z, extra)) return false
      y = h
    }
    return true
  }

  // A guard rail may separate two very close footprints, e.g. on a switchback.
  // Flood only a small square when the first step of the route is unreachable.
  // The caller can meter the work across frames.
  function detour(a, goal) {
    const width = 27,
      half = (width - 1) / 2,
      count = width * width,
      spacing = 0.22
    const origin = half * width + half
    const start = { x: a.x, z: a.z, y: a.y }
    const nodes = new Array(count),
      parent = new Int16Array(count).fill(-1)
    const g = new Float32Array(count).fill(Infinity)
    const openList = [],
      closed = new Uint8Array(count)
    const adjacent = [1, -1, width, -width, width + 1, width - 1, 1 - width, -1 - width]
    let best = origin,
      bestD = hypot(a.x - goal.x, a.z - goal.z)
    let found = false
    nodes[origin] = start
    g[origin] = 0
    openList.push(origin)
    function point(i) {
      const x = start.x + spacing * ((i % width) - half),
        z = start.z + spacing * (((i / width) | 0) - half)
      const y = ground(x, z)
      return free(x, y, z, 0.016) ? { x, y, z } : null
    }
    function dist(p) {
      return hypot(p.x - goal.x, p.z - goal.z)
    }
    function advance(budget = 96) {
      let end = probes + budget
      while (openList.length && probes < end) {
        let slot = 0,
          cost = Infinity
        for (let j = 0; j < openList.length; j++) {
          const i = openList[j],
            f = g[i] + dist(nodes[i])
          if (f < cost) {
            slot = j
            cost = f
          }
        }
        const i = openList[slot]
        openList[slot] = openList[openList.length - 1]
        openList.pop()
        const at = nodes[i]
        closed[i] = 1
        const d = dist(at)
        if (d < bestD) {
          bestD = d
          best = i
        }
        if (d < spacing * 1.6 && open(at, goal)) {
          found = true
          best = i
          break
        }
        for (let n = 0; n < 8; n++) {
          const j = i + adjacent[n]
          if (j < 0 || j >= count || closed[j] || abs((i % width) - (j % width)) > 1) continue
          const candidate = g[i] + spacing * (n < 4 ? 1 : sqrt(2))
          if (g[j] <= candidate + 1e-5) continue
          if (nodes[j] === undefined) nodes[j] = point(j)
          if (!nodes[j] || !open(at, nodes[j])) continue
          if (!Number.isFinite(g[j])) openList.push(j)
          g[j] = candidate
          parent[j] = i
        }
      }
      if (!found && openList.length) return null
      const path = []
      if (found) path.push({ x: goal.x, z: goal.z })
      for (let i = best; i !== origin; i = parent[i]) path.push(nodes[i])
      path.reverse()
      return path
    }
    return advance
  }
  return {
    open,
    free,
    detour,
    get probes() {
      return probes
    },
  }
}
