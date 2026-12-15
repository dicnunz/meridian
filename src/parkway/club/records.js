// Calibrated with the game drivetrain (tools/motorClub.js) on every
// course in every car. Each pair is the time in seconds with boost
// and at normal throttle. Standing starts, no missed gates.
const benchmarks = [
  [
    [38.6, 45.2, 41, 42.2, 42.1, 34.9, 37.7, 36.3],
    [52, 52.9, 52.5, 52.2, 52.5, 51.1, 51.7, 51.4],
  ],
  [
    [51, 59.8, 53.9, 56.1, 55.6, 46.4, 49.9, 48.1],
    [70.4, 71.2, 70.8, 70.6, 70.9, 69.6, 70.1, 69.9],
  ],
  [
    [57.8, 68, 61.3, 63.5, 63.2, 52.4, 56.5, 54.4],
    [79.6, 80.7, 80.2, 79.8, 80.2, 78.6, 79.2, 78.9],
  ],
  [
    [83.5, 92.3, 86.5, 88.3, 88.1, 78.7, 82.2, 80.4],
    [102.8, 103.7, 103.3, 103, 103.3, 102, 102.5, 102.2],
  ],
  [
    [82.7, 97.5, 87.4, 91.5, 90.4, 75.5, 81, 78.2],
    [116.7, 117.5, 117.1, 116.9, 117.2, 115.9, 116.4, 116.2],
  ],
  [
    [114.1, 125.3, 118.1, 120.1, 120.1, 107.7, 112.4, 110.1],
    [137.1, 138.8, 138, 137.5, 138.1, 135.7, 136.7, 136.2],
  ],
  [
    [73.9, 86.9, 78.1, 81.4, 80.7, 67.3, 72.3, 69.7],
    [103, 104.1, 103.6, 103.2, 103.6, 102.1, 102.7, 102.4],
  ],
  [
    [62.7, 73.8, 66.3, 69.1, 68.5, 57.1, 61.4, 59.2],
    [87.3, 88.2, 87.8, 87.5, 87.8, 86.5, 87, 86.8],
  ],
  [
    [87.8, 103.6, 92.9, 97.1, 96, 80.1, 86, 83],
    [123.8, 124.8, 124.3, 124.1, 124.4, 123, 123.6, 123.3],
  ],
  [
    [191.8, 208.9, 197.6, 201.4, 200.8, 182.7, 189.6, 186.1],
    [228.2, 230.3, 229.3, 228.7, 229.4, 226.3, 227.6, 226.9],
  ],
]
export function targets(course, model) {
  const [racing, ordinary] = benchmarks[course.index]
  const gold = Math.ceil(racing[model] + 2.23 + 0.005 * course.index * racing[model])
  const bronze = Math.ceil(ordinary[model] * 1.08 + 7.8)
  return [Infinity, bronze, Math.round((bronze + gold * 1.27) / 2.27), gold]
}
export function honour(course, model, seconds) {
  const values = targets(course, model)
  for (let i = 3; i > 0; i--) if (seconds <= values[i]) return i
  return 0
}

const prefix = 'meridian.classic.1.'
const id = (course, model) => prefix + course.index + '.' + model

