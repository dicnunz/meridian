// The aircraft all keep their own addresses in the formation. A point
// belongs to one moving part for the entire performance. Coordinates are
// in metres, with the audience towards +Z and +Y towards the zenith.
export const tau = Math.PI * 2
// Every component travels an integer number of turns in seven minutes.
// Rehearsing the full sequence includes the seam and all interactions
// between casts, even when left running for a whole night.
export const duration = 420
export const lap = (t) => tau * ((t % duration) / duration)
export const fade = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
export function precision(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function formation(seed) {
  const random = precision(seed)
  const labels = []
  const formations = []
  const track = []
  function cast(name, build) {
    const index = formations.length
    const start = labels.length
    function point(stroke, ink, light = 1, variation = random()) {
      track.push(stroke, ink, light, variation)
      labels.push(index)
    }
    const solve = build(point, random)
    const n = labels.length - start
    formations.push({ name, solve, start, n })
  }

  // Keep the CPU data together for the close flights and for checking
  // metres-per-second limits independently of the WebGL renderer.
  function rig() {
    const size = labels.length
    const positions = new Float32Array(size * 3)
    const keys = new Float32Array(track)
    const group = new Uint8Array(labels)
    function step(time, out = positions) {
      for (const obj of formations) obj.solve(out, obj.start * 3, time)
      return out
    }
    return { size, positions, keys, step, group, formations }
  }
  return { cast, rig }
}

// Evenly-spaced rows leave more than a propeller diameter between
// neighbours. Where two contours meet, keep the first light.
export function spacing(gap) {
  const cells = new Map()
  const inv = 1 / gap
  const { floor } = Math
  return (x, y, z) => {
    const a = floor(x * inv),
      b = floor(y * inv),
      c = floor(z * inv)
    for (let k = c - 1; k <= c + 1; k++)
      for (let j = b - 1; j <= b + 1; j++)
        for (let i = a - 1; i <= a + 1; i++) {
          const bucket = cells.get((k * 1024 + j) * 1024 + i)
          if (!bucket) continue
          for (let p = 0; p < bucket.length; p += 3)
            if ((x - bucket[p]) ** 2 + (y - bucket[p + 1]) ** 2 + (z - bucket[p + 2]) ** 2 < gap * gap)
              return false
        }
    const code = (c * 1024 + b) * 1024 + a
    let row = cells.get(code)
    if (!row) cells.set(code, (row = []))
    row.push(x, y, z)
    return true
  }
}
