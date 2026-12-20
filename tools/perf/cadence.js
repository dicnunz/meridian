// Metrics are per delivered animation callback. They describe pacing and
// display opportunities. GPU execution and input latency require other probes.
const { ceil, floor, max, min, round } = Math

function percentile(sorted, p) {
  if (!sorted.length) return null
  return sorted[max(0, min(sorted.length - 1, ceil(p * sorted.length) - 1))]
}

function summary(values) {
  if (!values.length) return null
  const ordered = values.slice().sort((a, b) => a - b)
  const total = values.reduce((a, b) => a + b, 0)
  return {
    mean: total / values.length,
    p50: percentile(ordered, 0.5),
    p95: percentile(ordered, 0.95),
    p99: percentile(ordered, 0.99),
    max: ordered.at(-1),
  }
}

export function cadence(trace, { targetHz = 60 } = {}) {
  if (!Number.isFinite(targetHz) || targetHz < 1 || targetHz > 500) throw Error('Invalid target rate')
  const budget = 1000 / targetHz
  const limit = budget * 1.08
  let excluded = 0
  const groups = new Map(),
    all = []
  for (const mark of trace.marks) {
    if (mark.name && !groups.has(mark.name)) groups.set(mark.name, [])
  }
  for (const f of trace.frames) {
    if (!f.section) continue
    if (f.hidden || f.dt <= 0 || !Number.isFinite(f.dt) || !Number.isFinite(f.at)) {
      ++excluded
      continue
    }
    if (!groups.has(f.section)) groups.set(f.section, [])
    groups.get(f.section).push(f)
    all.push(f)
  }
  function measure(rows) {
    if (!rows.length) return { frames: 0, elapsed: 0, averageFps: null, slowOnePercentFps: null }
    const times = rows.map((f) => f.dt)
    const slow = times
      .slice()
      .sort((a, b) => b - a)
      .slice(0, ceil(times.length * 0.01))
    const elapsed = times.reduce((a, b) => a + b, 0)
    const meanSlow = slow.reduce((a, b) => a + b, 0) / slow.length
    let over = 0,
      lost = 0,
      longest = 0,
      run = 0,
      previous = null
    const peaks = []
    for (let f of rows) {
      const extra = max(0, round(f.dt / budget) - 1)
      lost += extra
      if (f.dt > limit) {
        over++
        if (!previous || previous.section !== f.section || f.at - previous.at - f.dt > 0.2) run = 0
        run += f.dt
        longest = max(longest, run)
      } else run = 0
      previous = f
      if (f.dt > budget * 1.5)
        peaks.push({
          at: f.at,
          ms: f.dt,
          section: f.section,
          draws: f.draws,
          triangles: f.triangles,
          uploads: f.uploads,
          links: f.links,
          queries: f.queries,
        })
    }
    peaks.sort((a, b) => b.ms - a.ms)
    const result = {
      frames: rows.length,
      elapsed,
      averageFps: (1000 * rows.length) / elapsed,
      slowOnePercentFps: 1000 / meanSlow,
      frameMs: summary(times),
      missedBudget: over / rows.length,
      over33: times.filter((t) => t > 1000 / 30 + 0.05).length,
      over50: times.filter((t) => t > 50).length,
      over100: times.filter((t) => t > 100).length,
      estimatedLostRefreshes: lost,
      longestSlowRunMs: longest,
      worstIntervals: peaks.slice(0, 8),
    }
    if (trace.gl) {
      const gpu = {}
      for (const k of ['draws', 'triangles', 'uploads', 'bytes', 'links', 'queries']) {
        gpu[k] = summary(rows.map((f) => f[k]).filter(Number.isFinite))
      }
      gpu.activeFrames = rows.filter((f) => f.draws > 0).length
      result.webgl = gpu
    }
    return result
  }
  return {
    targetHz,
    excluded,
    visibilityEvents: trace.visibility?.length ?? 0,
    contextLosses: trace.losses?.length ?? 0,
    truncated: !!trace.truncated,
    combined: measure(all),
    sections: Object.fromEntries(Array.from(groups, ([name, rows]) => [name, measure(rows)])),
  }
}

export function compare(before, after) {
  const issues = []
  const keys = [
    'width',
    'height',
    'pixelRatio',
    'coarse',
    'instrumented',
    'engine',
    'route',
    'scenario',
    'targetHz',
  ]
  for (const key of keys) if (before.setup[key] !== after.setup[key]) issues.push(key)
  if (issues.length) return { comparable: false, different: issues }
  const report = []
  const prev = before.summary.sections,
    next = after.summary.sections
  for (const name of new Set([...Object.keys(prev), ...Object.keys(next)])) {
    const a = prev[name],
      b = next[name]
    if (!a?.frames || !b?.frames) {
      report.push({ name, issue: 'section absent or empty' })
      continue
    }
    const changes = {}
    for (const [k, v, w] of [
      ['averageFps', a.averageFps, b.averageFps],
      ['slowOnePercentFps', a.slowOnePercentFps, b.slowOnePercentFps],
      ['p95ms', a.frameMs.p95, b.frameMs.p95],
      ['p99ms', a.frameMs.p99, b.frameMs.p99],
      ['missedBudget', a.missedBudget, b.missedBudget],
      ['longestSlowRunMs', a.longestSlowRunMs, b.longestSlowRunMs],
    ])
      changes[k] = { from: v, to: w, delta: w - v, relative: v ? (w - v) / v : null }
    report.push({ name, frames: [a.frames, b.frames], changes })
  }
  return { comparable: true, report }
}