// A point every tenth of a second, including the last crossing. The
// longest course is 7015 m. Positions are relative to the selected
// track, so even a crossing of the habitat seam needs just six bytes.
function encode(trace) {
  const bytes = new DataView(new ArrayBuffer(trace.length * 2))
  for (let i = 0; i < trace.length; i += 3) {
    bytes.setInt16(i * 2, Math.round(trace[i] * 4))
    bytes.setInt16(i * 2 + 2, Math.round(trace[i + 1] * 1000))
    bytes.setInt16(i * 2 + 4, Math.round(trace[i + 2] * 10000))
  }
  let raw = ''
  const view = new Uint8Array(bytes.buffer)
  for (let i = 0; i < view.length; i += 4096) raw += String.fromCharCode(...view.subarray(i, i + 4096))
  return btoa(raw)
}
function decode(data, total, elapsed) {
  if (typeof data !== 'string' || data.length > 50000) return
  const raw = atob(data)
  if (raw.length % 6 || raw.length < 12 || Math.abs(raw.length / 6 - 2 - elapsed * 10) > 1.1) return
  const bytes = new DataView(Uint8Array.from(raw, (x) => x.charCodeAt(0)).buffer)
  const tape = new Float32Array(bytes.byteLength / 2)
  let last = 0
  for (let i = 0; i < tape.length; i += 3) {
    const at = (tape[i] = bytes.getInt16(i * 2) / 4)
    const u = (tape[i + 1] = bytes.getInt16(i * 2 + 2) / 1000)
    tape[i + 2] = bytes.getInt16(i * 2 + 4) / 10000
    if (at < -4.3 || at > total + 0.19 || Math.abs(last - at) > 8.3 || u < 0.1 || u > 20.07) return
    last = at
  }
  if (Math.abs(last - total) > 0.17) return
  return tape
}

export function drivingLine(course, item) {
  try {
    return decode(item.path, course.plan.distance, item.elapsed)
  } catch {
    return null
  }
}
export function register(storage = () => localStorage) {
  const cache = new Map()
  function read(course, model) {
    const k = id(course, model)
    if (cache.has(k)) return cache.get(k)
    let entry = null
    try {
      const item = JSON.parse(storage().getItem(k))
      if (
        item &&
        item.model === model &&
        Number.isInteger(item.errors) &&
        item.errors >= 0 &&
        item.errors < course.gates.length &&
        Number.isInteger(item.paint) &&
        item.paint >= 0 &&
        item.paint < 16 &&
        item.elapsed > 0 &&
        Number.isFinite(item.elapsed) &&
        Number.isFinite(item.time) &&
        item.elapsed <= item.time + 0.001 &&
        item.time < 840 &&
        Array.isArray(item.splits) &&
        item.splits.length === course.gates.length &&
        item.splits.every(
          (m) =>
            Number.isFinite(m.time) &&
            m.time > 0 &&
            m.time <= item.time + 0.001 &&
            Number.isFinite(m.speed) &&
            Number.isFinite(m.centre) &&
            typeof m.hit === 'boolean',
        )
      ) {
        const { elapsed, time, paint, splits, errors, path } = item
        entry = {
          model,
          elapsed,
          time,
          paint,
          splits,
          errors,
          path: typeof path === 'string' && path.length <= 50000 ? path : null,
          medal: honour(course, model, time),
        }
      }
    } catch {}
    cache.set(k, entry)
    return entry
  }
  function best(course) {
    let winner = null,
      count = 0
    for (let i = 0; i < 8; i++) {
      const next = read(course, i)
      if (next) {
        count++
        if (
          !winner ||
          next.medal > winner.medal ||
          (next.medal === winner.medal && next.time < winner.time)
        )
          winner = next
      }
    }
    return winner && { count, ...winner }
  }
  function ghost(course, model) {
    const item = read(course, model)
    if (!item) return null
    return { ...item, trace: drivingLine(course, item) }
  }
  function score(a) {
    const { time, elapsed, course, model, paint, errors } = a
    const medal = honour(course, model, time)
    const old = read(course, model)
    if (a.status !== 'done') return { old, entry: null, improved: false }
    const splits = a.splits.map(({ hit, time, centre, speed }) => ({ hit, time, centre, speed }))
    const entry = { time, elapsed, splits, errors, model, paint, medal, path: encode(a.trace) }
    const improved = !old || old.time > time + 0.0001
    let saved = true
    if (improved) {
      const k = id(course, model)
      try {
        storage().setItem(k, JSON.stringify(entry))
      } catch {
        saved = false
      }
      cache.set(k, entry)
    }
    return { old, improved, entry, saved }
  }
  function swatch(enabled) {
    try {
      if (enabled === undefined) return storage().getItem(prefix + 'ghost') !== 'off'
      storage().setItem(prefix + 'ghost', enabled ? 'on' : 'off')
    } catch {}
    return enabled ?? true
  }
  return { read, score, best, ghost, swatch }
}
